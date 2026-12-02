// Lógica pura do me-tracking-sync (sem rede, sem Deno): testada em tests/me-tracking-sync.test.mjs.
// Doc do ME (POST /me/shipment/tracking): resposta = objeto indexado pelo id da etiqueta, cada valor com
// id, protocol, status, tracking, melhorenvio_tracking, created_at, paid_at, generated_at, posted_at,
// delivered_at, canceled_at, expired_at. A doc NÃO lista os valores de `status` (só mostra "posted").

export type OrderRow = { id: string | number; code?: string | null; me_order_id?: string | null; tracking_code?: string | null };
export type MeEntry = Record<string, unknown>;
export type Verdict = {
  action: "delivered" | "none";
  me_status: string;          // status do ME em minúsculas ("" se ausente)
  reason: string;             // por que não é entregue (ou "ok")
  tracking: string;           // rastreio informado pelo ME ("" se não veio)
  problem: boolean;           // devolvido/não entregue/cancelado etc. (só informativo, nunca muda status)
};

// Status que BLOQUEIAM a entrega mesmo que delivered_at venha preenchido (suposição: nomes usuais do ME).
const BLOCKING = ["canceled", "cancelled", "undelivered", "returned", "expired", "suspended", "lost", "paused"];
const PROBLEM = ["undelivered", "returned", "lost", "suspended", "expired", "canceled", "cancelled"];

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/** "YYYY-MM-DD HH:MM:SS" (ou ISO) válido = data real; qualquer outra coisa = sem sinal. */
export function validDate(v: unknown): boolean {
  const s = str(v);
  if (!/^\d{4}-\d{2}-\d{2}([ T]\d{2}:\d{2}(:\d{2})?)?/.test(s)) return false;
  return Number.isFinite(Date.parse(s.replace(" ", "T")));
}

/** Sinal inequívoco de entrega: status "delivered" OU delivered_at com data válida, sem status bloqueante. */
export function classifyEntry(entry: unknown): Verdict {
  if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
    return { action: "none", me_status: "", reason: "sem resposta", tracking: "", problem: false };
  }
  const e = entry as MeEntry;
  const me_status = str(e.status).toLowerCase();
  const tracking = str(e.tracking) || str(e.self_tracking);
  const problem = PROBLEM.includes(me_status);
  const base = { me_status, tracking, problem };
  if (BLOCKING.includes(me_status)) return { action: "none", reason: "status " + me_status, ...base };
  if (me_status === "delivered") return { action: "delivered", reason: "ok", ...base };
  if (validDate(e.delivered_at)) return { action: "delivered", reason: "ok", ...base };
  return { action: "none", reason: "ainda não entregue", ...base };
}

/** Agrupa pedidos pelo me_order_id (uma etiqueta pode servir vários pedidos). Ignora vazio. */
export function groupByMeOrder<T extends OrderRow>(rows: T[]): Map<string, T[]> {
  const m = new Map<string, T[]>();
  for (const r of rows || []) {
    const k = str(r?.me_order_id);
    if (!k) continue;
    if (!m.has(k)) m.set(k, []);
    m.get(k)!.push(r);
  }
  return m;
}

export function chunk<T>(arr: T[], n: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
  return out;
}

export type Plan = {
  me_order_id: string;
  ids: (string | number)[];                  // pedidos do grupo
  mark_delivered: boolean;
  tracking_fill: { tracking: string; ids: (string | number)[] } | null; // só pedidos com tracking_code vazio
  verdict: Verdict;
};

/** Resposta do ME + grupos → plano de ações. Id ausente na resposta = "none" (não mexe). */
export function buildPlan<T extends OrderRow>(groups: Map<string, T[]>, resp: unknown): Plan[] {
  const r = resp && typeof resp === "object" && !Array.isArray(resp) ? (resp as Record<string, unknown>) : {};
  const plans: Plan[] = [];
  for (const [meId, rows] of groups) {
    const verdict = classifyEntry(Object.prototype.hasOwnProperty.call(r, meId) ? r[meId] : undefined);
    const empties = rows.filter((o) => !str(o.tracking_code)).map((o) => o.id);
    plans.push({
      me_order_id: meId,
      ids: rows.map((o) => o.id),
      mark_delivered: verdict.action === "delivered",
      tracking_fill: verdict.tracking && empties.length ? { tracking: verdict.tracking, ids: empties } : null,
      verdict,
    });
  }
  return plans;
}
