// Trava de senha do admin (supabase/functions/*/admin-lock.ts), sem rede nem banco.
// Rodar: node --test tests/admin-lock.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { clientIp, GLOBAL_RULE, lockState, MAX_ATTEMPTS, recordFail } from "../supabase/functions/verify-admin/admin-lock.ts";
import { clientIp as orderIp } from "../supabase/functions/create-order/guards.ts";

const hdr = (h: Record<string, string>) => (k: string) => h[k] ?? null;

test("cópias idênticas do admin-lock.ts nas 4 funções", () => {
  const read = (fn: string) => readFileSync(new URL(`../supabase/functions/${fn}/admin-lock.ts`, import.meta.url), "utf8");
  for (const fn of ["admin-db", "me-senders", "melhorenvios-proxy"]) assert.equal(read(fn), read("verify-admin"), fn);
});

test("clientIp: igual ao do create-order; x-forwarded-for forjado não vence a borda", () => {
  const cases = [
    { "cf-connecting-ip": "1.1.1.1", "x-forwarded-for": "9.9.9.9, 1.1.1.1" },
    { "x-real-ip": "3.3.3.3", "x-forwarded-for": "9.9.9.9" },
    { "x-forwarded-for": " 4.4.4.4 , 5.5.5.5" },
    {},
  ];
  for (const c of cases) assert.equal(clientIp(hdr(c)), orderIp(hdr(c)));
  assert.equal(clientIp(hdr({ "cf-connecting-ip": "1.1.1.1", "x-forwarded-for": "6.6.6.6" })), "1.1.1.1");
});

// Banco falso: admin_rate_limits por IP e order_rate_hit com a mesma regra do SQL (janela fixa)
function fakeDb() {
  let now = 0;
  const ipRows = new Map<string, any>();
  const rl = new Map<string, { hits: number; window_start: string }>();
  const db = {
    clock: (t: number) => { now = t; },
    from(table: string) {
      let key = "";
      const q: any = {
        select: () => q,
        eq: (_k: string, v: string) => { key = v; return q; },
        maybeSingle: async () => ({ data: table === "admin_rate_limits" ? ipRows.get(key) ?? null : rl.get(key) ?? null, error: null }),
        upsert: async (row: any) => { ipRows.set(row.ip, row); return { error: null }; },
      };
      return q;
    },
    async rpc(_fn: string, { p_rules }: any) {
      for (const r of p_rules) {
        const cur = rl.get(r.key);
        const fresh = !cur || Date.parse(cur.window_start) <= now - r.window * 1000;
        rl.set(r.key, fresh ? { hits: 1, window_start: new Date(now).toISOString() } : { ...cur!, hits: cur!.hits + 1 });
      }
      return { data: { ok: true }, error: null };
    },
  };
  return db;
}

// Simula o fluxo das funções: confere trava; senha errada soma; certa não soma
async function tryPass(db: any, ip: string, right: boolean, now: number) {
  db.clock(now);
  const s = await lockState(db, ip, now);
  if (s.locked) return "locked";
  if (right) return "ok";
  await recordFail(db, s, now);
  return "fail";
}

test("por IP: 5 erros travam aquele IP por 15 min, outros IPs seguem", async () => {
  const db = fakeDb();
  for (let i = 0; i < MAX_ATTEMPTS; i++) assert.equal(await tryPass(db, "1.1.1.1", false, 1000), "fail");
  assert.equal(await tryPass(db, "1.1.1.1", true, 2000), "locked");
  assert.equal(await tryPass(db, "2.2.2.2", true, 2000), "ok");
  assert.equal(await tryPass(db, "1.1.1.1", true, 1000 + 15 * 60 * 1000 + 1), "ok");
});

test("geral: 30 erros vindos de IPs diferentes travam o login de todos; abre ao fim da janela de 1 h", async () => {
  const db = fakeDb();
  const t0 = Date.parse("2026-12-07T12:00:00Z");
  for (let i = 0; i < GLOBAL_RULE.max; i++) assert.equal(await tryPass(db, `10.0.0.${i}`, false, t0 + i * 1000), "fail");
  // senha certa de um IP novo (o dono) também espera: é o custo aceito
  assert.equal(await tryPass(db, "200.1.1.1", true, t0 + 60_000), "locked");
  // nunca para sempre: acabou a janela de 1 h, entra
  assert.equal(await tryPass(db, "200.1.1.1", true, t0 + 3600 * 1000), "ok");
});

test("geral: 29 erros não travam, senha certa nunca conta como erro", async () => {
  const db = fakeDb();
  const t0 = Date.parse("2026-12-07T12:00:00Z");
  for (let i = 0; i < GLOBAL_RULE.max - 1; i++) await tryPass(db, `10.0.1.${i}`, false, t0);
  for (let i = 0; i < 50; i++) assert.equal(await tryPass(db, "200.1.1.1", true, t0), "ok");
});

test("contador geral fora do ar (tabela/função ausente) não trava ninguém", async () => {
  const db: any = fakeDb();
  const from = db.from.bind(db);
  db.from = (t: string) => t === "order_rate_limits"
    ? { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: { message: "relation does not exist" } }) }) }) }
    : from(t);
  db.rpc = async () => ({ data: null, error: { message: "function does not exist" } });
  const s = await lockState(db, "3.3.3.3");
  assert.equal(s.locked, false);
  await recordFail(db, s); // não lança
});
