import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { issueOrderPix, pixView } from "./atenas.ts";

// O que a loja (visitante, sem senha) precisa do banco, sem expor dados pessoais.
// As tabelas ficam fechadas por RLS; isto roda com a service role e devolve só o necessário.
const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

const CORS_HEADERS = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, apikey, authorization",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: CORS_HEADERS });
const cleanCpf = (v: unknown) => String(v ?? "").replace(/\D/g, "");
const str = (v: unknown, max = 200) => String(v ?? "").slice(0, max);

// deno-lint-ignore no-explicit-any
type Body = Record<string, any>;

// ── PIX: rate limit do pix_renew ─────────────────────────────────────────────
// Reaproveita a função SQL order_rate_hit do create-order (sql/create_order_guards.sql):
// por IP (HMAC, sem IP em claro) e por pedido. Se a função não existir, deixa passar.
const MAX_PIX_PER_ORDER = 20;
const RL_SECRET = Deno.env.get("RATE_LIMIT_SECRET") || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
async function hmac12(text: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(RL_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(text)));
  return Array.from(sig.slice(0, 12), (x) => x.toString(16).padStart(2, "0")).join("");
}
const ipOf = (req: Request) => (req.headers.get("cf-connecting-ip") || req.headers.get("x-real-ip") ||
  (req.headers.get("x-forwarded-for") || "").split(",")[0] || "").trim();
async function renewLimited(req: Request, code: string): Promise<boolean> {
  const ip = ipOf(req);
  const rules = [{ key: `pixr10m:${code}`, window: 600, max: 6 }];
  if (ip) rules.push({ key: `pixrip10m:${await hmac12("ip:" + ip)}`, window: 600, max: 12 });
  return rateHit(rules);
}
// Pré-reserva: cada uma (até 50 un.) desconta do estoque exibido, então limita por IP e por WhatsApp
async function preorderLimited(req: Request, whatsapp: string): Promise<boolean> {
  const ip = ipOf(req);
  const rules: { key: string; window: number; max: number }[] = [];
  if (ip) rules.push({ key: `preip1h:${await hmac12("ip:" + ip)}`, window: 3600, max: 5 });
  let tel = whatsapp.replace(/\D/g, "");
  if (tel.length >= 12 && tel.startsWith("55")) tel = tel.slice(2);
  if (tel.length >= 10) rules.push({ key: `pretel1h:${await hmac12("tel:" + tel)}`, window: 3600, max: 3 });
  return rules.length ? rateHit(rules) : false;
}
// Saldo de pontos: por IP e por CPF (HMAC), contra quem varre CPFs/telefones
async function pointsLimited(req: Request, cpf: string): Promise<boolean> {
  const ip = ipOf(req);
  const rules = [{ key: `ptscpf10m:${await hmac12("cpf:" + cpf)}`, window: 600, max: 10 }];
  if (ip) rules.push({ key: `ptsip10m:${await hmac12("ip:" + ip)}`, window: 600, max: 30 });
  return rateHit(rules);
}
// Igual ao phoneKey do create-order/guards.ts: só dígitos, sem 55, últimos 11; "" se < 10
const phoneKey = (v: unknown) => {
  let d = String(v ?? "").replace(/\D/g, "");
  if (d.length >= 12 && d.startsWith("55")) d = d.slice(2);
  d = d.slice(-11);
  return d.length >= 10 ? d : "";
};
async function rateHit(rules: { key: string; window: number; max: number }[]): Promise<boolean> {
  try {
    const { data, error } = await supabase.rpc("order_rate_hit", { p_rules: rules });
    if (error) { console.warn("[public-api] rate limit indisponível:", error.message); return false; }
    return !!data && data.ok === false;
  } catch {
    return false;
  }
}

