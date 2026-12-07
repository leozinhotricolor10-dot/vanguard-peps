import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { baseCode, issueOrderPix, pixView } from "./atenas.ts";
import { payoutStatus, runPayout, validatePayoutConfig } from "./payout.ts";

// Operações do admin nas tabelas protegidas por RLS, com a service role.
// Só ações fixas (list/get/insert/update/upsert/delete), em tabelas listadas,
// filtrando apenas pela coluna-chave de cada tabela. Exige a senha de admin.
const ADMIN_PASSWORD = Deno.env.get("ADMIN_PASSWORD");
const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

// tabela → [coluna-chave, coluna de ordenação da listagem]
const TABLES: Record<string, [string, string]> = {
  orders: ["id", "created_at"],
  preorders: ["id", "created_at"],
  customers: ["cpf", "points"],
  coupons: ["id", "created_at"],
  expenses: ["id", "created_at"],
  raffles: ["id", "created_at"],
  raffle_extras: ["id", "created_at"],
  import_history: ["id", "created_at"],
  purchase_order_caps: ["id", "created_at"],
  products: ["id", "sort_order"],
  stock: ["product_id", "product_id"],
  site_config: ["key", "key"],
};
const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;

const CORS_HEADERS = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, apikey, authorization",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: CORS_HEADERS });
const fail = (message: string, status = 400) => json({ data: null, error: { message } }, status);
const isRow = (v: unknown) => !!v && typeof v === "object" && !Array.isArray(v);

// Storage: só o bucket de fotos, só nomes simples de imagem na raiz (sem pastas, sem "..")
const STORAGE_BUCKET = "product-images";
const IMAGE_PATH_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,119}\.(jpe?g|png|webp|gif|avif)$/i;
const isImagePath = (p: unknown): p is string =>
  typeof p === "string" && IMAGE_PATH_RE.test(p) && !p.includes("..");

