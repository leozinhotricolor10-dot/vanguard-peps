// me-tracking-sync: mapeamento resposta do ME -> ação e agrupamento. Sem rede.
// Rodar: node --test tests/me-tracking-sync.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { fileURLToPath, pathToFileURL } from "node:url";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(mkdtempSync(path.join(tmpdir(), "metrack-")), "logic.mjs");
await build({ entryPoints: [path.join(root, "supabase/functions/me-tracking-sync/logic.ts")], bundle: true, format: "esm", outfile: out, logLevel: "silent" });
const { classifyEntry, groupByMeOrder, buildPlan, chunk, validDate } = await import(pathToFileURL(out).href);

test("entregue: status delivered ou delivered_at válido", () => {
  assert.equal(classifyEntry({ status: "delivered" }).action, "delivered");
  assert.equal(classifyEntry({ status: "Delivered " }).action, "delivered");
  assert.equal(classifyEntry({ status: "posted", delivered_at: "2026-12-01 10:00:00" }).action, "delivered");
});
test("não entregue: posted, null, vazio, lixo, erro", () => {
  assert.equal(classifyEntry({ status: "posted", delivered_at: null }).action, "none");
  assert.equal(classifyEntry({ status: "released", delivered_at: "" }).action, "none");
  assert.equal(classifyEntry({ status: "posted", delivered_at: "ontem" }).action, "none");
  assert.equal(classifyEntry({ status: "posted", delivered_at: 1 }).action, "none");
  for (const bad of [null, undefined, "x", 5, [], {}, { message: "erro" }]) assert.equal(classifyEntry(bad).action, "none");
});
test("problemas nunca viram entregue, mesmo com delivered_at", () => {
  for (const s of ["undelivered", "returned", "canceled", "expired", "lost"]) {
    const v = classifyEntry({ status: s, delivered_at: "2026-12-01 10:00:00" });
    assert.equal(v.action, "none"); assert.equal(v.problem, true);
  }
  assert.equal(classifyEntry({ status: "posted" }).problem, false);
});
test("rastreio extraído (tracking, senão self_tracking)", () => {
  assert.equal(classifyEntry({ status: "posted", tracking: " AB1BR " }).tracking, "AB1BR");
  assert.equal(classifyEntry({ status: "posted", self_tracking: "ZZ9BR" }).tracking, "ZZ9BR");
  assert.equal(classifyEntry({ status: "posted" }).tracking, "");
});
test("validDate", () => {
  assert.ok(validDate("2026-12-01 10:00:00")); assert.ok(validDate("2026-12-01T10:00:00Z"));
  assert.ok(!validDate(null));
  assert.ok(!validDate("abc"));
});
test("agrupamento por me_order_id e chunk", () => {
  const g = groupByMeOrder([
    { id: 1, me_order_id: "A" }, { id: 2, me_order_id: "A" }, { id: 3, me_order_id: "B" },
    { id: 4, me_order_id: "" }, { id: 5, me_order_id: null }, { id: 6 },
  ]);
  assert.deepEqual([...g.keys()], ["A", "B"]);
  assert.deepEqual(g.get("A").map((o) => o.id), [1, 2]);
  assert.deepEqual(chunk([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]]);
});
test("plano: grupo inteiro entregue, rastreio só nos vazios, ausentes não mexem", () => {
  const g = groupByMeOrder([
    { id: 1, me_order_id: "A", tracking_code: "" }, { id: 2, me_order_id: "A", tracking_code: "JA" },
    { id: 3, me_order_id: "B", tracking_code: null }, { id: 4, me_order_id: "C", tracking_code: "" },
  ]);
  const resp = {
    A: { status: "delivered", tracking: "NOVO" },
    B: { status: "posted", delivered_at: null, tracking: "T-B" },
    // C ausente
  };
  const [a, b, c] = buildPlan(g, resp);
  assert.deepEqual(a.ids, [1, 2]); assert.equal(a.mark_delivered, true);
  assert.deepEqual(a.tracking_fill, { tracking: "NOVO", ids: [1] });
  assert.equal(b.mark_delivered, false); assert.deepEqual(b.tracking_fill, { tracking: "T-B", ids: [3] });
  assert.equal(c.mark_delivered, false); assert.equal(c.tracking_fill, null);
});
test("resposta inválida (null, array, erro) = nada muda", () => {
  const g = groupByMeOrder([{ id: 1, me_order_id: "A" }]);
  for (const r of [null, undefined, [], "x", { message: "Unauthenticated." }]) {
    const [p] = buildPlan(g, r); assert.equal(p.mark_delivered, false); assert.equal(p.tracking_fill, null);
  }
});
