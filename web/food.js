'use strict';
// Forma, záložka Jídlo: den, jídla, voda, plán, výběr položek, kalendář, šablony, aktivity a půst.

const PLUS=`<svg class="fd-x" width="14" height="14" aria-hidden="true"><path d="M7 1v12M1 7h12"/></svg>`,TICKI=`<svg class="fd-x" width="14" height="14" aria-hidden="true"><path d="M1.5 7.5l4 4 7-9"/></svg>`;
const sName=m=>S.secs[m]??S.secs.at(-1)??'Meal',secOf=e=>clamp(e.m||0,0,Math.max(0,S.secs.length-1));
/** Množství slovy: '1 piece', '180 g'. Jednotka jen když vychází na čtvrtiny. */
const eAmt=e=>{if(e.q)return'';const u=e.u;if(u&&u[1]>1){const n=e.g/u[1],q=r(n*4)/4;if(q&&Math.abs(n-q)<.011*q)return`${f(q)} ${E(q==1||/^(tbsp|tsp|g|ml)$/.test(u[0])?u[0]:u[0]+'s')}`}return`${f(e.g,e.g<10?1:0)} ${u&&u[0]=='ml'?'ml':'g'}`};
const ml=x=>x>=1000?f(x/1000,x%100?2:1)+' L':r(x)+' ml',cc=(e,i)=>e.v[i]==null?'–':r(e.v[i]*e.g/100);
/** Snímek dnů pro Undo. Volat těsně před změnou: stav hned po ní se zapamatuje a co přibylo až potom (jídlo, voda, doplňky, poznámka), Undo nechá být. */
const fdSnap=(...K)=>{const o=[...new Set(K)].map(k=>({k,l:S.log[k]&&clone(S.log[k]),d:S.dx[k]&&clone(S.dx[k])}));Promise.resolve().then(()=>{for(const q of o){const L=S.log[q.k]||[];q.L=new Set([...L,...L.map(e=>e.t).filter(Boolean)]);q.D=clone(S.dx[q.k]||{})}});
 return()=>{for(const{k,l,d,L,D}of o){const n=L?(S.log[k]||[]).filter(e=>!L.has(e)&&!L.has(e.t)):[],x=d||{},c=S.dx[k]||{};if(D)for(const q of['w','su','a','n','mn'])if(JSON.stringify(c[q])!=JSON.stringify(D[q]))c[q]===undefined?delete x[q]:x[q]=c[q];
  l||n.length?S.log[k]=[...(l||[]),...n]:delete S.log[k];d||Object.keys(x).length?S.dx[k]=x:delete S.dx[k]}}};
const fdClean=e=>{const{pl,t,...x}=clone(e);return x};
/** Kopie do jiného dne: co nebylo snědeno, zůstane plánem. */
const fdCopy=e=>({...fdClean(e),...(e.pl?{pl:1}:{})});
/** Vloží kopie položek do dne; budoucí, nesnědené a šablony na dnešek jako plán. */
const fdPut=(k,it,o={})=>{const L=dayMut(k),p=o.pl||k>tk();for(const e of[...it])L.push({...fdClean(e),...(o.m!=null?{m:o.m}:{}),t:Date.now(),...(p||e.pl?{pl:1}:{})})};

// ---------- hlavička dne ----------
/** Kolečko dne: snědené inkoust, plán šedě navíc. Klepnutí přepíná zbývá a snědeno. */
const fdRing=(x,plan,goal,big,sub)=>{const a=goal?clamp(x/goal,0,1)*100:0,b=goal?clamp((x+plan)/goal,0,1)*100:0,c=(q,n)=>n>0?`<circle class="${q}" cx="62" cy="62" r="56" pathLength="100" stroke-dasharray="${f(n,2)} 100"/>`:'';
 return`<button class="fd-o" data-a="fring" aria-label="${big} ${sub}"><svg viewBox="0 0 124 124" aria-hidden="true"><circle cx="62" cy="62" r="56"/>${b>a?c('pl',b):''}${c('v',a)}</svg><span><b>${big}</b><small>${sub}</small></span></button>`};
/** Plnicí pruh. b = druhý, šedý podíl za prvním (voda z deníku, plán). */
const fdBar=(a,b=0)=>`<span class="fd-b" aria-hidden="true">${b>0?`<u style="width:${f(clamp(a+b,0,1)*100,1)}%"></u>`:''}<i style="width:${f(clamp(a||0,0,1)*100,1)}%"></i></span>`;
/** Sloupec makra: popisek, hodnota, cíl a měřítko. */
const fdMac=(n,v,t,k,a='fnutr',i='')=>`<button data-a="${a}" data-i="${E(i||k)}"><span class="fx"><small class="g1">${E(n)}</small><b>${v}</b>${t?`<small>/ ${t<10?f(t,1):nb(t)}</small>`:''}</span>${t?fdBar(N(v)/t):'<em></em>'}</button>`;
/** „+“ za součtem, ve kterém aspoň jedna potravina hodnotu i neuvádí. */
const fdMs=(t,i)=>t.miss?.[i]?'+':'';
const fdHead=(k,t,P)=>{const g=targets(k),fut=k>tk(),e=t[0],plan=Math.max(0,P[0]-e),x=fut?P[0]:e,left=g.k-x,ate=S.me.re||!g.k;
 const rt=g.tr!=null?`<button class="fd-ty" data-a="ftr">${g.tr?'Training day':'Rest day'}</button>`:'',sn=streak().n,fl=sn?`<button class="fd-fl" data-a="fstreak" aria-label="Logging streak, ${pl(sn,'day')}">${ic('flame',14)}<b>${sn}</b></button>`:'';
 const big=ate?[nb(x),fut?'kcal planned':'kcal eaten']:left>=0?[nb(left),'kcal left']:[nb(-left),'kcal over'];
 return`<div class="fd-h" id="fd-h"><div class="fd-t">${fdRing(fut?0:e,plan,g.k,...big)}<div><div class="fd-of"><button data-a="ftgt">${g.k?`<b>${nb(x)}</b> of ${nb(g.k)}${rt&&fl?'':' kcal'}`:'<b>Set targets</b>'}</button>${rt}${fl}</div>
 <div class="fd-m">${[['Protein',1,g.p],['Carbs',2,g.c],['Fat',3,g.f]].map(([n,i,c])=>fdMac(n,nb((fut?P:t)[i])+fdMs(fut?P:t,i),c,k)).join('')}</div></div></div>${typeof fdPins=='function'?fdPins(k):''}${!fut&&plan>0?`<p class="fd-pn t13 dim">${nb(plan)} kcal planned</p>`:''}</div>`};
