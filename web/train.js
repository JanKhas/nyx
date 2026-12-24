'use strict';
// Forma, výpočty tréninku. Žádné obrazovky. Vše, co čte celou historii, jde přes memo().

const DEL={name:'Deleted exercise',p:[],s:[],type:'wr',step:2.5,eq:'osa'};
const X=i=>memo('x'+i,()=>S.ex.find(x=>x.id==i)||{...DEL,id:i});
const bw=()=>S.wt.at(-1)?.[1]||0,work=s=>s.t!='W';
/** Tělesná váha v čase t (poslední známá před ním, jinak první). */
const bwAt=t=>{const W=S.wt;if(!W.length)return 0;let a=0,b=W.length-1;if(t<W[0][0])return W[0][1];while(a<b){const m=(a+b+1)>>1;W[m][0]<=t?a=m:b=m-1}return W[a][1]};
/** Odcvičené sety každého cviku po trénincích, od nejstaršího: Map id -> [{ts,h,sets (pracovní), all}]. Pole sérií jsou přímo z historie, neměnit. */
const index=()=>memo('sess',()=>{const M=new Map();for(const h of S.hist)for(const i of h.items){const s=i.sets.some(q=>q.t=='W')?i.sets.filter(work):i.sets;let a=M.get(i.ex);if(!a)M.set(i.ex,a=[]);const l=a.at(-1);if(l?.h==h){l.sets=[...l.sets,...s];l.all=[...l.all,...i.sets]}else a.push({ts:h.ts,h,sets:s,all:i.sets,note:i.note||''})}return M});
const sessAll=id=>index().get(id)||[];
/** Série pro progresi: normální a do selhání, bez drop setů. */
const sess=id=>memo('s'+id,()=>sessAll(id).map(q=>({...q,sets:q.sets.filter(s=>s.t!='D')})).filter(q=>q.sets.length));
/** Skutečně zvednutá váha: u vlastní váhy tělo plus závaží, u dopomoci tělo minus dopomoc. */
const load=(x,s,t)=>{const w=s.w||0,b=x.type=='bw'||x.type=='as'?(t?bwAt(t):bw()):0;return x.type=='as'?Math.max(0,b-w):b+w};
/** Odhad maxima (Epley), rezerva se přičítá k opakováním (raw = jen opravdu odcvičená). Jedno opakování do selhání je maximum samo. */
const e1=(x,s,t,raw)=>{if(!reps(x))return x.type=='dur'||x.type=='dw'?s.s||0:x.type=='dd'||x.type=='wd'?s.d||0:s.r||0;const n=Math.min(20,(s.r||0)+(raw?0:s.rir||0));return n<1?0:n<=1?load(x,s,t):load(x,s,t)*(1+n/30)};
const best=(x,q)=>Math.max(0,...q.sets.map(s=>e1(x,s,q.ts)));
/** Objem série v kg, bez rozcviček. Cvik po stranách (one) se počítá dvakrát. */
const vol=(x,s,t)=>!reps(x)||!work(s)?0:load(x,s,t)*(s.r||0)*(x.one?2:1);
const hvol=h=>memo('v'+h.id,()=>sumBy(h.items,i=>sumBy(i.sets,s=>vol(X(i.ex),s,h.ts)))),hsets=h=>sumBy(h.items,i=>i.sets.filter(work).length);

/** Série slovy: '85 × 8', '0:45', '5.2 km 24:10'. Neznámá váha není nula, píšou se jen opakování. */
const stx=(x,s)=>{const d=s.d==null?'':s.d<1&&x.type=='wd'?r(s.d*1000)+' m':f(s.d)+' km';switch(x.type){case'dur':return hms(s.s||0);case'dw':return`${f(s.w||0)} kg ${hms(s.s||0)}`;case'dd':return[d,s.s?hms(s.s):''].filter(Boolean).join(' ')||'–';case'wd':return`${f(s.w||0)} × ${d}`;case'st':return[s.r!=null?nb(s.r):'',s.s?hms(s.s):''].filter(Boolean).join(' ')||'–';case'bw':return s.w?`+${f(s.w)} × ${s.r||0}`:`${s.r||0} reps`;case'as':return s.w?`−${f(s.w)} × ${s.r||0}`:`${s.r||0} reps`;default:return s.w==null&&s.r!=null?`${s.r} reps`:`${f(s.w||0)} × ${s.r||0}`}};
/** Zápis na zdi: jedna čárka za pracovní sérii, po cvicích, pro DRAW.tally. */
const strokes=I=>I.map(i=>i.sets.filter(work).map(()=>1)).filter(a=>a.length);

