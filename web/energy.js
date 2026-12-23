'use strict';
// Forma, výpočty jídla a energie. Žádné obrazovky. Vše, co prochází celý deník, jde přes memo().

/** Živiny na 100 g v pevném pořadí. Neznámá hodnota je null, nikdy 0. */
const NU=['Calories','Protein','Carbs','Fat','Fibre','Sugar','Saturated fat','Salt'],NUU=['kcal','g','g','g','g','g','g','g'];
// tg = vše kolem cílů: pm/cm/fm způsob zadání maker (g, kg, pct, rest) a px/cx/fx jejich hodnota, dt rozdíl tréninkových dnů, dd kcal navíc, dw dny v týdnu (null = podle historie),
// bm výdej 'app' | 'own' a bo vlastní číslo, sh skryté doplňky, wb {den: kcal navíc}, bk podíl spálených kcal přičtený k cíli, lim limity živin, ng vlastní cíle živin, pin živiny v hlavičce, wa/cup/cups/wh/wd voda, gt/pace/gw záměr, ci/cd kontrola, ph začátky fází, fa půst
const TGD={pm:'g',cm:'g',fm:'g',px:0,cx:0,fx:0,dt:0,dd:300,dw:null,wb:{},bk:0,lim:{},ng:{},pin:[],wa:2000,cup:250,cups:[250,330,500],wh:0,wd:1,gt:'',pace:.5,gw:0,ci:1,cd:0,ph:[],fa:{on:0,h:16,st:0,en:0},wk:4,bm:'app',bo:0,sh:0};
defs({tg:{},gh:[],chk:[],acts:[]});
/** Nastavení cílů, chybějící klíče se doplní. */
const tg=()=>memo('tg',()=>{const t=S.tg??={};for(const k in TGD)if(t[k]===undefined)t[k]=clone(TGD[k]);return t});

/** Živiny položky deníku (e.g gramů). Vrací 8 čísel, neznámé jako null. */
const nut=e=>Array.from({length:8},(_,i)=>e.v[i]==null?null:e.v[i]*e.g/100);
const sum8=(a,pl)=>{const s=[0,0,0,0,0,0,0,0],m=s.miss=[0,0,0,0,0,0,0,0];s.n=0;if(a)for(const e of a){if(e.pl&&!pl)continue;s.n++;for(let i=0;i<8;i++){const v=e.v[i];if(v==null)m[i]++;else s[i]+=v*e.g/100}}return s};
/** Součet položek bez plánovaných (e.pl). Neznámé se přeskočí, tot(a).miss[i] = kolik položek hodnotu nemá. */
const tot=a=>sum8(a,0),totAll=a=>sum8(a,1);
const dk=()=>addD(tk(),S.fday),day=(k=dk())=>S.log[k]||[],dayMut=(k=dk())=>S.log[k]??=[],dx=(k=dk())=>S.dx[k]||{},dxMut=(k=dk())=>S.dx[k]??={};
/** Snědené položky dne (bez plánu) a součet dne, i z přenesených souhrnů S.days. */
const eaten=k=>day(k).filter(e=>!e.pl),dayTot=k=>memo('dt'+k,()=>{const t=tot(S.log[k]);if(t.n||!S.days[k])return t;const d=S.days[k],s=Array.from({length:8},(_,i)=>d[i]||0);s.miss=s.map((_,i)=>d[i]==null?1:0);s.n=1;s.old=1;return s});
/** Odhad výdeje bez dat: Mifflin-St Jeor × aktivita. */
const bmr=()=>{const m=S.me,b=bw();return b&&m.age&&m.h?10*b+6.25*m.h-5*m.age+(m.sex=='m'?5:-161):0};