// Status em que o pedido ainda segura o estoque (remover devolve). Enviado/entregue não devolvem.
const RELEASE_ON_DELETE = ["pendente", "pago"];
// Itens do pedido ({peptideId, qty}) → formato do reserve_stock/release_stock; ignora linhas inválidas
const stockRows = (list: unknown) =>
  (Array.isArray(list) ? list as { peptideId?: unknown; qty?: unknown }[] : []).slice(0, 50)
    .map((i) => ({ product_id: String(i?.peptideId ?? ""), qty: Number(i?.qty) }))
    .filter((i) => i.product_id && Number.isInteger(i.qty) && i.qty > 0 && i.qty <= 999);

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS_HEADERS });
  if (req.method !== "POST") return fail("Method not allowed", 405);
  if (!ADMIN_PASSWORD) return fail("Not configured", 500);

  let body: {
    password?: string; action?: string; table?: string; value?: unknown; patch?: unknown; rows?: unknown;
    path?: unknown; paths?: unknown; force?: boolean;
  };
  try { body = await req.json(); } catch { return fail("Invalid JSON"); }

  // Sem senha = página antiga/em cache, não um chute: recusa sem contar tentativa
  if (!body.password) return fail("Unauthorized", 401);

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    req.headers.get("cf-connecting-ip") ||
    "unknown";
  const { data: rl } = await supabase
    .from("admin_rate_limits")
    .select("attempts, locked_until")
    .eq("ip", ip)
    .maybeSingle();
  if (rl?.locked_until && new Date(rl.locked_until) > new Date()) return fail("Locked", 429);
  if (body.password !== ADMIN_PASSWORD) {
    const attempts = (rl?.attempts || 0) + 1;
    const locked_until = attempts >= MAX_ATTEMPTS ? new Date(Date.now() + LOCKOUT_MS).toISOString() : null;
    await supabase.from("admin_rate_limits").upsert(
      { ip, attempts, locked_until, updated_at: new Date().toISOString() },
      { onConflict: "ip" },
    );
    return fail("Unauthorized", 401);
  }

  const { action, table } = body;

  // Fotos de produto: o bucket product-images não aceita escrita da chave pública.
  // O admin pede aqui uma URL assinada de upload (ou a remoção), feita com a service role.
  if (action === "storage_sign_upload" || action === "storage_remove") {
    try {
      const bucket = supabase.storage.from(STORAGE_BUCKET);
      if (action === "storage_sign_upload") {
        const path = body.path;
        if (!isImagePath(path)) return fail("Invalid path");
        const { data, error } = await bucket.createSignedUploadUrl(path, { upsert: true });
        if (error || !data) return fail(error?.message || "Sign failed", 500);
        return json({ data: { signedUrl: data.signedUrl, token: data.token, path: data.path }, error: null });
      }
      const paths = body.paths;
      if (!Array.isArray(paths) || !paths.length || paths.length > 20 || !paths.every(isImagePath)) return fail("Invalid paths");
      const { data, error } = await bucket.remove(paths as string[]);
      return json({ data: data ?? null, error: error ? { message: error.message } : null });
    } catch (err) {
      return fail((err as Error).message, 500);
    }
  }

  // PIX Atenas para um pedido pendente (admin copia e manda ao cliente). Reaproveita o PIX
  // atual se ainda vale e tem o valor do total; senão cria outro (external_id code-N, subconta vanguard).
  if (action === "pix_atenas") {
    try {
      const id = body.value;
      if (typeof id !== "string" && typeof id !== "number") return fail("Missing key value");
      const { data: o, error } = await supabase.from("orders")
        .select("id,code,status,total,pix_external_id,pix_amount,pix_copia_cola,pix_qr,pix_expires_at")
        .eq("id", id).maybeSingle();
      if (error) return fail(error.message, 500);
      if (!o) return fail("Pedido não encontrado", 404);
      if ((o.status || "pendente") !== "pendente") return fail("Pedido não está pendente");
      const code = baseCode(o.code);
      if (!code) return fail("Pedido sem código VG-");
      const total = Number(o.total);
      if (!(total >= 1)) return fail("Total abaixo de R$ 1,00");
      const current = body.force ? null : pixView(o);
      if (current) return json({ data: { ...current, external_id: o.pix_external_id, reused: true }, error: null });
      const patch = await issueOrderPix(code, total, o.pix_external_id);
      if (!patch) return fail("Atenas não gerou o PIX (veja o log da função)", 502);
      const { error: upErr } = await supabase.from("orders").update(patch).eq("id", o.id);
      if (upErr) return fail(upErr.message, 500);
      return json({
        data: { copia_cola: patch.pix_copia_cola, qr: patch.pix_qr, expires_at: patch.pix_expires_at, external_id: patch.pix_external_id, reused: false },
        error: null,
      });
    } catch (err) {
      return fail((err as Error).message, 500);
    }
  }

  // Saque da subconta Atenas "vanguard" (lógica em payout.ts, cópia idêntica da atenas-payout).
  // Nada de valor ou chave vindo daqui: o saque é sempre o saldo sacável para a chave dos secrets.
  if (action === "payout_status" || action === "payout_config_save" || action === "payout_now") {
    try {
      if (action === "payout_status") return json({ data: await payoutStatus(supabase), error: null });
      if (action === "payout_config_save") {
        const v = validatePayoutConfig(body.value);
        if (!v.config) return fail(v.error || "Config inválida");
        const { error } = await supabase.from("site_config")
          .upsert({ key: "payout_config", value: JSON.stringify(v.config) }, { onConflict: "key" });
        if (error) return fail(error.message, 500);
        return json({ data: v.config, error: null });
      }
      const r = await runPayout(supabase, "admin");
      if (!r.ok && !r.skipped && !r.id) return fail(r.error || "Saque falhou", 502);
      return json({ data: r, error: null });
    } catch (err) {
      return fail((err as Error).message, 500);
    }
  }

  // Estoque (dez/2026): só o servidor mexe (reserve_stock/release_stock, sql/reserve_stock.sql).
  // order_delete: apaga primeiro e só devolve o estoque se apagou e o pedido estava pendente/pago
  // (enviado/entregue já saíram da prateleira). stock_reserve/stock_release: edição de itens no admin.
  if (action === "order_delete" || action === "stock_reserve" || action === "stock_release") {
    try {
      if (action === "order_delete") {
        const id = body.value;
        if (typeof id !== "string" && typeof id !== "number") return fail("Missing key value");
        const { data: o, error } = await supabase.from("orders").select("id,status,items").eq("id", id).maybeSingle();
        if (error) return fail(error.message, 500);
        if (!o) return json({ data: { deleted: false, released: false }, error: null });
        const { data: gone, error: delErr } = await supabase.from("orders").delete().eq("id", id).select("id");
        if (delErr) return fail(delErr.message, 500);
        const items = stockRows(o.items);
        const released = !!gone?.length && RELEASE_ON_DELETE.includes(o.status || "pendente") && items.length > 0;
        if (released) {
          const { error: relErr } = await supabase.rpc("release_stock", { p_items: items });
          if (relErr) return fail("Pedido removido, mas o estoque não voltou: " + relErr.message, 500);
        }
        return json({ data: { deleted: !!gone?.length, released }, error: null });
      }
      const items = stockRows(body.rows);
      if (!items.length) return fail("Invalid rows");
      const { data, error } = await supabase.rpc(action === "stock_reserve" ? "reserve_stock" : "release_stock", { p_items: items });
      if (error) return fail(error.message, 500);
      return json({ data, error: null });
    } catch (err) {
      return fail((err as Error).message, 500);
    }
  }

  const def = table ? TABLES[table] : undefined;
  if (!table || !def) return fail("Table not allowed", 403);
  const [key, orderCol] = def;
  const value = body.value;
  const hasValue = typeof value === "string" || typeof value === "number";

  try {
    let res;
    switch (action) {
      case "list":
        res = await supabase.from(table).select("*").order(orderCol, { ascending: orderCol === "sort_order" || orderCol === key });
        break;
      case "get":
        if (!hasValue) return fail("Missing key value");
        res = await supabase.from(table).select("*").eq(key, value).maybeSingle();
        break;
      case "insert": {
        const rows = Array.isArray(body.rows) ? body.rows : [body.rows];
        if (!rows.length || !rows.every(isRow)) return fail("Invalid rows");
        res = await supabase.from(table).insert(rows).select();
        break;
      }
      case "upsert": {
        const rows = Array.isArray(body.rows) ? body.rows : [body.rows];
        if (!rows.length || !rows.every(isRow)) return fail("Invalid rows");
        res = await supabase.from(table).upsert(rows, { onConflict: key }).select();
        break;
      }
      case "update":
        if (!hasValue || !isRow(body.patch)) return fail("Invalid update");
        res = await supabase.from(table).update(body.patch as Record<string, unknown>).eq(key, value).select();
        break;
      case "delete":
        if (!hasValue) return fail("Missing key value");
        res = await supabase.from(table).delete().eq(key, value);
        break;
      default:
        return fail("Unknown action");
    }
    return json({ data: res.data ?? null, error: res.error ? { message: res.error.message } : null });
  } catch (err) {
    return fail((err as Error).message, 500);
  }
});
