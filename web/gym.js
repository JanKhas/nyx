'use strict';
// Forma, trénink: záložka Workout, běžící trénink, editor rutin a cviků, dokončení, nastavení tréninku.
// Tabulka sérií je jedna: workoutTable(kořen). Kořen je cesta ve stavu k objektu s items:
//   'act' běžící trénink (série mají done), 'gyr' návrh rutiny (plán pw, pr, ps, pd), cokoliv jiného = hotový trénink k úpravě.
defs({gyr:null,gyp:null,gyf:null,gyx:null,nxt:''});
defMe({nxc:1,arest:1,snd:1,hapt:1,awake:1,prv:0,steps:{},wu:[[50,8],[70,5],[85,3]],pl:[25,20,15,10,5,2.5,1.25].map(w=>({w,n:0})),bars:[{n:'Barbell',w:20},{n:'EZ bar',w:10}]});

// ---------- pomocné ----------
const gyAt=p=>p.split('.').reduce((a,q)=>a?.[q],S),gyMode=R=>R=='act'?'live':R=='gyr'?'plan':'done',gyh=k=>{if(S.me.hapt)hap(k)};
/** Rozbor parametru 'kořen,cvik,série'. */
const gyQ=q=>{const[R,i,j,k]=sp(q),o=gyAt(R),it=o?.items[i],s=it?.sets[j];return{R,o,i:+i,j:+j,k,it,s,x:it&&X(it.ex),m:gyMode(R)}};
// Paměť přes klepnutí v běžícím tréninku: historie se při něm nemění. Maže ji každé plné vykreslení obrazovky.
const GH=new Map();let gyLive=0;const gyMem=(k,g)=>{if(GH.has(k))return GH.get(k);const v=g();GH.set(k,v);return v},gyFresh=()=>{if(!gyLive)GH.clear()};
const gyGoal=it=>gyMem('g'+[it.ex,it.lo,it.hi,it.sets.filter(work).length],()=>goal(it));
const gyItem=ex=>{const x=X(ex),m=S.me;return{ex,lo:x.lo||m.lo,hi:x.hi||m.hi,rest:x.rest??m.rest,note:'',ss:0,sets:Array.from({length:clamp(m.sets,1,20)},()=>({t:'N'}))}};
/** Jen plán, bez odcvičených hodnot: do rutiny. */
const gyStrip=I=>I.map(({ex,lo,hi,rest,note,rn,ss,sets},i)=>({ex,lo,hi,rest,note:(rn===undefined?note:rn)||'',ss:i<I.length-1&&ss?1:0,sets:sets.map(s=>{const o={t:s.t};for(const k of['pw','pr','ps','pd','po'])if(s[k]!=null)o[k]=s[k];return o})}));
/** Hotové série bez pomocných údajů: do historie. Prázdné vypadnou. */
const wtClean=(I,live)=>gyKeep(I,i=>i.sets.some(s=>live?s.done&&gyHas(s):gyHas(s))).map(i=>({ex:i.ex,...(i.ss?{ss:1}:{}),note:i.note||'',sets:i.sets.filter(s=>gyHas(s)&&(!live||s.done)).map(s=>{const o={t:s.t};for(const k of['w','r','s','d'])if(s[k]!=null)o[k]=s[k];o.rir=s.rir??null;return o})}));
const gyHas=s=>s.r!=null||s.s!=null||s.d!=null,gyEl=a=>Math.max(0,((a.pause||Date.now())-a.start-a.off)/1e3);
/** Karty: supersety pohromadě, [[0],[1,2],...]. */
const gyCards=I=>{const C=[];let c=null;I.forEach((it,i)=>{c?c.push(i):C.push(c=[i]);if(!it.ss)c=null});return C};
/** Jen některé cviky; superset zůstane mezi těmi, které v něm opravdu byly. */
const gyKeep=(I,g)=>gyCards(I).flatMap(c=>{const L=c.map(i=>I[i]).filter(g);return L.map((it,k)=>{const ss=k<L.length-1?1:0;return(it.ss?1:0)==ss?it:{...it,ss}})});
/** Minule: {N pracovní série, W rozcvičky} z posledního tréninku před tímto. */
const gyPrev=(ex,o)=>gyMem('p'+ex+(o.id||'')+(o.start?'':o.ts||''),()=>{const q=sessAll(ex),t=o.ts&&!o.start?o.ts:Infinity;let l=null;for(let k=q.length-1;k>=0&&!l;k--)if(q[k].ts<t&&q[k].h.id!=o.id&&(!S.me.prv||!o.rid||q[k].h.rid==o.rid))l=q[k];return l&&{ts:l.ts,N:l.all.filter(work),W:l.all.filter(s=>!work(s))}});
// Rekord: vyšší odhad maxima nebo váha než kdy dřív, z opakování opravdu odcvičených. Vlastní váha se počítá stejná pro celou historii.
const gyE=(x,s)=>{const b=x.type=='bw'&&!bw()?70:0;return x.type=='bw'?((s.w||0)+(bw()||b))*(1+Math.min(20,s.r||0)/30)*((s.r||0)>0):e1(x,{...s,rir:0})},gyW=(x,s)=>x.type=='as'?-(s.w||0):s.w||0;
const gyTop=(ex,ts=Infinity,id='')=>gyMem('b'+ex+ts+id,()=>{const x=X(ex),B={n:0,e:0,w:-1e9,r:0};for(const q of sessAll(ex)){if(q.ts>=ts||q.h.id==id||!q.sets.length)continue;B.n++;for(const s of q.sets){B.e=Math.max(B.e,gyE(x,s));if(s.r||!reps(x))B.w=Math.max(B.w,gyW(x,s));B.r=Math.max(B.r,s.r||0)}}return B});
/** Které série cviku jsou rekord: pole 0/1 podle pořadí v it.sets. */
const gyRec=(it,o)=>{const x=X(it.ex),T=gyTop(it.ex,o.ts&&!o.start?o.ts:Infinity,o.id||'');let{n,e,w}=T;return it.sets.map(s=>{if(!n||!work(s)||!(o.start?s.done:gyHas(s)))return 0;const a=gyE(x,s),b=(x.type=='wr'||x.type=='bw')&&s.r?gyW(x,s):w,k=a>e+.01||b>w+.001;e=Math.max(e,a);w=Math.max(w,b);return k?1:0})};

// ---------- fotka cviku ----------
// Jen vlastní, zapíná se v editoru cviku (x.ph) a ukazuje jen v jeho detailu. Fotky ze starší verze x.ph nemají a berou se jako zapnuté.
const gyGone=new Set,gyPhOn=x=>x.ph??(x.img?1:0);
/** Adresa vlastní fotky, nebo '' (žádná, nebo v telefonu chybí). */
const gyOwn=x=>x.img&&!gyGone.has(x.img)?imgUrl(x.img):'';
/** Fotka do detailu cviku, nebo ''. */
const gyPhoto=x=>gyPhOn(x)&&gyOwn(x)?`<img class="gphv" src="${E(gyOwn(x))}" data-im="${E(x.img)}" alt="${E(x.name)}">`:'';
document.addEventListener('error',e=>{const i=e.target?.dataset?.im;if(i&&!gyGone.has(i)){gyGone.add(i);draw()}},true);

// ---------- další série ----------
/** Po sérii u cviku i: další v něm, v supersetu u druhého cviku, pak nejbližší rozdělaný. [cvik, série] nebo null. */
function gyNext(a,i){
 const I=a.items,un=k=>I[k]?I[k].sets.findIndex(s=>!s.done):-1,j=un(i);
 if(I[i]){const C=gyCards(I).find(c=>c.includes(i));if(j>=0&&(C.length<2||'WD'.includes(I[i].sets[j].t)||!I[i].sets.some(s=>s.done&&work(s))))return[i,j];
  if(C.length>1){const p=C.indexOf(i);for(let k=1;k<=C.length;k++){const m=C[(p+k)%C.length],q=un(m);if(q>=0)return[m,q]}}}
 for(let k=I[i]?1:0;k<=I.length;k++){const m=((I[i]?i:0)+k)%I.length,q=un(m);if(q>=0)return[m,q]}
 return null}
const gyCur=a=>{if(!a.items.length)return null;const c=a.cur;if(c&&a.items[c[0]]?.sets[c[1]]&&!a.items[c[0]].sets[c[1]].done)return c;return a.cur=gyNext(a,c?clamp(c[0],0,a.items.length-1):-1)};
const gyStat=a=>{let v=0,n=0,t=0;for(const it of a.items){const x=X(it.ex);for(const s of it.sets)if(work(s)){t++;if(s.done){n++;v+=vol(x,s,a.start)}}}return{v,n,t}};

// ---------- tabulka ----------
const GC={w:x=>x.type=='bw'?'+kg':x.type=='as'?'−kg':'kg',r:x=>x.type=='st'?'Floors':'Reps',s:()=>'Time',d:()=>'km'},gyV=(k,v)=>v==null?'':k=='s'?hms(v):f(v);
/** Minule do úzkého sloupce, jednotky jsou v hlavičce. */
const gyLs=(x,s)=>x.type=='dw'?`${f(s.w||0)} × ${hms(s.s||0)}`:x.type=='dd'&&s.d&&s.s?`${f(s.d)}, ${hms(s.s)}`:stx(x,s);
let gyStrp='',gyPl=0,gyRc='';
const gyGrid=(x,m)=>{const F=flds(x),q=m!='plan'&&S.me.rir&&reps(x);return'g'+F.length+(q?'q':'')+(m=='plan'?' pl':'')};
/** Celá tabulka cviků. Volá ji i historie: workoutTable('hed') nad kopií tréninku v S.hed, před uložením wtClean(items). */
function workoutTable(R){
 gyFresh();const o=gyAt(R);if(!o)return'';const m=gyMode(R),I=o.items,cur=m=='live'?gyCur(o):null,C=gyCards(I);let L=0;
 return`<div class="gy ${m}">${C.map(c=>{const A=c.length>1?'ABCDEFGHIJ'[L++]:'',on=m!='live'||cur&&c.includes(cur[0]),done=m=='live'&&c.every(i=>I[i].sets.length&&I[i].sets.every(s=>s.done)),fold=done&&!on&&!c.some(i=>I[i].op)&&!c.includes(o.li);
  return`<section class="card gc" data-m="${c.map(i=>I[i].ex).join()}${fold?'f':''}">${c.map((i,n)=>fold?gyShort(R,o,i,A&&A+(n+1)):gyEx(R,m,o,i,A&&A+(n+1),cur,on&&(!n||gyLab(I[i])!=gyLab(I[c[n-1]])))).join(A&&!fold?'<hr>':'')}${fold?'':gyFoot(R,m,o,c)}</section>`}).join('')}
 <button class="gadd" data-a="gyadd" data-i="${R}">Add exercise</button></div>`}
const gyLab=it=>{const x=X(it.ex);return flds(x).map(k=>GC[k](x)).join()+reps(x)};
/** Dokončený cvik na jednom řádku. */
const gyShort=(R,o,i,A)=>{const it=o.items[i],x=X(it.ex),rc=gyRec(it,o).some(Boolean);return`<button class="gh sh" data-a="gyopen" data-i="${R},${i}"><span class="nm">${A?`<i>${A}</i>`:''}${E(x.name)}</span><span class="t13 dim el">${it.sets.filter(work).map(s=>stx(x,s).replace(/ × /g,'×')).join('\u2002')}</span>${rc?'<b class="t13">Record</b>':''}${ic('checkmark',18)}</button>`};
const gyFoot=(R,m,o,c)=>{const it=o.items[c.at(-1)],i=c.at(-1),x=X(it.ex);return`<div class="gf"><button data-a="gyset" data-i="${R},${c.join('.')}">Add set</button><span class="g1"></span>${m=='plan'?c.map(k=>reps(X(o.items[k].ex))?`<button data-a="gyrange" data-i="${R},${k}">${rng(o.items[k]).join('–')} reps</button>`:'').join(''):''}${m=='done'?'':`<button data-a="gyrest" data-i="${R},${i}">${it.rest?`Rest ${hms(it.rest)}${c.length>1?c.length>2?' after all':' after both':''}`:'No rest'}</button>`}</div>`};
/** Jeden cvik: hlavička, poznámky, popisky sloupců, série. */
function gyEx(R,m,o,i,A,cur,lab){
 const it=o.items[i],x=X(it.ex),g=gyGoal(it),P=gyPrev(it.ex,o),q=R+','+i,F=flds(x),G=gyGrid(x,m),rc=m=='plan'?[]:gyRec(it,o),tag=m=='done'||it.sets.length&&it.sets.every(s=>s.done)?'':gtag(it,g),nt=[x.note,it.rn,it.note].filter(Boolean);
 const W=it.sets.filter(s=>s.t=='W'),wf=m=='live'&&W.length&&W.every(s=>s.done)&&!it.wo;let n=0,wn=0,wd=0;
 return`<div class="gh"><button class="nm" data-a="gyname" data-lp="gyord" data-i="${q}">${A?`<i>${A}</i>`:''}${E(x.name)}</button>${tag?`<button class="sg" data-a="gysug" data-i="${q}">${tag}</button>`:''}<button class="more" data-a="gymore" data-i="${q}" aria-label="${E(x.name)}, more">${ic('ellipsis',20)}</button></div>${nt.map(t=>`<button class="nt" data-a="gynote" data-i="${q}">${E(t)}</button>`).join('')}
 ${lab?`<div class="gr hd ${G}"><span></span><span>${m=='done'?'Before':'Last'}</span>${F.map(k=>`<span>${GC[k](x)}</span>`).join('')}${G.includes('q')?'<span>RIR</span>':''}<span></span></div>`:''}
 ${it.sets.map((s,j)=>{const w=s.t=='W',k=w?wn++:n++,p=w?P?.W[k]:P?.N[k];if(w&&wf)return wd++?'':`<button class="gw" data-a="gywo" data-i="${q}"><b>W</b><span class="el">${W.map(z=>stx(x,z)).join('\u2003')}</span>${ic('checkmark',18)}</button>`;return gyRow(R,m,it,i,j,x,G,F,{g,p,cur:cur&&cur[0]==i&&cur[1]==j,no:w?'W':s.t=='N'?k+1:s.t,rc:rc[j]})}).join('')}
 ${m=='live'&&gyPl&&cur&&cur[0]==i&&plated(x)?gyPlates(it,cur[1],g):''}`}
