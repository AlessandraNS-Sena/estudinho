// Valida o formato dos módulos: node --test tests/
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const dir = path.join(__dirname, "..", "modulos");
const TIPOS = new Set(["ok", "viz", "par", "inv", "abs", "ctx"]);

for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".js"))) {
  const w = {}; new Function("window", fs.readFileSync(path.join(dir, f), "utf8"))(w);
  for (const [id, m] of Object.entries(w.MODULOS || {})) {
    test(`${id}: campos obrigatórios`, () => {
      for (const k of ["id", "nome", "titulo", "prova", "eixos", "topicos", "questoes"]) assert.ok(m[k], k);
      assert.ok(!isNaN(new Date(m.prova)), "prova é uma data válida");
    });
    test(`${id}: cada questão tem exatamente uma alternativa "ok"`, () => {
      const ids = new Set();
      for (const q of m.questoes) {
        assert.ok(!ids.has(q.id), "id repetido " + q.id); ids.add(q.id);
        assert.ok(m.topicos[q.t], "assunto inexistente em " + q.id);
        assert.strictEqual(q.o.filter((o) => o[1] === "ok").length, 1, q.id);
        for (const o of q.o) assert.ok(TIPOS.has(o[1]) && o[0] && o[2], q.id);
      }
    });
    test(`${id}: discursivas (se houver) têm assunto, enunciado, referência e critérios`, () => {
      const ids = new Set();
      for (const d of m.discursivas || []) {
        assert.ok(d.id && !ids.has(d.id), "id repetido ou vazio"); ids.add(d.id);
        assert.ok(m.topicos[d.t], "assunto inexistente em " + d.id);
        assert.ok(d.q && d.modelo, d.id);
        assert.ok(Array.isArray(d.criterios) && d.criterios.length >= 2 && d.criterios.every((c) => typeof c === "string" && c), d.id);
      }
      if (m.id === "m8") assert.ok((m.discursivas || []).length >= 4, "o simulado completo precisa de discursivas para sortear 2 de eixos diferentes");
    });
    test(`${id}: os pesos dos eixos somam 1`, () => {
      const soma = Object.values(m.eixos).reduce((a, e) => a + e.w, 0);
      assert.ok(Math.abs(soma - 1) < 1e-9, String(soma));
    });
  }
}
