'use strict';
// Forma, historie: rekordy, detail cviku, detail a úprava dokončeného tréninku. Prefix hx.
//   push('exd',{i:id cviku})  push('wk',{i:id tréninku})  push('wkedit',{i})
//
// REKORDY (podle Hevy). Počítají se jedním průchodem celé historie v čase a drží se, dokud se historie nezmění.
//   records(h) -> {n počet, list:[{ex,i položka,j série|null,k druh,v hodnota,was dřívější}], at(i,j) -> [druhy]}
//      h je trénink z S.hist, nebo cokoli s items (běžící trénink), to se porovná se vším uloženým.
//   recordsOf(id cviku) -> {best:{druh:{v,ts,h id tréninku,s série}}, reps:{počet opakování:{w,ts,h}}, log:[{ts,h,k,v,was}], n tréninků}
//   HXK[druh] = [název, jednotka]; hxv(druh,hodnota) = hodnota slovy.
// Druhy: w nejtěžší váha, e odhad maxima (Epley, jen odcvičená opakování), v objem série, vs objem v tréninku, r opakování v sérii,
//   rs opakování v tréninku, s čas, d vzdálenost, a nejmenší dopomoc (navíc proti Hevy).
//   váha a opakování w e v vs | vlastní váha r rs, se závažím navíc w v | dopomoc r rs a | čas s | váha a čas w s | vzdálenost d s | váha a vzdálenost w d | patra r s
// Pravidla: rozcvičky se nepočítají, rekord musí být ostře vyšší, první trénink cviku žádný nemá, za trénink nejvýš jeden od každého druhu.
defs({hed:null});
const HXK={w:['Heaviest weight','kg'],e:['Estimated max','kg'],v:['Best set volume','kg'],vs:['Most volume','kg'],r:['Most reps',''],rs:['Most reps in a workout',''],s:['Longest time','t'],d:['Longest distance','km'],a:['Least assistance','kg']},HXKS=Object.keys(HXK),hxv=(k,v)=>k=='s'?hms(v):k=='r'||k=='rs'?nb(v):k=='v'||k=='vs'?kg(v):k=='d'?(v<1?r(v*1e3)+' m':f(v)+' km'):f(k=='a'?Math.abs(v):v,k=='e'?1:2)+' kg';
/** Hodnoty jedné série pro rekordy, g(druh, hodnota). */
function hxSet(x,s,ts,g){const w=s.w||0,n=s.r||0;switch(x.type){
 case'dur':if(s.s)g('s',s.s);break;case'dw':if(s.s){if(w)g('w',w);g('s',s.s)}break;case'dd':if(s.d)g('d',s.d);if(s.s)g('s',s.s);break;case'wd':if(s.d){if(w)g('w',w);g('d',s.d)}break;case'st':if(n)g('r',n);if(s.s)g('s',s.s);break;
 case'bw':if(n){g('r',n);if(w){g('w',w);g('v',vol(x,s,ts))}}break;case'as':if(n){g('r',n);if(s.w!=null)g('a',-w)}break;}}
/** Nejlepší hodnoty cviku v jednom tréninku: {druh:{v,i,j,s}}. P = [[index položky, položka], ...]. */
function hxTop(x,P,ts){const o={},g=(i,j,s)=>(k,v)=>{const z=o[k];if(!z||v>z.v)o[k]={v,i,j,s}};let a=0,b=0,n=0;
 if(x.type=='wr'){const m=x.one?2:1;let W=null,F=null,V0=null;for(const[i,it]of P)for(let j=0;j<it.sets.length;j++){const s=it.sets[j];if(s.t=='W')continue;n++;const w=s.w,c=s.r;if(!w||!c)continue;const q=c<2?w:w*(1+Math.min(20,c)/30),l=w*c*m;a+=l;if(!W||w>W.v)W={v:w,i,j,s};if(!F||q>F.v)F={v:q,i,j,s};if(!V0||l>V0.v)V0={v:l,i,j,s}}if(W){o.w=W;o.e=F;o.v=V0;o.vs={v:a,i:P[0][0],j:null}}o.n=n;return o}
 for(const[i,it]of P)it.sets.forEach((s,j)=>{if(!work(s))return;n++;hxSet(x,s,ts,g(i,j,s));a+=vol(x,s,ts);b+=s.r||0});

 if((x.type=='bw'||x.type=='as')&&b)o.rs={v:b,i:P[0][0],j:null};o.n=n;return o}
