// Dias até a prova em dias de calendário: node --test tests/dias.test.js
const test = require("node:test"), assert = require("node:assert");
const { ate } = require("../lib/dias.js");
const PROVA = new Date(2026, 11, 11, 14, 0); // sexta 11/12/2026, 14h

test("domingo até sexta são 5 dias, a qualquer hora do domingo (era 6 com a conta por blocos de 24 h)", () => {
  for (const h of [0, 6, 13, 23]) assert.strictEqual(ate(PROVA, new Date(2026, 11, 6, h, 30)), 5, "domingo " + h + "h");
});
test("a contagem cai um por dia, à meia-noite", () => {
  assert.deepStrictEqual([6, 7, 8, 9, 10, 11].map(d => ate(PROVA, new Date(2026, 11, d, 12))), [5, 4, 3, 2, 1, 0]);
  assert.strictEqual(ate(PROVA, new Date(2026, 11, 9, 23, 59)), 2);
  assert.strictEqual(ate(PROVA, new Date(2026, 11, 10, 0, 1)), 1);
});
test("no dia da prova, antes e depois da hora, é 0; depois da prova nunca fica negativo", () => {
  assert.strictEqual(ate(PROVA, new Date(2026, 11, 11, 8)), 0);
  assert.strictEqual(ate(PROVA, new Date(2026, 11, 11, 15)), 0);
  assert.strictEqual(ate(PROVA, new Date(2026, 11, 12, 10)), 0);
  assert.strictEqual(ate(PROVA, new Date(2027, 2, 1)), 0);
});
test("vira de mês e de horário de verão sem errar um dia", () => {
  assert.strictEqual(ate(new Date(2026, 11, 2, 14), new Date(2026, 10, 28, 20)), 4);
  assert.strictEqual(ate(new Date(2026, 10, 5, 14), new Date(2026, 9, 30, 9)), 6); // atravessa o fim do horário de verão dos EUA
});
test("data inválida não quebra a tela: devolve 0", () => {
  assert.strictEqual(ate("não é data", new Date()), 0);
  assert.strictEqual(ate(PROVA, "x"), 0);
});
test("o app usa a função (não repete a conta) e o index.html carrega lib/dias.js antes do app.js", () => {
  const fs = require("fs"), path = require("path"), raiz = path.join(__dirname, "..");
  const app = fs.readFileSync(path.join(raiz, "js/app.js"), "utf8"), idx = fs.readFileSync(path.join(raiz, "index.html"), "utf8");
  assert.ok(app.includes("Dias.ate(DEADLINE"), "js/app.js deve chamar Dias.ate");
  assert.ok(idx.indexOf("lib/dias.js") > 0 && idx.indexOf("lib/dias.js") < idx.indexOf("js/app.js"), "lib/dias.js antes de js/app.js");
});
