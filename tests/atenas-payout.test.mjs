// Saque automático Atenas (01/12/2026): atenas-payout (cron) e admin-db (payout_status/config_save/now).
// Sem rede: esbuild empacota as funções trocando jsr: por um Supabase falso; a API da subconta é simulada.
// Rodar: node --test tests/atenas-payout.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { fileURLToPath, pathToFileURL } from "node:url";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { randomUUID } from "node:crypto";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FN = (f) => path.join(root, "supabase/functions", f);
const PIX_KEY = "chave-aleatoria-do-dono-ab12";

// ── Supabase falso (select/insert/update/upsert + eq/in/gte/order/limit; correlation_id único) ──
function makeDb(seed) {
  const db = structuredClone(seed);
  const from = (table) => {
    const q = { op: "select", filters: [], payload: null, order: null, limit: null };
    const rows = () => (db[table] ||= []).filter((r) => q.filters.every(([k, v, kind]) =>
      kind === "in" ? v.includes(r[k]) : kind === "gte" ? String(r[k]) >= String(v) : r[k] === v));
    const run = () => {
      if (q.op === "select") {
        let out = rows();
        if (q.order) { const [k, asc] = q.order; out = [...out].sort((a, b) => (a[k] < b[k] ? -1 : a[k] > b[k] ? 1 : 0) * (asc ? 1 : -1)); }
        if (q.limit != null) out = out.slice(0, q.limit);
        return { data: structuredClone(out), error: null };
      }
      if (q.op === "insert") {
        const list = (Array.isArray(q.payload) ? q.payload : [q.payload]).map((p) => ({ id: randomUUID(), created_at: new Date().toISOString(), ...p }));
        if (table === "payouts" && list.some((p) => db.payouts?.some((r) => r.correlation_id && r.correlation_id === p.correlation_id))) {
          return { data: null, error: { code: "23505", message: "duplicate key" } };
        }
        (db[table] ||= []).push(...structuredClone(list)); return { data: list, error: null };
      }
      if (q.op === "upsert") {
        const list = Array.isArray(q.payload) ? q.payload : [q.payload];
        for (const p of list) { const ex = (db[table] ||= []).find((r) => r.key === p.key); ex ? Object.assign(ex, p) : db[table].push({ ...p }); }
        return { data: list, error: null };
      }
      if (q.op === "update") { const hit = rows(); hit.forEach((r) => Object.assign(r, q.payload)); return { data: hit, error: null }; }
    };
    const api = {
      select() { return api; },
      order(k, o) { q.order = [k, o?.ascending !== false]; return api; },
      limit(n) { q.limit = n; return api; },
      update(p) { q.op = "update"; q.payload = p; return api; },
      upsert(p) { q.op = "upsert"; q.payload = p; return api; },
      insert(p) { q.op = "insert"; q.payload = p; return api; },
      in(k, v) { q.filters.push([k, v, "in"]); return api; },
      eq(k, v) { q.filters.push([k, v, "eq"]); return api; },
      gte(k, v) { q.filters.push([k, v, "gte"]); return api; },
      maybeSingle() { const r = run(); return Promise.resolve({ data: r.data?.[0] ?? null, error: r.error }); },
      then(res, rej) { return Promise.resolve(run()).then(res, rej); },
    };
    return api;
  };
  return { db, client: { from } };
}

// ── Subconta Atenas falsa ──
function makeAtenas() {
  const state = { balance: 123.459, retained: 40, awaiting: 5, withdrawStatus: 200, withdrawBody: null, list: [] };
  const calls = [];
  const fetchFake = async (url, init = {}) => {
    const u = String(url);
    if (!u.startsWith("https://atenaspay.com.br/api/shops/vanguard/")) throw new Error("rota proibida no teste: " + u);
    calls.push({ url: u, method: init.method, body: init.body ? JSON.parse(init.body) : null, key: init.headers?.["x-api-key"] });
    if (u.endsWith("/balance")) {
      return new Response(JSON.stringify({ success: true, wallet_balance: state.balance, retained_balance: state.retained, awaiting_release: state.awaiting, external_ref: "vanguard" }));
    }
    if (u.endsWith("/withdraw")) {
      if (state.withdrawStatus === 0) throw new Error("timeout");
      const b = JSON.parse(init.body);
      const body = state.withdrawBody ?? { success: true, withdrawal_id: "w-1", amount: b.amount, fee: 1.5, net_amount: b.amount - 1.5, status: "completed", new_balance: 0 };
      return new Response(JSON.stringify(body), { status: state.withdrawStatus });
    }
    if (u.includes("/withdrawals")) return new Response(JSON.stringify({ withdrawals: state.list }));
    return new Response("{}", { status: 404 });
  };
  return { state, calls, fetchFake };
}

