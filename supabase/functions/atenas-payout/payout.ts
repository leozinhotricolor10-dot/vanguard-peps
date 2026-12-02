// Saque da subconta Atenas "vanguard" para a chave PIX do dono — lógica única.
// Copiado IDÊNTICO em atenas-payout/ (cron) e admin-db/ (status, config e "Sacar agora");
// tests/atenas-payout.test.mjs confere. Mudou aqui = copiar para a outra pasta.
//
// Regras de segurança (valem mesmo que um estranho chame a função):
// - chave PIX, tipo e valor NUNCA vêm da requisição: chave/tipo de secrets, valor = saldo sacável;
// - cron só saca com payout_config.enabled e respeitando every_hours; manual (admin) ignora os dois,
//   mas nenhum saque sai a menos de 10 min do anterior;
// - trava: linha "running" com correlation_id único por janela de 10 min (duas execuções juntas
//   não sacam em dobro) + reconferência depois de gravar a trava;
// - status "processing" da Atenas = saldo já debitado: nunca retentar, só reconciliar depois.
import { shopBalance, shopWithdraw, shopWithdrawals } from "./atenas-shop.ts";

export const PAYOUT_ABS_MIN = 10;               // mínimo da Atenas (R$)
export const PAYOUT_MIN_GAP_MS = 10 * 60_000;   // nenhum saque a menos de 10 min do anterior
export const PAYOUT_DEFAULTS = { enabled: false, min_amount: 50, every_hours: 1 };
const OPEN_STATUSES = ["running", "processing", "pending", "unknown"];
const IGNORED_FOR_GAP = ["failed", "skipped"];

export type PayoutConfig = { enabled: boolean; min_amount: number; every_hours: number };
// deno-lint-ignore no-explicit-any
type Db = any;

/** site_config.payout_config (texto JSON ou objeto) → config válida; inválido/ausente = padrão (desligado). */
export function parsePayoutConfig(v: unknown): PayoutConfig {
  let o: Record<string, unknown> = {};
  try { o = (typeof v === "string" ? JSON.parse(v) : v) as Record<string, unknown> || {}; } catch { /* padrão */ }
  const min = Number(o.min_amount);
  const hrs = Number(o.every_hours);
  return {
    enabled: o.enabled === true,
    min_amount: Number.isFinite(min) && min >= PAYOUT_ABS_MIN ? Math.round(min * 100) / 100 : PAYOUT_DEFAULTS.min_amount,
    every_hours: Number.isFinite(hrs) && hrs >= 1 && hrs <= 168 ? hrs : PAYOUT_DEFAULTS.every_hours,
  };
}

/** Validação do que o admin manda salvar. Devolve a config ou a mensagem de erro. */
export function validatePayoutConfig(v: unknown): { config?: PayoutConfig; error?: string } {
  if (!v || typeof v !== "object" || Array.isArray(v)) return { error: "Config inválida" };
  const o = v as Record<string, unknown>;
  if (typeof o.enabled !== "boolean") return { error: "enabled deve ser verdadeiro/falso" };
  const min = Number(o.min_amount);
  if (!Number.isFinite(min) || min < PAYOUT_ABS_MIN) return { error: `Mínimo deve ser pelo menos R$ ${PAYOUT_ABS_MIN}` };
  const hrs = Number(o.every_hours);
  if (!Number.isInteger(hrs) || hrs < 1 || hrs > 168) return { error: "Intervalo deve ser de 1 a 168 horas (inteiro)" };
  return { config: { enabled: o.enabled, min_amount: Math.round(min * 100) / 100, every_hours: hrs } };
}

export async function readPayoutConfig(db: Db): Promise<PayoutConfig> {
  const { data } = await db.from("site_config").select("value").eq("key", "payout_config").maybeSingle();
  return parsePayoutConfig(data?.value);
}

/** Valor sacável em 2 casas, sempre para baixo (nunca pede mais que o saldo). */
export const floor2 = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.floor(n * 100 + 1e-6) / 100 : 0;
};
const num = (v: unknown) => (v == null || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));

/** Chave PIX mascarada: só os 4 últimos caracteres. */
export const maskKey = (k: unknown) => {
  const s = String(k || "");
  return s ? "••••" + s.slice(-4) : "";
};

