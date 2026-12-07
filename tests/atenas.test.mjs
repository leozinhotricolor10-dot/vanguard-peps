// PIX Atenas (01/12/2026): webhook, create-order com PIX, public-api pix_status/pix_renew, admin-db pix_atenas.
// Sem rede: esbuild empacota as funções trocando jsr: por um Supabase falso e o fetch da Atenas é simulado.
// Rodar: node --test tests/atenas.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { fileURLToPath, pathToFileURL } from "node:url";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { createHmac } from "node:crypto";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SECRET = "segredo-de-teste";

// ── Supabase falso (select/insert/update/delete + eq/in + select após escrita) ──
function makeDb(seed) {
  const db = structuredClone(seed);
  const from = (table) => {
    const q = { op: "select", filters: [], payload: null };
    const rows = () => (db[table] ||= []).filter((r) => q.filters.every(([k, v, kind]) => kind === "in" ? v.includes(r[k]) : r[k] === v));
    const run = () => {
      if (q.op === "select") return { data: rows(), error: null };
      if (q.op === "insert") {
        const list = Array.isArray(q.payload) ? q.payload : [q.payload];
        if (table === "payment_events" && list.some((p) => db.payment_events?.some((r) => r.event_key === p.event_key))) {
          return { data: null, error: { code: "23505", message: "duplicate key" } };
        }
        (db[table] ||= []).push(...structuredClone(list)); return { data: list, error: null };
      }
      if (q.op === "update") { const hit = rows(); hit.forEach((r) => Object.assign(r, q.payload)); return { data: hit, error: null }; }
      if (q.op === "delete") { const hit = new Set(rows()); db[table] = db[table].filter((r) => !hit.has(r)); return { data: [...hit], error: null }; }
    };
    const api = {
      select() { return api; },
      order() { return api; },
      update(p) { q.op = "update"; q.payload = p; return api; },
      delete() { q.op = "delete"; return api; },
      insert(p) { q.op = "insert"; q.payload = p; return Object.assign(Promise.resolve().then(run), { select: () => Promise.resolve(run()) }); },
      in(k, v) { q.filters.push([k, v, "in"]); return api; },
      eq(k, v) { q.filters.push([k, v, "eq"]); return api; },
      maybeSingle() { const r = run(); return Promise.resolve({ data: r.data?.[0] ?? null, error: r.error }); },
      then(res, rej) { return Promise.resolve(run()).then(res, rej); },
    };
    return api;
  };
  // Registra as chamadas; __rateBlocked simula o order_rate_hit estourado
  const rpc = async (name, args) => {
    (db.__rpc ||= []).push({ name, args });
    if (name === "order_rate_hit" && db.__rateBlocked) return { data: { ok: false, retry_after: 60 }, error: null };
    return { data: { ok: true }, error: null };
  };
  return { db, client: { from, rpc } };
}

// ── Atenas falsa ──
function makeAtenas() {
  const txs = new Map(); // id -> tx
  const calls = [];
  let n = 0;
  const state = { failCreate: false };
  const fetchFake = async (url, init = {}) => {
    const u = String(url);
    if (!u.startsWith("https://atenaspay.com.br")) throw new Error("rede bloqueada no teste: " + u);
    calls.push({ url: u, method: init.method, body: init.body ? JSON.parse(init.body) : null, key: init.headers?.["x-api-key"] });
    if (u.endsWith("/api/pix/create")) {
      if (state.failCreate) return new Response(JSON.stringify({ error: "x" }), { status: 502 });
      const b = JSON.parse(init.body);
      const dup = [...txs.values()].find((t) => t.external_id === b.external_id);
      if (dup) return new Response(JSON.stringify({ error: "dup" }), { status: 409 });
      const id = `uuid-${++n}`;
      const tx = { id, txid: "tx" + n, external_id: b.external_id, amount: b.amount, status: "pending",
        pix_copia_cola: "000201PIX" + n, qr_code_base64: "data:image/png;base64,QR" + n,
        expires_at: new Date(Date.now() + b.expiration * 1000).toISOString(), shop_external_ref: b.shop_id };
      txs.set(id, tx);
      return new Response(JSON.stringify({ success: true, transaction: tx }), { status: 200 });
    }
    const m = /\/api\/pix\/([^/]+)$/.exec(u);
    if (m) {
      const key = decodeURIComponent(m[1]);
      const tx = txs.get(key) || [...txs.values()].find((t) => t.txid === key || t.external_id === key);
      return tx ? new Response(JSON.stringify(tx), { status: 200 }) : new Response("{}", { status: 404 });
    }
    return new Response("{}", { status: 404 });
  };
  return { txs, calls, state, fetchFake };
}

