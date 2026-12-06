{
/* ---------- base ---------- */
const $=s=>document.querySelector(s);
const app=$("#app");
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pad=n=>String(n).padStart(2,"0");
const ymd=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const todayStr=()=>ymd(new Date());
const dayOf=ts=>ymd(new Date(ts));
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const pct=(a,b)=>b?Math.round(100*a/b):0;
const lsGet=(k,d)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};

/* ---------- módulo ativo ---------- */
const MODS=window.MODULOS||{};
const CATALOGO=Object.values(MODS);
let modId=lsGet("modulo-ativo",CATALOGO[0]&&CATALOGO[0].id);
const M=MODS[modId]||CATALOGO[0];
if(!M){app.innerHTML='<p class="warn">Não encontrei os dados do módulo (arquivo em modulos/).</p>';throw new Error("sem módulo")}
const AX=M.eixos,TOP=M.topicos,Q=M.questoes,RES=M.resumos||{};
const PERFIL=lsGet("perfil",null);               /* {nome, owner}: quem está conectado neste aparelho */
const OWNER=!!(PERFIL&&PERFIL.owner);
const DISC=Array.isArray(M.discursivas)?M.discursivas:[];
const DEADLINE=new Date(M.prova);
const K=s=>M.id+"-"+s;                         /* chaves locais: m8-resp, m8-cover... */
const COL=n=>M.id==="m8"?n:M.id+"-"+n;         /* coleções na nuvem, separadas por módulo */
const BASE_TITLE="Estudinho · "+M.nome;
document.title=BASE_TITLE;$("#mtitle").textContent=M.titulo;$("#msub").textContent=M.subtitulo;

/* ---------- técnica (vale para qualquer módulo) ---------- */
const TRAP={
viz:{n:"Conceito vizinho",d:"A alternativa traz a definição certa de OUTRO termo parecido.",tip:"Antes de ler as alternativas, defina o termo com suas palavras. Depois pergunte: isso é a definição do termo pedido ou de um 'primo' dele?"},
par:{n:"Meia-verdade",d:"A frase é verdadeira, mas incompleta ou não responde exatamente ao que foi pedido.",tip:"Sublinhe o que o enunciado pede. A alternativa responde isso inteiro? Se falta um pedaço (ex.: 'mantendo as demais constantes'), não é ela."},
inv:{n:"Inversão",d:"Troca a ordem, a direção ou a causa e o efeito.",tip:"Leia a alternativa de trás para frente: quem vem antes? Quem causa quem? Se trocar os termos e a frase continuar plausível, desconfie."},
abs:{n:"Generalização",d:"Exagera uma ideia certa com 'sempre', 'nunca', 'todos', 'qualquer'.",tip:"Palavras absolutas pedem um contraexemplo de 5 segundos. Achou um? Elimine."},
ctx:{n:"Fora de contexto",d:"Seria certa em outra etapa, camada ou situação, não na do enunciado.",tip:"Volte ao cenário: quem, quando, qual camada ou etapa. A alternativa vale ali?"}};
const CONF={certeza:"Tenho certeza",duvida:"Dúvida entre 2",chute:"Chutei"};

/* ---------- estado ---------- */
let EXTRA=[];
const allQ=()=>Q.concat(EXTRA);
const qById=id=>allQ().find(q=>q.id===id);
const axOf=q=>(q.t||"").split("-")[0];
let R=lsGet(K("resp"),[]);
/* ---------- cronograma por pessoa ---------- */
/* O cronograma do arquivo do módulo (M.dias) pode ser de uma pessoa só (cronogramaDe:"dono"). Quem não é a dona recebe um plano feito
   a partir de hoje até a prova, com os assuntos intercalados e mais peso nos eixos maiores. */
const PLAN_H=Math.min(6,Math.max(1,Math.round(+lsGet(M.id+"-plano-h",3))||3));
const DONO_DO_PLANO=Array.isArray(M.dias)&&M.dias.length>0&&(M.cronogramaDe!=="dono"||OWNER);
function buildPlan(h){
 const exam=new Date(M.prova);if(isNaN(exam))return[];
 const end=new Date(exam.getFullYear(),exam.getMonth(),exam.getDate()),start=new Date();start.setHours(0,0,0,0);
 if(end<start)return[];
 const n=Math.round((end-start)/864e5)+1,WD=["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"];
 const ks=Object.keys(AX).sort((a,b)=>AX[b].w-AX[a].w),lists=ks.map(k=>Object.keys(TOP).filter(t=>t.split("-")[0]===k)),ptr=ks.map(()=>0);
 const next=()=>{for(let tries=0;tries<ks.length*8;tries++){const slots=ks.map((k,i)=>Math.max(1,Math.round(AX[k].w*5)));
   if(!next.q||!next.q.length){next.q=[];ks.forEach((k,i)=>{for(let j=0;j<slots[i];j++)next.q.push(i)})}
   const i=next.q.shift();if(lists[i].length){const t=lists[i][ptr[i]++%lists[i].length];return{t,k:ks[i]}}}return null};
 next.q=[];
 const days=[];
 for(let i=0;i<n;i++){const d=new Date(start);d.setDate(start.getDate()+i);const b=[];const last=i===n-1,before=i===n-2&&n>=2,mixDay=i===n-3&&n>=4;
  if(last){b.push(["Manhã","prep","Revisão leve","Leia só os resumos marcados como confuso ou quase lá. Nada de assunto novo hoje.",null]);
   b.push(["Antes de sair","comp","Documento, água e chegar com folga",""]);
   b.push([((String(M.prova).match(/T(\d\d):/)||[])[1]||String(exam.getHours()).padStart(2,"0"))+"h","fixo","Hora da prova",""])}
  else if(before){b.push(["Dia","simulado","Simulado completo (22 questões: 20 objetivas e 2 discursivas, cronometrado)","Correção só no final, como na prova.",["full45"]]);
   b.push(["Fim do dia","revisao","Revisão dos erros","Refaça as que errou no simulado completo.",null]);
   b.push(["Noite","comp","Descanso e sono","Dormir bem rende mais do que mais uma hora de estudo.",null].slice(0,4))}
  else{for(let j=0;j<h;j++){const x=next();if(!x)break;b.push([`Bloco ${j+1}`,"estudo",`${AX[x.k].n}: ${TOP[x.t]}`,RES[x.t]?`Leia o resumo de "${TOP[x.t]}" em Resumos e faça o mini-simulado.`:`Estude o assunto e faça o mini-simulado.`,[x.t]])}
   if(mixDay)b.push(["Depois","simulado","Simulado misto (30 questões)","Todos os eixos, com mais peso onde você mais erra.",["mix30"]]);
   if(i>0||R.length)b.push(["Fim do dia","revisao","Revisão dos erros","As questões que você errou voltam aqui até você acertá-las.",null])}
  days.push({d:ymd(d),l:WD[d.getDay()],dd:pad(d.getDate())+"/"+pad(d.getMonth()+1),b})}
 return days}
const DAYS=DONO_DO_PLANO?M.dias:buildPlan(PLAN_H);
const D0=DAYS[0]||{d:"9999-12-31",l:"Sem cronograma",dd:"",b:[]};
let RS=lsGet(K("resumos"),{});
let db=null,sync="local";
/* banco do site (Vercel + Upstash): mesma interface do db do Claude, via /api/progress */
function remoteDb(code){const call=async(q,opt={})=>{const r=await fetch("/api/progress?"+new URLSearchParams(q),{...opt,headers:{"x-sync-code":code,"content-type":"application/json"}});if(!r.ok)throw new Error("http "+r.status);return r.json()};
 return{collection:c=>({get:async()=>{const j=await call({col:c});return{docs:(j.docs||[]).map(d=>({id:d.id,data:()=>d.data}))}},doc:id=>({set:data=>call({col:c,id},{method:"PUT",body:JSON.stringify(data)})})})}}
async function syncPing(code){try{const r=await fetch("/api/progress?ping=1",{headers:{"x-sync-code":code}});if(r.status===401)return"codigo";if(!r.ok)return"falha";const j=await r.json();return j.configured?{st:"ok",owner:!!j.owner,nome:j.nome||""}:{st:"desligado"}}catch(e){return"falha"}}
const pingSt=r=>typeof r==="string"?r:(r&&r.st)||"falha";
async function registrar(nome){try{const r=await fetch("/api/progress?register=1",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({nome})});if(r.status===429)return{erro:"Muitos cadastros deste lugar por agora. Tente de novo mais tarde."};if(r.status===503)return{erro:"O banco ainda não está ligado ou está cheio."};if(!r.ok)return{erro:"Não consegui cadastrar agora. Tente de novo em instantes."};const j=await r.json();return j.code?{code:j.code,nome:j.nome}:{erro:"Resposta inesperada do servidor."}}catch(e){return{erro:"Sem conexão com o servidor."}}}
let cover=lsGet(K("cover"),true);
let S=null,U=null,selDay=null;
const inProgress=()=>!!S&&!S.finished&&(S.i>0||!!S.inDisc);
addEventListener("beforeunload",e=>{if(inProgress()){e.preventDefault();e.returnValue=""}});
let resOpen=null,resFilt="all",resQ="";const flipped=new Set();

function validQ(q){return q&&typeof q.id==="string"&&typeof q.q==="string"&&TOP[q.t]&&Array.isArray(q.o)&&q.o.length>=2&&q.o.length<=5&&q.o.every(o=>Array.isArray(o)&&typeof o[0]==="string"&&typeof o[2]==="string"&&(o[1]==="ok"||TRAP[o[1]]))&&q.o.filter(o=>o[1]==="ok").length===1}
function hist(id){return R.filter(r=>r.q===id).sort((a,b)=>a.ts-b.ts)}
function topicAcc(t){const h=R.filter(r=>r.t===t);return{n:h.length,ok:h.filter(r=>r.ok).length}}
function score(q){const h=hist(q.id);let s=AX[axOf(q)].w*4;
 if(!h.length)s+=1.5;else{const last=h[h.length-1];if(!last.ok)s+=4;if(last.ok&&dayOf(last.ts)===todayStr())s-=3;s+=h.filter(x=>!x.ok).length*.8}
 const ta=topicAcc(q.t);if(ta.n>=2)s+=(1-ta.ok/ta.n)*2.5;
 const st=RS[q.t]&&RS[q.t].st;if(st==="confuso")s+=1.5;else if(st==="domino")s-=.8;
 return s+Math.random()*1.2}
function pick(n,f){return shuffle(allQ().filter(f).map(q=>[score(q),q]).sort((a,b)=>b[0]-a[0]).slice(0,n).map(x=>x[1].id))}
function miniN(ts){return Math.min(ts.length>1?10:8,allQ().filter(q=>ts.includes(q.t)).length)}
function mix(n){const ks=Object.keys(AX),raw=ks.map(k=>n*AX[k].w),cnt=raw.map(Math.floor);let rem=n-cnt.reduce((a,b)=>a+b,0);
 raw.map((x,i)=>[x-Math.floor(x),i]).sort((a,b)=>b[0]-a[0]).forEach(([,i])=>{if(rem>0){cnt[i]++;rem--}});
 let out=[];ks.forEach((k,i)=>{if(cnt[i])out=out.concat(pick(cnt[i],q=>axOf(q)===k))});
 if(out.length<n)out=out.concat(pick(n-out.length,q=>!out.includes(q.id)));
 return shuffle(out).slice(0,n)}
function dueReview(){const out=[];allQ().forEach(q=>{const h=hist(q.id);if(!h.length)return;let streak=0;for(let i=h.length-1;i>=0&&h[i].ok;i--)streak++;const wrongs=h.filter(x=>!x.ok);if(!wrongs.length)return;
 if(streak===0||(streak<2&&dayOf(h[h.length-1].ts)!==todayStr())){const sure=wrongs.some(x=>x.conf==="certeza");out.push([(streak===0?2:0)+(sure?1:0),q.id])}});
 return out.sort((a,b)=>b[0]-a[0]).map(x=>x[1])}

function persist(){lsSet(K("resp"),R)}
async function saveRec(rec){R.push(rec);persist();if(!db)return;try{await db.collection(COL("respostas")).doc(rec.id).set(rec);rec.up=1;persist()}catch(e){sync="erro";paintSync()}}
async function cloudSet(col,id,data){if(!db)return;try{await db.collection(COL(col)).doc(id).set(data);return true}catch(e){sync="erro";paintSync()}}
function paintSync(){const el=$("#sync");const off=typeof navigator!=="undefined"&&navigator.onLine===false;const pend=db?R.filter(r=>!r.up).length:0;if(el)el.textContent=(off?"Sem internet: as respostas ficam salvas neste aparelho e sobem quando a conexão voltar. ":"")+(pend&&!off&&sync!=="local"?pend+" resposta"+(pend>1?"s":"")+" ainda não confirmada"+(pend>1?"s":"")+" na nuvem. ":"")+sync==="remote"?"Progresso salvo no banco do site: aparece igual em qualquer aparelho conectado com o seu código.":sync==="db"?"Respostas salvas na nuvem: o Claude consegue ler seus erros para criar questões novas.":sync==="erro"?"Não consegui salvar na nuvem agora; as respostas ficam neste navegador.":"Respostas salvas só neste navegador por enquanto."}