function gyRow(R,m,it,i,j,x,G,F,c){
 const s=it.sets[j],q=[R,i,j].join(),id=q.replace(/[.,]/g,'-'),plan=m=='plan',done=m=='live'?!!s.done:!plan&&gyHas(s),open=m!='live'||done||c.cur,T=done?null:m=='done'?c.p:plan||c.cur||!done?m=='live'?tgt(it,j,c.g):auto(it,j,c.g):null,st=m=='live'?done?'dn':c.cur?'now':'':done?'dn':'';
 const qr=G.includes('q')&&s.t!='W',rr=s.rir??(done?null:s.t=='F'?0:c.p?.rir??null),strip=qr&&gyStrp==q;
 const cell=k=>{const pk=plan?'p'+k:k,v=s[pk],t=gyV(k,T?.[k]??(k=='w'&&x.type!='wr'&&x.type!='dw'&&x.type!='wd'?0:null))||'–';
  if(!open)return`<button class="v" data-a="gycell" data-i="${q},${k}">${gyV(k,v)||t}</button>`;
  const inp=`<input class="v" id="${id}-${pk}" data-k="${q},${k}" ${k=='s'?'data-on="gytm"':`data-p="${R}.items.${i}.sets.${j}.${pk}" data-n data-on="gyin"`} data-enter="gynext" inputmode="${k=='r'||k=='s'?'numeric':'decimal'}" enterkeyhint="next" aria-label="${GC[k](x)}, set ${c.no}" placeholder="${t}" value="${gyV(k,v)}" autocomplete="off">`;
  return k=='s'&&c.cur?`<span class="gs">${inp}<button data-a="gysw" data-i="${q}" aria-label="${S.act.sw?.q==q?'Stop':'Start'} stopwatch">${ic(S.act.sw?.q==q?'pause.fill':'play.fill',13)}</button></span>`:inp};
 const act=plan?'':m=='done'?done?'<span></span>':`<button class="no" data-a="gyfill" data-i="${q}" aria-label="Use the grey values, set ${c.no}"></button>`:done?`<button class="ok" data-a="gyun" data-i="${q}" aria-label="Set ${c.no} done, undo">${ic('checkmark',20)}</button>`:c.cur?`<button class="log" data-a="gylog" data-i="${q}"><span>Log</span></button>`:`<button class="no" data-a="gylog" data-i="${q}" aria-label="Log set ${c.no}"></button>`;
 return`<div class="gr ${G} ${st} ${strip?'rs':''} ${gyRc==q?'rec':''}" data-sw="gydel" data-i="${q}">${st=='now'?'<u class="lit"></u>':''}<button class="no1" data-a="gytype" data-i="${q}" aria-label="Set ${c.no}, type">${c.no}</button>${strip?`<span class="la">Reps left</span><span class="q5">${[0,1,2,3,4].map(v=>`<button class="${rr!=null&&r(rr)==v?'on':''}" data-a="gyrirv" data-i="${q},${v}">${v==4?'4+':v}</button>`).join('')}</span>`:`<button class="la ${done&&c.rc?'rk':''}" data-a="gylast" data-i="${q}" ${c.p?`aria-label="${done&&c.rc?'Record, last':'Last'} time ${E(gyLs(x,c.p))}"`:'disabled aria-hidden="true"'}>${done&&c.rc?'Record':c.p?gyLs(x,c.p):''}</button>${F.map(cell).join('')}${qr?`<button class="v ${s.rir==null&&!done?'':'set'}" data-a="gyrir" data-i="${q}" aria-label="Reps in reserve, ${rr==null?'not set':rr>=4?'4+':f(rr,1)}">${rr==null?'–':rr>=4?'4+':f(rr,1)}</button>`:G.includes('q')?'<span></span>':''}${act}`}</div>`}
/** Kotouče pod právě prováděnou sérií. */
const gyPlates=(it,j,g)=>{const x=X(it.ex),w=it.sets[j].w??tgt(it,j,g)?.w??0,P=plates(w,barOf(x));return`<button class="gp" data-a="gybars">${DRAW.bar(P.per,null,150,48)}<span class="t13">${P.per.map(k=>f(k)).join(' + ')||'Empty bar'}<br><span class="dim">${P.per.length?'each side':''}${P.per.length&&P.bar?', ':''}${P.bar?f(P.bar)+' kg bar':''}</span>${P.left?`<br><span class="dim">closest is ${f(P.kg)} kg</span>`:''}</span></button>`};

// ---------- překreslení bez ztráty kurzoru ----------
/** Srovná živý strom s novým HTML. Do pole, ve kterém se píše, nesahá. */
function gyMorph(a,b){
 const A0=[...a.childNodes],B0=[...b.childNodes],n=Math.max(A0.length,B0.length);
 for(let k=0;k<n;k++){const x=A0[k],y=B0[k];if(!y){x.remove();continue}if(!x){a.append(y);continue}
  if(x.nodeName!=y.nodeName||x.nodeType==1&&(x.dataset?.m!=y.dataset?.m)){x.replaceWith(y);continue}
  if(x.nodeType!=1){if(x.data!=y.data)x.data=y.data;continue}
  if(x.isEqualNode(y))continue;
  for(const{name:q,value:v}of[...y.attributes])if(x.getAttribute(q)!==v)x.setAttribute(q,v);
  for(const{name:q}of[...x.attributes])if(!y.hasAttribute(q))x.removeAttribute(q);
  const foc=x==document.activeElement;
  if(x.nodeName=='INPUT'){if(x.type=='checkbox')x.checked=y.hasAttribute('checked');else if(!foc&&x.value!=y.getAttribute('value'))x.value=y.getAttribute('value')??'';continue}
  if(x.nodeName=='TEXTAREA'){if(!foc&&x.value!=y.value)x.value=y.value;continue}
  gyMorph(x,y);if(x.nodeName=='SELECT')x.value=y.value}}
let gyRev=0;
/** Překreslí jen změněné části otevřené obrazovky. Vše v tréninku volá tohle místo draw(). */
function gyPaint(){
 const o=topv(),el=$(o?'sheet':'view'),old=el.querySelector('.gr.now'),y0=old?.getBoundingClientRect().top,t=document.createElement('template');gyRev++;gyLive=1;
 try{t.innerHTML=o?Z[o.v](o):V[S.tab]()}catch(e){gyLive=0;log('gyPaint: '+(e?.stack||e));return draw()}
 gyLive=0;gyMorph(el,t.content);
 const nw=el.querySelector('.gr.now'),d=nw&&y0!=null?y0-nw.getBoundingClientRect().top:0;
 if(d&&Math.abs(d)<700&&!gyStill())nw.querySelector('.lit')?.animate([{transform:`translateY(${d}px)`},{transform:'none'}],{duration:220,easing:'cubic-bezier(.2,.8,.2,1)'});
 tick();save()}
const gyStill=()=>matchMedia('(prefers-reduced-motion:reduce)').matches,gyBlur=()=>{const a=document.activeElement;if(a?.matches?.('input,textarea,select'))a.blur()},gyEd=()=>{gyBlur();gyPaint()};
/** Doroluje na řádek, jen když není vidět. */
const gySee=(q='.gr.now',force)=>{const e=$('view').querySelector(q);if(!e)return;const b=e.getBoundingClientRect(),p=NV?{top:0,bottom:innerHeight}:$('phone').getBoundingClientRect(),lo=p.top+110,hi=p.bottom-190,d=force?b.top-lo-60:b.bottom>hi?b.bottom-hi+30:b.top<lo?b.top-lo-30:0;if(d)(NV?window:$('view')).scrollBy({top:d,behavior:gyStill()?'auto':'smooth'})};
const gyFocus=q=>{const e=document.querySelector(`[data-k="${q}"]`);if(e){e.focus({preventScroll:!NV});e.select?.()}};
/** Zastaví stopky před přesunem řádků, naměřený čas zůstane v sérii. */
const gySwx=o=>{if(o.sw)A.gysw(o.sw.q,null,1)};
/** Vrátí cviky do stavu před změnou. Série jsou tytéž objekty, takže co se mezitím odcvičilo, zůstane. Zůstane i to, co po změně přibylo: série u svého cviku, zapsané série vyměněného cviku jako cvik na konci. Jiné rutiny ani tréninku se nedotkne. */
const gyUndo=(R,t)=>{const o=gyAt(R),m=gyMode(R);gySwx(o);const c=o.items.map(i=>[i,{...i},[...i.sets]]),u=o.cur&&[...o.cur],old=new Set(c.flatMap(q=>q[2]));return()=>{const at=new Set(o.items.flatMap(i=>i.sets));toast(t,()=>{if(gyAt(R)!=o)return;gySwx(o);
 const E0=[];for(const i of o.items){const q=c.find(q=>q[0]==i),n=i.sets.filter(s=>!old.has(s)&&(!at.has(s)||(m=='live'?s.done:m=='done'&&gyHas(s))));if(n.length)q&&q[1].ex==i.ex?q[2].push(...n):E0.push({...i,ss:0,sets:n})}
 o.items=[...c.map(([i,p,L])=>{for(const k in i)delete i[k];return Object.assign(i,p,{sets:L})}),...E0];if(u)o.cur=u})}};

