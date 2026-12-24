'use strict';
// Forma, jádro: pomocné funkce, most do iOS, stav, navigace, vykreslování a události.
// Obrazovky přidávají moduly: V (záložky), Z (vrstvy), A (klepnutí), ON (vstupy). Viz CLAUDE.md.

// ---------- pomocné ----------
const $=i=>document.getElementById(i),E=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';'),N=x=>{const n=parseFloat(String(x??'').replace(/\s/g,'').replace(',','.'));return Number.isFinite(n)?n:0},r=Math.round;
/** Číslo bez zbytečných nul; null a NaN dají prázdný text. */
const f=(x,d=2)=>x==null||Number.isNaN(+x)?'':String(+(+x).toFixed(d)),nb=x=>r(x).toLocaleString('en-GB').replace(/,/g,'\u2009').replace(/,/g,'\u2009'),kg=v=>nb(v)+' kg';
const uid=()=>Math.random().toString(36).slice(2,10),DAY=864e5,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0,sumBy=(a,g)=>a.reduce((s,x)=>s+(g(x)||0),0);
const pl=(n,w,ws=w+'s')=>`${f(n,1)} ${n==1?w:ws}`;
/** Text bez diakritiky a velkých písmen, pro hledání. */
const nz=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').replace(/ß/g,'ss').replace(/ø/g,'o');
const clone=o=>structuredClone(o),sp=i=>String(i).split(',');

// Dny jsou texty RRRR-MM-DD v místním čase. Posun přes kalendář, ne přes milisekundy (změna času).
const p2=n=>String(n).padStart(2,'0'),key=t=>{const d=new Date(t);return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())};
const kd=k=>{const[y,m,d]=k.split('-');return new Date(+y,m-1,+d,12)},addD=(k,n)=>{const d=kd(k);d.setDate(d.getDate()+n);return key(d)},tk=()=>key(Date.now()),dayDiff=(a,b)=>r((kd(b)-kd(a))/DAY);
/** Pondělí týdne, do kterého den patří. */
const monday=k=>addD(k,-((kd(k).getDay()+6)%7));
const hms=s=>{s=Math.max(0,Math.floor(s));const h=Math.floor(s/3600),m=Math.floor(s%3600/60);return(h?h+':'+p2(m):m)+':'+p2(s%60)},mins=s=>{const m=r(s/60);return m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+m%60+' min':'')};
const fmt=(t,o)=>new Date(t).toLocaleDateString('en-GB',o),dt=t=>fmt(t,{day:'numeric',month:'short',...(new Date(t).getFullYear()==new Date().getFullYear()?{}:{year:'numeric'})}),hm=t=>new Date(t).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
const dayName=k=>{const n=dayDiff(tk(),k);return n==0?'Today':n==-1?'Yesterday':n==1?'Tomorrow':fmt(kd(k),{weekday:'short',day:'numeric',month:'short'})};

// ---------- most do iOS (App/Bridge.swift); v prohlížeči chybí ----------
const NV=globalThis.window?.webkit?.messageHandlers?.forma,nat=async(op,o={})=>{if(!NV)throw new Error('Only in the app');return NV.postMessage({op,...o})},err=e=>String(e?.message||e).replace(/^Error: /,'');
/** Zavolá iOS a chybu jen zapíše, pro věci bez výsledku (haptika, widget). */
const say=(op,o)=>{if(NV)nat(op,o).catch(e=>log(op+': '+err(e)))},hap=k=>say('haptic',{k});
/** Posledních 30 chyb. Opakovaná se jen počítá, jinak by jedna z časovače vytlačila všechny ostatní. */
const ERR=[],log=m=>{m=String(m);const i=ERR.findLastIndex(e=>e.slice(9).replace(/ \(\d+x\)$/,'')==m),n=i<0?1:+(ERR.splice(i,1)[0].match(/ \((\d+)x\)$/)?.[1]||1)+1;ERR.push(new Date().toISOString().slice(11,19)+' '+m+(n>1?` (${n}x)`:''));if(ERR.length>30)ERR.shift()};