// ---------- aktivity a tréninkové dny ----------
/** Tréninky podle dnů: Map den -> [trénink]. */
const byDay=()=>memo('byday',()=>{const M=new Map();for(const h of S.hist){const k=key(h.ts);M.has(k)?M.get(k).push(h):M.set(k,[h])}return M});
/** Aktivity dne: vlastní z dx.a a odcvičené tréninky s odhadem. [{n,kcal,min,i index v dx.a | wk id tréninku}] */
const acts=k=>[...(byDay().get(k)||[]).map(h=>({n:h.name,min:r((h.dur||0)/60),kcal:r(tg().wk*(bwAt(h.ts)||75)*Math.min(4,(h.dur||0)/3600)),wk:h.id})),...(dx(k).a||[]).map((a,i)=>({...a,i}))];
const burned=k=>sumBy(acts(k),a=>a.kcal);
/** Dny v týdnu, kdy cvičí (0 = pondělí): vlastní, nebo aspoň dvakrát za poslední 4 týdny. n = tréninků týdně. */
const usual=()=>memo('usual',()=>{const w=tg().dw;if(w)return{d:w,n:w.length};const c=[0,0,0,0,0,0,0],t=tk();let n=0;for(let i=1;i<=28;i++){const k=addD(t,-i);if(byDay().has(k)){c[(kd(k).getDay()+6)%7]++;n++}}return{d:c.flatMap((x,i)=>x>=2?[i]:[]),n:n/4}});
/** 1 tréninkový den, 0 volno. Ruční volba dne vyhrává. */
const isTr=k=>{const o=dx(k).tr;return o!=null?o:byDay().has(k)||k==tk()&&S.act||k>=tk()&&usual().d.includes((kd(k).getDay()+6)%7)?1:0};

// ---------- cíle ----------
/** Záznam historie cílů pro minulý den: {k od kdy platí, g základní cíle, t posuny dne jako dayT()}. Dnešek a budoucí dny nic. */
const ghAt=k=>k&&k<tk()&&S.gh.length?S.gh.findLast(x=>x.k<=k)||S.gh[0]:undefined;
/** Základní cíle platné v daný den [kcal, B, S, T]; minulé dny z historie změn S.gh. */
const base4=k=>{const h=ghAt(k);if(h)return h.g;const t=tg(),K=S.goal||0,W=expend().w||bw(),g=[0,S.gp,S.gc,S.gf],per=[0,4,4,9];
 [[1,t.pm,t.px],[2,t.cm,t.cx],[3,t.fm,t.fx]].forEach(([i,m,x])=>{if(m=='kg')g[i]=(x||0)*W;else if(m=='pct')g[i]=(x||0)*K/100/per[i]});
 [t.pm,t.cm,t.fm].forEach((m,j)=>{if(m=='rest'){const i=j+1;g[i]=K?Math.max(0,(K-sumBy([1,2,3].filter(q=>q!=i),q=>g[q]*per[q]))/per[i]):0}});
 return[K,r(g[1]||0),r(g[2]||0),r(g[3]||0)]};
/** Posun dne v týdnu i (0 = pondělí). Zvýšení se rozpočítá na ostatní dny, při všech sedmi se odečte jejich průměr. */
const wbS=(i,b=tg().wb||{})=>{const w=Object.values(b).filter(Boolean),n=w.length,s=sumBy(w,x=>x);return!n?0:n==7?b[i]-s/7:b[i]||-s/(7-n)};
/** Tréninkových dnů týdně pro rozpočet: vlastní volba platí i prázdná, bez historie odhad 3. */
const trN=()=>clamp(tg().dw?usual().n:usual().n||3,0,7);
/** Dnešní nastavení posunů: dd kcal navíc v tréninkový den a n tréninků týdně (jen když je zapnuté), wb dny v týdnu, bk podíl spálených. Ukládá se do S.gh. */
const dayT=()=>{const t=tg(),w=Object.entries(t.wb||{}).filter(x=>x[1]);return{...(t.dt?{dd:t.dd||0,n:trN()}:{}),...(w.length?{wb:Object.fromEntries(w)}:{}),...(t.bk?{bk:t.bk}:{})}};
/** Posuny platné v daný den. Záznam bez t je ze starší verze a bere dnešní nastavení. */
const dayTAt=k=>ghAt(k)?.t||dayT();
/** Posun kcal podle dne: trénink a volno, dny v týdnu. Týdenní průměr zůstává. */
const shift=(k,t=dayTAt(k))=>(t.dd?t.dd*(isTr(k)-t.n/7):0)+wbS((kd(k).getDay()+6)%7,t.wb||{});
/** Cíle dne: {k kcal, p, c, f, fib, sug, sat, salt, w voda ml, tr 1|0|null, add přičtené spálené kcal}. 0 = bez cíle. */
const targets=(k=dk())=>memo('t'+k,()=>{const t=tg(),q=dayTAt(k),[K,p,c,f0]=base4(k),d=K?shift(k,q):0,add=K&&q.bk?r(burned(k)*q.bk):0,k1=K?Math.max(0,(d?r((K+d)/10)*10:r(K))+add):0;
 return{k:k1,p,c:c?Math.max(0,r(c+(k1-K)/4)):0,f:f0,fib:t.lim[4]||0,sug:t.lim[5]||0,sat:t.lim[6]||0,salt:t.lim[7]||0,w:t.wa,tr:q.dd!=null?isTr(k):null,add}});

