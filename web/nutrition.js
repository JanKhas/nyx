'use strict';
// Forma, výživa: živiny proti doporučeným dávkám, cíle a průvodce, týdenní kontrola, statistika a export.

// ---------- živiny ----------
/** [klíč, název, jednotka, index, skupina]; index 0..7 = v, 8.. = mi. Pořadí je pořadí na obrazovce. */
const NT=[['kcal','Calories','kcal',0,0],['p','Protein','g',1,0],['leu','Leucine','g',37,0],['c','Carbs','g',2,0],['sug','Sugar','g',5,0],['fib','Fibre','g',4,0],['alc','Alcohol','g',13,0],
 ['f','Fat','g',3,1],['sat','Saturated','g',6,1],['mufa','Monounsaturated','g',9,1],['pufa','Polyunsaturated','g',10,1],['o3','Omega-3','g',11,1],['o6','Omega-6','g',12,1],['chol','Cholesterol','mg',8,1],
 ['va','Vitamin A','µg',15,2],['vd','Vitamin D','µg',16,2],['ve','Vitamin E','mg',17,2],['vk','Vitamin K','µg',18,2],['b1','B1, thiamin','mg',19,2],['b2','B2, riboflavin','mg',20,2],['b3','B3, niacin','mg',21,2],['b5','B5, pantothenic','mg',22,2],['b6','B6','mg',23,2],['b7','B7, biotin','µg',24,2],['b9','B9, folate','µg',25,2],['b12','B12','µg',26,2],['vc','Vitamin C','mg',27,2],
 ['salt','Salt','g',7,3],['k','Potassium','mg',28,3],['ca','Calcium','mg',29,3],['mg','Magnesium','mg',30,3],['ph','Phosphorus','mg',31,3],['fe','Iron','mg',32,3],['zn','Zinc','mg',33,3],['io','Iodine','µg',34,3],['cu','Copper','mg',35,3],['mn','Manganese','mg',36,3]];
const NTK=Object.fromEntries(NT.map(x=>[x[0],x])),NTG=['Macros','Fats','Vitamins','Minerals'];
/** Doporučené denní dávky, dospělí. EFSA DRV 2017 a UL 2025, nasycené tuky WHO, leucin WHO: {r dávka, max 1 = strop místo minima, ul horní hranice, s zdroj}. K kcal, w kg. */
const nuRef=(k,K=S.goal||2500,w=bw()||75)=>{const M=S.me.sex!='z'&&S.me.sex!='f',MJ=K*4.184/1000,a=S.me.age,E='EFSA',t={
 p:[.83*w,0,0,'EFSA, 0.83 g/kg'],leu:[.039*w,0,0,'WHO, 39 mg/kg'],fib:[25],c:[.45*K/4,0,0,'EFSA, 45 % of energy'],f:[.2*K/9,0,0,'EFSA, 20 % of energy'],sat:[.1*K/9,1,0,'WHO, 10 % of energy'],o3:[.005*K/9+.25,0,0,'EFSA, 0.5 % of energy as ALA and 250 mg EPA and DHA'],o6:[.04*K/9,0,0,'EFSA, 4 % of energy'],
 va:[M?750:650],vd:[15,0,100],ve:[M?13:11,0,300],vk:[70],b1:[.1*MJ,0,0,'EFSA, 0.1 mg per MJ'],b2:[1.6],b3:[1.6*MJ,0,0,'EFSA, 1.6 mg per MJ'],b5:[5],b6:[M?1.7:1.6,0,12],b7:[40],b9:[330],b12:[4],vc:[M?110:95],
 salt:[5,1],k:[3500],ca:[a&&a<25?1000:950,0,2500],mg:[M?350:300],ph:[550],fe:[M||a>50?11:16],zn:[M?11.7:9.3,0,25],io:[150,0,600],cu:[M?1.6:1.3,0,5],mn:[3]}[k];
 return t?{r:t[0],max:t[1]||0,ul:t[2]||0,s:t[3]||E}:null};
const LIMI={fib:4,sug:5,sat:6,salt:7},LMAX={sug:1,sat:1,salt:1};
/** Vlastní cíl živiny, jinak doporučená dávka. {r, max, ul, s, own}. */
const nuGoal=(k,d)=>{const t=tg(),own=LIMI[k]?t.lim[LIMI[k]]:t.ng[k],q=nuRef(k);if(own>0)return{r:own,max:LMAX[k]||0,ul:q?.ul||0,s:'Your target',own:1};const g=targets(d||tk()),m={kcal:g.k,p:g.p,c:g.c,f:g.f}[k];return m?{r:m,max:0,ul:0,s:'Your target',day:1}:q||{r:0,max:0,ul:0,s:''}};
const MIC=new Map();
/** Vitamíny a minerály na 100 g (30 hodnot, viz data.md), u receptu dopočtené ze složek. null = neznámé. */
const miOf=e=>{if(e.mi)return e.mi;const i=e.id;if(!i||typeof foodById!='function')return null;if(MIC.has(i))return MIC.get(i);
 return memo('mi'+i,()=>{let m=foodById(i)?.mi||null;if(!m&&/^r:/.test(i)){const q=S.rec.find(x=>x.id==i),y=q&&(q.y||sumBy(q.it,x=>x.g));if(y){const L=q.it.map(x=>[x.g,x.id!=i?miOf(x):null]);if(L.some(x=>x[1]))m=Array.from({length:30},(_,j)=>L.every(x=>x[1]?.[j]!=null)?sumBy(L,x=>x[1][j]*x[0])/y:null)}}if(m&&/^[bd]:/.test(i))MIC.set(i,m);return m})};