// ---------- obrázky ----------
// V aplikaci jsou jako soubory v telefonu a ve stavu je jen id. Náhled je drží v paměti do zavření stránky.
const IMG={},imgUrl=i=>!i?'':/^data:/.test(i)?i:NV?`img/${i}.jpg`:IMG[i]||'';
const imgSave=async d=>{const id=uid();if(NV)await nat('img',{id,data:d.split(',')[1]});else IMG[id]=d;return id};
/** Smaže obrázek. V telefonu až po uložení stavu, který už na něj neodkazuje: po pádu mezi tím by zbyl odkaz na smazaný soubor. */
const GONE=[],imgDel=i=>{if(!i||/^data:/.test(i))return;if(!NV)return void delete IMG[i];GONE.push(i);save()};
/** Zmenší fotku ze souboru na JPEG (data URL). */
const shrink=(file,max=1024,q=.8)=>new Promise((ok,no)=>{const u=URL.createObjectURL(file),m=new Image;m.onload=()=>{const k=Math.min(1,max/Math.max(m.width,m.height)),c=document.createElement('canvas');c.width=r(m.width*k);c.height=r(m.height*k);c.getContext('2d').drawImage(m,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c.toDataURL('image/jpeg',q))};m.onerror=()=>{URL.revokeObjectURL(u);no(new Error('The picture could not be read.'))};m.src=u});

// ---------- stav ----------
// Ukládá se celý. Nové klíče stačí doplnit sem, starší data je při načtení dostanou. Změna tvaru: zvýšit v a přidat převod do MIG.
let S={v:5,
 // rozhraní
 tab:1,seg:0,stk:[],fday:0,th:'auto',end:0,
 // profil a nastavení
 me:{sex:'m',age:20,h:182,act:1.45,years:2,sleep:7.5,rest:150,sets:2,lo:5,hi:8,coach:1,rir:1,ai:'auto'},
 // jídlo: cíle, vlastní potraviny, recepty, uložená jídla, šablony dnů, oblíbené, deník a údaje o dni
 goal:2800,gp:150,gc:0,gf:0,foods:[],rec:[],sav:[],tpl:[],fav:{},log:{},dx:{},secs:['Breakfast','Lunch','Dinner','Snacks'],
 // trénink: cviky, složky, rutiny, historie, běžící trénink
 ex:[],fold:[],rout:[],hist:[],act:null,
 // tělo: váha [čas, kg], míry, fotky; days = souhrny dnů z první verze
 wt:[],body:[],pics:[],days:{}};
const defs=o=>{for(const k in o)if(S[k]===undefined)S[k]=o[k]},defMe=o=>{for(const k in o)if(S.me[k]===undefined)S.me[k]=o[k]};
/** Převody starších dat: [cílová verze, funkce]. Uživatelova data se nesmí ztratit. */
const MIG=[];
let BLANK=null;
const isOb=x=>!!x&&typeof x=='object'&&!Array.isArray(x),isNum=x=>typeof x=='number'&&Number.isFinite(x);
/** Tvary uložených dat, bez kterých se obrazovky neobejdou: '' text, 0 číslo, null číslo nebo nic, [x] seznam, {k:x} objekt, {'*':x} slovník, funkce = vlastní oprava. Klíč s ? může chybět, nevyjmenované se nechají být. */
const SHAPE=()=>{const id=x=>x==null||x===''||typeof x=='object'?uid():x,one=(L,d)=>x=>L.includes(x)?x:d,day=x=>/^\d{4}-\d\d-\d\d$/.test(x)?x:undefined,
 F=[{n:x=>typeof x=='string'?x:'Food',v:[null],g:0}],it={id,n:'',it:F},N1=null,I=[{ex:'',lo:N1,hi:N1,rest:N1,sets:[{t:one(['N','W','F','D'],'N'),w:N1,r:N1,s:N1,d:N1,rir:N1,pw:N1,pr:N1,ps:N1,pd:N1}]}],W={name:'',items:I},X1={name:'',p:[''],s:[''],type:one(Object.keys(TY),'wr')};
 return{th:one(['auto','light','dark'],'auto'),end:0,fday:0,seg:0,goal:0,gp:0,gc:0,gf:0,
  foods:[{id,n:'',v:[null]}],rec:[{...it,y:N1,por:N1}],sav:[it],tpl:[it],rep:[{...it,'m?':0,d:x=>x||'all'}],log:{'*':F},dx:{'*':{'a?':[{n:'',kcal:0}]}},
  ex:[{id,...X1}],fold:[{id,name:''}],rout:[{id,...W}],hist:[{id,ts:0,...W}],'act?':{...W,start:x=>isNum(x)?x:Date.now(),off:0,pause:0},'gyr?':W,'gyp?':{ts:0,...W},'hed?':{ts:0,...W},'gyx?':X1,
  wt:[x=>!Array.isArray(x)||x[0]==null||!isFinite(x[0])||!(x[1]>0&&isFinite(x[1]))?undefined:isNum(x[0])&&isNum(x[1])?x:[+x[0],+x[1]]],body:[{ts:0}],pics:[{id,ts:0}],
  rem:[{id,h:0,mi:0,'d?':x=>Array.isArray(x)?x:null}],sup:[{id,n:''}],acts:[{id,n:''}],gh:[{k:day,g:[0]}],chk:[{k:day,from:0,to:0}],scans:[{}],imps:[{id}],days:{'*':[N1]},steps:{'*':0},
  me:{wu:[x=>Array.isArray(x)&&isNum(x[0])&&isNum(x[1])?x:undefined],pl:[{w:0}],bars:[{n:'',w:0}],own:['']},tg:{'wb?':{'*':N1},'lim?':{'*':N1}}}};
