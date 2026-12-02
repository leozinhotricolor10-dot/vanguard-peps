// Atenas Pay — endpoints da SUBCONTA "vanguard" (saldo, saque, histórico de saques).
// Copiado IDÊNTICO em atenas-payout/ e admin-db/ (as Edge Functions não compartilham módulos;
// tests/atenas-payout.test.mjs confere). Mudou aqui = copiar para a outra pasta.
//
// A conta Atenas é compartilhada com outra operação: aqui só /api/shops/vanguard/*,
// NUNCA /api/wallet nem /api/withdrawals (seriam da conta inteira).
// Chave: secret ATENAS_PAYOUT_KEY (escopos Saldo + Subcontas + Saques), nunca no código.

const BASE = "https://atenaspay.com.br";
export const PAYOUT_SHOP = "vanguard";
const TIMEOUT_MS = 10_000;

export type ShopResult = { ok: boolean; status: number; data: Record<string, unknown> | null };

async function shopCall(path: string, init: RequestInit = {}): Promise<ShopResult> {
  const key = Deno.env.get("ATENAS_PAYOUT_KEY");
  if (!key) return { ok: false, status: 0, data: null };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${BASE}/api/shops/${PAYOUT_SHOP}${path}`, {
      ...init,
      signal: ctrl.signal,
      headers: { "Content-Type": "application/json", "x-api-key": key, ...(init.headers || {}) },
    });
    let data: Record<string, unknown> | null = null;
    try { data = await res.json(); } catch { /* corpo vazio/não JSON */ }
    return { ok: res.ok, status: res.status, data };
  } catch (e) {
    console.warn("[atenas-shop] falha de rede:", path.split("?")[0], (e as Error)?.name);
    return { ok: false, status: 0, data: null };
  } finally {
    clearTimeout(timer);
  }
}

/** GET /api/shops/vanguard/balance → {wallet_balance, retained_balance, awaiting_release, ...} */
export const shopBalance = () => shopCall("/balance", { method: "GET" });

/** POST /api/shops/vanguard/withdraw (correlation_id idempotente). */
export const shopWithdraw = (body: { amount: number; pix_key: string; pix_key_type: string; correlation_id: string }) =>
  shopCall("/withdraw", { method: "POST", body: JSON.stringify(body) });

/** GET /api/shops/vanguard/withdrawals → {withdrawals:[{id, amount, fee, net_amount, status, failure_reason, ...}]} */
export const shopWithdrawals = (page = 1, limit = 50) =>
  shopCall(`/withdrawals?page=${page}&limit=${limit}`, { method: "GET" });