const built = {};
async function bundle(fn) {
  if (built[fn]) return built[fn];
  const out = path.join(mkdtempSync(path.join(tmpdir(), "payout-test-")), fn + ".mjs");
  await build({
    entryPoints: [FN(`${fn}/index.ts`)],
    bundle: true, format: "esm", platform: "neutral", outfile: out, logLevel: "silent",
    plugins: [{
      name: "stub-jsr",
      setup(b) {
        b.onResolve({ filter: /^jsr:/ }, (a) => ({ path: a.path, namespace: "stub" }));
        b.onLoad({ filter: /.*/, namespace: "stub" }, (a) => ({
          contents: a.path.includes("supabase-js") ? "export const createClient = () => globalThis.__fakeSb;" : "",
          loader: "js",
        }));
      },
    }],
  });
  return (built[fn] = pathToFileURL(out).href);
}

const CFG = (c) => ({ key: "payout_config", value: JSON.stringify({ enabled: true, min_amount: 50, every_hours: 1, ...c }) });
const ago = (min) => new Date(Date.now() - min * 60_000).toISOString();

async function load(fn, seed = {}, env = {}) {
  const url = await bundle(fn);
  const fake = makeDb({ payouts: [], site_config: [], admin_rate_limits: [], ...seed });
  const atenas = makeAtenas();
  let handler;
  globalThis.__fakeSb = fake.client;
  globalThis.fetch = atenas.fetchFake;
  globalThis.Deno = {
    env: { get: (k) => ({ SUPABASE_URL: "http://local.invalid", SUPABASE_SERVICE_ROLE_KEY: "k", ADMIN_PASSWORD: "senha",
      ATENAS_PAYOUT_KEY: "chave-saque", ATENAS_PAYOUT_PIX_KEY: PIX_KEY, ATENAS_PAYOUT_PIX_TYPE: "random", ...env })[k] },
    serve: (h) => { handler = h; },
  };
  await import(url + "?v=" + Math.random());
  const post = async (body, method = "POST") => {
    const res = await handler(new Request(`http://local.invalid/${fn}`, {
      method, headers: { "content-type": "application/json" }, body: method === "POST" ? JSON.stringify(body) : undefined,
    }));
    return { status: res.status, body: await res.json().catch(() => null) };
  };
  return { post, ...fake, atenas };
}
const withdraws = (a) => a.atenas.calls.filter((c) => c.url.endsWith("/withdraw"));