const hxBy=I=>{const M=new Map;I.forEach((it,i)=>{const a=M.get(it.ex);a?a.push([i,it]):M.set(it.ex,[[i,it]])});return M};
let hxC=null;
/** Otisk historie: levný průchod čísly, aby se rekordy počítaly znovu jen po změně. */
const hxSig=()=>{let a=S.hist.length+S.ex.length*7;const m=(v)=>a=Math.imul(a^(v|0),16777619);for(const h of S.hist){m(h.ts/1e3);for(const i of h.items){for(let k=0;k<i.ex.length;k++)m(i.ex.charCodeAt(k));for(const s of i.sets)m((s.w||0)*1e4+(s.r||0)*331+(s.s||0)*7+(s.d||0)*1e5+s.t.charCodeAt(0))}}return a+'|'+S.ex.map(x=>x.type+(x.one||'')).join('')+'|'+S.wt.join()};
const hxAll=()=>memo('hxall',()=>{const k=hxSig();if(hxC?.k===k&&hxC.S===S.ex)return hxC;const E0=new Map,W=new Map,XM=new Map(S.ex.map(x=>[x.id,x]));
 for(const h of S.hist){const L=[];for(const[ex,P]of hxBy(h.items)){const x=XM.get(ex)||X(ex),o=hxTop(x,P,h.ts);let z=E0.get(ex);if(!o.n)continue;if(!z)E0.set(ex,z={best:{},reps:{},log:[],n:0});
   for(const q of HXKS){const c=o[q];if(!c)continue;const b=z.best[q];if(!b||c.v>b.v+.001){if(z.n&&b){const e={ex,i:c.i,j:c.j,k:q,v:c.v,was:b.v};L.push(e);z.log.push({ts:h.ts,h:h.id,k:q,v:c.v,was:b.v})}z.best[q]={v:c.v,ts:h.ts,h:h.id,s:c.s}}}
   if(reps(x))for(const[,it]of P)for(const s of it.sets)if(work(s)&&s.r&&(s.w!=null||x.type=='wr')){const w=x.type=='as'?-(s.w||0):s.w||0,b=z.reps[s.r];if(!b||w>b.w)z.reps[s.r]={w,ts:h.ts,h:h.id}}
   z.n++}W.set(h.id,L)}
 return hxC={k,S:S.ex,E:E0,W}});
const recordsOf=id=>hxAll().E.get(id)||{best:{},reps:{},log:[],n:0};
function records(h){return memo('rec'+(h.id||'live'),()=>{let L=h.id&&hxAll().W.get(h.id);
 if(!L){L=[];for(const[ex,P]of hxBy(h.items)){const z=recordsOf(ex),I=P.map(([i,it])=>[i,h.start?{sets:it.sets.map(s=>s.done?s:{t:'W'})}:it]),o=hxTop(X(ex),I,h.ts||h.start);if(z.n)for(const k in HXK)if(o[k]&&z.best[k]&&o[k].v>z.best[k].v+.001)L.push({ex,i:o[k].i,j:o[k].j,k,v:o[k].v,was:z.best[k].v})}}
 const M=new Map;for(const q of L)if(q.j!=null){const k=q.i+','+q.j;M.set(k,[...(M.get(k)||[]),q.k])}return{n:L.length,list:L,at:(i,j)=>M.get(i+','+j)||[]}})}