/** Součet živin položek: {v 38 hodnot, kn kcal potravin, které hodnotu uvádějí, kc kcal celkem}. */
const nuSum=L=>{const v=Array(38).fill(0),kn=Array(38).fill(0);let kc=0;for(const e of L){const q=e.g/100,c=(e.v[0]||0)*q,m=miOf(e);kc+=c;for(let i=0;i<8;i++)if(e.v[i]!=null){v[i]+=e.v[i]*q;kn[i]+=c}if(m)for(let i=0;i<30;i++)if(m[i]!=null){v[i+8]+=m[i]*q;kn[i+8]+=c}}return{v,kn,kc}};
/** Dny pro průměr: úplné dny za n dní před k, u n = 1 jen den k. */
const nuDays=(k,n)=>{if(n<2)return[k];const M=states(),a=[];for(let i=1;i<=n;i++){const q=addD(k>=tk()?tk():addD(k,1),-i);if(M.get(q)=='full'&&S.log[q]?.length)a.push(q)}return a};
const nuOver=(k,n)=>memo(`nu${k}|${n}`,()=>{const D=nuDays(k,n),s=nuSum(D.flatMap(eaten));return{...s,n:D.length,D,m:s.v.map(x=>x/Math.max(1,D.length)),cov:s.kn.map(x=>s.kc?x/s.kc:0)}});
const nuF=(x,u)=>x==null?'–':u=='kcal'||x>=100?nb(x):f(x,x>=10?1:2);
const nuRow=([k,n,u,i],s,d,cv=1,a='nuone')=>{const c=s.cov[i],g=nuGoal(k,d),x=c>.02?s.m[i]:null,o=x!=null&&(g.max&&x>g.r||g.ul&&x>g.ul);
 return`<button class="nu-r" data-a="${a}" data-i="${k}"><span class="el">${E(n)}${x!=null&&c<.9&&Math.abs(c-cv)>.05?`<small>${r(c*100)} %</small>`:''}</span>${x!=null&&g.r?fdBar(x/g.r):'<i></i>'}<span class="nu-v"><b class="${o?'ov':''}">${nuF(x,u)}</b> <small>${x==null?'':(g.r?'/ '+nuF(g.r,u):'')+(k=='kcal'?'':' '+u)}</small></span></button>`};
Z.nutr=o=>{const n=o.n||1,s=nuOver(o.k,n),mi=NT.filter(x=>x[4]>1&&x[0]!='salt'),cv=avg(mi.map(x=>s.cov[x[3]]));
 return head('Nutrients',{s:n>1?`${s.n} complete days`:dayName(o.k),r:hb('target','ngoal','','Nutrient targets')})+seg([[1,'Day'],[7,'7 days'],[30,'30 days']],n,'nun')
 +(s.kc?`<p class="note">${cv>.02?`Vitamins and minerals known for ${r(cv*100)} % of kcal`:'These foods do not state vitamins and minerals.'}</p>`+NTG.map((t,j)=>[t,NT.filter(x=>x[4]==j&&(cv>.02||s.cov[x[3]]>.02)&&(x[0]!='alc'||s.v[13]>0))]).filter(x=>x[1].length).map(([t,L])=>sec(t)+card(L.map(x=>nuRow(x,s,o.k,x[3]>7?cv:1)).join(''),'nu-c')).join('')+note('Bars end at the reference intake for your sex and age (EFSA). A percentage after a name is the share of kcal that states it, when it differs. Judge vitamins over 7 days.'):empty(n>1?'No complete days in this period.':'Nothing eaten yet.'))};
Object.assign(A,{nun(n){topv().n=+n;draw()},nuone(q){const o=topv();push('nuone',{q,k:o?.k||dk(),n:o?.n||1})},nupin(q){const p=tg().pin;p.includes(q)?p.splice(p.indexOf(q),1):p.length<3?p.push(q):toast('Three at most');draw()}});
Z.nuone=o=>{const[k,n,u,i]=NTK[o.q],s=nuOver(o.k,o.n),g=nuGoal(k,o.k),t=tg(),c=s.cov[i],L=nuTop(s.D.flatMap(eaten),i),sum=s.v[i],D=memo('nt'+k,()=>nuDays(tk(),30).reverse().map(d=>{const z=nuSum(eaten(d));return[+kd(d),z.kc&&z.kn[i]/z.kc>.5?z.v[i]:null]})),lk=LIMI[k],mac={kcal:1,p:1,c:1,f:1}[k];
 return head(n,{s:o.n>1?`Mean of ${s.n} days`:dayName(o.k)})+`<div class="fd-w"><div class="fd-n"><span class="n36">${c>.02?nuF(s.m[i],u):'–'}</span><span class="dim g1">${u}</span><span class="fd-of">${g.r?(g.max?'at most ':'of ')+nuF(g.r,u):''}</span></div>${g.r&&c>.02?DRAW.macro(s.m[i],g.r,366):''}</div>`
 +(D.filter(x=>x[1]!=null).length>2?sec('30 days')+card(chart(D,{h:120,fm:v=>nuF(v,u)+' '+u,ref:g.r||null}),'nu-ch'):'')
 +(L.length&&sum?sec('Top foods')+card(L.slice(0,8).map(x=>nuShare(x,sum,u)).join(''),'nu-c'):'')
 +sec('Target')+card((mac?row('Set in daily targets',{a:'ftgt',ch:1}):field(LMAX[k]?'At most':'At least',lk?`tg.lim.${lk}`:`tg.ng.${k}`,g.own?g.r:null,u,{ph:nuRef(k)?nuF(nuRef(k).r,u):'–',on:'nug'}))+(mac?'':`<label class="row fld"><span class="rt"><span>Show on the Food tab</span></span><input type="checkbox" class="sw" ${t.pin.includes(k)?'checked':''} data-ch="nupin" data-i="${k}"></label>`))
 +(nuRef(k)&&!mac?note(`Reference ${nuF(nuRef(k).r,u)} ${u}, ${nuRef(k).s}.${g.ul?` Upper level ${nb(g.ul)} ${u}.`:''}${c<.9&&c>0?` Known for ${r(c*100)} % of kcal, the real amount is higher.`:''}`):'')};
