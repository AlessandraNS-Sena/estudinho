// Testes da API: node --test tests/
const test = require("node:test");
const assert = require("node:assert");

process.env.SYNC_CODE = "codigo-de-teste";
process.env.KV_REST_API_URL = "http://redis.invalid";
process.env.KV_REST_API_TOKEN = "t";

const store = {};
global.fetch = async (_url, opts) => {
  const [cmd, key, f, v] = JSON.parse(opts.body);
  store[key] = store[key] || {};
  if (cmd === "HSET") { store[key][f] = v; return { ok: true, json: async () => ({ result: 1 }) }; }
  if (cmd === "HGETALL") return { ok: true, json: async () => ({ result: Object.entries(store[key]).flat() }) };
  return { ok: false, json: async () => ({ error: "cmd" }) };
};
const handler = require("../api/progress.js");

function call(method, query, headers = {}, body) {
  return new Promise((resolve) => {
    const res = {
      headers: {}, code: 200,
      setHeader(k, v) { this.headers[k] = v; },
      status(c) { this.code = c; return this; },
      json(o) { resolve({ code: this.code, body: o, headers: this.headers }); },
    };
    handler({ method, query, headers, body }, res);
  });
}
const ok = { "x-sync-code": "codigo-de-teste" };

test("sem código ou com código errado: 401", async () => {
  assert.strictEqual((await call("GET", { col: "respostas" })).code, 401);
  assert.strictEqual((await call("GET", { col: "respostas" }, { "x-sync-code": "errado" })).code, 401);
});
test("ping com código certo", async () => {
  const r = await call("GET", { ping: "1" }, ok);
  assert.strictEqual(r.code, 200);
  assert.strictEqual(r.body.configured, true);
});
test("coleção e id inválidos: 400", async () => {
  assert.strictEqual((await call("GET", { col: "A/B" }, ok)).code, 400);
  assert.strictEqual((await call("PUT", { col: "respostas", id: "a b" }, ok, { x: 1 })).code, 400);
});
test("corpo que não é objeto: 400", async () => {
  assert.strictEqual((await call("PUT", { col: "respostas", id: "a" }, ok, [1])).code, 400);
});
test("método não suportado: 405", async () => {
  assert.strictEqual((await call("DELETE", { col: "respostas" }, ok)).code, 405);
});
test("corpo maior que 16 KB: 413", async () => {
  const r = await call("PUT", { col: "respostas", id: "a" }, ok, { big: "x".repeat(17000) });
  assert.strictEqual(r.code, 413);
});
test("escrever e ler devolve o documento; resposta sem cache", async () => {
  assert.strictEqual((await call("PUT", { col: "resumos", id: "mat-1" }, ok, { st: "domino", ts: 5 })).code, 200);
  const r = await call("GET", { col: "resumos" }, ok);
  assert.deepStrictEqual(r.body.docs, [{ id: "mat-1", data: { st: "domino", ts: 5 } }]);
  assert.strictEqual(r.headers["Cache-Control"], "no-store");
});