/** Srovná hodnotu podle vzoru, dobrou vrátí beze změny. Co opravit nejde, je undefined a ze seznamu vypadne. */
const fixTo=(x,T,bad)=>{
 if(typeof T=='function'){const y=T(x);if(y!==x)bad();return y}
 if(T==='')return typeof x=='string'?x:(bad(),x==null||typeof x=='object'?'':String(x));
 if(T===0||T===null){if(isNum(x)||x==null&&T===null)return x;bad();return typeof x=='string'&&x.trim()&&isFinite(x)?+x:T}
 if(Array.isArray(T)){if(!Array.isArray(x)){bad();x=T[0]===''&&typeof x=='string'&&x?[x]:[]}
  let y=null;x.forEach((e,i)=>{const z=fixTo(e,T[0],bad);if(!y&&(z!==e||z===undefined)){y=x.slice(0,i);bad()}if(y&&z!==undefined)y.push(z)});return y||x}
 if(!isOb(x)){bad();return}
 for(const k in T)for(const q of k=='*'?Object.keys(x):[k.replace('?','')]){if(k.endsWith('?')&&x[q]==null)continue;const z=fixTo(x[q],T[k],bad);if(z===undefined&&T[k]!==null){if(k!='*')return;delete x[q]}else if(z!==x[q])x[q]=z}
 return x};
/** Opraví poškozený tvar podle výchozího stavu, aby se aplikace vždy spustila. Zahodí jen to, co nejde přečíst. Vrací názvy opravených částí.
 *  deep=0 před převody jen hlavní části, 1 po nich i jednotlivé záznamy (starší verze je měly jinak). */
const heal=(o,d,deep)=>{const L=[],bad=k=>L.includes(k)||L.push(k),ty=x=>x===null?'0':Array.isArray(x)?'a':typeof x;
 // Klíče objektu podle výchozích hodnot: chybějící doplní, jiný druh hodnoty nahradí. Vymazané číslo (null) je v pořádku, u null nebo seznam taky.
 const same=(p,D,n)=>{for(const k in D){const a=p[k],b=D[k];if(a===undefined)p[k]=clone(b);else if(ty(a)!=ty(b)&&!(a===null&&ty(b)=='number')&&!(b===null&&ty(a)=='a')){p[k]=ty(b)=='number'&&typeof a=='string'&&a.trim()&&isFinite(a)?+a:clone(b);bad(n)}}};
 if(!deep){for(const k in d)if(Array.isArray(d[k])){if(!Array.isArray(o[k])){o[k]=clone(d[k]);bad(k)}else if(k!='secs'&&o[k].some(x=>x==null)){o[k]=o[k].filter(x=>x!=null);bad(k)}}else if(isOb(d[k])&&!isOb(o[k])){o[k]=clone(d[k]);bad(k)}
  // Část dne se nevynechá, jen přejmenuje: položky deníku na ni odkazují pořadím.
  if(!o.secs.length){o.secs=clone(d.secs);bad('secs')}o.secs.forEach((x,i)=>{if(typeof x!='string'||!x.trim()){o.secs[i]='Meal '+(i+1);bad('secs')}});return L}
 same(o.me,d.me,'me');for(const k of['pg'])if(o[k])same(o[k],d[k]||{},k);if(typeof TGD=='object')for(const k in TGD)if(o.tg[k]===undefined)delete o.tg[k];else same(o.tg,{[k]:TGD[k]},'tg');
 const T=SHAPE();for(const k in T){const q=k.replace('?','');if(o[q]===undefined||q!=k&&o[q]===null)continue;const z=fixTo(o[q],T[k],()=>bad(q));if(z!==o[q])o[q]=z===undefined?clone(d[q]??null):z}
 // Výpočty čekají pořadí od nejstaršího.
 for(const[k,g]of[['hist',x=>x.ts],['wt',x=>x[0]],['body',x=>x.ts],['pics',x=>x.ts]])if(o[k].some((x,i)=>i&&g(x)<g(o[k][i-1])))o[k].sort((x,y)=>g(x)-g(y));
 // Tyhle vrstvy mají obsah jen v paměti, po novém spuštění by zbyla prázdná obrazovka.
 o.tab=V[o.tab]?+o.tab:1;o.stk=o.stk.filter(q=>Object.hasOwn(Z,q?.v)&&!['ord','gypick','restore','check'].includes(q.v));return L};