/* ---------- ursinhos (desenho original) ---------- */
const CLOUD='<g class="cl"><g class="o"><circle cx="18" cy="30" r="15"/><circle cx="40" cy="20" r="20"/><circle cx="64" cy="27" r="17"/><circle cx="82" cy="34" r="11"/><rect x="8" y="30" width="80" height="16" rx="8"/></g><g class="f"><circle cx="18" cy="30" r="15"/><circle cx="40" cy="20" r="20"/><circle cx="64" cy="27" r="17"/><circle cx="82" cy="34" r="11"/><rect x="8" y="30" width="80" height="16" rx="8"/></g></g>';
const STAR=(cx,cy,R)=>{let p=[];for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?R*.48:R;p.push((cx+r*Math.cos(a)).toFixed(1)+" "+(cy+r*Math.sin(a)).toFixed(1))}return "M"+p.join(" L")+"Z"};
const PROPS={
 livro:'<path class="pr" d="M-17 -31 Q-8 -34 0 -29 L0 -13 Q-8 -18 -17 -15Z" fill="#fff"/><path class="pr" d="M17 -31 Q8 -34 0 -29 L0 -13 Q8 -18 17 -15Z" fill="var(--c-lemon)"/><path d="M-13 -27 L-4 -26 M-13 -23 L-4 -22 M4 -26 L13 -27 M4 -22 L13 -23" stroke="#2D234A" stroke-width="1" opacity=".45"/>',
 agenda:'<rect class="pr" x="-13" y="-33" width="26" height="22" rx="3" fill="#fff"/><rect class="pr" x="-13" y="-33" width="26" height="7" rx="3" fill="var(--c-pink)"/><g fill="#2D234A" opacity=".5"><circle cx="-7" cy="-21" r="1.3"/><circle cx="0" cy="-21" r="1.3"/><circle cx="7" cy="-21" r="1.3"/><circle cx="-7" cy="-15.5" r="1.3"/><circle cx="0" cy="-15.5" r="1.3"/></g><circle cx="7" cy="-15.5" r="2.6" fill="var(--c-pink)" class="pr"/>',
 relogio:'<circle class="pr" cx="0" cy="-22" r="11" fill="#fff"/><path d="M0 -29 L0 -22 L5 -19" stroke="#2D234A" stroke-width="1.8" fill="none" stroke-linecap="round"/><circle cx="0" cy="-22" r="1.4" fill="#2D234A"/><rect class="pr" x="-3" y="-36" width="6" height="4" rx="1.5" fill="var(--c-pink)"/>',
 lapis:'<g transform="translate(25 -46) rotate(-28)"><rect class="pr" x="-3.2" y="-15" width="6.4" height="17" fill="var(--c-lemon)"/><path class="pr" d="M-3.2 2 L3.2 2 L0 8Z" fill="#ffe4c4"/><rect class="pr" x="-3.2" y="-19" width="6.4" height="4.5" rx="1.5" fill="var(--c-pink)"/></g>',
 lupa:'<g transform="translate(26 -50)"><path class="pr" d="M4 5 L10 13" stroke-width="4.5" stroke-linecap="round"/><path d="M4 5 L10 13" stroke="var(--c-mauve)" stroke-width="2" stroke-linecap="round"/><circle class="pr" cx="0" cy="0" r="7.5" fill="rgb(255 255 255 / .7)" stroke-width="2.6"/></g>',
 lampada:'<g transform="translate(27 -60)"><path d="M0 -15 L0 -19 M-10 -9 L-13 -11 M10 -9 L13 -11 M-12 1 L-15 1 M12 1 L15 1" stroke="#2D234A" stroke-width="1.6" stroke-linecap="round" opacity=".6"/><circle class="pr" cx="0" cy="-3" r="8.5" fill="var(--c-lemon)"/><rect class="pr" x="-4" y="5" width="8" height="6" rx="1.5" fill="#fff"/></g>',
 lua:'<g transform="translate(28 -56)"><path class="pr" d="M4 -10 A11 11 0 1 0 4 10 A8.5 8.5 0 1 1 4 -10Z" fill="var(--c-lemon)"/><path class="st" d="'+STAR(12,-12,4.5)+'"/></g>',
 estrela:'<path class="st" d="'+STAR(26,-50,8)+'"/>'
};
function bear(fur,prop,extra=""){
 const front=prop==="livro"||prop==="agenda"||prop==="relogio";
 const sleepy=prop==="lua";
 let arms;
 if(front)arms='<ellipse cx="-17" cy="-22" rx="5.5" ry="8.5" fill="var(--bf)" transform="rotate(35 -17 -22)"/><ellipse cx="17" cy="-22" rx="5.5" ry="8.5" fill="var(--bf)" transform="rotate(-35 17 -22)"/>';
 else arms='<ellipse cx="-15" cy="-20" rx="5.5" ry="8.5" fill="var(--bf)" transform="rotate(20 -15 -20)"/><ellipse cx="17" cy="-35" rx="5.5" ry="9" fill="var(--bf)" transform="rotate(-35 17 -35)"/>';
 const body=`<g class="bo"><circle cx="-13" cy="-58" r="6.5" fill="var(--bf)"/><circle cx="13" cy="-58" r="6.5" fill="var(--bf)"/>${arms}<ellipse cx="0" cy="-19" rx="15" ry="17" fill="var(--bf)"/><ellipse cx="-9" cy="-3" rx="8" ry="6" fill="var(--bf)"/><ellipse cx="9" cy="-3" rx="8" ry="6" fill="var(--bf)"/><circle cx="0" cy="-44" r="17" fill="var(--bf)"/></g>`;
 const eyes=sleepy?'<path d="M-9 -47 Q-6.5 -44.5 -4 -47 M4 -47 Q6.5 -44.5 9 -47" class="mouth"/>':'<circle cx="-6.5" cy="-47.5" r="1.9" class="ink"/><circle cx="6.5" cy="-47.5" r="1.9" class="ink"/><circle cx="-5.9" cy="-48.2" r=".6" fill="#fff"/><circle cx="7.1" cy="-48.2" r=".6" fill="#fff"/>';
 const face=`<circle cx="-13" cy="-58" r="3" class="ein"/><circle cx="13" cy="-58" r="3" class="ein"/><ellipse cx="-9" cy="-2" rx="3.6" ry="2.8" class="pad"/><ellipse cx="9" cy="-2" rx="3.6" ry="2.8" class="pad"/><ellipse cx="0" cy="-38.5" rx="8" ry="6" class="mz"/><ellipse cx="0" cy="-41.5" rx="3.2" ry="2.3" class="ink"/><path d="M-3 -36.8 Q0 -34.2 3 -36.8" class="mouth"/>${eyes}<ellipse cx="-11.5" cy="-40" rx="3.2" ry="2" class="blush"/><ellipse cx="11.5" cy="-40" rx="3.2" ry="2" class="blush"/>`;
 const paws=front?'<g class="bo"><circle cx="-14" cy="-19" r="4.6" fill="var(--bf)"/><circle cx="14" cy="-19" r="4.6" fill="var(--bf)"/></g>':"";
 return `<svg class="pbear ${extra}" viewBox="-46 -78 96 116" aria-hidden="true" focusable="false"><g transform="translate(-38 -6) scale(.8)">${CLOUD}</g><g class="bear" style="--bf:${fur}">${body}${face}${PROPS[prop]||""}${paws}</g></svg>`}
const ph=(title,sub,fur,prop)=>`<div class="ph"><div><h2>${title}</h2>${sub?`<p class="note">${sub}</p>`:""}</div>${bear(fur,prop)}</div>`;

/* ---------- agenda (Google Calendar) ---------- */
const GC="Google Calendar";
let mcp=null;
const CAL={state:"carregando",byDay:{},stored:0,msg:"",added:{}};
const norm=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim();
const nextDay=d=>{const x=new Date(d+"T12:00:00");x.setDate(x.getDate()+1);return ymd(x)};
const CAL_INPUT=()=>({startTime:D0.d+"T00:00:00",endTime:nextDay((DAYS[DAYS.length-1]||D0).d)+"T00:00:00",pageSize:250,orderBy:"startTime"});
function readEvents(result){let p=result&&result.payload;if(typeof p==="string"){try{p=JSON.parse(p)}catch(e){p=null}}
 const evs=(p&&Array.isArray(p.events))?p.events:[];const by={};
 evs.forEach(e=>{if(!e||e.status==="cancelled")return;const s=e.start||{},en=e.end||{};
  let st,et,all=false;if(s.dateTime){st=new Date(s.dateTime);et=en.dateTime?new Date(en.dateTime):new Date(st.getTime()+36e5)}else if(s.date){all=true;st=new Date(s.date+"T00:00:00");et=new Date((en.date||s.date)+"T00:00:00")}else return;
  if(isNaN(st))return;const d=ymd(st);(by[d]=by[d]||[]).push({id:String(e.id||""),title:String(e.summary||"(sem título)"),st,et,all})});
 Object.values(by).forEach(l=>l.sort((a,b)=>a.st-b.st));return by}

/* ---------- agenda direta: Google Calendar API fora do Claude ----------
   O token fica só na memória desta página (some ao recarregar ou fechar) e vai só do navegador ao Google.
   Pede primeiro a leitura; a permissão de criar eventos só é pedida quando você toca em "Pôr na agenda". */
const IN_CLAUDE=!!(window.claude&&window.claude.use);
const GCAL={token:null,exp:0,write:false,busy:false,poll:null,
 SC_R:"https://www.googleapis.com/auth/calendar.events.readonly",SC_W:"https://www.googleapis.com/auth/calendar.events",
 id:()=>String(lsGet("gcal-client-id","")||""),
 ready:()=>!!(window.google&&window.google.accounts&&window.google.accounts.oauth2),
 valid:()=>!!GCAL.token&&Date.now()<GCAL.exp};
const GCAL_ID_RE=/^[A-Za-z0-9._-]{10,200}\.apps\.googleusercontent\.com$/;
function gcalPreload(){if(IN_CLAUDE||!GCAL.id()||GCAL.ready()||document.getElementById("gsi"))return;
 const sc=document.createElement("script");sc.id="gsi";sc.src="https://accounts.google.com/gsi/client";sc.async=true;sc.onload=()=>calRefresh();document.head.append(sc)}
function gcalToken(scope){return new Promise((ok,no)=>{
 const c=google.accounts.oauth2.initTokenClient({client_id:GCAL.id(),scope,
  callback:r=>{if(r&&r.access_token){GCAL.token=r.access_token;GCAL.exp=Date.now()+(+r.expires_in||3600)*1000-60000;if(scope===GCAL.SC_W)GCAL.write=true;ok()}
   else no(Object.assign(new Error((r&&r.error)||"negado"),{code:"consent_required"}))},
  error_callback:e=>no(Object.assign(new Error((e&&e.type)||"erro"),{code:e&&e.type==="popup_closed"?"cancelled":"consent_required"}))});
 c.requestAccessToken({prompt:""})})}
async function gcalFetch(url,opt){if(!GCAL.valid())throw {code:"needs_reauth"};
 const r=await fetch(url,{...opt,headers:{Authorization:"Bearer "+GCAL.token,...(opt&&opt.headers||{})}});
 if(r.status===401){GCAL.token=null;throw {code:"needs_reauth"}}
 if(r.status===403)throw {code:"api_negada"}
 if(!r.ok)throw {code:"upstream_error"}
 return r.json()}
const directCal={
 async callTool(_,name,input){
  if(name==="list_events"){
   const q=new URLSearchParams({timeMin:new Date(input.startTime).toISOString(),timeMax:new Date(input.endTime).toISOString(),singleEvents:"true",orderBy:"startTime",maxResults:"250"});
   const j=await gcalFetch("https://www.googleapis.com/calendar/v3/calendars/primary/events?"+q);
   return {payload:{events:Array.isArray(j.items)?j.items:[]},cache:{storedAt:Date.now()}}}
  if(name==="create_event"){
   if(!GCAL.write)await gcalToken(GCAL.SC_W);
   const tz=Intl.DateTimeFormat().resolvedOptions().timeZone;
   return gcalFetch("https://www.googleapis.com/calendar/v3/calendars/primary/events",{method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({summary:input.summary,description:input.description,start:{dateTime:input.startTime,timeZone:tz},end:{dateTime:input.endTime,timeZone:tz}})})}
  throw {code:"not_in_manifest"}},
 async invalidate(){try{const r=await directCal.callTool(GC,"list_events",CAL_INPUT());onCalEvent({type:"data",result:r})}catch(e){onCalEvent({type:"error",error:e})}}};
function gcalConnect(){
 if(!GCAL.id()){CAL.state="sem_id";calRefresh();return}
 if(!GCAL.ready()){gcalPreload();CAL.state="falhou";CAL.msg="";calRefresh();return}
 GCAL.busy=true;CAL.state="carregando";calRefresh();
 gcalToken(GCAL.SC_R).then(()=>{mcp=directCal;GCAL.busy=false;calAsk();clearInterval(GCAL.poll);GCAL.poll=setInterval(()=>{if(mcp===directCal&&GCAL.valid())directCal.invalidate()},5*60e3)})
  .catch(e=>{GCAL.busy=false;if(e&&e.code==="cancelled"){CAL.state="off";calRefresh()}else onCalEvent({type:"error",error:e})})}
