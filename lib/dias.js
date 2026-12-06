/* Dias até a prova, em DIAS DE CALENDÁRIO (não em blocos de 24 h): de domingo a sexta são 5, a qualquer hora do dia.
   Função pura: recebe as duas datas, não lê o relógio. Serve ao navegador (window.Dias) e aos testes (require). */
(function (root) {
  const meiaNoite = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  /* prova e agora: Date ou o que o construtor de Date aceita. Depois da prova devolve 0 (nunca negativo). */
  function ate(prova, agora) {
    const p = new Date(prova), a = new Date(agora);
    if (isNaN(p) || isNaN(a)) return 0;
    return Math.max(0, Math.round((meiaNoite(p) - meiaNoite(a)) / 864e5));
  }
  const api = { ate };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Dias = api;
})(typeof window !== "undefined" ? window : globalThis);