async function snapshot() {
  // Só o necessário para calcular estoque reservado na loja — sem nomes, CPF, endereço ou valores
  const [orders, preorders, imports, caps] = await Promise.all([
    supabase.from("orders").select("id,status,items").in("status", ["pendente", "pago", "enviado"]),
    supabase.from("preorders").select("id,product_id,qty,status").in("status", ["pending", "notified"]),
    supabase.from("import_history").select("id,status,data"),
    supabase.from("purchase_order_caps").select("id,product_id,qty,status"),
  ]);
  return {
    orders: (orders.data || []).map((o) => ({
      id: o.id,
      status: o.status,
      items: (o.items || []).map((i: Body) => ({ peptideId: i.peptideId, qty: i.qty })),
    })),
    preorders: preorders.data || [],
    imports: (imports.data || []).map((r) => ({
      id: r.data?.id ?? r.id,
      status: r.data?.status ?? r.status,
      items: (r.data?.items || []).map((i: Body) => ({ sku: i.sku, vials: i.vials, boxes: i.boxes })),
    })),
    caps: caps.data || [],
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS_HEADERS });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  let b: Body;
  try { b = await req.json(); } catch { return json({ error: "Invalid JSON" }, 400); }

  try {
    switch (b.action) {
      case "snapshot":
        return json(await snapshot());

      case "track": {
        const code = str(b.code, 20).toUpperCase();
        if (!/^VG-[A-Z0-9]{6}$/.test(code)) return json({ orders: [] });
        const base: string = "id,code,buyer_name,status,created_at,items,total,payment,tracking_code";
        let { data, error } = await supabase.from("orders")
          .select(base + ",paid_at,pix_amount,pix_copia_cola,pix_qr,pix_expires_at").eq("code", code);
        // Sem as colunas do PIX (SQL ainda não aplicado): rastreio continua funcionando
        if (error) ({ data } = await supabase.from("orders").select(base).eq("code", code));
        // Só o primeiro nome no rastreio público; PIX só se pendente e válido
        return json({
          orders: (data || []).map(({ pix_amount: _a, pix_copia_cola: _c, pix_qr: _q, pix_expires_at: _e, ...o }) => ({
            ...o, buyer_name: str(o.buyer_name).split(" ")[0],
            pix: pixView({ status: o.status, total: o.total, pix_amount: _a, pix_copia_cola: _c, pix_qr: _q, pix_expires_at: _e }),
          })),
        });
      }

      // PIX automático (Atenas Pay): status para o polling da tela "pedido concluído"/rastreio
      case "pix_status": {
        const code = str(b.code, 20).toUpperCase();
        if (!/^VG-[A-Z0-9]{6}$/.test(code)) return json({ status: null, paid_at: null, pix: null });
        const { data: o } = await supabase.from("orders")
          .select("status,total,payment,paid_at,pix_amount,pix_copia_cola,pix_qr,pix_expires_at")
          .eq("code", code).maybeSingle();
        if (!o) return json({ status: null, paid_at: null, pix: null });
        return json({ status: o.status || "pendente", paid_at: o.paid_at || null, pix: pixView(o), has_pix: !!o.pix_copia_cola });
      }

      // Gera um PIX novo quando o anterior venceu (ou não existe). external_id = code-N.
      case "pix_renew": {
        const code = str(b.code, 20).toUpperCase();
        if (!/^VG-[A-Z0-9]{6}$/.test(code)) return json({ ok: false, error: "Código inválido" }, 400);
        if (await renewLimited(req, code)) return json({ ok: false, error: "Muitas tentativas. Aguarde alguns minutos." }, 429);
        const { data: o } = await supabase.from("orders")
          .select("id,status,total,payment,paid_at,pix_external_id,pix_amount,pix_copia_cola,pix_qr,pix_expires_at")
          .eq("code", code).maybeSingle();
        if (!o) return json({ ok: false, error: "Pedido não encontrado" }, 404);
        if ((o.status || "pendente") !== "pendente") return json({ ok: true, status: o.status, paid_at: o.paid_at || null, pix: null });
        if (o.payment !== "pix") return json({ ok: false, error: "Pedido não é PIX" }, 400);
        const current = pixView(o);
        if (current) return json({ ok: true, status: "pendente", pix: current }); // ainda vale: devolve o mesmo
        if (!(Number(o.total) >= 1)) return json({ ok: false, error: "Valor inválido para PIX" }, 400);
        const n = /-(\d+)$/.exec(String(o.pix_external_id || ""));
        if (n && Number(n[1]) >= MAX_PIX_PER_ORDER) return json({ ok: false, error: "Limite de PIX para este pedido. Fale com a gente no WhatsApp." }, 429);
        const patch = await issueOrderPix(code, Number(o.total), o.pix_external_id);
        if (!patch) return json({ ok: false, error: "Não foi possível gerar o PIX agora. Tente de novo ou fale no WhatsApp." }, 502);
        const { error } = await supabase.from("orders").update(patch).eq("id", o.id).eq("status", "pendente");
        if (error) return json({ ok: false, error: "Falha ao salvar o PIX" }, 500);
        return json({ ok: true, status: "pendente", pix: pixView({ ...o, ...patch }) });
      }

      case "points": {
        // Só com CPF + o WhatsApp registrado no CPF; senão sempre 0 (não revela se o CPF existe)
        const cpf = cleanCpf(b.cpf);
        const tel = phoneKey(b.phone);
        if (cpf.length !== 11 || !tel) return json({ points: 0 });
        if (await pointsLimited(req, cpf)) return json({ points: 0 }, 429);
        const { data } = await supabase.from("customers").select("points,phone").eq("cpf", cpf).maybeSingle();
        return json({ points: data && phoneKey(data.phone) === tel ? data.points ?? 0 : 0 });
      }

      // "redeem" removido (out/2026): deixava gastar pontos de qualquer CPF. Os pontos agora
      // são conferidos e debitados só no create-order (com trava otimista e estorno).

      case "coupon": {
        const code = str(b.code, 40).trim().toUpperCase();
        // Sem % ou _ (curingas do ilike): só letras, números e hífen
        if (!/^[A-Z0-9-]{1,40}$/.test(code)) return json({ coupon: null });
        const { data } = await supabase.from("coupons")
          .select("id,code,type,value,min_order,expires_at,active")
          .ilike("code", code).eq("active", true).maybeSingle();
        return json({ coupon: data || null });
      }

      case "preorder_add": {
        const e = b.entry || {};
        const qty = Math.floor(Number(e.qty) || 0);
        if (!/^[a-f0-9]{32}$/.test(str(e.token)) || !e.product_id || qty < 1 || qty > 50 || !str(e.name).trim()) {
          return json({ ok: false, error: "Dados inválidos" }, 400);
        }
        if (await preorderLimited(req, str(e.whatsapp, 30))) {
          return json({ ok: false, error: "Muitas reservas em pouco tempo. Tente de novo mais tarde ou fale com a gente no WhatsApp." }, 429);
        }
        const { error } = await supabase.from("preorders").insert({
          id: str(e.id, 60), token: e.token, product_id: str(e.product_id, 60), product_name: str(e.product_name),
          name: str(e.name), whatsapp: str(e.whatsapp, 30), qty, status: "pending",
          date: str(e.date, 20), ts: Number(e.ts) || Date.now(), notified_at: null, reminder_sent: false,
        });
        return json({ ok: !error, error: error?.message });
      }

      case "preorder_get": {
        const token = str(b.token, 64);
        if (!/^[a-f0-9]{32}$/.test(token)) return json({ preorder: null });
        const { data } = await supabase.from("preorders").select("*").eq("token", token).maybeSingle();
        return json({ preorder: data || null });
      }

      case "preorder_update": {
        // O cliente só mexe na própria reserva (precisa do token) e só em quantidade/cancelar/concluir
        const token = str(b.token, 64);
        if (!/^[a-f0-9]{32}$/.test(token)) return json({ ok: false }, 400);
        const f = b.fields || {};
        const patch: Body = {};
        if (f.qty != null) {
          const qty = Math.floor(Number(f.qty) || 0);
          if (qty < 1 || qty > 50) return json({ ok: false }, 400);
          patch.qty = qty;
        }
        if (f.status != null) {
          if (!["cancelled", "completed", "expired"].includes(f.status)) return json({ ok: false }, 400);
          patch.status = f.status;
        }
        if (!Object.keys(patch).length) return json({ ok: true });
        const { error } = await supabase.from("preorders").update(patch).eq("token", token);
        return json({ ok: !error, error: error?.message });
      }

      default:
        return json({ error: "Unknown action" }, 400);
    }
  } catch (err) {
    return json({ error: (err as Error).message }, 500);
  }
});
