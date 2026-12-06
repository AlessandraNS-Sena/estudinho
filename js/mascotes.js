/* Só o cenário do cabeçalho (arco-íris, nuvens, estrelinhas) e as cores dos SVGs soltos.
   ATENÇÃO: nenhum mascote é desenhado aqui. Estudinho, Cubinho e Lumi são as ilustrações oficiais em assets/mascotes/ (nunca redesenhar em SVG/CSS).
   As cores vêm de classes (.mf-*, .ml, .mth em css/styles.css), então o tema claro/escuro e a paleta ficam num lugar só.
   Funciona no navegador (window.Mascotes) e no Node (tools/gerar-assets.js usa o mesmo código para o cabeçalho, logos e favicon).
   Tudo aqui é decoração: por padrão o SVG sai com aria-hidden; passe {label:"…"} para dar nome acessível. */
(function (root) {
"use strict";
const f1 = n => (Math.round(n * 10) / 10).toString();
function star(cx, cy, R, k) {
  k = k || 0.48; const p = [];
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? R * k : R; p.push(f1(cx + r * Math.cos(a)) + " " + f1(cy + r * Math.sin(a))); }
  return "M" + p.join(" L") + "Z";
}
const SP = (x, y, s) => `<path class="mf-gold ml1 sp" d="${star(x, y, s)}"/>`;
const wrap = (cls, vb, inner, o) => {
  o = o || {};
  const acc = o.label ? `role="img" aria-label="${o.label}"` : `aria-hidden="true" focusable="false"`;
  return `<svg class="mascote ${cls} ${o.cls || ""}"${o.style ? ` style="${o.style}"` : ""} viewBox="${vb}" ${acc} xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
};

/* ---------- identidade: logos e arte do cabeçalho ---------- */
const ARCOIRIS = (cx, cy, r0, w) => ["#EB4797", "#F7ACC6", "#C4E87D", "#94C2DA", "#203F9A"].map((c, i) => {
  const R = r0 - i * w, r = R - w + 0.4; // bandas coladas
  return `<path d="M${cx - R} ${cy} A${R} ${R} 0 0 1 ${cx + R} ${cy} L${cx + r} ${cy} A${r} ${r} 0 0 0 ${cx - r} ${cy}Z" fill="${c}"/>`;
}).join("");
const NUVEMZINHA = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path class="mf-cream ml" d="M6 40 Q0 40 0 32 Q0 24 9 24 Q10 12 24 12 Q32 4 44 10 Q56 6 64 16 Q80 16 82 30 Q84 40 72 40Z"/></g>`;
/* arte do cabeçalho: arco-íris, nuvens, estrelinhas e o Estudinho sentado numa nuvem */
function cabecalho() {
  return `<g class="rb">${ARCOIRIS(170, 150, 118, 14)}</g>
<g transform="translate(14 122)">${NUVEMZINHA(0, 0, 1)}</g><g transform="translate(222 124)">${NUVEMZINHA(0, 0, .9)}</g>
<g class="tw">${SP(40, 24, 8)}</g><g class="tw">${SP(300, 16, 6)}</g><g class="tw">${SP(318, 70, 5)}</g><g class="tw">${SP(16, 76, 5)}</g>
`;
}
/* mesmas cores em CSS solto, para SVGs que viajam sozinhos (logos, favicon): não há css/styles.css lá dentro */
const CSS_SOLTO = ".ml,.ml1,.mth{stroke:#203F9A;stroke-linejoin:round;stroke-linecap:round}.ml{stroke-width:3}.ml1{stroke-width:1.6}.mth{fill:none;stroke-width:2.4}.mf-sky{fill:#94C2DA}.mf-pl{fill:#F7ACC6}.mf-pink{fill:#EB4797}.mf-cream{fill:#FAF7F2}.mf-blue{fill:#203F9A}.mf-gold{fill:#F2C14E}.mf-lime{fill:#C4E87D}.mf-ink{fill:#0F1B45}.mf-white{fill:#fff}";
const api = { CSS_SOLTO, cabecalho, star, SP, ARCOIRIS, wrap };
if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Mascotes = api;
})(typeof window !== "undefined" ? window : globalThis);