A.fring=()=>{S.me.re=S.me.re?0:1;hap('select');draw()};

// ---------- jídla ----------
let SELN=null; // výběr položek {k, s:Set indexů}, neukládá se
const fdRow=(e,i,k)=>{const sel=SELN?.k==k,on=sel&&SELN.s.has(i),id=k+','+i,a=sel?'fselt':'fedit';
 return`<div class="rw fd-r ${e.pl?'pl':''} ${on?'on':''}" ${sel?'':`data-sw="fdel"`} data-i="${id}"><button data-a="${a}" data-i="${id}" ${sel?'':'data-lp="fsel"'} ${sel?`aria-pressed="${on}"`:''}><span class="fd-nm"><span class="el">${E(e.n)}</span><small>${eAmt(e)}</small></span><small>${cc(e,1)}</small><span>${cc(e,0)}</span></button>${sel?`<button class="fd-bx ${on?'on':''}" data-a="fselt" data-i="${id}" tabindex="-1" aria-hidden="true">${on?TICKI:''}</button>`:e.pl&&k<=tk()?`<button class="fd-bx" data-a="fate" data-i="${id}" aria-label="I ate ${E(e.n)}"></button>`:'<i></i>'}</div>`};
const fdMeal=(m,L,k)=>{const E0=L.map(x=>x[0]),t=tot(E0),a=totAll(E0),pl=E0.some(e=>e.pl),q=t.n?t:a,nt=dx(k).mn?.[m];
 return`<section class="card fd-c" id="fd-m${m}"><div class="fd-mh ${t.n?'':'pl'}"><button data-a="fmeal" data-i="${m}" data-lp="fmeal"><b class="el">${E(sName(m))}</b><small>${r(q[1])+fdMs(q,1)} g</small><b>${nb(q[0])}</b></button><button class="fd-pl" data-a="fadd" data-i="${m}" aria-label="Add to ${E(sName(m))}">${PLUS}</button></div>${nt?`<button class="fd-nt" data-a="fmnote" data-i="${m}">${E(nt)}</button>`:''}${L.map(([e,i])=>fdRow(e,i,k)).join('')}${pl&&k<=tk()&&!SELN?`<button class="fd-at" data-a="fatem" data-i="${m}">I ate this</button>`:''}</section>`};
const fdQuiet=(a,name,mid,val,add,o={})=>`<div class="fd-q"><button data-a="${a}" data-i="${E(o.i??'')}" ${o.lp?`data-lp="${o.lp}"`:''}><span class="el">${E(name)}</span>${mid||'<span class="g1"></span>'}${val}</button>${add?`<button class="fd-pl" data-a="${add[0]}" data-i="${E(add[2]??'')}" ${o.lp?`data-lp="${o.lp}"`:''} aria-label="${E(add[1])}">${PLUS}</button>`:''}</div>`;

/** Den, ke kterému patří S.fday. Po půlnoci (i po návratu do aplikace) se záložka vrátí na dnešek. */
let fdDate='';
const fdRoll=()=>{const t=tk();if(fdDate&&fdDate!=t){S.fday=0;SELN=null}const c=fdDate!=t;fdDate=t;return c};
TICK.push(()=>{if(!fdDate||!fdRoll())return;const o=topv();if(o?.v=='add')adHeadDraw();else if(o?!/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName):S.tab==0)draw()});
READY.push(()=>{if(S.fday){S.fday=0;draw()}});

V[0]=()=>{
 fdRoll();fdPlan();stMark();const k=dk();fdRep(k);const L=day(k),t=dayTot(k),P=totAll(L),td=tk(),n=S.secs.length,G=Array.from({length:n},()=>[]);L.forEach((e,i)=>G[secOf(e)].push([e,i]));
 if(SELN&&SELN.k!=k)SELN=null;
 const d=dx(k),full=G.flatMap((a,m)=>a.length?[m]:[]),mt=G.flatMap((a,m)=>a.length?[]:[m]),A0=acts(k);
 const h=SELN?head(SELN.s.size+' selected',{l:hb('xmark','fselx','','Cancel'),r:hb('','fselm','','Actions',{st:1,off:!SELN.s.size})}):
  head(dayName(k),{l:hb('chevron.left','fday',-1,'Previous day'),r:hb('chevron.right','fday',1,'Next day')+hb('ellipsis','fmenu','','Day menu')}).replace('<div class="ht">','<div class="ht" role="button" tabindex="0" data-a="fcal" aria-label="'+E(dayName(k))+', calendar">');
 const ci=k==td&&ciDue()&&!SELN?fdQuiet('fci','Weekly check-in','',ic('chevron.right',16)):'',wa=k<=td&&!tg().wh?fdWater(k):'',su=k<=td&&!tg().sh?fdSupp(k):'',fa=k==td?fdFast():'',ac=A0.map(a=>fdQuiet(a.wk?'fwk':'facts',a.n,`<small>${a.min?a.min+' min':''}</small>`,`<small>${r(a.kcal)} kcal</small>`,null,{i:a.wk||k})).join('');
 return h+fdHead(k,t,P)
  +(d.n?`<button class="fd-dn" data-a="fnote">${E(d.n)}</button>`:'')
  +(t.old&&!L.length?`<section class="card fd-c"><div class="fd-mh"><button data-a="fnutr" data-i="${k}"><b class="el">Day total</b><small>${r(t[1])} g</small><b>${nb(t[0])}</b></button><i></i></div></section>`:'')
  +full.map(m=>fdMeal(m,G[m],k)).join('')
  +(mt.length?`<section class="card fd-e">${mt.map(m=>`<div class="fd-q dim" id="fd-m${m}"><button data-a="fmeal0" data-i="${m}" data-lp="fmeal"><span class="el">${E(sName(m))}</span></button><button class="fd-pl" data-a="fadd" data-i="${m}" aria-label="Add to ${E(sName(m))}">${PLUS}</button></div>${d.mn?.[m]?`<button class="fd-nt" data-a="fmnote" data-i="${m}">${E(d.mn[m])}</button>`:''}`).join('')}</section>`:'')
  +(wa||su||fa||ac||ci?`<section class="card fd-e">${wa}${su}${fa}${ac}${ci}</section>`:'')};