/** Vlastní cíle všech živin na jednom místě; štítkové hodnoty jsou v Daily targets. */
const NGL=NT.filter(x=>x[3]>7),ngN=()=>NGL.filter(x=>tg().ng[x[0]]>0).length;
Z.ngoal=()=>{const t=tg();return head('Nutrient targets')+[['Vitamins',2],['Minerals',3],['Fats and other']].map(([h,j])=>sec(h)+card(NGL.filter(x=>j?x[4]==j:x[4]<2).map(([k,n,u])=>field(n,'tg.ng.'+k,t.ng[k]||null,u,{ph:nuRef(k)?nuF(nuRef(k).r,u):'–',on:'nug'})).join(''))).join('')+note('Grey values are the EFSA reference for your sex and age. They apply until you type your own.')};
A.ngoal=()=>push('ngoal');
ON.nupin=t=>A.nupin(t.dataset.i);ON.nug=()=>{};
/** Potraviny podle podílu na živině i: [[název, množství], ...]. */
const nuTop=(L,i)=>{const M=new Map();for(const e of L){const x=i<8?e.v[i]:miOf(e)?.[i-8];if(x)M.set(e.n,(M.get(e.n)||0)+x*e.g/100)}return[...M].sort((a,b)=>b[1]-a[1])};
const nuShare=([n,x],sum,u,d=1)=>`<div class="nu-r"><span class="el">${E(n)}</span><svg class="d" width="72" height="8" aria-hidden="true"><rect class="p" y="3" width="72" height="2" rx="1"/><rect class="k" y="3" width="${f(72*x/sum,1)}" height="2" rx="1"/></svg><span class="nu-v"><b>${nuF(x/d,u)}</b> <small>${u}, ${r(x/sum*100)} %</small></span></div>`;
/** Připnuté živiny pod makry v hlavičce dne. */
const fdPins=k=>{const p=tg().pin;if(!p.length)return'';const s=nuOver(k,1);return`<div class="fd-m">${p.map(q=>{const[,n,u,i]=NTK[q],g=nuGoal(q,k);return fdMac(n.split(',')[0],s.cov[i]>.02?nuF(s.m[i],u):s.kc?'–':'0',g.r,k,'nupn',q)}).join('')}</div>`};
A.nupn=q=>push('nuone',{q,k:dk(),n:1});

