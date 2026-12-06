/* Cenas do pomodoro: ursinho estudando, vela derretendo, cubo de gelo derretendo.
   O desenho é só decoração (aria-hidden); o tempo continua no relógio. */
(function(){
const O='stroke="var(--outline)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
const FACE=(x,y,k)=>`<g class="face" transform="translate(${x} ${y}) scale(${k})"><circle cx="-6" cy="0" r="2.1" fill="#203F9A"/><circle cx="6" cy="0" r="2.1" fill="#203F9A"/><path d="M-3 4 Q0 7.5 3 4" fill="none" stroke="#203F9A" stroke-width="1.8" stroke-linecap="round"/><ellipse cx="-10" cy="5" rx="2.6" ry="1.7" fill="#EB4797" opacity=".45"/><ellipse cx="10" cy="5" rx="2.6" ry="1.7" fill="#EB4797" opacity=".45"/></g>`;

const URSO=`<svg class="cena-svg" viewBox="0 0 160 110" focusable="false">
 <ellipse cx="80" cy="80" rx="27" ry="22" fill="var(--c-bear)" ${O}/>
 <g class="cb-head">
  <circle cx="62" cy="32" r="7.5" fill="var(--c-bear)" ${O}/><circle cx="98" cy="32" r="7.5" fill="var(--c-bear)" ${O}/>
  <circle cx="62" cy="32" r="3.4" fill="#F7ACC6"/><circle cx="98" cy="32" r="3.4" fill="#F7ACC6"/>
  <circle cx="80" cy="50" r="21" fill="var(--c-bear)" ${O}/>
  <ellipse cx="80" cy="57" rx="9.5" ry="7" fill="#EFE8E0" stroke="var(--outline)" stroke-width="1.6"/>
  <ellipse cx="80" cy="53.5" rx="3.6" ry="2.5" fill="#203F9A"/>
  <path d="M80 56 L80 59 M76 60 Q80 63 84 60" fill="none" stroke="#203F9A" stroke-width="1.6" stroke-linecap="round"/>
  <g class="cb-eyes"><circle cx="70" cy="47" r="2.4" fill="#203F9A"/><circle cx="90" cy="47" r="2.4" fill="#203F9A"/></g>
  <ellipse cx="64" cy="55" rx="4" ry="2.6" fill="#EB4797" opacity=".4"/><ellipse cx="96" cy="55" rx="4" ry="2.6" fill="#EB4797" opacity=".4"/>
 </g>
 <rect x="10" y="80" width="140" height="9" rx="4.5" fill="#F7ACC6" ${O}/>
 <rect x="16" y="89" width="128" height="16" rx="4" fill="var(--sand)" stroke="var(--outline)" stroke-width="2"/>
 <g class="cb-study">
  <path d="M80 80 L44 80 L48 66 Q64 62 80 68Z" fill="#fff" ${O}/><path d="M80 80 L116 80 L112 66 Q96 62 80 68Z" fill="#fff" ${O}/>
  <path d="M52 71 Q64 68 76 72 M52 75 Q64 72 76 76 M84 72 Q96 68 108 71 M84 76 Q96 72 108 75" fill="none" stroke="#94C2DA" stroke-width="1.6" stroke-linecap="round"/>
  <circle cx="60" cy="79" r="6.5" fill="var(--c-bear)" ${O}/>
  <g class="cb-pen"><path d="M103 80 L120 62" stroke="#EB4797" stroke-width="5" stroke-linecap="round"/><path d="M103 80 L100 84" stroke="#203F9A" stroke-width="2.4" stroke-linecap="round"/></g>
  <circle cx="102" cy="79" r="6.5" fill="var(--c-bear)" ${O}/>
 </g>
 <g class="cb-rest">
  <circle cx="62" cy="79" r="6.5" fill="var(--c-bear)" ${O}/>
  <path d="M96 66 H118 V78 Q118 82 114 82 H100 Q96 82 96 78Z" fill="#C4E87D" ${O}/><path d="M118 69 Q126 69 126 74 Q126 79 118 78" fill="none" stroke="var(--outline)" stroke-width="2" stroke-linecap="round"/>
  <path class="cb-steam" d="M103 62 Q100 58 103 54 M111 62 Q108 58 111 54" fill="none" stroke="#94C2DA" stroke-width="2" stroke-linecap="round"/>
  <circle cx="102" cy="79" r="6.5" fill="var(--c-bear)" ${O}/>
 </g>
</svg>`;

const VELA=`<svg class="cena-svg" viewBox="0 0 160 110" focusable="false">
 <ellipse cx="80" cy="99" rx="40" ry="7" fill="var(--sand)" ${O}/>
 <ellipse class="cd-poca" cx="80" cy="96" rx="34" ry="6" fill="#F7ACC6" ${O}/>
 <g class="cd-cera"><rect x="62" y="40" width="36" height="56" rx="5" fill="#F7ACC6" ${O}/>
  <path d="M62 52 Q62 60 67 60 Q71 60 71 53 M89 40 V68 Q89 74 94 74 Q98 74 98 68" fill="none" stroke="#fff" stroke-width="2.4" opacity=".7" stroke-linecap="round"/>
  ${FACE(80,72,1.05)}</g>
 <g class="cd-fogo"><rect x="79" y="32" width="2.4" height="9" rx="1.2" fill="#203F9A"/>
  <g class="cd-chama"><path d="M80 12 Q92 24 88 33 Q85 38 80 38 Q75 38 72 33 Q68 24 80 12Z" fill="#EB4797" ${O}/><path d="M80 22 Q86 29 84 33 Q82 36 80 36 Q78 36 76 33 Q74 29 80 22Z" fill="#F7ACC6"/></g></g>
</svg>`;

const GELO=`<svg class="cena-svg" viewBox="0 0 160 110" focusable="false">
 <ellipse class="ic-poca" cx="80" cy="97" rx="36" ry="8" fill="#94C2DA" ${O}/>
 <g class="ic-cubo">
  <path d="M104 50 L116 38 V84 L104 96Z" fill="#7FB0CC" ${O}/><path d="M54 50 L66 38 H116 L104 50Z" fill="#DCEEF8" ${O}/>
  <rect x="54" y="50" width="50" height="46" rx="6" fill="#94C2DA" ${O}/>
  <path d="M60 58 V70 M60 76 V78" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>
  ${FACE(79,74,1.05)}</g>
 <path class="ic-gota g1" d="M64 92 Q61 97 64 99 Q67 97 64 92Z" fill="#94C2DA" ${O}/>
 <path class="ic-gota g2" d="M96 92 Q93 97 96 99 Q99 97 96 92Z" fill="#94C2DA" ${O}/>
</svg>`;

const KINDS={nada:"Nada",ursinho:"Ursinho estudando",vela:"Vela derretendo",gelo:"Cubo de gelo derretendo"};
const DESC={nada:"sem desenho",ursinho:"estuda junto com você",vela:"derrete até o fim do tempo",gelo:"derrete até o fim do tempo"};
const SVG={ursinho:URSO,vela:VELA,gelo:GELO};
window.PomoCena={
 KINDS,DESC,
 kind:k=>KINDS[k]?k:"ursinho",
 html(k){k=this.kind(k);return SVG[k]?`<div class="pp-stage" id="pomoStage" data-cena="${k}" aria-hidden="true">${SVG[k]}</div>`:""},
 /* frac: 0 (começo) a 1 (fim); a vela e o gelo derretem na mesma proporção */
 paint(el,frac){const f=Math.min(1,Math.max(0,frac||0));el.style.setProperty("--p",f.toFixed(4));el.classList.toggle("fim",f>=.995)}
};
})();
