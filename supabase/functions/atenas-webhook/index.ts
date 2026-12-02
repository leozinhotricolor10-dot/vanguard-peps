import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { ATENAS_SHOP, baseCode, getPix, sameAmount } from "./atenas.ts";

// Webhook da Atenas Pay: baixa automática do PIX (pendente → pago) + pontos VG.
// Publicar com --no-verify-jwt (quem chama é a Atenas, sem JWT do Supabase).
// A conta Atenas é compartilhada: eventos de outra subconta ou de pedido inexistente → 200 e ignora.
// Respostas: 2xx encerra; 4xx encerra sem retentar; 5xx/timeout a Atenas retenta (até ~7 dias).
const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const SIG_TOLERANCE_S = 300;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

// ── Assinatura: X-Webhook-Signature: t=<unix>,v1=<hex HMAC-SHA256("<t>.<corpo cru>")> ──
function parseSig(h: string | null): { t: number; v1: string[] } | null {
  if (!h) return null;
  let t = NaN;
  const v1: string[] = [];
  for (const part of h.split(",")) {
    const [k, ...rest] = part.trim().split("=");
    const v = rest.join("=").trim();
    if (k === "t") t = Number(v);
    else if (k === "v1" && /^[0-9a-fA-F]{64}$/.test(v)) v1.push(v.toLowerCase());
  }
  return Number.isFinite(t) && v1.length ? { t, v1 } : null;
}

async function hmacHex(secret: string, text: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(text)));
  return Array.from(sig, (b) => b.toString(16).padStart(2, "0")).join("");
}

// Comparação em tempo constante (mesmo tamanho: 64 hex)
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function validSignature(raw: string, header: string | null, secret: string): Promise<boolean> {
  const sig = parseSig(header);
  if (!sig) return false;
  if (Math.abs(Math.floor(Date.now() / 1000) - sig.t) > SIG_TOLERANCE_S) return false;
  const expected = await hmacHex(secret, `${sig.t}.${raw}`);
  let ok = false;
  for (const v of sig.v1) ok = safeEqual(expected, v) || ok; // sem curto-circuito
  return ok;
}

// ── Pontos VG: mesma regra do awardPoints do admin (07-precos-pontos-preorders.part.jsx) ──
// pts = floor(|total| × points_config.rate); soma em customers.points e total_spent.
// Idempotente: só credita quem conseguir virar orders.points_awarded de false para true.
function parseRate(raw: unknown): number {
  try {
    const v = typeof raw === "string" ? JSON.parse(raw) : raw;
    const r = Number((v as { rate?: unknown })?.rate);
    if (Number.isFinite(r) && r >= 0 && r <= 100) return r;
  } catch { /* padrão */ }
  return 1;
}