// ---------- akce v tabulce ----------
Object.assign(A,{
 gylog(q){
  gyBlur();const{o:a,it,i,j,s,x}=gyQ(q);if(!s)return;if(a.sw?.q==q)A.gysw(q,null,1);
  const T=tgt(it,j,gyGoal(it)),F=flds(x);for(const k of F)if(s[k]==null){const v=T?.[k];if(v!=null)s[k]=v}
  if(F[0]=='w'&&s.w==null&&x.type!='wr')s.w=0;
  const miss=F.find(k=>k=='w'?s.w==null:x.type=='dd'||x.type=='st'?!s.d&&!s.s&&!s.r:!s[k]);
  if(miss){a.cur=[i,j];gyPaint();gyh('warning');return gyFocus(q+','+miss)}
  if(S.me.rir&&reps(x)&&s.t!='W'&&s.rir==null)s.rir=s.t=='F'?0:gyPrev(it.ex,a)?.N[it.sets.slice(0,j).filter(work).length]?.rir??null;
  s.done=1;gyStrp='';const rec=gyRec(it,a)[j];if(a.li!=i)a.items.forEach(z=>delete z.op);a.li=i;delete it.wo;const n=a.cur=gyNext(a,i);
  // Pauza po poslední sérii kola, ne před drop setem a ne na konci tréninku.
  const C=gyCards(a.items).find(c=>c.includes(i)),mid=n&&C.length>1&&C.includes(n[0])&&C.indexOf(n[0])>C.indexOf(i),dr=n&&a.items[n[0]].sets[n[1]].t=='D'&&n[0]==i,rest=C.length>1?a.items[C.at(-1)].rest:it.rest;
  if(S.me.arest&&rest&&n&&!mid&&!dr)gyRest(rest);else if(!n||dr)S.end=0;
  if(rec){gyRc=q;setTimeout(()=>{if(gyRc==q){gyRc='';if(!topv()&&S.tab==1)gyPaint()}},650)}gyh(rec?'success':'light');
  gyPaint();gySee();tap.t=performance.now()},
 gyun(q){const{o:a,i,j,s}=gyQ(q);s.done=0;a.cur=[i,j];if(a.li==i&&S.end)S.end=0;gyEd()},
 gycell(q){const{o:a,i,j}=gyQ(q);gyBlur();gyStrp='';a.cur=[i,j];gyPaint();gyFocus(q)},
 gylast(q){const{o:a,it,i,j,s,m}=gyQ(q),P=gyPrev(it.ex,a),w=s.t=='W',k=it.sets.slice(0,j).filter(z=>(z.t=='W')==w).length,p=w?P?.W[k]:P?.N[k];if(!p)return;const was={...s},K=flds(X(it.ex)).filter(f=>p[f]!=null).map(f=>[m=='plan'?'p'+f:f,p[f]]),ch=K.filter(([k,v])=>s[k]!==v);for(const[k,v]of ch)s[k]=v;if(m=='live'&&!s.done)a.cur=[i,j];gyh('select');if(ch.length&&(s.done||m!='live'||ch.some(([k])=>was[k]!=null)))toast('Copied from last time',()=>{for(const[k]of ch)was[k]==null?delete s[k]:s[k]=was[k]});gyEd()},
 gyfill(q){const{o,it,j,s}=gyQ(q),w=s.t=='W',k=it.sets.slice(0,j).filter(z=>(z.t=='W')==w).length,P=gyPrev(it.ex,o),p=(w?P?.W[k]:P?.N[k])||it.sets.slice(0,j).filter(gyHas).at(-1);if(p)for(const f of flds(X(it.ex)))s[f]??=p[f];gyEd();if(!gyHas(s))gyFocus(q+','+flds(X(it.ex))[0])},
 gyrir(q){const{o:a,i,j,s,m}=gyQ(q);gyBlur();if(m=='live'&&!s.done)a.cur=[i,j];gyStrp=gyStrp==q?'':q;gyPaint()},
 gyrirv(q){const{s,R,i,j}=gyQ(q),v=+sp(q)[3];s.rir=s.rir===v?null:v;gyStrp='';gyh('select');gyPaint()},
 gytype(q,el){const{it,j,s,m}=gyQ(q),set=t=>()=>{s.t=t;if(t=='F'&&m!='plan'&&(m=='done'||s.done))s.rir=0;gyEd()};gyBlur();menu(el,[...Object.entries(ST).map(([k,n])=>[n,set(k),{on:s.t==k}]),['Insert set above',()=>{if(m=='live')gySwx(S.act);it.sets.splice(j,0,{t:s.t});if(m=='live')S.act.cur=null;gyEd()},{ic:'plus'}],['Delete set',()=>A.gydel(q),{x:1,ic:'trash'}]])},
 gydel(q){const{R,o,it,i,j,s,m}=gyQ(q);if(!s)return;gySwx(o);it.sets.splice(j,1);if(m=='live')o.cur=null;gyStrp='';gyEd();toast('Set deleted',()=>{const z=gyAt(R);if(z!=o)return;const t=z.items.includes(it)?it:z.items[i];if(!t||t.ex!=it.ex)return;gySwx(z);t.sets.splice(j,0,s);if(m=='live')z.cur=null})},
 /** Přidá sérii, v supersetu ke všem cvikům. */
 gyset(q){const[R,c]=sp(q),o=gyAt(R),m=gyMode(R),C=c.split('.');for(const i of C){const S1=o.items[i].sets;S1.push({t:S1.at(-1)?.t=='D'?'D':'N'})}if(m=='live'&&!gyCur(o))o.cur=[+C[0],o.items[C[0]].sets.length-1];gyEd()},
 gywo(q){gyQ(q).it.wo=1;gyEd()},gyopen(q){const{it}=gyQ(q);it.op=1;gyEd()},
 gyname(q){const{it}=gyQ(q);gyBlur();Z.exd?push('exd',{i:it.ex}):push('exedit',{i:it.ex})},
 gyscr(){gySee('.gr.now',1)},
 gyadd(R){gyBlur();pickEx('Add exercises',ids=>{const o=gyAt(R);if(!o)return;o.items.push(...ids.map(e=>o.start&&o.rid?{...gyItem(e),rn:''}:gyItem(e)))})},
 /** Stopky u série na čas. Hodnota se počítá ze začátku, přežije i zavření aplikace. */
 gysw(q,_,quiet){const{o:a,s}=gyQ(q);if(a.sw&&a.sw.q!=q)gySwx(a);if(!s){a.sw=null;return}if(a.sw?.q==q){s.s=r((Date.now()-a.sw.t)/1e3);a.sw=null}else a.sw={q,t:Date.now()-(s.s||0)*1e3};if(!quiet){gyh('light');gyEd()}},
 gypltog(){gyPl=gyPl?0:1;gyPaint()}});
ON.gyin=()=>gyPaint();
/** Čas se píše jako na mikrovlnce: 130 = 1:30. */
ON.gytm=t=>{const{s,m}=gyQ(t.dataset.k),d=t.value.replace(/\D/g,'').replace(/^0+/,'').slice(-6),k=m=='plan'?'ps':'s';if(!d){t.value='';s[k]=null}else{const z=d.padStart(3,'0');t.value=z.slice(0,-2).replace(/^(\d+)(\d\d)$/,'$1:$2')+':'+z.slice(-2);const[c,b,a=0]=t.value.split(':').reverse();s[k]=+c+b*60+a*3600}gyPaint()};

// ---------- lišta nad klávesnicí ----------
// say('pad',{items}) ji nechá nakreslit iOS nad klávesnicí, klepnutí se vrátí přes FN.act('padtap',index). V náhledu ji kreslí tenhle soubor.
let gyPad=[],gyPt=null;
function padShow(t){
 const{it,x,m,s,j}=gyQ(t.dataset.k),k=sp(t.dataset.k)[3],F=flds(x),st=k=='w'?x.step||2.5:k=='s'?5:k=='d'?.1:1,last=k==F.at(-1),L=k=='s'?st+' s':f(st);gyPt=t;
 gyPad=[['−'+L,()=>gyStep(t,-st)],['+'+L,()=>gyStep(t,st)],k=='w'&&plated(x)&&m=='live'?['Plates',()=>A.gypltog()]:0,[last&&m=='live'&&!s.done?'Log':last&&(m=='live'||j==it.sets.length-1)?'Done':'Next',()=>A.gynext('',t)]].filter(Boolean);
 const items=gyPad.map(q=>q[0]);if(NV)return say('pad',{items});
 let p=$('gypad');if(!p){p=document.createElement('div');p.id='gypad';p.className='glass';p.addEventListener('pointerdown',e=>e.preventDefault());$('phone').append(p)}p.innerHTML=items.map((q,i)=>`<button data-a="padtap" data-i="${i}" class="${i==items.length-1?'st':''}">${q}</button>`).join('')}
const padHide=()=>{gyPt=null;gyPad=[];if(NV)say('pad',{items:[]});else $('gypad')?.remove()};
const gyStep=(t,d)=>{const k=sp(t.dataset.k)[3],P=v=>k=='s'?v.split(':').reverse().reduce((a,q,i)=>a+N(q)*60**i,0):N(v),v=Math.max(0,Math.round((P(t.value||t.placeholder.replace('–','0'))+d)*100)/100);t.value=k=='s'?hms(v).replace(/^0:0?/,'0:'):f(v);if(k=='s'){const q=gyQ(t.dataset.k);q.s[q.m=='plan'?'ps':'s']=v;t.value=hms(v);gyPaint()}else t.dispatchEvent(new Event('input',{bubbles:true}));gyh('select')};
A.padtap=i=>gyPad[+i]?.[1]();
/** Další pole: kg, opakování, pak zápis série. V rutině a hotovém tréninku pokračuje dalším řádkem. */
A.gynext=(_,t)=>{t=t?.dataset?.k?t:gyPt;if(!t)return;const{R,it,i,j,x,m,s}=gyQ(t.dataset.k),k=sp(t.dataset.k)[3],F=flds(x),n=F[F.indexOf(k)+1];
 if(n)return gyFocus([R,i,j,n].join());if(m=='live'){t.blur();if(!s.done)A.gylog([R,i,j].join());return}
 if(it.sets[j+1])return gyFocus([R,i,j+1,F[0]].join());t.blur()};
/** Pole zmizelé při překreslení neohlásí focusout, lišta by zůstala i u cizích polí. */
const padGone=()=>{if(gyPad.length&&!document.activeElement?.dataset?.k)padHide()};AFTER.push(padGone);
document.addEventListener('focusin',e=>{if(!e.target.dataset?.k)padGone();else if(e.target.nodeName=='INPUT'){padShow(e.target);const t=e.target,v=t.value;setTimeout(()=>{if(document.activeElement==t&&t.value==v)t.select()},0)}});
document.addEventListener('focusout',e=>{if(e.target.dataset?.k)setTimeout(()=>{const a=document.activeElement;if(!a?.dataset?.k){padHide();if(e.target.isConnected&&document.querySelector('.gy'))gyPaint()}},0)});

// ---------- záložka Workout ----------
const gySets=q=>sumBy(q.items,i=>i.sets.filter(work).length);
/** Kdy a jak dlouho se rutina naposledy cvičila: {rid:{ts,d:[délky]}}. */
const gyRid=()=>memo('gyrid',()=>{const M={};for(let k=S.hist.length-1;k>=0;k--){const h=S.hist[k],z=M[h.rid]??={ts:h.ts,d:[]};if(z.d.length<5&&h.dur>300)z.d.push(h.dur)}return M});
const gyMin=q=>{const d=gyRid()[q.id]?.d||[];return r((d.length?avg(d):sumBy(q.items,i=>sumBy(i.sets,s=>40+(s.t=='W'?30:i.rest||60)))+180)/60)};
const gyAgo=t=>{const n=t?dayDiff(key(t),tk()):null;return n==null?'Not done yet':n<=0?'Today':n==1?'Yesterday':n<14?n+' days ago':n<70?r(n/7)+' weeks ago':dt(t)};
const gyCh=ic('chevron.right',13);
/** Proč je rutina na řadě: vybraná ručně, po které přišla, nebo první. */
const gyWhy=n=>{if(S.nxt==n.id)return'your choice';const l=S.hist.findLast(h=>S.rout.some(q=>q.id==h.rid&&!q.arch)),q=l&&S.rout.find(z=>z.id==l.rid),a=l&&gyAgo(l.ts);if(q)return`after ${q.name} ${/^\d+ [A-Z]/.test(a)?'on '+a:a.toLowerCase()}`;const o=S.fold.find(z=>z.id==gyFold(n));return'first in '+(o?o.name:'your routines')};
const gyFold=q=>S.fold.some(o=>o.id==q.fold)?q.fold:'',gyIn=id=>S.rout.filter(q=>!q.arch&&gyFold(q)==id);
const gyExN=q=>[...new Set(q.items.map(i=>X(i.ex).name))].join(', ');
const gyRow1=q=>`<div class="grt" data-sw="gyarch" data-i="${q.id}" data-rt="${q.id}"><button class="gt" data-a="gyedit" data-lp="gyrm" data-i="${q.id}"><b class="el">${E(q.name)}</b><small class="el">${E(gyExN(q))||'No exercises yet'}</small></button><button class="gsb" data-a="go" data-i="${q.id}" aria-label="Start ${E(q.name)}">Start</button><button class="gmo" data-a="gyrm" data-i="${q.id}" aria-label="${E(q.name)}, menu">${ic('ellipsis',20)}</button></div>`;
/** Sbalená složka: S.fold[].c, u rutin bez složky S.me.mrc. */
const gyShut=(i,v)=>{const o=S.fold.find(z=>z.id==i),p=o||S.me,k=o?'c':'mrc';if(v!==undefined)p[k]=v?1:0;return p[k]};
/** Složka s rutinami. id '' = My routines. Prázdná složka má vždy vidět, že existuje. */
const gyFoldV=(id,name)=>{const R=gyIn(id),c=gyShut(id);return`<section class="gfd" data-fd="${id}"><div class="gfh"><button class="gft" data-a="gyftog" data-i="${id}" aria-expanded="${!c}">${ic(c?'chevron.right':'chevron.down',15)}<b class="el">${E(name)}</b><small>${pl(R.length,'routine')}</small></button><button class="gmo" data-a="gyfm" data-i="${id}" aria-label="${E(name)}, folder menu">${ic('ellipsis',20)}</button></div>${c?'':`<div class="card gl">${R.map(gyRow1).join('')}<button class="gar" data-a="gynewin" data-i="${id}">${ic('plus',16)}Add routine</button></div>`}</section>`};
/** Po uložení ukáže, kde nová složka nebo rutina je. */
const gyShow=(k,id)=>{if(!topv())document.querySelector(`#view [data-${k}="${id}"]`)?.scrollIntoView({block:'center'})};
V[1]=()=>{
 gyFresh();if(S.act)return gyLiveV(S.act);
 const n=nextUp(),arch=S.rout.filter(q=>q.arch).length,own=S.ex.filter(x=>!x.arch).length,ln=(a,t,v)=>`<button class="gwk" data-a="${a}"><b class="g1">${t}</b><span class="t13 dim">${v}</span>${ic('chevron.right',14)}</button>`;
 return head('Workout',{k:'big',r:hb('ellipsis','gyplus','','More')})+btn('Start empty workout','go','','fill ggo')+(typeof hvCard=='function'?hvCard():'')
 +`<div class="sec"><h2>Routines</h2></div><div class="gnb"><button data-a="gyedit" data-i="">${ic('list.bullet',17)}New routine</button><button data-a="gyfnew">${ic('folder',17)}New folder</button></div>`
 +(n&&S.me.nxc?`<section class="card gnx" data-a="gyedit" data-lp="gyrm" data-i="${n.id}"><button class="gt" data-a="gyedit" data-lp="gyrm" data-i="${n.id}"><small class="el">Next up, ${E(gyWhy(n))}</small><b class="el">${E(n.name)}</b></button><button class="gch" data-a="gynxt">Change</button><button class="gsb" data-a="go" data-i="${n.id}">Start</button></section>`:'')
 +S.fold.map(o=>gyFoldV(o.id,o.name)).join('')+(gyIn('').length||!S.fold.length?gyFoldV('','My routines'):'')
 +(!S.rout.length&&Z.imp?btn('Import from Hevy','gyimp','','line'):'')
 +'<div class="gsp"></div>'+ln('gylibr','Exercises',own)+(arch?ln('gyarchl','Archived routines',arch):'')+gyWeeks()};