function gcalDisconnect(){if(GCAL.token&&GCAL.ready()){try{google.accounts.oauth2.revoke(GCAL.token,()=>{})}catch(e){}}
 GCAL.token=null;GCAL.write=false;GCAL.exp=0;clearInterval(GCAL.poll);if(mcp===directCal)mcp=null;CAL.state="off";CAL.byDay={};CAL.added={};render()}
const DENY=["api_negada","needs_reauth","server_not_connected","selection_required","server_not_found","not_in_manifest","blocked_by_policy","not_granted","capability_disabled","capability_removed","consent_required"];
function onCalEvent(ev){
 if(ev.type==="data"){CAL.byDay=readEvents(ev.result);CAL.state="ok";CAL.stored=(ev.result.cache&&ev.result.cache.storedAt)||Date.now();CAL.msg=""}
 else{const c=ev.error&&ev.error.code;
  if(c==="approval_required"){CAL.state="aprovar";CAL.byDay={}}
  else if(DENY.includes(c)){CAL.state=c;CAL.byDay={}}
  else{CAL.msg="Não consegui atualizar a agenda agora; mostrando o que já tinha.";if(CAL.state!=="ok")CAL.state="falhou"}}
 calRefresh()}
function calRefresh(){const h=location.hash.slice(1)||"hoje";if(["hoje","cronograma","ajustes"].includes(h)&&!(h==="simulado"))render()}
async function calAsk(){if(!mcp)return;CAL.state="carregando";calRefresh();
 try{const r=await mcp.callTool(GC,"list_events",CAL_INPUT());onCalEvent({type:"data",result:r})}catch(e){onCalEvent({type:"error",error:e})}}
const CAL_TXT={
 needs_reauth:"A conexão com o Google Calendar expirou. Reconecte em claude.ai → Configurações → Conectores.",
 server_not_connected:"O Google Calendar não está conectado à sua conta do Claude. Adicione em claude.ai → Configurações → Conectores.",
 selection_required:"Você tem mais de uma conexão do Google Calendar; escolha uma no aviso do Claude.",
 not_in_manifest:"O acesso à agenda foi recusado para esta página. Dá para liberar de novo pelo botão abaixo.",
 consent_required:"O acesso à agenda ainda não foi liberado para esta página.",
 blocked_by_policy:"A sua organização bloqueou o acesso à agenda por esta página.",
 aprovar:"Falta você liberar a leitura da agenda para esta página.",
 falhou:"Não consegui ler a agenda agora. Tente atualizar daqui a pouco.",
 off:"A agenda do Google ainda não está conectada.",
 sem_id:"Falta o ID de cliente do Google. Cole em Ajustes → Agenda (o passo a passo está em docs/CONECTAR-GOOGLE-AGENDA.md).",
 api_negada:"O Google recusou o pedido. Confira se a API do Google Calendar está ligada no projeto e se você é usuária de teste.",
 carregando:"Lendo sua agenda…"};
function calStatus(){if(CAL.state==="ok"){const t=new Date(CAL.stored);return `Agenda do Google conectada · atualizada às ${pad(t.getHours())}:${pad(t.getMinutes())}${CAL.msg?" · "+CAL.msg:""}`}
 if(!IN_CLAUDE&&CAL.state==="needs_reauth")return "A conexão com o Google expirou (dura cerca de 1 hora). Conecte de novo.";
 if(!mcp&&CAL.state==="carregando"&&!GCAL.busy)return CAL_TXT.carregando;
 if(!mcp&&CAL.state!=="carregando"){if(IN_CLAUDE)return "A agenda só conecta quando a página está aberta no Claude (claude.ai ou no app).";return CAL_TXT[CAL.state]&&CAL.state!=="falhou"?CAL_TXT[CAL.state]:(CAL.state==="falhou"?(GCAL.id()&&!GCAL.ready()?"Não consegui carregar o login do Google. Verifique a conexão ou bloqueadores e tente de novo.":CAL_TXT.falhou):CAL_TXT.off)}
 return CAL_TXT[CAL.state]||CAL_TXT.falhou}
function calBtn(){
 if(!IN_CLAUDE){if(CAL.state==="carregando")return"";
  if(!mcp||CAL.state==="needs_reauth")return GCAL.id()?`<button class="btn alt sm" data-act="gconnect" type="button">${CAL.state==="needs_reauth"?"Conectar de novo":"Conectar agenda"}</button>`:`<a class="btn alt sm" href="#ajustes">Configurar</a>`}
 return mcp&&CAL.state!=="ok"&&CAL.state!=="carregando"&&!["server_not_connected","needs_reauth","blocked_by_policy"].includes(CAL.state)?`<button class="btn alt sm" data-act="calask">${CAL.state==="aprovar"||CAL.state==="not_in_manifest"||CAL.state==="consent_required"?"Liberar acesso à agenda":"Tentar de novo"}</button>`:""}
function calBar(){const btn=calBtn();
 return `<div class="calbar ${CAL.state==="ok"?"on":""}"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3.5 10h17M8 3v4M16 3v4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>${esc(calStatus())}</span>${btn}</div>`}
function parseBlock(d,t){const m=String(t).split(/[–-]/).map(x=>x.trim());const st=new Date(d+"T"+m[0]+":00");const et=m[1]?new Date(d+"T"+m[1]+":00"):null;return{st,et}}
function matchBlock(d,b){const evs=CAL.byDay[d]||[];const {st,et}=parseBlock(d,b[0]);const ti=norm(b[2]);const w=ti.split(" ").find(x=>x.length>=4)||ti;
 const same=evs.find(e=>!e.all&&Math.abs(e.st-st)<=10*6e4&&(norm(e.title).slice(0,10)===ti.slice(0,10)||norm(e.title).includes(w)||ti.includes(norm(e.title).split(" ").find(x=>x.length>=4)||"\u0000")));
 const conf=et?evs.filter(e=>!e.all&&e!==same&&e.st<et&&e.et>st&&!isPlanned(d,e)):[];
 return{same,conf}}
function isPlanned(d,e){const day=DAYS.find(x=>x.d===d);if(!day)return false;return day.b.some(b=>{const {st}=parseBlock(d,b[0]);const ti=norm(b[2]);const w=ti.split(" ").find(x=>x.length>=4)||ti;return Math.abs(e.st-st)<=10*6e4&&(norm(e.title).slice(0,10)===ti.slice(0,10)||norm(e.title).includes(w))})}
async function calAdd(d,i){const day=DAYS.find(x=>x.d===d);const b=day&&day.b[i];if(!b||!mcp)return;const {st,et}=parseBlock(d,b[0]);if(!et)return;
 const key=d+"|"+i;CAL.added[key]="enviando";render();
 const hm=x=>pad(x.getHours())+":"+pad(x.getMinutes());
 try{await mcp.callTool(GC,"create_event",{summary:b[2],startTime:`${d}T${hm(st)}:00`,endTime:`${d}T${hm(et)}:00`,description:(b[3]?b[3]+"\n\n":"")+"Criado pela página de estudos do "+M.nome+"."});
  CAL.added[key]="ok";try{await mcp.invalidate(GC,"list_events")}catch(e){}}
 catch(e){const c=e&&e.code;
  if(mcp===directCal&&c==="needs_reauth"){CAL.state="needs_reauth";delete CAL.added[key]}
  else if(mcp===directCal)CAL.added[key]=(c==="cancelled"||c==="consent_required")?"aprovar":"erro";
  else CAL.added[key]=(c==="server_unavailable"||c==="upstream_error"||c==="cancelled")?"talvez":c==="approval_required"?"aprovar":"erro"}
 render()}
function calChip(d,i,b){if(CAL.state!=="ok")return"";const {same,conf}=matchBlock(d,b);const key=d+"|"+i;const st=CAL.added[key];let h="";
 if(same||st==="ok")h+=`<span class="chip ok"><svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>Na sua agenda</span>`;
 else if(st==="enviando")h+=`<span class="chip">Adicionando…</span>`;
 else if(st==="talvez")h+=`<span class="chip warnc">Pode ter sido criado; confira a agenda antes de tentar de novo.</span>`;
 else if(st==="aprovar")h+=`<span class="chip warnc">Faltou liberar a criação de eventos.</span> <button class="chip btnc" data-act="caladd" data-d="${d}" data-i="${i}">Tentar de novo</button>`;
 else if(st==="erro")h+=`<span class="chip warnc">Não consegui criar o evento.</span>`;
 else if(parseBlock(d,b[0]).et&&d>=todayStr())h+=`<button class="chip btnc" data-act="caladd" data-d="${d}" data-i="${i}">+ Pôr na agenda</button>`;
 conf.forEach(e=>{h+=`<span class="chip warnc">Choca com "${esc(e.title)}" (${pad(e.st.getHours())}:${pad(e.st.getMinutes())})</span>`});
 return h?`<div class="chips">${h}</div>`:""}
function extraEvents(d){if(CAL.state!=="ok")return"";const evs=(CAL.byDay[d]||[]).filter(e=>!isPlanned(d,e));if(!evs.length)return"";
 return `<div class="extra"><h3>Também na sua agenda neste dia</h3>${evs.map(e=>`<div class="ev"><time>${e.all?"dia todo":pad(e.st.getHours())+":"+pad(e.st.getMinutes())+"–"+pad(e.et.getHours())+":"+pad(e.et.getMinutes())}</time><span>${esc(e.title)}</span></div>`).join("")}</div>`}

/* ---------- views ---------- */
function blocksHtml(day){return day.b.map((b,i)=>{const [t,k,ti,de,tp]=b;let act="";
 if(tp&&tp[0]==="mix30")act=`<button class="btn pink" data-act="start" data-mode="mix">Começar simulado misto</button>`;
 else if(tp&&/^full/.test(tp[0]))act=`<button class="btn pink" data-act="start" data-mode="full">Começar simulado completo</button>`;
 else if(tp)act=`<button class="btn" data-act="start" data-mode="topics" data-t="${tp.join(",")}">Fazer mini-simulado (${miniN(tp)} questões)</button>`;
 else if(k==="revisao")act=`<button class="btn alt" data-act="start" data-mode="review">Refazer erros</button>`;
 return `<div class="blk"><time>${esc(t)}</time><div class="k ${k}"><h3>${esc(ti)}</h3>${de?`<p>${esc(de)}</p>`:""}${calChip(day.d,i,b)}${act}</div></div>`}).join("")}