// ---------- společné ----------
const hxDay=t=>fmt(t,{weekday:'short',day:'numeric',month:'short',...(new Date(t).getFullYear()==new Date().getFullYear()?{}:{year:'numeric'})}),hxH=i=>S.hist.find(h=>h.id==i),hxGone=t=>head(t)+empty('This is no longer in your history.','Back','close');
/** Čárky sérií cviku nebo tréninku, rekordní série vyšší. */
const hxTally=(I,rec,h=14,o)=>DRAW.tally(I.map(([i,it])=>it.sets.map((s,j)=>[s,j]).filter(([s])=>work(s)).map(([,j])=>rec.at(i,j).length?2:1)).filter(a=>a.length),h,o);
const hxRir=S0=>{const a=S0.filter(s=>s.rir!=null&&work(s));return a.length?'RIR '+a.map(s=>f(s.rir,1)).join(', '):''};
/** Svaly na tvary v BODY, ramena po hlavách. */
const hxG=a=>[...new Set((a||[]).map(m=>['Front delt','Side delt','Rear delt'].includes(m)?m:m=='Rotator cuff'?'Rear delt':GR[m]))];
/** Výřez těla: hlavní svaly inkoustem, vedlejší šedě. */
function hxBody(x,w=96,h=88){const p=hxG(x.p),s=hxG(x.s).filter(m=>!p.includes(m)),V=typeof PGV=='object'?PGV:{},B=globalThis.window?.BODY;if(!B||!p.length)return'';const[sd,y]=V[p[0]]||['f',310],b=B[sd];
 return`<svg class="d hx-b" width="${w}" height="${h}" viewBox="${512-w*2} ${y+85-h*2} ${w*4} ${h*4}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path class="b" d="${b.o}"/>${Object.entries(b.m).map(([m,d])=>`<path class="${p.includes(m)?'k':s.includes(m)?'m':'p'}" d="${d}"/>`).join('')}</svg>`}
/** Dvě postavy podle počtu sérií v tréninku. */
const hxFig=M=>{const B=globalThis.window?.BODY;if(!B)return'';const c=m=>{const n=M[m]?.n||0;return n>=4?'k':n>=2?'s':n>0?'m':'p'};return`<div class="hx-fig">${['f','b'].map(s=>`<svg class="d hx-b" viewBox="190 55 640 1400" width="96" height="210" aria-hidden="true"><path class="b" d="${B[s].o}"/>${Object.entries(B[s].m).map(([m,d])=>`<path class="${c(m)}" d="${d}"/>`).join('')}</svg>`).join('')}</div>`};
const hxMus=I=>{const M=mus(I),L=MU.filter(g=>M[g]).map(g=>[g,M[g].n]).sort((a,b)=>b[1]-a[1]);return L.length?`<div class="hx-mu">${hxFig(M)}<div>${L.slice(0,9).map(([g,n])=>`<div><span>${g}</span><b>${f(n,1)}</b></div>`).join('')}</div></div>`:''};

