// Atenas Pay (PIX com baixa automática) — helper compartilhado por CÓPIA.
// As Edge Functions não compartilham módulos: este arquivo existe idêntico em
// create-order/, public-api/, admin-db/ e atenas-webhook/. Mudou aqui = copiar para as outras.
//
// A conta Atenas é compartilhada com outra operação: todo PIX do Vanguard vai na
// subconta shop_id "vanguard" e o webhook ignora o que não for dela.
// A chave (ATENAS_API_KEY, escopo só cobranças) fica em secret do Supabase, nunca no código.

const BASE = "https://atenaspay.com.br";
export const ATENAS_SHOP = "vanguard";
export const ATENAS_WEBHOOK_URL = "https://aumubzvdhzvtnqfzqeqd.supabase.co/functions/v1/atenas-webhook";
export const PIX_EXPIRATION_S = 1800; // 30 min
const TIMEOUT_MS = 8000;
// Margem: PIX que vence em menos de 1 min já conta como vencido (cliente não teria tempo de pagar)
const EXPIRY_MARGIN_MS = 60_000;

export type AtenasTx = {
  id: string;
  txid?: string;
  external_id?: string;
  amount?: number;
  status?: string; // pending | paid | expired | cancelled
  pix_copia_cola?: string;
  qr_code_base64?: string;
  expires_at?: string;
  paid_at?: string | null;
  payer_name?: string | null;
  shop_id?: string;
  shop_external_ref?: string;
};

type CallResult = { ok: boolean; status: number; data: Record<string, unknown> | null };

async function call(path: string, init: RequestInit = {}): Promise<CallResult> {
  const key = Deno.env.get("ATENAS_API_KEY");
  if (!key) return { ok: false, status: 0, data: null };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(BASE + path, {
      ...init,
      signal: ctrl.signal,
      headers: { "Content-Type": "application/json", "x-api-key": key, ...(init.headers || {}) },
    });
    let data: Record<string, unknown> | null = null;
    try { data = await res.json(); } catch { /* corpo vazio/não JSON */ }
    return { ok: res.ok, status: res.status, data };
  } catch (e) {
    console.warn("[atenas] falha de rede:", path.split("/").slice(0, 3).join("/"), (e as Error)?.name);
    return { ok: false, status: 0, data: null };
  } finally {
    clearTimeout(timer);
  }
}

const asTx = (v: unknown): AtenasTx | null => {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const tx = (o.transaction && typeof o.transaction === "object" ? o.transaction : o) as AtenasTx;
  return tx && typeof tx.id === "string" ? tx : null;
};

/** Consulta uma cobrança por uuid, txid ou external_id. null = não achou / erro. */
export async function getPix(id: string): Promise<AtenasTx | null> {
  if (!id) return null;
  const r = await call(`/api/pix/${encodeURIComponent(id)}`, { method: "GET" });
  if (!r.ok) {
    if (r.status) console.warn("[atenas] GET pix status", r.status);
    return null;
  }
  return asTx(r.data);
}

/** Cria uma cobrança PIX na subconta vanguard. null = falhou (quem chama segue sem PIX). */
export async function createPix(p: { amount: number; externalId: string; description: string }): Promise<AtenasTx | null> {
  const amount = Math.round(Number(p.amount) * 100) / 100;
  if (!Number.isFinite(amount) || amount < 1) return null;
  const r = await call("/api/pix/create", {
    method: "POST",
    body: JSON.stringify({
      amount,
      description: p.description,
      external_id: p.externalId,
      webhook_url: ATENAS_WEBHOOK_URL,
      expiration: PIX_EXPIRATION_S,
      shop_id: ATENAS_SHOP,
    }),
  });
  if (r.ok) return asTx(r.data);
  // 409 = external_id já usado (ex.: timeout numa tentativa anterior que chegou lá): pega a existente
  if (r.status === 409) return await getPix(p.externalId);
  if (r.status) console.warn("[atenas] create pix status", r.status, (r.data as { error?: unknown })?.error ?? "");
  return null;
}