function findDay(s){return DAYS.find(d=>d.d===s)}
function saudacao(){const h=new Date().getHours();return h<5?"Boa madrugada":h<12?"Bom dia":h<18?"Boa tarde":"Boa noite"}
function diasEstudados(){return new Set(R.map(r=>dayOf(r.ts))).size}
function sequencia(){const ds=new Set(R.map(r=>dayOf(r.ts)));let n=0;const d=new Date();if(!ds.has(ymd(d)))d.setDate(d.getDate()-1);while(ds.has(ymd(d))){n++;d.setDate(d.getDate()-1)}return n}
function vHoje(){const t=todayStr();const ms=DEADLINE-Date.now();const dleft=Math.ceil(ms/864e5);const due=dueReview().length;const pl=pomoLog()[t]||{n:0,min:0};
 const hoje=R.filter(r=>dayOf(r.ts)===t),acHoje=hoje.filter(r=>r.ok).length,seq=sequencia(),nome=PERFIL&&PERFIL.nome;
 const totTop=Object.keys(TOP).length,dom=Object.keys(TOP).filter(k=>RS[k]&&RS[k].st==="domino").length,tot=pct(R.filter(r=>r.ok).length,R.length);
 const day=findDay(t),prox=(day&&day.b.filter(b=>b[4]&&b[4][0]!=="mix30"&&b[4][0]!=="full45")[0])||null;
 let msg;
 if(ms<=0)msg="A prova já passou. Você chegou até aqui, e isso conta muito.";
 else if(!R.length)msg="Vamos começar devagar: cinco questões já são um bom primeiro passo. Sem pressa e sem cobrança.";
 else if(hoje.length)msg=`Hoje você já respondeu ${hoje.length} ${hoje.length===1?"questão":"questões"}${acHoje?` e acertou ${acHoje}`:""}. Cada uma deixa a prova um pouco mais perto.`;
 else if(seq>=2)msg=`Você vem estudando há ${seq} dias seguidos. Que ritmo bom! Vamos manter?`;
 else msg="Que bom te ver por aqui. Um pouquinho hoje já ajuda bastante.";
 const aviso=lsGet("codigo-aviso",false)&&lsGet("sync-code","")?`<div class="warn" role="status"><b>Seu código pessoal:</b> <span style="font-family:monospace;letter-spacing:.5px">${esc(lsGet("sync-code",""))}</span><br>Anote em um lugar seguro: é ele que traz o seu progresso de volta em outro aparelho, e ninguém consegue recuperá-lo por você. <button class="btn alt sm" data-act="copiarcodigo" type="button">Copiar</button> <button class="btn sm" data-act="fechaaviso" type="button">Já anotei</button></div>`:"";
 const conv=!lsGet("sync-code","")&&!IN_CLAUDE?`<div class="card" style="margin:0 0 18px"><h3 style="margin-top:0">Guarde o seu progresso</h3><p>Crie um cadastro rápido para o seu plano e as suas respostas ficarem salvos e aparecerem em qualquer aparelho.</p><a class="btn sm" href="#ajustes">Criar meu cadastro</a></div>`:"";
 return `${ph(`${saudacao()}${nome?", "+esc(nome):""}!`,esc(msg),"var(--c-pink)","livro")}${aviso}
 <div class="stat"><div><b>${ms>0?dleft:0}</b>${dleft===1?"dia":"dias"} até a prova</div><div><b>${R.length}</b>questões respondidas${R.length?` (${tot}% de acerto)`:""}</div><div><b>${dom}/${totTop}</b>resumos que você domina</div><div><b>${pl.n}</b>pomodoros hoje${pl.min?` (${pl.min} min)`:""}</div></div>
 ${conv}
 <h3 style="font-size:20px;margin:0 0 6px">Seu próximo passo</h3>
 ${due?`<div class="card" style="margin:0 0 12px"><p style="margin:0 0 10px"><b>${due}</b> ${due===1?"questão está esperando":"questões estão esperando"} uma segunda chance. Rever o que errou é o que mais rende.</p><button class="btn" data-act="start" data-mode="review">Refazer erros</button></div>`:""}
 ${prox?`<div class="card" style="margin:0 0 12px"><p style="margin:0 0 4px"><b>${esc(prox[2])}</b></p><p class="note" style="margin:0 0 10px">${esc(prox[3]||"")}</p><button class="btn ${due?"alt":""}" data-act="start" data-mode="topics" data-t="${prox[4].join(",")}">Fazer mini-simulado (${miniN(prox[4])} questões)</button> <a class="btn alt" href="#cronograma">Ver o dia todo</a></div>`:`<div class="card" style="margin:0 0 12px"><p style="margin:0 0 10px">${DAYS.length?"Hoje não há assunto novo no plano. Que tal um simulado misto?":"Escolha um simulado para começar."}</p><button class="btn pink" data-act="start" data-mode="mix">Simulado misto</button> <a class="btn alt" href="#cronograma">Ver o plano</a></div>`}
 <h3 style="font-size:20px;margin:22px 0 6px">Como você está indo, por eixo</h3>
 ${R.length?Object.keys(AX).map(k=>{const h=R.filter(r=>r.ax===k),ok=h.filter(r=>r.ok).length;return `<div class="ax"><span>${esc(AX[k].n)}</span><div class="bar"><i style="width:${pct(ok,h.length)}%"></i></div><span>${h.length?pct(ok,h.length)+"%":"–"}</span></div>`}).join(""):`<p class="note">Assim que você responder as primeiras questões, o seu progresso por eixo aparece aqui.</p>`}
 <p class="note" id="sync" style="margin-top:14px"></p>`}
function vCron(){if(!selDay)selDay=findDay(todayStr())?todayStr():D0.d;const day=findDay(selDay)||D0;
 if(!DAYS.length)return `${ph("Cronograma","Seu plano da semana até a prova.","var(--c-mint)","agenda")}<div class="warn">Este módulo ainda não tem cronograma. Os simulados e os resumos funcionam normalmente.</div>`;
 return `${ph("Cronograma","Seu plano da semana até a prova.","var(--c-mint)","agenda")}
 ${DONO_DO_PLANO?(M.notaCronograma?`<div class="warn">${esc(M.notaCronograma)}</div>`:""):`<div class="warn">Este é o seu plano pessoal, montado de hoje até a prova, com mais peso nos eixos maiores. Quantos blocos de estudo por dia? ${[1,2,3,4,5].map(h=>`<button class="chip btnc" data-act="planh" data-h="${h}" aria-pressed="${h===PLAN_H}" ${h===PLAN_H?"disabled":""}>${h}</button>`).join(" ")}</div>`}${calBar()}
 <div class="days" role="group" aria-label="Dias">${DAYS.map(d=>`<button data-act="day" data-d="${d.d}" aria-pressed="${d.d===selDay}">${esc(d.l)}<small>${esc(d.dd)}</small></button>`).join("")}</div>
 ${blocksHtml(day)}${extraEvents(day.d)}
 <p class="note legend" style="margin-top:18px"><span class="lg estudo"></span>estudo <span class="lg simulado"></span>simulado <span class="lg revisao"></span>revisão de erros <span class="lg prep"></span>preparação <span class="lg comp"></span>compromisso ou rotina</p>`}
function vModes(){const due=dueReview().length;const todays=(findDay(todayStr())||D0).b.filter(b=>b[4]&&!/^(mix|full)/.test(b[4][0])).flatMap(b=>b[4]);
 return `${ph("Simulados","Escolha um formato. A correção mostra em qual armadilha você caiu.","var(--c-pink)","lapis")}
 <label class="row" style="margin:-4px 0 6px"><input type="checkbox" id="cov" ${cover?"checked":""} style="width:22px;height:22px"> Cobrir as alternativas até eu pensar na resposta</label>
 <div class="modes">
 <div class="card"><h3>Mini do dia</h3><p>${miniN([...new Set(todays)])} questões dos assuntos de hoje, com correção na hora.</p><button class="btn" data-act="start" data-mode="topics" data-t="${[...new Set(todays)].join(",")}">Começar</button></div>
 <div class="card"><h3>Refazer erros</h3><p>${due?`${due} questões que você errou, as de "tenho certeza" primeiro.`:"Nenhum erro pendente. Ótimo sinal!"}</p><button class="btn alt" data-act="start" data-mode="review" ${due?"":"disabled"}>Começar</button></div>
 <div class="card"><h3>Simulado misto</h3><p>30 questões de todos os eixos, com mais peso nos eixos e assuntos onde você mais erra. Correção na hora.</p><button class="btn pink" data-act="start" data-mode="mix">Começar</button></div>
 <div class="card"><h3>Simulado completo</h3><p>${fullDesc()}, cronometrado. Correção só no final, como na prova.</p><button class="btn pink" data-act="start" data-mode="full">Começar</button></div></div>
 <h3 style="font-size:20px;margin-bottom:8px">Por assunto</h3>
 <table><thead><tr><th>Assunto</th><th>Eixo</th><th class="n">Acerto</th><th></th></tr></thead><tbody>
 ${Object.keys(TOP).map(t=>{const a=topicAcc(t);return `<tr><td>${esc(TOP[t])}</td><td>${esc(AX[t.split("-")[0]].n)}</td><td class="n">${a.n?pct(a.ok,a.n)+"%":"–"}</td><td><button class="btn alt sm" data-act="start" data-mode="topics" data-t="${t}">Treinar</button></td></tr>`}).join("")}
 </tbody></table>`}
function startSession(mode,topics){let ids=[],fb="now",title="",extra={};
 if(mode==="topics"){const ts=topics.split(",").filter(Boolean);ids=pick(miniN(ts),q=>ts.includes(q.t));title=ts.length===1?TOP[ts[0]]:"Mini do dia"}
 else if(mode==="review"){ids=shuffle(dueReview().slice(0,15));title="Refazer erros"}
 else if(mode==="mix"){ids=mix(30);title="Simulado misto"}
 else if(mode==="full"){const disc=pickDisc(2);ids=mix(22-disc.length);fb="end";title="Simulado completo";extra={disc,di:0,dans:{},inDisc:false}}
 if(!ids.length)return;S=Object.assign({mode,ids,i:0,fb,title,start:Date.now(),res:[],limit:mode==="full"?fullLimit():0},extra);newU();location.hash="simulado";render()}
function newU(){const q=qById(S.ids[S.i]);U={rev:!cover,sel:null,struck:new Set(),conf:null,done:false,order:fixedOrder(q)?q.o.map((_,i)=>i):shuffle(q.o.map((_,i)=>i))}}
function fixedOrder(q){return /^(As asserções|I, apenas)/.test(q.o[0][0])}
/* ---------- discursivas do simulado completo ---------- */
const discLog=()=>lsGet(K("disc"),{});
const axK=d=>d.t.split("-")[0];
function pickDisc(n){const log=discLog(),pool=DISC.filter(d=>TOP[d.t]&&d.q&&d.modelo),out=[],usedAx=new Set();
 for(let k=0;k<n;k++){const rest=pool.filter(d=>!out.includes(d));if(!rest.length)break;
  const diff=rest.filter(d=>!usedAx.has(axK(d)));const src=diff.length?diff:rest;const unseen=src.filter(d=>!log[d.id]);const base=unseen.length?unseen:src;
  const wt=d=>(AX[axK(d)]&&AX[axK(d)].w)||.1;let r=Math.random()*base.reduce((a,d)=>a+wt(d),0),ch=base[0];for(const d of base){r-=wt(d);if(r<=0){ch=d;break}}
  out.push(ch);usedAx.add(axK(ch))}
 return out}
const fullDesc=()=>{const nd=Math.min(2,DISC.length);return `22 questões (${22-nd} objetivas${nd?` e ${nd} discursivas`:""})`};
function vDisc(){const d=S.disc[S.di],tot=S.ids.length+S.disc.length,idx=S.ids.length+S.di+1,ax=AX[axK(d)]||{n:""},last=S.di>=S.disc.length-1;
 const text=(S.dans[d.id]&&S.dans[d.id].text)||"";
 const el=S.limit?` · <span id="clock">restam ${fmtT(Math.max(0,S.limit-(Date.now()-S.start)))}</span>`:` · <span id="clock">${fmtT(Date.now()-S.start)}</span>`;
 return `<div class="prog"><i style="width:${pct(idx-1,tot)}%"></i></div>
 <div class="card pop"><div class="qhead"><span class="pill">${esc(S.title)} · ${idx} de ${tot} · discursiva${el}</span><span class="note">${esc(ax.n)} · ${esc(TOP[d.t])}</span></div>
 <p class="qtext">${esc(d.q)}</p>
 <label for="discTxt" class="note" style="display:block;margin:0 0 6px">Sua resposta (com suas palavras; a comparação com a resposta de referência vem no final)</label>
 <textarea id="discTxt" rows="9" maxlength="4000" data-d="${esc(d.id)}">${esc(text)}</textarea>
 <p style="margin:12px 0 0"><button class="btn" data-act="discnext">${last?"Terminar o simulado":"Próxima discursiva"}</button></p></div>
 <p style="margin-top:14px"><button class="btn alt" data-act="quit">Sair do simulado</button></p>`}
function discResult(){if(!S.disc||!S.disc.length)return"";const log=discLog();
 return `<h3 style="font-size:20px;margin:22px 0 6px">Discursivas: compare com a resposta de referência</h3><p class="note">Não há correção automática. Leia a referência e marque os pontos que a sua resposta cobriu.</p>
 ${S.disc.map(d=>{const mine=((S.dans[d.id]||{}).text||"").trim(),got=(log[d.id]&&log[d.id].got)||[];
  return `<details open><summary>${esc(d.q)}</summary><p><span class="pill">${esc(TOP[d.t])}</span></p>
  <p><b>Sua resposta:</b><br>${mine?esc(mine).replace(/\n/g,"<br>"):"<span class=note>(em branco)</span>"}</p>
  <p><b>Resposta de referência:</b><br>${esc(d.modelo)}</p>
  <fieldset class="crit"><legend>O que a resposta precisava cobrir</legend>${d.criterios.map((c,i)=>`<label class="row"><input type="checkbox" data-dc="${esc(d.id)}" data-i="${i}" ${got.includes(i)?"checked":""} style="width:22px;height:22px"> ${esc(c)}</label>`).join("")}</fieldset>
  <p class="note" id="dsum-${esc(d.id)}" role="status">${got.length} de ${d.criterios.length} pontos cobertos</p></details>`}).join("")}`}
