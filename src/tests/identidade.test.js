// Testes da identidade visual v1.2 (sem navegador): node --test tests/identidade.test.js
const test = require("node:test"), assert = require("node:assert"), fs = require("node:fs"), path = require("node:path");
const raiz = path.join(__dirname, "..");
const repo = path.join(raiz, "..");
const resolve = (...p) => { const a = path.join(raiz, ...p); return fs.existsSync(a) ? a : path.join(repo, ...p); }; // código em src/, imagens em assets/ na raiz (a Vercel junta as duas)
const lerArq = f => fs.readFileSync(resolve(f), "utf8");

const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };

// valores do tema claro e escuro, lidos do css/styles.css (variáveis --ldN)
function temas() {
  const css = lerArq("css/styles.css");
  const pega = linha => Object.fromEntries([...linha.matchAll(/--ld(\d+):(#[0-9A-Fa-f]{6})/g)].map(m => [+m[1], m[2].toUpperCase()]));
  const claro = pega(css.split("\n").find(l => l.startsWith(":root{--ld1:")));
  const escuro = pega(css.split("\n").find(l => l.startsWith(":root[data-theme=dark]{--ld1:")));
  return { claro, escuro };
}
const paleta = { blue: "#203F9A", pink: "#EB4797", "pink-light": "#F7ACC6", sky: "#94C2DA", lime: "#C4E87D", sand: "#EFE8E0" };

test("a paleta oficial está no js/tailwind.config.js e no css/styles.css, sem cores pastel antigas", () => {
  const cfg = lerArq("js/tailwind.config.js"), css = lerArq("css/styles.css");
  for (const [k, v] of Object.entries(paleta)) assert.ok(cfg.includes(`"${k}": "${v}"`) || cfg.includes(`${k}: "${v}"`), "falta no js/tailwind.config.js: " + k);
  assert.ok(/fredoka/i.test(cfg) && /Nunito Sans/.test(cfg), "fontes Fredoka e Nunito Sans no config");
  assert.ok(cfg.includes("heading") && cfg.includes("body"), "font-heading e font-body");
  for (const f of ["index.html", "css/styles.css", "js/app.js", "js/pomo-cena.js", "js/icones.js", "js/tailwind.config.js", "js/identidade.js"])
    for (const velho of ["#FF9CEE", "#FF7BD8", "#85D7FF", "#9BF6FF", "#C5A3FF", "#FFE66D", "#2D234A", "#FFFDF7", "#1A1433"])
      assert.ok(!lerArq(f).toUpperCase().includes(velho), `${f} ainda usa a cor pastel antiga ${velho}`);
  assert.ok(css.includes("--c-pink:#EB4797") && css.includes("--c-icy:#94C2DA") && css.includes("--c-blue:#203F9A"));
});

test("contraste WCAG AA (4,5:1 em texto) nos pares reais, nos temas claro e escuro", () => {
  const { claro, escuro } = temas();
  // [nome, cor do texto, fundo]  (números = variáveis --ldN; ver css/styles.css)
  const pares = (t, nome) => [
    [`${nome}: texto sobre fundo`, t[3], t[1]], [`${nome}: texto sobre cartão`, t[3], t[2]], [`${nome}: texto suave sobre fundo`, t[4], t[1]],
    [`${nome}: texto suave sobre cartão`, t[4], t[2]], [`${nome}: rosa de destaque sobre fundo`, t[8], t[1]], [`${nome}: rosa de destaque sobre cartão`, t[8], t[2]],
    [`${nome}: verde de acerto sobre fundo`, t[10], t[1]], [`${nome}: azul/violeta sobre fundo`, t[9], t[1]], [`${nome}: azul sobre cartão`, t[41], t[2]]
  ];
  for (const [n, a, b] of [...pares(claro, "claro"), ...pares(escuro, "escuro")]) assert.ok(cr(a, b) >= 4.5, `${n}: ${a} sobre ${b} = ${cr(a, b).toFixed(2)}`);
  // botões e superfícies da paleta (texto de alto contraste)
  const botoes = [["primário (branco no azul profundo)", "#FFFFFF", paleta.blue], ["secundário (azul-noite no rosa)", "#0F1B45", paleta.pink],
    ["azul profundo no azul céu", paleta.blue, paleta.sky], ["azul profundo no rosa claro", paleta.blue, paleta["pink-light"]], ["azul profundo no verde-limão", paleta.blue, paleta.lime],
    ["azul profundo na areia", paleta.blue, paleta.sand], ["rosa escuro na areia", "#AD1259", paleta.sand], ["verde escuro no verde-limão", "#2F5D12", paleta.lime]];
  for (const [n, a, b] of botoes) assert.ok(cr(a, b) >= 4.5, `${n} = ${cr(a, b).toFixed(2)}`);
  // regra da marca: branco puro sobre o rosa NÃO passa; por isso o botão secundário usa azul-noite
  assert.ok(cr("#FFFFFF", paleta.pink) < 4.5);
});

test("o Estudinho é só a ilustração oficial: nenhuma pose é desenhada em SVG/CSS e todas as imagens existem", () => {
  const E = require("../js/estudinho.js"), M = require("../js/mascotes.js");
  for (const k of ["estudinho", "estudinhoInner", "estudinhoRosto", "rosto"]) assert.strictEqual(M[k], undefined, "js/mascotes.js não pode desenhar o Estudinho: " + k);
  for (const f of ["js/app.js", "js/pomo-cena.js", "index.html", "js/identidade.js"]) assert.ok(!/Mascotes\.(estudinho|rosto)/.test(lerArq(f)), f + " desenha o Estudinho");
  for (const p of E.POSES) {
    const tam = p === "rosto" ? [160, 320] : [320, 640];
    for (const t of tam) assert.ok(fs.existsSync(resolve("assets", "mascotes", `${p}-${t}.webp`)), `falta assets/mascotes/${p}-${t}.webp`);
    assert.ok(E.ROTULOS[p], "falta rótulo acessível para " + p);
  }
  assert.ok(fs.existsSync(resolve("assets", "mascotes", "originais", "estudinho-original.png")), "a imagem original aprovada fica guardada em originais/");
  assert.ok(/alt=""/.test(E.img("lendo")) && /aria-hidden/.test(E.img("lendo")), "imagem decorativa sem nome");
  assert.ok(/alt="Estudinho lendo"/.test(E.img("lendo", { label: true })), "imagem com nome acessível");
});

function tamanhoPng(f) { const b = fs.readFileSync(resolve(f)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; }
test("logotipos, favicon e PNGs nos tamanhos pedidos (16, 32, 48, 180, 512)", () => {
  for (const f of ["assets/logo/estudinho-logo.svg", "assets/logo/estudinho-logo-escuro.svg", "assets/logo/estudinho-compacto.svg", "assets/logo/estudinho-compacto-escuro.svg", "assets/logo/estudinho-simbolo.svg", "assets/logo/estudinho-simbolo-escuro.svg", "assets/icones/favicon.svg"])
    assert.ok(/^<svg/.test(lerArq(f)) && /<title>Estudinho<\/title>/.test(lerArq(f)), f);
  for (const [f, n] of [["assets/icones/favicon-16.png", 16], ["assets/icones/favicon-32.png", 32], ["assets/icones/favicon-48.png", 48], ["assets/icones/apple-touch-icon.png", 180], ["assets/icones/icon-512.png", 512]]) assert.deepStrictEqual(tamanhoPng(f), [n, n], f);
  const idx = lerArq("index.html");
  assert.ok(idx.includes('href="assets/icones/favicon.svg"') && idx.includes("assets/icones/favicon-32.png") && idx.includes("assets/icones/apple-touch-icon.png"));
});

test("biblioteca de ícones: grade 24x24, nome acessível e uma cor de acento", () => {
  const I = require("../js/icones.js");
  for (const n of ["inicio", "tarefas", "pomodoro", "calendario", "estatisticas", "conquistas", "configuracoes", "perfil", "musica", "som", "pausa", "ajuda", "livros", "concluir"]) {
    assert.ok(I.NOMES.includes(n), "falta o ícone " + n);
    const com = I.svg(n, { label: I.ROTULOS[n] }), sem = I.svg(n);
    assert.ok(com.includes('viewBox="0 0 24 24"') && com.includes('stroke-width="2"') && com.includes(`aria-label="${I.ROTULOS[n]}"`) && com.includes('role="img"'), n);
    assert.ok(sem.includes('aria-hidden="true"') && !sem.includes("aria-label"), n + " sem nome fica decorativo");
    assert.ok(!/#[0-9a-f]{6}/i.test(com), n + " não pode ter cor fixa (usa currentColor e as classes de acento)");
  }
});

test("o Tailwind 3.4.17 continua pelo Play CDN local, com o config carregado logo depois da biblioteca", () => {
  for (const f of ["index.html", "identidade.html"]) {
    const h = lerArq(f), a = h.indexOf("vendor/tailwindcss-3.4.17.js"), b = h.indexOf('src="js/tailwind.config.js"');
    assert.ok(a > 0 && b > a, f + ": o config tem de vir depois da biblioteca (o Play CDN descarta config feito antes)");
    assert.ok(!/<script>[^<]/.test(h), f + ": sem script inline (CSP)");
  }
  assert.ok(lerArq("vendor/tailwindcss-3.4.17.js").includes("3.4.17"));
});

test("movimento reduzido: animações e transições são desligadas com prefers-reduced-motion", () => {
  const css = lerArq("css/styles.css");
  assert.ok(/prefers-reduced-motion:reduce\)\{\*,\*::before,\*::after\{animation-duration:\.01ms!important/.test(css));
  for (const k of ["flutua", "respira", "pulo", "toast-in", "conq-pop"]) {
    const i = css.indexOf("@keyframes " + k); assert.ok(i > 0, k);
    assert.ok(css.lastIndexOf("prefers-reduced-motion:no-preference", i) > css.lastIndexOf("prefers-reduced-motion:reduce", i) || css.lastIndexOf("prefers-reduced-motion:no-preference", i) > 0, k + " fora do bloco no-preference");
  }
});

test("Cubinho e Lumi são as ilustrações oficiais (WebP do GIF aprovado), sem desenho em SVG, e cada etapa da cena aponta para um arquivo que existe", () => {
  const M = require("../js/mascotes.js"), src = lerArq("js/pomo-cena.js");
  for (const k of ["cubinho", "cubinhoInner", "lumi", "lumiInner"]) assert.strictEqual(M[k], undefined, "js/mascotes.js não pode desenhar " + k);
  assert.ok(!/<svg|Mascotes\./.test(src), "js/pomo-cena.js não pode desenhar mascotes");
  const nomes = [...src.matchAll(/"((?:cubinho|lumi)-[a-z-]+)"/g)].map(m => m[1]);
  assert.ok(nomes.length >= 8, "etapas do Cubinho e da Lumi em js/pomo-cena.js");
  for (const n of nomes) assert.ok(fs.existsSync(resolve("assets", "mascotes", n + ".webp")), "falta assets/mascotes/" + n + ".webp");
  for (const g of ["cubinho-lumi-1.gif", "cubinho-lumi-2.gif"]) assert.ok(fs.existsSync(resolve("assets", "mascotes", "originais", g)), "o GIF original fica guardado: " + g);
});

test("toda referência local (src, href, srcset) dos HTML e as imagens montadas pelo JS apontam para arquivos que existem", () => {
  for (const f of ["index.html", "identidade.html"]) {
    const h = lerArq(f);
    for (const m of h.matchAll(/(?:src|href)="([^"#?]+)"/g)) {
      const u = m[1]; if (/^(https?:|data:|mailto:)/.test(u)) continue;
      assert.ok(fs.existsSync(resolve(u)), `${f}: ${u} não existe (caminho quebrado depois de mover pastas?)`);
    }
    for (const m of h.matchAll(/srcset="([^"]+)"/g)) for (const p of m[1].split(",")) { const u = p.trim().split(/\s+/)[0]; assert.ok(fs.existsSync(resolve(u)), `${f}: srcset ${u} não existe`); }
  }
  // o cabeçalho não pode desenhar o mascote: só cenário (arco-íris, nuvens, estrelas) + a imagem oficial
  const idx = lerArq("index.html"); assert.ok(!/class="cb-eyes"|class="nuvem"/.test(idx), "index.html desenha o mascote em SVG");
  // a aba ativa precisa de contraste nos dois temas: usa a cor de texto semântica, não o azul fixo
  assert.ok(/\.tabs a\[aria-current=page\][^{]*\{@apply text-texto/.test(idx), "aba ativa deve usar text-texto");
  const css = lerArq("css/styles.css"); assert.ok(!/url\(/.test(css), "css com url() relativo quebra se a pasta mudar");
  const vi = fs.readFileSync(path.join(repo, ".vercelignore"), "utf8"); assert.ok(vi.includes("assets/mascotes/originais"), "as artes originais (21 MB) não devem ir para a produção");
});

test("Sair deste aparelho apaga as respostas, os resumos e os pomodoros locais (não vaza para a próxima conta)", () => {
  const l = lerArq("js/app.js").split("\n").find(x => x.includes('a==="syncoff"'));
  assert.ok(l, "handler syncoff");
  for (const k of ['K("resp")', 'K("resumos")', 'K("pomolog")', '"sync-code"', '"pomo"']) assert.ok(l.includes(k), "syncoff precisa limpar " + k);
});
