// Teste ponta a ponta no Chrome (sem dependências): node --test tests/*.test.js
// Precisa do Chrome ou Edge instalado. Use CHROME_PATH para apontar outro executável.
// Sem navegador, os testes são pulados.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const http = require("http");
const { spawn } = require("child_process");

const ROOT = path.join(__dirname, "..");
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".svg": "image/svg+xml", ".json": "application/json" };
const CANDIDATES = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
].filter(Boolean);
const CHROME = CANDIDATES.find((p) => fs.existsSync(p));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let server, chrome, ws, base, profile, nextId = 1;
const pending = new Map();
const pageErrors = [];

async function startAll() {
  server = http.createServer((req, res) => {
    const u = decodeURIComponent(req.url.split("?")[0]);
    const f = path.join(ROOT, u === "/" ? "index.html" : u);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.statusCode = 404; return res.end(); }
    res.setHeader("content-type", MIME[path.extname(f)] || "application/octet-stream");
    fs.createReadStream(f).pipe(res);
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${server.address().port}/`;

  profile = fs.mkdtempSync(path.join(os.tmpdir(), "estudinho-e2e-"));
  const port = 9300 + Math.floor(Math.random() * 500);
  chrome = spawn(CHROME, ["--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check", ...(process.env.CI ? ["--no-sandbox"] : []),
    `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "--window-size=420,900", "about:blank"], { stdio: "ignore" });
  let target;
  for (let i = 0; i < 60 && !target; i++) {
    await sleep(250);
    try { target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page"); } catch (e) {}
  }
  assert.ok(target, "o Chrome não abriu a porta de depuração");
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); }
    else if (d.method === "Runtime.exceptionThrown") pageErrors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
  };
  await send("Runtime.enable"); await send("Page.enable");
}
function send(method, params = {}) {
  return new Promise((resolve) => { const id = nextId++; pending.set(id, resolve); ws.send(JSON.stringify({ id, method, params })); });
}
async function ev(expr) {
  const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.result.exceptionDetails) throw new Error("avaliação falhou: " + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text));
  return r.result.result.value;
}
async function waitFor(expr, what, ms = 5000) {
  const t = Date.now();
  while (Date.now() - t < ms) { try { if (await ev(expr)) return; } catch (e) {} await sleep(80); }
  throw new Error("tempo esgotado esperando: " + what);
}
async function open(hash = "hoje", { clear = true } = {}) {
  await send("Page.navigate", { url: base + "?t=" + Date.now() + "#" + hash });
  await waitFor("document.readyState==='complete'&&!!document.querySelector('main h2, main .ph, main .card')", "página carregar");
  if (clear) { await ev("localStorage.clear();1"); await send("Page.navigate", { url: base + "?t=" + Date.now() + "#" + hash }); await waitFor("document.readyState==='complete'&&!!document.querySelector('main h2, main .ph, main .card')", "recarregar"); }
  await ev("window.confirm=()=>true;1");
}
const click = (sel) => ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)throw new Error('sem elemento ${sel}');e.click();return 1})()`);
const text = () => ev("document.querySelector('main').innerText.replace(/\\s+/g,' ')");

/* responde a questão aberta: revela (se estiver coberta), escolhe a alternativa `n`, marca confiança e confirma */
async function answer(n = 0, conf = 0) {
  await waitFor("!!document.querySelector('[data-act=sel],[data-act=reveal]')", "questão aparecer");
  if (await ev("!!document.querySelector('[data-act=reveal]')")) await click("[data-act=reveal]");
  await waitFor("document.querySelectorAll('[data-act=sel]').length>=2", "alternativas");
  await ev(`document.querySelectorAll('[data-act=sel]')[${n}].click();document.querySelectorAll('[data-act=conf]')[${conf}].click();1`);
  await click("[data-act=confirm]");
}

// No CI (variável CI definida) a ausência do navegador é falha, não pulo: assim o teste não "passa" sem rodar.
const skip = CHROME || process.env.CI ? false : "Chrome/Edge não encontrado (defina CHROME_PATH)";
test("e2e: fluxo completo no navegador", { skip, timeout: 180000 }, async (t) => {
  assert.ok(CHROME, "Chrome/Edge não encontrado (defina CHROME_PATH)");
  await startAll();
  t.after(async () => { try { ws.close(); } catch (e) {} chrome.kill(); server.close(); await sleep(400); try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) {} });

  await t.test("abre, mostra o nome e todas as abas renderizam sem erro", async () => {
    await open("hoje");
    assert.strictEqual(await ev("document.title"), "Estudinho · Módulo 8");
    assert.ok(await ev("!!document.querySelector('.brand img')"));
    for (const h of ["hoje", "cronograma", "simulado", "resumos", "erros", "tecnica", "ajustes"]) {
      await ev(`location.hash=${JSON.stringify(h)};1`);
      await waitFor("!!document.querySelector('main h2')", "título da aba " + h);
      assert.ok((await text()).length > 40, "aba " + h + " vazia");
    }
    const grupos = await ev("[...document.querySelectorAll('#tabs .grp')].map(g=>g.getAttribute('aria-label')+':'+[...g.children].map(a=>a.getAttribute('href')).join(','))");
    assert.deepStrictEqual(grupos, ["Planejar:#cronograma", "Praticar:#simulado,#erros", "Aprender:#resumos,#tecnica"]);
    await ev("location.hash='tecnica';1");
    await waitFor("!!document.querySelector('[data-act=pomoopen]')", "atalho do pomodoro");
    await click("[data-act=pomoopen]");
    assert.ok(await ev("!document.getElementById('pomoPanel').hidden"), "painel do pomodoro abriu");
    assert.deepStrictEqual(pageErrors, []);
  });

  await t.test("simulado misto: responde 30 questões, vê o feedback e o resultado", async () => {
    await open("simulado");
    await click("[data-act=start][data-mode=mix]");
    for (let i = 0; i < 30; i++) {
      await answer(i % 4, i % 3);
      await waitFor("!!document.querySelector('[data-act=next]')", "botão próxima");
      const fb = await text();
      assert.match(fb, /Acertou!|Você caiu em:/, "feedback depois de confirmar na questão " + (i + 1));
      await click("[data-act=next]");
    }
    await waitFor("/de 30/.test(document.querySelector('main').innerText)", "resultado");
    assert.match(await text(), /Simulado misto: \d+ de 30/);
    const R = JSON.parse(await ev("localStorage.getItem('m8-resp')"));
    assert.strictEqual(R.length, 30, "30 respostas salvas");
    for (const r of R) {
      assert.ok(r.id && r.q && r.t && r.ax && typeof r.ok === "boolean" && r.trap && r.conf && r.mode === "mix" && r.ts > 0, "registro completo");
    }
    assert.strictEqual(new Set(R.map((r) => r.q)).size, 30, "sem questão repetida");
    assert.deepStrictEqual(pageErrors, []);
  });

  await t.test("as respostas sobrevivem a recarregar e alimentam Meus erros e a revisão", async () => {
    await ev("location.reload();1"); await sleep(500);
    await waitFor("document.readyState==='complete'&&!!document.querySelector('main h2')", "recarregar");
    assert.strictEqual(JSON.parse(await ev("localStorage.getItem('m8-resp')")).length, 30);
    await ev("location.hash='erros';1");
    await waitFor("/Meus erros/.test(document.querySelector('main').innerText)", "aba erros");
    assert.doesNotMatch(await text(), /Ainda não há respostas/);
    const wrong = JSON.parse(await ev("localStorage.getItem('m8-resp')")).filter((r) => !r.ok).length;
    if (wrong) {
      await click("[data-act=start][data-mode=review]");
      await waitFor("!!document.querySelector('[data-act=sel],[data-act=reveal]')", "revisão abrir");
      assert.match(await text(), /Refazer erros/);
    }
  });

  await t.test("sair no meio pede confirmação; recusar mantém o simulado", async () => {
    await open("simulado");
    await click("[data-act=start][data-mode=topics]");
    await answer(0, 0);
    await click("[data-act=next]");
    await waitFor("!!document.querySelector('[data-act=quit]')", "botão sair");
    await ev("window.__asked=0;window.confirm=()=>{window.__asked++;return false};1");
    await click("[data-act=quit]");
    assert.strictEqual(await ev("window.__asked"), 1);
    assert.ok(await ev("!!document.querySelector('[data-act=quit]')"), "continuou no simulado");
    await ev("window.confirm=()=>true;1");
    await click("[data-act=quit]");
    await waitFor("!document.querySelector('[data-act=quit]')", "sair");
  });

  await t.test("simulado completo: confirma, mostra o tempo restante e encerra ao acabar", async () => {
    await open("simulado");
    await ev("window.__asked=[];window.confirm=(m)=>{window.__asked.push(m);return false};1");
    await click("[data-act=start][data-mode=full]");
    assert.strictEqual(await ev("window.__asked.length"), 1);
    assert.match(await ev("window.__asked[0]"), /90 min/);
    assert.ok(!(await ev("!!document.querySelector('[data-act=quit]')")), "não começou ao recusar");
    await ev("window.confirm=()=>true;1");
    await click("[data-act=start][data-mode=full]");
    await waitFor("!!document.getElementById('clock')", "relógio");
    assert.match(await ev("document.getElementById('clock').textContent"), /^restam \d+:\d\d$/);
    await answer(0, 0);   // no modo completo a correção só vem no fim: já passa para a próxima
    await waitFor("/2 de 45/.test(document.querySelector('main').innerText)", "segunda questão sem feedback");
    assert.doesNotMatch(await text(), /Acertou!|Você caiu em:/);
    await ev("(()=>{const d=Date.now;Date.now=()=>d()+91*60000;return 1})()");
    await waitFor("/O tempo acabou/.test(document.querySelector('main').innerText)", "encerrar por tempo", 4000);
    assert.match(await text(), /respondeu 1 de 45/);
  });

  await t.test("resumo: marcar o status fica salvo e aparece no recarregar", async () => {
    await open("resumos");
    await waitFor("!!document.querySelector('[data-act]')", "resumos");
    const topic = await ev("Object.keys(window.MODULOS.m8.resumos)[0]");
    await ev(`localStorage.setItem('m8-resumos',JSON.stringify({[${JSON.stringify(topic)}]:{st:'domino',ts:Date.now()}}));location.reload();1`);
    await sleep(500);
    await waitFor("document.readyState==='complete'&&!!document.querySelector('main h2')", "recarregar");
    assert.match(await text(), /1\s*que você domina/);
  });

  await t.test("sem erros de JavaScript em todo o percurso", async () => {
    assert.deepStrictEqual(pageErrors, []);
  });
});
