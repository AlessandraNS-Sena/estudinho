// Testes da API: node --test tests/
const test = require("node:test");
const assert = require("node:assert");

process.env.SYNC_CODE = "codigo-de-teste";
process.env.KV_REST_API_URL = "http://redis.invalid";
process.env.KV_REST_API_TOKEN = "t";

const store = {};
const ttl = {};
global.fetch = async (_url, opts) => {
  const [cmd, key, f, v] = JSON.parse(opts.body);
  const h = (store[key] = store[key] || {});
  const res = (result) => ({ ok: true, json: async () => ({ result }) });
  if (cmd === "HSET") { h[f] = v; return res(1); }
  if (cmd === "HGET") return res(h[f] === undefined ? null : h[f]);
  if (cmd === "HEXISTS") return res(h[f] === undefined ? 0 : 1);
  if (cmd === "HLEN") return res(Object.keys(h).length);
  if (cmd === "HGETALL") return res(Object.entries(h).flat());
  if (cmd === "INCR") { h.n = (h.n || 0) + 1; return res(h.n); }
  if (cmd === "EXPIRE") { ttl[key] = f; return res(1); }
  return { ok: false, json: async () => ({ error: "cmd" }) };
};
const handler = require("../../api/progress.js");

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

/* ---------- pessoas cadastradas ---------- */
let ipN = 0;
const novoIp = () => ({ "x-forwarded-for": "10.0.0." + ++ipN });
async function cadastrar(nome, ip = novoIp()) {
  const r = await call("POST", { register: "1" }, ip, { nome });
  assert.strictEqual(r.code, 200);
  return r.body;
}

test("cadastro devolve um código pessoal e guarda só o hash dele", async () => {
  const u = await cadastrar("Ana");
  assert.match(u.code, /^[A-HJ-NP-Z2-9]{4}(-[A-HJ-NP-Z2-9]{4}){3}$/);
  assert.strictEqual(u.nome, "Ana");
  const guardado = JSON.stringify(store["sm:users"]);
  assert.ok(!guardado.includes(u.code) && !guardado.replace(/-/g, "").includes(u.code.replace(/-/g, "")), "o código em si não pode ficar no banco");
  assert.strictEqual(Object.keys(store["sm:users"]).filter((k) => k !== "n").length >= 1, true);
});
test("cadastro: nome vazio vira Estudante e sinais < > saem do nome", async () => {
  assert.strictEqual((await cadastrar("")).nome, "Estudante");
  const n = (await cadastrar("<b>Bia</b>")).nome;
  assert.ok(!/[<>]/.test(n), n);
});
test("cadastro só aceita POST", async () => {
  const r = await call("GET", { register: "1" }, novoIp());
  assert.strictEqual(r.code, 405);
});
test("cada pessoa só enxerga os próprios dados e o dono continua nas coleções antigas", async () => {
  const a = await cadastrar("Ana"), b = await cadastrar("Beto");
  const ha = { "x-sync-code": a.code }, hb = { "x-sync-code": b.code };
  assert.strictEqual((await call("PUT", { col: "respostas", id: "r1" }, ha, { q: "a" })).code, 200);
  assert.strictEqual((await call("PUT", { col: "respostas", id: "r2" }, hb, { q: "b" })).code, 200);
  assert.deepStrictEqual((await call("GET", { col: "respostas" }, ha)).body.docs.map((d) => d.id), ["r1"]);
  assert.deepStrictEqual((await call("GET", { col: "respostas" }, hb)).body.docs.map((d) => d.id), ["r2"]);
  const dono = (await call("GET", { col: "respostas" }, ok)).body.docs.map((d) => d.id);
  assert.ok(!dono.includes("r1") && !dono.includes("r2"), "dados de uma pessoa não aparecem no dono");
});
test("ping diz quem é: pessoa cadastrada (com nome) ou dono", async () => {
  const a = await cadastrar("Carla");
  const r = await call("GET", { ping: "1" }, { "x-sync-code": a.code.toLowerCase() });
  assert.strictEqual(r.code, 200);
  assert.strictEqual(r.body.owner, false);
  assert.strictEqual(r.body.nome, "Carla");
  assert.strictEqual((await call("GET", { ping: "1" }, ok)).body.owner, true);
});
test("código no formato certo mas que não foi cadastrado: 401", async () => {
  assert.strictEqual((await call("GET", { col: "respostas" }, { "x-sync-code": "AAAA-AAAA-AAAA-AAAA" })).code, 401);
  assert.strictEqual((await call("GET", { col: "respostas" }, { "x-sync-code": "AAAA-AAAA" })).code, 401);
});
test("no máximo 5 cadastros por hora por IP; outro IP continua livre", async () => {
  const ip = novoIp();
  for (let i = 0; i < 5; i++) assert.strictEqual((await call("POST", { register: "1" }, ip, { nome: "x" })).code, 200);
  assert.strictEqual((await call("POST", { register: "1" }, ip, { nome: "x" })).code, 429);
  assert.strictEqual((await call("POST", { register: "1" }, novoIp(), { nome: "x" })).code, 200);
});

test("pessoa cadastrada só grava os tipos de dado do site; documento grande é recusado", async () => {
  const a = await cadastrar("Dani"), h = { "x-sync-code": a.code };
  assert.strictEqual((await call("PUT", { col: "qualquer-coisa", id: "x" }, h, { a: 1 })).code, 400);
  assert.strictEqual((await call("GET", { col: "qualquer-coisa" }, h)).code, 400);
  assert.strictEqual((await call("PUT", { col: "modulo1-respostas", id: "x" }, h, { a: 1 })).code, 200, "prefixo de módulo importado vale");
  assert.strictEqual((await call("PUT", { col: "respostas", id: "grande" }, h, { t: "x".repeat(5000) })).code, 413);
  assert.strictEqual((await call("PUT", { col: "qualquer-coisa", id: "x" }, ok, { a: 1 })).code, 200, "a dona continua livre");
});
test("no máximo 24 coleções por pessoa", async () => {
  const a = await cadastrar("Edu"), h = { "x-sync-code": a.code };
  for (let i = 0; i < 24; i++) assert.strictEqual((await call("PUT", { col: `m${i}-resumos`, id: "x" }, h, { a: 1 })).code, 200);
  assert.strictEqual((await call("PUT", { col: "m99-resumos", id: "x" }, h, { a: 1 })).code, 429);
  assert.strictEqual((await call("PUT", { col: "m0-resumos", id: "y" }, h, { a: 1 })).code, 200, "coleção já usada continua aceitando");
});