/** correlation_id da janela de 10 min (UTC): payout-YYYYMMDDHHm */
export function payoutSlot(now: number) {
  const d = new Date(now);
  const p = (n: number) => String(n).padStart(2, "0");
  return `payout-${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}${p(d.getUTCHours())}${Math.floor(d.getUTCMinutes() / 10)}`;
}

/** Resposta de erro da Atenas → texto legível para o histórico. */
export function withdrawError(status: number, data: Record<string, unknown> | null): { status: string; error: string } {
  const raw = JSON.stringify(data ?? {});
  const msg = String((data?.error as string) || (data?.message as string) || "").slice(0, 200);
  if (status === 429) {
    const s = Number(data?.cooldown_seconds);
    return { status: "skipped", error: `Atenas em espera entre saques${Number.isFinite(s) ? ` (${s}s)` : ""}` };
  }
  if (status === 400 && raw.includes("MED_ACIMA_DO_NORMAL")) {
    return { status: "failed", error: "Saque bloqueado pela Atenas (MED acima do normal): falar com o suporte" };
  }
  if (status === 403) return { status: "failed", error: "Saques desabilitados ou KYC pendente na Atenas" };
  if (status === 502) return { status: "failed", error: "Gateway da Atenas falhou (502); tenta de novo no próximo ciclo" };
  if (status === 0) return { status: "unknown", error: "Sem resposta da Atenas (rede/timeout): conferir no painel antes de sacar de novo" };
  return { status: "failed", error: `Atenas recusou (${status})${msg ? ": " + msg : ""}` };
}

/** Atualiza payouts em aberto com o histórico de saques da subconta. */
export async function reconcilePayouts(db: Db, now = Date.now()) {
  const { data: open } = await db.from("payouts").select("*").in("status", OPEN_STATUSES);
  if (!open?.length) return 0;
  const r = await shopWithdrawals(1, 50);
  const list = Array.isArray(r.data?.withdrawals) ? r.data!.withdrawals as Record<string, unknown>[] : null;
  if (!r.ok || !list) return 0;
  let n = 0;
  for (const p of open) {
    const w = list.find((x) => (p.withdrawal_id && String(x.id) === String(p.withdrawal_id)) ||
      (p.correlation_id && x.correlation_id === p.correlation_id));
    let patch: Record<string, unknown> | null = null;
    if (w) {
      const st = String(w.status || p.status);
      patch = {
        status: st,
        withdrawal_id: p.withdrawal_id || (w.id != null ? String(w.id) : null),
        amount: num(w.amount) ?? p.amount,
        fee: num(w.fee) ?? p.fee,
        error: st === "failed" ? String(w.failure_reason || "Saque falhou na Atenas").slice(0, 300) : null,
      };
    } else if (p.status === "running" && now - new Date(p.created_at).getTime() > 15 * 60_000) {
      // Trava esquecida (função caiu no meio): não dá para saber se a Atenas recebeu.
      patch = { status: "unknown", error: "Execução interrompida: conferir no painel da Atenas" };
    }
    if (!patch) continue;
    const changed = Object.keys(patch).some((k) => String(patch![k] ?? "") !== String(p[k] ?? ""));
    if (!changed) continue;
    await db.from("payouts").update(patch).eq("id", p.id);
    n++;
  }
  return n;
}

export type PayoutResult = {
  ok: boolean;
  skipped?: string;
  status?: string;
  amount?: number;
  fee?: number | null;
  error?: string;
  id?: string;
};

/**
 * Executa um saque (cron ou admin). Não recebe valor nem chave: tudo vem do saldo e dos secrets.
 * Devolve o que aconteceu; só grava linha em payouts quando chega a tentar o saque.
 */
