// Banco do progresso: guarda cada coleção (respostas, resumos, pomodoros…) num hash do Upstash Redis.
//
// Cada pessoa tem o seu código pessoal (criado em POST /api/progress?register=1) e só enxerga os próprios dados.
// O código do dono do site (variável SYNC_CODE) continua valendo e usa as coleções antigas (sm:<coleção>).
//
// POST /api/progress?register=1          body {nome}    -> {ok, code, nome}   (sem código; limitado por IP e por total)
// GET  /api/progress?ping=1                              -> {ok, configured, owner, nome}
// GET  /api/progress?col=respostas                       -> {docs:[{id,data}]}
// PUT  /api/progress?col=respostas&id=abc  body: JSON do documento
// Todo pedido, menos o registro, precisa do cabeçalho x-sync-code.
//
// Só o hash do código fica no banco (sm:users), nunca o código em si.
const crypto = require("crypto");

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const CODE = process.env.SYNC_CODE || "";
const COL_RE = /^[a-z0-9-]{1,40}$/;
const ID_RE = /^[\w.:-]{1,100}$/;
const USER_CODE_RE = /^[A-HJ-NP-Z2-9]{4}(-[A-HJ-NP-Z2-9]{4}){3}$/;
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sem I, O, 0 e 1, para não confundir ao digitar
const MAX_BODY = 16 * 1024;
const MAX_USERS = 2000;       // teto de pessoas cadastradas
const MAX_DOCS = 3000;        // teto de documentos por coleção de uma pessoa
const MAX_COLS = 24;          // teto de coleções por pessoa (uma por tipo de dado e por módulo)
const MAX_USER_DOC = 4 * 1024; // tamanho máximo de um documento de uma pessoa cadastrada
// Pessoas cadastradas só gravam os tipos de dado que o site usa (opcionalmente com prefixo de módulo).
const USER_COL_RE = /^(?:[a-z0-9]{1,20}-)?(respostas|extras|resumos|pomodoros)$/;
const REG_PER_HOUR = 5;       // cadastros por IP por hora

function sameCode(given) {
  if (!CODE || typeof given !== "string") return false;
  const a = crypto.createHash("sha256").update(given).digest();
  const b = crypto.createHash("sha256").update(CODE).digest();
  return crypto.timingSafeEqual(a, b);
}
const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");
const userId = (code) => sha("u:" + code).slice(0, 32);

function newCode() {
  const bytes = crypto.randomBytes(16);
  let s = "";
  for (let i = 0; i < 16; i++) s += ALPHABET[bytes[i] % ALPHABET.length];
  return s.match(/.{4}/g).join("-");
}
function cleanName(v) {
  let n = typeof v === "string" ? v : "";
  n = n.replace(/[\u0000-\u001f\u007f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 30);
  return n || "Estudante";
}

async function redis(cmd) {
  const r = await fetch(URL_, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(cmd),
  });
  const j = await r.json();
  if (!r.ok || j.error) throw new Error(j.error || `redis ${r.status}`);
  return j.result;
}

async function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") return JSON.parse(req.body);
  let raw = "";
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > MAX_BODY) throw Object.assign(new Error("too big"), { status: 413 });
  }
  return JSON.parse(raw || "null");
}

// Quem está chamando: o dono (coleções antigas), uma pessoa cadastrada ou ninguém.
async function who(req) {
  const given = req.headers["x-sync-code"];
  if (sameCode(given)) return { owner: true, prefix: "sm:", nome: null };
  if (typeof given !== "string") return null;
  const code = given.trim().toUpperCase();
  if (!USER_CODE_RE.test(code)) return null;
  const uid = userId(code);
  const rec = await redis(["HGET", "sm:users", uid]);
  if (!rec) return null;
  let nome = "";
  try { nome = JSON.parse(rec).nome || ""; } catch (e) {}
  return { owner: false, prefix: `sm:u:${uid}:`, nome, uid };
}

async function register(req, send) {
  if (!(URL_ && TOKEN)) return send(503, { error: "banco_desligado" });
  const fwd = String(req.headers["x-forwarded-for"] || req.headers["x-real-ip"] || "x").split(",")[0].trim();
  const rl = `sm:rl:${sha("ip:" + fwd).slice(0, 16)}`;
  const n = await redis(["INCR", rl]);
  if (n === 1) await redis(["EXPIRE", rl, 3600]);
  if (n > REG_PER_HOUR) return send(429, { error: "muitos_cadastros" });
  if ((await redis(["HLEN", "sm:users"])) >= MAX_USERS) return send(503, { error: "cheio" });
  let body = null;
  try { body = await readBody(req); } catch (e) { return send(e.status || 400, { error: "corpo" }); }
  const nome = cleanName(body && typeof body === "object" ? body.nome : "");
  const code = newCode();
  await redis(["HSET", "sm:users", userId(code), JSON.stringify({ nome, criado: new Date().toISOString().slice(0, 10) })]);
  return send(200, { ok: true, code, nome });
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const send = (status, obj) => res.status(status).json(obj);

  try {
    if (req.query.register) {
      if (req.method !== "POST") { res.setHeader("Allow", "POST"); return send(405, { error: "metodo" }); }
      return await register(req, send);
    }

    const configured = Boolean(URL_ && TOKEN);
    // o dono é reconhecido sem consultar o banco; as outras pessoas precisam do banco
    if (!configured) {
      return sameCode(req.headers["x-sync-code"]) ? (req.query.ping ? send(200, { ok: true, configured, owner: true }) : send(503, { error: "banco_desligado" })) : send(401, { error: "codigo" });
    }
    const me = await who(req);
    if (!me) return send(401, { error: "codigo" });
    if (req.query.ping) return send(200, { ok: true, configured, owner: me.owner, nome: me.nome });

    const col = String(req.query.col || "");
    if (!COL_RE.test(col) || (!me.owner && !USER_COL_RE.test(col))) return send(400, { error: "colecao" });
    const key = me.prefix + col;

    if (req.method === "GET") {
      const flat = (await redis(["HGETALL", key])) || [];
      const docs = [];
      for (let i = 0; i < flat.length; i += 2) {
        try { docs.push({ id: flat[i], data: JSON.parse(flat[i + 1]) }); } catch (e) {}
      }
      return send(200, { docs });
    }
    if (req.method === "PUT") {
      const id = String(req.query.id || "");
      if (!ID_RE.test(id)) return send(400, { error: "id" });
      const data = await readBody(req);
      if (!data || typeof data !== "object" || Array.isArray(data)) return send(400, { error: "corpo" });
      const json = JSON.stringify(data);
      if (json.length > (me.owner ? MAX_BODY : MAX_USER_DOC)) return send(413, { error: "grande" });
      if (!me.owner) {
        const reg = `${me.prefix}_cols`; // coleções já usadas por esta pessoa
        if (!(await redis(["HEXISTS", reg, col])) ) {
          if ((await redis(["HLEN", reg])) >= MAX_COLS) return send(429, { error: "limite" });
          await redis(["HSET", reg, col, "1"]);
        }
        if (!(await redis(["HEXISTS", key, id])) && (await redis(["HLEN", key])) >= MAX_DOCS) return send(429, { error: "limite" });
      }
      await redis(["HSET", key, id, json]);
      return send(200, { ok: true });
    }
    res.setHeader("Allow", "GET, PUT");
    return send(405, { error: "metodo" });
  } catch (e) {
    return send(e.status || 500, { error: "falha" });
  }
};