/** Načte uložený stav. Když převod selže, zůstane původní stav. Vrací, co bylo potřeba opravit; 'version' = data z novější aplikace, jejich číslo se nechá, ať na nich převody neproběhnou podruhé. */
const put=s=>{if(!isOb(s))throw new Error('not a saved state');const was=S,v=+s.v||0;
 try{S={...was,...s,me:{...was.me,...(isOb(s.me)?s.me:{})}};S.v=v;const L=heal(S,was),M=[...MIG].sort((a,b)=>a[0]-b[0]);for(const[n,g]of M)if(S.v<n){g(S);S.v=n}
  for(const k of heal(S,was,1))if(!L.includes(k))L.push(k);if(v>Math.max(was.v,...M.map(m=>m[0])))L.push('version');S.v=Math.max(S.v,was.v);return L}catch(e){S=was;throw e}};
const wipe=()=>{const{th,me}=S;S=clone(BLANK);S.th=th;S.me=me;S.tab=1;if(NV)S.goal=S.gp=0};

let sv=0,loaded=!NV,sErr=0;
/** Zapíše stav hned, zprávy do iOS jdou po pořadí. Vrací true, když je opravdu zapsaný. Chybu řekne nejvýš jednou za minutu a zkusí to znovu za 10 s, dokud se zápis nepovede. */
const flush=async()=>{clearTimeout(sv);sv=0;if(!loaded)return false;if(window.DEMO)return true;
 if(!NV)try{localStorage.setItem('forma2',JSON.stringify(S));return true}catch(e){log('save: '+err(e));return false}
 const del=GONE.slice();
 try{await nat('save',{text:JSON.stringify(S)});sErr=0;for(const i of del){GONE.splice(GONE.indexOf(i),1);say('imgdel',{id:i})}return true}
 catch(e){log('save: '+err(e));sv||=setTimeout(flush,1e4);if(Date.now()-sErr>6e4){sErr=Date.now();toast('Not saved: '+err(e).replace(/^Not saved: /,''))}return false}};
const save=()=>{clearTimeout(sv);sv=setTimeout(flush,400)};
addEventListener('pagehide',()=>flush());
/** Paměť výpočtů pro jedno vykreslení. Maže se před každým vykreslením a akcí. */
const MEM=new Map(),memo=(k,g)=>{if(MEM.has(k))return MEM.get(k);const v=g();MEM.set(k,v);return v};