/** Tréninky za 8 týdnů, skupina čárek za týden. */
const gyWeeks=()=>{const m0=monday(tk()),W=Array.from({length:8},()=>[]);let n=0;for(let k=S.hist.length-1;k>=0;k--){const w=r(dayDiff(monday(key(S.hist[k].ts)),m0)/7);if(w>7)break;if(w>=0){W[7-w].push(1);n++}}return n?`<button class="gwk" data-a="gycal"><span class="t13 dim g1">${pl(n,'workout')} in 8 weeks${gyCh}</span>${DRAW.tally(W,16)}</button>`:''};

// ---------- běžící trénink ----------
const gyLiveV=a=>{const s=gyStat(a),c=gyCur(a),big=s.t>36?{pitch:3,gap:3,w:1.5}:s.t>22?{pitch:4,gap:4}:{};
 const T=a.items.map((it,i)=>{const R=gyRec(it,a),cj=c&&c[0]==i?it.sets.findIndex((z,j)=>j>=c[1]&&work(z)&&!z.done):-1;return it.sets.map((z,j)=>work(z)?z.done?R[j]?2:1:cj==j?3:0:-1).filter(v=>v>=0)}).filter(q=>q.length);
 return head(NV?a.name:hms(gyEl(a)),{k:'live',l:hb(a.pause?'play.fill':'pause.fill','pau','',a.pause?'Resume':'Pause'),r:hb('','fin','','Finish',{st:1})})
 +`<div class="glh"><button class="t20 el" data-a="gywn">${E(a.name)}</button><button class="gta" data-a="gyscr" aria-label="${s.n} of ${s.t} sets, show the current one">${DRAW.tally(T,16,big)}</button><span class="t13 dim">${s.n}/${s.t}</span><b class="t13">${kg(s.v)}</b></div>${a.pause?'<p class="note">Paused</p>':''}${a.note?`<button class="gwn" data-a="gywn">${E(a.note)}</button>`:''}
 ${a.items.length?'':`<p class="empty">Add the first exercise.</p>`}${workoutTable('act')}<button class="gdis" data-a="gydrop">Discard workout</button>`};
/** Spustí pauzu na n sekund, 0 ji zruší. Upozornění plánuje TICK podle S.end. */
const gyRest=n=>{S.end=n?Date.now()+n*1e3:0;if(S.act)S.act.rt=n||0};
let gyAc=null;
/** Dvě krátká pípnutí na konci pauzy, jen když je aplikace otevřená. Jinak zazní upozornění iOS. */
const gyBeep=()=>{try{gyAc??=new(window.AudioContext||window.webkitAudioContext)();gyAc.resume();for(const t of[0,.22]){const o=gyAc.createOscillator(),g=gyAc.createGain(),n=gyAc.currentTime+t;o.frequency.value=880;g.gain.setValueAtTime(.0001,n);g.gain.exponentialRampToValueAtTime(.25,n+.01);g.gain.exponentialRampToValueAtTime(.0001,n+.16);o.connect(g).connect(gyAc.destination);o.start(n);o.stop(n+.18)}}catch(e){log('beep: '+err(e))}};
let gyLe=0,gyAw=null,gyLv='{}';
/** Živá aktivita: {name,start,pause (ms, start posunutý o pauzy),ex cvik,set 'Set 2 of 3',target '87.5 × 7',rest konec pauzy ms nebo 0,total délka pauzy s,done,sets série hotové a všechny}. Posílá se jen změna, {} po konci. */
function liveSync(){
 if(!NV)return;const a=S.act;let d={};
 if(a){const c=gyCur(a),it=c&&a.items[c[0]],s=gyStat(a);d={name:a.name,start:a.start+a.off,pause:a.pause||0,ex:it?X(it.ex).name:'',set:it?`${it.sets[c[1]].t=='W'?'Warm-up':'Set'} ${it.sets.slice(0,c[1]+1).filter(z=>(z.t=='W')==(it.sets[c[1]].t=='W')).length} of ${it.sets.filter(z=>(z.t=='W')==(it.sets[c[1]].t=='W')).length}`:'',target:'',rest:S.end>Date.now()?S.end:0,total:a.rt||0,done:s.n,sets:s.t};
  if(it){const t=tgt(it,c[1],gyGoal(it)),z=it.sets[c[1]],q={};for(const k of flds(X(it.ex)))q[k]=z[k]??t?.[k];if(gyHas(q))d.target=stx(X(it.ex),q)}}
 const k=JSON.stringify(d);if(k!=gyLv){gyLv=k;say('live',d)}}
let gyLk='';
TICK.push(()=>{
 if(S.act&&S.act.sw){const e=document.querySelector(`[data-k="${S.act.sw.q},s"]`);if(e&&document.activeElement!=e)e.value=hms((Date.now()-S.act.sw.t)/1e3)}
 if(S.end&&S.end<=Date.now()){const l=Date.now()-S.end;S.end=0;save();if(l<3e3&&!document.hidden){gyh('warning');if(S.me.snd)gyBeep()}}
 if(S.end!=gyLe){gyLe=S.end;say('rest',{s:Math.max(0,(S.end-Date.now())/1e3),sound:!!S.me.snd})}
 const on=!!(S.act&&S.me.awake&&!S.act.pause);if(on!==gyAw){gyAw=on;say('awake',{on})}
 if(!NV&&S.act&&!topv()&&S.tab==1){const b=$('view').querySelector('.top .ht b');if(b)b.textContent=hms(gyEl(S.act))}
 const k=[gyRev,S.end,S.act?.pause,S.act?.start,!!S.act,S.stk.length].join();if(k!=gyLk){gyLk=k;liveSync()}});
AFTER.push(()=>gyRev++);
Object.assign(A,{
 rm15(){S.end-=15e3;if(S.end<Date.now())S.end=0;tick();save()},rp15(){S.end=Math.max(Date.now(),S.end)+15e3;if(S.act)S.act.rt=Math.max(S.act.rt||0,r((S.end-Date.now())/1e3));tick();save()},skip(){S.end=0;tick();save()},
 pau(){const a=S.act;if(!a)return;if(a.pause){a.off+=Date.now()-a.pause;a.pause=0}else a.pause=Date.now();gyh('select');gyEd()},
 /** Spustí rutinu, bez id prázdný trénink. */
 go(i){
  S.stk=[];S.tab=1;if(S.act){draw();return toast('A workout is already running')}
  const q=S.rout.find(z=>z.id==i);S.act={rid:q?.id||'',name:q?.name||'Workout',start:Date.now(),off:0,pause:0,note:'',items:q?clone(q.items).map(z=>({...z,rn:z.note||'',note:''})):[],cur:null};
  gyStrp='';gyPl=0;gyh('medium');draw();if(!q)A.gyadd('act')},
 gydrop(_,el){sure(el,'Discard this workout?','Discard workout',()=>{S.act=null;S.gyf=null;S.end=0;padHide();draw()})},
 gywn(){push('gywname')},gycal(){push('cal')},gyimp(){push('imp')},
 /** Která rutina je další: platí do příštího dokončeného tréninku, i pro widget. */
 gynxt(_,el){const c=nextUp();menu(el,[...S.rout.filter(q=>!q.arch).map(q=>[q.name,()=>{S.nxt=q.id;draw()},{on:q.id==c?.id}]),S.nxt&&['Back to rotation',()=>{S.nxt='';draw()},{ic:'arrow.counterclockwise'}],['Hide this card',()=>{S.me.nxc=0;draw();toast('Hidden, back in Training settings',()=>S.me.nxc=1)},{ic:'xmark'}]],'Do next')},
 gyplus(_,el){menu(el,[['Exercises',()=>push('gylib'),{ic:'book'}],['Log a past workout',()=>A.gypast(''),{ic:'calendar'}],S.fold.length>1&&['Reorder folders',()=>A.gyford(),{ic:'folder'}],Z.imp&&['Import from Hevy',()=>push('imp'),{ic:'square.and.arrow.down'}],['Training settings',()=>push('gymset'),{ic:'gearshape'}]])},
 // složky a rutiny
 gyedit(i){push('rout',{i})},gynewin(f){push('rout',{i:'',f})},gyarchl(){push('gyarc')},gylibr(){push('gylib')},gyfnew(){push('gyfold',{i:''});$('gyfn')?.focus()},
 gyftog(i){gyShut(i,!gyShut(i));gyh('select');draw()},
 gyford(){reorder('Reorder folders',S.fold.map(z=>z.name),p=>S.fold=p.map(k=>S.fold[k]))},
 gyfm(i,el){const o=S.fold.find(z=>z.id==i),R=gyIn(i);menu(el,[['Add routine',()=>push('rout',{i:'',f:i}),{ic:'plus'}],o&&['Rename',()=>{push('gyfold',{i});$('gyfn')?.focus()},{ic:'pencil'}],R.length>1&&['Reorder routines',()=>reorder('Reorder routines',R.map(q=>q.name),p=>{const at=R.map(q=>S.rout.indexOf(q)).sort((a,b)=>a-b);p.forEach((k,n)=>S.rout[at[n]]=R[k])}),{ic:'arrow.up.arrow.down'}],S.fold.length>1&&['Reorder folders',()=>A.gyford(),{ic:'folder'}],o&&['Delete folder',()=>{const was=[...S.fold],M=S.rout.filter(q=>q.fold==i);S.fold=S.fold.filter(z=>z.id!=i);M.forEach(q=>q.fold='');draw();toast(M.length?'Folder deleted, routines kept':'Folder deleted',()=>{S.fold=was;M.forEach(q=>q.fold=i)})},{x:1,ic:'trash'}]],o?.name||'My routines')},
 gyrm(i,el){const q=S.rout.find(z=>z.id==i);if(!q)return;const ed=topv()?.v=='rout';menu(el,[['Start',()=>A.go(i),{ic:'play.fill'}],!ed&&['Edit',()=>push('rout',{i}),{ic:'pencil'}],['Duplicate',()=>{const c=clone(q);c.id=uid();c.name+=' copy';S.rout.splice(S.rout.indexOf(q)+1,0,c);S.stk=[];draw();toast('Duplicated')},{ic:'doc.on.doc'}],['Move to folder',()=>menu(el,[...[...S.fold,{id:'',name:'My routines'}].map(o=>[o.name,()=>{gyMove(q,o.id);draw();gyShow('rt',i)},{on:gyFold(q)==o.id}]),['New folder',()=>{push('gyfold',{i:'',mv:i});$('gyfn')?.focus()},{ic:'plus'}]],'Move to'),{ic:'folder'}],['Share as text',()=>gyShare(q),{ic:'square.and.arrow.up'}],['Archive',()=>A.gyarch(i),{ic:'square.and.arrow.down'}],['Delete',()=>{const n=S.rout.indexOf(q);S.rout.splice(n,1);S.gyr=null;S.stk=[];draw();toast(`Deleted ${q.name}`,()=>S.rout.splice(n,0,q))},{x:1,ic:'trash'}]],q.name)},
 gyarch(i){const q=S.rout.find(z=>z.id==i);q.arch=1;if(topv()?.v=='rout'){S.gyr=null;S.stk=[]}draw();toast(`Archived ${q.name}`,()=>delete q.arch)},
 gyback(i){const q=S.rout.find(z=>z.id==i);delete q.arch;if(!S.rout.some(z=>z.arch))S.stk.pop();draw()}});
/** Rutina jako text pro kamaráda nebo trenéra. */
const gyText=q=>{let L=0;return[q.name,q.note,'',...gyCards(q.items).flatMap(c=>{const A=c.length>1?String.fromCharCode(65+L++):'';return c.map((i,k)=>{const it=q.items[i],x=X(it.ex),w=it.sets.filter(work),W=it.sets.length-w.length,p=w.every(s=>s.pw!=null||s.pr!=null);return`${A?A+(k+1)+' ':''}${x.name}: ${W?pl(W,'warm-up')+', ':''}${p&&w.length?w.map(s=>stx(x,{w:s.pw,r:s.pr,s:s.ps,d:s.pd})).join(', '):pl(w.length,'set')+(reps(x)?` of ${rng(it).join('–')}`:'')}${it.rest?', rest '+hms(it.rest):''}${it.note?'\n  '+it.note:''}`})})].filter((t,i)=>t||i==2).join('\n')};
const gyShare=q=>{const text=gyText(q);if(NV)return nat('share',{name:q.name.replace(/[\/\\:]/g,'-')+'.txt',text}).catch(e=>toast(err(e)));navigator.clipboard?.writeText(text).then(()=>toast('Copied as text'),()=>toast('Could not copy'))};
Z.gyarc=()=>head('Archived routines')+`<section class="card">${S.rout.filter(q=>q.arch).map(q=>row(q.name,{s:gyAgo(gyRid()[q.id]?.ts),r:`<button class="pill" data-a="gyback" data-i="${q.id}">Restore</button>`})).join('')}</section>`;
/** Přesune rutinu, i v otevřeném editoru: samotný přesun není neuložená změna. */
const gyMove=(q,id)=>{q.fold=id;gyShut(id,0);if(S.gyr?.src==q.id){const same=gyRo()==S.gyr.o0;S.gyr.fold=id;if(same)S.gyr.o0=gyRo()}};
Z.gyfold=o=>{const f=S.fold.find(z=>z.id==o.i);o.n??=f?.name||'';return head(f?'Rename folder':'New folder',{x:1,r:hb('','gyfsave','','Save',{st:1})})+text(`stk.${S.stk.length-1}.n`,o.n,'Folder name',{enter:'gyfsave',id:'gyfn',c:'ttl'})+btn(f?'Save':'Create folder','gyfsave')};
A.gyfsave=()=>{const o=topv(),n=(o.n||'').trim();if(!n){$('gyfn').focus();return toast('Give the folder a name')}const f=S.fold.find(z=>z.id==o.i),id=f?f.id:uid();if(f)f.name=n;else{S.fold.push({id,name:n});if(o.ed&&S.gyr)S.gyr.fold=id;const q=o.mv&&S.rout.find(z=>z.id==o.mv);if(q)gyMove(q,id)}pop();if(!f)gyShow('fd',id)};
Z.gywname=()=>S.act?head('Workout',{x:1})+text('act.name',S.act.name,'Name')+area('act.note',S.act.note,'Note for this workout',4):head('');