// ---------- cíle ----------
const MODE=[['g','g'],['kg','g/kg'],['pct','%'],['rest','the rest']],MKEY=[null,'p','c','f'],PER=[0,4,4,9];
let TGG=[0,0,0,0]; // gramy při posledním vykreslení, kvůli převodu při změně způsobu zadání
const wkCols=()=>{const m=monday(tk()),V7=Array.from({length:7},(_,i)=>{const k=addD(m,i);return Math.max(0,r((S.goal+shiftWd(i))/10)*10)}),mx=Math.max(...V7),lo=Math.min(...V7)*.6;return`<svg class="d" width="354" height="74" viewBox="0 0 354 74" role="img" aria-label="Targets by weekday">${V7.map((v,i)=>{const x=25+i*50.6;return DRAW.S(x,56,Math.max(3,(v-lo)/(mx-lo||1)*38),v>S.goal+5?'k':'m',5)+`<text x="${x}" y="72" text-anchor="middle">${'MTWTFSS'[i]}</text><text x="${x}" y="${56-(v-lo)/(mx-lo||1)*38-5}" text-anchor="middle">${nb(v)}</text><rect data-a="tgday" data-i="${i}" x="${x-25}" y="0" width="50" height="74" fill="transparent"/>`}).join('')}</svg>`};
/** Posun kcal pro obyčejný den v týdnu i podle obvyklých tréninkových dnů. */
const shiftWd=i=>{const t=tg();return(t.dt?t.dd*((usual().d.includes(i)?1:0)-trN()/7):0)+wbS(i)};
const tgSum=()=>{const g=base4(),s=sumBy([1,2,3],i=>g[i]*PER[i]);return g[0]&&(s-g[0]>25||g[1]&&g[2]&&g[3]&&g[0]-s>25)?`Protein, carbs and fat make ${nb(s)} kcal`:''};
Z.targets=()=>{const t=tg(),g=TGG=base4(),x=expend(),bu=burn(),wn=Object.values(t.wb).some(Boolean),K=S.goal;
 const mac=(i,n)=>{const m=t[MKEY[i]+'m'],p=m=='g'?'g'+MKEY[i]:'tg.'+MKEY[i]+'x',v=m=='g'?S['g'+MKEY[i]]:t[MKEY[i]+'x'];return`<div class="row fld tg-m"><span class="rt"><span>${n}</span></span>${m=='rest'?`<b class="num" id="tg-${i}">${nb(g[i])}</b>`:num(p,v||null,{z:1,on:'tgl',l:n,d:2})}<label><select id="tg-s${i}" data-p="tg.${MKEY[i]}m" data-on="tgmode" data-r data-i="${i}" aria-label="${n} unit">${MODE.map(([k,q])=>`<option value="${k}" ${k==m?'selected':''}>${q}</option>`).join('')}</select>${ic('chevron.down',11)}</label><small class="tg-g">${m=='g'?'':`<span id="tg-g${i}">${nb(g[i])}</span> g`}</small></div>`};
 return head('Daily targets',{r:hb('ellipsis','tgmenu','','More')})
 +card(field('Calories','goal',S.goal,'kcal',{int:1,on:'tgl'})+mac(1,'Protein')+mac(2,'Carbs')+mac(3,'Fat'))
 +`<p class="note" id="tg-sum">${tgSum()}</p>`+card(row('Daily burn',{a:'burngo',v:bu.v?nb(bu.v):'–',vs:bu.own?'your number':!bu.v?'':x.st=='learning'?'estimate':'± '+x.sd,ch:1})+row('Vitamins, minerals and more',{a:'ngoal',v:ngN()?`<small>${ngN()} set</small>`:'',ch:1}))+btn('Calculate for me','wizgo')
 +sec('Week')+card((K&&(t.dt||wn)?`<div class="tg-w">${wkCols()}</div>`:'')+tog('More on training days','tg.dt',t.dt)+(t.dt?field('Extra','tg.dd',t.dd,'kcal',{int:1,ch:'redraw'})+`<div class="row fld"><span class="rt"><span>Training days</span></span><span class="tg-d">${[0,1,2,3,4,5,6].map(i=>`<button class="${usual().d.includes(i)?'on':''}" data-a="tgwd" data-i="${i}" aria-pressed="${usual().d.includes(i)}">${'MTWTFSS'[i]}</button>`).join('')}</span></div>`:'')+(!K||t.dt||wn?'':row('More on some days',{a:'tgdays',ch:1})))+(t.dt||wn?note('Tap a day to move kcal to it. The weekly mean stays.'):'')
 +sec('Limits')+card([['fib','Fibre, at least'],['sug','Sugar, at most'],['sat','Saturated fat, at most'],['salt','Salt, at most']].map(([k,n])=>field(n,`tg.lim.${LIMI[k]}`,t.lim[LIMI[k]],'g',{ph:nuRef(k)?f(nuRef(k).r,0):'–'})).join(''))
 +sec('Water and fasting')+card(field('Water','tg.wa',t.wa,'ml',{int:1})+row('Cups',{a:'water',v:`<small>${t.cups.map(c=>c).join(', ')} ml</small>`})+tog('Fasting timer','tg.fa.on',t.fa.on))
 +sec('Check-in')+card(tog('Weekly check-in','tg.ci',t.ci)+(t.ci?pick('Day','tg.cd',t.cd,['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].map((d,i)=>[i,d]),{n:1}):'')+pick('Add burned calories','tg.bk',t.bk,[[0,'Off'],[.5,'50 %'],[1,'100 %']],{n:1}))+note('Training is already inside what you burn, so burned calories stay off unless you want them.')};
ON.tgl=()=>{MEM.clear();const g=base4();TGG=g;for(const i of[1,2,3]){const a=$('tg-'+i),b=$('tg-g'+i);if(a)a.textContent=nb(g[i]);if(b)b.textContent=nb(g[i])}const s=$('tg-sum');if(s)s.textContent=tgSum()};
ON.redraw=()=>draw();
ON.tgmode=t=>{const i=+t.dataset.i,m=t.value,g=TGG[i],q=S.tg,W=expend().w||bw()||75,k=MKEY[i];if(m=='rest')for(const j of[1,2,3])if(j!=i&&q[MKEY[j]+'m']=='rest'){q[MKEY[j]+'m']='g';S['g'+MKEY[j]]=TGG[j]}
 if(m=='g')S['g'+k]=g;else if(m=='kg')q[k+'x']=r(g/W*20)/20;else if(m=='pct')q[k+'x']=S.goal?r(g*PER[i]/S.goal*100):0};
Object.assign(A,{
 tgmenu(_,el){return menu(el,[['Calculate for me',()=>A.wizgo(),{ic:'target'}],['Weekly check-in',()=>push('checkin'),{ic:'scalemass'}],['Vitamins and minerals',()=>push('ngoal'),{ic:'list.bullet'}],['Statistics',()=>push('fstat'),{ic:'chart.bar'}],['Clear all targets',()=>{const o=clone([S.goal,S.gp,S.gc,S.gf,S.tg]);Object.assign(S,{goal:0,gp:0,gc:0,gf:0});Object.assign(S.tg,{pm:'g',cm:'g',fm:'g',dt:0,wb:{},lim:{}});draw();toast('Targets cleared',()=>{[S.goal,S.gp,S.gc,S.gf,S.tg]=o})},{x:1,ic:'trash'}]])},
 tgwd(i){const d=[...usual().d],j=d.indexOf(+i);j<0?d.push(+i):d.splice(j,1);tg();S.tg.dw=d.sort();draw()},
 tgdays(){tg();S.tg.wb={4:200,5:200};draw()},
 tgday(i,el){const w=tg().wb,N7=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];return menu(el,[0,100,200,300,400,500,-200].map(v=>[v?(v>0?'+':'−')+Math.abs(v)+' kcal':'No change',()=>{v?w[i]=v:delete w[i];draw()},{on:(w[i]||0)==v}]),N7[i])}});
// Gramy maker drží krok se způsobem zadání (g/kg podle váhy, % a zbytek podle kcal), aby je jiné moduly četly rovnou z S.
AFTER.push(()=>{const t=tg();if(t.pm=='g'&&t.cm=='g'&&t.fm=='g')return;const g=base4();[1,2,3].forEach(i=>{if(t[MKEY[i]+'m']!='g')S['g'+MKEY[i]]=g[i]})});

// ---------- výdej: jeho číslo, nebo změřený ----------
/** Porovnání jeho odhadu s tím, co ukazuje váha. */
const burnCmp=()=>{const x=expend(),o=tg().bo,d=r((o-x.e)/10)*10;return x.st=='learning'?'Not enough data yet, needs about 2 weeks of food and weight.':!o?'Type your guess to compare it.':Math.abs(d)<50?'Your guess matches what your weight shows.':`Your guess is ${nb(Math.abs(d))} kcal ${d>0?'higher':'lower'} than your weight shows.`};
A.burngo=()=>push('burn');A.burnm=m=>{tg().bm=m;hap('select');draw()};
Z.burn=()=>{const t=tg(),x=expend(),B=burn(),st=x.st=='learning'?`From the formula, ${x.nf} of 14 complete days, ${x.nw} of 6 weigh-ins`:x.st=='hold'?'Last measured, needs newer food and weight':'From your food and weight, ± '+x.sd;
 return head('Daily burn',{x:1})+seg([['app','App measures it'],['own','My own number']],t.bm,'burnm')
 +`<div class="fd-w fd-bu"><div class="fd-n"><span class="n36" id="bu-v">${B.v?nb(B.v):'–'}</span><span class="dim g1">kcal a day</span></div></div>`
 +card(field('My guess','tg.bo',t.bo,'kcal',{int:1,on:'burn'})+row('App',{s:x.e?st:'Add your weight, height and age',v:x.e?nb(x.e)+' <small class="in">kcal</small>':'–'}))
 +`<p class="note" id="bu-c">${burnCmp()}</p>`+btn('Calculate targets from it','wizgo')};
ON.burn=()=>{MEM.clear();const a=$('bu-v'),b=$('bu-c'),v=burn().v;if(a)a.textContent=v?nb(v):'–';if(b)b.textContent=burnCmp()};

// ---------- průvodce ----------
const PACE={lose:[.25,.5,.7,1],gain:[.15,.25,.4,.5]},ACTS=[[1.4,'Desk job'],[1.45,'Desk job, some walking'],[1.55,'Desk job and lifting'],[1.75,'On your feet and training'],[1.95,'Physical job and training']];
A.wizgo=()=>{const t=tg(),x=expend();push('wiz',{s:1,w:Math.round((x.w||bw())*10)/10||null,gt:t.gt||'keep',pc:t.pace||.5,gw:t.gw||null,p:t.pm=='kg'&&t.px?t.px:0,f:t.fm=='kg'&&t.fx?t.fx:.8})};
/** Výpočet průvodce: b výdej, d změna, k cíl, g gramy. Měřený výdej má přednost před rovnicí. */
const wizC=o=>{const m=S.me,x=expend(),w=o.w||0,est=w&&m.age&&m.h?(10*w+6.25*m.h-5*m.age+(m.sex=='m'?5:-161))*m.act:0,B=burn(),b=B.own?B.b:x.st=='stable'?x.b:est?Math.max(0,est-(x.e-x.b)):x.b,d=o.gt=='keep'?0:paceK(o.gt,o.pc||0,w,0),k=Math.max(0,r((b+d)/10)*10),pg=r((o.p||(o.gt=='lose'?2.2:2))*w),fg=r((o.f||0)*w);return{b:r(b),est:r(est),d:r(d),k,pg,fg,cg:Math.max(0,r((k-pg*4-fg*9)/4)),ms:!B.own&&x.st=='stable',own:B.own}};
const wizLine=o=>{const c=wizC(o);return o.gt=='keep'?`${nb(c.b)} kcal a day`:`${o.gt=='lose'?'−':'+'}${f((o.pc||0)/100*o.w,2)} kg a week, ${c.d<0?'−':'+'}${nb(Math.abs(c.d))} kcal a day`};
const wizWarn=o=>o.gt=='lose'&&o.pc>1?'Above 1 % a week costs muscle.':o.gt=='gain'&&o.pc>.5?'Above 0.5 % a week adds mostly fat.':'';
Z.wiz=o=>{const i=S.stk.length-1,P=`stk.${i}.`,c=wizC(o),m=S.me,x0=expend(),h=(t,b,off)=>head(t,{x:1,...(o.s>1?{l:hb('chevron.left','wizb','','Back')}:{}),s:`${o.s} of 4`})+b,nx=off=>btn(o.s<4?'Next':'Use these',o.s<4?'wizn':'wizok','','fill',off?'disabled':'');
 if(o.s==1)return h('You',card(pick('Sex','me.sex',m.sex,[['m','Male'],['z','Female']])+field('Age','me.age',m.age,'years',{int:1,ch:'redraw'})+field('Height','me.h',m.h,'cm',{ch:'redraw'})+field('Weight',P+'w',o.w,'kg',{ch:'redraw'})+pick('Activity','me.act',m.act,[...ACTS,...(ACTS.some(a=>a[0]==m.act)?[]:[[m.act,'Own, '+f(m.act)]])],{n:1}))+`<p class="note">${c.b?c.own?`Your own number: ${nb(c.b)} kcal a day.${c.est?` The formula says ${nb(c.est)}.`:''}`:c.ms?`Measured from your food and weight: ${nb(c.b)} kcal a day${x0.e-x0.b>5?' without the burned calories you add':''}. The formula says ${nb(c.est)}.`:`Rest ${nb(c.est/m.act)} × ${f(m.act)} = ${nb(c.est)} kcal a day. Replaced by a measured value after two weeks.`:''}</p>`+nx(!c.b||!o.w));
 if(o.s==2)return h('Goal',seg([['lose','Lose'],['keep','Keep'],['gain','Gain']],o.gt,'wizgt')+(o.gt=='keep'?'':chips(PACE[o.gt].map(p=>[p,p+' %']),'wizpc',o.pc)+card(field('Body weight a week',P+'pc',o.pc,'%',{on:'wizp'})+field('Goal weight',P+'gw',o.gw,'kg',{ph:'none'})))+`<p class="tg-l" id="wiz-l">${wizLine(o)}</p><p class="note" id="wiz-w">${wizWarn(o)}</p>`+nx(!o.pc&&o.gt!='keep'));
 if(o.s==3)return h('Protein and fat',`<div class="tg-r">${DRAW.ruler(o.p||(o.gt=='lose'?2.2:2),1.6,2.2,.8,3,.05,8,366,48)}</div>`+card(field('Protein',P+'p',o.p||(o.gt=='lose'?2.2:2),'g/kg',{ch:'redraw',s:nb(c.pg)+' g'})+field('Fat',P+'f',o.f,'g/kg',{ch:'redraw',s:nb(c.fg)+' g'})+row('Carbs, the rest',{v:nb(c.cg)+' g'}))+(o.f&&o.f<.5?note('Fat below 0.5 g/kg is hard on hormones.'):o.p&&o.p<1.6?note('Muscle gain levels off near 1.6 g/kg, less leaves some behind.'):'')+nx());
 return h('Result',`<div class="fd-w"><div class="fd-n"><span class="n36" id="wiz-k">${nb(o.k)}</span><span class="dim g1">kcal a day</span></div><p class="dim">${nb(c.b)} burned${c.d?`, ${c.d<0?'−':'+'}${nb(Math.abs(c.d))} for ${f(o.pc)} % a week`:''}</p></div>`+card(field('Calories',P+'k',o.k,'kcal',{int:1,on:'wizk'})+field('Protein',P+'pg',o.pg,'g',{int:1})+field('Carbs',P+'cg',o.cg,'g',{int:1})+field('Fat',P+'fg',o.fg,'g',{int:1})+tog('More on training days','tg.dt',tg().dt))+nx(!o.k))};
ON.wizp=()=>{const o=topv(),a=$('wiz-l'),b=$('wiz-w');if(a)a.textContent=wizLine(o);if(b)b.textContent=wizWarn(o)};ON.wizk=()=>{const o=topv(),e=$('wiz-k');if(e)e.textContent=nb(o.k||0)};
Object.assign(A,{wizb(){topv().s--;draw()},wizn(){const o=topv();o.s++;if(o.s==4){const c=wizC(o);Object.assign(o,{k:c.k,pg:c.pg,cg:c.cg,fg:c.fg})}draw()},wizgt(g){const o=topv();o.gt=g;o.pc=g=='gain'?.25:.5;draw()},wizpc(p){topv().pc=+p;draw()},
 wizok(){const o=topv(),c=wizC(o),t=tg(),old=clone([S.goal,S.gp,S.gc,S.gf,S.tg]);
  if(o.w&&!bw())S.wt.push([Date.now(),o.w]);S.goal=o.k;S.gp=o.pg;S.gc=o.cg;S.gf=o.fg;
  Object.assign(t,{pm:o.pg==c.pg?'kg':'g',px:o.p||(o.gt=='lose'?2.2:2),fm:o.fg==c.fg&&o.f?'kg':'g',fx:o.f||0,cm:o.cg==c.cg&&o.k==c.k?'rest':'g'});
  if(t.gt!=o.gt||t.pace!=o.pc&&o.gt!='keep')t.ph.push(tk());t.gt=o.gt;t.pace=o.pc;t.gw=o.gt=='keep'&&Math.abs(o.gw-o.w)>2?0:o.gw||0;S.tg=t;S.stk.pop();draw();toast('Targets set',()=>{[S.goal,S.gp,S.gc,S.gf,S.tg]=old})}});

// ---------- kresby dnů a váhy ----------
/** Den = čárka od nuly: úplný inkoust, neúplný šedý, chybějící tečka. L=[[den, kcal, stav], ...], o.g cíl, o.e výdej po dnech. */
const fsBars=(L,o={})=>{const W=o.W||354,H=o.H||110,n=L.length,p=(W-4)/Math.max(1,n-1||1),w=clamp(p*.3,1.5,3),mx=Math.max(1,o.g||0,...L.map(x=>x[1]||0),...(o.e||[]).filter(Boolean))*1.04,b=H-18,Y=v=>f(b-v/mx*(b-4),1),X=i=>f(2+i*(n>1?p:0),1),el=(o.e||[]).map((v,i)=>v?`${X(i)},${Y(v)}`:'').filter(Boolean);
 return`<svg class="d" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="kcal by day">${L.map(([k,v,s],i)=>v?DRAW.S(+X(i),b,v/mx*(b-4),s=='full'?'k':'m',w):DRAW.S(+X(i),b,3,'p',w)).join('')}${o.g?`<path class="hl" d="M0 ${Y(o.g)}H${W}" stroke-dasharray="2 3"/>`:''}${el.length>1?`<polyline class="lp nu-e" points="${el.join(' ')}"/>`:''}${o.lab?o.lab.map(([i,t,a])=>`<text x="${a=='end'?W:a=='start'?0:X(i)}" y="${H-2}" text-anchor="${a||'middle'}">${t}</text>`).join(''):''}</svg>`};
/** Váha: dny tečky, trend čára. L=[[w|null, trend], ...]. */
const fsWeight=(L,W=354,H=72)=>{const a=L.flatMap(x=>x.filter(v=>v!=null));if(a.length<3)return'';const lo=Math.min(...a),hi=Math.max(...a),X=i=>f(2+i*(W-4)/(L.length-1),1),Y=v=>f(5+(hi-v)/(hi-lo||1)*(H-10),1);return`<svg class="d" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Weight trend">${L.map(([w],i)=>w!=null?`<circle class="m" cx="${X(i)}" cy="${Y(w)}" r="1.8"/>`:'').join('')}<polyline class="lk" points="${L.map((x,i)=>x[1]!=null?X(i)+','+Y(x[1]):'').filter(Boolean).join(' ')}"/></svg>`};
const sg=(x,d=2)=>(x<0?'−':'+')+f(Math.abs(x),d);

// ---------- týdenní kontrola ----------
const ciEat=()=>{const M=states(),t=tk(),a=[];for(let i=1;i<=14;i++){const k=addD(t,-i),s=M.get(k);if(s=='full'||s=='fast')a.push(dayTot(k)[0])}return a.length?avg(a):0};
Z.checkin=o=>{const x=expend(),t=tk(),M=states(),D=Array.from({length:7},(_,i)=>addD(t,i-7)),st=D.map(k=>M.get(k)||(dx(k).ok===0?'out':undefined)),c=q=>st.filter(s=>q.includes(s)).length,p=proposal(),B=burn(),ow=burnOwn(),e=ciEat(),nf=c(['full','fast']),np=c(['part']),nm=7-nf-np-c(['out']),W=new Map(S.wt.map(w=>[key(w[0]),w[1]])),tr=x.out.slice(-28),
 bad=D.map((k,i)=>[k,st[i]]).filter(q=>q[1]=='part'||!q[1]),to=o.to??p.to;
 return head('Weekly check-in',{x:1,r:hb('ellipsis','cimenu','','More')})
 +card(`<div class="ci-d">${fsBars(D.map((k,i)=>[k,dayTot(k)[0],st[i]=='full'?'full':'']),{g:S.goal,H:84,lab:D.map((k,i)=>[i,fmt(kd(k),{weekday:'narrow'}),i==0?'start':i==6?'end':''])})}</div><p class="ci-s dim">${[nf&&nf+' complete',np&&np+' partial',nm&&nm+' missing'].filter(Boolean).join(', ')}</p>`)
 +(bad.length?card(bad.map(([k,s])=>row(fmt(kd(k),{weekday:'long'}),{a:'cifix',i:k,v:`<small>${s?nb(dayTot(k)[0])+' kcal, all of it?':'nothing logged'}</small>`,ch:1})).join('')):'')
 +(x.w&&tr.length>2?sec('Weight')+card(`<div class="ci-d">${fsWeight(tr.map(q=>[W.get(q.k)??null,q.w]))}</div><div class="ci-s fx"><b>${f(x.w,1)} kg</b><span class="dim">${x.pace!=null?sg(x.pace)+' kg a week':''}</span></div>`):'')
 +(x.st=='learning'&&!ow?sec('Learning')+card(row('Complete days',{v:`${x.nf} of 14`})+row('Weigh-ins',{v:`${x.nw} of 6`}))+note(x.e?`Until then ${nb(x.e)} kcal a day from the formula.`:'Add your weight and height for a first estimate.')
 :x.st=='hold'&&!ow?sec('On hold')+note(`${nb(x.e)} kcal a day stays until there are 4 complete days in a week and a weigh-in in the last 10 days.`)
 :sec('Next week')+`<div class="fd-w"><div class="fd-n"><span class="n36">${nb(to)}</span><span class="dim g1">kcal a day</span><span class="fd-of">${p.from?p.no&&to==p.from?'no change':'from '+nb(p.from):''}</span></div><p class="dim">${ow?`${e?`You ate ${nb(e)} on average. `:''}Your own number is ${nb(B.v)} burned a day${x.st=='stable'?`, your weight shows ${nb(x.e)}`:''}.`:`You ate ${nb(e)} on average, trend ${sg(x.pace||0)} kg a week, so you burn about ${nb(x.e)}.`}${p.done?' You reached your goal weight, choose Keep.':''}</p></div>${o.ed?card(field('Target',`stk.${S.stk.length-1}.to`,to,'kcal',{int:1})):''}`
  +(to!=p.from?btn('Use '+nb(to),'ciok',o.ed?'edit':'accept')+(o.ed?'':btn('Edit','cied','','line'))+(p.from?btn('Keep '+nb(p.from),'cikeep','','line'):''):btn('Done','cikeep')+btn('Edit','cied','','line'))+(tg().gt?'':card(row('Choose a goal',{a:'wizgo',v:'<small>now maintenance</small>',ch:1}))))
 +(S.chk.length?sec('Earlier')+card(S.chk.slice(-8).reverse().map(q=>row(dt(+kd(q.k)),{s:q.e?`burned ${nb(q.e)}`:'',v:q.to==q.from?nb(q.to):`<small class="in">${nb(q.from)}</small> ${nb(q.to)}`})).join('')):'')};
const ciDone=(to,did)=>{const x=expend(),p=proposal(),from=S.goal||0,o=clone([S.goal,S.gc,S.chk]);if(to!=from){if(tg().cm=='g'&&S.gc)S.gc=Math.max(0,r(S.gc+(to-from)/4));S.goal=to}S.chk.push({k:tk(),e:x.e,w:Math.round(x.w*10)/10,pace:x.pace,eat:r(ciEat()),from,to,did});S.stk.pop();draw();toast(to!=from?`Target ${nb(to)} kcal`:'Checked in',()=>{[S.goal,S.gc,S.chk]=o})};
Object.assign(A,{cied(){const o=topv();o.to=proposal().to;o.ed=1;draw()},ciok(d){const o=topv();ciDone(r(o.to??proposal().to),d)},cikeep(){ciDone(S.goal||0,'keep')},
 cimenu(_,el){return menu(el,[['Goal and pace',()=>A.wizgo(),{ic:'target'}],['Expenditure over time',()=>push('fstat',{n:90}),{ic:'chart.xyaxis.line'}],['Log weight',()=>push('weight'),{ic:'scalemass'}]])},
 cifix(k,el){const s=states().get(k),u=fdSnap(k),set=v=>()=>{dxMut(k).ok=v;draw();toast('Saved',u)};return menu(el,[s&&['That was everything',set(1),{ic:'checkmark'}],['Add an estimate',()=>push('fest',{k,x:Math.max(0,r((ciEat()-dayTot(k)[0])/50)*50)||500}),{ic:'plus'}],!s&&['I fasted',set('f')],['Leave it out',set(0)],['Open the day',()=>A.fgo(k),{ic:'calendar'}]],dayName(k))},
 festok(){const o=topv(),k=o.k;if(!o.x)return;const u=fdSnap(k);dayMut(k).push({n:'Estimate',v:[r(o.x),null,null,null,null,null,null,null],g:100,m:Math.max(0,S.secs.length-1),q:1,t:Date.now()});dxMut(k).ok=1;S.stk.pop();draw();toast('Added',u)}});
Z.fest=o=>head('Estimate',{s:dayName(o.k),x:1,r:hb('','festok','','Save',{st:1})})+card(field('What is missing',`stk.${S.stk.length-1}.x`,o.x,'kcal',{int:1}));

// ---------- statistika ----------
const fsRange=n=>memo('fr'+n,()=>{const t=tk(),M=states(),D=Array.from({length:n},(_,i)=>addD(t,i-n)),F=D.filter(k=>M.get(k)=='full'||M.get(k)=='fast');return{D,F,M,T:F.map(dayTot),L:D.flatMap(k=>S.log[k]?eaten(k):[]),FL:F.filter(k=>S.log[k]?.length)}});
Z.fstat=o=>{const n=o.n||30,R=fsRange(n),g=targets(tk()),x=expend(),m=i=>avg(R.T.map(t=>t[i])),kn=i=>R.T.filter(t=>!t.miss?.[i]).length,xb=x.e-x.b,E1=new Map(x.out.map(q=>[q.k,q.E+xb])),q=NTK[o.q||'p'];
 const h=head('Statistics',{r:hb('square.and.arrow.up','fexp','','Export')})+seg([[7,'7 days'],[30,'30 days'],[90,'90 days'],[365,'Year']],n,'fsn');if(!R.F.length)return h+empty('No complete days in this period.');
 // Za rok sloupec = týden.
 const st=k=>{const s=R.M.get(k);return s=='full'?'full':''},B=n<=90?R.D.map(k=>[k,dayTot(k)[0],st(k)]):Array.from({length:52},(_,w)=>{const K=R.D.slice(1+w*7,8+w*7).filter(k=>st(k)=='full');return[R.D[1+w*7],K.length?avg(K.map(k=>dayTot(k)[0])):0,'full']}),ee=B.map(b=>E1.get(b[0])||null),lab=[[0,dt(+kd(B[0][0])),'start'],[B.length-1,n<=90?'yesterday':'last week','end']];
 const wd=[0,1,2,3,4,5,6].map(i=>avg(R.F.filter(k=>(kd(k).getDay()+6)%7==i).map(k=>dayTot(k)[0]))),wg=R.F.length>=7&&wd.every(Boolean),mn=Math.min(...wd),hot=v=>v>=Math.max(...wd)-1;
 const pm=S.secs.map((s,i)=>[s,R.FL.length?sumBy(R.FL.flatMap(eaten).filter(e=>secOf(e)==i),e=>(e.v[1]||0)*e.g/100)/R.FL.length:0]).filter(a=>a[1]>=.5),top=nuTop(R.L,q[3]),ts=sumBy(top,a=>a[1]);
 const wa=R.D.map(k=>waterOf(k).all).filter(Boolean),nl=Math.max(1,R.D.filter(k=>eaten(k).length).length),l30=fsRange(30).F.length,al=R.L.length?nuSum(R.L).v[13]:0;
 return h+`<div class="fd-w"><div class="fd-n"><span class="n36">${nb(m(0))}</span><span class="dim g1">kcal a day</span><span class="fd-of">${R.F.length} of ${n} days</span></div></div>`
 +card(`<div class="ci-d">${fsBars(B,{g:S.goal,e:ee,lab})}</div><div class="ci-s nu-l"><span><i class="k"></i>eaten</span>${S.goal?`<span><i class="t"></i>target ${nb(S.goal)}</span>`:''}${ee.some(Boolean)?`<span><i class="e"></i>burned ${nb(x.e)}</span>`:''}</div>`)
 +`<div class="fd-h"><div class="fd-m">${[['Protein',1,g.p],['Carbs',2,g.c],['Fat',3,g.f]].map(([t,i,c])=>`<button data-a="fspick" data-i="${'xpcf'[i]}"><span class="fx"><small class="g1">${t}</small><b>${nb(m(i))}</b>${c?`<small>/ ${nb(c)}</small>`:''}</span>${c?fdBar(m(i)/c):'<em></em>'}</button>`).join('')}</div></div>`
 +(wg?sec('By weekday')+card(`<div class="ci-d">${DRAW.week(wd,S.goal||avg(wd),hot,undefined,354,60)}</div><p class="ci-s dim">${['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'][wd.indexOf(Math.max(...wd))]} is highest, ${nb(Math.max(...wd))} kcal, ${sg(Math.max(...wd)-avg(wd),0)} over the mean</p>`):'')
 +(pm.length?sec('Protein per meal')+card(pm.map(([s,v])=>`<div class="nu-r"><span class="el">${E(s)}</span>${fdBar(v/Math.max(...pm.map(q=>q[1])))}<span class="nu-v"><b>${r(v)}</b> <small>g</small></span></div>`).join(''),'nu-c nu-p'):'')
 +(R.L.length?`<div class="sec"><h2>Top foods</h2><label class="nu-s"><select id="fs-q" data-ch="fsq" aria-label="Nutrient">${NT.map(a=>`<option value="${a[0]}" ${a==q?'selected':''}>${E(a[1])}</option>`).join('')}</select>${ic('chevron.down',13)}</label></div>`+(ts?card(top.slice(0,8).map(a=>nuShare(a,ts,q[2],nl)).join(''),'nu-c'):empty(`No food here states ${q[1].toLowerCase()}.`))+note(`Mean of ${pl(nl,'day')} with foods.`):'')
 +(x.out.length>7?sec('Burned')+card(chart(x.out.slice(-Math.max(28,n)).map(a=>[+kd(a.k),a.E+xb]),{h:120,fm:v=>nb(v)+' kcal'})+`<p class="ci-s dim">${{learning:'Still learning',stable:`± ${x.sd} kcal`,hold:'On hold'}[x.st]}</p>`,'nu-ch'):'')
 +sec('Habits')+card(row('Complete days in the last 30',{v:l30})+(wa.length?row('Water',{s:`${pl(wa.length,'day')}`,v:ml(avg(wa))}):'')+(al>.5?row('Alcohol',{v:f(al/nl,1)+' g a day'}):'')+fsFast(R.FL))};
/** Nejdelší noční pauza mezi jídly z časů zápisu, průměr. */
const fsFast=K=>{const a=[];for(const k of K){const y=addD(k,-1),e=q=>eaten(q).filter(x=>x.t&&key(x.t)==q).map(x=>x.t),A1=e(k),B1=e(y);if(A1.length>1&&B1.length>1)a.push((Math.min(...A1)-Math.max(...B1))/1e3)}return a.length>2?row('Overnight without food',{v:mins(avg(a))}):''};
ON.fsq=t=>{topv().q=t.value;draw()};
Object.assign(A,{fsn(n){topv().n=+n;draw()},fspick(q){push('nuone',{q,k:tk(),n:(topv().n||30)>7?30:7})},
 fexp(_,el){const n=topv().n||30;return menu(el,[[`Last ${n} days as CSV`,()=>fdExport(addD(tk(),-n)),{ic:'square.and.arrow.up'}],['Whole diary as CSV',()=>fdExport('')]])}});
/** Deník jako CSV od dne from. Neznámé hodnoty zůstanou prázdné, u souhrnů ze starší verze je řádek 'Day total'. */
const fdCsv=from=>{const q=s=>/[",\n;]/.test(s)?'"'+String(s).replace(/"/g,'""')+'"':s,L=['date,time,meal,food,grams,kcal,protein g,carbs g,fat g,fibre g,sugar g,saturated g,salt g,planned'];
 for(const k of[...new Set([...Object.keys(S.log),...Object.keys(S.days)])].sort()){if(k<from)continue;const a=S.log[k]||[];if(a.length)for(const e of a)L.push([k,e.t&&key(e.t)==k?hm(e.t):'',q(sName(secOf(e))),q(e.n),f(e.g,1),...nut(e).map(x=>f(x,2)),e.pl?1:''].join(','));else if(S.days[k])L.push([k,'','','Day total','',...Array.from({length:8},(_,i)=>f(S.days[k][i],1)),''].join(','))}return L.join('\n')};
const fdExport=from=>{const text=fdCsv(from),name=`forma-food-${tk()}.csv`;if(NV)return nat('share',{name,text});const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/csv'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1e3)};
// Databáze se načítá na pozadí; jakmile je hotová, doplní se vitamíny na otevřené obrazovce.
READY.push(()=>{if(typeof dbReady=='function')Promise.resolve(dbReady()).then(()=>{if(['nutr','nuone','fstat'].includes(topv()?.v)||S.tab==0&&!topv()&&tg().pin.length)draw()}).catch(()=>{})});
