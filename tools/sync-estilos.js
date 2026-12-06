/* Copia o bloco de estilos Tailwind do index.html (o 1º <style type="text/tailwindcss">) para o identidade.html,
   para a página de identidade sempre usar exatamente os mesmos componentes do site. Uso: node tools/sync-estilos.js */
const fs = require("fs"), path = require("path");
const raiz = path.join(__dirname, "..");
const idx = fs.readFileSync(path.join(raiz, "index.html"), "utf8");
const ini = idx.indexOf('<style type="text/tailwindcss">');
if (ini < 0) throw new Error("bloco do index.html não encontrado");
const a = idx.indexOf(">", ini) + 1, b = idx.indexOf("</style>", a);
const bloco = idx.slice(a, b);
const f = path.join(raiz, "identidade.html");
let h = fs.readFileSync(f, "utf8");
const marca = '<style type="text/tailwindcss" id="comuns">';
const i = h.indexOf(marca);
if (i < 0) throw new Error("bloco comuns não encontrado");
const i2 = h.indexOf(">", i) + 1, j = h.indexOf("</style>", i2);
h = h.slice(0, i2) + bloco + h.slice(j);
fs.writeFileSync(f, h);
console.log("estilos sincronizados");