// ---------- úplné dny a adaptivní výdej ----------
/** Stav všech zapsaných dnů: Map den -> 'full' | 'part' | 'fast' | 'out'. Ruční volba (dx.ok 1, 0, 'f') vyhrává, jinak aspoň 60 % mediánu úplných dnů za 28 dní. */
const states=()=>memo('states',()=>{const M=new Map(),t=tk(),K=[...new Set([...Object.keys(S.days),...Object.keys(S.log),...Object.keys(S.dx).filter(k=>S.dx[k].ok=='f')])].filter(k=>k<t).sort(),R=[];let nf=0;
 const lo=.6*(S.goal||bmr()*S.me.act||1500);
 for(const k of K){const o=dx(k).ok,d=dayTot(k);let s;if(o=='f')s='fast';else if(!d.n)continue;else if(o===1||d.old)s='full';else if(o===0)s='out';else{while(R.length&&dayDiff(R[0][0],k)>28)R.shift();const v=R.map(x=>x[1]).sort((a,b)=>a-b),m=v.length?v[v.length>>1]:0;s=d[0]>=(nf>=14&&m?.6*m:lo)?'full':'part'}
  M.set(k,s);if(s=='full'){R.push([k,d[0]]);nf++}}return M});
/** Kalmanův filtr: společný odhad skutečné váhy a výdeje. days [{i kcal|null, w kg|null, p 1 = nová fáze}] od nejstaršího bez mezer. */
function kalman(days,prior,o={}){
 const K=7700,qE=o.qE??14,qW=.05,R=.9,sM=600,seen=[],out=[];let w=null,E=prior,a,b,c,since=99;
 days.forEach((d,t)=>{since=d.p?0:since+1;
  if(w==null){if(d.w!=null){w=d.w;a=R*R;b=0;c=300**2}}
  else{let i=days[t-1].i,s=0;if(i==null){const l=seen.slice(-21);i=l.length?avg(l):E;s=sM}
   const wt=since<8?(o.wat??.5):0;w+=(i-E)/K;a+=-2*b/K+c/K**2+qW**2+(s/K)**2+wt**2;b-=c/K;c+=qE**2;
   if(d.w!=null){const s2=a+R*R,m=2.5*Math.sqrt(s2),y=clamp(d.w-w,-m,m),g=a/s2,h=b/s2;w+=g*y;E+=h*y;c-=h*b;b*=1-g;a*=1-g}}
  if(d.i!=null)seen.push(d.i);out.push({w,E,sd:Math.sqrt(c??300**2)})});
 return out}
