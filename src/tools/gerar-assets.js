/* Gera os logos, o favicon e os PNGs da identidade (v1.2) a partir do rosto oficial (assets/mascotes/rosto-320.webp) e do lettering em tools/lettering-estudinho.json.
   Uso: node tools/gerar-assets.js        (precisa de Chrome/Edge só para os PNGs; defina CHROME_PATH se não achar)
   Saída: assets/logo/estudinho-logo.svg, -compacto, -simbolo (+ versões -escuro), assets/icones/favicon.svg, favicon-16/32/48.png, assets/icones/apple-touch-icon.png (180), assets/icones/icon-512.png. */
const fs = require("fs"), path = require("path"), cp = require("child_process");
const M = { CSS_SOLTO: "" };
const raiz = path.join(__dirname, "..", ".."); /* raiz do repositório: logos e ícones ficam em assets/ */
const L = JSON.parse(fs.readFileSync(path.join(__dirname, "lettering-estudinho.json"), "utf8"));
const [bx0, by0, bx1, by1] = L.bbox, LW = bx1 - bx0, LH = by1 - by0;
const azul = "#203F9A", areia = "#EFE8E0", rosaClaro = "#F7ACC6", noite = "#0F1B45";
/* lettering Fredoka Bold em contornos, com uma sombrinha rosa clara atrás (sem depender de fonte instalada) */
function letras(x, base, largura, cor, escuro) {
  const k = largura / LW, tx = x - bx0 * k;
  const g = `<path d="${L.d}" transform="translate(${tx.toFixed(2)} ${base}) scale(${k.toFixed(5)})"`;
  return `${g} fill="${rosaClaro}" stroke="${rosaClaro}" stroke-width="${(7 / k).toFixed(1)}" stroke-linejoin="round" transform-origin="0 0" opacity="${escuro ? ".0" : "1"}"/>` +
         `${g} fill="${cor}"/>`;
}
const svg = (vb, inner, titulo) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" role="img" aria-label="${titulo}"><title>${titulo}</title><style>${M.CSS_SOLTO}</style>${inner}</svg>\n`;
/* o Estudinho nos logos é a ilustração oficial (assets/mascotes), embutida em base64 para o SVG viajar sozinho: nada é redesenhado */
const b64 = f => "data:image/webp;base64," + fs.readFileSync(path.join(raiz, "assets", "mascotes", f)).toString("base64");
const imagem = (f, x, y, w, h) => `<image href="${b64(f)}" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
function principal(escuro) {
  const cor = escuro ? areia : azul;
  const fundo = escuro ? `<ellipse cx="210" cy="108" rx="112" ry="104" fill="${areia}"/>` : "";
  return svg("0 0 420 300", `${fundo}${imagem("estudinho-640.webp", 118, 0, 184, 193)}` + letras(46, 282, 328, cor, escuro), "Estudinho");
}
function compacto(escuro) {
  const cor = escuro ? areia : azul;
  const fundo = escuro ? `<circle cx="52" cy="54" r="50" fill="${areia}"/>` : "";
  return svg("0 0 388 108", `${fundo}${imagem("rosto-320.webp", 2, 2, 100, 100)}` + letras(118, 72, 262, cor, escuro), "Estudinho");
}
function simbolo(escuro) {
  const fundo = escuro ? `<circle cx="60" cy="60" r="60" fill="${areia}"/>` : "";
  return svg("0 0 120 120", `${fundo}${imagem("rosto-320.webp", 6, 6, 108, 108)}`, "Estudinho");
}
/* favicon: rosto oficial sobre areia com borda azul */
function favicon() {
  return svg("0 0 64 64", `<rect x="2" y="2" width="60" height="60" rx="15" fill="${areia}" stroke="${azul}" stroke-width="3"/>${imagem("rosto-160.webp", 8, 8, 48, 48)}`, "Estudinho");
}
const w = (f, s) => { fs.writeFileSync(path.join(raiz, f), s); console.log("ok", f); };
fs.mkdirSync(path.join(raiz, "assets", "logo"), { recursive: true });
w("assets/logo/estudinho-logo.svg", principal(false)); w("assets/logo/estudinho-logo-escuro.svg", principal(true));
w("assets/logo/estudinho-compacto.svg", compacto(false)); w("assets/logo/estudinho-compacto-escuro.svg", compacto(true));
w("assets/logo/estudinho-simbolo.svg", simbolo(false)); w("assets/logo/estudinho-simbolo-escuro.svg", simbolo(true));
w("assets/icones/favicon.svg", favicon());
const tmp = path.join(raiz, ".gstack", "tmp-assets"); fs.mkdirSync(tmp, { recursive: true });
w(".gstack/tmp-assets/fav-simples.svg", favicon());
/* PNGs pelo Chrome headless */
const cands = [process.env.CHROME_PATH, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "/usr/bin/google-chrome", "/usr/bin/chromium"].filter(Boolean);
const chrome = cands.find(c => fs.existsSync(c));
if (!chrome) { console.log("Chrome não encontrado: PNGs não gerados (defina CHROME_PATH)."); process.exit(0); }
function png(origem, destino, tam) {
  const html = path.join(tmp, "png-" + tam + ".html");
  fs.writeFileSync(html, `<!doctype html><meta charset=utf-8><style>html,body{margin:0;background:transparent}img{display:block;width:${tam}px;height:${tam}px}</style><img src="file:///${origem.split(path.sep).join("/")}">`);
  cp.execFileSync(chrome, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--default-background-color=00000000", `--window-size=${tam},${tam}`, `--screenshot=${path.join(raiz, destino)}`, "file:///" + html.split(path.sep).join("/")], { stdio: "ignore" });
  console.log("ok", destino, tam + "px");
}
const completo = path.join(raiz, "assets/icones/favicon.svg"), simples = path.join(tmp, "fav-simples.svg");
png(simples, "assets/icones/favicon-16.png", 16); png(simples, "assets/icones/favicon-32.png", 32);
png(completo, "assets/icones/favicon-48.png", 48); png(completo, "assets/icones/apple-touch-icon.png", 180); png(completo, "assets/icones/icon-512.png", 512);