// ---------- detail cviku ----------
/** Křivky podle typu: klíč -> [název, hodnota tréninku, formát]. */
const HXM={e:['Estimated max',(x,q)=>x.type=='wr'?Math.max(0,...q.sets.map(s=>s.r&&s.w?(s.r<2?s.w:s.w*(1+Math.min(20,s.r)/30)):0)):0,v=>f(v,1)+' kg'],w:['Heaviest weight',(x,q)=>Math.max(0,...q.sets.map(s=>s.w||0)),v=>f(v)+' kg'],v:['Best set volume',(x,q)=>Math.max(0,...q.sets.map(s=>vol(x,s,q.ts))),v=>kg(v)],vs:['Volume',(x,q)=>sumBy(q.sets,s=>vol(x,s,q.ts)),v=>kg(v)],r:['Most reps',(x,q)=>Math.max(0,...q.sets.map(s=>s.r||0)),v=>pl(v,'rep')],rs:['Total reps',(x,q)=>sumBy(q.sets,s=>s.r),v=>pl(v,'rep')],s:['Longest time',(x,q)=>Math.max(0,...q.sets.map(s=>s.s||0)),hms],st:['Total time',(x,q)=>sumBy(q.sets,s=>s.s),hms],d:['Longest distance',(x,q)=>Math.max(0,...q.sets.map(s=>s.d||0)),v=>hxv('d',v)],ds:['Total distance',(x,q)=>sumBy(q.sets,s=>s.d),v=>hxv('d',v)],p:['Best pace',(x,q)=>{const a=q.sets.filter(s=>s.d&&s.s).map(s=>s.s/s.d);return a.length?Math.min(...a):0},v=>hms(v)+' /km'],a:['Assistance',(x,q)=>{const a=q.sets.filter(s=>s.r).map(s=>s.w||0);return a.length?Math.min(...a):null},v=>f(v)+' kg']};
const hxMs=(x,A)=>{const w=x.type=='bw'&&A.some(q=>q.sets.some(s=>s.w));return{wr:['e','w','v','vs','rs'],bw:w?['w','r','rs','vs']:['r','rs','vs'],as:['a','r','rs'],dur:['s','st'],dw:['w','s','st'],dd:['d','p','ds','s'],wd:['w','d','ds'],st:['r','s']}[x.type]||['w']};
const HXR=[['8','8 weeks'],['52','Year'],['0','All']];
/** Křivka s rekordy (plné body) a cílem dalšího tréninku (tečkovaně). P = [[ts, hodnota, rekord]]. Čtení prstem obstará scrub() z ui.js. */
function hxChart(P,fm,to){
 if(P.length<2)return'';const w=354,h=140,pt=30,pb=18,V=P.map(p=>p[1]),all=to?[...V,to]:V;let lo=Math.min(...all),hi=Math.max(...all);if(hi==lo){hi+=1;lo-=1}const pd=(hi-lo)*.08;lo-=pd;hi+=pd;
 const t0=P[0][0],t1=P.at(-1)[0],R=to?w-26:w-6,Q=v=>Math.round(v*10)/10,X0=t=>Q(4+(t-t0)/Math.max(1,t1-t0)*(R-4)),Y=v=>Q(pt+(1-(v-lo)/(hi-lo))*(h-pt-pb)),L=P.at(-1),id='c'+(chn++%40);CH[id]={pts:P,X:X0,Y,fm,w};
 return`<div class="chart hx-c" data-chart="${id}"><div class="cv"><b>${fm(L[1])}</b><small>${dt(L[0])}</small></div><svg viewBox="0 0 ${w} ${h}" aria-hidden="true"><polyline class="two" points="${P.map(p=>X0(p[0])+','+Y(p[1])).join(' ')}"/>${P.filter(p=>p[2]).map(p=>`<circle class="hx-r" cx="${X0(p[0])}" cy="${Y(p[1])}" r="3.5"/>`).join('')}${to?`<path class="hx-to" d="M${X0(L[0])} ${Y(L[1])}L${w-4} ${Y(to)}"/><circle class="hx-tc" cx="${w-4}" cy="${Y(to)}" r="3.5"/>`:''}<path class="cur" d="M${X0(L[0])} ${pt-4}V${h-pb}"/><circle class="cp" cx="${X0(L[0])}" cy="${Y(L[1])}" r="4"/><text x="2" y="${h-3}">${dt(t0)}</text><text x="${R}" y="${h-3}" text-anchor="end">${dt(t1)}</text></svg></div>`}
/** Položka, podle které se počítá další cíl: z rutiny, která je na řadě, jinak poslední trénink. */
const hxItem=(x,A)=>{const n=nextUp(),R=[n,...S.rout].filter(q=>q&&!q.arch);for(const q of R){const it=q.items.find(i=>i.ex==x.id);if(it)return it}return{ex:x.id,lo:x.lo||S.me.lo,hi:x.hi||S.me.hi,sets:(A.at(-1)?.sets||[{}]).map(()=>({t:'N'}))}};
const hxName=(q,i)=>{const h=q.h,k=h.items.findIndex(z=>z.ex==i);if(k<0)return'';const P=[];if(h.items[k-1]?.ss)P.push(h.items[k-1].ex);if(h.items[k].ss&&h.items[k+1])P.push(h.items[k+1].ex);return P.length?'With '+P.map(e=>E(X(e).name)).join(' and '):''};
/** Jeden trénink cviku: datum, série, poznámka. */
function hxSess(x,q){const R=records(q.h),I=q.h.items.map((it,i)=>[i,it]).filter(([,it])=>it.ex==x.id),S0=I.flatMap(([i,it])=>it.sets.map((s,j)=>`<span class="${s.t=='W'?'dim':R.at(i,j).length?'hx-k':''}">${s.t=='N'?'':`<i>${s.t}</i>`}${stx(x,s)}</span>`)).join(''),nt=I.map(([,it])=>it.note).filter(Boolean),ss=hxName(q,x.id),rr=hxRir(q.all);
 return`<button class="hx-h" data-a="hxwk" data-i="${q.h.id}"><span class="hx-l"><small>${dt(q.ts)}, ${E(q.h.name)}</small>${hxTally(I,R,16)}${ic('chevron.right',14)}</span><span class="hx-s">${S0}</span>${rr||ss?`<small>${[rr,ss].filter(Boolean).join('. ')}</small>`:''}${nt.map(t=>`<small class="hx-n">${E(t)}</small>`).join('')}</button>`}