const fdAdd=m=>Z.add?push('add',{m:+m,k:dk()}):toast('Search is still loading');
Object.assign(A,{
 fday(i){S.fday+=+i;SELN=null;draw()},
 fadd(m){fdAdd(m)},fmeal0(m){fdAdd(m)},
 fjump(m){$('fd-m'+m)?.scrollIntoView({block:'center',behavior:'smooth'})},
 fnutr(k){push('nutr',{k:/^\d{4}-/.test(k)?k:dk()})},ftgt(){push('targets')},fci(){push('checkin')},fwk(i){push('wk',{i})},
 ftr(){const k=dk(),v=isTr(k);dxMut(k).tr=v?0:1;hap('select');draw()},
 fedit(i){const[k,j]=sp(i);if(typeof editEntry=='function')return editEntry(k,+j)},
 fdel(i){const[k,j]=sp(i),u=fdSnap(k),e=S.log[k]?.splice(+j,1)[0];draw();if(e)toast('Deleted '+e.n,u)},
 fate(i){const[k,j]=sp(i),u=fdSnap(k),e=S.log[k][j];delete e.pl;e.t=Date.now();hap('light');draw()},
 fatem(m,b){const k=dk(),u=fdSnap(k);for(const e of day(k))if(e.pl&&(m==''||secOf(e)==m)){delete e.pl;e.t=Date.now()}hap('light');draw();toast('Logged',u)},
 // výběr
 fsel(i){const[k,j]=sp(i);SELN={k,s:new Set([+j])};draw()},fselx(){SELN=null;draw()},
 fselt(i){const j=+sp(i)[1];SELN.s.has(j)?SELN.s.delete(j):SELN.s.add(j);hap('select');SELN.s.size?draw():A.fselx()},
 fselm(_,el){const k=SELN.k,J=[...SELN.s].sort((a,b)=>a-b),it=J.map(j=>day(k)[j]).filter(Boolean),c=pl(it.length,'food'),end=()=>{SELN=null};
  return menu(el,[
   ['Move to a meal',()=>menu(el,S.secs.map((s,m)=>[s,()=>{const u=fdSnap(k);it.forEach(e=>e.m=m);end();draw();toast(`Moved to ${s}`,u)}]),'Move to')],
   ['Copy to a day',()=>fdPick('Copy to',{do:'copy',it:it.map(fdCopy)}),{ic:'calendar'}],
   it.some(e=>e.pl)&&k<=tk()&&['I ate this',()=>{const u=fdSnap(k);it.forEach(e=>{delete e.pl;e.t=Date.now()});end();draw();toast('Logged',u)},{ic:'checkmark'}],
   ['Save as my meal',()=>fdName('Save as my meal','meal',it.map(fdClean)),{ic:'bookmark'}],
   ['Save as recipe',()=>{const L=it.map(fdClean);if(!Z.reced)return fdName('Save as recipe','rec',L);end();push('reced',{d:{id:'',n:'',it:L.map(({m,q,...e})=>e),por:1,y:0,note:''}})},{ic:'book'}],
   J.length<day(k).length&&['Select all',()=>{SELN.s=new Set(day(k).keys());draw()},{ic:'list.bullet'}],
   ['Delete',()=>{const u=fdSnap(k);S.log[k]=day(k).filter((_,j)=>!SELN.s.has(j));end();draw();toast('Deleted '+c,u)},{x:1,ic:'trash'}]],c)},
 // nabídka jídla
 fmeal(m,el){const k=dk(),L=day(k).filter(e=>secOf(e)==m),y=addD(k,-1),Y=day(y).filter(e=>secOf(e)==m),t0=L.find(e=>e.t&&key(e.t)==k&&!e.pl)?.t,ot=S.secs.map((s,i)=>[s,i]).filter(x=>x[1]!=m);
  return menu(el,[['Add food',()=>fdAdd(m),{ic:'plus'}],
   Y.length&&[`Copy from ${dayName(y).toLowerCase()}`,()=>{const u=fdSnap(k);fdPut(k,Y,{m:+m});draw();toast(`Copied ${pl(Y.length,'food')}`,u)},{ic:'doc.on.doc'}],
   L.length&&['Copy to a day',()=>fdPick('Copy to',{do:'copy',it:L.map(fdCopy)}),{ic:'calendar'}],
   L.length&&['Move all to',()=>menu(el,ot.map(([s,i])=>[s,()=>{const u=fdSnap(k);L.forEach(e=>e.m=i);draw();toast(`Moved to ${s}`,u)}]),'Move to'),{ic:'arrow.right'}],
   L.length&&['Save as my meal',()=>fdName('Save as my meal','meal',L.map(fdClean),sName(m)),{ic:'bookmark'}],
   L.length&&['Repeat',()=>menu(el,Object.entries(REPD).map(([d,t])=>[t,()=>fdRepNew(m,L)(d)]),'Plan it again'),{ic:'repeat'}],
   L.length&&['Select foods',()=>{SELN={k,s:new Set(day(k).flatMap((e,j)=>secOf(e)==m?[j]:[]))};draw()},{ic:'list.bullet'}],
   ['Note',()=>A.fmnote(m),{ic:'note.text'}],['Rename',()=>fdName('Rename meal','sec',[],sName(m),{m:+m}),{ic:'pencil'}]],t0?`${sName(m)}, ${hm(t0)}`:sName(m))},
 // nabídka dne
 fmenu(_,el){const k=dk(),y=addD(k,-1),L=day(k),Y=day(y),st=states().get(k),o=dx(k).ok;
  return menu(el,[
   L.some(e=>e.pl)&&k<=tk()&&['I ate everything planned',()=>A.fatem(''),{ic:'checkmark'}],
   k!=tk()&&['Today',()=>A.fgo(tk()),{ic:'arrow.counterclockwise'}],
   ['Calendar',()=>A.fcal(),{ic:'calendar'}],
   Y.length&&[`Copy ${dayName(y).toLowerCase()}`,()=>{const u=fdSnap(k);fdPut(k,Y);draw();toast(`Copied ${pl(Y.length,'food')}`,u)},{ic:'doc.on.doc'}],
   ['Copy and templates',()=>menu(el,[['Copy from a day',()=>fdPick('Copy from',{do:'from',to:k}),{ic:'square.and.arrow.down'}],L.length&&['Copy this day to',()=>fdPick('Copy to',{do:'copy',it:L.map(fdCopy)}),{ic:'square.and.arrow.up'}],L.length&&['Save as day template',()=>fdName('Save as day template','tpl',L.map(fdClean)),{ic:'bookmark'}],...S.tpl.map(t=>['Apply '+t.n,()=>A.ftput(t.id)]),(S.tpl.length||S.rep.length)&&['Templates and repeats',()=>push('ftpl'),{ic:'pencil'}]],dayName(k)),{ic:'bookmark'}],
   ['Note',()=>A.fnote(),{ic:'note.text'}],
   k<=tk()&&['Supplements',()=>push('supp',{k}),{ic:'pill'}],
   ['Activities',()=>A.facts(k),{ic:'figure.walk'}],
   k<=tk()&&['Mark day',()=>{const set=v=>()=>{const u=fdSnap(k);v==null?delete dxMut(k).ok:dxMut(k).ok=v;draw();toast(v==1?'Counts as complete':v==0&&v!=null?'Left out of averages':v=='f'?'Counts as 0 kcal':'Decided by itself',u)};return menu(el,[['By itself',set(null),{on:o==null}],['Complete',set(1),{on:o===1}],['Not complete',set(0),{on:o===0}],['Fasted',set('f'),{on:o=='f'}]],k<tk()?st=='full'||st=='fast'?'Counted now':st?'Not counted now':'Nothing logged':'Mark day')},{ic:'circle.dashed'}],
   ['Nutrients',()=>A.fnutr(k),{ic:'list.bullet'}],['Statistics',()=>push('fstat'),{ic:'chart.bar'}],['Targets',()=>push('targets'),{ic:'target'}]],dayName(k))},
 fgo(k){S.fday=dayDiff(tk(),k);SELN=null;S.stk=[];draw()},
 fnote(){push('fnote',{k:dk()})},fmnote(m){push('fnote',{k:dk(),m:+m})}});

