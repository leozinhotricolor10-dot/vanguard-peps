import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { buildPlan, chunk, groupByMeOrder, type Plan } from "./logic.ts";

// Marca pedidos 'enviado' como 'entregue' consultando o Melhor Envios (POST /me/shipment/tracking).
// Chamada pelo pg_cron a cada 2 h (sql/me_tracking_cron.sql), mesmo esquema do atenas-payout:
// sem autenticação própria, secrets só do ambiente. Só ação possível: enviado -> entregue (update com
// guarda status='enviado') e preencher tracking_code vazio. Não toca em pagamento, pontos, estoque,
// total nem manda WhatsApp. Corpo aceito: {"dry_run":true} (não grava; devolve só contagens por status do ME:
// a função é aberta e o código do pedido dá acesso ao rastreio público, então nunca sai daqui).
const ME_TOKEN = Deno.env.get("MELHORENVIOS_TOKEN");
const ME_BASE = "https://www.melhorenvio.com.br/api/v2";
const BATCH = 20;
const MAX_ORDERS = 400;

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

async function meTracking(ids: string[]): Promise<unknown> {
  const res = await fetch(`${ME_BASE}/me/shipment/tracking`, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${ME_TOKEN}`,
      "Content-Type": "application/json",
      "Accept": "application/json",
      "User-Agent": "VanguardPeptides/1.0",
    },
    body: JSON.stringify({ orders: ids }),
  });
  if (!res.ok) throw new Error("ME HTTP " + res.status);
  return await res.json();
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ ok: false, error: "Method not allowed" }, 405);
  try {
    if (!ME_TOKEN) return json({ ok: false, error: "not configured" }, 500);
    let dry = false;
    try { dry = (await req.json())?.dry_run === true; } catch { /* corpo vazio = execução normal */ }

    const { data: rows, error } = await supabase
      .from("orders")
      .select("id, status, me_order_id, tracking_code")
      // simulação inclui os já entregues, para conferir como o ME os devolve
      .in("status", dry ? ["enviado", "entregue"] : ["enviado"])
      .order("created_at", { ascending: false })
      .not("me_order_id", "is", null)
      .neq("me_order_id", "")
      .limit(MAX_ORDERS);
    if (error) throw new Error("select orders");

    const groups = groupByMeOrder(rows || []);
    const meIds = [...groups.keys()];
    const plans: Plan[] = [];
    let batchErrors = 0;

    for (const part of chunk(meIds, BATCH)) {
      const sub = new Map(part.map((k) => [k, groups.get(k)!]));
      let resp: unknown = null;
      try { resp = await meTracking(part); } catch (e) { batchErrors++; console.error("[me-tracking-sync]", (e as Error).message); }
      // lote com erro: resp=null -> todos "sem resposta" (nada muda)
      plans.push(...buildPlan(sub, resp));
    }

    let delivered = 0, tracked = 0, writeErrors = 0;
    if (!dry) {
      for (const p of plans) {
        try {
          if (p.tracking_fill) {
            const { error: e1 } = await supabase.from("orders").update({ tracking_code: p.tracking_fill.tracking })
              .in("id", p.tracking_fill.ids).eq("status", "enviado");
            if (e1) throw e1; else tracked += p.tracking_fill.ids.length;
          }
          if (p.mark_delivered) {
            const { data: up, error: e2 } = await supabase.from("orders").update({ status: "entregue" })
              .in("id", p.ids).eq("status", "enviado").select("id");
            if (e2) throw e2; else delivered += (up || []).length;
          }
        } catch { writeErrors++; }
      }
    }

    const out: Record<string, unknown> = { ok: true, dry_run: dry, checked: meIds.length, delivered_orders: delivered, tracking_filled: tracked, batch_errors: batchErrors, write_errors: writeErrors };
    if (dry) {
      const summary: Record<string, number> = {};
      const stById = new Map((rows || []).map((o: { id: unknown; status?: string }) => [String(o.id), o.status]));
      for (const p of plans) {
        for (const id of p.ids) {
          const k = `${stById.get(String(id))} | ME: ${p.verdict.me_status || "sem status"} -> ${p.mark_delivered ? "entregue" : "nada"}`;
          summary[k] = (summary[k] || 0) + 1;
        }
      }
      out.summary = summary;
    }
    return json(out);
  } catch (err) {
    console.error("[me-tracking-sync]", (err as Error)?.message);
    return json({ ok: false, error: "internal" }, 500);
  }
});