/** Rozsah opakování položky [od, do]. Snese vymazané pole i prohozené hodnoty. */
const rng=it=>{const lo=it.lo||S.me.lo||5,hi=it.hi||S.me.hi||8;return lo>hi?[hi,lo]:[lo,hi]};
// ---------- cíl na další trénink: dvojitá progrese v rozsahu opakování ----------
/** Je trénink cviku q lepší než p při stejné váze první série? Těžší některá další série, nebo víc opakování ve stejném počtu sérií: kdo ubral sérii, nezeslábl. */
const bett=(x,p,q)=>{const k=Math.min(2,p.sets.length,q.sets.length),m=z=>Math.max(...z.sets.map(s=>load(x,s))),n=z=>sumBy(z.sets.slice(0,k),s=>s.r);return m(q)>m(p)||n(q)>n(p)};
/** it = položka rutiny nebo tréninku. Vrací {t název, k druh, why důvod, s cílové série}. Nikdy nic nezamyká. */
function goal(it){
 const x=X(it.ex),h=sess(it.ex),l=h.at(-1),st=x.step||2.5,def=bal().k=='def',as=x.type=='as',[lo,hi]=rng(it);
 if(!l)return{t:S.me.coach?'First log':'',k:'first',why:reps(x)?`Pick a weight for ${lo}–${hi} reps close to failure.`:'Go for what you can hold with clean form.',s:[]};
 const w=l.sets,at=j=>w[Math.min(j,w.length-1)],n=Math.max(w.length,it.sets.filter(s=>work(s)&&s.t!='D').length),mk=g=>Array.from({length:n},(_,j)=>g(at(j),j)),same0=mk(s=>({w:s.w,r:s.r,s:s.s,d:s.d}));
 if(!S.me.coach)return{t:'',k:'',why:'',s:same0};
 if(x.type=='dur'||x.type=='dw')return{t:'Add time',k:'time',why:'5 s more than last time.',s:mk(s=>({w:s.w,s:(s.s||0)+5}))};
 if(!reps(x))return{t:'',k:'',why:'',s:same0};
 // U dopomoci znamená víc zátěže méně kilogramů dopomoci.
 const up=(v,d)=>Math.max(0,Math.round(((v||0)+(as?-d:d))*100)/100),e0=s=>e1(x,s,undefined,1),ld=s=>load(x,s);
 const pat=S.me.years<1?3:S.me.years<3?4:5,nl=!h.some(q=>q.sets.some(s=>ld(s)>0)),b=h.map(q=>Math.max(...q.sets.map(nl?s=>s.r||0:e0))),mw=Math.max(...h.slice(-pat*2).map(q=>ld(q.sets[0])));
 // Stagnace = stejná váha bez jediného opakování navíc (srovnává se stejný počet sérií, těžší další série je pokrok), nebo dlouho žádné nové maximum (mimo návrat po odlehčení).
 const L=h.slice(-pat-1),same=L.length>pat&&L.every(q=>(q.sets[0].w||0)==(w[0].w||0))&&!L.slice(1).some(q=>bett(x,L[0],q));
 const stall=same||b.length>pat*2&&Math.max(...b.slice(-pat*2))<=Math.max(...b.slice(0,-pat*2))&&h.slice(-pat).every(q=>ld(q.sets[0])>=mw*.95);
 const rep=(s,nw)=>{const k=load(x,{w:nw});return k>0?clamp(Math.floor((e0(s)/k-1)*30+.01),lo,hi):lo},top=w.every(s=>s.r>=hi);
 if(top||w.every(s=>s.r>=lo&&s.rir>=3)){if(as&&!w[0].w)return{t:'Add reps',k:'reps',why:'No assistance left. Switch to the bodyweight version.',s:same0};
  return{t:as?'Less assistance':'Add weight',k:'weight',up:1,d:st,why:top?`All sets hit ${hi} reps, ${as?'take off':'add'} ${f(st)} kg.`:`You had 3+ reps in reserve, ${as?'take off':'add'} ${f(st)} kg.`,s:mk(s=>({w:up(s.w,st),r:rep(s,up(s.w,st))}))}}
 // Bez závaží není co ubrat: lehčí trénink je míň opakování. Jinak aspoň o jeden krok lehčí.
 if(stall&&!def){const cut=!as&&!(w[0].w>0);return{t:'Deload',k:'deload',st:1,cut,why:`${pat} sessions without progress. ${cut?'Do about a third fewer reps this time':'Drop about 10%'} and build back up, or swap the exercise.`,s:mk(s=>cut?{w:s.w,r:Math.max(1,r((s.r||lo)*.7))}:{w:as?up(s.w,-Math.max(1,r(ld(s)*.1/st))*st):Math.max(0,Math.min(Math.round((s.w||0)*.9/st)*st,(s.w||0)-st)),r:hi})}}
 const p=h.at(-2);if(w[0].r<lo&&(as||w[0].w>0)&&p&&p.sets[0].r<lo&&(p.sets[0].w||0)==(w[0].w||0))return{t:as?'More assistance':'Reduce weight',k:'less',why:`Below ${lo} reps twice in a row.`,s:mk(s=>({w:up(s.w,-st),r:lo}))};
 let one=0;return{t:'Add reps',k:'reps',up1:w.some(s=>s.r<hi),why:def?'You are in a deficit: +1 rep on one set is enough, hold the rest.':'Same weight, +1 rep on every set below the top of the range.',s:mk(s=>{const go=s.r<hi&&(!def||!one++);return{w:s.w,r:s.r==null?lo:s.r+(go?1:0)}})}}