// ---------- poznámka, názvy ----------
Z.fnote=o=>{const v=o.m!=null?dx(o.k).mn?.[o.m]:dx(o.k).n;return head(o.m!=null?sName(o.m)+' note':'Note',{s:dayName(o.k),x:1,r:hb('','close','','Done',{st:1})})+`<textarea rows="4" data-on="fnote" placeholder="${o.m!=null?'Ate out, bloated':'How the day went'}" aria-label="Note">${E(v||'')}</textarea>`};
ON.fnote=t=>{const o=topv(),d=dxMut(o.k),v=t.value;if(o.m!=null){d.mn??={};v?d.mn[o.m]=v:delete d.mn[o.m]}else v?d.n=v:delete d.n;save()};
/** Zeptá se na název a uloží: do 'meal' | 'rec' | 'tpl' | 'sec'. Obsah je v zásobníku, přežije i zavření aplikace. */
const fdName=(t,d,it,n='',x={})=>push('fname',{t,d,it,n,...x});
Z.fname=o=>{const i=S.stk.length-1,s=totAll(o.it);return head(o.t,{x:1,r:hb('','fnameok','','Save',{st:1})})+text(`stk.${i}.n`,o.n,'Name',{enter:'fnameok',id:'fd-name'})+(o.it.length?card(o.it.map(e=>`<div class="fd-r"><span class="fd-ro"><span class="fd-nm"><span class="el">${E(e.n)}</span><small>${eAmt(e)}</small></span><small>${cc(e,1)}</small><span>${cc(e,0)}</span></span></div>`).join('')+`<div class="fd-r"><span class="fd-ro"><b>Together</b><small>${r(s[1])} g</small><b>${nb(s[0])}</b></span></div>`,'fd-c nm'):'')};
A.fnameok=()=>{const o=topv(),n=o.n.trim();if(!n)return $('fd-name')?.focus();S.stk.pop();SELN=null;const it=o.it;
 if(o.d=='sec')S.secs[o.m]=n;else if(o.d=='tpl')S.tpl.push({id:uid(),n,it});else if(o.d=='meal')S.sav.push({id:uid(),n,it:it.map(({m,...e})=>e)});
 else if(o.d=='rec'){const q={id:'r:'+uid(),n,it:it.map(e=>({n:e.n,v:e.v,g:e.g,...(e.id?{id:e.id}:{}),...(e.u?{u:e.u}:{})})),y:0,por:1,note:''};S.rec.push(q)}
 draw();toast('Saved '+n)};