const built = {};
async function bundle(fn) {
  if (built[fn]) return built[fn];
  const out = path.join(mkdtempSync(path.join(tmpdir(), "atenas-test-")), fn + ".mjs");
  await build({
    entryPoints: [path.join(root, `supabase/functions/${fn}/index.ts`)],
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

async function load(fn, seed, env = {}) {
  const url = await bundle(fn);
  const fake = makeDb(seed);
  const atenas = makeAtenas();
  let handler;
  globalThis.__fakeSb = fake.client;
  globalThis.fetch = atenas.fetchFake;
  globalThis.Deno = {
    env: { get: (k) => ({ SUPABASE_URL: "http://local.invalid", SUPABASE_SERVICE_ROLE_KEY: "k", ATENAS_API_KEY: "chave-atenas",
      ATENAS_WEBHOOK_SECRET: SECRET, ADMIN_PASSWORD: "senha", ...env })[k] },
    serve: (h) => { handler = h; },
  };
  await import(url + "?v=" + Math.random());
  const post = async (body, headers = {}, raw) => {
    const res = await handler(new Request(`http://local.invalid/${fn}`, {
      method: "POST", headers: { "content-type": "application/json", ...headers }, body: raw ?? JSON.stringify(body),
    }));
    return { status: res.status, body: await res.json().catch(() => null) };
  };
  return { post, ...fake, atenas };
}

const sign = (raw, t = Math.floor(Date.now() / 1000), secret = SECRET) =>
  `t=${t},v1=${createHmac("sha256", secret).update(`${t}.${raw}`).digest("hex")}`;

const ORDER = () => ({ id: "o1", code: "VG-ABC234", status: "pendente", total: 299, cpf: "529.982.247-25", buyer_name: "Ana Souza",
  phone: "11999990000", email: "a@x.com", payment: "pix", paid_at: null, points_awarded: false });

// ── Webhook ──
async function webhookWithPaidTx(orderPatch = {}, txPatch = {}) {
  const w = await load("atenas-webhook", { orders: [{ ...ORDER(), ...orderPatch }], customers: [{ cpf: "52998224725", points: 10, total_spent: 0 }],
    site_config: [{ key: "points_config", value: JSON.stringify({ rate: 1, redeem: 5 }) }] });
  const tx = { id: "uuid-9", txid: "t9", external_id: "VG-ABC234", amount: 299, status: "paid", paid_at: "2026-12-01T12:00:00Z",
    payer_name: "ANA S", shop_external_ref: "vanguard", ...txPatch };
  w.atenas.txs.set(tx.id, tx);
  const ev = { event: "payment.confirmed", transaction_id: tx.id, txid: tx.txid, external_id: tx.external_id, status: "paid",
    amount: tx.amount, payer_name: "ANA S", paid_at: tx.paid_at, end_to_end_id: "E123", shop_external_ref: "vanguard", ...txPatch.ev };
  const raw = JSON.stringify(ev);
  return { w, raw, ev };
}

test("webhook: sem assinatura / assinatura errada / velha → 401 e nada muda", async () => {
  const { w, raw } = await webhookWithPaidTx();
  assert.equal((await w.post(null, {}, raw)).status, 401);
  assert.equal((await w.post(null, { "x-webhook-signature": sign(raw, undefined, "outro") }, raw)).status, 401);
  assert.equal((await w.post(null, { "x-webhook-signature": sign(raw, Math.floor(Date.now() / 1000) - 301) }, raw)).status, 401);
  assert.equal((await w.post(null, { "x-webhook-signature": sign(raw + " ") }, raw)).status, 401);
  assert.equal(w.db.orders[0].status, "pendente");
});

test("webhook: válido → pago, paid_at/e2e/pagador, pontos 1x; repetição = duplicate", async () => {
  const { w, raw } = await webhookWithPaidTx();
  const r = await w.post(null, { "x-webhook-signature": sign(raw) }, raw);
  assert.equal(r.status, 200); assert.equal(r.body.ok, true);
  const o = w.db.orders[0];
  assert.equal(o.status, "pago"); assert.equal(o.paid_at, "2026-12-01T12:00:00Z"); assert.equal(o.pix_e2e, "E123");
  assert.equal(o.payer_name, "ANA S"); assert.equal(o.points_awarded, true);
  assert.equal(w.db.customers[0].points, 10 + 299); assert.equal(w.db.customers[0].total_spent, 299);
  const r2 = await w.post(null, { "x-webhook-signature": sign(raw) }, raw);
  assert.equal(r2.body.duplicate, true);
  assert.equal(w.db.customers[0].points, 309);
});

test("webhook: external_id com sufixo de renovação acha o pedido base", async () => {
  const { w, raw } = await webhookWithPaidTx({}, { external_id: "VG-ABC234-3" });
  await w.post(null, { "x-webhook-signature": sign(raw) }, raw);
  assert.equal(w.db.orders[0].status, "pago");
});

test("webhook: outra subconta, pedido inexistente, valor diferente, não pago → 200 sem marcar", async () => {
  for (const [patch, why] of [
    [{ shop_external_ref: "outra", ev: { shop_external_ref: "outra" } }, "shop"],
    [{ external_id: "VG-ZZZ999", ev: {} }, "order"],
    [{ amount: 1.5 }, "amount"],
    [{ status: "pending" }, "tx"],
  ]) {
    const { w, raw } = await webhookWithPaidTx({}, patch);
    const r = await w.post(null, { "x-webhook-signature": sign(raw) }, raw);
    assert.equal(r.status, 200, why); assert.equal(r.body.ignored, why);
    assert.equal(w.db.orders[0].status, "pendente", why);
    assert.equal(w.db.customers[0].points, 10, why);
  }
});

test("webhook: pedido já marcado pago pelo admin → não credita pontos de novo, só grava paid_at", async () => {
  const { w, raw } = await webhookWithPaidTx({ status: "pago", points_awarded: true });
  await w.post(null, { "x-webhook-signature": sign(raw) }, raw);
  assert.equal(w.db.customers[0].points, 10);
  assert.equal(w.db.orders[0].paid_at, "2026-12-01T12:00:00Z");
});

test("webhook: Atenas fora do ar na reconsulta → 500 e libera para retentar", async () => {
  const { w, raw } = await webhookWithPaidTx();
  w.atenas.txs.clear();
  globalThis.fetch = async () => { throw new Error("offline"); };
  const r = await w.post(null, { "x-webhook-signature": sign(raw) }, raw);
  assert.equal(r.status, 500);
  assert.equal((w.db.payment_events || []).length, 0);
  assert.equal(w.db.orders[0].status, "pendente");
});

// ── create-order ──
const CO_SEED = () => ({
  products: [{ id: "ghkcu", price: 299, packs: [], promo: 0 }], site_config: [], stock: [], customers: [], orders: [],
});
const CO_BODY = (payment) => ({ buyer_name: "Ana", phone: "11999990000", cpf: "52998224725", address: { estado: "SP", cep: "01001000" },
  items: [{ peptideId: "ghkcu", qty: 1 }], payment });

test("create-order: PIX → cria cobrança na subconta vanguard e devolve pix; descrição neutra", async () => {
  const c = await load("create-order", CO_SEED());
  const r = await c.post(CO_BODY("pix"));
  assert.equal(r.body.ok, true);
  assert.ok(r.body.pix?.copia_cola && r.body.pix.qr.startsWith("data:image/png") && r.body.pix.expires_at);
  const call = c.atenas.calls[0];
  assert.equal(call.body.shop_id, "vanguard"); assert.equal(call.body.external_id, r.body.code);
  assert.equal(call.body.amount, 299); assert.equal(call.body.expiration, 1800);
  assert.equal(call.body.description, "Pedido " + r.body.code); assert.equal(call.body.customer, undefined);
  assert.match(call.body.webhook_url, /\/functions\/v1\/atenas-webhook$/);
  const o = c.db.orders[0];
  assert.equal(o.pix_external_id, r.body.code); assert.equal(o.pix_amount, 299); assert.equal(o.status, "pendente");
});

test("create-order: Atenas falha / sem chave / cartão → pedido ok sem pix", async () => {
  const c = await load("create-order", CO_SEED());
  c.atenas.state.failCreate = true;
  const r = await c.post(CO_BODY("pix"));
  assert.equal(r.body.ok, true); assert.equal(r.body.pix, undefined);
  const c2 = await load("create-order", CO_SEED(), { ATENAS_API_KEY: undefined });
  const r2 = await c2.post(CO_BODY("pix"));
  assert.equal(r2.body.ok, true); assert.equal(r2.body.pix, undefined); assert.equal(c2.atenas.calls.length, 0);
  const c3 = await load("create-order", CO_SEED());
  const r3 = await c3.post(CO_BODY("2x"));
  assert.equal(r3.body.ok, true); assert.equal(r3.body.pix, undefined); assert.equal(c3.atenas.calls.length, 0);
});

// ── public-api ──
test("public-api: pix_status e pix_renew (vencido → code-2; válido → mesmo; pago → sem pix)", async () => {
  const past = new Date(Date.now() - 60_000).toISOString();
  const p = await load("public-api", { orders: [{ ...ORDER(), pix_external_id: "VG-ABC234", pix_amount: 299, pix_copia_cola: "old", pix_qr: "q", pix_expires_at: past }] });
  let r = await p.post({ action: "pix_status", code: "vg-abc234" });
  assert.equal(r.body.status, "pendente"); assert.equal(r.body.pix, null);
  r = await p.post({ action: "pix_renew", code: "VG-ABC234" });
  assert.equal(r.body.ok, true); assert.ok(r.body.pix.copia_cola.startsWith("000201"));
  assert.equal(p.db.orders[0].pix_external_id, "VG-ABC234-2");
  const again = await p.post({ action: "pix_renew", code: "VG-ABC234" });
  assert.equal(again.body.pix.copia_cola, r.body.pix.copia_cola); assert.equal(p.atenas.calls.length, 1);
  r = await p.post({ action: "pix_status", code: "VG-ABC234" });
  assert.equal(r.body.pix.copia_cola, again.body.pix.copia_cola);
  p.db.orders[0].status = "pago";
  r = await p.post({ action: "pix_status", code: "VG-ABC234" });
  assert.equal(r.body.status, "pago"); assert.equal(r.body.pix, null);
  r = await p.post({ action: "track", code: "VG-ABC234" });
  assert.equal(r.body.orders[0].pix, null); assert.equal(r.body.orders[0].pix_copia_cola, undefined);
  assert.equal(r.body.orders[0].buyer_name, "Ana");
  assert.equal((await p.post({ action: "pix_status", code: "x" })).body.status, null);
});

// ── admin-db ──
test("admin-db: pix_atenas exige senha, gera e reaproveita; force gera outro", async () => {
  const a = await load("admin-db", { orders: [ORDER()], admin_rate_limits: [] });
  assert.equal((await a.post({ action: "pix_atenas", value: "o1" })).status, 401);
  let r = await a.post({ password: "senha", action: "pix_atenas", value: "o1" });
  assert.equal(r.body.error, null); assert.equal(r.body.data.external_id, "VG-ABC234"); assert.equal(r.body.data.reused, false);
  r = await a.post({ password: "senha", action: "pix_atenas", value: "o1" });
  assert.equal(r.body.data.reused, true);
  r = await a.post({ password: "senha", action: "pix_atenas", value: "o1", force: true });
  assert.equal(r.body.data.external_id, "VG-ABC234-2");
  a.db.orders[0].status = "pago";
  r = await a.post({ password: "senha", action: "pix_atenas", value: "o1" });
  assert.match(r.body.error.message, /pendente/);
});

// ── Estoque e pré-reserva (dez/2026) ──
test("admin-db order_delete: apaga primeiro e só devolve estoque de pendente/pago", async () => {
  const items = [{ peptideId: "tirzepatida", qty: 2 }, { peptideId: "ghkcu", qty: 1 }];
  const seed = { admin_rate_limits: [], orders: [
    { id: "p1", status: "pendente", items }, { id: "p2", status: "pago", items },
    { id: "e1", status: "enviado", items }, { id: "e2", status: "entregue", items },
  ] };
  const a = await load("admin-db", seed);
  assert.equal((await a.post({ action: "order_delete", value: "p1" })).status, 401);
  for (const [id, released] of [["p1", true], ["p2", true], ["e1", false], ["e2", false]]) {
    const r = await a.post({ password: "senha", action: "order_delete", value: id });
    assert.deepEqual(r.body.data, { deleted: true, released }, id);
  }
  assert.equal(a.db.orders.length, 0);
  const rel = a.db.__rpc.filter((c) => c.name === "release_stock");
  assert.equal(rel.length, 2);
  assert.deepEqual(rel[0].args.p_items, [{ product_id: "tirzepatida", qty: 2 }, { product_id: "ghkcu", qty: 1 }]);
  // pedido que não existe (já apagado): não devolve nada
  const r = await a.post({ password: "senha", action: "order_delete", value: "p1" });
  assert.deepEqual(r.body.data, { deleted: false, released: false });
  assert.equal(a.db.__rpc.filter((c) => c.name === "release_stock").length, 2);
});

test("admin-db stock_reserve/stock_release: exigem senha e itens válidos", async () => {
  const a = await load("admin-db", { admin_rate_limits: [] });
  assert.equal((await a.post({ action: "stock_reserve", rows: [{ peptideId: "x", qty: 1 }] })).status, 401);
  assert.equal((await a.post({ password: "senha", action: "stock_reserve", rows: [{ peptideId: "x", qty: -1 }] })).status, 400);
  const r = await a.post({ password: "senha", action: "stock_release", rows: [{ peptideId: "x", qty: 3 }] });
  assert.equal(r.body.error, null);
  assert.deepEqual(a.db.__rpc.at(-1), { name: "release_stock", args: { p_items: [{ product_id: "x", qty: 3 }] } });
});

test("public-api preorder_add: rate limit por IP e WhatsApp; estourado = 429 sem gravar", async () => {
  const entry = { id: "po1", token: "a".repeat(32), product_id: "tirzepatida", name: "Ana", whatsapp: "+55 (11) 99999-0000", qty: 50 };
  const p = await load("public-api", { preorders: [] });
  let r = await p.post({ action: "preorder_add", entry }, { "cf-connecting-ip": "10.9.9.9" });
  assert.equal(r.body.ok, true);
  const rules = p.db.__rpc.find((c) => c.name === "order_rate_hit").args.p_rules;
  assert.deepEqual(rules.map((x) => [x.key.split(":")[0], x.window, x.max]), [["preip1h", 3600, 5], ["pretel1h", 3600, 3]]);
  assert.ok(!JSON.stringify(rules).includes("10.9.9.9") && !JSON.stringify(rules).includes("99999"));
  p.db.__rateBlocked = true;
  r = await p.post({ action: "preorder_add", entry: { ...entry, id: "po2" } }, { "cf-connecting-ip": "10.9.9.9" });
  assert.equal(r.status, 429);
  assert.match(r.body.error, /Muitas reservas/);
  assert.equal(p.db.preorders.length, 1);
});