/** Výdej: {e kcal/den, b bez přičtených aktivit, sd, st 'learning'|'stable'|'hold', w trend váhy, pace kg/týden, nf úplných dnů, nw vážení, out [{k,w,E}], src}. */
const expend=()=>memo('expend',()=>{
 const t=tk(),M=states(),bk=tg().bk,W=new Map();for(const[ts,v]of S.wt){const k=key(ts),x=W.get(k);W.set(k,x?[x[0]+v,x[1]+1]:[v,1])}
 const F=[...M].filter(x=>x[1]=='full'||x[1]=='fast').map(x=>x[0]),b0=bw(),pr=bmr()*S.me.act||(b0?33*b0:0),lo=addD(t,-730),wk=[...W.keys()].sort();
 const none={e:r(pr),b:r(pr),sd:300,st:'learning',w:b0,pace:null,nf:F.length,nw:wk.length,out:[],src:'formula estimate'};
 if(!F.length||!wk.length||!pr)return none;
 let k=F[0]<wk[0]?F[0]:wk.findLast(x=>x<=F[0]);if(k<lo)k=lo;
 const D=[],ph=new Set(tg().ph);for(;k<=t;k=addD(k,1)){const s=M.get(k),w=W.get(k);D.push({k,i:s=='full'||s=='fast'?dayTot(k)[0]-(bk?bk*burned(k):0):null,w:w?w[0]/w[1]:null,p:ph.has(k)?1:0})}
 // Vzorec už pohyb obsahuje, proto se od něj přičítané aktivity odečtou.
 const mb=bk?avg(D.slice(-29,-1).map(d=>bk*burned(d.k))):0,o=kalman(D,Math.max(0,pr-mb)).map((x,i)=>({...x,k:D[i].k})),L=o.at(-1);if(!L||L.w==null)return none;
 const nf=D.filter(d=>d.i!=null).length,nw=D.filter(d=>d.w!=null).length,l7=D.slice(-8,-1).filter(d=>d.i!=null).length,lw=wk.findLast(x=>x<=t),st=nf<14||nw<6?'learning':l7<4||dayDiff(lw,t)>10?'hold':'stable';
 // Při pozastavení platí poslední hodnota z doby, kdy byl zápis úplný.
 let q=L;if(st=='hold'){let j=D.length-1;while(j>0&&D[j].i==null)j--;q=o[Math.min(o.length-1,j+1)]}
 const p=o.at(-15);
 return{e:r(q.E+mb),b:r(q.E),sd:r(q.sd),st,w:L.w,pace:p?.w!=null?(L.w-p.w)/2:null,nf,nw,out:o,src:nf>=10&&nw>=4?'from food and weight':'formula estimate'}});
/** Výdej, se kterým počítají cíle: {v kcal/den, b bez přičtených aktivit, own 1 = jeho číslo, src}. Statistiky ukazují dál změřený expend(). */
const burn=()=>{const t=tg(),x=expend();return t.bm=='own'&&t.bo>0?{v:r(t.bo),b:r(t.bo-(x.e-x.b)),own:1,src:'your number'}:{v:x.e,b:x.b,own:0,src:x.src}};
/** Vlastní číslo jde použít i dřív, než je výdej změřený; potřebuje jen váhu. */
const burnOwn=()=>!!(burn().own&&expend().w);
/** Energetická bilance za 4 týdny z úplných dnů. {kc příjem, pr bílkoviny g/kg, tdee, src, d přebytek kcal/den, k 'def'|'eq'|'sur'|'?', n dní}. */
function bal(){return memo('bal',()=>{
 const t=tk(),from=addD(t,-28),D=[...states()].filter(([k,s])=>k>=from&&(s=='full'||s=='fast')).map(x=>dayTot(x[0])),b=bw(),x=expend();
 const kc=avg(D.map(d=>d[0])),pr=b?avg(D.map(d=>d[1]))/b:0,tdee=x.e,d=D.length>=4&&tdee?kc-tdee:null;
 return{kc,pr,tdee,src:x.src,d,k:d==null?'?':d<-150?'def':d>150?'sur':'eq',n:D.length}})}
const BN={'?':'Not enough data',def:'Deficit',sur:'Surplus',eq:'Maintenance'};