/** Cíl konkrétní série: ručně zadaný plán má přednost, jinak automatický (neznámá váha zůstane prázdná, ne nula); během tréninku reaguje na právě odcvičené série. */
const tgt=(it,j,g=goal(it))=>{const a=auto(it,j,g),s=it.sets[j];return s.pw==null&&s.pr==null&&s.ps==null&&s.pd==null?a:{w:s.pw??a?.w,r:s.pr??a?.r??rng(it)[0],s:s.ps??a?.s,d:s.pd??a?.d}};
function auto(it,j,g){
 const s=it.sets[j],main=q=>work(q)&&q.t!='D',k=it.sets.slice(0,j).filter(main).length,x=X(it.ex),st=x.step||2.5;let t=g.s[Math.min(k,g.s.length-1)];
 // Rozcvička se počítá z váhy první pracovní série: zapsané, plánované, jinak navržené.
 if(s.t=='W'){const a=g.s[0],q=it.sets.find(main),v=q?.w??q?.pw??a?.w;if(!a&&v==null)return null;const wi=it.sets.slice(0,j).filter(q=>!work(q)).length,z=wset(x,v,WU()[Math.min(wi,WU().length-1)]);return z}
 // Drop set jde od předchozí série dolů o pětinu, další běžná série se řídí poslední běžnou. U dopomoci je lehčí víc dopomoci.
 const dr=s.t=='D',B=it.sets.slice(0,j).filter(dr?work:main),d=B.filter(q=>q.done).at(-1),low=w=>x.type=='as'?w+Math.max(1,r(load(x,{w})*.2/st))*st:Math.min(Math.round(w*.8/st)*st,Math.max(0,w-st));
 if(dr&&!d&&reps(x)&&B.length){const p=B.at(-1),q=tgt(it,it.sets.indexOf(p),g),v=p.w??q?.w,n=p.r??q?.r;return q||p.w!=null?v==null&&x.type=='wr'?null:{w:low(v||0),r:n}:null}
 if(d&&reps(x)){const w=d.w||0,[lo]=rng(it);t=dr?{w:low(w),r:d.r}:d.r<lo&&x.type!='as'?{w:Math.max(0,w-st),r:lo}:{w,r:t?.r==null?d.r:d.r==null?t.r:Math.min(t.r,Math.max(d.r,lo))}}
 else if(d)t={w:d.w,r:d.r,s:t?.s??d.s,d:t?.d??d.d};
 return t||null}

/** Rozcvička: schéma [[% pracovní váhy, opakování], ...] z nastavení, váha na krok cviku a ne lehčí než prázdná osa. */
const WU=()=>S.me.wu?.length?S.me.wu:[[50,8],[70,5],[85,3]],barOf=x=>x.bar??(x.eq=='osa'?S.me.bars?.[0]?.w??20:0),plated=x=>x.type=='wr'&&(x.bar!=null||x.eq=='osa'||x.eq=='mul'||x.eq=='kot');
const wset=(x,w,q)=>{const st=x.step||2.5;return{w:x.type=='wr'?Math.max(plated(x)?barOf(x):0,Math.round((w||0)*q[0]/100/st)*st):0,r:q[1]}};
/** Návrh třemi znaky do řádku cviku: '+2.5 kg', '+1 rep', 'Hold', '−10%'. Ruční plán žádný návrh nemá. */
const gtag=(it,g=goal(it))=>{const W=it.sets.filter(work),x=X(it.ex),as=x.type=='as';if(W.length&&W.every(s=>s.pw!=null||s.pr!=null||s.ps!=null||s.pd!=null))return'';switch(g.k){case'first':return g.t;case'time':return'+5 s';case'weight':return(as?'−':'+')+f(g.d)+' kg';case'less':return(as?'+':'−')+f(x.step||2.5)+' kg';case'deload':return g.cut?'Fewer reps':'−10%';case'reps':return g.up1?'+1 rep':'Hold';default:return''}};
/** Kotouče na jednu stranu: {bar, per [kg od nejtěžšího], kg složená váha, left kolik kg chybí}. Hledá nejméně kotoučů, sada a počty párů (n, 0 = bez omezení) jsou v S.me.pl. */
function plates(kg,bar=20){
 const U=q=>Math.round(q*100),P=(S.me.pl||[25,20,15,10,5,2.5,1.25].map(w=>({w,n:0}))).filter(p=>p.w>0&&!p.off).map(p=>[U(p.w),p.n||99]).sort((a,b)=>b[0]-a[0]),T=Math.min(40000,U(Math.max(0,kg-bar)/2));
 let D=new Map([[0,[]]]);for(const[w,n]of P){const E=new Map(D);for(const[u,l]of D)for(let k=1;k<=n&&u+k*w<=T;k++){const v=u+k*w,o=E.get(v);if(!o||o.length>l.length+k||o.length==l.length+k&&(l[0]||w/100)>o[0])E.set(v,[...l,...Array(k).fill(w/100)])}D=E}
 const b=Math.max(...D.keys()),sum=bar+b/50;return{bar,per:D.get(b),kg:sum,left:Math.max(0,Math.round((kg-sum)*100)/100)}}