// ---------- navigace a vykreslení ----------
const V=[],Z={},A={},ON={};
const push=(v,o={})=>{S.stk.push({v,...o});draw()},pop=(n=1)=>{S.stk.length=Math.max(0,S.stk.length-n);draw()},home=()=>{S.stk=[];draw()},topv=()=>S.stk.at(-1);
let was='',depth=0,vy=0,sy={},tap={x:0,y:0,t:0};
const TXT='input:not([type]),input[type=text],input[type=password],input[type=number],input[type=search],textarea',ROWS='.chips,.ad-t,.ad-u,.pgtabs';
/** Nahradí obsah obrazovky. Na stejné obrazovce (same) zůstane pole, do kterého se píše, na místě i s kurzorem a rozepsaným textem a vymění se jen to kolem něj; jinak by překreslení z pozadí zavřelo klávesnici. Vodorovné řady zůstanou odsunuté. */
function setHtml(el,h,same){
 const a=document.activeElement,X0=same?[...el.querySelectorAll(ROWS)].map(e=>e.scrollLeft):[],T=document.createElement('template');
 const all=()=>{el.innerHTML=h},sig=x=>[x.nodeName,x.id,...['p','on','k','i','mk'].map(k=>x.dataset[k])].join('|'),of=q=>[...q.querySelectorAll(a.nodeName)].filter(x=>sig(x)==sig(a)),up=(x,q)=>{const c=[];for(;x&&x!=q;x=x.parentNode)c.push(x);return c};
 if(!same||!a||a==el||!el.contains(a)||!a.matches(TXT))all();
 else{T.innerHTML=h;const b=of(T.content)[of(el).indexOf(a)],P=up(a,el),Q=up(b,T.content);
  if(!b||P.length!=Q.length||P.some((x,i)=>x.nodeName!=Q[i].nodeName))all();
  else{const old=a.getAttribute('value')??a.defaultValue,typed=a.value,now=b.getAttribute('value')??b.defaultValue;
   for(let i=P.length-1;i>=0;i--){const x=P[i],y=Q[i],L=[...y.parentNode.childNodes],n=L.indexOf(y);for(const c of[...x.parentNode.childNodes])if(c!=x)c.remove();x.before(...L.slice(0,n));x.after(...L.slice(n+1));
    for(const{name}of[...x.attributes])if(!y.hasAttribute(name))x.removeAttribute(name);for(const{name,value}of y.attributes)if(x.getAttribute(name)!==value)x.setAttribute(name,value)}
   // Rozepsané má přednost, dokud stav neříká něco jiného: „1,“ je pořád 1 a neuložený text stav nezná. Klepnutí na tlačítko hodnotu měnit smí.
   const keep=typed==now||(a.dataset.n!==undefined||a.inputMode=='decimal'&&!/[^\d.,\s]/.test(typed+now))&&typed!==''&&N(typed)===N(now)||now==old&&!(window.event?.type=='click'&&window.event.isTrusted);if(!keep)a.value=now}}
 if(same)[...el.querySelectorAll(ROWS)].forEach((e,i)=>{if(X0[i])e.scrollLeft=X0[i]})}
/** Vykreslí záložku a vrstvu nad ní. Záložka pod otevřenou vrstvou je vždy skrytá (data-sh), jinak by při animaci prosvítala. Animuje se jen otevření a zavření vrstvy, záložky a přepínač ne, stejně jako v iOS. */
function paint(){
 const vw=$('view'),sh=$('sheet'),o=topv(),k=S.tab+'|'+S.seg+'|'+!!S.act,k2=S.stk.length+(o?.v||''),[a,b]=was.split('#'),d=S.stk.length;
 const at=NV?scrollY:0;if(NV)$('phone').dataset.sh?sy[b]=at:vy=at;else sy[b]=sh.scrollTop;
 const y=vw.scrollTop;
 if(!o||a!=k)setHtml(vw,V[S.tab](),a==k);
 const h=o?Z[o.v](o):'';sh.hidden=!o;setHtml(sh,h,o&&b==k2);
 $('phone').dataset.sh=o?'1':'';
 if(NV)scrollTo(0,o?(b==k2||d<depth?sy[k2]||0:0):a==k?vy:0);
 else{vw.scrollTop=a==k?y:0;if(o)sh.scrollTop=b==k2||d<depth?sy[k2]||0:0}
 if(d!=depth||a!=k){const q=o?sh:vw;for(const e of[vw,sh])e.classList.remove('fwd','back');if(a==k){void q.offsetWidth;q.classList.add(d<depth?'back':'fwd')}tap.t=performance.now()}
 depth=d;was=k+'#'+k2}
/** Spustí háčky modulů. Chyba v jednom nesmí zastavit ostatní ani uložení. */
const hooks=(L,n)=>{for(const g of L)try{g()}catch(e){log(n+': '+(e?.stack||e));console.error(e)}};
// DR.hold = právě se zpracovává konec psaní v poli, DR.late = čeká odložené překreslení
const DR={hold:0,late:0};let broke=0;
function draw(){
 if(!loaded)return;if(DR.hold)return void(DR.late=1);
 DR.late=0;MEM.clear();document.documentElement.style.colorScheme=S.th=='auto'?'':S.th;
 for(let ok=0;!ok;)try{paint();ok=1}catch(e){log('draw: '+(e?.stack||e));console.error(e);MEM.clear();
  // Vrstva, která nejde vykreslit, se zavře sama, rozepsané pod ní zůstanou. Poškozený trénink nesmí nechat prázdnou obrazovku.
  if(S.stk?.length){S.stk.pop();toast('This screen could not be opened')}else if(!Array.isArray(S.stk))S.stk=[];else if(S.act&&!Array.isArray(S.act.items))S.act=null;
  else{ok=broke=1;was='';depth=0;$('phone').dataset.sh='';$('sheet').hidden=true;$('view').innerHTML=`<div class="top" data-t=""></div><h1 class="h1">Something went wrong</h1><p>${E(err(e))}</p><button class="fill" data-a="dump">Export my data</button><button class="line" data-a="tab" data-i="3">Open settings</button>`}}
 hooks(AFTER,'after');tick();save()}