// ---------- nabídka cviku a její listy ----------
const gyRests=[0,30,60,90,120,150,180,240,300];
Object.assign(A,{
 gymore(q,el){
  const{R,o,it,i,x,m}=gyQ(q),I=o.items,C=gyCards(I).find(c=>c.includes(i));gyBlur();
  menu(el,[['Note',()=>push('gynote',{p:q}),{ic:'note.text'}],x.type=='wr'&&m!='done'&&['Warm-up sets',()=>push('gywarm',{p:q}),{ic:'flame'}],m!='done'&&[it.rest?`Rest ${hms(it.rest)}`:'Rest off',()=>A.gyrest(q,el),{ic:'timer'}],m!='done'&&reps(x)&&[`Reps ${rng(it).join('–')}`,()=>A.gyrange(q),{ic:'target'}],
   I.length>C.length&&[C.length>1?'Add to superset':'Superset with',()=>menu(el,I.map((z,k)=>C.includes(k)?0:[X(z.ex).name,()=>gyPair(q,k)]).filter(Boolean),'Superset with'),{ic:'link'}],
   C.length>1&&['Leave superset',()=>{const u=gyUndo(R,'Superset removed'),k=C.indexOf(i);if(k==0)it.ss=0;else if(k==C.length-1)I[i-1].ss=0;else{it.ss=0;I.splice(C.at(-1),0,...I.splice(i,1))}if(m=='live')o.cur=null;gyEd();u()},{ic:'xmark'}],
   I.length>1&&['Reorder',()=>A.gyord(q),{ic:'arrow.up.arrow.down'}],['Replace',()=>pickEx('Replace '+x.name,ids=>gySwap(R,i,ids[0]),{one:1}),{ic:'arrow.left.arrow.right'}],
   Z.exd&&['History',()=>push('exd',{i:it.ex}),{ic:'chart.xyaxis.line'}],['Edit exercise',()=>push('exedit',{i:it.ex}),{ic:'pencil'}],
   ['Remove',()=>{const u=gyUndo(R,`Removed ${x.name}`);if(i&&I[i-1].ss&&!it.ss)I[i-1].ss=0;I.splice(i,1);if(m=='live'){o.cur=null;delete o.li}gyEd();u()},{x:1,ic:'trash'}]],x.name)},
 gyrest(q,el){const{it,x}=gyQ(q),set=n=>()=>{it.rest=n;gyEd()},V=[...new Set([...gyRests,it.rest||0])].sort((a,b)=>a-b);gyBlur();menu(el,[...V.map(n=>[n?hms(n):'No rest',set(n),{on:n==(it.rest||0)}]),['Other',()=>A.gyrange(q)]],'Rest after '+x.name)},
 gyrange(q){push('gyopt',{p:q})},gynote(q){push('gynote',{p:q})},gysug(q){gyBlur();push('gysugg',{p:q})},
 gyord(q){const{R,o,m}=gyQ(q),I=o.items,g=I.map((_,i)=>gyCards(I).findIndex(c=>c.includes(i)));if(I.length<2)return;gyBlur();reorder('Reorder exercises',I.map(z=>X(z.ex).name),p=>{gySwx(o);o.items=p.map(k=>I[k]);o.items.forEach((z,n)=>z.ss=n<p.length-1&&g[p[n]]==g[p[n+1]]?1:0);if(m=='live'){o.cur=null;delete o.li}})}});
/** Vymění cvik. Co je zapsané, neztratí se: v běžícím tréninku zůstanou hotové série u původního cviku a nový dostane zbytek, v hotovém se hodnoty přenesou, když mají stejná pole. */
const gySwap=(R,i,ex)=>{const o=gyAt(R),m=gyMode(R),z=o?.items[i],x=z&&X(z.ex),n=X(ex);if(!z||z.ex==ex)return;const D=m=='live'?z.sets.filter(s=>s.done&&gyHas(s)):[],u=gyUndo(R,D.length?'Replaced, logged sets kept':`Replaced ${x.name}`);let t=z;
 if(D.length){const L=z.sets.filter(s=>!D.includes(s)),C=gyCards(o.items).find(c=>c.includes(i));t={...z,note:'',sets:(L.length?L:z.sets.filter(work)).map(s=>({t:s.t}))};z.sets=D;if(C.length>1)z.ss=1;o.items.splice(i+1,0,t)}
 else z.sets=z.sets.map(s=>m=='done'&&flds(x).join()==flds(n).join()?s:{t:s.t});
 t.ex=ex;if(n.lo)t.lo=n.lo;if(n.hi)t.hi=n.hi;delete t.op;delete t.wo;if(m=='live'){o.cur=null;delete o.li}u()};
/** Spojí cvik s jiným: druhý se přesune hned za jeho superset. */
const gyPair=(q,k)=>{const{R,o,it,i,m}=gyQ(q),I=o.items,u=gyUndo(R,'Superset made'),z=I[k];if(k&&I[k-1].ss&&!z.ss)I[k-1].ss=0;z.ss=it.ss;I.splice(k,1);it.ss=1;I.splice(I.indexOf(it)+1,0,z);if(m=='live')o.cur=null;gyEd();u()};
const gyNo=()=>head('')+empty('This exercise is no longer here.','Back','close');
Z.gynote=o=>{const{R,it,i,x,m}=gyQ(o.p);if(!it)return gyNo();const e=S.ex.indexOf(x),P=`${R}.items.${i}.`;return head(x.name,{x:1})+(m=='plan'?`<div class="sec"><h2>In this routine</h2></div>${area(P+'note',it.note,'Seat 4, pause at the chest',3)}`:`<div class="sec"><h2>This workout</h2></div>${area(P+'note',it.note,'How it went',3)}${m=='live'&&S.act.rid?`<div class="sec"><h2>In this routine</h2></div>${area(P+'rn',it.rn,'Shown every time in this routine',3)}`:''}`)+(e<0?'':`<div class="sec"><h2>Always with this exercise</h2></div>${area(`ex.${e}.note`,x.note,'Grip, seat, cues',3)}`)};
Z.gyopt=o=>{const{R,it,i,x}=gyQ(o.p);if(!it)return gyNo();const P=`${R}.items.${i}.`,e=S.ex.indexOf(x);return head(x.name,{x:1})+card((reps(x)?field('Reps from',P+'lo',it.lo,'',{int:1})+field('Reps to',P+'hi',it.hi,'',{int:1}):'')+field('Rest',P+'rest',it.rest,'s',{int:1})+(e>=0&&(TY[x.type]||[]).includes('w')?field('Weight step',`ex.${e}.step`,x.step,'kg'):''))+btn('Use in every routine','gyall',o.p,'line')};
A.gyall=q=>{const{it,x}=gyQ(q);if(it.lo&&it.hi&&it.hi<it.lo)[it.lo,it.hi]=[it.hi,it.lo];const K=['lo','hi','rest'],L=[x,...S.rout.flatMap(w=>w.items.filter(z=>z.ex==it.ex))],was=L.map(z=>K.map(k=>z[k])),n=L.length-1;for(const z of L)for(const k of K)z[k]=it[k];save();toast(n?`Set in ${pl(n,'place')}`:'Saved as default',()=>L.forEach((z,i)=>K.forEach((k,j)=>was[i][j]===undefined?delete z[k]:z[k]=was[i][j])))};
/** Rozcvička: pracovní váha a schéma, vloží série W před první pracovní. */
Z.gywarm=o=>{const{it,x,m}=gyQ(o.p);if(!it)return gyNo();const j=it.sets.findIndex(work),g=gyGoal(it),k=m=='plan'?'pw':'w';o.w??=it.sets[j]?.[k]??(j<0?0:tgt(it,j,g)?.w)??0;return head('Warm-up',{x:1})+card(field('Working weight',`stk.${S.stk.length-1}.w`,o.w,'kg',{on:'gywarm'}))+`<div id="gywl">${gyWl(o.w,x)}</div>`+btn(`Insert ${pl(WU().length,'set')}`,'gywins',o.p)+btn('Change the scheme','gywsch','','line')};
const gyWl=(w,x)=>card(WU().map(q=>{const s=wset(x,w,q);return`<div class="row"><span class="dim gpc">${f(q[0])}%</span><b class="g1">${f(s.w)} kg × ${s.r}</b>${plated(x)&&s.w?`<small>${plates(s.w,barOf(x)).per.map(k=>f(k)).join(' + ')||'Empty bar'}</small>`:''}</div>`}).join(''));
ON.gywarm=()=>{const o=topv();$('gywl').innerHTML=gyWl(o.w,gyQ(o.p).x)};
Object.assign(A,{gywsch(){push('gywu')},gywins(q){const{it,x,m,o}=gyQ(q),w=topv().w||0,j=it.sets.findIndex(work),p=m=='plan';it.sets=[...it.sets.filter(s=>s.t=='W'&&s.done),...WU().map(z=>{const s=wset(x,w,z);return p?{t:'W'}:{t:'W',w:s.w,r:s.r}}),...it.sets.filter(work)];if(p&&w&&j>=0&&it.sets.find(work).pw!=null)it.sets.find(work).pw=w;if(m=='live')o.cur=[gyQ(q).i,it.sets.findIndex(s=>!s.done)];delete it.wo;pop()}});
/** Návrh: osm posledních tréninků, cíl tečkovaně, důvod jednou větou. */
Z.gysugg=o=>{const{it,x,m}=gyQ(o.p);if(!it)return gyNo();const g=gyGoal(it),H=sess(it.ex).slice(-8),l=H.at(-1),wk=['weight','less','deload'].includes(g.k)&&!g.cut,mt=s=>wk?s.w||0:gyE(x,s),v=H.map(q=>Math.max(...q.sets.map(mt))),t=g.s.length?Math.max(...g.s.map(mt)):null,ls=l?.sets[0],mn=it.sets.some(s=>s.pw!=null||s.pr!=null);
 return head(x.name,{x:1})+card(`<div class="fx" style="align-items:baseline"><b class="n28 g1">${gtag(it,g)||'Planned'}</b>${g.s[0]?`<span class="dim">${stx(x,g.s[0])}</span>`:''}</div>${v.length?gyLine(v,t,wk?(x.type=='as'?'Assistance':'Weight'):reps(x)?'Estimated max':'Best'):''}<p>${E(g.why)}</p>`,'p')+(ls&&g.k!='first'?btn(`Use ${stx(x,ls)} instead`,'gyuse',o.p):'')+(mn?btn('Follow the suggestion','gyfree',o.p,'line'):'')+(H.length?sec('Last sessions')+card(H.slice(-5).reverse().map(q=>row(dt(q.ts),{v:`<span class="t13">${q.sets.map(s=>stx(x,s).replace(/ × /g,'×')).join('\u2002')}</span>`})).join('')):'')};
const gyLine=(v,t,lb)=>{const W=350,H=120,A0=[...v,...(t==null?[]:[t])],lo=Math.min(...A0),hi=Math.max(...A0),n=v.length+(t==null?0:1),q=a=>+a.toFixed(1),x=i=>q(n<2?W/2:6+i*(W-50)/(n-1)),y=a=>q(hi>lo?16+(hi-a)/(hi-lo)*(H-40):H/2),P=v.map((a,i)=>x(i)+','+y(a)),L=v.length-1;return`<svg class="d gli" width="100%" viewBox="0 0 ${W} ${H}" aria-hidden="true"><polyline class="lm" points="${P.join(' ')}"/>${v.map((a,i)=>`<circle class="k" cx="${x(i)}" cy="${y(a)}" r="${i==L?4:2.6}"/>`).join('')}${t==null?'':`<path class="lp" d="M${x(L)} ${y(v[L])}L${x(L+1)} ${y(t)}"/><circle class="h" cx="${x(L+1)}" cy="${y(t)}" r="4"/><text x="${q(x(L+1)+9)}" y="${q(y(t)+4)}">${f(t,lb=='Weight'||lb=='Assistance'?2:0)}</text>`}<text x="0" y="${H-2}">${lb}, last ${v.length}</text></svg>`};
/** Vrátí plán sérií cviku do stavu před změnou, odcvičeného se nedotkne. */
const gyPl0=it=>{const K=['pw','pr','ps','pd'],P=it.sets.map(s=>[s,K.map(k=>s[k])]);return()=>P.forEach(([s,v])=>K.forEach((k,n)=>v[n]==null?delete s[k]:s[k]=v[n]))};
Object.assign(A,{gyuse(q){const{it,x}=gyQ(q),l=sess(it.ex).at(-1),u=gyPl0(it);let n=0;for(const s of it.sets){if(!work(s))continue;const p=l.sets[Math.min(n++,l.sets.length-1)];if(s.done)continue;for(const k of flds(x))if(p[k]!=null)s['p'+k]=p[k]}pop();toast('Copied from last time',u)},gyfree(q){const{it}=gyQ(q),u=gyPl0(it);for(const s of it.sets)for(const k of['pw','pr','ps','pd'])delete s[k];pop();toast('Plan removed',u)}});

