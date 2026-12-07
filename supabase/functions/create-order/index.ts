import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { calcBundles, calcFreight, parseBundles, parseRedeem, planPoints, unitPrice, type PricedItem } from "./pricing.ts";
import { checkStock, clientIp, noStockError, phoneKey, rateLimitMessage, rateRules, stockItems } from "./guards.ts";
import { issueOrderPix } from "./atenas.ts";

const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const supabase = createClient(Deno.env.get("SUPABASE_URL")!, SERVICE_KEY);
// Segredo do HMAC das chaves de rate limit (sem CPF/IP em claro na tabela)
const RL_SECRET = Deno.env.get("RATE_LIMIT_SECRET") || SERVICE_KEY;

const CORS_HEADERS = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, apikey, authorization",
};
const reply = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS_HEADERS, ...extra } });

// Rate limit atômico no banco (sql/create_order_guards.sql). Se a função SQL não existir
// ou o banco falhar, deixa passar (não derruba vendas) e registra no log.
async function rateLimited(req: Request, cpf: unknown, phone: unknown): Promise<number | null> {
  try {
    const rules = await rateRules(clientIp((h) => req.headers.get(h)), cpf, phone, RL_SECRET);
    const { data, error } = await supabase.rpc("order_rate_hit", { p_rules: rules });
    if (error) { console.warn("[create-order] rate limit indisponível:", error.message); return null; }
    if (data && data.ok === false) return Number(data.retry_after) || 60;
    return null;
  } catch (e) {
    console.warn("[create-order] rate limit falhou:", (e as Error)?.message);
    return null;
  }
}