Z.exd=o=>{
 const x=S.ex.find(q=>q.id==o.i);if(!x)return hxGone('Exercise');
 const A=sessAll(x.id).filter(q=>q.sets.length),all=sessAll(x.id),Ms=hxMs(x,A),m=Ms.includes(o.m)?o.m:Ms[0],M=HXM[m],rg=o.r??(A.length>2&&A.at(-1).ts-A[0].ts>56*DAY&&A.filter(q=>q.ts>Date.now()-56*DAY).length<3?'0':'8'),from=+rg?Date.now()-rg*7*DAY:0,rec=recordsOf(x.id),RK=new Set(rec.log.filter(q=>q.k==m).map(q=>q.h)),P=A.filter(q=>q.ts>=from).map(q=>[q.ts,M[1](x,q),RK.has(q.h.id)]).filter(p=>p[1]!=null&&(p[1]||m=='a'));
 const it=hxItem(x,A),g=A.length?goal(it):null,g0=g?.s?.[0],to=g0&&S.me.coach&&(m=='e'&&x.type=='wr'?g0.w*(1+(g0.r||0)/30):m=='w'?g0.w:m=='a'?g0.w:m=='s'?g0.s:null),B=rec.best,n=o.n||8;
 const rows=[...(B.v?.s&&reps(x)?[['Best set',B.v]]:[]),...Object.keys(HXK).filter(k=>k!='v'&&B[k]).map(k=>[HXK[k][0],B[k],k])];
 return head(x.name,{r:hb('ellipsis','hxmenu',x.id,'More')})
 +gyPhoto(x)+card(`<div class="hx-top"><span class="gfig">${hxBody(x)}</span><div><span>${E(grp(x.p)||'No muscles set')}</span><small>${[EQ[x.eq]?.[0],TY[x.type]?.[0].toLowerCase()].filter(Boolean).map(E).join(', ')}</small>${x.s?.some(q=>!x.p.some(z=>GR[z]==GR[q]))?`<small>Also ${E(grp(x.s.filter(q=>!x.p.some(z=>GR[z]==GR[q])))).toLowerCase()}</small>`:''}${x.arch?'<small>Archived</small>':''}</div></div>${x.note?`<p class="hx-pin">${E(x.note)}</p>`:''}`)
 +(!A.length?empty('No sets logged yet.'):card(`<div class="hx-m"><button data-a="hxm" data-i="${m}">${M[0]}${ic('chevron.down',13)}</button><span>${HXR.map(([k,t])=>`<button class="${k==rg?'on':''}" data-a="hxrg" data-i="${k}" aria-pressed="${k==rg}">${t}</button>`).join('')}</span></div>${P.length>1?hxChart(P,M[2],m!='p'&&to?to:0):`<p class="hx-one"><b class="t20">${P.length?M[2](P[0][1]):'No sessions'}</b> <small>${P.length?dt(P[0][0]):'in this range'}</small></p>`}${g?.s?.length&&reps(x)?`<div class="hx-nx"><small>Next</small><span>${(it.sets.some(s=>work(s)&&s.t!='D')?it.sets.map((s,j)=>work(s)&&s.t!='D'?tgt(it,j,g):null).filter(Boolean):g.s).slice(0,5).map(s=>stx(x,s)).join('  ')}</span><b>${typeof gtag=='function'?gtag(it,g):E(g.t)}</b></div>`:''}`,'p')
 +(rows.length?sec('Records')+card(rows.map(([t,b,k])=>`<button class="hx-rc" data-a="hxwk" data-i="${b.h}"><span>${t}</span><b>${k?hxv(k,b.v):stx(x,b.s)}</b><small>${dt(b.ts)}</small>${ic('chevron.right',14)}</button>`).join('')+hxReps(x,rec.reps)):'')
 +sec('History',A.length>1?pl(A.length,'workout'):'','hxall')+card(all.slice(-n).reverse().map(q=>hxSess(x,q)).join('')+(all.length>n?`<button class="line hx-all" data-a="hxall">Show ${all.length-n>40?'more':'all '+all.length}</button>`:'')))};