// ---------- návrh cíle ----------
const SGN={lose:-1,keep:0,gain:1};
/** Změna kcal za den pro záměr: tempo v % váhy týdně, 7700 kcal na kg. U udržení ±0,7 kg kolem cílové váhy nic. */
const paceK=(gt,pace,w,gw)=>{if(gt=='keep')return gw&&Math.abs(w-gw)>.7?Math.sign(gw-w)*.0015*w*1100:0;return(SGN[gt]||0)*pace/100*w*1100};
/** Návrh pro týdenní kontrolu: {to nový cíl, from, raw, step, why, done 1 = cílové váhy dosaženo}. */
const proposal=()=>{const t=tg(),x=expend(),raw=burn().b+paceK(t.gt,t.pace,x.w,t.gw),from=S.goal||0,L=S.chk.at(-1),free=!from||!L||(t.ph.at(-1)||'')>L.k,done=t.gw&&(t.gt=='lose'&&x.w<=t.gw||t.gt=='gain'&&x.w>=t.gw)?1:0;
 let s=raw-from;if(!free)s=clamp(s,-150,150);const no=Math.abs(s)<40;return{from,raw:r(raw),step:no?0:r(s),to:no?from:Math.max(0,r((from+s)/10)*10),no,done}};
/** Kontrola je na řadě: výdej je ustálený a od poslední uplynul týden (nebo je zvolený den). */
const ciDue=()=>{const t=tg(),L=S.chk.at(-1),n=L?dayDiff(L.k,tk()):99,wd=(kd(tk()).getDay()+6)%7;return!!(t.ci&&(expend().st=='stable'||burnOwn()&&expend().nf>3)&&(n>=7||n>=4&&wd==t.cd))};
// ---------- série zapsaných dnů ----------
// dx[den].on = kcal zapsané ještě ten den, .ot = cíl, který tehdy platil. Píše se jen dnešek, minulé dny jsou zmrazené, proto je pozdější doplnění neopraví.
// S.seen = poslední den, kdy aplikace běžela. Dřívější den (posunuté hodiny) se nezapíše.
defs({seen:'',sup:[]});
const stMark=()=>{const k=tk();if(S.seen&&k<S.seen)return;S.seen=k;const c=r(tot(S.log[k])[0]);if(c>0||S.dx[k]?.on!=null){const d=dxMut(k);d.on=c;d.ot=targets(k).k}};
const stOk=k=>{const d=dx(k);return d.on>0&&d.on>=(d.ot||0)/2};
/** Série: {n teď, best nejdelší, td 1 = dnešek už platí}. Nedokončený dnešek ji nepřeruší. */
const streak=()=>{const t=tk(),td=stOk(t)?1:0;let n=0,best=0,c=0,p='';for(let k=td?t:addD(t,-1);stOk(k);k=addD(k,-1))n++;
 for(const k of Object.keys(S.dx).filter(k=>k<=t&&stOk(k)).sort()){c=p&&addD(p,1)==k?c+1:1;p=k;best=Math.max(best,c)}return{n,best,td}};
// Historie cílů a posunů, aby minulé dny ukazovaly cíl, který tehdy platil. Dnešek se přepisuje, po posunu hodin zpět se nezapisuje nic.
// Záznam ze starší verze nemá posuny; dostane ty, které platí při prvním spuštění, takže minulé dny vypadají jako dosud a další změna je nepřepíše.
const ghMark=()=>{const t=tk(),g=base4(),T=dayT(),L=S.gh.at(-1),j=JSON.stringify;for(const h of S.gh)h.t??=T;if(!L){if(g.some(Boolean))S.gh.push({k:t,g,t:T})}else if(L.k<=t&&(L.g.join()!=g.join()||j(L.t)!=j(T)))L.k==t?Object.assign(L,{g,t:T}):S.gh.push({k:t,g,t:T})};
// Položky budoucích dnů jsou vždy jen plán.
// Den, který už jednou byl dneškem (let na západ, hodiny zpět), se nechá být.
const fdPlan=()=>{const t=tk();for(const k in S.log)if(k>t&&k>S.seen)for(const e of S.log[k])e.pl=1};
AFTER.push(()=>{ghMark();fdPlan();stMark()});