// Devolve pontos debitados quando o pedido não chega a ser gravado
async function refundPoints(cpf: string, pts: number) {
  for (let i = 0; i < 3; i++) {
    const { data } = await supabase.from("customers").select("points").eq("cpf", cpf).maybeSingle();
    if (!data) return;
    const cur = data.points || 0;
    const { data: upd } = await supabase.from("customers").update({ points: cur + pts })
      .eq("cpf", cpf).eq("points", cur).select("cpf");
    if (upd?.length) return;
  }
  console.error("[create-order] Falha ao estornar pontos", cpf.slice(0, 3) + "***", pts);
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (req.method !== "POST") return reply({ ok: false, error: "Method not allowed" }, 405);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return reply({ ok: false, error: "Invalid JSON" }, 400);
  }

  const order = body as {
    buyer_name: string;
    phone: string;
    email?: string;
    cpf?: string;
    address: { estado: string; [k: string]: string };
    items: { peptideId: string; qty: number; _packId?: string }[];
    payment: string;
    coupon_code?: string;
    notes?: string;
    bundles?: unknown; // ids dos combos aplicados no carrinho
    points?: unknown; // pontos VG que o cliente quer resgatar
  };

  if (!Array.isArray(order.items) || !order.items.length || !order.buyer_name || !order.payment || !order.address) {
    return reply({ ok: false, error: "Missing required fields" }, 400);
  }
  // Quantidade inteira e positiva (quantidade negativa baixaria o total); aceita "2" como 2
  order.items = order.items.map((i) => ({ ...i, qty: Number(i?.qty) }));
  if (order.items.some((i) => !Number.isInteger(i.qty) || i.qty < 1 || i.qty > 999)) {
    return reply({ ok: false, error: "Quantidade inválida" }, 400);
  }

  if (order.items.length > 50) return reply({ ok: false, error: "Pedido com itens demais" }, 400);

  // Rate limit por IP, CPF e telefone (antes de qualquer leitura/escrita pesada)
  const retryAfter = await rateLimited(req, order.cpf, order.phone);
  if (retryAfter !== null) {
    return reply({ ok: false, error: rateLimitMessage(retryAfter), retry_after: retryAfter }, 429,
      { "Retry-After": String(retryAfter) });
  }

  // Preços, combos e regra de pontos vêm do banco — fonte da verdade
  const productIds = [...new Set(order.items.map((i) => String(i.peptideId)))];
  const [{ data: dbProducts, error: prodErr }, { data: cfgRows }] = await Promise.all([
    supabase.from("products").select("id, price, packs, promo").in("id", productIds),
    supabase.from("site_config").select("key, value").in("key", ["bundles", "points_config"]),
  ]);

  if (prodErr || !dbProducts) return reply({ ok: false, error: "Failed to fetch products" }, 500);
  const cfg = (k: string) => (cfgRows || []).find((r) => r.key === k)?.value;

  const stockCheck = checkStock(order.items, dbProducts.map((p) => p.id));
  if (!stockCheck.ok) return reply({ ok: false, error: stockCheck.error }, stockCheck.status);

  // Estoque: baixa aqui, tudo ou nada (sql/reserve_stock.sql), antes de cupom/pontos.
  // Daqui em diante toda saída com erro devolve o estoque (abort).
  const reserved = stockItems(order.items);
  const { data: resv, error: resvErr } = await supabase.rpc("reserve_stock", { p_items: reserved });
  if (resvErr || !resv) {
    console.error("[create-order] reserve_stock falhou:", resvErr?.message);
    return reply({ ok: false, error: "Não foi possível conferir o estoque agora. Tente de novo em instantes." }, 503);
  }
  if (resv.ok === false) return reply({ ok: false, error: noStockError(order.items, resv.product_id) }, 409);
  const abort = async (body: unknown, status: number) => {
    const { error } = await supabase.rpc("release_stock", { p_items: reserved });
    if (error) console.error("[create-order] Falha ao devolver estoque:", error.message, JSON.stringify(reserved));
    return reply(body, status);
  };

  // Validate each item price against DB
  let validatedSubtotal = 0;
  const validatedItems = order.items.map((item) => {
    const dbProd = dbProducts.find((p) => p.id === item.peptideId);
    if (!dbProd) return { ...item, unit_price: 0, validated: false };
    const price = unitPrice(dbProd, item._packId);
    validatedSubtotal += item.qty * price;
    return { ...item, unit_price: price, price, validated: true };
  });

  // Validate coupon server-side
  let couponDiscount = 0;
  let couponCode: string | null = null;
  if (order.coupon_code) {
    const { data: coupon } = await supabase
      .from("coupons")
      .select("*")
      .eq("code", String(order.coupon_code).toUpperCase())
      .eq("active", true)
      .maybeSingle();

    if (
      coupon &&
      !(coupon.expires_at && new Date(coupon.expires_at) < new Date()) &&
      !(coupon.min_order && validatedSubtotal < coupon.min_order)
    ) {
      couponDiscount =
        coupon.type === "percent"
          ? Math.round(validatedSubtotal * coupon.value / 100)
          : Math.min(coupon.value, validatedSubtotal);
      couponCode = coupon.code;
    }
  }

  // Combos: só os cadastrados, com os itens no pedido, preço do servidor
  const bundleCalc = calcBundles(validatedItems as PricedItem[], order.bundles, parseBundles(cfg("bundles")));
  const bundleDiscount = bundleCalc.total;

  // Frete pela mesma regra de antes (subtotal dos itens; PIX = grátis)
  const freight = calcFreight(order.address.estado, validatedSubtotal, order.payment === "pix");
  const itemsAfterDiscounts = Math.max(0, validatedSubtotal - couponDiscount - bundleDiscount);

  // Pontos: saldo conferido no servidor e debitado aqui (o site não chama mais o "redeem" depois)
  const cpfClean = String(order.cpf ?? "").replace(/\D/g, "");
  let pointsUsed = 0;
  let pointsDiscount = 0;
  if (Math.floor(Number(order.points) || 0) > 0) {
    if (cpfClean.length !== 11) return abort({ ok: false, error: "Informe o CPF para usar pontos" }, 400);
    const { data: cust } = await supabase.from("customers").select("points,phone").eq("cpf", cpfClean).maybeSingle();
    // Só o dono gasta: o WhatsApp do pedido tem que ser o já registrado no CPF (customers.phone).
    // Sem cadastro, sem telefone ou telefone diferente: a mesma mensagem (não revela se o CPF tem pontos).
    const tel = phoneKey(cust?.phone);
    if (!tel || tel !== phoneKey(order.phone)) {
      return abort({ ok: false, error: "Os pontos deste CPF estão ligados a outro telefone. Use o mesmo WhatsApp das compras anteriores." }, 400);
    }
    const balance = cust?.points || 0;
    const plan = planPoints(order.points, balance, parseRedeem(cfg("points_config")), itemsAfterDiscounts);
    if (plan.error) return abort({ ok: false, error: plan.error }, 400);
    if (plan.used > 0) {
      // Trava otimista: só debita se o saldo ainda for o que foi lido
      const { data: upd } = await supabase.from("customers").update({ points: balance - plan.used })
        .eq("cpf", cpfClean).eq("points", balance).select("cpf");
      if (!upd?.length) return abort({ ok: false, error: "Saldo de pontos mudou, tente novamente" }, 409);
      pointsUsed = plan.used;
      pointsDiscount = plan.discount;
    }
  }

  const validatedTotal = itemsAfterDiscounts - pointsDiscount + freight;

  // Generate secure order code server-side
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "VG-";
  const arr = new Uint8Array(6);
  crypto.getRandomValues(arr);
  for (const b of arr) code += chars[b % chars.length];

  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const randSuffix = Math.random().toString(36).slice(2, 6);
  const orderId = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}${randSuffix}`;

  const { error: insertErr } = await supabase.from("orders").insert({
    id: orderId,
    code,
    buyer_name: order.buyer_name,
    phone: order.phone,
    email: order.email || null,
    cpf: order.cpf || null,
    address: order.address,
    items: validatedItems,
    subtotal: validatedSubtotal,
    freight,
    coupon_code: couponCode,
    coupon_discount: couponDiscount,
    bundle_discount: bundleDiscount,
    bundles: bundleCalc.applied.length ? bundleCalc.applied : null,
    points_used: pointsUsed,
    points_discount: pointsDiscount,
    total: validatedTotal,
    payment: order.payment,
    notes: order.notes || null,
    status: "pendente",
  });

  if (insertErr) {
    console.error("[create-order] Insert error:", insertErr.message);
    if (pointsUsed > 0) await refundPoints(cpfClean, pointsUsed);
    return abort({ ok: false, error: insertErr.message }, 500);
  }

  // PIX com baixa automática (Atenas Pay). Qualquer falha aqui NÃO derruba o pedido:
  // o site recebe a resposta sem `pix` e segue no fluxo antigo (WhatsApp).
  let pix: { copia_cola: string; qr: string | null; expires_at: string } | null = null;
  if (order.payment === "pix" && validatedTotal >= 1) {
    try {
      const patch = await issueOrderPix(code, validatedTotal, null);
      if (patch?.pix_copia_cola) {
        const { error: pixErr } = await supabase.from("orders").update(patch).eq("id", orderId);
        if (pixErr) console.warn("[create-order] PIX criado mas não gravado:", pixErr.message);
        else pix = { copia_cola: patch.pix_copia_cola, qr: patch.pix_qr, expires_at: patch.pix_expires_at };
      }
    } catch (e) {
      console.warn("[create-order] PIX Atenas falhou:", (e as Error)?.message);
    }
  }

  return reply({
    ok: true, code, orderId, validatedTotal, validatedSubtotal, freight,
    couponDiscount, bundleDiscount, bundlesApplied: bundleCalc.applied, pointsUsed, pointsDiscount,
    ...(pix ? { pix } : {}),
  });
});
