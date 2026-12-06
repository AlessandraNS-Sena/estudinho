// Regras de merge local x nuvem: node --test tests/*.test.js
const test = require("node:test");
const assert = require("node:assert");
const { mergeAnswers, mergeResumos, mergePomos } = require("../lib/merge.js");

const doc = (id, data) => ({ id, data: () => data });
const resp = (id, extra = {}) => ({ id, q: "q1", t: "mat-a", ax: "mat", ok: true, trap: "ok", conf: "certeza", elimOk: false, ch: 0, mode: "mix", ts: 10, ...extra });
const opts = { isTopic: (t) => t.startsWith("mat-"), isStatus: (s) => ["confuso", "quase", "domino"].includes(s) };

test("respostas: união por id, sem perder nenhuma e sem duplicar", () => {
  const local = [resp("a"), resp("b")];
  const r = mergeAnswers(local, [doc("b", resp("b")), doc("c", resp("c", { q: "q9" }))]);
  assert.deepStrictEqual(r.merged.map((x) => x.id).sort(), ["a", "b", "c"]);
  assert.strictEqual(r.merged.filter((x) => x.id === "b").length, 1);
});

test("respostas: só sobe o que a nuvem não tem", () => {
  const r = mergeAnswers([resp("a"), resp("b")], [doc("b", resp("b"))]);
  assert.deepStrictEqual(r.toUpload.map((x) => x.id), ["a"]);
});

test("respostas: a local nunca é trocada pela da nuvem com o mesmo id", () => {
  const r = mergeAnswers([resp("a", { ok: false, trap: "viz" })], [doc("a", resp("a", { ok: true }))]);
  assert.strictEqual(r.merged[0].ok, false);
  assert.strictEqual(r.merged[0].trap, "viz");
});

test("respostas: as que vieram da nuvem ou já estão lá ficam marcadas como confirmadas (up)", () => {
  const r = mergeAnswers([resp("a"), resp("b")], [doc("b", resp("b")), doc("c", resp("c"))]);
  const up = Object.fromEntries(r.merged.map((x) => [x.id, x.up]));
  assert.deepStrictEqual(up, { a: undefined, b: 1, c: 1 });
});

test("respostas: documento da nuvem vazio é ignorado e campos são normalizados", () => {
  const r = mergeAnswers([], [doc("x", null), doc("y", { q: 5, ok: 1, ch: "2", ts: "7" })]);
  assert.strictEqual(r.merged.length, 1);
  assert.strictEqual(r.merged[0].q, "5");
  assert.strictEqual(r.merged[0].ok, true);
  assert.strictEqual(r.merged[0].ch, null);
  assert.strictEqual(r.merged[0].ts, 7);
});

test("respostas: não altera a lista recebida", () => {
  const local = [resp("a")];
  mergeAnswers(local, [doc("a", resp("a"))]);
  assert.strictEqual(local[0].up, undefined);
});

test("resumos: vence o ts mais novo da nuvem", () => {
  const r = mergeResumos({ "mat-a": { st: "confuso", ts: 1 } }, [doc("mat-a", { st: "domino", ts: 5 })], opts);
  assert.deepStrictEqual(r.merged["mat-a"], { st: "domino", ts: 5 });
  assert.deepStrictEqual(r.upload, []);
});

test("resumos: o local mais novo vence e sobe (lacuna corrigida)", () => {
  const r = mergeResumos({ "mat-a": { st: "domino", ts: 9 } }, [doc("mat-a", { st: "confuso", ts: 2 })], opts);
  assert.strictEqual(r.merged["mat-a"].st, "domino");
  assert.deepStrictEqual(r.upload, ["mat-a"]);
});

test("resumos: empate de ts mantém o local e não sobe", () => {
  const r = mergeResumos({ "mat-a": { st: "quase", ts: 4 } }, [doc("mat-a", { st: "domino", ts: 4 })], opts);
  assert.strictEqual(r.merged["mat-a"].st, "quase");
  assert.deepStrictEqual(r.upload, []);
});

test("resumos: tópico que só existe local sobe; o que só existe na nuvem entra", () => {
  const r = mergeResumos({ "mat-a": { st: "quase", ts: 4 } }, [doc("mat-b", { st: "domino", ts: 3 })], opts);
  assert.deepStrictEqual(r.upload, ["mat-a"]);
  assert.strictEqual(r.merged["mat-b"].st, "domino");
});

test("resumos: ignora assunto de outro módulo e status inválido", () => {
  const r = mergeResumos({}, [doc("ux-a", { st: "domino", ts: 1 }), doc("mat-a", { st: "inventado", ts: 1 })], opts);
  assert.deepStrictEqual(r.merged, {});
});

test("pomodoros: vale o maior n por dia", () => {
  const r = mergePomos({ "2026-12-07": { n: 2, min: 50 } }, [doc("2026-12-07", { n: 5, min: 125 })]);
  assert.deepStrictEqual(r.merged["2026-12-07"], { n: 5, min: 125 });
  assert.deepStrictEqual(r.upload, []);
});

test("pomodoros: o local maior sobe (lacuna corrigida)", () => {
  const r = mergePomos({ "2026-12-07": { n: 6, min: 150 } }, [doc("2026-12-07", { n: 3, min: 75 })]);
  assert.strictEqual(r.merged["2026-12-07"].n, 6);
  assert.deepStrictEqual(r.upload, ["2026-12-07"]);
});

test("pomodoros: dias diferentes se somam e só o local sobe", () => {
  const r = mergePomos({ "2026-12-07": { n: 1, min: 25 } }, [doc("2026-12-08", { n: 2, min: 50 })]);
  assert.deepStrictEqual(Object.keys(r.merged).sort(), ["2026-12-07", "2026-12-08"]);
  assert.deepStrictEqual(r.upload, ["2026-12-07"]);
});

test("pomodoros: id que não é uma data é ignorado", () => {
  const r = mergePomos({}, [doc("hoje", { n: 9, min: 1 })]);
  assert.deepStrictEqual(r.merged, {});
});

test("merge é idempotente: repetir não muda nada", () => {
  const a = mergePomos({ "2026-12-07": { n: 2, min: 50 } }, [doc("2026-12-07", { n: 5, min: 125 })]);
  const b = mergePomos(a.merged, [doc("2026-12-07", { n: 5, min: 125 })]);
  assert.deepStrictEqual(b.merged, a.merged);
  assert.deepStrictEqual(b.upload, []);
});
