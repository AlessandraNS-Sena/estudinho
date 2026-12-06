/* Cenas do pomodoro. Cada cena tem três estados ligados ao relógio: foco, pausa e concluído. Todas usam as ILUSTRAÇÕES OFICIAIS
   (assets/mascotes/*.webp), nunca desenhos refeitos. O movimento é só transformação e troca suave entre poses (css/styles.css, variável --p).
   Estudinho:  foco = escrevendo na mesa · pausa = relaxado na nuvem · concluído = comemorando com estrelinhas
   Cubinho:    foco = derrete aos poucos (inteiro → rindo → derretendo → derretido) · pausa = pose de sonequinha · concluído = poça sorridente
   Lumi:       foco = vela acesa que vai ficando baixinha · pausa = chama calma · concluído = brilho suave
   O derretimento é sempre leve e positivo (nada de sofrimento ou punição). O desenho é só decoração (aria-hidden); o tempo continua no relógio.
   Para uma pose nova, peça a arte oficial: não desenhe. */
(function(){
const E=window.Estudinho;
const A=n=>`assets/mascotes/${n}.webp`;
const pilha=(cls,nomes)=>`<div class="cena-sp ${cls}">${nomes.map((n,i)=>`<img class="s${i}" src="${A(n)}" alt="" width="340" height="267" decoding="async">`).join("")}</div>`;
const URSO=()=>`<div class="cena-img"><span class="cb-study">${E.img("estudando-mesa",{eager:true})}</span><span class="cb-rest">${E.img("dormindo-nuvem",{eager:true})}</span><span class="cb-win">${E.img("comemorando",{eager:true})}</span></div>`;
/* Cubinho: s0..s3 = etapas do foco, s4 = concluído (poça sorridente) */
const GELO=()=>pilha("cubinho",["cubinho-inteiro","cubinho-rindo","cubinho-derretendo","cubinho-derretido","cubinho-poca"]);
/* Lumi: s0..s2 = etapas do foco (concluído mantém a última, com brilho) */
const VELA=()=>pilha("lumi",["lumi-acesa","lumi-piscando","lumi-derretida"]);
const KINDS={nada:"Nada",ursinho:"Estudinho estudando",vela:"Lumi, a velinha",gelo:"Cubinho, o gelinho"};
const DESC={nada:"sem desenho",ursinho:"estuda junto com você",vela:"fica baixinha até o fim do tempo",gelo:"derrete devagar até o fim do tempo"};
const CENAS={ursinho:URSO,vela:VELA,gelo:GELO};
/* etapa (data-est) a partir do progresso: Cubinho 0..3 e 4 ao concluir; Lumi 0..2 */
const etapa={gelo:(f,fim)=>fim?4:f<.25?0:f<.5?1:f<.75?2:3,vela:f=>f<.3?0:f<.6?1:2};
window.PomoCena={
 KINDS,DESC,
 kind:k=>KINDS[k]?k:"ursinho",
 html(k){k=this.kind(k);return CENAS[k]?`<div class="pp-stage" id="pomoStage" data-cena="${k}" data-est="0" aria-hidden="true">${CENAS[k]()}</div>`:""},
 /* frac: 0 (começo) a 1 (fim); a vela e o gelo mudam na mesma proporção */
 paint(el,frac){const f=Math.min(1,Math.max(0,frac||0)),fim=f>=.995;el.style.setProperty("--p",f.toFixed(4));el.classList.toggle("fim",fim);
  const e=etapa[el.dataset.cena];if(e)el.dataset.est=e(f,fim)}
};
})();