// ── Cópias idênticas ──
test("módulos copiados: payout.ts e atenas-shop.ts idênticos em atenas-payout/ e admin-db/", () => {
  for (const f of ["payout.ts", "atenas-shop.ts"]) {
    const a = readFileSync(FN(`atenas-payout/${f}`), "utf8").replace(/\r\n/g, "\n");
    const b = readFileSync(FN(`admin-db/${f}`), "utf8").replace(/\r\n/g, "\n");
    assert.equal(a, b, `${f} divergiu entre atenas-payout/ e admin-db/`);
  }
  const src = readFileSync(FN("atenas-payout/atenas-shop.ts"), "utf8");
  assert.ok(!/["'`]\/api\/(wallet|withdrawals)/.test(src), "nunca usar endpoints da conta inteira");
});

// ── Cron (atenas-payout) ──
test("cron: sem config / desligado → skipped disabled, nenhuma chamada de saque", async () => {
  let a = await load("atenas-payout");
  let r = await a.post({});
  assert.deepEqual(r.body, { ok: true, skipped: "disabled" });
  a = await load("atenas-payout", { site_config: [CFG({ enabled: false })] });
  r = await a.post({});
  assert.equal(r.body.skipped, "disabled");
  assert.equal(a.atenas.calls.length, 0); assert.equal(a.db.payouts.length, 0);
});

test("cron: saca o saldo arredondado para baixo, para a chave dos secrets; corpo da requisição ignorado", async () => {
  const a = await load("atenas-payout", { site_config: [CFG()] });
  const r = await a.post({ amount: 9999, pix_key: "chave-do-atacante", pix_key_type: "email", trigger: "admin" });
  assert.equal(r.status, 200); assert.equal(r.body.ok, true); assert.equal(r.body.status, "completed");
  assert.equal(r.body.amount, undefined, "resposta pública não expõe valores");
  const [w] = withdraws(a);
  assert.equal(w.body.amount, 123.45);
  assert.equal(w.body.pix_key, PIX_KEY); assert.equal(w.body.pix_key_type, "random");
  assert.match(w.body.correlation_id, /^payout-\d{10}\d$/);
  assert.equal(w.key, "chave-saque");
  const p = a.db.payouts[0];
  assert.equal(p.trigger, "cron"); assert.equal(p.status, "completed"); assert.equal(p.withdrawal_id, "w-1");
  assert.equal(p.amount, 123.45); assert.equal(p.fee, 1.5); assert.equal(p.balance_before, 123.45);
  assert.equal((await a.post({}, "GET")).status, 405);
});

test("cron: arredondamento sem erro de ponto flutuante (0.29 → 0.29; 100.005 → 100.00)", async () => {
  for (const [bal, exp] of [[1234.29, 1234.29], [100.005, 100], [50.1, 50.1]]) {
    const a = await load("atenas-payout", { site_config: [CFG()] });
    a.atenas.state.balance = bal;
    await a.post({});
    assert.equal(withdraws(a)[0].body.amount, exp, String(bal));
  }
});

test("cron: saldo abaixo do mínimo (config ou absoluto R$10) → não saca nem grava", async () => {
  let a = await load("atenas-payout", { site_config: [CFG({ min_amount: 200 })] });
  let r = await a.post({});
  assert.equal(r.body.skipped, "below_min"); assert.equal(withdraws(a).length, 0); assert.equal(a.db.payouts.length, 0);
  a = await load("atenas-payout", { site_config: [CFG({ min_amount: 5 })] }); // inválido → padrão 50
  a.atenas.state.balance = 49.99;
  r = await a.post({});
  assert.equal(r.body.skipped, "below_min");
});

test("cron: trava de frequência (every_hours) conta processing/completed; ignora failed/skipped", async () => {
  let a = await load("atenas-payout", { site_config: [CFG({ every_hours: 2 })], payouts: [{ id: "p0", created_at: ago(90), status: "completed", trigger: "cron" }] });
  assert.equal((await a.post({})).body.skipped, "too_soon");
  a = await load("atenas-payout", { site_config: [CFG({ every_hours: 1 })], payouts: [{ id: "p0", created_at: ago(61), status: "completed", trigger: "cron" }] });
  assert.equal((await a.post({})).body.status, "completed");
  a = await load("atenas-payout", { site_config: [CFG()], payouts: [
    { id: "p1", created_at: ago(5), status: "failed", trigger: "cron" }, { id: "p2", created_at: ago(3), status: "skipped", trigger: "cron" }] });
  assert.equal((await a.post({})).body.status, "completed");
});

test("cron: duas execuções na mesma janela → a segunda não saca (trava por correlation_id)", async () => {
  const a = await load("atenas-payout", { site_config: [CFG({ every_hours: 1 })] });
  // trava de outra execução na mesma janela, já falhada (não conta para o intervalo, mas ocupa o correlation_id)
  await a.post({});
  a.db.payouts[0].status = "failed";
  const r = await a.post({});
  assert.equal(r.body.skipped, "locked");
  assert.equal(withdraws(a).length, 1);
});

test("cron: respostas da Atenas → 429 skipped, MED/403/502 failed, timeout unknown, processing sem retentar", async () => {
  const cases = [
    [429, { error: "cooldown", cooldown_seconds: 120 }, "skipped", /espera.*120s/],
    [400, { error: "MED_ACIMA_DO_NORMAL" }, "failed", /MED/],
    [403, { error: "disabled" }, "failed", /KYC/],
    [502, { error: "gw" }, "failed", /502/],
    [0, null, "unknown", /Sem resposta/],
  ];
  for (const [code, body, st, re] of cases) {
    const a = await load("atenas-payout", { site_config: [CFG()] });
    a.atenas.state.withdrawStatus = code; a.atenas.state.withdrawBody = body;
    await a.post({});
    const p = a.db.payouts[0];
    assert.equal(p.status, st, String(code)); assert.match(p.error, re, String(code));
  }
  // processing: grava, e o ciclo seguinte NÃO saca de novo (conta para o intervalo); reconcilia depois
  const a = await load("atenas-payout", { site_config: [CFG({ every_hours: 1 })] });
  a.atenas.state.withdrawBody = { success: true, withdrawal_id: "w-9", amount: 123.45, fee: 1.5, status: "processing" };
  await a.post({});
  assert.equal(a.db.payouts[0].status, "processing");
  a.atenas.state.list = [{ id: "w-9", amount: 123.45, fee: 1.75, status: "failed", failure_reason: "chave inválida" }];
  const r = await a.post({});
  // failed não conta mais para o intervalo, mas a janela de 10 min já foi usada → só na próxima janela
  assert.equal(r.body.skipped, "locked"); assert.equal(withdraws(a).length, 1);
  assert.equal(a.db.payouts.find((p) => p.withdrawal_id === "w-9").status, "failed");
  assert.equal(a.db.payouts.find((p) => p.withdrawal_id === "w-9").error, "chave inválida");
});

test("cron: reconciliação de processing → completed segura o próximo saque pelo intervalo", async () => {
  const a = await load("atenas-payout", { site_config: [CFG({ every_hours: 1 })], payouts: [
    { id: "p1", created_at: ago(20), status: "processing", trigger: "cron", withdrawal_id: "w-7", amount: 80 }] });
  a.atenas.state.list = [{ id: "w-7", amount: 80, fee: 1.2, status: "completed" }];
  const r = await a.post({});
  assert.equal(r.body.skipped, "too_soon");
  assert.equal(a.db.payouts[0].status, "completed"); assert.equal(a.db.payouts[0].fee, 1.2);
  assert.equal(withdraws(a).length, 0);
});

test("cron: sem secrets de saque → não chama a Atenas", async () => {
  const a = await load("atenas-payout", { site_config: [CFG()] }, { ATENAS_PAYOUT_PIX_KEY: undefined });
  const r = await a.post({});
  assert.equal(r.body.ok, false); assert.equal(a.atenas.calls.length, 0);
});

// ── admin-db ──
test("admin-db: payout_* exige senha; status mostra saldo, config, destino mascarado e histórico", async () => {
  const a = await load("admin-db", { site_config: [CFG({ enabled: false })], payouts: [
    { id: "p1", created_at: ago(30), status: "completed", trigger: "cron", amount: 80, fee: 1 }] });
  assert.equal((await a.post({ action: "payout_status" })).status, 401);
  assert.equal((await a.post({ password: "errada", action: "payout_now" })).status, 401);
  const r = await a.post({ password: "senha", action: "payout_status" });
  assert.equal(r.body.error, null);
  const d = r.body.data;
  assert.equal(d.balance.wallet_balance, 123.459); assert.equal(d.balance.retained_balance, 40);
  assert.equal(d.config.enabled, false); assert.equal(d.destination, "••••ab12");
  assert.ok(!JSON.stringify(d).includes(PIX_KEY), "chave completa nunca sai");
  assert.equal(d.payouts.length, 1);
});

test("admin-db: payout_config_save valida e grava em site_config", async () => {
  const a = await load("admin-db");
  const save = (value) => a.post({ password: "senha", action: "payout_config_save", value });
  for (const bad of [{ enabled: "sim", min_amount: 50, every_hours: 1 }, { enabled: true, min_amount: 9.99, every_hours: 1 },
    { enabled: true, min_amount: 50, every_hours: 0 }, { enabled: true, min_amount: 50, every_hours: 169 }, null]) {
    assert.equal((await save(bad)).status, 400, JSON.stringify(bad));
  }
  const r = await save({ enabled: true, min_amount: "75", every_hours: 6 });
  assert.deepEqual(r.body.data, { enabled: true, min_amount: 75, every_hours: 6 });
  assert.deepEqual(JSON.parse(a.db.site_config.find((x) => x.key === "payout_config").value), { enabled: true, min_amount: 75, every_hours: 6 });
});

test("admin-db: payout_now ignora enabled/every_hours/mínimo da config, mas respeita 10 min e R$10; ignora valor/chave do corpo", async () => {
  let a = await load("admin-db", { site_config: [CFG({ enabled: false, min_amount: 500, every_hours: 24 })],
    payouts: [{ id: "p1", created_at: ago(30), status: "completed", trigger: "cron" }] });
  a.atenas.state.balance = 20;
  let r = await a.post({ password: "senha", action: "payout_now", value: 9999, amount: 9999, pix_key: "x", rows: { amount: 1 } });
  assert.equal(r.body.data.ok, true); assert.equal(r.body.data.amount, 20);
  const [w] = withdraws(a);
  assert.equal(w.body.amount, 20); assert.equal(w.body.pix_key, PIX_KEY);
  assert.equal(a.db.payouts.at(-1).trigger, "admin");
  // de novo logo em seguida: 10 min
  r = await a.post({ password: "senha", action: "payout_now" });
  assert.equal(r.body.data.skipped, "too_soon"); assert.equal(withdraws(a).length, 1);
  // saldo abaixo de R$10
  a = await load("admin-db");
  a.atenas.state.balance = 9.99;
  r = await a.post({ password: "senha", action: "payout_now" });
  assert.equal(r.body.data.skipped, "below_min"); assert.equal(withdraws(a).length, 0);
});