const fullLimit=()=>{const m=M.duracaoCompleto!=null?+M.duracaoCompleto:+lsGet("full-min",90);return m>0?m*60000:0};
const fmtT=ms=>{const s=Math.floor(ms/1000);return Math.floor(s/60)+":"+pad(s%60)};
function vQuestion(){const q=qById(S.ids[S.i]);const ax=AX[axOf(q)];const n=S.ids.length+(S.disc?S.disc.length:0);
 const showRes=U.done&&S.fb==="now";
 let opts="";if(!U.rev)opts=`<div class="cover"><p style="margin:0 0 10px">Antes de ver as alternativas, responda mentalmente em uma frase.</p><button class="btn" data-act="reveal">Pensei. Mostrar alternativas</button></div>`;
 else opts=U.order.map((oi,pos)=>{const o=q.o[oi];const L="ABCDE"[pos];let cls="opt";if(U.struck.has(oi))cls+=" struck";
  if(showRes){cls+=" res";if(o[1]==="ok")cls+=" right";else if(U.sel===oi)cls+=" wrong"}
  const why=showRes?`<div class="why">${o[1]==="ok"?"<b>Correta.</b> ":`<b>${esc(TRAP[o[1]]?.n||"Distrator")}:</b> `}${esc(o[2])}</div>`:"";
  return `<div class="${cls}"><button class="ch" data-act="sel" data-i="${oi}" aria-pressed="${U.sel===oi}" ${U.done?"disabled":""}><b>${L})</b> ${esc(o[0])}</button>${U.done?"":`<button class="x" data-act="strike" data-i="${oi}" aria-label="Riscar alternativa ${L}" title="Riscar"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 12h16"/><path d="M8 7h8M8 17h8" opacity=".35"/></svg></button>`}${why}</div>`}).join("");
 let foot="";
 if(U.rev&&!U.done)foot=`<div class="conf" role="group" aria-label="Confiança">${Object.entries(CONF).map(([k,v])=>`<button data-act="conf" data-c="${k}" aria-pressed="${U.conf===k}">${v}</button>`).join("")}</div>
  <button class="btn" data-act="confirm" ${U.sel===null||!U.conf?"disabled":""}>Confirmar resposta</button> <span class="note">${U.sel===null?"Escolha uma alternativa.":!U.conf?"Diga o quanto tem certeza.":""}</span>`;
 if(showRes){const r=S.res[S.res.length-1];const t=TRAP[r.trap];
  foot=`<div class="warn" style="margin-top:14px">${r.ok?`<b>Acertou!</b> ${r.conf!=="certeza"?"Sem certeza, então ela volta na revisão para firmar.":""}`:`<b>Você caiu em: ${esc(t?.n||"distrator")}.</b> ${esc(t?.tip||"")}`}${!r.ok&&r.elimOk?" <br>Atenção: você riscou a correta antes de escolher.":""}</div>
  ${!r.ok&&RES[q.t]?`<p style="margin:0 0 12px"><button class="btn alt sm" data-act="goresumo" data-t="${q.t}">Rever o resumo de ${esc(TOP[q.t])}</button></p>`:""}
  <button class="btn" data-act="next">${S.i+1<n?"Próxima":"Ver resultado"}</button>`}
 const el=S.fb==="end"?` · <span id="clock">${S.limit?"restam "+fmtT(Math.max(0,S.limit-(Date.now()-S.start))):fmtT(Date.now()-S.start)}</span>`:"";
 return `<div class="prog"><i style="width:${pct(S.i,n)}%"></i></div>
 <div class="card pop"><div class="qhead"><span class="pill">${esc(S.title)} · ${S.i+1} de ${n}${el}</span><span class="note">${esc(ax.n)}${TOP[q.t]===S.title?"":" · "+esc(TOP[q.t])}</span></div>
 <p class="qtext">${esc(q.q)}</p>${opts}${foot}</div>
 <p style="margin-top:14px"><button class="btn alt" data-act="quit">Sair do simulado</button></p>`}
function confirmAns(){const q=qById(S.ids[S.i]);const o=q.o[U.sel];const okIdx=q.o.findIndex(x=>x[1]==="ok");
 const rec={id:Date.now().toString(36)+"-"+q.id,q:q.id,t:q.t,ax:axOf(q),ok:o[1]==="ok",trap:o[1],conf:U.conf,elimOk:U.struck.has(okIdx),ch:U.sel,mode:S.mode,ts:Date.now()};
 S.res.push(rec);U.done=true;saveRec(rec);if(S.fb==="end")nextQ();else render()}
function nextQ(){S.i++;if(S.i>=S.ids.length){if(S.disc&&S.disc.length){S.inDisc=true;S.di=0;render();window.scrollTo({top:0});return}S.finished=true;render();return}newU();render();window.scrollTo({top:0})}
function vResult(){const res=S.res;const ok=res.filter(r=>r.ok).length;const wrong=res.filter(r=>!r.ok);
 const traps={};wrong.forEach(r=>{if(TRAP[r.trap])traps[r.trap]=(traps[r.trap]||0)+1});const top=Object.entries(traps).sort((a,b)=>b[1]-a[1])[0];
 return `<div class="card pop"><h2 style="font-size:30px">${esc(S.title)}: ${ok} de ${res.length}${S.disc&&S.disc.length?" objetivas":""} (${pct(ok,res.length)}%)</h2>
 ${S.timeout?`<div class="warn" role="status"><b>O tempo acabou.</b> Você respondeu ${res.length} de ${S.ids.length} questões; as que ficaram sem resposta não entram na nota.</div>`:""}${S.fb==="end"?`<p class="note">Tempo: ${fmtT(S.timeout?S.limit:Date.now()-S.start)}${S.limit&&!S.timeout?" de "+fmtT(S.limit):""}</p>`:""}
 ${top?`<p>Armadilha que mais pegou você aqui: <b>${esc(TRAP[top[0]].n)}</b> (${top[1]}×). ${esc(TRAP[top[0]].tip)}</p>`:(res.length?"<p>Nenhum erro. Excelente!</p>":"")}
 <div class="row"><button class="btn" data-act="start" data-mode="review" ${dueReview().length?"":"disabled"}>Refazer erros agora</button><button class="btn alt" data-act="quit">Voltar</button></div></div>
 ${wrong.length?`<h3 style="font-size:20px;margin:22px 0 6px">Correção das que você errou</h3>${wrong.map(errDetail).join("")}`:""}${discResult()}`}
function errDetail(r){const q=qById(r.q);if(!q)return"";const right=q.o.find(o=>o[1]==="ok");
 const chosen=Number.isInteger(r.ch)&&q.o[r.ch]?[q.o[r.ch]]:q.o.filter(o=>o[1]===r.trap);
 return `<details><summary>${esc(q.q)}</summary><p><span class="pill">${esc(TOP[q.t])}</span> <span class="pill">${esc(CONF[r.conf]||"")}</span></p>
 <p><b>Certa:</b> ${esc(right[0])}<br><span class="note">${esc(right[2])}</span></p>
 ${chosen.map(o=>`<p><b>Armadilha "${esc(TRAP[o[1]]?.n)}":</b> ${esc(o[0])}<br><span class="note">${esc(o[2])}</span></p>`).join("")}
 ${q.o.filter(o=>o[1]!=="ok"&&!chosen.includes(o)).map(o=>`<p class="note"><b>${esc(TRAP[o[1]]?.n)}:</b> ${esc(o[0])}: ${esc(o[2])}</p>`).join("")}</details>`}
function vErros(){const head=ph("Meus erros","Seu perfil de armadilhas e o que revisar primeiro.","var(--c-bear)","lupa")+'<p class="note" id="sync"></p>';
 if(!R.length)return head+`<p>Ainda não há respostas. Faça um mini-simulado e o seu perfil aparece aqui.</p>`;
 const wrong=R.filter(r=>!r.ok);const sure=wrong.filter(r=>r.conf==="certeza").length;const duv=R.filter(r=>r.conf==="duvida");
 const traps={};wrong.forEach(r=>{if(TRAP[r.trap])traps[r.trap]=(traps[r.trap]||0)+1});const maxT=Math.max(1,...Object.values(traps));
 const weak=Object.keys(TOP).map(t=>[t,topicAcc(t)]).filter(([t,a])=>a.n>=2&&a.ok/a.n<.7).sort((a,b)=>a[1].ok/a[1].n-b[1].ok/b[1].n);
 const lastWrong=[];const seen=new Set();R.slice().reverse().forEach(r=>{if(!r.ok&&!seen.has(r.q)){seen.add(r.q);lastWrong.push(r)}});
 return head+`<div class="stat"><div><b>${pct(R.length-wrong.length,R.length)}%</b>de acerto (${R.length} ${R.length===1?"resposta":"respostas"})</div><div><b>${sure}</b>erros com "tenho certeza"</div><div><b>${duv.length?pct(duv.filter(r=>r.ok).length,duv.length)+"%":"–"}</b>de acerto quando fica em dúvida entre 2</div></div>
 <h3 style="font-size:20px">Onde você cai: armadilhas</h3>
 ${Object.keys(TRAP).map(k=>`<div class="ax"><span>${esc(TRAP[k].n)}</span><div class="bar"><i class="p" style="width:${pct(traps[k]||0,maxT)}%"></i></div><span>${traps[k]||0}</span></div>`).join("")}
 ${Object.keys(traps).length?(()=>{const k=Object.entries(traps).sort((a,b)=>b[1]-a[1])[0][0];return `<div class="warn" style="margin-top:12px"><b>Seu padrão principal: ${esc(TRAP[k].n)}.</b> ${esc(TRAP[k].d)} <br>${esc(TRAP[k].tip)}</div>`})():""}
 <h3 style="font-size:20px;margin-top:22px">Acerto por eixo</h3><p class="note">Entre parênteses, sua nota de autoestudo.</p>
 ${Object.keys(AX).map(k=>{const h=R.filter(r=>r.ax===k);return `<div class="ax"><span>${esc(AX[k].n)}</span><div class="bar"><i style="width:${pct(h.filter(r=>r.ok).length,h.length)}%"></i></div><span>${h.length?pct(h.filter(r=>r.ok).length,h.length)+"%":"–"}</span></div>`}).join("")}
 <h3 style="font-size:20px;margin-top:22px">Assuntos fracos (abaixo de 70%)</h3>
 ${weak.length?`<div class="row">${weak.map(([t,a])=>`<button class="btn alt" data-act="start" data-mode="topics" data-t="${t}">${esc(TOP[t])} · ${pct(a.ok,a.n)}%</button>${RES[t]?`<button class="btn alt sm" data-act="goresumo" data-t="${t}">Resumo</button>`:""}`).join("")}</div>`:`<p class="note">Nenhum por enquanto (precisa de pelo menos 2 respostas no assunto).</p>`}
 <div class="row" style="margin:22px 0 6px;justify-content:space-between"><h3 style="font-size:20px">Questões que você errou</h3><button class="btn" data-act="start" data-mode="review" ${dueReview().length?"":"disabled"}>Refazer erros (${dueReview().length})</button></div>
 ${lastWrong.map(errDetail).join("")}`}
function vTecnica(){return `${ph('Como fugir da "quase certa"',"",  "var(--c-lemon)","lampada")}
 <p>As questões seguem o formato da prova do ${esc(M.formatoProva||"módulo anterior")}: um caso para analisar, cinco alternativas com a mesma estrutura e tamanho parecido, e quatro tipos de pergunta ("Determine…", "é correto afirmar que…", asserção-razão e "É correto o que se afirma em"). O tamanho da alternativa não entrega a resposta, então a única pista é o conteúdo. Quem estudou costuma errar não por não saber, e sim porque a alternativa errada usa as palavras certas. A plataforma treina estes passos em toda questão:</p>
 <ol><li><b>Responda antes de olhar.</b> Com as alternativas cobertas, diga a resposta em uma frase. Depois procure a alternativa que diz isso, e não a que "soa" melhor.</li>
 <li><b>Sublinhe o que é pedido.</b> Definição? Exemplo? Consequência? Qual camada, etapa ou dashboard? Meia-verdade e fora de contexto caem aqui.</li>
 <li><b>Risque com motivo.</b> Para cada alternativa riscada, nomeie a armadilha (vizinho, inversão, generalização...). Se não conseguir nomear, não risque ainda.</li>
 <li><b>Duas finalistas: ache a palavra que muda.</b> As alternativas costumam repetir a mesma frase e trocar um trecho. Compare as finalistas, ache o trecho diferente e teste só ele contra o enunciado.</li>
 <li><b>Asserção-razão: três perguntas em ordem.</b> A I é verdadeira? A II é verdadeira? A II explica a I? Só a terceira pergunta separa as duas primeiras alternativas.</li>
 <li><b>Marque sua certeza.</b> Errar com "tenho certeza" mostra um conceito trocado na cabeça. Esses vão primeiro na revisão.</li></ol>
 <h3 style="font-size:20px;margin-top:20px">As cinco armadilhas</h3>
 ${Object.values(TRAP).map(t=>`<div class="trap"><h3>${esc(t.n)}</h3><p style="margin:4px 0">${esc(t.d)}</p><p class="note" style="margin:0">${esc(t.tip)}</p></div>`).join("")}
 ${M.notaIntercalado?`<h3 style="font-size:20px;margin-top:20px">Por que intercalado</h3><p>${esc(M.notaIntercalado)}</p>`:""}
 <h3 style="font-size:20px;margin-top:20px">Estude em blocos</h3><p>Alterne ${pomoCfg().foco} minutos de foco com pausas curtas. O mesmo cronômetro fica no botão flutuante, em qualquer aba.</p><p><button class="btn alt" data-act="pomoopen" type="button">Abrir o pomodoro</button></p>`}

/* ---------- resumos ---------- */
const STS={confuso:"Ainda confuso",quase:"Quase lá",domino:"Domino"};
function resTopics(){return Object.keys(TOP).filter(t=>RES[t])}
function resList(){const ts=resTopics().filter(t=>(resFilt==="all"||t.split("-")[0]===resFilt)&&(!resQ||norm(TOP[t]+" "+JSON.stringify(RES[t])).includes(norm(resQ))));
 if(!ts.length)return `<p class="note">Nenhum assunto encontrado${resQ?` para "${esc(resQ)}"`:""}.</p>`;
 return ts.map(t=>{const r=RES[t];const a=topicAcc(t);const st=RS[t]&&RS[t].st;const open=resOpen===t;
  return `<section class="rt ${open?"open":""}" id="rt-${t}"><button class="rh" data-act="ropen" data-t="${t}" aria-expanded="${open}"><span class="rti"><b>${esc(TOP[t])}</b><span class="note">${esc(AX[t.split("-")[0]].n)}${a.n?` · ${pct(a.ok,a.n)}% de acerto`:""}</span></span><span class="st-pill ${st||"novo"}">${st?STS[st]:"Não revisado"}</span><svg class="chev" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
  ${open?resBody(t,r):""}</section>`}).join("")}
function resBody(t,r){const all=r.conceitos.every((_,i)=>flipped.has(t+":c"+i));
 return `<div class="rb2"><p class="ideia">${esc(r.ideia)}</p>
 <div class="rsec"><div class="row" style="justify-content:space-between"><h3>Conceitos</h3><button class="btn alt sm" data-act="flipall" data-t="${t}">${all?"Esconder todos":"Mostrar todos"}</button></div>
 <p class="note">Explique o termo em voz alta e só então toque no cartão para conferir.</p>
 <div class="fcs">${r.conceitos.map(([k,v],i)=>{const f=flipped.has(t+":c"+i);return `<button class="fc ${f?"on":""}" data-act="flip" data-k="${t}:c${i}" aria-expanded="${f}"><b>${esc(k)}</b>${f?`<span>${esc(v)}</span>`:`<span class="note">Toque para conferir</span>`}</button>`}).join("")}</div></div>
 ${r.formulas&&r.formulas.length?`<div class="rsec"><h3>Fórmulas</h3><div class="fms">${r.formulas.map(([n,f])=>`<div class="fm"><span class="note">${esc(n)}</span><code>${esc(f)}</code></div>`).join("")}</div></div>`:""}
 ${r.confunda&&r.confunda.length?`<div class="rsec"><h3>Não confunda</h3>${r.confunda.map(([a,b,d])=>`<div class="cf"><div class="cfh"><span>${esc(a)}</span><i>×</i><span>${esc(b)}</span></div><p>${esc(d)}</p></div>`).join("")}</div>`:""}
 ${r.teste&&r.teste.length?`<div class="rsec"><h3>Teste rápido</h3>${r.teste.map(([p,a],i)=>{const f=flipped.has(t+":q"+i);return `<div class="qa"><p>${esc(p)}</p>${f?`<p class="ans">${esc(a)}</p>`:`<button class="btn alt sm" data-act="flip" data-k="${t}:q${i}">Ver resposta</button>`}</div>`}).join("")}</div>`:""}
 <div class="rsec rfoot"><div><h3>Como você está neste assunto?</h3><div class="conf" role="group" aria-label="Como você está">${Object.entries(STS).map(([k,v])=>`<button data-act="rst" data-t="${t}" data-v="${k}" aria-pressed="${RS[t]&&RS[t].st===k}">${v}</button>`).join("")}</div><p class="note" style="margin:0">"Ainda confuso" faz as questões desse assunto aparecerem mais nos simulados.</p></div>
 <button class="btn" data-act="start" data-mode="topics" data-t="${t}">Treinar ${miniN([t])} questões</button></div></div>`}
function vResumos(){const ts=resTopics();const dom=ts.filter(t=>RS[t]&&RS[t].st==="domino").length;const seen=ts.filter(t=>RS[t]).length;
 return `${ph("Resumos","Os assuntos da prova em cartões para revisar ativamente.","var(--c-icy)","livro")}
 <div class="stat"><div><b>${seen}</b>de ${ts.length} assuntos revisados</div><div><b>${dom}</b>que você domina</div><div><b>${ts.filter(t=>RS[t]&&RS[t].st==="confuso").length}</b>ainda confusos</div></div>
 <div class="rtools"><div class="chipsf" role="group" aria-label="Filtrar por eixo"><button data-act="rfilt" data-e="all" aria-pressed="${resFilt==="all"}">Todos</button>${Object.keys(AX).map(k=>`<button data-act="rfilt" data-e="${k}" aria-pressed="${resFilt===k}">${esc(AX[k].n)}</button>`).join("")}</div>
 <label class="search"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 16l4.5 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><input id="rq" type="search" placeholder="Buscar termo (ex.: watermark)" value="${esc(resQ)}" aria-label="Buscar nos resumos"></label></div>
 <div id="rlist">${resList()}</div>`}
function setRS(t,v){RS[t]={st:v,ts:Date.now()};lsSet(K("resumos"),RS);cloudSet("resumos",t,{t,st:v,ts:RS[t].ts})}

/* ---------- ajustes ---------- */
function themeNow(){const t=document.documentElement.dataset.theme;if(t)return t;return matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}
function setTheme(t){if(t==="auto")delete document.documentElement.dataset.theme;else document.documentElement.dataset.theme=t;lsSet("tema",t);paintThemeBtn()}
function paintThemeBtn(){const b=$("#themeBtn");if(!b)return;const dark=themeNow()==="dark";b.setAttribute("aria-label",dark?"Mudar para o tema claro":"Mudar para o tema escuro");b.title=b.getAttribute("aria-label");
 b.innerHTML=dark?'<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="4.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>':'<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>'}
function syncHtml(){const code=lsGet("sync-code","");const pf=PERFIL||{};
 if(code){const shown=lsGet("codigo-ver",false);
  return `<p class="note" style="margin-top:0">${pf.nome?`Conectado como <b>${esc(pf.nome)}</b>. `:"Conectado. "}${sync==="remote"?"Respostas, resumos marcados e pomodoros vão para o banco do site e voltam em qualquer aparelho com o seu código.":sync==="erro"?"O último envio falhou. O progresso continua guardado neste navegador.":"Conectando ao banco…"}</p>
  <p class="note">Seu código: <b id="meuCodigo" style="font-family:monospace;letter-spacing:.5px">${shown?esc(code):"••••-••••-••••-••••"}</b> <button class="btn alt sm" data-act="vercodigo" type="button">${shown?"Esconder":"Mostrar"}</button> <button class="btn alt sm" data-act="copiarcodigo" type="button">Copiar</button></p>
  <button class="btn alt sm" data-act="syncoff">Sair deste aparelho</button><p class="note" id="syncMsg" role="status"></p>`}
 return `<p class="note" style="margin-top:0">Crie seu cadastro para guardar o progresso na nuvem e ver o mesmo plano no celular e no computador. Você recebe um código pessoal; guarde-o, ele é a sua chave. Só o seu nome e o seu progresso ficam no banco.</p>
 <div class="row"><input type="text" id="regNome" maxlength="30" autocomplete="given-name" aria-label="Seu nome" placeholder="Como quer ser chamada(o)?" style="flex:1;min-width:180px"><button class="btn sm" data-act="registrar">Criar meu cadastro</button></div>
 <p class="note" style="margin-top:14px">Já tem um código? Digite aqui (ele fica só neste aparelho).</p>
 <div class="row"><input type="password" id="syncCode" autocomplete="off" aria-label="Código pessoal" placeholder="XXXX-XXXX-XXXX-XXXX" style="flex:1;min-width:180px"><button class="btn alt sm" data-act="syncon">Entrar</button></div><p class="note" id="syncMsg" role="status"></p>`}
function vAjustes(){const t=lsGet("tema","auto");const c=pomoCfg();
 return `${ph("Ajustes","Tema, pomodoro, agenda e módulo.","var(--c-bear)","lua")}
 <div class="set"><h3>Tema</h3><div class="seg" role="group" aria-label="Tema">${[["auto","Automático","segue o sistema"],["light","Claro","céu de dia"],["dark","Escuro","céu de noite"]].map(([k,n,d])=>`<button data-act="theme" data-v="${k}" aria-pressed="${t===k}"><b>${n}</b><span>${d}</span></button>`).join("")}</div></div>
 <div class="set"><h3>Pomodoro</h3><div class="nums">
 ${[["foco","Foco",5,90],["pausa","Pausa curta",1,30],["longa","Pausa longa",5,60],["ciclo","Pausa longa a cada",2,8]].map(([k,n,mi,ma])=>`<label><span>${n}</span><span class="numw"><input type="number" min="${mi}" max="${ma}" data-pc="${k}" value="${c[k]}"${P.run?" disabled":""}><em>${k==="ciclo"?"focos":"min"}</em></span></label>`).join("")}</div>
 <label class="row" style="margin-top:10px"><input type="checkbox" id="pomoSom" ${c.som?"checked":""}${P.run?" disabled":""} style="width:22px;height:22px"> Tocar um sino quando o tempo acabar</label>${P.run?`<p class="note" role="status">O pomodoro está rodando. Pause-o para mudar estas opções.</p>`:""}</div>
 <div class="set"><h3>Animação do pomodoro</h3><div class="seg" role="group" aria-label="Animação do pomodoro">${Object.entries(PomoCena.KINDS).map(([k,n])=>`<button data-act="pomoanim" data-v="${k}" aria-pressed="${PomoCena.kind(c.anim)===k}"${P.run?" disabled":""}><b>${n}</b><span>${PomoCena.DESC[k]}</span></button>`).join("")}</div></div>
 <div class="set"><h3>Simulado completo</h3>${M.duracaoCompleto!=null?`<p class="note">Este módulo define o limite: ${+M.duracaoCompleto>0?M.duracaoCompleto+" minutos":"sem limite"}.</p>`:`<div class="nums"><label><span>Limite de tempo</span><span class="numw"><input type="number" min="0" max="240" id="fullMin" value="${lsGet("full-min",90)}"><em>min</em></span></label></div><p class="note">0 = sem limite. Ao acabar o tempo, o simulado é encerrado e só valem as questões já respondidas. Ajuste para a duração real da sua prova.</p>`}</div>
 <div class="set"><h3>Agenda</h3>${calBar()}<p class="note">A página lê os eventos da semana da prova para mostrar o que já está marcado, avisar quando algo choca com um bloco de estudo e criar o evento quando você toca em "Pôr na agenda". Ela nunca apaga nem altera eventos.</p>${IN_CLAUDE?"":`<p class="note" style="margin-top:12px">Fora do Claude, a agenda usa o login do Google direto no seu navegador. O acesso dura cerca de 1 hora, fica só na memória da página e nunca passa pelo servidor do site. Pede-se só leitura; a permissão para criar eventos só aparece quando você toca em "Pôr na agenda".</p>
 <div class="row" style="flex-wrap:wrap;gap:8px;align-items:flex-end"><label style="flex:1;min-width:220px"><span class="note" style="display:block">ID de cliente do Google (público, não é senha)</span><input type="text" id="gcalId" value="${esc(GCAL.id())}" placeholder="123456-abc.apps.googleusercontent.com" autocomplete="off" spellcheck="false" style="width:100%"></label>
 <button class="btn alt sm" type="button" data-act="gsave">Salvar ID</button>${mcp===directCal?`<button class="btn alt sm" type="button" data-act="gdisc">Desconectar</button>`:""}</div>
 <p class="note" id="gcalMsg" role="status"></p><p class="note">Passo a passo para criar o ID: <code>docs/CONECTAR-GOOGLE-AGENDA.md</code>.</p>`}</div>
 ${window.claude?"":`<div class="set"><h3>Banco de dados</h3>${syncHtml()}</div>`}
 <div class="set"><h3>Módulo</h3><label class="row"><select id="modSel" aria-label="Módulo">${CATALOGO.map(m=>`<option value="${esc(m.id)}" ${m.id===M.id?"selected":""}>${esc(m.nome)}</option>`).join("")}</select></label>
 <p class="note">Cada módulo tem seus assuntos, questões, resumos e cronograma num arquivo próprio, e o seu progresso fica separado por módulo.</p>
 <div class="row" style="margin-top:12px;flex-wrap:wrap;gap:8px"><label class="btn sm" for="modImp">Importar módulo (JSON)</label><input type="file" id="modImp" accept="application/json,.json" class="sr"><button class="btn sm" data-act="modtpl" type="button">Baixar modelo</button>${M.importado?`<button class="btn sm" data-act="modrm" type="button">Remover este módulo</button>`:""}</div>
 <p class="note">Um módulo importado fica só neste navegador. Para ele aparecer em todos os aparelhos, salve o arquivo em <code>modulos/</code> no repositório. O formato e um prompt para gerar o módulo com IA estão em <code>docs/COMO-CRIAR-MODULO.md</code>.</p>${modMsg?`<p class="warn" role="status">${esc(modMsg)}</p>`:""}</div>`}
/* ---------- importar módulo ---------- */
let modMsg=lsGet("modulo-msg","");if(modMsg)localStorage.removeItem("modulo-msg");
function modCheck(m){if(!m||typeof m!=="object"||Array.isArray(m))return"O arquivo não tem um módulo.";
 if(typeof m.id!=="string"||!/^[a-z0-9-]{1,40}$/.test(m.id))return"O campo id precisa ter só letras minúsculas, números e hífen.";
 for(const k of["nome","titulo"])if(typeof m[k]!=="string"||!m[k])return`Falta o campo ${k}.`;
 if(!m.prova||isNaN(new Date(m.prova)))return"O campo prova precisa ser uma data (ex.: 2027-04-16T14:00:00-03:00).";
 if(!m.eixos||typeof m.eixos!=="object"||!Object.keys(m.eixos).length)return"Falta o campo eixos.";
 if(!m.topicos||typeof m.topicos!=="object"||!Object.keys(m.topicos).length)return"Falta o campo topicos.";
 if(!Array.isArray(m.questoes)||!m.questoes.length)return"Falta a lista de questoes.";
 for(const q of m.questoes){if(!q||typeof q.id!=="string"||typeof q.q!=="string"||!m.topicos[q.t]||!Array.isArray(q.o)||q.o.length<2)return`A questão ${q&&q.id||"?"} está incompleta ou usa um assunto que não existe em topicos.`;
  if(q.o.filter(o=>Array.isArray(o)&&o[1]==="ok").length!==1)return`A questão ${q.id} precisa de exatamente uma alternativa "ok".`;
  if(!q.o.every(o=>Array.isArray(o)&&typeof o[0]==="string"&&typeof o[2]==="string"&&["ok","viz","par","inv","abs","ctx"].includes(o[1])))return`A questão ${q.id} tem uma alternativa com tipo inválido ou sem explicação (cada alternativa é [texto, tipo, explicação]; tipos: ok, viz, par, inv, abs ou ctx).`}
 for(const k of Object.keys(m.topicos))if(!m.eixos[k.split("-")[0]])return`O assunto ${k} começa com um eixo que não existe em eixos.`;
 if(m.dias!=null){if(!Array.isArray(m.dias))return"O campo dias precisa ser uma lista.";for(const d of m.dias){if(!d||typeof d.d!=="string"||!/^\d{4}-\d\d-\d\d$/.test(d.d)||typeof d.l!=="string"||typeof d.dd!=="string"||!Array.isArray(d.b))return"Cada dia de dias precisa de d (AAAA-MM-DD), l, dd e uma lista b de blocos.";for(const b of d.b)if(!Array.isArray(b)||b.length<3||b.slice(0,3).some(x=>typeof x!=="string")||(b[4]!=null&&!Array.isArray(b[4])))return`Um bloco do dia ${d.d} está incompleto: use [horário, tipo, título, descrição, assuntos].`}}
 if(m.resumos!=null&&(typeof m.resumos!=="object"||Array.isArray(m.resumos)))return"O campo resumos precisa ser um objeto com um resumo por assunto.";
 if(m.discursivas!=null){if(!Array.isArray(m.discursivas))return"O campo discursivas precisa ser uma lista.";for(const d of m.discursivas){if(!d||typeof d.id!=="string"||typeof d.q!=="string"||typeof d.modelo!=="string"||!m.topicos[d.t]||!Array.isArray(d.criterios)||!d.criterios.length||!d.criterios.every(c=>typeof c==="string"))return`A discursiva ${d&&d.id||"?"} precisa de id, t (assunto que existe em topicos), q, modelo e criterios (lista de textos).`}}
 if(MODS[m.id]&&!MODS[m.id].importado)return`Já existe um módulo do site com o id "${m.id}". Troque o id no arquivo.`;
 return""}
function modImport(file){const fr=new FileReader();fr.onload=()=>{let m;try{m=JSON.parse(fr.result)}catch(e){modMsg="Esse arquivo não é um JSON válido.";render();return}
 const err=modCheck(m);if(err){modMsg=err;render();return}
 const ks=Object.keys(m.eixos);const sum=ks.reduce((a,k)=>a+(+m.eixos[k].w||0),0);ks.forEach(k=>{m.eixos[k].n=String(m.eixos[k].n||k);m.eixos[k].w=sum>0?(+m.eixos[k].w||0)/sum:1/ks.length});
 if(!Array.isArray(m.dias))m.dias=[];if(!m.resumos||typeof m.resumos!=="object")m.resumos={};
 const L=lsGet("modulos-importados",[]).filter(x=>x&&x.id!==m.id);L.push(m);
 try{localStorage.setItem("modulos-importados",JSON.stringify(L))}catch(e){modMsg="Não consegui salvar o módulo neste navegador (o arquivo pode ser grande demais).";render();return}
 lsSet("modulo-ativo",m.id);lsSet("modulo-msg",`Módulo "${m.nome}" importado com ${m.questoes.length} questões.`);location.hash="ajustes";location.reload()};fr.readAsText(file)}
function modTemplate(){const blob=new Blob([MOD_TEMPLATE],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="modelo-modulo.json";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
const MOD_TEMPLATE=JSON.stringify({id:"m9",nome:"Módulo 9",titulo:"Módulo 9: plano e simulados",subtitulo:"Prova na sexta, 16/04, às 14h.",prova:"2027-04-16T14:00:00-03:00",
 eixos:{mat:{n:"Matemática",w:.6},ux:{n:"User Experience",w:.4}},topicos:{"mat-exemplo":"Assunto de exemplo de Matemática","ux-exemplo":"Assunto de exemplo de UX"},
 dias:[{d:"2027-04-12",l:"Seg",dd:"12/04",b:[["09:00–10:00","estudo","Matemática: assunto de exemplo","O que ler ou assistir.",["mat-exemplo"]],["10:00–10:20","simulado","Mini-simulado","",["mat-exemplo"]]]}],
 questoes:[{id:"m9-001",t:"mat-exemplo",q:"Enunciado da questão?",o:[["Alternativa correta.","ok","Por que está certa."],["Definição certa de outro conceito parecido.","viz","Qual conceito vizinho ela descreve."],["Frase verdadeira, mas incompleta.","par","O que falta."],["Ordem ou causa trocada.","inv","O que foi invertido."],["Exagero com sempre ou nunca.","abs","O contraexemplo."]]}],
 resumos:{"mat-exemplo":{ideia:"A ideia central do assunto em uma frase.",conceitos:[["Conceito","Explicação curta."]],formulas:[["Nome","fórmula"]],confunda:[["Termo A","Termo B","Qual a diferença."]],teste:[["Pergunta rápida?","Resposta."]]}}},null,1);

/* ---------- pomodoro ---------- */
const PH={foco:"Foco",pausa:"Pausa",longa:"Pausa longa"};
function pomoCfg(){return Object.assign({foco:25,pausa:5,longa:15,ciclo:4,som:true,anim:"ursinho"},lsGet("pomo-cfg",{}))}
function pomoLog(){return lsGet(K("pomolog"),{})}
let P=lsGet("pomo",null);
if(!P||!PH[P.ph])P={ph:"foco",run:false,end:0,left:pomoCfg().foco*6e4,done:0};
const pSave=()=>lsSet("pomo",P);
const pLeft=()=>P.run?Math.max(0,P.end-Date.now()):P.left;
let actx=null;
function chime(){if(!pomoCfg().som)return;try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();[659,784,1047].forEach((f,i)=>{const o=actx.createOscillator(),g=actx.createGain();o.type="sine";o.frequency.value=f;const t=actx.currentTime+i*.22;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.22,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+.6);o.connect(g).connect(actx.destination);o.start(t);o.stop(t+.65)})}catch(e){}}
function pomoStart(){try{actx=actx||new (window.AudioContext||window.webkitAudioContext)()}catch(e){}P.end=Date.now()+P.left;P.run=true;pSave();paintPomo();rerenderLock()}
function pomoPause(){P.left=pLeft();P.run=false;pSave();paintPomo();rerenderLock()}
function rerenderLock(){if((location.hash.slice(1)||"hoje")==="ajustes")render()}
function pomoSet(ph){P={ph,run:false,end:0,left:pomoCfg()[ph]*6e4,done:P.done};pSave();paintPomo();rerenderLock()}
function pomoFinish(skip){const c=pomoCfg();let msg;
 if(P.ph==="foco"){if(!skip){const L=pomoLog();const d=todayStr();L[d]=L[d]||{n:0,min:0};L[d].n++;L[d].min+=c.foco;lsSet(K("pomolog"),L);cloudSet("pomodoros",d,{d,n:L[d].n,min:L[d].min})}
  P.done=(P.done||0)+1;const nx=P.done%c.ciclo===0?"longa":"pausa";msg=skip?"Foco pulado.":`Foco concluído! Hora da ${PH[nx].toLowerCase()}.`;P={ph:nx,run:false,end:0,left:c[nx]*6e4,done:P.done}}
 else{msg=skip?"Pausa pulada.":"Pausa acabou. Bora para mais um foco?";P={ph:"foco",run:false,end:0,left:c.foco*6e4,done:P.done}}
 pSave();if(!skip)chime();const live=$("#pomoLive");if(live)live.textContent=msg;$("#pomoMsg")&&($("#pomoMsg").textContent=msg);
 if(!skip){$("#pomo").classList.add("ding");setTimeout(()=>$("#pomo").classList.remove("ding"),2400)}
 paintPomo();if(["hoje","ajustes"].includes(location.hash.slice(1)||"hoje"))render()}
function paintPomo(){const l=pLeft();const mm=Math.floor(l/6e4),ss=Math.floor(l%6e4/1e3);const txt=pad(mm)+":"+pad(ss);
 const c=pomoCfg();const tot=c[P.ph]*6e4;
 $("#pomoT").textContent=txt;$("#pomoPh").textContent=PH[P.ph];$("#pomo").dataset.ph=P.ph;$("#pomo").classList.toggle("run",P.run);
 const big=$("#pomoBig");if(big){big.textContent=txt;$("#pomoBar").style.width=(100-pct(l,tot))+"%";
  const st=$("#pomoStage");if(st)PomoCena.paint(st,tot?1-l/tot:0);
  $("#pomoGo").textContent=P.run?"Pausar":(l<tot?"Continuar":"Começar");
  document.querySelectorAll("[data-pph]").forEach(b=>{b.setAttribute("aria-pressed",b.dataset.pph===P.ph);b.disabled=P.run});
  const L=pomoLog()[todayStr()]||{n:0,min:0};$("#pomoDots").innerHTML=Array.from({length:c.ciclo},(_,i)=>`<i class="${i<(P.done%c.ciclo)?"on":""}"></i>`).join("")+`<span class="note">Hoje: ${L.n} ${L.n===1?"pomodoro":"pomodoros"} · ${L.min} min de foco</span>`}
 document.title=P.run?`${txt} · ${PH[P.ph]} — ${BASE_TITLE}`:BASE_TITLE}
function buildPomo(){$("#pomoPanel").innerHTML=`<div class="pp-head">${bear("var(--c-pink)","relogio","mini")}<div><h3>Pomodoro</h3><p class="note">${pomoCfg().foco} min de foco, ${pomoCfg().pausa} de pausa.</p></div><button class="pp-x" data-pact="close" aria-label="Fechar pomodoro"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button></div>
 <div class="seg sm" role="group" aria-label="Fase">${Object.entries(PH).map(([k,v])=>`<button data-pph="${k}" aria-pressed="${P.ph===k}"${P.run?" disabled":""}>${v}</button>`).join("")}</div>
 ${PomoCena.html(pomoCfg().anim)}<div class="pp-big" id="pomoBig" aria-hidden="true"></div><div class="pp-bar"><i id="pomoBar"></i></div>
 <div class="row" style="justify-content:center"><button class="btn" id="pomoGo" data-pact="go"></button><button class="btn alt" data-pact="reset">Zerar</button><button class="btn alt" data-pact="skip">Pular</button></div>
 <div class="pp-dots" id="pomoDots"></div><p class="note" id="pomoMsg" style="text-align:center;margin:6px 0 0"></p>`;paintPomo()}
$("#pomoBtn").addEventListener("click",()=>{const p=$("#pomoPanel");const open=p.hidden;p.hidden=!open;$("#pomoBtn").setAttribute("aria-expanded",open);if(open){buildPomo();$("#pomoGo").focus()}});
$("#pomoPanel").addEventListener("click",e=>{const b=e.target.closest("[data-pact],[data-pph]");if(!b)return;
 if(b.dataset.pph){if(!P.run)pomoSet(b.dataset.pph);return}
 const a=b.dataset.pact;if(a==="go")P.run?pomoPause():pomoStart();else if(a==="reset")pomoSet(P.ph);else if(a==="skip")pomoFinish(true);else if(a==="close"){$("#pomoPanel").hidden=true;$("#pomoBtn").setAttribute("aria-expanded","false");$("#pomoBtn").focus()}});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("#pomoPanel").hidden){$("#pomoPanel").hidden=true;$("#pomoBtn").setAttribute("aria-expanded","false");$("#pomoBtn").focus()}});
