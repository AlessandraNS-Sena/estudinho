/* Cubinho (gelinho) e Lumi (velinha) do Pomodoro + cenário do cabeçalho.
   ATENÇÃO: o Estudinho NÃO é desenhado aqui. O mascote oficial é a imagem em assets/mascotes/ (nunca redesenhar em SVG/CSS).
   Cubinho e Lumi são desenhos PROVISÓRIOS, em SVG, até chegarem as artes oficiais deles (ver README).
   As cores vêm de classes (.mf-*, .ml, .mth em styles.css), então o tema claro/escuro e a paleta ficam num lugar só.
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

/* ---------- Cubinho: gelinho (ice cube) ---------- */
const escolhe = (estado, foco, pausa) => estado === "pausa" ? pausa : estado === "auto" ? `<g class="f-foco">${foco}</g><g class="f-pausa">${pausa}</g>` : foco;
function cubinhoInner(estado) {
  const rosto = escolhe(estado,
    `<ellipse class="mf-blue" cx="49" cy="65" rx="3.8" ry="4.8"/><ellipse class="mf-blue" cx="71" cy="65" rx="3.8" ry="4.8"/><circle fill="#fff" cx="50.4" cy="63" r="1.4"/><circle fill="#fff" cx="72.4" cy="63" r="1.4"/><path class="mf-ink" d="M53 73 Q60 82 67 73Z"/>`,
    `<path class="mth" d="M45 66 Q50 70 55 66 M65 66 Q70 70 75 66"/><ellipse class="mf-ink" cx="60" cy="77" rx="2.8" ry="2.4"/>`);
  return `<ellipse class="ic-poca mf-sky ml" cx="60" cy="108" rx="40" ry="9"/>
<g class="ic-pf"><ellipse class="mf-blue" cx="50" cy="107" rx="2.6" ry="3.2"/><ellipse class="mf-blue" cx="70" cy="107" rx="2.6" ry="3.2"/><path class="mth" d="M54 111 Q60 116 66 111"/><ellipse class="mf-pink" opacity=".6" cx="40" cy="110" rx="4.5" ry="2.6"/><ellipse class="mf-pink" opacity=".6" cx="80" cy="110" rx="4.5" ry="2.6"/></g>
<g class="ic-cubo"><rect class="mf-sky ml" x="26" y="34" width="68" height="74" rx="20"/>
<path d="M36 46 Q36 40 44 40 L54 40" fill="none" stroke="#FAF7F2" stroke-width="4.5" stroke-linecap="round" opacity=".85"/><path d="M82 52 L82 60" stroke="#FAF7F2" stroke-width="4.5" stroke-linecap="round" opacity=".7"/>
<g class="face">${rosto}<ellipse class="mf-pink" opacity=".65" cx="39" cy="74" rx="5" ry="3.2"/><ellipse class="mf-pink" opacity=".65" cx="81" cy="74" rx="5" ry="3.2"/></g></g>
<path class="ic-gota g1 mf-sky ml1" d="M101 70 Q96 79 101 83 Q106 79 101 70Z"/><path class="ic-gota g2 mf-sky ml1" d="M22 88 Q18 95 22 98.5 Q26 95 22 88Z"/>`;
}
const cubinho = (estado, o) => wrap("cubinho", "0 0 120 130", cubinhoInner(estado), o);

/* ---------- Lumi: velinha ---------- */
function lumiInner(estado) {
  const rosto = escolhe(estado,
    `<ellipse class="mf-blue" cx="54" cy="78" rx="3.2" ry="4.2"/><ellipse class="mf-blue" cx="66" cy="78" rx="3.2" ry="4.2"/><circle fill="#fff" cx="55.2" cy="76.4" r="1.2"/><circle fill="#fff" cx="67.2" cy="76.4" r="1.2"/><path class="mth" d="M56 86 Q60 90 64 86"/>`,
    `<path class="mth" d="M50 78 Q54 82 58 78 M62 78 Q66 82 70 78"/><path class="mth" d="M57 87 Q60 89 63 87"/>`);
  return `<ellipse class="cd-poca mf-pl ml" cx="60" cy="108" rx="34" ry="8"/>
<g class="cd-cera"><path class="mf-cream ml" d="M40 62 Q40 54 48 54 L72 54 Q80 54 80 62 L80 106 Q80 110 76 110 L44 110 Q40 110 40 106Z"/>
<path class="mf-pl ml1" d="M40 62 Q40 54 48 54 L72 54 Q80 54 80 62 L80 68 Q76 74 72 68 Q68 76 64 68 Q60 72 56 68 Q52 76 48 68 Q44 74 40 68Z"/>
<g class="face">${rosto}<ellipse class="mf-pink" opacity=".6" cx="48" cy="88" rx="4" ry="2.6"/><ellipse class="mf-pink" opacity=".6" cx="72" cy="88" rx="4" ry="2.6"/></g></g>
<g class="cd-fogo"><path d="M60 54 L60 46" stroke="#203F9A" stroke-width="3" stroke-linecap="round"/>
<g class="cd-chama"><path class="mf-pink ml" d="M60 14 Q74 28 70 41 Q67 47 60 47 Q53 47 50 41 Q46 28 60 14Z"/><path class="mf-gold" d="M60 26 Q67 34 65 40 Q63 44 60 44 Q57 44 55 40 Q53 34 60 26Z"/></g></g>
<g class="lm-brilho"><circle class="mf-pl" cx="60" cy="76" r="30" opacity=".35"/>${SP(60, 62, 12)}${SP(32, 80, 5)}${SP(90, 76, 6)}</g>`;
}
const lumi = (estado, o) => wrap("lumi", "0 0 120 130", lumiInner(estado), o);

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
/* mesmas cores em CSS solto, para SVGs que viajam sozinhos (logos, favicon): não há styles.css lá dentro */
const CSS_SOLTO = ".ml,.ml1,.mth{stroke:#203F9A;stroke-linejoin:round;stroke-linecap:round}.ml{stroke-width:3}.ml1{stroke-width:1.6}.mth{fill:none;stroke-width:2.4}.mf-sky{fill:#94C2DA}.mf-pl{fill:#F7ACC6}.mf-pink{fill:#EB4797}.mf-cream{fill:#FAF7F2}.mf-blue{fill:#203F9A}.mf-gold{fill:#F2C14E}.mf-lime{fill:#C4E87D}.mf-ink{fill:#0F1B45}.mf-white{fill:#fff}";
const api = { CSS_SOLTO, cubinho, cubinhoInner, lumi, lumiInner, cabecalho, star, SP, ARCOIRIS, wrap };
if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Mascotes = api;
})(typeof window !== "undefined" ? window : globalThis);
