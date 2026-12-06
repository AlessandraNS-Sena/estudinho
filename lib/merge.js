/* Regras de merge entre o progresso local e o da nuvem. Funções puras: não mexem nos argumentos
   e não tocam em localStorage nem na rede. Servem ao navegador (window.Merge) e aos testes (require). */
(function (root) {
  const DAY_RE = /^\d{4}-\d\d-\d\d$/;
  const docData = (d) => { try { return d && typeof d.data === "function" ? d.data() : d && d.data; } catch (e) { return null; } };

  /* Respostas: união por id. Uma resposta já existente localmente nunca é trocada pela da nuvem.
     Devolve a lista unida, os ids que a nuvem já tem e as respostas locais que faltam lá. */
  function mergeAnswers(local, remoteDocs) {
    const have = new Set(local.map((r) => r.id));
    const remoteIds = new Set();
    const merged = local.map((r) => ({ ...r }));
    for (const doc of remoteDocs || []) {
      const r = docData(doc);
      if (!r) continue;
      remoteIds.add(doc.id);
      if (have.has(doc.id)) continue;
      have.add(doc.id);
      merged.push({
        up: 1, id: doc.id, q: String(r.q), t: String(r.t), ax: String(r.ax), ok: !!r.ok,
        trap: String(r.trap), conf: String(r.conf), elimOk: !!r.elimOk,
        ch: Number.isInteger(r.ch) ? r.ch : null, mode: String(r.mode), ts: +r.ts || 0,
      });
    }
    for (const r of merged) if (remoteIds.has(r.id)) r.up = 1;
    return { merged, remoteIds, toUpload: merged.filter((r) => !remoteIds.has(r.id)) };
  }

  /* Status dos resumos: vence o ts mais novo. Sobe o que a nuvem não tem ou tem mais velho.
     opts.isTopic(id) e opts.isStatus(st) filtram documentos que não pertencem a este módulo. */
  function mergeResumos(local, remoteDocs, opts) {
    const merged = { ...local };
    const remoteTs = new Map();
    for (const doc of remoteDocs || []) {
      const v = docData(doc);
      remoteTs.set(doc.id, (v && +v.ts) || 0);
      if (v && opts.isTopic(doc.id) && opts.isStatus(v.st) && (!merged[doc.id] || merged[doc.id].ts < (+v.ts || 0))) {
        merged[doc.id] = { st: v.st, ts: +v.ts || 0 };
      }
    }
    const upload = Object.keys(merged).filter((t) => !remoteTs.has(t) || remoteTs.get(t) < merged[t].ts);
    return { merged, upload };
  }

  /* Pomodoros: por dia, vale o maior número de ciclos (n). Sobe o que a nuvem não tem ou tem menor. */
  function mergePomos(local, remoteDocs) {
    const merged = {};
    for (const d in local) merged[d] = { ...local[d] };
    const remoteN = new Map();
    for (const doc of remoteDocs || []) {
      const v = docData(doc);
      remoteN.set(doc.id, (v && +v.n) || 0);
      if (v && DAY_RE.test(doc.id) && (+v.n || 0) > ((merged[doc.id] || {}).n || 0)) {
        merged[doc.id] = { n: +v.n || 0, min: +v.min || 0 };
      }
    }
    const upload = Object.keys(merged).filter((d) => !remoteN.has(d) || remoteN.get(d) < merged[d].n);
    return { merged, upload };
  }

  const api = { mergeAnswers, mergeResumos, mergePomos };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Merge = api;
})(typeof window !== "undefined" ? window : globalThis);