setInterval(()=>{if(P.run&&pLeft()<=0)pomoFinish(false);else if(P.run)paintPomo();if(S&&S.limit&&!S.finished&&Date.now()-S.start>=S.limit){S.finished=true;S.timeout=true;render();return}const c=$("#clock");if(c&&S)c.textContent=S.limit?"restam "+fmtT(Math.max(0,S.limit-(Date.now()-S.start))):fmtT(Date.now()-S.start)},500);

/* ---------- roteamento e eventos ---------- */
function render(){const h=location.hash.slice(1)||"hoje";
 {const ok=[...document.querySelectorAll("#tabs a")].map(a=>a.getAttribute("href").slice(1));const cur=ok.includes(h)?h:"hoje";document.querySelectorAll("#tabs a").forEach(a=>a.setAttribute("aria-current",a.getAttribute("href")==="#"+cur?"page":"false"))}
 {const tb=$("#tabs"),c=tb&&tb.querySelector("[aria-current=page]");if(c){const r=c.getBoundingClientRect(),t=tb.getBoundingClientRect();tb.scrollLeft+=r.left-t.left-(t.width-r.width)/2}}
 if(h==="simulado")app.innerHTML=S?(S.finished?vResult():(S.inDisc?vDisc():vQuestion())):vModes();
 else if(h==="cronograma")app.innerHTML=vCron();
 else if(h==="resumos"){const y=window.scrollY;const foc=document.activeElement&&document.activeElement.id==="rq";app.innerHTML=vResumos();if(foc){const i=$("#rq");i.focus();i.setSelectionRange(i.value.length,i.value.length)}window.scrollTo(0,y)}
 else if(h==="erros")app.innerHTML=vErros();
 else if(h==="tecnica")app.innerHTML=vTecnica();
 else if(h==="ajustes")app.innerHTML=vAjustes();
 else app.innerHTML=vHoje();
 paintSync()}
