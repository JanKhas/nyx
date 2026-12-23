'use strict';
// Forma, spojení se zbytkem telefonu: data pro widgety a akce z widgetů, Siri, zkratek a odkazů. V prohlížeči se nic neděje.

/** Sekce jídla podle hodiny, když ji akce zvenku neurčí. */
const nowSec=(t=Date.now())=>{const h=new Date(t).getHours(),n=S.secs.length;return Math.min(n-1,h<10?0:h<15?Math.min(1,n-1):h<21?Math.min(2,n-1):n-1)};
/** Souhrn dne pro widgety. */
const widgetData=()=>{
 const k=tk(),E0=(S.log[k]||[]).filter(e=>!e.pl),t=tot(E0),g=typeof targets=='function'?targets(k):{k:S.goal,p:S.gp,c:S.gc,f:S.gf},x=dx(k),mo=monday(k),q=nextUp(),W=Array.from({length:7},(_,i)=>{const d=addD(mo,i);return+S.hist.some(h=>key(h.ts)==d)});
 return{kcal:r(t[0]),protein:r(t[1]),carbs:r(t[2]),fat:r(t[3]),goal:r(g.k||0),goalProtein:r(g.p||0),goalCarbs:r(g.c||0),goalFat:r(g.f||0),
  water:r(typeof waterOf=='function'?waterOf(k).all:x.w||0),waterGoal:r(g.w||0),cup:r(tg().cup||250),
  next:q?{name:q.name,items:q.items.slice(0,4).map(i=>{const j=i.sets.findIndex(work),a=j<0?null:tgt(i,j),y=X(i.ex);return(y.name+(a?' '+stx(y,a):'')).slice(0,48)})}:null,week:W,done:sumBy(W,v=>v),
  meals:S.secs.map((_,m)=>r(sumBy(E0.filter(e=>secOf(e)==m),e=>nut(e)[0])))}};
let lastW='';
if(NV&&!window.DEMO){let t=0;const go=()=>{clearTimeout(t);t=0;MEM.clear();let d;try{d=widgetData()}catch(e){return log('widget: '+err(e))}const j=JSON.stringify(d);if(j!=lastW){lastW=j;say('widget',d)}};
 // Kdo zapíše a hned aplikaci zavře, musí ve widgetu vidět nové číslo taky.
 AFTER.push(()=>{clearTimeout(t);t=setTimeout(go,1500)});document.addEventListener('visibilitychange',()=>{if(document.hidden&&t)go()})}

/** Akce zvenku {op, ts kdy se stala, ...}. Každá se provede jednou, neznámá se přeskočí. */
const INBOX={
 water(a){const x=dxMut(key(a.ts||Date.now()));x.w=(x.w||0)+N(a.ml);toast(`${r(N(a.ml))} ml of water added`)},
 weight(a){const v=N(a.kg);setWeight(v,a.ts)?toast(`Weight ${f(v,1)} kg saved`):mbad('kg')},
 // Nadiktované jídlo patří do dne a části dne, kdy to řekl, aplikaci může otevřít až ráno. Víc vět se vrství na sebe, potvrdí se jedna po druhé.
 async log(a){const t=Math.min(a.ts||Date.now(),Date.now()),k=key(t),m=nowSec(t);S.tab=0;S.fday=dayDiff(tk(),k);if(k==tk())return logText(a.text,m);await dbReady();const it=foodSay(a.text);it.length?push('chk',{m,k,it,src:'text'}):push('add',{m,k,q:a.text})},
 start(){S.tab=1;S.stk=[];if(!S.act)A.go(nextUp()?.id||'')},
 scan(){S.tab=0;S.fday=0;S.stk=[];draw();A.scan?.(nowSec())},
 add(){S.tab=0;S.fday=0;S.stk=[];push('add',{m:nowSec(),k:tk()})},
 // Prodloužení ze zamčené obrazovky nese přesný konec, ten platí.
 rest(a){if(a.a=='skip')return A.skip?.();if(!(a.end>Date.now()))return A.rp15?.();S.end=a.end;if(S.act)S.act.rt=Math.max(S.act.rt||0,r((a.end-Date.now())/1e3));tick();save()}};
Object.assign(A,{async inbox(){let L=[];try{L=await nat('inbox')||[]}catch(e){return log('inbox: '+err(e))}// Nepotvrzené jídlo z minula zůstane otevřené pod novým.
 if(L.some(a=>a.op=='log'))S.stk=S.stk.filter(o=>o.v=='chk'&&!o.to);
 // Jídlo až nakonec: start a skener zavírají otevřené vrstvy a s nimi by zmizelo, co ještě není potvrzené.
 for(const a of[...L.filter(a=>a.op!='log'),...L.filter(a=>a.op=='log')])try{await INBOX[a.op]?.(a)}catch(e){log('inbox '+a.op+': '+err(e))}if(L.length){MEM.clear();draw()}}});
if(NV)READY.push(()=>A.inbox(),()=>A.opened?.());
