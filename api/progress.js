// Banco do progresso: guarda cada coleção (respostas, resumos, pomodoros…) num hash do Upstash Redis.
// GET  /api/progress?col=respostas            -> {docs:[{id,data}]}
// PUT  /api/progress?col=respostas&id=abc     body: JSON do documento
// GET  /api/progress?ping=1                   -> confere o código e se o banco está ligado
// Todo pedido precisa do cabeçalho x-sync-code igual à variável SYNC_CODE do projeto.
const crypto = require("crypto");

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const CODE = process.env.SYNC_CODE || "";
const COL_RE = /^[a-z0-9-]{1,40}$/;
const ID_RE = /^[\w.:-]{1,100}$/;
const MAX_BODY = 16 * 1024;

function sameCode(given) {
  if (!CODE || typeof given !== "string") return false;
  const a = crypto.createHash("sha256").update(given).digest();
  const b = crypto.createHash("sha256").update(CODE).digest();
  return crypto.timingSafeEqual(a, b);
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

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const send = (status, obj) => res.status(status).json(obj);

  if (!sameCode(req.headers["x-sync-code"])) return send(401, { error: "codigo" });
  const configured = Boolean(URL_ && TOKEN);
  if (req.query.ping) return send(200, { ok: true, configured });
  if (!configured) return send(503, { error: "banco_desligado" });

  const col = String(req.query.col || "");
  if (!COL_RE.test(col)) return send(400, { error: "colecao" });
  const key = `sm:${col}`;

  try {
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
      if (json.length > MAX_BODY) return send(413, { error: "grande" });
      await redis(["HSET", key, id, json]);
      return send(200, { ok: true });
    }
    res.setHeader("Allow", "GET, PUT");
    return send(405, { error: "metodo" });
  } catch (e) {
    return send(e.status || 500, { error: "falha" });
  }
};
