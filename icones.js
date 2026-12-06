/* Biblioteca de ícones do Estudinho (identidade v1.2).
   Grade 24x24, traço de 2 px, pontas e cantos arredondados, uma cor de acento por ícone (a cor-base é currentColor,
   então o ícone segue o texto do lugar onde está, no tema claro e no escuro).
   Uso: Icones.svg("inicio", {tam:24, label:"Início"}). Sem label o ícone é decorativo (aria-hidden); com label vira role="img".
   Regra de acessibilidade: ícone sozinho num botão precisa de label (ou o botão de aria-label). */
(function (root) {
"use strict";
const A = "ia", F = "iaf", L = "ial"; // acento (traço rosa), preenchimento rosa claro, preenchimento verde-limão
const star = (cx, cy, R) => { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? R * .5 : R; p.push((cx + r * Math.cos(a)).toFixed(1) + " " + (cy + r * Math.sin(a)).toFixed(1)); } return "M" + p.join(" L") + "Z"; };
const ticks = [0, 45, 90, 135, 180, 225, 270, 315].map(g => { const a = g * Math.PI / 180, x1 = 12 + 8 * Math.cos(a), y1 = 12 + 8 * Math.sin(a), x2 = 12 + 10.2 * Math.cos(a), y2 = 12 + 10.2 * Math.sin(a); return `M${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)}`; }).join(" ");
const ICONES = {
  inicio:        { r: "Início",           d: `<path d="M3 11.5 L12 4 L21 11.5"/><path d="M5.5 10 V20 H18.5 V10"/><path class="${F} ${A}" d="M10 20 V14.5 H14 V20"/>` },
  tarefas:       { r: "Tarefas",          d: `<path d="M6 5 H18 V21 H6Z"/><path d="M9.5 5 V3.5 H14.5 V5"/><path class="${A}" d="M9 13 L11.2 15.2 L15.2 10.8"/>` },
  pomodoro:      { r: "Pomodoro",         d: `<circle cx="12" cy="13.5" r="7.5"/><path d="M9.5 3.5 H14.5 M12 3.5 V6"/><path class="${A}" d="M12 9.5 V13.5 L14.8 15.2"/>` },
  calendario:    { r: "Calendário",       d: `<path d="M4 6 H20 V20 H4Z"/><path d="M4 10.5 H20 M8 3.5 V7.5 M16 3.5 V7.5"/><rect class="${F} ${A}" x="8" y="13.5" width="3.2" height="3.2" rx="1"/>` },
  estatisticas:  { r: "Estatísticas",     d: `<path d="M3.5 20.5 H20.5"/><rect x="5" y="12" width="3.5" height="8.5" rx="1"/><rect class="${F} ${A}" x="10.3" y="7.5" width="3.5" height="13" rx="1"/><rect x="15.6" y="4" width="3.5" height="16.5" rx="1"/>` },
  conquistas:    { r: "Conquistas",       d: `<path class="${L}" d="M8 4 H16 V10 A4 4 0 0 1 8 10Z"/><path d="M8 6 H4.5 V8 A3.5 3.5 0 0 0 8 11.5 M16 6 H19.5 V8 A3.5 3.5 0 0 1 16 11.5"/><path d="M12 14 V17.5 M8 20.5 H16 M9.5 17.5 H14.5"/>` },
  configuracoes: { r: "Configurações",    d: `<circle cx="12" cy="12" r="5.6"/><path d="${ticks}"/><circle class="${F} ${A}" cx="12" cy="12" r="2.2"/>` },
  perfil:        { r: "Perfil",           d: `<circle cx="6.8" cy="6.8" r="2.6"/><circle cx="17.2" cy="6.8" r="2.6"/><circle cx="12" cy="13" r="7.4"/><circle cx="9.3" cy="11.6" r=".6"/><circle cx="14.7" cy="11.6" r=".6"/><path class="${F} ${A}" d="M12 16.6 C10 15.2 10.8 13.8 12 14.7 C13.2 13.8 14 15.2 12 16.6Z"/>` },
  musica:        { r: "Música",           d: `<path d="M9 17.5 V6 L19 4 V15.5"/><circle class="${F} ${A}" cx="6.8" cy="17.8" r="2.4"/><circle class="${F} ${A}" cx="16.8" cy="15.8" r="2.4"/>` },
  som:           { r: "Som",              d: `<path d="M4 9.5 H7.8 L12.8 5.5 V18.5 L7.8 14.5 H4Z"/><path class="${A}" d="M16 9.2 A4 4 0 0 1 16 14.8 M18.8 6.4 A8 8 0 0 1 18.8 17.6"/>` },
  pausa:         { r: "Pausa",            d: `<rect class="${F} ${A}" x="6.5" y="5" width="3.8" height="14" rx="1.6"/><rect class="${F} ${A}" x="13.7" y="5" width="3.8" height="14" rx="1.6"/>` },
  ajuda:         { r: "Ajuda",            d: `<path d="M5 5 H19 A2 2 0 0 1 21 7 V14.5 A2 2 0 0 1 19 16.5 H12.5 L8.5 20.5 V16.5 H5 A2 2 0 0 1 3 14.5 V7 A2 2 0 0 1 5 5Z"/><path class="${A}" d="M9.8 9.6 A2.2 2.2 0 1 1 12.4 11.6 C11.8 12 12 12.8 12 13 M12 14.6 V14.7"/>` },
  livros:        { r: "Livros e estudos", d: `<rect x="3.5" y="4" width="5" height="16.5" rx="1"/><rect class="${F} ${A}" x="9.6" y="6.5" width="5" height="14" rx="1"/><path d="M16 6.6 L20.7 7.8 L17.6 20 L12.9 18.8Z" transform="translate(0 -.4)"/>` },
  concluir:      { r: "Concluir",         d: `<path class="${L}" d="${star(12, 12.2, 9.5)}"/><path d="M8.6 12.4 L11 14.8 L15.6 9.8"/>` }
};
const NOMES = Object.keys(ICONES);
const ROTULOS = Object.fromEntries(NOMES.map(n => [n, ICONES[n].r]));
function svg(nome, o) {
  o = o || {}; const ic = ICONES[nome]; if (!ic) return "";
  const t = o.tam || 24;
  const acc = o.label ? `role="img" aria-label="${o.label}"` : `aria-hidden="true" focusable="false"`;
  return `<svg class="ico ${o.cls || ""}" viewBox="0 0 24 24" width="${t}" height="${t}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${acc} xmlns="http://www.w3.org/2000/svg">${ic.d}</svg>`;
}
const api = { svg, NOMES, ROTULOS, ICONES };
if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Icones = api;
})(typeof window !== "undefined" ? window : globalThis);