/** Nejvyšší váha na 1 až 12 opakování. Šedě to, co plyne z těžší série s víc opakováními. */
const hxReps=(x,R)=>{if(!reps(x)||!Object.values(R).some(q=>q.w))return'';const as=x.type=='as',C=Array.from({length:12},(_,i)=>{const n=i+1,e=R[n],up=Object.keys(R).filter(k=>+k>n&&(!e||R[k].w>e.w)).map(k=>R[k].w),m=up.length?Math.max(...up):null;return[n,m??e?.w,m==null&&e?1:0]});
 return`<div class="hx-rp">${C.map(([n,w,on])=>`<div><small>${n}</small><b class="${on?'':'dim'}">${w==null?'–':f(Math.abs(w))}</b></div>`).join('')}</div><small class="hx-rl">${as?'Least assistance':'Heaviest kg'} for each number of reps</small>`};

/** Sloučí cvik do jiného: přesune celou historii i rutiny. Vrací funkci, která to vrátí. */
function hxMerge(a,b){
 const xa=S.ex.find(x=>x.id==a),xb=S.ex.find(x=>x.id==b),n=S.ex.indexOf(xa),L=[...S.hist,...S.rout,...[S.act,S.gyr,S.gyp,S.hed].filter(Boolean)].flatMap(h=>h.items.filter(i=>i.ex==a)),hv=xb.hv;
 for(const i of L)i.ex=b;xb.hv=[...new Set([...(hv||[]),...(xa.hv||[]),xa.name])];S.ex.splice(n,1);MEM.clear();
 return()=>{for(const i of L)i.ex=a;if(hv)xb.hv=hv;else delete xb.hv;S.ex.splice(n,0,xa);MEM.clear()}}
const hxPick=(t,skip,fn)=>typeof pickEx=='function'?pickEx(t,L=>L[0]&&L[0]!=skip&&fn(L[0]),{one:1}):toast('Not available');
Object.assign(A,{
 hxwk(i){push('wk',{i})},hxrg(i){topv().r=i;draw()},hxall(){const o=topv();o.n=(o.n||8)+40;draw()},
 hxm(m,el){const x=X(topv().i);return menu(el,hxMs(x,sessAll(x.id)).map(k=>[HXM[k][0],()=>{topv().m=k;draw()},{on:k==m}]))},
 hxmenu(i,el){const x=S.ex.find(q=>q.id==i);if(!x)return;return menu(el,[['Edit',()=>push('exedit',{i}),{ic:'pencil'}],[x.note?'Edit pinned note':'Pinned note',()=>push('hxnote',{i}),{ic:'note.text'}],S.ex.length>1&&['Merge into another',()=>hxPick(`Merge ${x.name} into`,i,b=>{if(index().has(i)&&flds(x).join()!=flds(X(b)).join())return toast(`${X(b).name} is logged differently`);const u=hxMerge(i,b);S.stk=S.stk.filter(o=>o.i!=i);if(topv()?.v!='exd')S.stk.push({v:'exd',i:b});toast('Merged into '+X(b).name,()=>{u();S.stk=[...S.stk.slice(0,-1),{v:'exd',i}]});draw()}),{ic:'link'}],
  x.arch?['Restore from archive',()=>{delete x.arch;draw();toast('Restored')},{ic:'arrow.counterclockwise'}]:['Archive',()=>{x.arch=1;draw();toast('Archived '+x.name,()=>delete x.arch)},{ic:'square.and.arrow.down'}],['Delete',()=>hxDel(i,el),{x:1,ic:'trash'}]])}});