/** Funkce po každém vykreslení (lišta v náhledu, widgety). */
const AFTER=[],TICK=[];
function tick(){hooks(loaded?[chrome,...TICK]:[chrome],'tick')}
setInterval(()=>{if(!document.hidden)tick()},500);
document.addEventListener('visibilitychange',()=>{document.hidden?flush():draw()});

// ---------- lišty iOS ----------
let CE=[],lastC='';
/** Popíše nativní vrstvě (App/Chrome.swift) titulek, tlačítka, přepínač a časovač. Čte je z hlavičky vykreslené obrazovky, viz head(). Stejný popis se neposílá dvakrát. */
function chrome(){
 if(!NV)return;const o=topv(),root=$(o?'sheet':'view'),hd=root.querySelector(':scope>.top');if(!hd)return;
 const Q=[],B=e=>(Q.push(e),{n:Q.length-1,icon:e.dataset.ic||'',title:e.dataset.ic?'':e.textContent.trim(),label:e.getAttribute('aria-label')||e.textContent.trim(),strong:e.classList.contains('st'),off:!!e.disabled});
 const left=[...hd.querySelectorAll('.hl button')].map(B),right=[...hd.querySelectorAll('.hr button')].map(B),sg=[...root.querySelectorAll(':scope>.seg.nat button')],first=Q.length;Q.push(...sg);const tb=hd.querySelector('.ht[data-a]'),tt=tb?Q.push(tb)-1:-1;CE=Q;
 const c={tab:S.tab,title:hd.dataset.t||'',sub:hd.dataset.s||'',always:hd.dataset.k!='big',tt,left,right,seg:sg.length?{items:sg.map(e=>e.textContent),sel:sg.findIndex(e=>e.classList.contains('on')),first}:null,live:hd.dataset.k=='live',theme:S.th,rest:S.end>Date.now()?S.end:0,act:S.act?{name:S.act.name,start:S.act.start+S.act.off,pause:S.act.pause||0}:null},k=JSON.stringify(c);
 if(k!=lastC){lastC=k;say('chrome',{state:k})}}
/** Volá iOS: klepnutí v liště, záložka, akce z panelu, otevřený soubor. */
let hdT=0,tabQ=null;
window.FN={tap(n){const e=CE[n],t=performance.now();
  // Druhé rychlé klepnutí v hlavičce patřilo obrazovce, kterou to první zavřelo.
  if(!loaded||!e||e.closest('.top')&&t-hdT<320&&tap.t>=hdT)return;hdT=t;e.click()},
 // Než se načtou data, platí jen poslední klepnutá záložka. Akce zvenku počkají v telefonu, jinak by se zapsaly do prázdna.
 tab(i){loaded?runA('tab',i):tabQ=+i},
 // Smí se po návratu do aplikace vyměnit verze obrazovek? Jen když není co přerušit (WebUpdate.swift).
 idle:()=>loaded&&!S.act&&!S.stk.length&&!(S.end>Date.now())&&!sv&&!document.activeElement?.matches('input,textarea,select'),act(a,i){if(loaded)runA(a,i)}};