// ---------- výběr cviku ----------
let PIK=null;
/** Vybere cviky: pickEx('Add exercises', ids=>...). o.one = jen jeden, hned po klepnutí. */
function pickEx(t,fn,o={}){PIK={t,fn,one:o.one,q:'',m:'',e:'',sel:[]};push('gypick')}
const gyLastEx=()=>memo('gylex',()=>{const M=new Map;for(const[id,a]of index())M.set(id,a.at(-1).ts);return M});
/** Seznam cviků podle hledání a filtrů. Bez hledání jsou nahoře naposledy cvičené. */
function gyList(P,act){
 const L=gyLastEx(),q=nz(P.q).trim().split(/\s+/).filter(Boolean),al=S.ex.filter(x=>!x.arch&&(!P.m||has(x.p,P.m)||P.q&&has(x.s,P.m))&&(!P.e||x.eq==P.e)&&(!q.length||q.every(w=>nz(`${x.name} ${x.p.join(' ')} ${grp(x.p)} ${EQ[x.eq]?.[0]}`).includes(w)))),nm=(a,b)=>a.name.localeCompare(b.name),rec=q.length||P.m||P.e?[]:al.filter(x=>L.has(x.id)).sort((a,b)=>L.get(b.id)-L.get(a.id)).slice(0,8),rest=al.filter(x=>!rec.includes(x)).sort(nm);
 const one=x=>{const k=P.sel?.indexOf(x.id);return`<button class="row gpr" data-a="${act}" data-i="${x.id}" ${k>=0?'aria-pressed="true"':''}><span class="rt"><span>${E(x.name)}</span><small class="el">${E([grp(x.p),EQ[x.eq]?.[0]].filter(Boolean).join(', '))}</small></span>${k>=0?ic('checkmark',18):L.has(x.id)?`<small>${gyAgo(L.get(x.id)).replace(' ago','')}</small>`:''}${act=='gylibo'?ic('chevron.right',16):''}</button>`},cat=gyKnown(P),exact=S.ex.some(x=>!x.arch&&nz(x.name)==nz(P.q).trim()),mk=exact?'':`<button class="gadd" data-a="gynewex">${P.q.trim()?`Create “${E(P.q.trim())}”`:'New exercise'}</button>`;
 return(rec.length?sec('Recent')+card(rec.map(one).join('')):'')+(rest.length?(rec.length?sec('All'):'')+card(rest.map(one).join('')):rec.length?'':'')+(q.length?'':mk)+(cat.length?sec(S.ex.some(x=>!x.arch)?'Add from the library':'Library')+card(cat.map(c=>`<button class="row" data-a="gycatadd" data-i="${E(c.n)}"><span class="rt"><span>${E(c.n)}</span><small class="el">${E([grp(c.p||[]),EQ[c.eq]?.[0]].filter(Boolean).join(', '))}</small></span>${ic('plus',18)}</button>`).join('')):'')+(q.length?mk:'')}
/** Našeptávač názvů z catalog.js: [{name,p,s,eq,type}]. */
const gyCat=n=>typeof catSuggest=='function'&&n.trim()?catSuggest(n,8).map(c=>({...c,name:c.n})):[];
/** Známé cviky z catalog.js, které ještě nemá. Hledání dá nejbližší, filtr nebo prázdné pole všechny. */
const gyKnown=P=>{const have=new Set(S.ex.filter(x=>!x.arch).map(x=>nz(x.name))),L=P.q.trim()?gyCat(P.q).slice(0,8):memo('gycat',()=>[...catAll().L].sort((a,b)=>a.n<b.n?-1:1));return L.filter(c=>(!P.m||has(c.p,P.m))&&(!P.e||c.eq==P.e)&&!have.has(nz(c.n)))};
const gyFilt=P=>`<div class="gfl"><button class="${P.m?'on':''}" data-a="gyfmu">${E(P.m||'Any muscle')}${ic('chevron.down',13)}</button><button class="${P.e?'on':''}" data-a="gyfeq">${E(P.e?EQ[P.e][0]:'Any equipment')}${ic('chevron.down',13)}</button></div>`;
const gyFind=P=>`<div class="gse">${ic('magnifyingglass',17)}<input id="gyq" data-on="gyq" value="${E(P.q)}" placeholder="Search by name or muscle" aria-label="Search exercises" autocomplete="off" enterkeyhint="search"></div>${gyFilt(P)}`;
Z.gypick=()=>PIK?head(PIK.t,{x:1,r:PIK.sel.length?hb('','gypickok','',`Add ${PIK.sel.length}`,{st:1}):hb('plus','gynewex','','New exercise')})+gyFind(PIK)+gyList(PIK,'gypk'):gyNo();
let LIB=null;Z.gylib=()=>{LIB??={q:'',m:'',e:''};return head('Exercises',{r:hb('plus','gynewex','','New exercise')})+gyFind(LIB)+gyList(LIB,'gylibo')};
const gyP=()=>topv()?.v=='gylib'?LIB:PIK;
ON.gyq=t=>{gyP().q=t.value;gyPaint()};
Object.assign(A,{
 gypk(i){const P=PIK;if(P.one){PIK=null;S.stk.pop();P.fn([i]);return draw()}const k=P.sel.indexOf(i);k<0?P.sel.push(i):P.sel.splice(k,1);gyh('select');gyPaint()},
 gypickok(){const P=PIK;PIK=null;S.stk.pop();P.fn(P.sel);draw()},
 gylibo(i){Z.exd?push('exd',{i}):push('exedit',{i})},
 gyfmu(_,el){const P=gyP();gyBlur();menu(el,[['Any muscle',()=>{P.m='';gyPaint()},{on:!P.m}],...MU.map(m=>[m,()=>{P.m=m;gyPaint()},{on:P.m==m}])])},
 gyfeq(_,el){const P=gyP();gyBlur();menu(el,[['Any equipment',()=>{P.e='';gyPaint()},{on:!P.e}],...Object.entries(EQ).map(([k,[n]])=>[n,()=>{P.e=k;gyPaint()},{on:P.e==k}])])},
 gynewex(){const P=gyP();push('exedit',{i:'',n:P?.q.trim()||'',pk:topv()?.v=='gypick'?1:0})},
 gycatadd(n){const c=catInfo(n);if(!c)return;const x=gyNewEx(catOut(c,1)),old=S.ex.find(z=>z.arch&&nz(z.name)==nz(n));if(old)delete old.arch;else S.ex.push(x);const t=topv()?.v=='gylib';gyAfterNew((old||x).id);if(t)toast('Added '+n)}});
/** Doplní svaly, vybavení a typ podle názvu; u nejistého odhadu jen svaly. */
const gyFill=n=>{const c=n.trim()&&typeof catFind=='function'?catFind(n):null;return c?{name:n,p:c.p,s:c.s,...(c.sure?{eq:c.eq,type:c.type}:{})}:{name:n}};
const gyNewEx=(c={})=>{const g=guess(c.name||''),eq=c.eq||'osa',ty=c.type||'wr';return{id:uid(),name:c.name||'',p:[...(c.p?.length?c.p:g?.[1]||[])],s:[...(c.s?.length||c.p?.length?c.s||[]:g?.[2]||[])],eq,type:ty,step:c.step||S.me.steps[eq]||EQ[eq][1],img:''}};
/** Nový cvik se v otevřeném výběru rovnou zaškrtne. */
const gyAfterNew=id=>{if(topv()?.v!='gypick'||!PIK)return draw();PIK.q='';if(PIK.one)return A.gypk(id);PIK.sel.push(id);draw()};

// ---------- editor cviku ----------
const gyMs=(x,g)=>MG[g].some(m=>x.p.includes(m))?1:MG[g].some(m=>x.s.includes(m))?2:0;
/** Postava zepředu a zezadu, hlavní svaly inkoustem, vedlejší šedě. h výška, a akce po klepnutí na skupinu. */
const gyBody=(x,h=150,a='')=>{const G=[...new Set(x.p.map(m=>GR[m]))],G2=x.s.map(m=>GR[m]);return['f','b'].map(k=>`<svg class="d" height="${h}" width="${r(h*640/1400)}" viewBox="190 55 640 1400" aria-hidden="true"><path class="b" d="${BODY[k].o}"/>${Object.entries(BODY[k].m).map(([g,d])=>`<path class="${G.includes(g)?'k':G2.includes(g)?'m':'p'}" ${a?`data-a="${a}" data-i="${g}"`:''} d="${d}" style="stroke:var(--body);stroke-width:3"/>`).join('')}</svg>`).join('')};
Z.exedit=o=>{
 // Nezměněný návrh se bere vždy znovu, cvik se mezitím mohl změnit jinde (poznámka, fotka).
 if(!S.gyx||S.gyx.src!==(o.i||'')||!gyXd()){const x=S.ex.find(z=>z.id==o.i);S.gyx=x?{...clone(x),src:o.i}:{...gyNewEx(gyFill(o.n||'')),src:''};S.gyx.o0=JSON.stringify(S.gyx)}
 const x=S.gyx,w=(TY[x.type]||TY.wr).includes('w'),rp=reps(x),used=o.i&&index().has(o.i),g=o.g,sug=x.sug&&!o.i?gyCat(x.name).filter(c=>nz(c.name)!=nz(x.name)).slice(0,4):[];
 return head(o.i?'Edit exercise':'New exercise',{l:hb('','gyxx','','Cancel'),r:(o.i?hb('ellipsis','gyxm',o.i,'More'):'')+hb('','gyxs','','Save',{st:1})})
 +`<input class="full ttl" id="gyxn" data-p="gyx.name" data-on="gyxn" data-ch="gyxn2" placeholder="Name" aria-label="Exercise name" value="${E(x.name)}" autocomplete="off" enterkeyhint="done">`
 +(sug.length?card(sug.map(c=>`<button class="row" data-a="gyxc" data-i="${E(c.name)}"><span class="rt"><span>${E(c.name)}</span></span><small class="el">${E(grp(c.p||[]))}</small></button>`).join('')):'')
 +`<section class="card gmc"><div class="gbo">${gyBody(x,170,'gyxg')}</div>
 <div class="gmg">${MU.map(m=>`<button class="${['','k1','k2'][gyMs(x,m)]} ${g==m?'op':''}" data-a="gyxg" data-i="${m}" aria-label="${m}${['',', primary',', secondary'][gyMs(x,m)]||''}">${m}</button>`).join('')}</div>
 ${g?`<div class="ghd">${MG[g].map(m=>`<button data-a="gyxh" data-i="${E(m)}"><span class="g1">${m}</span><small>${x.p.includes(m)?'<b>Primary</b>':x.s.includes(m)?'Secondary':'Off'}</small></button>`).join('')}</div>`:''}</section>`
 +card(pick('Equipment','gyx.eq',x.eq,Object.entries(EQ).map(([k,[n]])=>[k,n]),{on:'gyxe'})+(used?row('Type',{v:`<span class="gdv">${TY[x.type]?.[0]}</span>`}):pick('Type','gyx.type',x.type,Object.entries(TY).map(([k,[n]])=>[k,n])))+(w?field('Weight step','gyx.step',x.step,'kg'):'')+(w&&x.type=='wr'&&['osa','mul','kot','jin'].includes(x.eq)?field('Bar weight','gyx.bar',x.bar,'kg',{keep0:1,z:0,ph:f(barOf({...x,bar:null}))}):'')+(w?tog('Weight is per side','gyx.one',x.one,{s:'Volume counts both sides'}):''))
 +card((rp?field('Reps from','gyx.lo',x.lo,'',{int:1,ph:S.me.lo})+field('Reps to','gyx.hi',x.hi,'',{int:1,ph:S.me.hi}):'')+field('Rest','gyx.rest',x.rest,'s',{int:1,keep0:1,ph:S.me.rest}))
 +card(tog('Photo','gyx.ph',gyPhOn(x),{s:'Only on the exercise page'})+(gyPhOn(x)?(gyOwn(x)?`<img class="gim" src="${E(gyOwn(x))}" data-im="${E(x.img)}" alt="Photo">`:'')+`<div class="gpb"><label class="gsb">${x.img?'Replace photo':'Add photo'}<input type="file" accept="image/*" data-file="gyxf"></label>${x.img?'<button class="gsb" data-a="gyxim">Remove</button>':''}</div>`:''))
 +area('gyx.note',x.note||'','Note shown in every workout',3)};