export async function runPayout(db: Db, trigger: "cron" | "admin", now = Date.now()): Promise<PayoutResult> {
  const pixKey = Deno.env.get("ATENAS_PAYOUT_PIX_KEY");
  const pixType = Deno.env.get("ATENAS_PAYOUT_PIX_TYPE");
  if (!Deno.env.get("ATENAS_PAYOUT_KEY") || !pixKey || !pixType) return { ok: false, error: "Saque não configurado (secrets)" };

  const cfg = await readPayoutConfig(db);
  if (trigger === "cron" && !cfg.enabled) return { ok: true, skipped: "disabled" };

  await reconcilePayouts(db, now);

  // Frequência no servidor: cron = every_hours; manual = 10 min. Sempre pelo menos 10 min.
  const gapMs = trigger === "cron" ? Math.max(cfg.every_hours * 3_600_000, PAYOUT_MIN_GAP_MS) : PAYOUT_MIN_GAP_MS;
  const recent = async (since: number) => {
    const { data } = await db.from("payouts").select("id,created_at,status").gte("created_at", new Date(since).toISOString());
    return ((data || []) as { id: string; status: string }[]).filter((p) => !IGNORED_FOR_GAP.includes(p.status));
  };
  if ((await recent(now - gapMs)).length) return { ok: true, skipped: "too_soon" };

  const bal = await shopBalance();
  if (!bal.ok || !bal.data) return { ok: false, error: `Saldo indisponível (${bal.status || "rede"})` };
  const balance = floor2(bal.data.wallet_balance);
  const min = trigger === "cron" ? Math.max(cfg.min_amount, PAYOUT_ABS_MIN) : PAYOUT_ABS_MIN;
  if (balance < min) return { ok: true, skipped: "below_min", amount: balance };

  // Trava: correlation_id único por janela de 10 min
  const correlation_id = payoutSlot(now);
  const created_at = new Date(now).toISOString();
  const { data: ins, error: lockErr } = await db.from("payouts")
    .insert({ trigger, status: "running", correlation_id, amount: balance, balance_before: balance, created_at })
    .select("id");
  const id = ins?.[0]?.id as string | undefined;
  if (lockErr || !id) return { ok: true, skipped: "locked" };
  // Reconferência: se outra execução gravou trava junto, as duas desistem (melhor nenhum saque que dois)
  if ((await recent(now - PAYOUT_MIN_GAP_MS)).some((p) => p.id !== id)) {
    await db.from("payouts").update({ status: "skipped", error: "Execução simultânea" }).eq("id", id);
    return { ok: true, skipped: "concurrent" };
  }

  const r = await shopWithdraw({ amount: balance, pix_key: pixKey, pix_key_type: pixType, correlation_id });
  let patch: Record<string, unknown>;
  if (r.ok && r.data && r.data.success !== false) {
    const st = String(r.data.status || "processing");
    patch = {
      status: st === "completed" ? "completed" : st === "failed" ? "failed" : "processing",
      withdrawal_id: r.data.withdrawal_id != null ? String(r.data.withdrawal_id) : null,
      amount: num(r.data.amount) ?? balance,
      fee: num(r.data.fee),
      error: null,
    };
  } else {
    patch = withdrawError(r.status, r.data);
  }
  await db.from("payouts").update(patch).eq("id", id);
  return {
    ok: patch.status !== "failed" && patch.status !== "unknown",
    id,
    status: patch.status as string,
    amount: (patch.amount as number) ?? balance,
    fee: (patch.fee as number | null) ?? null,
    ...(patch.error ? { error: patch.error as string } : {}),
  };
}

/** Painel do admin: saldo da subconta, config, destino mascarado e últimos 20 saques. */
export async function payoutStatus(db: Db, now = Date.now()) {
  await reconcilePayouts(db, now);
  const [cfg, bal, list] = await Promise.all([
    readPayoutConfig(db),
    shopBalance(),
    db.from("payouts").select("*").order("created_at", { ascending: false }).limit(20),
  ]);
  const b = bal.ok && bal.data ? bal.data : null;
  return {
    config: cfg,
    balance: b ? {
      wallet_balance: num(b.wallet_balance) ?? 0,
      retained_balance: num(b.retained_balance) ?? 0,
      awaiting_release: num(b.awaiting_release) ?? 0,
      total_withdrawn: num(b.total_withdrawn),
    } : null,
    balance_error: b ? null : `Saldo indisponível (${bal.status || "rede"})`,
    destination: maskKey(Deno.env.get("ATENAS_PAYOUT_PIX_KEY")),
    destination_type: Deno.env.get("ATENAS_PAYOUT_PIX_TYPE") || "",
    payouts: list?.data || [],
  };
}