// ---------- události ----------
/** Spustí akci. Výpočty se počítají znovu, chyba (i za await) jde do záznamu. */
const runA=(a,i,el)=>{MEM.clear();const no=x=>{log(a+': '+(x?.stack||x));console.error(x)};try{return Promise.resolve(A[a]?.(i,el)).catch(no)}catch(x){no(x)}};
/** Totéž pro funkce polí z ON. Vlastní chyba nesmí zabránit uložení napsaného. */
const runOn=(n,...x)=>{MEM.clear();const no=e=>{log(n+': '+(e?.stack||e));console.error(e)};try{Promise.resolve(ON[n]?.(...x)).catch(no)}catch(e){no(e)}};
Object.assign(A,{tab(i){S.tab=+i;S.stk=[];S.fday=0;draw()},close(){pop()},seg(i){S.seg=+i;draw()},dump(){A.copy?.()}});
/** data-a akce, data-i parametr, data-c potvrzení druhým klepnutím. */
document.addEventListener('click',e=>{
 if(noClick&&e.isTrusted){noClick=0;e.preventDefault();return e.stopPropagation()}
 // Druhé klepnutí na stejné místo hned po změně obrazovky patřilo té předchozí. Dvojklik myší hlásí systém (detail), u prstu rozhoduje čas. Klepnutí z lišt iOS (FN.tap) sem nespadá.
 if(e.isTrusted&&e.detail){if((e.detail>1||tap.f)&&performance.now()-tap.t<320&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<24){e.preventDefault();return e.stopPropagation()}tap.x=e.clientX;tap.y=e.clientY}
 const b=e.target.closest('[data-a]');if(!b||b.disabled)return;
 if('c'in b.dataset&&!b.armed){b.armed=1;b.classList.add('arm');b.textContent='Tap again to confirm';return}
 runA(b.dataset.a,b.dataset.i,b)},true);
/** data-p cesta ve stavu, data-n číslo (prázdné = null, mimo série 0 podle data-z), data-r překreslit, data-on funkce z ON po každé změně. */
document.addEventListener('input',e=>{const t=e.target,d=t.dataset;
 if(d.p){const p=d.p.split('.'),k=p.pop(),o=p.reduce((a,q)=>a?.[q],S);if(o)o[k]='n'in d?t.value===''?('z'in d?0:null):N(t.value):t.type=='checkbox'?+t.checked:t.value}
 MEM.clear();if(d.on)runOn(d.on,t);if('r'in d)draw();else if(d.p)save()});
/** data-ch funkce z ON po dokončení změny, data-file funkce z ON se souborem, data-enter akce po Enteru. */
document.addEventListener('change',e=>{const t=e.target,d=t.dataset;if(d.file&&t.files[0]){const g=t.files[0];t.value='';runOn(d.file,g,t)}
 // Konec psaní přichází uprostřed klepnutí na něco dalšího. Překreslit hned by tomu klepnutí vzalo cíl pod prstem, proto až po něm.
 else if(d.ch){DR.hold=t.matches(TXT)?1:0;runOn(d.ch,t);DR.hold=0;if(DR.late)setTimeout(drawLate,0)}});
const drawLate=()=>{if(DR.late&&!tap.d)draw()};
document.addEventListener('keydown',e=>{const t=e.target;if(e.key=='Enter'&&t.dataset?.enter!==undefined&&!e.isComposing){e.preventDefault();t.blur();runA(t.dataset.enter,t.dataset.i,t)}});

// ---------- dlouhé podržení a přejetí ----------
// data-lp akce po podržení; data-sw akce po přejetí řádku doleva (smazání s možností vrátit).
let noClick=0,G=null;
const drop=()=>{if(!G)return;clearTimeout(G.t);if(G.sw&&G.x){G.sw.style.transition='transform .2s';G.sw.style.transform=''}G=null};
for(const k of['pointerup','pointercancel'])document.addEventListener(k,()=>{tap.d=0;if(DR.late)setTimeout(drawLate,0)},true);
document.addEventListener('pointerdown',e=>{noClick=0;tap.d=1;tap.f=e.pointerType=='touch';if(e.button)return;const h=e.target.closest('[data-lp]'),sw=e.target.closest('[data-sw]');if(!h&&!sw||e.target.closest('input,select,textarea'))return;
 G={x0:e.clientX,y0:e.clientY,sw,x:0,id:e.pointerId};if(h)G.t=setTimeout(()=>{if(G&&!G.x){G=null;if(!h.isConnected)return;noClick=1;hap('medium');runA(h.dataset.lp,h.dataset.i,h)}},450)});
document.addEventListener('pointermove',e=>{if(!G||e.pointerId!=G.id)return;const dx=e.clientX-G.x0,dy=e.clientY-G.y0;if(!G.x&&Math.hypot(dx,dy)>9){clearTimeout(G.t);if(!G.sw||Math.abs(dy)>Math.abs(dx)||dx>0)return drop();G.x=1;G.sw.style.transition='none'}
 if(G?.x){G.dx=Math.min(0,dx);G.sw.style.transform=`translateX(${G.dx}px)`;const far=G.dx<-110;if(far!=!!G.far){G.far=far;hap('select')}}},{passive:true});
