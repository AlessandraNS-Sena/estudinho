/* Cenas do pomodoro. Cada cena tem três estados ligados ao relógio: foco, pausa e concluído. O movimento (flutuar, respirar, derreter)
   vem do styles.css (variável --p); o Estudinho é a ilustração oficial (estudinho.js), nunca redesenhada.
   Estudinho:  foco = escrevendo na mesa · pausa = relaxado na nuvem · concluído = comemorando com estrelinhas
   Cubinho e Lumi: desenhos PROVISÓRIOS (mascotes.js) até chegarem as artes oficiais.
   Cubinho:    foco = derretendo devagar  · pausa = descansando na poça · concluído = poça sorridente
   Lumi:       foco = chama estável       · pausa = chama pequena e calma · concluído = brilho suave
   O derretimento é sempre leve e positivo (nada de sofrimento ou punição). O desenho é só decoração (aria-hidden); o tempo continua no relógio. */
(function(){
const M=window.Mascotes;
const svg=(cls,inner)=>`<svg class="mascote cena-svg ${cls}" viewBox="0 0 120 130" focusable="false" aria-hidden="true">${inner}</svg>`;
const E=window.Estudinho;
/* Estudinho oficial (ilustração aprovada), uma pose por estado: foco = escrevendo na mesa · pausa = descansando na nuvem · concluído = comemorando */
const URSO=()=>`<div class="cena-img"><span class="cb-study">${E.img("estudando-mesa",{eager:true})}</span><span class="cb-rest">${E.img("dormindo-nuvem",{eager:true})}</span><span class="cb-win">${E.img("comemorando",{eager:true})}</span></div>`;
const GELO=()=>svg("cubinho",M.cubinhoInner("auto"));
const VELA=()=>svg("lumi",M.lumiInner("auto"));
const KINDS={nada:"Nada",ursinho:"Estudinho estudando",vela:"Lumi, a velinha",gelo:"Cubinho, o gelinho"};
const DESC={nada:"sem desenho",ursinho:"estuda junto com você",vela:"fica baixinha até o fim do tempo",gelo:"derrete devagar até o fim do tempo"};
const SVG={ursinho:URSO,vela:VELA,gelo:GELO};
window.PomoCena={
 KINDS,DESC,
 kind:k=>KINDS[k]?k:"ursinho",
 html(k){k=this.kind(k);return SVG[k]?`<div class="pp-stage" id="pomoStage" data-cena="${k}" aria-hidden="true">${SVG[k]()}</div>`:""},
 /* frac: 0 (começo) a 1 (fim); a vela e o gelo mudam na mesma proporção */
 paint(el,frac){const f=Math.min(1,Math.max(0,frac||0));el.style.setProperty("--p",f.toFixed(4));el.classList.toggle("fim",f>=.995)}
};
})();