/** Smaže cvik; když má historii, i jeho série, po potvrzení a s možností vrátit. */
function hxDel(i,el){const x=S.ex.find(q=>q.id==i),n=index().get(i)?.length||0,go=()=>{const s={ex:S.ex,hist:S.hist,rout:S.rout,act:S.act,gyr:S.gyr,gyp:S.gyp,hed:S.hed},cut=h=>h.items.some(z=>z.ex==i)?{...h,items:gyKeep(h.items,z=>z.ex!=i)}:h;S.ex=S.ex.filter(q=>q!=x);S.hist=S.hist.map(cut).filter(h=>h.items.length);S.rout=S.rout.map(cut);if(S.act)S.act={...cut(S.act),cur:null,li:undefined,sw:null};for(const k of['gyr','gyp','hed'])if(S[k])S[k]=cut(S[k]);S.stk=S.stk.filter(o=>o.i!=i);draw();toast('Deleted '+x.name,()=>Object.assign(S,s))};
 return n?sure(el,`${x.name} has ${pl(n,'workout')} of history. Archive keeps it.`,'Delete with history',go):go()}
Z.hxnote=o=>{const k=S.ex.findIndex(q=>q.id==o.i);return k<0?hxGone('Note'):head('Pinned note',{x:1})+area(`ex.${k}.note`,S.ex[k].note||'','Shown every time you do this exercise',4)};

// ---------- detail tréninku ----------
Z.wk=o=>{
 const h=hxH(o.i);if(!h)return hxGone('Workout');const R=records(h),v=hvol(h),n=hsets(h),e=h.ts+h.dur*1e3,C=[];let c=null;h.items.forEach((it,i)=>{c?c.push(i):C.push(c=[i]);if(!it.ss)c=null});let L=0;const mu=hxMus(h.items);
 return head(h.name||'Workout',{s:hxDay(h.ts),r:hb('ellipsis','hxwm',h.id,'More')})
 +`<div class="hx-wt"><div class="hx-tl">${hxTally(h.items.map((it,i)=>[i,it]),R,18,n>44?{pitch:n>66?3:4}:{})}<small>${hm(h.ts)}${h.dur?' to '+hm(e):''}</small></div><div class="hx-f">${h.dur?`<b>${mins(h.dur)}</b>`:''}<b>${pl(n,'set')}</b>${v?`<b>${kg(v)}</b>`:''}${R.n?`<b>${pl(R.n,'record')}</b>`:''}</div>${h.note?`<p>${E(h.note)}</p>`:''}</div>`
 +(h.pic?`<img class="hx-pic" src="${E(imgUrl(h.pic))}" alt="">`:'')
 +C.map(g=>{const A=g.length>1?'ABCDEFGHIJ'[L++]:'';return card(g.map((i,k)=>hxEx(h,i,R,A&&A+(k+1))).join('<hr>'),'hx-e')}).join('')
 +(mu?sec('Muscles')+card(mu,'p'):'')};
function hxEx(h,i,R,A){const it=h.items[i],x=X(it.ex),q=R.list.filter(z=>z.i==i&&z.j==null);let n=0;
 return`<button class="hx-en" data-a="hxex" data-i="${it.ex}"><span class="hx-nm">${A?`<i>${A}</i>`:''}${E(x.name)}</span>${q.length?`<small><b>${q.map(z=>HXK[z.k][0]).join(', ')}</b></small>`:''}${ic('chevron.right',16)}</button>${it.note?`<p class="hx-n">${E(it.note)}</p>`:''}${it.sets.map((s,j)=>{const k=R.at(i,j),w=s.t=='W';return`<div class="hx-st ${w?'dim':''}"><small>${s.t=='N'?++n:s.t}</small><b>${stx(x,s)}</b><small>${s.rir==null?'':'RIR '+f(s.rir,1)}</small><small class="hx-rk">${k.map(z=>HXK[z][0]).slice(0,2).join(', ')}</small></div>`}).join('')}`}