document.addEventListener('pointerup',()=>{if(G?.x){noClick=1;setTimeout(()=>noClick=0,60);const s=G.sw;
 // Seznam se mohl mezitím překreslit, starý řádek by pak smazal jinou položku.
 if(G.far&&s.isConnected){s.style.transition='transform .18s';s.style.transform='translateX(-100%)';G=null;setTimeout(()=>{if(s.isConnected)runA(s.dataset.sw,s.dataset.i,s)},150);return}}drop()});
document.addEventListener('pointercancel',drop);

// ---------- start ----------
/** Funkce po načtení dat a prvním vykreslení. */
const READY=[];
/** Obrazovka místo dat. Nic se nekreslí ani neukládá, dokud se data nenačtou: prázdná aplikace by vypadala jako smazaná a zápis by šel do prázdna. */
const halt=(t,s,b='')=>{say('started');$('view').innerHTML=`<div class="top" data-t=""></div><h1 class="h1">${E(t)}</h1><p>${E(s)}</p>${b}<button class="fill" data-a="again">Try again</button>`};
A.again=()=>location.reload();
async function start(d){
 BLANK=clone(S);let msg='';
 if(NV){document.documentElement.classList.add('app');let t=null;const slow=setTimeout(halt,8e3,'Loading your data','It is taking longer than usual.');
  // Soubor může být chvíli nedostupný, zkusí se čtyřikrát během čtyř sekund.
  for(let i=0;;i++)try{t=await nat('load');break}catch(e){log('load: '+err(e));if(i>2){clearTimeout(slow);return halt('Your data could not be read','Nothing was changed. '+err(e))}await new Promise(q=>setTimeout(q,200*4**i))}
  clearTimeout(slow);
  if(window.DEMO)demo();else if(t){let L=null;
   // Před převodem na nový tvar dat zůstane kopie toho starého, i pro návrat ke starším obrazovkám.
   try{if(JSON.parse(t).v<S.v)await nat('backupnow',{tag:'update'})}catch(e){log('copy: '+err(e))}
   try{L=put(JSON.parse(t))}catch(e){log('data: '+err(e))}
   // Nová verze obrazovek data nepřečetla: vrátí se předchozí a stránka se načte znovu, nic se nezapíše.
   if(!L&&await nat('failed').catch(()=>0))return;
   if(!L||L.length){if(L)log('repaired: '+L);let kept=1,v=L?.join()=='version'?String(S.v):'',had='';try{had=localStorage.getItem('keptv')}catch{}
    // Data z novější verze stačí odložit jednou, ne při každém spuštění.
    if(!v||v!=had)try{await nat('rescue');if(v)try{localStorage.setItem('keptv',v)}catch{}}catch(e){kept=0;log('rescue: '+err(e))}
    // Bez kopie se původní soubor nesmí přepsat.
    if(!L&&!kept){A.raw=()=>nat('share',{name:'forma.json',text:t});return halt('Your data could not be opened','Nothing was changed.','<button class="line" data-a="raw">Save a copy</button>')}
    if(!L){first();S.me.hello=1;S.tab=3;S.stk=[{v:'data'}]}
    msg=!L?'Could not open your data, pick a backup':L.includes('version')?'Data is from a newer NYX, update it':'Damaged data repaired'+(kept?', original in Files':'')}}
  else first();
  if(tabQ!=null){S.tab=tabQ;S.stk=[]}loaded=true}
 else{let s=d?.S;if(!(s?.v>=2))try{s=JSON.parse(localStorage.getItem('forma2'))}catch{}try{s?.v>=2?put(s):demo()}catch(e){log('data: '+err(e));demo()}}
 draw();if(NV){if(broke&&await nat('failed').catch(()=>0))return void(loaded=false);nat('started').catch(()=>{})}if(msg)toast(msg);for(const g of READY)try{await g()}catch(e){log('ready: '+(e?.stack||e))}}
/** První spuštění v telefonu: žádné cíle ani údaje o těle, dokud je Honza nevyplní. */
const first=()=>{Object.assign(S,{goal:0,gp:0});Object.assign(S.me,{age:0,h:0,years:1,sleep:0})};
addEventListener('error',e=>log(e.message+' '+(e.filename||'').split('/').pop()+':'+e.lineno));
addEventListener('unhandledrejection',e=>log('promise: '+err(e.reason)));