// ---------- svaly ----------
/** Podíl cviku na svalech: hlavní 1, vedlejší 0,5. */
const co=x=>memo('co'+x.id,()=>{const o={};for(const m of x.s||[])o[m]=.5;for(const m of x.p||[])o[m]=1;for(const[m,c]of Object.entries(o))if(GR[m])o[GR[m]]=Math.max(o[GR[m]]||0,c);return o});
/** Série na sval a skupinu: {sval:{n série, h série vážené blízkostí selhání, v objem}}. */
function mus(items,t){const o={};for(const it of items){const x=X(it.ex);if(!reps(x)&&x.type!='dur'&&x.type!='dw'&&x.type!='wd')continue;const C=Object.entries(co(x));for(const s of it.sets){if(!work(s))continue;const q=s.rir==null||s.rir<=2?1:s.rir<=3?.9:.75;for(const[m,c]of C){const z=o[m]??={n:0,h:0,v:0};z.n+=c;z.h+=c*q;z.v+=c*vol(x,s,t)}}}return o}
const hmus=h=>memo('m'+h.id,()=>mus(h.items,h.ts));
/** Součet svalů za tréninky. */
const musOf=H=>{const o={};for(const h of H)for(const[m,q]of Object.entries(hmus(h))){const z=o[m]??={n:0,h:0,v:0};z.n+=q.n;z.h+=q.h;z.v+=q.v}return o};
/** Tréninky staré a až b dní. */
const span=(a,b)=>memo('sp'+a+'-'+b,()=>{const t=Date.now();return S.hist.filter(h=>t-h.ts>=a*DAY&&t-h.ts<b*DAY)});
/** Odhad signálu k růstu svalu za poslední 4 týdny: objem × energie × bílkoviny. */
function muscle(m,B=bal()){return memo('mu'+m,()=>{
 const H=span(0,28),z=memo('m28',()=>musOf(H))[m]||{n:0,h:0,v:0},wk=clamp((Date.now()-(S.hist[0]?.ts||Date.now()))/7/DAY,1,4),freq=new Set(H.filter(h=>hmus(h)[m]).map(h=>key(h.ts))).size/wk;
 const vf=Math.min(1,Math.sqrt(z.h/wk/12)),en=B.d==null?1:clamp(1+B.d/500,0,1),pf=B.pr?clamp(.7+.3*(B.pr-.8)/.8,.7,1):1,tr=[];
 for(const x of S.ex.filter(x=>has(x.p,m)&&reps(x))){const q=sess(x.id).filter(s=>best(x,s)>0),t=Date.now(),a=q.filter(s=>t-s.ts<14*DAY),b=q.filter(s=>t-s.ts>=21*DAY&&t-s.ts<49*DAY);if(a.length&&b.length){const c=Math.max(...b.map(s=>best(x,s)));if(c>0)tr.push((Math.max(...a.map(s=>best(x,s)))/c-1)*100)}}
 const trend=tr.length?avg(tr):null;return{m,set:z.n/wk,v:z.v/wk,freq,vf,en,pf,sig:r(100*vf*en*pf),trend,st:trend==null?'not enough data':trend>=1?'getting stronger':trend<=-1.5?'getting weaker':'holding'}})}
/** Rutina na řadě: vybraná ručně (S.nxt, platí do příštího dokončeného tréninku), jinak po poslední odcvičené. */
const nextUp=()=>{const R=S.rout.filter(q=>!q.arch),c=S.nxt&&R.find(q=>q.id==S.nxt);if(c)return c;const l=S.hist.findLast(h=>R.some(q=>q.id==h.rid)),q=R.find(q=>q.id==l?.rid),F=R.filter(z=>(z.fold||'')==(q?.fold||''));return q?F[(F.indexOf(q)+1)%F.length]:R[0]};