const gyXd=()=>{const x=S.gyx,c=({o0,sug,tm,te,...z})=>JSON.stringify(z);return!!x&&c(x)!=c(JSON.parse(x.o0||'{}'))};
ON.gyxn=()=>{S.gyx.sug=1;const x=S.gyx;if(!x.src&&!x.tm){const c=gyNewEx(gyFill(x.name));Object.assign(x,{p:c.p,s:c.s});if(!x.te&&x.name.trim())Object.assign(x,{eq:c.eq,type:c.type,step:c.step})}gyPaint()};ON.gyxn2=()=>{};
ON.gyxe=t=>{const x=S.gyx;x.te=1;x.step=S.me.steps[t.value]||EQ[t.value][1];if(t.value=='bez'&&x.type=='wr'&&!x.src)x.type='bw';if(t.value!='bez'&&x.type=='bw'&&!x.src)x.type='wr'};
ON.gyxf=async g=>{try{const d=await shrink(g,1600,.86),i=await imgSave(d);if(S.gyx)Object.assign(S.gyx,{img:i,ph:1});gyPaint()}catch(e){toast(err(e))}};
Object.assign(A,{
 gyxg(m){const o=topv();o.g=o.g==m?'':m;gyEd()},
 gyxh(m){const x=S.gyx;x.tm=1;if(x.p.includes(m)){x.p=x.p.filter(q=>q!=m);x.s.push(m)}else if(x.s.includes(m))x.s=x.s.filter(q=>q!=m);else x.p.push(m);gyh('select');gyPaint()},
 gyxc(n){const c=gyCat(S.gyx.name).find(z=>z.name==n);if(!c)return;const z=gyNewEx(c),x=S.gyx;Object.assign(x,{name:z.name,p:z.p,s:z.s,eq:z.eq,type:z.type,step:z.step,sug:0});gyEd()},
 gyxim(_,el){return sure(el,'Remove your photo?','Remove photo',()=>{Object.assign(S.gyx,{img:'',ph:1});gyPaint()})},
 gyxx(_,el){const end=()=>{S.gyx=null;pop()};gyXd()?sure(el,'Discard your changes?','Discard changes',end):end()},
 gyxs(){const{src,o0,sug,tm,te,...x}=S.gyx;x.name=x.name.trim();if(!x.name){$('gyxn').focus();return toast('Give it a name')}if(x.hi&&x.lo&&x.hi<x.lo)[x.lo,x.hi]=[x.hi,x.lo];for(const k of['lo','hi','rest','bar'])if(x[k]==null||x[k]===''||k!='rest'&&k!='bar'&&!x[k])delete x[k];x.step=x.step||2.5;const i=S.ex.findIndex(z=>z.id==x.id);if(i>=0&&S.ex[i].img&&S.ex[i].img!=x.img)imgDel(S.ex[i].img);i<0?S.ex.push(x):S.ex[i]=x;S.gyx=null;S.stk.pop();src?draw():gyAfterNew(x.id)},
 gyxm(i,el){menu(el,[['Duplicate',()=>{const x=clone(S.ex.find(z=>z.id==i));x.id=uid();x.name+=' copy';x.img='';delete x.ph;S.ex.push(x);S.gyx=null;S.stk.pop();push('exedit',{i:x.id})},{ic:'doc.on.doc'}],['Delete exercise',()=>gyxDel(i),{x:1,ic:'trash'}]])}});
/** Smazání cviku. Když má historii, jen se schová a historie zůstane čitelná. Vrátit jde vše. */
const gyxDel=i=>{const x=S.ex.find(z=>z.id==i),n=S.ex.indexOf(x),was=S.rout.map(q=>q.items);if(!x)return;const h=index().has(i)||S.act?.items.some(z=>z.ex==i);if(h)x.arch=1;else S.ex.splice(n,1);S.rout.forEach(q=>q.items=gyKeep(q.items,z=>z.ex!=i));if(S.gyr)S.gyr.items=gyKeep(S.gyr.items,z=>z.ex!=i);S.gyx=null;S.stk=S.stk.filter(o=>o.i!=i);draw();toast(`Deleted ${x.name}`,()=>{h?delete x.arch:S.ex.splice(n,0,x);S.rout.forEach((q,k)=>{if(was[k])q.items=was[k]})})};
A.xdel=gyxDel;

// ---------- editor rutiny ----------
const gyBlank=(o={})=>({src:'',id:uid(),name:'',fold:'',note:'',items:[],...o});
/** Rutina z odcvičeného tréninku, otevře editor. */
const routineFrom=h=>{S.gyr=gyBlank({name:h.name||'',items:gyStrip(h.items.map(z=>({...gyItem(z.ex),ss:z.ss||0,sets:z.sets.map(s=>({t:s.t=='F'?'N':s.t}))})))});S.gyr.o0='';S.stk=[];S.tab=1;push('rout',{i:''})};
const gyRo=()=>{const{o0,src,...z}=S.gyr;return JSON.stringify(z)};
Z.rout=o=>{
 // Při otevření zahodí návrh bez změn: rutinu mezitím mohl upravit Finish nebo Progress. Jen jednou, nabídky drží odkazy do S.gyr.
 if(!o.on){o.on=1;if(S.gyr&&gyRo()==S.gyr.o0)S.gyr=null}
 if(!S.gyr||S.gyr.src!==(o.i||'')){const q=S.rout.find(z=>z.id==o.i);S.gyr=q?{...clone(q),src:o.i}:gyBlank({fold:o.f??''});S.gyr.o0=gyRo()}
 const d=S.gyr;if(d.fold!='+')gyRf=d.fold;return head(o.i?'Edit routine':'New routine',{l:hb('','gyrx','','Cancel'),r:(o.i?hb('ellipsis','gyrm',o.i,'More'):'')+hb('','gyrs','','Save',{st:1})})
 +text('gyr.name',d.name,'Routine name',{c:'ttl'})+card(pick('Folder','gyr.fold',gyFold(d),[['','My routines'],...S.fold.map(z=>[z.id,z.name]),['+','New folder…']],{on:'gyrf'})+`<label class="row fld"><input class="grn" id="gyr-note" data-p="gyr.note" placeholder="Note" aria-label="Routine note" value="${E(d.note)}" autocomplete="off"></label>`)
 +(d.items.length?`<p class="note fx"><span class="g1">${pl(gySets(d),'set')}, about ${gyMin({...d,id:o.i})} min</span><span>Grey is automatic</span></p>`:'')+workoutTable('gyr')};
/** Volba New folder ve výběru: složka se založí hned a rutina do ní patří. Do uložení platí původní. */
let gyRf='';ON.gyrf=()=>{const d=S.gyr;if(d.fold!='+')return;d.fold=gyRf;push('gyfold',{i:'',ed:1});$('gyfn')?.focus()};
Object.assign(A,{
 gyrx(_,el){const end=()=>{S.gyr=null;pop()};S.gyr&&gyRo()!=S.gyr.o0&&(S.gyr.name||S.gyr.items.length)?sure(el,'Discard your changes?','Discard changes',end):end()},
 gyrs(){const{o0,src,...q}=S.gyr;q.name=q.name.trim();if(!q.name){$('gyr-name').focus();return toast('Give it a name')}q.items=gyStrip(q.items);const i=S.rout.findIndex(z=>z.id==q.id);if(i<0||gyFold(S.rout[i])!=gyFold(q))gyShut(gyFold(q),0);i<0?S.rout.push(q):S.rout[i]=q;S.gyr=null;pop();if(i<0)gyShow('rt',q.id)}});

// ---------- dokončení ----------
const gyPk=s=>[s.pw,s.pr,s.ps,s.pd].join();
/** Klíče cviků i s pořadím výskytu: stejný cvik může být v rutině dvakrát. O = cviky rutiny, se kterou se páruje: odebraný nebo přesunutý výskyt se pozná podle rozsahu, pauzy, poznámky a plánu, při shodě podle pořadí. */
const gyNth=(I,O)=>{const n={},nx=i=>n[i.ex]=(n[i.ex]??-1)+1;if(!O)return I.map(i=>i.ex+'#'+nx(i));
 const K=gyNth(O),U=new Set,sg=i=>i.sets.filter(work).map(gyPk).join(';'),pt=(a,b)=>(a.lo==b.lo&&a.hi==b.hi?2:0)+(a.rest==b.rest)+((a.note||'')==(b.note||''))+(sg(a)==sg(b)?2:0);
 // Nejpodobnější dvojice první, jinak by nový výskyt přidaný před původní sebral jeho plán.
 const M=new Map;for(const[,a,k]of I.flatMap((i,a)=>O.flatMap((o,k)=>o.ex==i.ex?[[pt(o,i),a,k]]:[])).sort((p,q)=>q[0]-p[0]))if(!M.has(a)&&!U.has(k)){M.set(a,k);U.add(k)}
 return I.map((i,a)=>M.has(a)?K[M.get(a)]:i.ex+'#'+(O.length+nx(i)))};
/** Co se proti rutině změnilo, slovy. Prázdné = nic. Hodnoty sérií se neřeší, ty jsou jen návrh. */
const gyDiff=(q,a)=>{const A0=gyStrip(q.items),B=gyStrip(a.items),ea=gyNth(A0),eb=gyNth(B,A0),X1=e=>X(e.slice(0,e.lastIndexOf('#'))),add=eb.filter(e=>!ea.includes(e)),rm=ea.filter(e=>!eb.includes(e)),T=[];
 if(add.length)T.push(add.length<3?add.map(e=>X1(e).name).join(', ')+' added':pl(add.length,'exercise')+' added');if(rm.length)T.push(rm.length<3?rm.map(e=>X1(e).name).join(', ')+' removed':pl(rm.length,'exercise')+' removed');
 if(ea.filter(e=>eb.includes(e)).join()!=eb.filter(e=>ea.includes(e)).join())T.push('new order');
 let n=0,m=0,c=0,o=0;for(const[k,b]of B.entries()){const z=A0[ea.indexOf(eb[k])];if(!z)continue;const d=b.sets.length-z.sets.length;if(d>0)n+=d;else if(d)m-=d;else if(z.sets.map(s=>s.t).join()!=b.sets.map(s=>s.t).join())c=1;if([z.lo,z.hi,z.rest,z.note,z.ss].join('|')!=[b.lo,b.hi,b.rest,b.note,b.ss].join('|'))o++}
 if(n)T.push('+'+pl(n,'set'));if(m)T.push('−'+pl(m,'set'));if(c)T.push('set types changed');if(o)T.push(pl(o,'exercise')+' with new settings');const t=T.join(', ');return t&&t[0].toUpperCase()+t.slice(1)};
/** Pevně zadaný plán patří rutině, změna v jednom tréninku ho nepřepíše. Série, které si plán z rutiny pořád nesou, si ho nechají i po smazání nebo vložení jiné. Jinak (hodnoty převzaté jen pro tenhle trénink, zrušený plán) dostanou hodnoty podle pořadí, při jiném počtu podle druhu a pořadí. */
const gyPlanOf=(old,I)=>{const ko=gyNth(old),kn=gyNth(I,old);return I.map((i,a)=>{const z=old[ko.indexOf(kn[a])],P=i.sets.filter(s=>gyPk(s)!=',,,');let at=-1;
 if(z&&P.length&&P.every(s=>(at=z.sets.findIndex((q,k)=>k>at&&work(q)==work(s)&&gyPk(q)==gyPk(s)))>=0))return i;
 const n={},W=z?.sets.filter(work)||[],eq=W.length==i.sets.filter(work).length;let c=0;return{...i,sets:i.sets.map(({t})=>{const k=n[t]=(n[t]??-1)+1,w=t=='W'||!eq?null:W[c++],p=w&&(w.t=='D')==(t=='D')?w:z?.sets.filter(s=>s.t==t)[k];return{...p,t}})}})};
/** Rekordy tréninku před uložením: [{ex, k co, a dřív, b teď}] slovy. Počítá history.js, stejně jako v detailu tréninku. */
const gyRecs=(I,ts)=>records({items:I,ts}).list.map(q=>({ex:q.ex,k:HXK[q.k][0],a:hxv(q.k,q.was),b:hxv(q.k,q.v)}));
/** Čárky za série svalu, půlka = vedlejší sval. */
const gyHalf=n=>{const k=Math.ceil(n),p=k>24?3.5:5;let s='';for(let i=0;i<k;i++)s+=DRAW.S(1+i*p,14,n-i>=1?12:6,'k');return`<svg class="d" width="${k*p}" height="14" aria-hidden="true">${s}</svg>`};
const gyMusl=I=>{const M=mus(I),L=MU.filter(g=>M[g]).map(g=>[g,M[g].n]).sort((a,b)=>b[1]-a[1]);return L.length?card(L.map(([g,n])=>`<div class="gml"><span class="g1">${g}</span>${gyHalf(n)}<b class="t13">${f(n,1)}</b></div>`).join(''),'p'):''};
/** Vloží trénink do historie podle času. */
const histPut=h=>{const i=S.hist.findLastIndex(z=>z.ts<=h.ts);S.hist.splice(i+1,0,h)};
const toLoc=t=>`${key(t)}T${hm(t)}`;
Z.fin=()=>{
 gyFresh();const a=S.act,F=S.gyf;if(!a||!F)return gyNo();const I=wtClean(a.items,1),q=S.rout.find(z=>z.id==a.rid),df=q?gyDiff(q,a):'',R=gyRecs(I,F.ts),v=sumBy(I,i=>sumBy(i.sets,s=>vol(X(i.ex),s,F.ts))),n=sumBy(I,i=>i.sets.filter(work).length),left=sumBy(a.items,i=>i.sets.filter(s=>!s.done||!gyHas(s)).length);
 return head('Finish',{r:hb('','gysave','','Save',{st:1})})+`<input class="full ttl" data-p="gyf.name" aria-label="Workout name" value="${E(F.name)}" autocomplete="off">`
 +card(stats([['Volume',kg(v)],['Sets',n],['Exercises',I.length],['Records',R.length]],'gst')+gyWhen('gyf'))
 +(left?`<p class="note">${pl(left,'unfinished set')} will not be saved.</p>`:'')
 +(q?df?card(tog('Update '+q.name,'gyf.up',F.up,{s:E(df)})):'':card(tog('Save as a routine','gyf.nr',F.nr)))
 +(R.length?sec(pl(R.length,'record'))+card(R.map(z=>row(X(z.ex).name,{s:z.k,v:E(z.b),vs:E(z.a)})).join('')):'')+area('gyf.note',F.note,'Note',2)
 +sec('Muscles',`<small>${pl(sumBy(I,i=>i.sets.filter(work).length),'set')}</small>`)+gyMusl(I)
 +(F.pic?`<img class="ghero" src="${E(imgUrl(F.pic))}" alt="Workout picture"><button class="line" data-a="gyfpx">Remove picture</button>`:`<label class="gadd gpic">Add a picture<input type="file" accept="image/*" data-file="gyfp"></label>`)};