// ── Regras do pedido ────────────────────────────────────────────────────────
const EXT_RE = /^(VG-[A-Z0-9]{6})(?:-(\d{1,3}))?$/;

/** "VG-ABC123-2" → "VG-ABC123". null se não for um código do Vanguard. */
export function baseCode(externalId: unknown): string | null {
  const m = EXT_RE.exec(String(externalId ?? "").trim().toUpperCase());
  return m ? m[1] : null;
}

/** Próximo external_id: sem PIX anterior = o próprio código; depois code-2, code-3... */
export function nextExternalId(code: string, current: unknown): string {
  const m = EXT_RE.exec(String(current ?? ""));
  if (!m) return code;
  const n = m[2] ? parseInt(m[2], 10) : 1;
  return `${code}-${n + 1}`;
}

export const pixValid = (expiresAt: unknown, now = Date.now()) => {
  const t = expiresAt ? new Date(String(expiresAt)).getTime() : NaN;
  return Number.isFinite(t) && t - EXPIRY_MARGIN_MS > now;
};

const qrDataUri = (b64: unknown) => {
  const s = String(b64 || "");
  if (!s) return null;
  return s.startsWith("data:") ? s : `data:image/png;base64,${s}`;
};

export const round2 = (v: unknown) => Math.round(Number(v) * 100) / 100;
export const sameAmount = (a: unknown, b: unknown) => Math.abs(round2(a) - round2(b)) <= 0.01;

/** Colunas do pedido a gravar depois de criar/obter uma cobrança. */
export function orderPixPatch(tx: AtenasTx, externalId: string, total: number) {
  const exp = tx.expires_at && !isNaN(new Date(tx.expires_at).getTime())
    ? new Date(tx.expires_at).toISOString()
    : new Date(Date.now() + PIX_EXPIRATION_S * 1000).toISOString();
  return {
    pix_tx_id: tx.id,
    pix_external_id: tx.external_id || externalId,
    pix_amount: round2(tx.amount ?? total),
    pix_copia_cola: tx.pix_copia_cola || null,
    pix_qr: qrDataUri(tx.qr_code_base64),
    pix_expires_at: exp,
  };
}

type PixOrder = {
  status?: string | null; total?: unknown; pix_amount?: unknown;
  pix_copia_cola?: string | null; pix_qr?: string | null; pix_expires_at?: string | null;
};

/** O que a loja/admin recebe do PIX de um pedido: só se pendente, não vencido e com o valor do total atual. */
export function pixView(o: PixOrder) {
  if ((o.status || "pendente") !== "pendente" || !o.pix_copia_cola || !pixValid(o.pix_expires_at)) return null;
  if (o.pix_amount != null && o.total != null && !sameAmount(o.pix_amount, o.total)) return null;
  return { copia_cola: o.pix_copia_cola, qr: o.pix_qr || null, expires_at: o.pix_expires_at };
}

/**
 * Cria um PIX novo para o pedido (code, total) a partir do external_id atual.
 * Tenta até 3 external_ids seguidos caso a Atenas devolva uma cobrança existente que não sirva
 * (paga/vencida). Devolve o patch para gravar no pedido, ou null.
 */
export async function issueOrderPix(code: string, total: number, currentExternalId: unknown) {
  let ext = nextExternalId(code, currentExternalId);
  for (let i = 0; i < 3; i++) {
    const tx = await createPix({ amount: total, externalId: ext, description: `Pedido ${code}` });
    if (!tx) return null;
    const usable = (tx.status || "pending") === "pending" && tx.pix_copia_cola &&
      (tx.amount == null || sameAmount(tx.amount, total)) &&
      pixValid(tx.expires_at ?? new Date(Date.now() + PIX_EXPIRATION_S * 1000).toISOString());
    if (usable) return orderPixPatch(tx, ext, total);
    ext = nextExternalId(code, ext);
  }
  return null;
}
