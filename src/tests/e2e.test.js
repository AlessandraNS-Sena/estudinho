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
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".svg": "image/svg+xml", ".json": "application/json", ".css": "text/css" };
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
    let f = path.join(ROOT, u === "/" ? "index.html" : u);
    if (u.startsWith("/assets/")) f = path.join(ROOT, "..", u); // como o build da Vercel: src/ + assets/ na mesma raiz
    if (!(f.startsWith(ROOT) || f.startsWith(path.join(ROOT, "..", "assets"))) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.statusCode = 404; return res.end(); }
    res.setHeader("content-type", MIME[path.extname(f)] || "application/octet-stream");
    // mesmos cabeçalhos do site publicado (vercel.json), para pegar bloqueios do CSP
    for (const h of JSON.parse(fs.readFileSync(path.join(ROOT, "..", "vercel.json"), "utf8")).headers[0].headers) res.setHeader(h.key, h.value);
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
  await send("Page.addScriptToEvaluateOnNewDocument", { source: "window.__csp=[];addEventListener('securitypolicyviolation',e=>window.__csp.push(e.violatedDirective+' '+e.blockedURI))" });
}
function send(method, params = {}) {
  return new Promise((resolve) => { const id = nextId++; pending.set(id, resolve); ws.send(JSON.stringify({ id, method, params })); });
}
async function ev(expr) {
  const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.result.exceptionDetails) throw new Error("avaliação falhou: " + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text) + " | " + String(expr).slice(0, 120));
  return r.result.result.value;
}
async function waitFor(expr, what, ms = 5000) {
  const t = Date.now();
  while (Date.now() - t < ms) { try { if (await ev(expr)) return; } catch (e) {} await sleep(80); }
  throw new Error("tempo esgotado esperando: " + what);
}
async function open(hash = "hoje", { clear = true } = {}) {
  await send("Page.navigate", { url: base + "?t=" + Date.now() + "#" + hash });
  await waitFor("document.readyState==='complete'&&getComputedStyle(document.documentElement).getPropertyValue('--tw-ready').trim()==='1'&&!!document.querySelector('main h2, main .ph, main .card')", "página carregar");
  if (clear) { await ev("localStorage.clear();1"); await send("Page.navigate", { url: base + "?t=" + Date.now() + "#" + hash }); await waitFor("document.readyState==='complete'&&getComputedStyle(document.documentElement).getPropertyValue('--tw-ready').trim()==='1'&&!!document.querySelector('main h2, main .ph, main .card')", "recarregar"); }
  await ev("window.confirm=()=>true;1");
}
const click = (sel) => ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)throw new Error(${JSON.stringify('sem elemento ' + sel)});e.click();return 1})()`);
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
    assert.match(await ev("window.__asked[0]"), /22 questões \(20 objetivas e 2 discursivas\)/);
    assert.ok(!(await ev("!!document.querySelector('[data-act=quit]')")), "não começou ao recusar");
    await ev("window.confirm=()=>true;1");
    await click("[data-act=start][data-mode=full]");
    await waitFor("!!document.getElementById('clock')", "relógio");
    assert.match(await ev("document.getElementById('clock').textContent"), /^restam \d+:\d\d$/);
    await answer(0, 0);   // no modo completo a correção só vem no fim: já passa para a próxima
    await waitFor("/2 de 22/.test(document.querySelector('main').innerText)", "segunda questão sem feedback");
    assert.doesNotMatch(await text(), /Acertou!|Você caiu em:/);
    await ev("(()=>{const d=Date.now;Date.now=()=>d()+91*60000;return 1})()");
    await waitFor("/O tempo acabou/.test(document.querySelector('main').innerText)", "encerrar por tempo", 4000);
    assert.match(await text(), /respondeu 1 de 20/);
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

  await t.test("agenda do Google direta: conecta, mostra eventos, aponta choque e cria evento (Google simulado)", async () => {
    // Simula o Google (login e API) e congela o relógio em 07/12/2026, antes da página carregar.
    const mock = `(()=>{
      const R=Date,fixed=new R("2026-12-07T08:00:00").getTime();
      class D extends R{constructor(...a){a.length?super(...a):super(fixed)} static now(){return fixed}}
      window.Date=D;
      window.__scopes=[];window.__calls=[];
      window.google={accounts:{oauth2:{
        initTokenClient:(c)=>({requestAccessToken:()=>{window.__scopes.push(c.scope);setTimeout(()=>c.callback({access_token:"TOKEN-FALSO",expires_in:3600}),10)}}),
        revoke:(t,cb)=>{window.__revoked=t;cb&&cb()}}}};
      const of=window.fetch.bind(window);
      const at=(h,m)=>{const d=new R(fixed);d.setHours(h,m,0,0);return d.toISOString()};
      window.fetch=async(u,o)=>{u=String(u);
        if(u.startsWith("https://www.googleapis.com/calendar/v3/")){
          window.__calls.push({u,method:(o&&o.method)||"GET",auth:o&&o.headers&&o.headers.Authorization,body:o&&o.body});
          if(o&&o.method==="POST")return new Response(JSON.stringify({id:"novo"}),{status:200});
          return new Response(JSON.stringify({items:[
            {id:"e1",summary:"Matemática: k-means",start:{dateTime:at(7,30)},end:{dateTime:at(8,15)}},
            {id:"e2",summary:"Dentista",start:{dateTime:at(10,50)},end:{dateTime:at(11,20)}},
            {id:"e3",summary:"Reunião de grupo",start:{dateTime:at(15,0)},end:{dateTime:at(15,30)}}]}),{status:200});}
        return of(u,o)};
    })();`;
    const { result: { identifier } } = await send("Page.addScriptToEvaluateOnNewDocument", { source: mock }).then((r) => r);
    try {
      await open("ajustes");
      await ev("localStorage.setItem('perfil',JSON.stringify({nome:'',owner:true}));1"); // a dona vê o cronograma do arquivo
      await open("ajustes", { clear: false });
      await waitFor("!!document.getElementById('gcalId')", "campo do ID de cliente");
      // ID inválido é recusado
      await ev("document.getElementById('gcalId').value='abc';document.querySelector('[data-act=gsave]').click();1");
      assert.match(await ev("document.getElementById('gcalMsg').textContent"), /não parece válido/);
      assert.strictEqual(await ev("localStorage.getItem('gcal-client-id')"), null);
      // ID válido é salvo
      await ev("document.getElementById('gcalId').value='1234567890-teste.apps.googleusercontent.com';document.querySelector('[data-act=gsave]').click();1");
      assert.match(await ev("document.getElementById('gcalMsg').textContent"), /ID salvo/);
      // Cronograma: conectar
      await ev("location.hash='cronograma';1");
      await waitFor("!!document.querySelector('[data-act=gconnect]')", "botão Conectar agenda");
      await click("[data-act=day][data-d='2026-12-07']");
      await click("[data-act=gconnect]");
      await waitFor("/Agenda do Google conectada/.test(document.querySelector('main').innerText)", "agenda conectada");
      assert.deepStrictEqual(await ev("window.__scopes"), ["https://www.googleapis.com/auth/calendar.events.readonly"], "pede só leitura ao conectar");
      const list = await ev("window.__calls[0]");
      assert.match(list.u, /calendars\/primary\/events\?/);
      assert.strictEqual(list.auth, "Bearer TOKEN-FALSO");
      // evento igual ao bloco, choque e evento extra
      const body = await text();
      assert.match(body, /Na sua agenda/);
      assert.match(body, /Choca com "Dentista"/);
      // token só na memória: nada em localStorage nem em sessionStorage
      assert.doesNotMatch(await ev("JSON.stringify(localStorage)+JSON.stringify(sessionStorage)"), /TOKEN-FALSO/);
      // criar evento: só aí pede a permissão de escrita
      await ev("(()=>{const b=document.querySelector('[data-act=caladd]');if(!b)throw new Error('sem botão Pôr na agenda');b.click();return 1})()");
      await waitFor("window.__calls.some(c=>c.method==='POST')", "POST de criação");
      assert.deepStrictEqual(await ev("window.__scopes"), ["https://www.googleapis.com/auth/calendar.events.readonly", "https://www.googleapis.com/auth/calendar.events"]);
      const post = await ev("window.__calls.find(c=>c.method==='POST')");
      const sent = JSON.parse(post.body);
      assert.ok(sent.summary && sent.start.dateTime && sent.end.dateTime && sent.start.timeZone);
      assert.match(sent.description, /Criado pela página de estudos/);
      // desconectar revoga e limpa
      await ev("location.hash='ajustes';1");
      await waitFor("!!document.querySelector('[data-act=gdisc]')", "botão Desconectar");
      await click("[data-act=gdisc]");
      assert.strictEqual(await ev("window.__revoked"), "TOKEN-FALSO");
      assert.doesNotMatch(await text(), /Agenda do Google conectada/);
    } finally {
      await send("Page.removeScriptToEvaluateOnNewDocument", { identifier });
    }
  });

  await t.test("QA: limite de tempo vazio ou inválido não vira 'sem limite'", async () => {
    await open("ajustes");
    await waitFor("!!document.getElementById('fullMin')", "campo do limite");
    for (const v of ["", "abc", "-5", "999"]) {
      await ev(`(()=>{const f=document.getElementById('fullMin');f.value=${JSON.stringify(v)};f.dispatchEvent(new Event('change',{bubbles:true}));return 1})()`);
      assert.strictEqual(await ev("document.getElementById('fullMin').value"), "90", `valor ${JSON.stringify(v)} deve voltar a 90 no campo`);
      assert.notStrictEqual(await ev("localStorage.getItem('full-min')"), "0", `valor ${JSON.stringify(v)} não pode gravar 0`);
    }
    await ev("(()=>{const f=document.getElementById('fullMin');f.value='0';f.dispatchEvent(new Event('change',{bubbles:true}));return 1})()");
    assert.strictEqual(await ev("localStorage.getItem('full-min')"), "0", "0 explícito continua sendo 'sem limite'");
  });

  await t.test("QA: recarregar no meio de um simulado pede confirmação", async () => {
    await open("simulado");
    await click("[data-act=start][data-mode=topics]");
    await answer(0, 0);
    await click("[data-act=next]");
    await waitFor("!!document.querySelector('[data-act=quit]')", "no meio do simulado");
    assert.strictEqual(await ev("(()=>{const e=new Event('beforeunload',{cancelable:true});window.dispatchEvent(e);return e.defaultPrevented})()"), true, "deve avisar ao sair no meio");
    await ev("window.confirm=()=>true;1");
    await click("[data-act=quit]");
    await waitFor("!document.querySelector('[data-act=quit]')", "sair");
    assert.strictEqual(await ev("(()=>{const e=new Event('beforeunload',{cancelable:true});window.dispatchEvent(e);return e.defaultPrevented})()"), false, "fora de um simulado não avisa");
  });

  await t.test("QA: campos de texto têm fonte de 16 px e altura de toque (evita zoom no iPhone)", async () => {
    await open("ajustes");
    await waitFor("!!document.getElementById('syncCode')", "campo do código");
    const r = await ev("[...document.querySelectorAll('input[type=text],input[type=password]')].map(e=>({id:e.id,fs:parseFloat(getComputedStyle(e).fontSize),h:e.getBoundingClientRect().height}))");
    assert.ok(r.length >= 2);
    for (const x of r) { assert.ok(x.fs >= 16, `${x.id}: fonte ${x.fs}px`); assert.ok(x.h >= 44, `${x.id}: altura ${x.h}px`); }
  });

  await t.test("simulado completo: 20 objetivas + 2 discursivas, com referência e pontos no final", async () => {
    await open("simulado");
    await ev("window.confirm=()=>true;1");
    await click("[data-act=start][data-mode=full]");
    for (let i = 0; i < 20; i++) await answer(0, 0);
    await waitFor("!!document.getElementById('discTxt')", "primeira discursiva");
    assert.match(await text(), /21 de 22 · discursiva/);
    assert.strictEqual(await ev("document.querySelectorAll('[data-act=sel]').length"), 0, "sem alternativas na discursiva");
    await ev("(()=>{const t=document.getElementById('discTxt');t.value='minha resposta um';t.dispatchEvent(new Event('input',{bubbles:true}));return 1})()");
    await click("[data-act=discnext]");
    await waitFor("/22 de 22 · discursiva/.test(document.querySelector('main').innerText)", "segunda discursiva");
    assert.strictEqual(await ev("document.getElementById('discTxt').value"), "", "campo novo em branco");
    await ev("(()=>{const t=document.getElementById('discTxt');t.value='minha resposta dois';t.dispatchEvent(new Event('input',{bubbles:true}));return 1})()");
    await click("[data-act=discnext]");
    await waitFor("/Discursivas: compare/.test(document.querySelector('main').innerText)", "resultado com discursivas");
    const r = await text();
    assert.match(r, /de 20 objetivas/);
    assert.match(r, /minha resposta um/); assert.match(r, /minha resposta dois/);
    assert.strictEqual(await ev("document.querySelectorAll('details .crit input[type=checkbox]').length >= 6"), true);
    await ev("document.querySelector('input[data-dc]').click();1");
    await waitFor("/1 de \\d+ pontos cobertos/.test(document.querySelector('main').innerText)", "pontuação marcada");
    const log = await ev("JSON.parse(localStorage.getItem('m8-disc'))");
    assert.strictEqual(Object.keys(log).length, 2, "as duas respostas ficam guardadas");
    assert.ok(Object.values(log).some((x) => Array.isArray(x.got) && x.got.length === 1));
  });

  await t.test("sair no meio das discursivas pede confirmação", async () => {
    await open("simulado");
    await ev("window.confirm=()=>true;1");
    await click("[data-act=start][data-mode=full]");
    for (let i = 0; i < 20; i++) await answer(0, 0);
    await waitFor("!!document.getElementById('discTxt')", "discursiva");
    assert.strictEqual(await ev("(()=>{const e=new Event('beforeunload',{cancelable:true});window.dispatchEvent(e);return e.defaultPrevented})()"), true, "recarregar avisa");
  });

  await t.test("o botão de tema recebe o clique de verdade (nada cobre) e troca as cores, em tela larga e no celular", async () => {
    for (const [w, h] of [[1440, 900], [1920, 1000], [390, 844]]) {
      await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
      await open("hoje");
      const hit = await ev(`(()=>{const b=document.getElementById('themeBtn');const r=b.getBoundingClientRect();const e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return b.contains(e)})()`);
      assert.strictEqual(hit, true, `${w}px: algo cobre o botão de tema`);
      const before = await ev("getComputedStyle(document.body).backgroundColor");
      await click("#themeBtn");
      const after = await ev("getComputedStyle(document.body).backgroundColor");
      assert.notStrictEqual(after, before, `${w}px: o clique não trocou o tema`);
    }
    await send("Emulation.clearDeviceMetricsOverride");
    const css = fs.readFileSync(path.join(ROOT, "css/styles.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    assert.ok(!/light-dark\(/.test(css), "light-dark() não funciona em celulares mais antigos");
  });

  await t.test("pomodoro rodando trava as trocas (fase e animação), e liberam ao pausar", async () => {
    await open("hoje");
    await click("#pomoBtn");
    await waitFor("!!document.getElementById('pomoGo')", "painel");
    assert.strictEqual(await ev("[...document.querySelectorAll('[data-pph]')].every(b=>!b.disabled)"), true);
    await click("#pomoGo");
    await waitFor("document.getElementById('pomo').classList.contains('run')", "rodando");
    assert.strictEqual(await ev("[...document.querySelectorAll('[data-pph]')].every(b=>b.disabled)"), true, "fases travadas");
    await ev("document.querySelector('[data-pph=pausa]').click();1");
    assert.strictEqual(await ev("document.getElementById('pomo').dataset.ph"), "foco", "clique forçado não troca a fase");
    await open("ajustes", { clear: false });
    await waitFor("!!document.querySelector('[data-act=pomoanim]')", "ajustes");
    assert.strictEqual(await ev("[...document.querySelectorAll('[data-act=pomoanim],[data-pc],#pomoSom')].every(e=>e.disabled)"), true, "opções travadas");
    assert.match(await text(), /Pause-o para mudar/);
    await ev("document.querySelector('[data-act=pomoanim][data-v=vela]').click();1");
    assert.notStrictEqual(await ev("(JSON.parse(localStorage.getItem('pomo-cfg')||'{}')).anim"), "vela", "não troca a animação rodando");
    await ev("localStorage.setItem('pomo',JSON.stringify({ph:'foco',run:false,end:0,left:1500000,done:0}));1");
    await open("ajustes", { clear: false });
    assert.strictEqual(await ev("[...document.querySelectorAll('[data-act=pomoanim],[data-pc],#pomoSom')].every(e=>!e.disabled)"), true, "pausado: libera");
  });

  await t.test("cronograma por pessoa: a dona vê o do arquivo; as demais recebem um plano de hoje até a prova", async () => {
    await open("cronograma");
    await waitFor("!!document.querySelector('[data-act=day]')", "dias");
    const conv = await ev("[...document.querySelectorAll('[data-act=day]')].length");
    assert.ok(conv >= 1, "plano gerado tem dias");
    assert.match(await text(), /seu plano pessoal/i);
    assert.doesNotMatch(await text(), /Mackenzie|dentista|Bloco 1 Matem.*09h/i);
    const primeiro = await ev("document.querySelector('[data-act=day]').dataset.d");
    assert.strictEqual(primeiro, await ev("(()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')})()"), "começa hoje");
    await click("[data-act=planh][data-h='1']");
    await waitFor("document.querySelector('[data-act=planh][data-h=\\'1\\']')===null||document.querySelector('[data-act=planh][data-h=\\'1\\']').disabled", "recarrega com 1 bloco");
    assert.strictEqual(await ev("localStorage.getItem('m8-plano-h')"), "1");
    await ev("localStorage.setItem('perfil',JSON.stringify({nome:'Ana',owner:true}));1");
    await open("cronograma", { clear: false });
    await waitFor("!!document.querySelector('[data-act=day]')", "dias da dona");
    assert.doesNotMatch(await text(), /seu plano pessoal/i, "a dona não vê o aviso do plano gerado");
  });

  await t.test("Hoje acolhe e mostra o progresso; é diferente do Cronograma", async () => {
    await open("hoje");
    assert.match(await text(), /(Bom dia|Boa tarde|Boa noite|Boa madrugada)!/);
    assert.match(await text(), /Vamos começar devagar/);
    assert.match(await text(), /Seu próximo passo/);
    assert.match(await text(), /Como você está indo, por eixo/);
    assert.match(await text(), /Guarde o seu progresso/, "visitante sem cadastro vê o convite");
    assert.strictEqual(await ev("document.querySelectorAll('[data-act=day]').length"), 0, "Hoje não tem a grade de dias do Cronograma");
    await ev("localStorage.setItem('perfil',JSON.stringify({nome:'Bia',owner:false}));localStorage.setItem('sync-code',JSON.stringify('AAAA-AAAA-AAAA-AAAA'));localStorage.setItem('codigo-aviso','true');1");
    await ev("window.fetch=async()=>new Response(JSON.stringify({ok:true,configured:true,owner:false,nome:'Bia'}),{status:200});1");
    await open("hoje", { clear: false });
    const t1 = await text();
    assert.match(t1, /, Bia!/);
    assert.match(t1, /Seu código pessoal/);
    await click("[data-act=fechaaviso]");
    assert.doesNotMatch(await text(), /Seu código pessoal/);
  });

  await t.test("cadastro: cria o código, guarda neste aparelho e mostra uma vez; sair pede confirmação", async () => {
    const mock = `(()=>{const of=window.fetch.bind(window);window.__reg=[];window.fetch=async(u,o)=>{u=String(u);
      if(u.includes('/api/progress?register=1')){sessionStorage.setItem('__reg',o.body);return new Response(JSON.stringify({ok:true,code:'ABCD-EFGH-JKLM-NPQR',nome:'Carla'}),{status:200})}
      if(u.includes('/api/progress')){return new Response(JSON.stringify({ok:true,configured:true,owner:false,nome:'Carla',docs:[]}),{status:200})}
      return of(u,o)};})()`;
    const { identifier } = await send("Page.addScriptToEvaluateOnNewDocument", { source: mock });
    try {
      await open("ajustes");
      await waitFor("!!document.getElementById('regNome')", "campo do nome");
      await ev("document.getElementById('regNome').value='Carla';1");
      await click("[data-act=registrar]");
      await waitFor("JSON.parse(localStorage.getItem('sync-code')||'null')==='ABCD-EFGH-JKLM-NPQR'", "código guardado");
      await waitFor("document.readyState==='complete'&&!!document.querySelector('main .ph')", "recarregar");
      assert.deepStrictEqual(JSON.parse(await ev("sessionStorage.getItem('__reg')")), { nome: "Carla" }, "só o nome vai no cadastro");
      assert.strictEqual(await ev("JSON.parse(localStorage.getItem('perfil')).nome"), "Carla");
      assert.strictEqual(await ev("JSON.parse(localStorage.getItem('perfil')).owner"), false);
      await ev("location.hash='hoje';1");
      await waitFor("/Seu código pessoal/.test(document.querySelector('main').innerText)", "aviso do código");
      assert.match(await text(), /ABCD-EFGH-JKLM-NPQR/);
      await click("[data-act=fechaaviso]");
      await ev("location.hash='ajustes';1");
      await waitFor("!!document.querySelector('[data-act=vercodigo]')", "tela de ajustes conectada");
      assert.doesNotMatch(await text(), /ABCD-EFGH-JKLM-NPQR/, "o código fica escondido por padrão");
      await click("[data-act=vercodigo]");
      assert.match(await text(), /ABCD-EFGH-JKLM-NPQR/);
      await ev("window.__asked=[];window.confirm=(m)=>{window.__asked.push(m);return false};1");
      await click("[data-act=syncoff]");
      assert.strictEqual(await ev("JSON.parse(localStorage.getItem('sync-code'))"), "ABCD-EFGH-JKLM-NPQR", "recusar mantém o cadastro");
      assert.match(await ev("window.__asked[0]"), /Anote o código/);
    } finally {
      await send("Page.removeScriptToEvaluateOnNewDocument", { identifier });
    }
  });

  await t.test("pomodoro: ursinho por padrão; vela e gelo derretem com o tempo; 'nada' tira o desenho", async () => {
    await open("ajustes");
    await waitFor("!!document.querySelector('[data-act=pomoanim]')", "opções de animação");
    assert.strictEqual(await ev("document.querySelectorAll('[data-act=pomoanim]').length"), 4);
    assert.strictEqual(await ev("document.querySelector('[data-act=pomoanim][aria-pressed=true]').dataset.v"), "ursinho");
    await click("#pomoBtn");
    await waitFor("!!document.getElementById('pomoStage')", "cena do pomodoro");
    assert.strictEqual(await ev("document.getElementById('pomoStage').dataset.cena"), "ursinho");
    await click("[data-pact=close]");
    for (const k of ["vela", "gelo"]) {
      await open("ajustes", { clear: false });
      await waitFor("!!document.querySelector('[data-act=pomoanim]')", "opções de animação");
      await click(`[data-act=pomoanim][data-v=${k}]`);
      assert.strictEqual(await ev("JSON.parse(localStorage.getItem('pomo-cfg')).anim"), k);
      await click("#pomoBtn");
      await waitFor(`document.getElementById('pomoStage')?.dataset.cena==='${k}'`, `cena ${k}`);
      for (const [left, want] of [[1, 0], [0.5, 0.5], [0, 1]]) {
        // estado do relógio parado com `left` do tempo restante (25 min de foco), carregado pela página
        await ev(`localStorage.setItem('pomo',JSON.stringify({ph:'foco',run:false,end:0,left:${Math.round(25 * 6e4 * left)},done:0}));1`);
        await open("hoje", { clear: false });
        await click("#pomoBtn");
        await waitFor(`document.getElementById('pomoStage')?.dataset.cena==='${k}'`, `cena ${k}`);
        const p = await ev("+document.getElementById('pomoStage').style.getPropertyValue('--p')");
        assert.ok(Math.abs(p - want) < 0.01, `${k}: --p ${p}, esperado ${want}`);
      }
      assert.strictEqual(await ev("document.getElementById('pomoStage').classList.contains('fim')"), true, "no fim, derreteu por completo");
      await click("[data-pact=close]");
    }
    await open("ajustes", { clear: false });
    await waitFor("!!document.querySelector('[data-act=pomoanim]')", "opções de animação");
    await click("[data-act=pomoanim][data-v=nada]");
    await click("#pomoBtn");
    await waitFor("!document.getElementById('pomoPanel').hidden", "painel");
    assert.strictEqual(await ev("!!document.getElementById('pomoStage')"), false);
    await click("[data-pact=close]");
    await ev("localStorage.removeItem('pomo');localStorage.removeItem('pomo-cfg');1");
  });

  await t.test("Estudinho oficial: pose certa em cada estado do pomodoro e imagens carregam (cabeçalho, Hoje, pomodoro)", async () => {
    await ev("localStorage.setItem('pomo',JSON.stringify({ph:'foco',run:false,end:0,left:1500000,done:0}));localStorage.removeItem('pomo-cfg');1");
    await open("hoje", { clear: false });
    await click("#pomoBtn");
    await waitFor("!!document.getElementById('pomoStage')", "cena");
    const vis = sel => ev(`(()=>{const e=document.querySelector('#pomoStage ${sel}');return !!e&&getComputedStyle(e).display!=='none'})()`);
    assert.strictEqual(await vis(".cb-study"), true, "foco: escrevendo");
    assert.strictEqual(await vis(".cb-rest"), false);
    assert.strictEqual(await vis(".cb-win"), false);
    await ev("localStorage.setItem('pomo',JSON.stringify({ph:'pausa',run:false,end:0,left:300000,done:1}));1");
    await open("hoje", { clear: false }); await click("#pomoBtn");
    await waitFor("!!document.getElementById('pomoStage')", "cena");
    assert.strictEqual(await vis(".cb-rest"), true, "pausa: relaxado na nuvem");
    assert.strictEqual(await vis(".cb-study"), false);
    await ev("localStorage.setItem('pomo',JSON.stringify({ph:'pausa',run:false,end:0,left:0,done:1}));1");
    await open("hoje", { clear: false }); await click("#pomoBtn");
    await waitFor("!!document.getElementById('pomoStage')", "cena");
    assert.strictEqual(await vis(".cb-win"), true, "concluído: comemorando");
    await click("[data-pact=close]");
    await ev("localStorage.removeItem('pomo');1");
    await open("hoje", { clear: false });
    await waitFor("document.querySelectorAll('img.estudinho-img').length>=2", "imagens do Estudinho");
    await waitFor("[...document.querySelectorAll('img.estudinho-img')].every(i=>i.complete)", "imagens carregadas");
    assert.deepStrictEqual(await ev("[...document.images].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.src)"), [], "imagem quebrada");
    assert.strictEqual(await ev("document.querySelectorAll('svg.estudinho,svg.mascote.estudinho').length"), 0, "o Estudinho não pode ser SVG desenhado");
  });

  await t.test("página de identidade visual abre, sem erro e sem imagem quebrada", async () => {
    await send("Page.navigate", { url: base.replace(/index\.html.*$/, "") + "identidade.html?t=" + Date.now() });
    await waitFor("document.readyState==='complete'&&getComputedStyle(document.documentElement).getPropertyValue('--tw-ready').trim()==='1'&&document.querySelectorAll('.sec').length>=6", "identidade");
    await waitFor("[...document.images].every(i=>i.complete)", "imagens");
    assert.deepStrictEqual(await ev("[...document.images].filter(i=>!i.naturalWidth).map(i=>i.src)"), [], "imagem quebrada");
    assert.ok(await ev("document.querySelectorAll('img.estudinho-img').length")>=16);
  });

  await t.test("o CSP do vercel.json não bloqueia nada na página", async () => {
    assert.ok(JSON.parse(fs.readFileSync(path.join(ROOT, "..", "vercel.json"), "utf8")).headers[0].headers.some((h) => h.key === "Content-Security-Policy"));
    for (const h of ["hoje", "cronograma", "simulado", "erros", "resumos", "tecnica", "ajustes"]) { await ev(`location.hash="${h}"`); await sleep(150); }
    assert.deepStrictEqual(await ev("window.__csp"), []);
  });

  await t.test("sem erros de JavaScript em todo o percurso", async () => {
    assert.deepStrictEqual(pageErrors, []);
  });
});