// ---------- opakovaná jídla ----------
// S.rep [{id, n, m, d 'all' | 'wd' | 'tr', it}]: do dneška a dalších 13 dnů se jednou vloží jako plán, smazání dne se respektuje (dx.rp).
defs({rep:[]});
const REPD={all:'Every day',wd:'Weekdays',tr:'Training days'};
const fdRep=k=>{if(!S.rep.length)return;const n=dayDiff(tk(),k);if(n<0||n>13)return;for(const q of S.rep){const w=kd(k).getDay(),d=dx(k).rp||[];if(d.includes(q.id)||q.d=='wd'&&(!w||w==6)||q.d=='tr'&&!isTr(k))continue;(dxMut(k).rp??=[]).push(q.id);fdPut(k,q.it,{m:q.m,pl:1});MEM.clear()}};
const fdRepNew=(m,it)=>d=>{const k=dk(),u=fdSnap(k,tk()),q={id:uid(),n:sName(m),m:+m,d,it:it.map(fdClean)};S.rep.push(q);(dxMut(k).rp??=[]).push(q.id);if(k!=tk())fdRep(tk());draw();toast(`${q.n}: ${REPD[d].toLowerCase()}`,()=>{u();S.rep=S.rep.filter(x=>x!=q);fdRepOff(q)})};
/** Odebere z dneška a dalších dnů nesnědený plán opakování q. */
const fdRepOff=q=>{const N1=new Set(q.it.map(e=>e.n)),t=tk();for(const k in S.log)if(k>=t&&dx(k).rp?.includes(q.id))S.log[k]=S.log[k].filter(e=>!(e.pl&&e.m==q.m&&N1.has(e.n)))};
A.frdel=id=>{const i=S.rep.findIndex(x=>x.id==id),[q]=S.rep.splice(i,1),td=tk(),K=Object.keys(S.log).filter(k=>k>=td),u=fdSnap(...K);fdRepOff(q);draw();toast('Stopped '+q.n,()=>{u();S.rep.splice(i,0,q)})};

// ---------- šablony dne ----------
A.ftput=id=>{const t=S.tpl.find(x=>x.id==id),k=dk(),u=fdSnap(k);if(!t)return;fdPut(k,t.it,{pl:k>=tk()?1:0});S.stk=[];draw();toast(k>=tk()?`Planned ${t.n}`:`Added ${t.n}`,u)};
Z.ftpl=()=>head('Templates and repeats')+(S.rep.length?sec('Repeats')+card(S.rep.map(q=>row(q.n,{s:`${REPD[q.d]}, ${pl(q.it.length,'food')}, ${nb(totAll(q.it)[0])} kcal`,i:q.id,sw:'frdel',r:`<button class="fd-pl" data-a="frdel" data-i="${q.id}" aria-label="Stop">${ic('xmark',16)}</button>`})).join('')):'')+(S.tpl.length&&S.rep.length?sec('Day templates'):'')+(S.tpl.length?card(S.tpl.map((t,i)=>row(t.n,{s:`${pl(t.it.length,'food')}, ${nb(tot(t.it)[0])} kcal`,a:'ftput',i:t.id,sw:'ftdel',r:`<button class="fd-pl" data-a="ftm" data-i="${t.id}" aria-label="Menu">${ic('ellipsis',18)}</button>`})).join('')):S.rep.length?'':empty('Save a day from its menu, then apply it to any other day.'));
A.ftdel=id=>{const i=S.tpl.findIndex(x=>x.id==id),[t]=S.tpl.splice(i,1);draw();toast('Deleted '+t.n,()=>S.tpl.splice(i,0,t))};
A.ftm=(id,el)=>menu(el,[['Apply to '+dayName(dk()).toLowerCase(),()=>A.ftput(id)],['Delete',()=>A.ftdel(id),{x:1,ic:'trash'}]]);

// ---------- kalendář ----------
/** Vybere den a provede o.do: 'copy' položky o.it do dne, 'from' z vybraného dne do o.to. */
const fdPick=(t,o)=>push('fcal',{t,mo:(o.to||dk()).slice(0,7),...o});
A.fcal=()=>push('fcal',{mo:dk().slice(0,7)});
Z.fcal=o=>{const m0=o.mo+'-01',st=monday(m0),M=states(),t=tk(),cur=dk(),out=[];let c=0,n=0,s=0;
 for(let k=st;k.slice(0,7)<=o.mo;k=addD(k,7))for(let i=0;i<7;i++){const q=addD(k,i);if(q.slice(0,7)!=o.mo){out.push('<i></i>');continue}
  const a=dayTot(q),z=M.get(q),p=!a.n?totAll(day(q))[0]:0;if(q<t){n++;if(z=='full'||z=='fast'){c++;s+=a[0]}}
  out.push(`<button class="${q==t?'td':''} ${q==cur&&!o.do?'on':''} ${q>t?'ft':''}" data-a="fcalp" data-i="${q}" ${q==cur&&!o.do?'aria-current="date"':''} aria-label="${E(fmt(kd(q),{day:'numeric',month:'long'}))}"><b>${+q.slice(8)}</b><u class="${a.n&&q<=t?z=='part'||z=='out'?'pt':'fu':p?'pn':''}"></u><small>${a.n?r(a[0]):p?r(p):''}</small></button>`)}
 const lab=fmt(kd(m0),{month:'long',year:'numeric'});
 return head(o.t||lab,{x:1,s:o.t?lab:'',r:hb('chevron.left','fcalm',-1,'Previous month')+hb('chevron.right','fcalm',1,'Next month')})+`<div class="fd-cal">${['M','T','W','T','F','S','S'].map(d=>`<small>${d}</small>`).join('')}${out.join('')}</div>`+(n&&!o.do?`<p class="note">${c} of ${pl(n,'day')} complete${c?`, ${nb(s/c)} kcal on average`:''}</p>`:'')};
