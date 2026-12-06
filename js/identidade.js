/* Página de identidade visual (identidade.html): monta a vitrine a partir dos próprios arquivos do site. */
(function () {
"use strict";
const E = window.Estudinho, M = window.Mascotes, I = window.Icones;
const $ = s => document.querySelector(s);
const tile = (inner, nome, nota) => `<div class="tile">${inner}<p>${nome}${nota ? `<small>${nota}</small>` : ""}</p></div>`;
const cores = [
  ["Azul profundo", "#203F9A", "bg-estudinho-blue text-white", "Estrutura, títulos, ação primária"],
  ["Rosa", "#EB4797", "bg-estudinho-pink text-estudinho-ink", "CTA secundário, destaques"],
  ["Rosa claro", "#F7ACC6", "bg-estudinho-pink-light text-estudinho-blue", "Fundos suaves"],
  ["Azul céu", "#94C2DA", "bg-estudinho-sky text-estudinho-blue", "Ilustrações, estado de foco"],
  ["Verde-limão", "#C4E87D", "bg-estudinho-lime text-estudinho-blue", "Só acertos e conquistas"],
  ["Areia", "#EFE8E0", "bg-estudinho-sand text-estudinho-blue", "Fundo principal"]
];
const derivadas = [
  ["Azul-noite", "#0F1B45", "bg-estudinho-ink text-estudinho-sand", "Texto sobre rosa; fundo escuro"],
  ["Rosa escuro", "#AD1259", "bg-estudinho-pink-deep text-white", "Texto/foco em rosa sobre areia"],
  ["Branco quente", "#FAF7F2", "bg-estudinho-sand-light text-estudinho-blue", "Cartões"],
  ["Verde escuro", "#2F5D12", "bg-estudinho-lime-deep text-white", "Texto de acerto"]
];
const sw = l => l.map(([n, h, c, u]) => `<div class="sw ${c}"><span>${n}</span><span class="font-normal">${h}</span><span class="font-normal">${u}</span></div>`).join("");
const cena = (k, estado) => `<div class="pomo" data-ph="${estado === "pausa" ? "pausa" : "foco"}" data-p="${estado === "meio" || estado === "pausa" ? .5 : estado === "fim" ? 1 : .15}" style="position:static;display:block">${PomoCena.html(k)}</div>`;
let h = "";
h += `<section class="sec" aria-labelledby="t-cores"><h2 id="t-cores">Cores oficiais</h2><p>As seis cores-base nunca são trocadas. Os derivados existem só para contraste e estão documentados em js/tailwind.config.js.</p><div class="grade">${sw(cores)}</div><h3 class="mt-6 mb-2">Derivados documentados</h3><div class="grade">${sw(derivadas)}</div></section>`;
h += `<section class="sec" aria-labelledby="t-tipo"><h2 id="t-tipo">Tipografia</h2><div class="demo"><p class="font-heading text-[40px] leading-none m-0">Fredoka: títulos e chamadas</p><p class="font-body m-0 mt-3">Nunito Sans: corpo, menus, formulários, botões e números. O temporizador usa números tabulares em peso 700.</p><p class="font-heading text-[56px] font-bold tabular-nums m-0 mt-2">25:00</p></div></section>`;
h += `<section class="sec" aria-labelledby="t-est"><h2 id="t-est">Estudinho, o mascote oficial</h2><p>Estas são as ilustrações aprovadas, usadas exatamente como foram entregues (só recortadas e reduzidas). Nenhuma foi redesenhada. Pose nova só com arte nova.</p>
<div class="grade" style="grid-template-columns:repeat(auto-fill,minmax(190px,1fr))">${E.POSES.filter(p => p !== "rosto").map(p => tile(E.img(p, { label: E.ROTULOS[p] }), p, "")).join("")}</div></section>`;
h += `<section class="sec" aria-labelledby="t-pomo"><h2 id="t-pomo">A turma do Pomodoro</h2><p>Foco, pausa e concluído. Os três são as artes oficiais, usadas como imagens. O movimento é só uma troca suave entre poses, mais um leve flutuar.</p><div class="grade">
${tile(cena("ursinho", "foco"), "Estudinho", "foco: escrevendo")}
${tile(cena("ursinho", "pausa").replace('data-ph="foco"', 'data-ph="pausa"'), "Estudinho", "pausa: relaxado na nuvem")}
${tile(cena("ursinho", "fim"), "Estudinho", "concluído: comemorando")}
${tile(cena("gelo", "meio"), "Cubinho", "foco: derretendo devagar")}
${tile(cena("gelo", "pausa").replace('data-ph="foco"', 'data-ph="pausa"'), "Cubinho", "pausa: sonequinha")}
${tile(cena("gelo", "fim"), "Cubinho", "concluído: poça sorridente")}
${tile(cena("vela", "meio"), "Lumi", "foco: vela acesa")}
${tile(cena("vela", "pausa").replace('data-ph="foco"', 'data-ph="pausa"'), "Lumi", "pausa: calma")}
${tile(cena("vela", "fim"), "Lumi", "concluído: brilho suave")}
</div></section>`;
h += `<section class="sec" aria-labelledby="t-logo"><h2 id="t-logo">Logotipo</h2><p>Principal, compacto e símbolo, para fundo claro e escuro. O favicon usa o rosto oficial (16, 32, 48, 180 e 512 px).</p>
<div class="painel">${["assets/logo/estudinho-logo.svg", "assets/logo/estudinho-compacto.svg", "assets/logo/estudinho-simbolo.svg"].map(f => `<img src="${f}" alt="Estudinho" height="110" style="height:110px">`).join("")}</div>
<div class="painel escuro mt-3">${["assets/logo/estudinho-logo-escuro.svg", "assets/logo/estudinho-compacto-escuro.svg", "assets/logo/estudinho-simbolo-escuro.svg"].map(f => `<img src="${f}" alt="Estudinho (versão para fundo escuro)" style="height:110px">`).join("")}</div>
<div class="painel mt-3">${[16, 32, 48, 180, 512].map(n => { const f = n === 180 ? "assets/icones/apple-touch-icon.png" : n === 512 ? "assets/icones/icon-512.png" : `assets/icones/favicon-${n}.png`; return `<figure class="m-0 text-center"><img src="${f}" alt="Favicon ${n} px" style="width:${Math.min(n, 96)}px;height:${Math.min(n, 96)}px"><figcaption class="text-[12px]">${n} px</figcaption></figure>`; }).join("")}</div></section>`;
if (I) {
  h += `<section class="sec" aria-labelledby="t-ic"><h2 id="t-ic">Ícones</h2><p>Grade 24×24, traço de 2 px, pontas arredondadas, uma cor de acento por ícone.</p><div class="grade">${I.NOMES.map(n => tile(I.svg(n, { tam: 40, label: I.ROTULOS[n] }), I.ROTULOS[n], n)).join("")}</div></section>`;
}
h += `<section class="sec" aria-labelledby="t-comp"><h2 id="t-comp">Componentes</h2>
<div class="demo"><p class="row"><button class="btn" type="button">Primário</button><button class="btn pink" type="button">Secundário</button><button class="btn alt" type="button">Neutro</button><button class="btn" type="button" disabled>Desabilitado</button><button class="btn sm" type="button">Pequeno</button></p>
<p class="row"><label>Campo de texto <input type="text" placeholder="Digite aqui"></label></p>
<div class="bar" role="progressbar" aria-label="Progresso de exemplo" aria-valuenow="60" aria-valuemin="0" aria-valuemax="100"><i style="width:60%"></i></div>
<div class="card mt-4"><h3>Cartão</h3><p class="note m-0">Fundo branco quente, borda suave e sombra discreta.</p></div>
<div class="vazio">${E.img("pensativo")}<h3>Estado vazio</h3><p>Nada por aqui ainda. Que tal começar com um passinho?</p></div>
<p class="carrega" role="status"><i></i><i></i><i></i><span>Carregando</span></p>
<div class="toast ok mt-3"><span class="ti">${E.img("trofeu", { cls: "ti-img" })}</span><span>Conquista: Primeiro passo!</span></div>
<ul class="conqs" style="list-style:none;padding:0"><li class="conq on"><span class="ti">${I ? I.svg("concluir", { tam: 18 }) : ""}</span><span><b>Primeiro foco</b><small>Conquistada. Completou um pomodoro</small></span></li><li class="conq"><span class="ti">${I ? I.svg("conquistas", { tam: 18 }) : ""}</span><span><b>Ritmo bom</b><small>A caminho: 3 dias seguidos</small></span></li></ul>
<div class="modal" role="dialog" aria-label="Exemplo de janela" style="position:static"><h3>Janela (modal)</h3><p>Texto curto e acolhedor. Nunca cobrança ou culpa.</p><p class="row m-0"><button class="btn" type="button">Continuar</button><button class="btn alt" type="button">Agora não</button></p></div></div></section>`;
$("#conteudo").innerHTML = h;
document.querySelectorAll("#conteudo .pomo[data-p]").forEach(o => { const st = o.querySelector(".pp-stage"); if (st) { PomoCena.paint(st, +o.dataset.p); st.style.cssText += ";margin:0;border:0;background:none"; } });
document.querySelectorAll("#conteudo img").forEach(i => { i.loading = "eager"; }); /* é uma vitrine: carrega tudo de uma vez */
const t = $("#tema");
t.addEventListener("click", () => {
  const r = document.documentElement, escuro = r.dataset.theme === "dark" || (!r.dataset.theme && matchMedia("(prefers-color-scheme:dark)").matches);
  r.dataset.theme = escuro ? "light" : "dark"; t.setAttribute("aria-pressed", String(!escuro));
});
})();