app.addEventListener("click",e=>{const b=e.target.closest("[data-act]");if(!b||b.disabled)return;const a=b.dataset.act;
 if(a==="start"){if(b.dataset.mode==="full"&&!confirm("Começar o simulado completo ("+fullDesc()+")? A correção só aparece no final e o tempo corre sem pausa"+(fullLimit()?" (limite de "+Math.round(fullLimit()/60000)+" min; ao acabar, o simulado é encerrado).":".")))return;startSession(b.dataset.mode,b.dataset.t||"");}
 else if(a==="day"){selDay=b.dataset.d;render()}
 else if(a==="reveal"){U.rev=true;render()}
 else if(a==="sel"){U.sel=+b.dataset.i;U.struck.delete(U.sel);render()}
 else if(a==="strike"){const i=+b.dataset.i;U.struck.has(i)?U.struck.delete(i):U.struck.add(i);if(U.sel===i)U.sel=null;render()}
 else if(a==="conf"){U.conf=b.dataset.c;render()}
 else if(a==="confirm")confirmAns();
 else if(a==="next")nextQ();
 else if(a==="discnext"){const ta=$("#discTxt");if(ta)saveDiscText(ta);if(S.di>=S.disc.length-1){S.finished=true;S.inDisc=false}else{S.di++}render();window.scrollTo({top:0})}
 else if(a==="quit"){if(inProgress()&&!confirm("Sair do simulado? As respostas já confirmadas ficam salvas."))return;S=null;render()}
 else if(a==="ropen"){const t=b.dataset.t;resOpen=resOpen===t?null:t;$("#rlist").innerHTML=resList();const el=$("#rt-"+t);if(el&&resOpen)el.scrollIntoView({block:"nearest"});const nb=document.querySelector(`[data-act="ropen"][data-t="${t}"]`);nb&&nb.focus()}
 else if(a==="flip"){const k=b.dataset.k;flipped.has(k)?flipped.delete(k):flipped.add(k);$("#rlist").innerHTML=resList();const nb=document.querySelector(`[data-k="${k}"]`);nb&&nb.focus()}
 else if(a==="flipall"){const t=b.dataset.t;const ks=RES[t].conceitos.map((_,i)=>t+":c"+i);const all=ks.every(k=>flipped.has(k));ks.forEach(k=>all?flipped.delete(k):flipped.add(k));$("#rlist").innerHTML=resList()}
 else if(a==="rst"){setRS(b.dataset.t,b.dataset.v);render()}
 else if(a==="rfilt"){resFilt=b.dataset.e;render()}
 else if(a==="goresumo"){resOpen=b.dataset.t;resFilt="all";resQ="";S=null;location.hash="resumos";setTimeout(()=>{const el=$("#rt-"+resOpen);el&&el.scrollIntoView({block:"start"})},30)}
 else if(a==="pomoanim"){if(P.run)return;const c=pomoCfg();c.anim=PomoCena.kind(b.dataset.v);lsSet("pomo-cfg",c);render();if(!$("#pomoPanel").hidden)buildPomo()}
 else if(a==="theme"){setTheme(b.dataset.v);render()}
 else if(a==="syncon"){const v=($("#syncCode").value||"").trim();const m=$("#syncMsg");if(!v){m.textContent="Digite o código.";return}b.disabled=true;m.textContent="Conferindo…";syncPing(v).then(r=>{b.disabled=false;const st=pingSt(r);
  if(st==="ok"){lsSet("sync-code",v);lsSet("perfil",{nome:r.nome||"",owner:!!r.owner});location.reload()}
  else m.textContent=st==="codigo"?"Código errado. Confira e tente de novo.":st==="desligado"?"O código está certo, mas o banco ainda não foi ligado na Vercel.":"Não consegui falar com o servidor agora. Tente de novo em instantes."})}
 else if(a==="registrar"){const nome=(($("#regNome")||{}).value||"").trim();const m=$("#syncMsg");b.disabled=true;m.textContent="Criando seu cadastro…";registrar(nome).then(r=>{b.disabled=false;
  if(r.code){lsSet("sync-code",r.code);lsSet("perfil",{nome:r.nome,owner:false});lsSet("codigo-aviso",true);location.reload()}else m.textContent=r.erro})}
 else if(a==="vercodigo"){lsSet("codigo-ver",!lsGet("codigo-ver",false));render()}
 else if(a==="copiarcodigo"){const c=lsGet("sync-code","");const m=$("#syncMsg");(navigator.clipboard?navigator.clipboard.writeText(c):Promise.reject()).then(()=>{if(m)m.textContent="Código copiado."},()=>{lsSet("codigo-ver",true);render();const m2=$("#syncMsg");if(m2)m2.textContent="Não consegui copiar sozinho. Selecione o código e copie."})}
 else if(a==="fechaaviso"){localStorage.removeItem("codigo-aviso");render()}
 else if(a==="syncoff"){if(!confirm("Sair deste aparelho? O progresso fica guardado no banco e volta quando você digitar o seu código. Anote o código antes de sair."))return;["sync-code","perfil","codigo-aviso","codigo-ver"].forEach(k=>localStorage.removeItem(k));location.reload()}
 else if(a==="planh"){const h=Math.min(6,Math.max(1,+b.dataset.h||3));lsSet(M.id+"-plano-h",h);location.reload()}
 else if(a==="calask")calAsk();
 else if(a==="gconnect")gcalConnect();
 else if(a==="gdisc")gcalDisconnect();
 else if(a==="gsave"){const v=($("#gcalId").value||"").trim();const m=$("#gcalMsg");if(v&&!GCAL_ID_RE.test(v)){m.textContent="Esse ID não parece válido: ele termina em .apps.googleusercontent.com.";return}lsSet("gcal-client-id",v);const msg=v?"ID salvo neste navegador.":"ID removido.";if(v)gcalPreload();calRefresh();const m2=$("#gcalMsg");if(m2)m2.textContent=msg}
 else if(a==="pomoopen"){if($("#pomoPanel").hidden)$("#pomoBtn").click();else $("#pomoGo").focus()}
 else if(a==="modtpl")modTemplate();
 else if(a==="modrm"){if(confirm(`Remover o ${M.nome} deste navegador? As respostas dele continuam guardadas, caso você importe de novo.`)){lsSet("modulos-importados",lsGet("modulos-importados",[]).filter(x=>x&&x.id!==M.id));localStorage.removeItem("modulo-ativo");location.hash="ajustes";location.reload()}}
 else if(a==="caladd")calAdd(b.dataset.d,+b.dataset.i)});