A.fcalm=i=>{const o=topv(),d=kd(o.mo+'-01');d.setMonth(d.getMonth()+ +i);o.mo=key(d).slice(0,7);draw()};
A.fcalp=k=>{const o=topv();
 if(o.do=='copy'){const u=fdSnap(k);SELN=null;S.stk.pop();fdPut(k,o.it);draw();return toast(`Copied to ${dayName(k).toLowerCase()}`,u)}
 if(o.do=='from'){const Y=day(k),u=fdSnap(o.to);if(!Y.length)return toast('Nothing logged that day');S.stk.pop();fdPut(o.to,Y);draw();return toast(`Copied ${pl(Y.length,'food')}`,u)}
 A.fgo(k)};

// ---------- voda ----------
/** Nápoj z deníku v ml, 0 když to nápoj není. Alkohol se nepočítá. */
const drinkMl=e=>{const c=String(e.id||'');if(c[0]=='b'){const w=miOf(e)?.[6];return/^b:(N|M11|M12|M1A)/.test(c)&&(w==null||w>78)&&(e.v[0]||0)<90?e.g:0}if(/^(milk|water|coffee|tea|juice|cola|kefir|voda|mleko|kava|caj|dzus|limonada)\b/.test(nz(e.n))&&(e.v[0]||0)<100)return e.g;return 0};
const waterOf=k=>{const D=tg().wd?eaten(k).map(e=>[e,drinkMl(e)]).filter(x=>x[1]):[],own=dx(k).w||0,d=sumBy(D,x=>x[1]);return{own,d,D,all:own+d}};
const fdWs=w=>{const g=tg().wa||2000;return fdBar(w.own/g,w.d/g)};
const fdWater=k=>{const w=waterOf(k),g=tg().wa;return fdQuiet('water','Water',fdWs(w),`<span class="fd-v"><b>${f(w.all/1000,2)}</b> <small>${g?`/ ${f(g/1000,2)} `:''}L</small></span>`,['wadd','Add '+ml(tg().cup)],{lp:'water',i:''})};
Object.assign(A,{water(){push('water',{k:dk()})},
 wadd(v){const k=topv()?.v=='water'?topv().k:dk(),d=dxMut(k);d.w=Math.max(0,(d.w||0)+(v?+v:tg().cup));hap('light');draw()},
 wcup(v){const t=S.tg;t.cups=t.cups.includes(+v)?t.cups.filter(x=>x!=v):t.cups;if(!t.cups.length)t.cups=[250];if(!t.cups.includes(t.cup))t.cup=t.cups[0];draw()},
 wcupm(v,el){return menu(el,[['Default cup',()=>{tg();S.tg.cup=+v;draw()},{on:tg().cup==v}],['Remove',()=>{tg();A.wcup(v)},{x:1,ic:'trash'}]],ml(v))},
 wnew(){tg();const v=r(N($('fd-cup')?.value));if(v>0&&v<3000&&!S.tg.cups.includes(v)){S.tg.cups.push(v);S.tg.cups.sort((a,b)=>a-b)}draw()}});
Z.water=o=>{const w=waterOf(o.k),t=tg();return head('Water',{s:dayName(o.k),x:1})+`<div class="fd-w"><div class="fd-n"><span class="n36">${nb(w.all)}</span><span class="dim g1">ml</span><span class="fd-of">${t.wa?`of ${nb(t.wa)}`:''}</span></div>${fdWs(w)}</div>
 <div class="fd-cups">${t.cups.map(c=>`<button class="${c==t.cup?'on':''}" data-a="wadd" data-i="${c}" data-lp="wcupm">+${c}</button>`).join('')}<button data-a="wadd" data-i="${-t.cup}" ${w.own?'':'disabled'} aria-label="Remove ${t.cup} ml">−${t.cup}</button></div>`
 +(w.D.length?sec('From the diary')+card(w.D.map(([e,m])=>row(e.n,{v:`<small>${r(m)} ml</small>`})).join('')):'')+sec('Settings')+card(field('Goal','tg.wa',t.wa,'ml',{int:1,r:0,on:''})+pick('Default cup','tg.cup',t.cup,t.cups.map(c=>[c,ml(c)]),{n:1})+`<label class="row fld"><span class="rt"><span>New cup</span></span><input class="num" id="fd-cup" inputmode="numeric" data-ch="wnew" enterkeyhint="done" placeholder="–" aria-label="New cup in ml"><small class="u">ml</small></label>`+tog('Count drinks from the diary','tg.wd',t.wd)+tog('Hide on the Food tab','tg.wh',t.wh))+note('Hold a cup to make it the default or remove it.')};
ON.wnew=()=>A.wnew();

// ---------- série ----------
A.fstreak=()=>push('streak');
Z.streak=()=>{stMark();const s=streak(),t=tk(),m=addD(monday(t),-28);return head('Logging streak',{x:1})+stats([['Current',pl(s.n,'day')],['Best',pl(s.best,'day')]])
 +card(`<div class="fd-sg">${['M','T','W','T','F','S','S'].map(d=>`<small>${d}</small>`).join('')}${Array.from({length:35},(_,i)=>{const k=addD(m,i),on=stOk(k);return k>t?'<i class="ft"></i>':`<i class="${on?'on':''} ${k==t?'td':''}" role="img" aria-label="${fmt(kd(k),{day:'numeric',month:'long'})}, ${on?'logged':k==t?'not yet':'missed'}"></i>`}).join('')}</div>`)
 +note(`A day counts once you log ${S.goal?'half of your calorie target':'any food'} on that day. Filling it in later does not count.`)};