const hxText=h=>[h.name,`${hxDay(h.ts)}, ${hm(h.ts)}${h.dur?', '+mins(h.dur):''}`,h.note,'',...h.items.map(it=>{const x=X(it.ex);return`${x.name}\n${it.sets.map(s=>'  '+(s.t=='N'?'':s.t+' ')+stx(x,s)+(s.rir==null?'':` (RIR ${f(s.rir,1)})`)).join('\n')}${it.note?'\n  '+it.note:''}`})].filter((t,i)=>t||i==3).join('\n');
Object.assign(A,{
 hxex(i){push('exd',{i})},
 hxwm(i,el){const h=hxH(i);if(!h)return;return menu(el,[['Edit',()=>push('wkedit',{i}),{ic:'pencil'}],['Repeat this workout',()=>hxAgain(h),{ic:'repeat'}],['Save as routine',()=>typeof routineFrom=='function'?routineFrom(h):toast('Not available'),{ic:'list.bullet'}],['Share as text',()=>hxShare(h),{ic:'square.and.arrow.up'}],['Delete',()=>{const o=S.hist;S.hist=S.hist.filter(z=>z.id!=i);S.stk=S.stk.filter(z=>z.i!=i);draw();toast('Deleted '+(h.name||'workout'),()=>S.hist=o)},{x:1,ic:'trash'}]])}});
const hxShare=h=>{const text=hxText(h);if(NV)return nat('share',{name:`${(h.name||'Workout').replace(/[\/\\:]/g,'-')}.txt`,text}).catch(e=>toast(err(e)));navigator.clipboard?.writeText(text).then(()=>toast('Copied as text'),()=>toast('Could not copy'))};
/** Nový trénink se stejnými cviky a počty sérií, váhy navrhne aplikace jako vždy. */
function hxAgain(h){if(S.act){S.stk=[];S.tab=1;draw();return toast('A workout is already running')}const mk=ex=>typeof gyItem=='function'?gyItem(ex):{ex,lo:S.me.lo,hi:S.me.hi,rest:S.me.rest,note:'',ss:0,sets:[]},q=S.rout.find(z=>z.id==h.rid),ko=q?gyNth(q.items):[],kn=gyNth(h.items),
  I=h.items.map((i,a)=>{const p=q?.items[ko.indexOf(kn[a])];return{...mk(i.ex),...(p?{lo:p.lo,hi:p.hi,rest:p.rest,rn:p.note||''}:{}),note:'',ss:i.ss?1:0,sets:i.sets.map((s,k)=>({t:s.t=='F'&&p?.sets[k]?.t!='F'?'N':s.t}))}});
 S.stk=[];S.tab=1;S.act={rid:q?.id||'',name:h.name||'Workout',start:Date.now(),off:0,pause:0,note:'',cur:null,items:q?gyPlanOf(q.items,I):I};hap('medium');draw()}

// ---------- úprava tréninku ----------
// Pracuje nad kopií S.hed, do historie se zapíše až po uložení. Tabulku sérií kreslí workoutTable() z gym.js.
Z.wkedit=o=>{if(S.hed?.id!=o.i){const h=hxH(o.i);if(!h)return hxGone('Workout');S.hed=clone(h);S.hed.o0=JSON.stringify(h)}const d=S.hed;
 return head('Edit workout',{l:hb('','hxcancel','','Cancel'),r:hb('','hxsave','','Save',{st:1})})+text('hed.name',d.name,'Workout name',{c:'ttl'})+card(gyWhen('hed'))+workoutTable('hed')+area('hed.note',d.note||'','Note',2)};
Object.assign(A,{
 hxcancel(_,el){const{o0,...d}=S.hed||{},end=()=>{S.hed=null;pop()};return S.hed&&JSON.stringify(d)!=o0?sure(el,'Discard your changes?','Discard changes',end):end()},
 hxsave(){const{o0,cur,li,...d}=S.hed,items=wtClean(d.items);if(!items.length)return toast('Add at least one set');const old=S.hist;S.hist=[...old.map(h=>h.id==d.id?{...d,name:d.name.trim()||'Workout',items}:h)].sort((a,b)=>a.ts-b.ts);S.hed=null;hap('success');pop();toast('Workout saved',()=>S.hist=old)}});