function saveDiscText(ta){const id=ta.dataset.d;S.dans[id]=Object.assign(S.dans[id]||{},{text:ta.value});if(ta.value.trim()){const L=discLog();L[id]=Object.assign(L[id]||{},{ts:Date.now(),text:ta.value.slice(0,4000)});lsSet(K("disc"),L)}}
app.addEventListener("input",e=>{if(e.target.id==="rq"){resQ=e.target.value;$("#rlist").innerHTML=resList()}else if(e.target.id==="discTxt"&&S&&S.inDisc)saveDiscText(e.target)});
app.addEventListener("change",e=>{const t=e.target;
 if(t.dataset&&t.dataset.dc){const id=t.dataset.dc,i=+t.dataset.i,L=discLog();const cur=new Set((L[id]&&L[id].got)||[]);t.checked?cur.add(i):cur.delete(i);L[id]=Object.assign(L[id]||{ts:Date.now()},{got:[...cur].sort()});lsSet(K("disc"),L);const d=DISC.find(x=>x.id===id);const o=$("#dsum-"+id);if(o&&d)o.textContent=cur.size+" de "+d.criterios.length+" pontos cobertos";return}
 if(t.id==="cov"){cover=t.checked;lsSet(K("cover"),cover)}
 else if(t.dataset.pc){if(P.run){render();return}const c=pomoCfg();const v=Math.round(+t.value);if(v>=+t.min&&v<=+t.max){c[t.dataset.pc]=v;lsSet("pomo-cfg",c);if(!P.run&&t.dataset.pc===P.ph)pomoSet(P.ph)}else t.value=c[t.dataset.pc]}
 else if(t.id==="fullMin"){const raw=String(t.value).trim(),v=Math.round(+raw);if(raw!==""&&v>=0&&v<=240){lsSet("full-min",v);t.value=v}else t.value=lsGet("full-min",90)}
 else if(t.id==="pomoSom"){if(P.run){render();return}const c=pomoCfg();c.som=t.checked;lsSet("pomo-cfg",c)}
 else if(t.id==="modSel"){lsSet("modulo-ativo",t.value);location.hash="hoje";location.reload()}
 else if(t.id==="modImp"&&t.files&&t.files[0])modImport(t.files[0])});
$("#themeBtn").addEventListener("click",()=>{setTheme(themeNow()==="dark"?"light":"dark");if(location.hash==="#ajustes")render()});
matchMedia("(prefers-color-scheme: dark)").addEventListener("change",paintThemeBtn);
window.addEventListener("hashchange",()=>{render();window.scrollTo(0,0);const h=$("#app h2");if(h){h.tabIndex=-1;h.focus({preventScroll:true})}});
$("#skip").addEventListener("click",e=>{e.preventDefault();$("#app").focus()});
paintThemeBtn();window.addEventListener("online",paintSync);window.addEventListener("offline",paintSync);paintPomo();render();

/* ---------- nuvem (db) ---------- */
(async()=>{try{const inClaude=!!(window.claude&&claude.use);const code=lsGet("sync-code","");if(!inClaude&&!code)return;const d=inClaude?await claude.use("db"):remoteDb(code);if(!d)return;db=d;
 if(!inClaude){const pg=await syncPing(code);if(pg&&pg.st==="ok"){const ant=lsGet("perfil",null);if(!ant||!!ant.owner!==pg.owner||ant.nome!==pg.nome){lsSet("perfil",{nome:pg.nome,owner:pg.owner});if(!ant||!!ant.owner!==pg.owner){location.reload();return}}}}
 const timer=setTimeout(()=>{sync="local";paintSync()},10000);
 const [rs,xs,rz,pzs]=await Promise.all([db.collection(COL("respostas")).get(),db.collection(COL("extras")).get().catch(()=>null),db.collection(COL("resumos")).get().catch(()=>null),db.collection(COL("pomodoros")).get().catch(()=>null)]);clearTimeout(timer);
 const ma=Merge.mergeAnswers(R,rs.docs);R.splice(0,R.length,...ma.merged);
 if(xs)xs.docs.forEach(doc=>{const q=doc.data();if(validQ(q)&&!Q.some(x=>x.id===q.id))EXTRA.push(q)});
 const mr=Merge.mergeResumos(RS,rz?rz.docs:[],{isTopic:t=>!!TOP[t],isStatus:st=>!!STS[st]});for(const t in RS)delete RS[t];Object.assign(RS,mr.merged);lsSet(K("resumos"),RS);
 const mp=Merge.mergePomos(pomoLog(),pzs?pzs.docs:[]);lsSet(K("pomolog"),mp.merged);
 sync=inClaude?"db":"remote";persist();
 mr.upload.forEach(t=>cloudSet("resumos",t,{t,st:RS[t].st,ts:RS[t].ts}));
 mp.upload.forEach(d=>cloudSet("pomodoros",d,{d,n:mp.merged[d].n,min:mp.merged[d].min}));
 for(const r of ma.toUpload){const x=R.find(y=>y.id===r.id);try{await db.collection(COL("respostas")).doc(r.id).set({id:r.id,q:r.q,t:r.t,ax:r.ax,ok:r.ok,trap:r.trap,conf:r.conf,elimOk:r.elimOk,ch:Number.isInteger(r.ch)?r.ch:null,mode:r.mode,ts:r.ts});if(x)x.up=1}catch(e){sync="erro";break}}persist();
 if(!S)render();else paintSync()}catch(e){sync="local";paintSync()}})();

/* ---------- agenda: conecta quando a página roda dentro do Claude ---------- */
(async()=>{try{if(!window.claude||!claude.use){CAL.state="off";calRefresh();return}
 mcp=await claude.use("mcp");if(!mcp){CAL.state="off";calRefresh();return}
 mcp.watchTool(GC,"list_events",CAL_INPUT(),onCalEvent,{refetchInterval:5*60e3,cache:{staleTime:60e3,gcTime:24*36e5}})}
 catch(e){CAL.state="off";calRefresh()}})();
setTimeout(()=>{if(!mcp&&CAL.state==="carregando"&&!GCAL.busy){CAL.state="off";calRefresh()}},12000);
gcalPreload();
}