// ---------- doplňky ----------
// S.sup [{id, n název, d dávka}], odškrtnutí dx[den].su {id: čas}.
const SUPS=[['Creatine','5 g'],['Vitamin D',''],['Multivitamin',''],['Omega-3',''],['Magnesium',''],['Zinc','']];
const suN=k=>S.sup.filter(s=>dx(k).su?.[s.id]).length,su30=id=>{let n=0;for(let i=0;i<30;i++)if(dx(addD(tk(),-i)).su?.[id])n++;return n};
const fdSupp=k=>{const n=S.sup.length,c=suN(k);return fdQuiet('supp','Supplements',n?fdBar(c/n):'',n?`<span class="fd-v"><b>${c}</b> <small>of ${n}</small></span>`:ic('chevron.right',16))};
Z.supp=o=>{const L=S.sup;return head('Supplements',{s:dayName(o.k),r:hb('plus','supadd','','Add supplement')+(L.length?hb('ellipsis','supmenu','','More'):'')})
 +(L.length?card(L.map(s=>{const on=dx(o.k).su?.[s.id];return`<div class="rw fd-s ${on?'on':''}" data-sw="supdel" data-i="${s.id}"><button data-a="supt" data-i="${s.id}" data-lp="supm" role="checkbox" aria-checked="${!!on}"><u>${on?TICKI:''}</u><span class="rt"><span class="el">${E(s.n)}</span>${s.d?`<small>${E(s.d)}</small>`:''}</span><small>${su30(s.id)} of 30 days</small></button><button class="fd-pl" data-a="supm" data-i="${s.id}" aria-label="Edit ${E(s.n)}">${ic('ellipsis',18)}</button></div>`}).join(''))
 :empty('Add what you take and tick it off each day.')+chips(SUPS.map(([n,d],i)=>[i,n+(d?' '+d:'')]),'supq'))};
Z.supe=o=>{const p=`stk.${S.stk.length-1}.`;return head(o.id?'Edit supplement':'New supplement',{x:1,r:hb('','supok','','Save',{st:1})})+text(p+'n',o.n,'Name',{id:'fd-sn',enter:'supok'})+text(p+'d',o.d,'Dose, such as 5 g',{id:'fd-sd',enter:'supok'})};
Object.assign(A,{supp(){push('supp',{k:dk()})},
 supt(id){const d=dxMut(topv().k),u=d.su??={};if(u[id])delete u[id];else u[id]=Date.now();hap(u[id]?'light':'select');draw()},
 supq(i){const[n,d]=SUPS[+i];S.sup.push({id:uid(),n,d});hap('light');draw()},supadd(){push('supe',{id:'',n:'',d:''})},
 supok(){const o=topv(),n=o.n.trim(),d=o.d.trim();if(!n)return $('fd-sn')?.focus();const s=S.sup.find(x=>x.id==o.id);if(s){s.n=n;s.d=d}else S.sup.push({id:uid(),n,d});pop()},
 supm(id,el){const s=S.sup.find(x=>x.id==id);return menu(el,[['Edit',()=>push('supe',{id,n:s.n,d:s.d}),{ic:'pencil'}],['Delete',()=>A.supdel(id),{x:1,ic:'trash'}]],s.n)},
 supdel(id){const i=S.sup.findIndex(x=>x.id==id),[s]=S.sup.splice(i,1);draw();toast('Deleted '+s.n,()=>S.sup.splice(i,0,s))},
 supmenu(_,el){const k=topv().k;return menu(el,[suN(k)<S.sup.length&&['Take all',()=>{const u=dxMut(k).su??={};for(const s of S.sup)u[s.id]??=Date.now();hap('success');draw()},{ic:'checkmark'}],
  S.sup.length>1&&['Reorder',()=>reorder('Reorder supplements',S.sup.map(s=>s.n),o=>{const L=S.sup;S.sup=o.map(i=>L[i])}),{ic:'arrow.up.arrow.down'}],
  [tg().sh?'Show on the Food tab':'Hide on the Food tab',()=>{const t=tg();t.sh=t.sh?0:1;draw()},{ic:'eye.slash'}]])}});

// ---------- aktivity ----------
// Orientační MET z Compendium of Physical Activities, jen jako předvyplnění vlastní aktivity.
const MET=[['Walking',3.5],['Running',8.3],['Cycling',6.8],['Swimming',5.8],['Football',7],['Hiking',6]];
A.facts=k=>push('facts',{k:/^\d{4}-/.test(k)?k:dk()});
Z.facts=o=>{const L=acts(o.k),t=tg();return head('Activities',{s:dayName(o.k),r:hb('plus','factn','','New activity')})
 +(L.length?card(L.map(a=>row(a.n,{s:a.min?a.min+' min':'',v:nb(a.kcal)+' <small class="in">kcal</small>',...(a.wk?{a:'fwk',i:a.wk}:{a:'facte',i:a.i,sw:'factd'})})).join('')):'')
 +(S.acts.length?sec('Log')+card(S.acts.map(a=>row(a.n,{a:'factl',i:a.id,v:`<small>${a.kc?a.kc+' kcal':a.ph+' kcal/h'}</small>`,r:`<button class="fd-pl" data-a="factm" data-i="${a.id}" aria-label="Menu">${ic('ellipsis',18)}</button>`})).join('')):empty('Add what you do besides lifting.')+chips(MET.map(([n],i)=>[i,n]),'factn'))
 +sec('Counting')+card(pick('Add burned calories to the target','tg.bk',t.bk,[[0,'Off'],[.5,'50 %'],[1,'100 %']],{n:1})+field('Workout estimate','tg.wk',t.wk,'kcal/kg/h',{}))+note(t.bk?'The measured expenditure leaves these out, so nothing counts twice.':'Off, because training is already inside your measured expenditure.')};
