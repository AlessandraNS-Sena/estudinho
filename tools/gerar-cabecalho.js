/* Regenera a arte do cabeçalho (arco-íris, nuvens e o Estudinho) dentro do index.html, a partir de js/mascotes.js.
   Uso: node tools/gerar-cabecalho.js */
const fs = require("fs"), path = require("path");
const M = require("../js/mascotes.js");
const f = path.join(__dirname, "..", "index.html");
let s = fs.readFileSync(f, "utf8");
const re = /(<svg class="sky"[^>]*>)[\s\S]*?(<\/svg>)/;
if (!re.test(s)) throw new Error("svg.sky não encontrado");
s = s.replace(re, (m, a, b) => a + M.cabecalho() + b);
fs.writeFileSync(f, s);
console.log("cabeçalho atualizado");