// deno-lint-ignore no-explicit-any
async function awardPoints(order: Record<string, any>) {
  const cpf = String(order.cpf ?? "").replace(/\D/g, "");
  if (cpf.length !== 11) return;
  const total = Number(order.total) || 0;
  const { data: cfg } = await supabase.from("site_config").select("value").eq("key", "points_config").maybeSingle();
  const pts = Math.floor(Math.abs(total) * parseRate(cfg?.value));
  if (pts <= 0) return;

  const { data: claimed, error: claimErr } = await supabase.from("orders").update({ points_awarded: true })
    .eq("id", order.id).eq("points_awarded", false).select("id");
  if (claimErr) { console.warn("[atenas-webhook] pontos: flag indisponível:", claimErr.message); return; }
  if (!claimed?.length) return; // já creditado (admin ou entrega anterior)

  const info = { name: order.buyer_name || "", phone: order.phone || "", email: order.email || "" };
  for (let i = 0; i < 4; i++) {
    const { data: ex } = await supabase.from("customers").select("points,total_spent").eq("cpf", cpf).maybeSingle();
    if (ex) {
      const { data: upd } = await supabase.from("customers")
        .update({ points: (ex.points || 0) + pts, total_spent: (Number(ex.total_spent) || 0) + total, ...info })
        .eq("cpf", cpf).eq("points", ex.points ?? 0).select("cpf");
      if (upd?.length) return;
    } else {
      const { error } = await supabase.from("customers").insert({ cpf, ...info, points: pts, total_spent: total });
      if (!error) return;
    }
  }
  // Não conseguiu creditar: devolve a flag para o admin poder creditar ao conferir
  await supabase.from("orders").update({ points_awarded: false }).eq("id", order.id);
  console.error("[atenas-webhook] falha ao creditar pontos do pedido", order.code);
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const secret = Deno.env.get("ATENAS_WEBHOOK_SECRET");
  if (!secret) { console.error("[atenas-webhook] ATENAS_WEBHOOK_SECRET ausente"); return json({ error: "Not configured" }, 500); }

  const raw = await req.text();
  if (!(await validSignature(raw, req.headers.get("x-webhook-signature"), secret))) {
    return json({ error: "Invalid signature" }, 401);
  }

  // deno-lint-ignore no-explicit-any
  let ev: Record<string, any>;
  try { ev = JSON.parse(raw); } catch { return json({ error: "Invalid JSON" }, 400); }

  const event = ev.event || req.headers.get("x-webhook-event");
  if (event !== "payment.confirmed") return json({ ok: true, ignored: "event" });
  if (ev.shop_external_ref !== ATENAS_SHOP) return json({ ok: true, ignored: "shop" });
  const txId = String(ev.transaction_id || "");
  const code = baseCode(ev.external_id);
  if (!txId || !code) return json({ ok: true, ignored: "external_id" });

  // Idempotência: 1 linha por transação. Conflito = já processado.
  const { error: evErr } = await supabase.from("payment_events").insert({ event_key: txId, payload: ev });
  if (evErr) {
    if (evErr.code === "23505") return json({ ok: true, duplicate: true });
    console.error("[atenas-webhook] payment_events:", evErr.message);
    return json({ error: "db" }, 500);
  }
  // Erro inesperado daqui pra frente: apaga o registro para a Atenas poder retentar
  const undo = () => supabase.from("payment_events").delete().eq("event_key", txId);

  try {
    const { data: order, error: oErr } = await supabase.from("orders")
      .select("id,code,status,total,cpf,buyer_name,phone,email,paid_at,points_awarded").eq("code", code).maybeSingle();
    if (oErr) throw new Error(oErr.message);
    if (!order) { console.warn("[atenas-webhook] pedido inexistente", code); return json({ ok: true, ignored: "order" }); }

    // Não confia só no corpo: reconsulta a cobrança na Atenas
    const tx = await getPix(txId);
    if (!tx) throw new Error("consulta Atenas indisponível"); // 500 → retenta depois
    const txShop = tx.shop_external_ref ?? ATENAS_SHOP;
    if (tx.status !== "paid" || txShop !== ATENAS_SHOP || baseCode(tx.external_id ?? ev.external_id) !== code) {
      console.warn("[atenas-webhook] cobrança não confere", code, tx.status);
      return json({ ok: true, ignored: "tx" });
    }
    if (!sameAmount(tx.amount, order.total)) {
      console.warn("[atenas-webhook] valor diferente do pedido", code, tx.amount, order.total);
      return json({ ok: true, ignored: "amount" });
    }

    const paidAt = tx.paid_at || ev.paid_at || new Date().toISOString();
    const meta = {
      paid_at: paidAt,
      pix_e2e: ev.end_to_end_id ? String(ev.end_to_end_id).slice(0, 80) : null,
      payer_name: String(tx.payer_name || ev.payer_name || "").slice(0, 120) || null,
      pix_tx_id: txId,
      pix_qr: null, // QR não serve mais; não pesa na lista do admin
    };
    // Só vira "pago" quem ainda está pendente (admin pode ter marcado antes)
    const { data: upd, error: uErr } = await supabase.from("orders")
      .update({ status: "pago", ...meta }).eq("id", order.id).eq("status", "pendente").select("id");
    if (uErr) throw new Error(uErr.message);
    if (upd?.length) {
      await awardPoints(order);
      console.log("[atenas-webhook] pago", code);
    } else if (!order.paid_at) {
      // Já não estava pendente: só registra os dados do pagamento
      await supabase.from("orders").update(meta).eq("id", order.id);
      console.log("[atenas-webhook] pedido já não estava pendente", code, order.status);
    }
    return json({ ok: true });
  } catch (e) {
    console.error("[atenas-webhook] erro:", (e as Error)?.message);
    await undo();
    return json({ error: "internal" }, 500);
  }
});