A.factn=i=>{const q=i!==''?MET[+i]:null,w=bw()||75;push('facta',{id:'',n:q?q[0]:'',md:'ph',x:q?r(q[1]*w/10)*10:0})};
A.factm=(id,el)=>{const a=S.acts.find(x=>x.id==id);return menu(el,[['Edit',()=>push('facta',{id,n:a.n,md:a.kc?'kc':'ph',x:a.kc||a.ph}),{ic:'pencil'}],['Delete',()=>{const i=S.acts.indexOf(a);S.acts.splice(i,1);draw();toast('Deleted '+a.n,()=>S.acts.splice(i,0,a))},{x:1,ic:'trash'}]],a.n)};
Z.facta=o=>{const p=`stk.${S.stk.length-1}.`;return head(o.id?'Edit activity':'New activity',{x:1,r:hb('','factok','','Save',{st:1})})+text(p+'n',o.n,'Name',{id:'fd-an'})+card(pick('Energy',p+'md',o.md,[['ph','per hour'],['kc','fixed']])+field(o.md=='ph'?'Burned per hour':'Burned each time',p+'x',o.x,'kcal',{int:1}))};
A.factok=()=>{const o=topv(),n=o.n.trim();if(!n)return $('fd-an')?.focus();const a={id:o.id||uid(),n,...(o.md=='ph'?{ph:r(o.x)}:{kc:r(o.x)})},i=S.acts.findIndex(x=>x.id==a.id);i<0?S.acts.push(a):S.acts[i]=a;S.stk.pop();draw();if(i<0&&topv()?.v=='facts')A.factl(a.id)};
A.factl=id=>{const a=S.acts.find(x=>x.id==id),k=topv()?.k||dk();if(a.kc){(dxMut(k).a??=[]).push({n:a.n,kcal:a.kc,min:0});draw();return}push('factt',{k,id,i:-1,min:60})};
A.facte=i=>{const k=topv().k,a=dx(k).a[+i];push('factt',{k,i:+i,min:a.min||0,kcal:a.kcal,n:a.n,ph:a.min?a.kcal/a.min*60:0})};
Z.factt=o=>{const a=S.acts.find(x=>x.id==o.id),p=`stk.${S.stk.length-1}.`,ph=o.ph||a?.ph||0,kc=o.i<0||ph?r(ph*o.min/60):o.kcal;return head(o.n||a?.n||'Activity',{s:dayName(o.k),x:1,r:hb('','facttok','','Save',{st:1})})+card((ph?field('Time',p+'min',o.min,'min',{int:1,on:'factt'}):'')+(ph?row('Burned',{v:`<span id="fd-kc">${nb(kc)}</span> kcal`}):field('Burned',p+'kcal',o.kcal,'kcal',{int:1})))+(ph?chips([15,30,45,60,90,120].map(m=>[m,m+' min']),'facttm',o.min):'')};
const factK=o=>{const ph=o.ph||S.acts.find(x=>x.id==o.id)?.ph||0;return ph?r(ph*(o.min||0)/60):r(o.kcal||0)};
ON.factt=()=>{const e=$('fd-kc');if(e)e.textContent=nb(factK(topv()))};
A.facttm=m=>{topv().min=+m;draw()};
A.facttok=()=>{const o=topv(),a={n:o.n||S.acts.find(x=>x.id==o.id)?.n||'Activity',kcal:factK(o),min:r(o.min||0)},L=dxMut(o.k).a??=[];o.i<0?L.push(a):L[o.i]=a;S.stk.pop();draw()};
A.factd=i=>{const k=topv().k,u=fdSnap(k),[a]=S.dx[k].a.splice(+i,1);draw();toast('Deleted '+a.n,u)};

// ---------- půst ----------
/** Poslední jídlo podle času zápisu, za poslední 3 dny. */
const lastFood=()=>memo('lastf',()=>{let t=0;for(let i=0;i<4;i++){const k=addD(tk(),-i);for(const e of eaten(k))if(e.t&&key(e.t)==k)t=Math.max(t,e.t);if(t)break}return t});
const fastAt=()=>{const a=tg().fa,l=lastFood();return a.en&&a.en>l&&a.en>a.st?0:Math.max(a.st||0,l)};
const fdFast=()=>{const a=tg().fa;if(!a.on)return'';const s=fastAt(),h=s?(Date.now()-s)/36e5:0;return fdQuiet('fast','Fasting',s&&a.h?fdBar(h/a.h):'',s?`<span class="fd-v"><b id="fd-ft">${mins(h*3600)}</b>${a.h?` <small>/ ${f(a.h)} h</small>`:''}</span>`:'<small>Off</small>')};
A.fast=()=>push('fast');
Z.fast=()=>{const a=tg().fa,s=fastAt();return head('Fasting',{x:1})+`<div class="fd-w"><div class="fd-n"><span class="n36" id="fd-ft">${s?mins((Date.now()-s)/1e3):'–'}</span><span class="dim g1">${s?'since '+hm(s):''}</span>${a.h&&s?`<span class="fd-of">until ${hm(s+a.h*36e5)}</span>`:''}</div></div>`+card(field('Goal','tg.fa.h',a.h,'h')+tog('Show on the Food tab','tg.fa.on',a.on))+btn(s?'End':'Start now',s?'fastx':'fasts')+note('Starts by itself with your last logged food.')};
A.fasts=()=>{tg();S.tg.fa.st=Date.now();S.tg.fa.en=0;S.tg.fa.on=1;draw()};A.fastx=()=>{tg();S.tg.fa.en=Date.now();draw()};
TICK.push(()=>{const e=$('fd-ft');if(e){const s=fastAt(),t=s?mins((Date.now()-s)/1e3):'';if(t&&e.textContent!=t)e.textContent=t}});

// ---------- přejetí hlavičkou mezi dny ----------
document.addEventListener('pointerdown',e=>{const h=e.target.closest?.('#fd-h');if(!h||e.button)return;const x=e.clientX,y=e.clientY,up=q=>{removeEventListener('pointerup',up);removeEventListener('pointercancel',no);const d=q.clientX-x;if(Math.abs(d)>60&&Math.abs(q.clientY-y)<40){noClick=1;setTimeout(()=>noClick=0,60);MEM.clear();A.fday(d<0?1:-1)}},no=()=>{removeEventListener('pointerup',up);removeEventListener('pointercancel',no)};addEventListener('pointerup',up);addEventListener('pointercancel',no)});