/** Začátek a délka, pro dokončení i starší trénink. */
const gyWhen=R=>{const o=S[R];return`<label class="row fld"><span class="rt"><span>Started</span></span><input type="datetime-local" class="gdt" data-ch="gyts" data-i="${R}" aria-label="Start time" value="${toLoc(o.ts)}" max="${toLoc(Date.now()+6e4)}"></label><label class="row fld"><span class="rt"><span>Duration</span></span><input class="num" id="${R}-dur" data-on="gydur" data-i="${R}" inputmode="numeric" aria-label="Duration in minutes" value="${r(o.dur/60)||''}" placeholder="–" autocomplete="off"><small class="u">min</small></label>`};
ON.gyts=t=>{const v=+new Date(t.value);if(v)S[t.dataset.i].ts=Math.min(v,Date.now());gyPaint()};ON.gydur=t=>{S[t.dataset.i].dur=N(t.value)*60;save()};
ON.gyfp=async g=>{try{const i=await imgSave(await shrink(g,1280,.8));if(S.gyf)S.gyf.pic=i;gyPaint()}catch(e){toast(err(e))}};
Object.assign(A,{
 gyfpx(){imgDel(S.gyf.pic);S.gyf.pic='';gyPaint()},
 fin(_,el){const a=S.act;if(!a)return;gyBlur();if(!wtClean(a.items,1).length)return sure(el,'Nothing is logged yet','Discard workout',()=>{S.act=null;S.gyf=null;S.end=0;draw()});
  // Po návratu z Finish k tréninku zůstane, co už je v něm vyplněné.
  gySwx(a);S.end=0;const p=S.gyf?.a===a.start?S.gyf:null,o={name:a.name,ts:a.start,dur:r(gyEl(a)),note:a.note||''};S.gyf={...o,pic:p?.pic||'',up:p?p.up:1,nr:p?.nr||0,a:a.start,o};if(p)for(const k in o)if(p[k]!==p.o[k])S.gyf[k]=p[k];push('fin')},
 gysave(){
  gyBlur();const a=S.act,F=S.gyf;if(!a||!F)return;const q=S.rout.find(z=>z.id==a.rid),h={id:uid(),ts:F.ts,dur:F.dur,name:F.name.trim()||'Workout',rid:a.rid,note:F.note||'',items:wtClean(a.items,1)};if(F.pic)h.pic=F.pic;
  // Poznámka „This workout“ do rutiny nepatří. Volný trénink pevný plán nemá, hodnoty převzaté z minula by rutinu zamkly.
  const I=gyStrip(a.items.map(i=>({...i,rn:i.rn??''})));if(q&&F.up&&gyDiff(q,a))q.items=gyPlanOf(q.items,I);if(!q&&F.nr){const n={id:uid(),fold:'',name:h.name,note:'',items:a.rid?I:I.map(i=>({...i,sets:i.sets.map(({t})=>({t}))}))};S.rout.push(n);h.rid=n.id}
  histPut(h);S.nxt='';S.act=null;S.gyf=null;S.end=0;S.stk=[{v:'gydone',i:h.id}];S.tab=1;gyh('success');draw();flush()}});
/** Cíle na příště jedním pohledem. */
/** Vyhodnocení odcvičeného tréninku, počítá progress.js. */
const gyVerd=h=>{const w=typeof workoutVerdict=='function'&&workoutVerdict(h);return w?sec('How it went')+card(`<p class="t15">${E(w.line)}</p>`+w.items.map(q=>row(E(q.t),{v:E(q.v??''),s:E(q.s||'')})).join(''),'p'):''};
Z.gydone=o=>{const h=S.hist.find(z=>z.id==o.i);if(!h)return gyNo();const q=S.rout.find(z=>z.id==h.rid),k=S.hist.length,ko=q?gyNth(q.items):[],kn=gyNth(h.items);return head(`Workout ${nb(k)}`,{x:1})+`<h1 class="h1">${E(h.name)}</h1>`+card(stats([['Time',mins(h.dur)],['Volume',kg(hvol(h))],['Sets',hsets(h)]],'gst'))+gyVerd(h)+sec('Next time')+card(h.items.map((i,n)=>{const it=q?.items[ko.indexOf(kn[n])]||{...gyItem(i.ex),sets:i.sets.map(s=>({t:s.t}))},g=goal(it),x=X(i.ex),j=it.sets.findIndex(work),t=j<0?null:tgt(it,j,g);return`<div class="gnt"><span class="g1 el">${E(x.name)}</span><span class="dim">${t?stx(x,t):''}</span><b class="t13">${gtag(it,g)}</b></div>`}).join(''),'p')+btn('Done','close')};

// ---------- starší trénink ----------
Z.gypast=()=>{const o=S.gyp??={id:uid(),ts:Date.now()-DAY,dur:3600,name:'',rid:'',note:'',items:[]};return head('Past workout',{x:1,r:hb('','gypsave','','Save',{st:1})})+text('gyp.name',o.name,'Name',{c:'ttl'})+card(gyWhen('gyp')+(S.rout.length?`<button class="row" data-a="gyprt"><span class="rt"><span>Routine</span></span><span class="dim">${E(S.rout.find(q=>q.id==o.rid)?.name||'Choose')}</span></button>`:''))+workoutTable('gyp')+area('gyp.note',o.note,'Note',2)};
Object.assign(A,{gypast(k){if(/^\d{4}-/.test(k||'')&&!S.gyp)S.gyp={id:uid(),ts:Math.min(+kd(k)+5*36e5,Date.now()),dur:3600,name:'',rid:'',note:'',items:[]};else if(/^\d{4}-/.test(k||'')&&!S.gyp.items.some(i=>i.sets.some(gyHas)))S.gyp.ts=Math.min(+kd(k)+5*36e5,Date.now());else if(!k&&S.gyp&&!S.gyp.items.length&&!S.gyp.rid&&!S.gyp.name&&!S.gyp.note)S.gyp=null;push('gypast')},
 gyprt(_,el){menu(el,S.rout.filter(q=>!q.arch).map(q=>[q.name,()=>{const o=S.gyp,was={rid:o.rid,name:o.name,items:o.items},pn=S.rout.find(z=>z.id==o.rid)?.name;Object.assign(o,{rid:q.id,name:o.name&&o.name!=pn?o.name:q.name,items:q.items.map(z=>({ex:z.ex,ss:z.ss,note:'',sets:z.sets.map(s=>({t:s.t}))}))});draw();if(was.items.some(i=>i.sets.some(gyHas)))toast('Sets replaced',()=>Object.assign(o,was))},{on:q.id==S.gyp.rid}]))},
 gypsave(){gyBlur();const o=S.gyp,I=wtClean(o.items);if(!I.length)return toast('Fill in at least one set');const h={id:o.id,ts:o.ts,dur:o.dur||0,name:o.name.trim()||'Workout',rid:o.rid,note:o.note||'',items:I};histPut(h);S.gyp=null;S.stk.pop();draw();toast('Workout saved',()=>{S.hist=S.hist.filter(z=>z!=h);S.gyp=o})}});

// ---------- nastavení tréninku ----------
Z.gymset=()=>{const m=S.me;return head('Training')+sec('Defaults')+card(field('Sets','me.sets',m.sets,'',{int:1})+field('Reps from','me.lo',m.lo,'',{int:1})+field('Reps to','me.hi',m.hi,'',{int:1})+field('Rest','me.rest',m.rest,'s',{int:1})+row('Weight steps',{ch:1,a:'gyst',v:`<span class="gdv">Barbell ${f(m.steps.osa||EQ.osa[1])} kg</span>`}))
 +sec('Workout tab')+card(tog('Next up card','me.nxc',m.nxc,{s:'The routine that follows the last one you did'}))+sec('While training')+card(tog('Suggested targets','me.coach',m.coach)+tog('Reps in reserve','me.rir',m.rir)+pick('Last shows','me.prv',m.prv,[[0,'Any workout'],[1,'Same routine']],{n:1})+tog('Start rest after a set','me.arest',m.arest)+tog('Sound at the end of rest','me.snd',m.snd)+tog('Haptics','me.hapt',m.hapt)+tog('Keep the screen on','me.awake',m.awake))
 +sec('Equipment')+card(row('Bars and plates',{ch:1,a:'gybars',v:`<span class="gdv">${m.pl.filter(p=>!p.off).length} plates</span>`})+row('Warm-up scheme',{ch:1,a:'gywsch',v:`<span class="gdv">${WU().map(q=>f(q[0])+'%').join(', ')}</span>`}))};
Z.gystep=()=>head('Weight steps')+card(Object.entries(EQ).map(([k,[n,d]])=>field(n,'me.steps.'+k,S.me.steps[k]||null,'kg',{ph:f(d)})).join(''))+note('For new exercises. Each exercise can have its own.');
Z.gyplt=()=>{const m=S.me;return head('Bars and plates')+sec('Bars',ic('plus',18),'gybadd','','Add bar')+card(m.bars.map((b,i)=>`<div class="rw" data-sw="gybdel" data-i="${i}"><label class="row fld"><input class="grn" data-p="me.bars.${i}.n" aria-label="Bar name" value="${E(b.n)}" autocomplete="off">${num(`me.bars.${i}.w`,b.w,{z:1,l:b.n+' weight'})}<small class="u">kg</small></label></div>`).join(''))
 +sec('Plates',ic('plus',18),'gypadd','','Add plate')+card(m.pl.map((p,i)=>`<div class="rw" data-sw="gypdel" data-i="${i}"><div class="row"><b class="g1">${f(p.w)} kg</b><label class="gpn">${num(`me.pl.${i}.n`,p.n||null,{z:1,int:1,ph:'any',l:f(p.w)+' kg, pairs'})}<small>pairs</small></label><input type="checkbox" class="sw" data-ch="gyplo" data-i="${i}" aria-label="${f(p.w)} kg available" ${p.off?'':'checked'}></div></div>`).join(''))+`<section class="card gpt"><label class="fx"><span class="g1">Try a weight</span><input class="num" id="gytry" data-on="gytry" inputmode="decimal" value="${f(gyTry)}" aria-label="Weight to load"><small>kg</small></label><div id="gytr">${gyTr()}</div></section>`};
let gyTry=100;const gyTr=()=>{const P=plates(gyTry,S.me.bars[0]?.w??20);return DRAW.bar(P.per,null,350,48)+`<p class="dim t13">${P.per.map(k=>f(k)).join(' + ')||'Empty bar'}${P.per.length?' each side':''}${P.left?`, closest is ${f(P.kg)} kg`:''}</p>`};
ON.gytry=t=>{gyTry=N(t.value);$('gytr').innerHTML=gyTr()};ON.gyplo=t=>{const p=S.me.pl[+t.dataset.i];t.checked?delete p.off:p.off=1;gyPaint()};
Z.gyaddpl=o=>head('New plate',{x:1,r:hb('checkmark','gypaok','','Add',{st:1})})+card(field('Weight',`stk.${S.stk.length-1}.w`,o.w,'kg'));
Z.gywu=()=>head('Warm-up scheme')+card(S.me.wu.map((q,i)=>`<div class="rw" data-sw="gywdel" data-i="${i}"><div class="row"><span class="dim gpc">${i+1}</span><label class="fx g1">${num(`me.wu.${i}.0`,q[0],{z:1,w:52,l:'Percent'})}<small>%</small></label><label class="fx">${num(`me.wu.${i}.1`,q[1],{z:1,int:1,w:36,l:'Reps'})}<small>reps</small></label></div></div>`).join(''))+`<button class="gadd" data-a="gywadd">Add a step</button>`+(S.me.wu.length>1?'<p class="note">Swipe a step left to delete it.</p>':'');
Object.assign(A,{gyst(){push('gystep')},gybars(){gyBlur();push('gyplt')},
 gybadd(){S.me.bars.push({n:'Bar',w:15});draw()},gybdel(i){const[b]=S.me.bars.splice(+i,1);draw();toast('Bar deleted',()=>S.me.bars.splice(+i,0,b))},
 gypadd(){push('gyaddpl')},gypaok(){const w=topv().w;if(w>0&&!S.me.pl.some(p=>p.w==w)){S.me.pl.push({w,n:0});S.me.pl.sort((a,b)=>b.w-a.w)}pop()},gypdel(i){const[b]=S.me.pl.splice(+i,1);draw();toast('Plate deleted',()=>S.me.pl.splice(+i,0,b))},
 gywadd(){const l=S.me.wu.at(-1)||[40,8];S.me.wu.push([Math.min(95,l[0]+10),Math.max(1,l[1]-2)]);draw()},gywdel(i){const[b]=S.me.wu.splice(+i,1);draw();toast('Step deleted',()=>S.me.wu.splice(+i,0,b))}});
