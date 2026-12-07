// Trava contra adivinhar a senha do admin. CÓPIA IDÊNTICA em verify-admin, admin-db, me-senders e
// melhorenvios-proxy (tests/admin-lock.test.ts confere). Mudou aqui? Copie para as 4 pastas.
// - Por IP: 5 erros = 15 min fechado (tabela admin_rate_limits, como antes).
// - Geral (todos os IPs juntos): 30 erros na janela de 1 h fecham o login até a janela acabar.
//   Conta pela função SQL order_rate_hit (atômica, sql/create_order_guards.sql); senha certa nunca conta.
// deno-lint-ignore-file no-explicit-any
type Db = { from: (t: string) => any; rpc: (fn: string, args: unknown) => any };

export const MAX_ATTEMPTS = 5;
export const LOCKOUT_MS = 15 * 60 * 1000;
export const GLOBAL_RULE = { key: "adminpw1h:global", window: 3600, max: 30 };

// IP do cliente (igual ao clientIp do create-order/guards.ts). cf-connecting-ip / x-real-ip são postos
// pela borda; o 1º item do x-forwarded-for pode vir do próprio cliente, por isso fica por último.
export function clientIp(get: (h: string) => string | null | undefined): string {
  const pick = (v: string | null | undefined) => (v || "").trim();
  return pick(get("cf-connecting-ip")) || pick(get("x-real-ip")) ||
    pick((get("x-forwarded-for") || "").split(",")[0]) || "unknown";
}

export type LockState = { ip: string; attempts: number; locked: boolean };

// Lê as duas travas antes de conferir a senha. Erro ao ler o contador geral = não trava (não prende o dono).
export async function lockState(db: Db, ip: string, now = Date.now()): Promise<LockState> {
  const [{ data: rl }, g] = await Promise.all([
    db.from("admin_rate_limits").select("attempts, locked_until").eq("ip", ip).maybeSingle(),
    db.from("order_rate_limits").select("hits, window_start").eq("key", GLOBAL_RULE.key).maybeSingle(),
  ]);
  const ipLocked = !!rl?.locked_until && Date.parse(rl.locked_until) > now;
  const gRow = g?.error ? null : g?.data;
  const globalLocked = !!gRow && (gRow.hits || 0) >= GLOBAL_RULE.max &&
    Date.parse(gRow.window_start) + GLOBAL_RULE.window * 1000 > now;
  return { ip, attempts: rl?.attempts || 0, locked: ipLocked || globalLocked };
}

// Senha errada: soma 1 no IP e 1 no contador geral
export async function recordFail(db: Db, s: LockState, now = Date.now()): Promise<void> {
  const attempts = s.attempts + 1;
  const locked_until = attempts >= MAX_ATTEMPTS ? new Date(now + LOCKOUT_MS).toISOString() : null;
  await db.from("admin_rate_limits").upsert(
    { ip: s.ip, attempts, locked_until, updated_at: new Date(now).toISOString() },
    { onConflict: "ip" },
  );
  try {
    const { error } = await db.rpc("order_rate_hit", { p_rules: [GLOBAL_RULE] });
    if (error) console.warn("[admin-lock] contador geral indisponível:", error.message);
  } catch (e) {
    console.warn("[admin-lock] contador geral falhou:", (e as Error)?.message);
  }
}
