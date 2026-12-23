'use strict';
// Forma, Progress: návrhy, svaly, kalendář, cviky a statistiky. Nahoře výpočty, pod nimi kresby a obrazovky.
// S.pg: w 0 = sedm dní, 1 = čtyři týdny; sort řazení cviků; m,y posun kalendáře; yr rok místo měsíce; p období statistik; all rozbalené svaly;
//       x skryté návrhy {id: do kdy}; t jednorázové cíle {cvik: kdy}; seen den, kdy se návrhy naposledy ukázaly.
defs({pg:{w:0,sort:'recent',m:0,y:0,yr:0,p:0,all:0,x:{},t:{},seen:''}});

// ---------- čísla ----------
/** Užitečný rozsah tvrdých sérií na skupinu za týden a strop v jednom tréninku. */
const PGLO=4,PGHI=10,PGCAP=11,PGW7=7*DAY;
/** Skupiny, u kterých je málo sérií běžná volba, ne chyba. */
const PGSIDE=['Forearms','Lower back','Neck','Hip flexors','Hip abductors','Hip adductors'];
const pgM=(v,d=0)=>(v<0?'−':'')+(d?f(Math.abs(v),d):nb(Math.abs(v))),pgP=(v,d=0)=>(v>0?'+':'')+pgM(v,d),pgH=n=>Math.round(n*2)/2,pgSpan=(a,b)=>dayDiff(key(a),key(b)),pgMed=a=>{const s=[...a].sort((x,y)=>x-y),m=s.length>>1;return s.length?s.length%2?s[m]:(s[m-1]+s[m])/2:0};
/** Kolik týdnů dat je za posledních 28 dní (1 až 4), aby nový uživatel neměl průměr dělený prázdnými týdny. */
const pgWks=()=>S.hist.length?clamp((Date.now()-S.hist[0].ts)/PGW7,1,4):1;
/** Série na sval za posledních 28 dní: {sval:{n za týden, a za týden, kdy se cvičilo, f dní týdně}}; w počet týdnů s tréninkem. */
const pgVol=()=>memo('pgvol',()=>{const W=[0,1,2,3].map(w=>span(w*7,w*7+7)),A=W.filter(H=>H.length),k=pgWks(),M=musOf(W.flat()),D={},o={w:A.length,m:{}};
 for(const h of W.flat())for(const m in hmus(h))(D[m]??=new Set).add(key(h.ts));
 for(const m in M)o.m[m]={n:M[m].n/k,a:M[m].n/A.length,f:D[m].size/k};return o});
/** Dny, kdy sval cvičil jako hlavní, od nejstaršího. */
const pgHit=(m,days)=>[...new Set(span(0,days).filter(h=>h.items.some(i=>has(X(i.ex).p,m)&&i.sets.some(work))).map(h=>key(h.ts)))].sort();
const pgRout=()=>S.rout.filter(q=>!q.arch);
/** Rutiny od té, která je na řadě. */
const pgOrder=()=>{const N=nextUp();if(!N)return[];const R=pgRout(),in0=q=>(q.fold||'')==(N.fold||''),F=R.filter(in0),i=F.indexOf(N);return[...F.slice(i),...F.slice(0,i),...R.filter(q=>!in0(q))]};
/** Cviky, kterých se návrhy týkají: z rutin od nejbližší, pak to, co cvičí mimo ně. Map cvik -> {it položka, q rutina|null}. */
const pgItems=()=>memo('pgitems',()=>{const o=new Map(),t=Date.now(),I=index(),fresh=i=>t-(I.get(i)?.at(-1)?.ts||0)<21*DAY;
 for(const q of pgOrder())for(const it of q.items)if(!o.has(it.ex)&&fresh(it.ex))o.set(it.ex,{it,q});
 const c={};for(const h of span(0,28))for(const i of h.items)c[i.ex]=(c[i.ex]||0)+1;
 for(const i in c)if(c[i]>=3&&!o.has(i))o.set(i,{it:{ex:i,lo:S.me.lo,hi:S.me.hi,rest:S.me.rest,sets:I.get(i).at(-1).sets.map(s=>({t:s.t}))},q:null});return o});
/** Hodnoty posledních tréninků cviku a počet těch na konci bez zlepšení. Bez jakékoli zátěže (kliky bez zapsané váhy těla) rozhodují opakování. */
const pgFlat=id=>{const x=X(id),h=sess(id),e=h.map(q=>{let m=0;for(const s of q.sets)m=Math.max(m,e1(x,s,undefined,1));return m}),v=e.some(a=>a)?e:h.map(q=>Math.max(...q.sets.map(s=>s.r||0))),w=h.map(q=>q.sets[0].w||0),tr=h.map(q=>sumBy(q.sets.slice(0,2),s=>s.r));
 let a=v.length-1;while(a>0&&w[a-1]==w.at(-1))a--;let j=a;for(let i=a;i<v.length;i++)if(tr[i]>tr[j])j=i;let k=0;for(let i=1;i<v.length;i++)if(v[i]>v[k])k=i;
 const A=v.length-1-j,B=v.length-1-k,pat=S.me.years<1?3:S.me.years<3?4:5;return{v,n:A>=pat?A:Math.max(A,B)}};
/** Kotouče na jedné straně osy. */
const pgPlates=(w,b=20)=>{let s=(w-b)/2;const o=[];for(const p of[25,20,15,10,5,2.5,1.25])while(s>=p-1e-6){o.push(p);s-=p}return o};
/** Změna odhadu maxima: posledních 14 dní proti době před 3 až 7 týdny, v procentech. Stejně jako v muscle(). */
const pgTrend=x=>memo('pgtr'+x.id,()=>{if(!reps(x))return null;const L=sessAll(x.id),t=Date.now();let a=0,b=0;for(let i=L.length-1;i>=0;i--){const d=(t-L[i].ts)/DAY;if(d>=49)break;if(d<14)a=Math.max(a,pgB(x,L[i]));else if(d>=21)b=Math.max(b,pgB(x,L[i]))}return a&&b?(a/b-1)*100:null});
/** Nejlepší odhad maxima v jednom tréninku bez drop setů. */
const pgB=(x,q)=>{let m=0;for(const s of q.sets)if(s.t!='D')m=Math.max(m,e1(x,s,q.ts));return m};
/** Pohyb cviku podle první hlavní skupiny: push, pull, legs, core. */
const PGPAT={Chest:'push',Triceps:'push',Lats:'pull','Upper back':'pull','Elbow flexors':'pull',Forearms:'pull',Quads:'legs',Hamstrings:'legs',Glutes:'legs','Hip abductors':'legs','Hip adductors':'legs','Hip flexors':'legs',Calves:'legs'},pgPat=x=>{const m=x.p?.[0],g=GR[m];return!m?'':g=='Shoulders'?m==RD?'pull':'push':PGPAT[g]||'core'};
/** Tah a tlak kolem ramene, bez paží a bočních delt. */
const pgSide=x=>{const m=x.p?.[0],g=GR[m];return g=='Chest'||m==FD?'push':g=='Lats'||g=='Upper back'||m==RD?'pull':''};
/** Úplně zapsané dny za posledních n dní bez dneška: [{k,v}]. */
const pgFood=n=>memo('pgfood'+n,()=>{const f0=addD(tk(),-n);return[...states()].filter(([k,s])=>k>=f0&&s=='full').map(([k])=>({k,v:dayTot(k)}))});
/** Trend váhy: {A [[čas, kg], ...] vyhlazeně za 6 týdnů, sl kg za týden}, null když je vážení málo. Stejná čísla jako obrazovka Weight. */
const pgWt=()=>memo('pgwt',()=>{if(typeof wtTrend!='function')return null;const t=Date.now(),A=wtTrend().filter(w=>t-w[0]<43*DAY),sl=wtRate();return A.length>3&&sl!=null&&A.at(-1)[0]-A[0][0]>12*DAY?{A,sl}:null});
const pgGoalW=()=>S.me.gw||tg().gw||0;

// ---------- návrhy ----------
// Pořadí podle užitku. Druhý návrh stejného druhu klesne až za ostatní druhy.
const PGPR={off:110,stall:100,ready:90,due:80,low:70,prot:60,kcal:50,over:45,week:40,rest:35,eff:34,sides:33,freq:32,wt:30,sleep:20};
/**
 * Návrhy z dat, bez kreslení: [{id, k druh, key čeho se týká, pr, d:[kresba, ...údaje], n číslo, u jednotka, t název, l řádek k němu, s řádek dlaždice, why [nejvýš dvě věty], act:{k,t,...}}].
 * Pravidla: jeden návrh na cvik, sval nebo energii; ve skutečném deficitu se série nepřidávají; bez dostatku dat mlčí.
 */
function insights(){return memo('insights',()=>{
 const o=[],now=Date.now(),H=S.hist,B=bal(),b=bw(),def=B.k=='def',V=pgVol(),I=pgItems(),age=H.length?(now-H[0].ts)/DAY:0,off=H.length?pgSpan(H.at(-1).ts,now):0,N=nextUp(),
 add=(k,key,q,sev=0)=>o.push({id:k+':'+key,k,key,pr:PGPR[k]+clamp(sev,0,4),...q}),nm=i=>X(i).name,open=(v,i,t)=>({k:'open',t,v,i});
 // --- cviky: cíl z goal(), odlehčení nebo přidání
 const G=new Map(),stalled=[];for(const[i,z]of I)if(reps(X(i)))G.set(i,goal(z.it));
 const setT=(i,q,s)=>q?{k:'target',ex:i,s:s.map(z=>({w:z.w,r:z.r})),t:`Set target to ${f(s[0].w)} kg`}:open('exd',i,'Open '+nm(i));
 for(const[i,g]of G)if(g.st&&off<15){const z=pgFlat(i);if(z.n<3)continue;const x=X(i),w0=sess(i).at(-1).sets[0].w,p=w0?r((g.s[0].w/w0-1)*100):0,m=Math.min(z.n,z.v.length-1,10),v=z.v.slice(-(m+8));stalled.push({i,z,g,x,p,m,v,q:I.get(i).q})}
 if(stalled.length>3){const L=stalled.filter(q=>q.q&&q.p<0);add('stall','lifts',{d:['many',stalled.map(q=>[q.v,q.m])],n:''+stalled.length,u:'lifts flat',t:'Lighter week',l:'Drop 10%, then build back up',s:'Take a lighter week',why:[`${stalled.slice(0,3).map(q=>q.x.name).join(', ')}${stalled.length>3?` and ${stalled.length-3} more`:''} have not moved for ${Math.min(...stalled.map(q=>q.z.n))} or more sessions.`,'When several lifts stop at once, fatigue is more likely than a bad exercise.'],act:L.length?{k:'targets',t:`Set lighter targets for ${pl(L.length,'lift')}`,L:L.map(q=>({ex:q.i,s:q.g.s.map(s=>({w:s.w,r:s.r}))}))}:open('gstat','','Open statistics')})}
 else for(const q of stalled)add('stall','x'+q.i,{ex:q.i,d:['stall',q.v,q.m],n:q.p?pgM(q.p)+'%':''+q.z.n,u:q.p?q.x.type=='as'?'assistance':'deload':'sessions flat',t:q.x.name,l:`Flat for ${q.z.n} sessions, take a step back`,s:`${q.x.name}, flat for ${q.z.n}`,why:[`No new weight or rep in ${q.z.n} sessions.`,q.p?`${q.x.type=='as'?'More help':'A lighter weight'} at ${q.g.s[0].r} reps for a session or two usually gets it moving again.`:q.g.cut?'There is no added weight to take off. Do about a third fewer reps for a session, or try another variation.':'The weight is too light to step down, so try another variation.'],act:q.p?setT(q.i,q.q,q.g.s):open('exd',q.i,'Open '+q.x.name)},q.z.n/4);
 for(const[i,g]of G)if(g.up&&off<15){const x=X(i),z=I.get(i),l=sess(i).at(-1).sets,w0=l[0].w||0,w1=g.s[0].w,d=Math.abs(w1-w0);if(!d)continue;const hi=rng(z.it)[1],top=l.every(s=>s.r>=hi),pp=pgPlates(w0),one=(x.step||2.5)/2,bar=(x.eq=='osa'||x.eq=='mul')&&w0>20&&[25,20,15,10,5,2.5,1.25].includes(one),n=w0/(x.step||5);
  add('ready','x'+i,{ex:i,d:bar?['bar',pp,one]:x.eq=='jed'&&w0?['db',w0]:(x.eq=='str'||x.eq=='kla')&&n>=1?['stack',12,clamp(r(n>11?11*n/(n+4):n),1,11)]:['drop',l.map(s=>s.r)],n:(x.type=='as'?'−':'+')+f(d),u:x.type=='as'?'kg help':'kg',t:x.name,l:top?`${l.length>2?'All sets':l.length>1?'Both sets':'The set'} hit ${hi} reps`:'3 reps left in every set',s:x.name,
   why:[top?`Last time ${l.length>2?`all ${l.length} sets`:l.length>1?'both sets':'the set'} hit ${hi} reps with ${f(w0)} kg.`:`Every set had 3 or more reps left at ${f(w0)} kg.`,`Expect about ${g.s[0].r} reps with ${f(w1)} kg.`],act:setT(i,z.q,g.s)},z.q&&z.q==N?3:0)}
 // --- svaly
 if(off>=7&&H.length>5&&off<60)add('off','gym',{d:['days',pgDays14(()=>1)],n:''+off,u:'days off',t:N?.name||'Next workout',l:'Next in line',s:N?N.name+' is next':'Time for a workout',why:[`The last workout was ${H.at(-1).name||'a workout'} on ${dt(H.at(-1).ts)}.`,off>13?'Start a little lighter, strength returns within a week or two.':'A week off costs no muscle.'],act:N?{k:'go',t:'Start '+N.name,i:N.id}:{k:'go',t:'Start a workout',i:''}});
 const live=off<7&&V.w>=3&&age>=21&&span(0,28).length>=6,big=MU.flatMap(m=>m=='Shoulders'?[FD,SD,RD]:[m]).filter(m=>!PGSIDE.includes(m)),used=new Set;
 if(live){
  const due=[];for(const m of big){const D=pgHit(m,56),n=D.length;if(n<4)continue;const d=dayDiff(D[n-1],tk()),gap=pgMed(D.slice(1).map((k,i)=>dayDiff(D[i],k)));if(d>=7&&d<=28&&d>gap*1.5)due.push([m,d,gap])}
  for(const[m,d,gap]of due.sort((a,b)=>b[1]-a[1]).slice(0,2)){const q=pgOrder().find(q=>q.items.some(i=>has(X(i.ex).p,m)));used.add(GR[m]||m);add('due','m'+(GR[m]||m),{m,d:['body',m],n:''+d,u:'days',t:m,l:q?'Due, next in '+q.name:'Due for a session',s:m+(/s$/.test(m)?' are due':' is due'),why:[`You usually train ${m.toLowerCase()} every ${pl(r(gap),'day')}, this time it has been ${d}.`],act:q?{k:'go',t:'Start '+q.name,i:q.id}:open('mus',m,'Open '+m)},d/7)}
  if(!def){const low=big.filter(m=>!FD.includes(m)&&V.m[m]&&V.m[m].a<PGLO&&V.m[m].n>=.5&&!used.has(GR[m]||m)&&pgHit(m,28).length>1).sort((a,c)=>V.m[a].n-V.m[c].n);
   for(const m of low.slice(0,2)){const e=pgAdd(m,G,I),n=pgH(V.m[m].n);if(I.size&&!e&&pgRout().length)continue;used.add(GR[m]||m);add('low','m'+(GR[m]||m),{m,ex:e?.ex,d:['sets',n,PGLO,PGHI],n:f(n),u:n==1?'set a week':'sets a week',t:m,l:`Useful from ${PGLO} sets, add one`,s:m+', add one',why:[`Average of the last ${r(pgWks())} weeks, sets where it only helps count as half.`,e?`${nm(e.ex)} has ${pl(e.n,'set')} in ${e.q.name}, one more is the smallest step.`:''].filter(Boolean),act:e?{k:'addset',t:'Add a set to '+nm(e.ex),ex:e.ex,i:e.q.id}:open('mus',m,'Open '+m)},PGLO-n)}}}
 if(off<7){let z=null;for(const h of H.slice(-4))if(now-h.ts<14*DAY)for(const m of MU){const n=hmus(h)[m]?.n||0;if(n>PGCAP&&(!z||n>z.n))z={m,n,h}}
  if(z&&!used.has(z.m)){const n=pgH(z.n),e=pgMove(z.m,z.h.rid);used.add(z.m);add('over','m'+z.m,{m:z.m,d:['over',n,PGCAP],n:f(n),u:'sets in one day',t:z.m,l:'Split over two days',s:z.m+', split in two',why:[`${z.h.name||'The workout'} on ${dt(z.h.ts)} had ${f(n)} sets for ${z.m.toLowerCase()}.`,`Past about ${PGCAP} in one day, extra sets add little.`],act:e?{k:'move',t:`Move ${nm(e.ex)} to ${e.to.name}`,ex:e.ex,i:z.h.rid,to:e.to.id}:open('wk',z.h.id,'Open the workout')},n-PGCAP)}}
 if(live){const m=big.filter(m=>MG[m]&&!used.has(m)&&V.m[m]?.n>=6&&V.m[m].f<=1.15).sort((a,c)=>V.m[c].n-V.m[a].n)[0];
  if(m){const R=pgRout().find(q=>q.items.some(i=>has(X(i.ex).p,m))),e=R&&pgMove(m,R.id);used.add(m);add('freq','m'+m,{m,d:['days',pgDays14(h=>hmus(h)[m])],n:'1',u:'day a week',t:m,l:'Spread over two days',s:m+', spread over two',why:[`${f(pgH(V.m[m].n))} sets a week, nearly all in one session.`,'The same sets over two days are usually of better quality.'],act:e?{k:'move',t:`Move ${nm(e.ex)} to ${e.to.name}`,ex:e.ex,i:R.id,to:e.to.id}:open('mus',m,'Open '+m)})}
  // --- tah a tlak
  const P={push:0,pull:0};for(const h of span(0,28))for(const i of h.items){const p=pgSide(X(i.ex));if(p)P[p]+=i.sets.filter(work).length}const k=pgWks(),a=r(P.push/k),c=r(P.pull/k),less=a<c?'push':'pull';
  if(!def&&a+c>=8&&Math.abs(a-c)>=4&&Math.max(a,c)>=1.6*Math.min(a,c)&&!(less=='push'?['Chest']:['Lats','Upper back']).some(m=>used.has(m))){const e=pgAdd(x=>pgSide(x)==less,G,I);add('sides','sides',{d:['sides',a,c,'push','pull'],n:a+' : '+c,u:'sets',t:'Push and pull',l:`Add ${less}ing`,s:`Add ${less}ing`,why:['Weekly sets around the shoulder over the last 4 weeks, arms and side delts left out.'],act:e?{k:'addset',t:'Add a set to '+nm(e.ex),ex:e.ex,i:e.q.id}:open('gstat','','Open statistics')})}}
 // --- pauzy a úsilí
 if(off<15){let z=null;for(const[i,q]of I){if(!q.q||G.get(i)?.st||G.get(i)?.up)continue;const rest=q.it.rest||S.me.rest;if(rest>=240)continue;const L=sess(i).slice(-2).map(s=>{const w=s.sets.filter(a=>a.r!=null&&a.w==s.sets[0].w);return{w,d:w.length>1?w[0].r-w.at(-1).r:0,k:w.length}});
   if(L.length>1&&L.every(l=>l.d>=3&&l.d>=l.w[0].r*.3&&!(l.w[0].rir>2))&&(!z||L[1].d>z.d))z={i,d:L[1].d,k:L[1].k,w:L[1].w,rest}}
  if(z)add('rest','x'+z.i,{ex:z.i,d:['drop',z.w.map(s=>s.r)],n:'−'+z.d,u:'reps by set '+z.k,t:nm(z.i),l:'Rest 1 min longer',s:nm(z.i)+', rest longer',why:[`${f(z.w[0].w)} kg went from ${z.w[0].r} to ${z.w.at(-1).r} reps, two sessions in a row.`,`The rest is set to ${hms(z.rest)}, and full sets count more than short breaks.`],act:{k:'rest',t:'Set rest to '+hms(z.rest+60),ex:z.i,s:z.rest+60}},z.d-3);
  const E1=[];let best1=null;for(const h of span(0,14))for(const i of h.items)if(reps(X(i.ex)))for(const s of i.sets)if(work(s)&&s.rir!=null)E1.push(s.rir);
  if(E1.length>=12&&avg(E1)>=2.5){for(const[i,q]of I){if(!G.has(i)||G.get(i).up||G.get(i).st)continue;const l=sess(i).at(-1),L=l.sets.filter(s=>s.rir!=null&&s.r!=null);if(L.length&&now-l.ts<14*DAY){const a=avg(L.map(s=>s.rir));if(!best1||a>best1.a)best1={i,q,a,L}}}
   if(best1){const hi=rng(best1.q.it)[1],s=best1.L.map(s=>({w:s.w,r:Math.min(hi,s.r+Math.max(1,s.rir-1))}));add('eff','effort',{ex:best1.i,d:['reserve',best1.L.map(s=>[s.r,s.rir])],n:f(avg(E1),1),u:'reps left',t:'Effort',l:'Push closer to failure',s:'Push closer to failure',why:[`Average of ${E1.length} sets in two weeks. Drawn is the last ${nm(best1.i)}, hollow strokes were left.`,'With few sets, the last one or two reps do most of the work.'],act:best1.q.q?{k:'target',ex:best1.i,s,t:`Aim for ${s[0].r} reps on ${nm(best1.i)}`}:open('exd',best1.i,'Open '+nm(best1.i))})}}}
 // --- jídlo a váha: nejvýš jeden návrh o energii
 if(B.n>=7&&b&&B.pr>.3&&B.pr<1.55){const g=r((1.6-B.pr)*b),to=Math.ceil(1.6*b/5)*5;add('prot','protein',{d:['ruler',r(B.pr*10)/10,1.6,2.2,.8,2.6,.05,8],n:f(B.pr,1),u:'g/kg',t:'Protein',l:`Add ${g} g a day`,s:`Protein, add ${g} g a day`,why:[`Average of ${pl(B.n,'logged day')} at ${f(b,1)} kg body weight.`,'Muscle gain levels off between 1.6 and 2.2 g/kg.'],act:(S.gp||0)<to-4?{k:'gp',t:`Set protein target to ${to} g`,v:to}:open('targets','','Open targets')},(1.6-B.pr)*8)}
 const sure1=B.src!='formula estimate',lim=pgDefMax(),est=sure1?'From what you ate and how your weight moved in 4 weeks.':'Estimated from height, weight and activity until there is enough weight data.';
 const setG=v=>S.goal&&Math.abs(S.goal-v)<75?open('targets','','Open targets'):{k:'goal',t:`Set target to ${nb(v)} kcal`,v};
 if(B.d!=null&&B.n>=PGFD&&b){const to5=x=>Math.round(x/50)*50,to10=x=>Math.round(x/10)*10;
  const F=pgFood(28),wd=k=>(kd(k).getDay()+6)%7,L=Array.from({length:7},(_,i)=>F.filter(d=>wd(d.k)==i).map(d=>d.v[0])),we=[...L[5],...L[6]],wk=L.slice(0,5).flat(),T=S.goal||avg(wk),dif=avg(we)-avg(wk);let wkd=0;
  if(!def&&we.length>=3&&wk.length>=8&&L.every(a=>a.length)&&dif>=350&&avg(we)>T*1.1){const day=F.filter(d=>wd(d.k)>4).at(-1).k;add('week','kcal',{d:['week',L.map(a=>r(avg(a))),r(T)],n:pgP(dif),u:'kcal',t:'Weekends',l:'Run over the weekdays',s:'Weekends run over',why:[`Saturday and Sunday average ${nb(avg(we))} kcal, weekdays ${nb(avg(wk))}.`,`Spread over the week that is ${nb(dif*2/7)} kcal a day.`],act:{k:'day',t:'Look at '+fmt(kd(day),{weekday:'long',day:'numeric',month:'short'}),i:day},...(B.d>400?{pr:PGPR.kcal+4}:{})});wkd=dif*2/7>B.d-300}
  const T1=tg(),want=T1.gt?paceK(T1.gt,T1.pace,expend().w||b,T1.gw):null,chk=v=>Z.checkin&&want!=null?open('checkin','','Check the target'):setG(v);
  if(want!=null){const e=B.d-want,v=to5(Math.abs(e));if(Math.abs(e)>(sure1?250:500)&&!(wkd&&e>0))add('kcal','kcal',{d:['beam',B.d],n:pgP(to10(B.d)),u:'kcal a day',t:'Energy',l:e>0?`Trim about ${v} kcal a day`:`Eat about ${v} kcal more`,s:e>0?'Trim about '+v:`Eat about ${v} more`,why:[est,want?`Your plan is ${pgP(to10(want))} kcal a day.`:'Your plan is to hold your weight.'],act:chk(to10(B.tdee+want))},Math.abs(e)/300)}
  else if(!wkd&&B.d>pgSurMax()+(sure1?0:200)){const v=to5(B.d-225);add('kcal','kcal',{d:['beam',B.d],n:pgP(to10(B.d)),u:'kcal a day',t:'Energy',l:`Trim about ${v} kcal a day`,s:'Trim about '+v,why:[est,'A surplus of 200 to 300 is enough to grow, the rest is mostly fat.'],act:setG(to10(B.tdee+225))},B.d/300)}
  else if(B.d<-lim*(sure1?1:1.2)){const v=to5(-B.d-lim*.75);add('kcal','kcal',{d:['beam',B.d],n:pgP(to10(B.d)),u:'kcal a day',t:'Energy',l:`Eat about ${v} kcal more`,s:'Eat about '+v+' more',why:[est,'Below this it gets hard to keep muscle, so slow down or keep it short.'],act:setG(to10(B.tdee-lim*.75))},-B.d/250)}
  else if(def&&S.goal&&S.goal>B.tdee-100&&B.kc<S.goal-250){add('kcal','kcal',{d:['beam',B.d],n:pgP(to10(B.d)),u:'kcal a day',t:'Energy',l:`${nb(to10(S.goal-B.kc))} kcal below your target`,s:`${nb(to10(S.goal-B.kc))} below your target`,why:[est,`You eat ${nb(B.kc)} of ${nb(S.goal)} kcal, so growth is slower than planned.`],act:{k:'tab',t:'Open food',i:0}},1)}}
 const gw=pgGoalW(),wt=gw&&pgWt();if(gw&&wt&&b){const sl=wt.sl,W=S.wt.filter(w=>now-w[0]<43*DAY),A=wt.A.map(w=>w[1]),cur=A.at(-1),left=gw-cur,wks=left/sl;
  if(Math.abs(left)>=.5){if((Math.abs(sl)<.05||left*sl<0)&&tg().gt!='keep'){const v=Math.round((B.tdee+(left<0?-400:225))/10)*10;add('wt','kcal',{d:['weight',W.map(w=>w[1]),A,gw],n:pgP(r(sl*10)/10,1)||'0',u:'kg a week',t:'Body weight',l:`Goal is ${f(gw)} kg`,s:`Goal is ${f(gw)} kg`,why:[`The trend is at ${f(cur,1)} kg and does not move toward ${f(gw)} kg.`],act:B.tdee?setG(v):open('weight','','Open weight')},4)}
   else if(wks<=4)add('wt','kcal',{d:['weight',W.map(w=>w[1]),A,gw],n:pgP(r(sl*10)/10,1),u:'kg a week',t:'Body weight',l:`${f(gw)} kg in ${pl(Math.max(1,Math.ceil(wks)),'week')}`,s:`${f(gw)} kg in ${pl(Math.max(1,Math.ceil(wks)),'week')}`,why:[`The trend is at ${f(cur,1)} kg.`,'Decide what comes next: a new goal or maintenance.'],act:open('weight','','Open weight')})}}
 if(S.me.sleep&&S.me.sleep<7)add('sleep','sleep',{d:['ruler',S.me.sleep,7,9,5,10,.25,4],n:f(S.me.sleep,1),u:'h a night',t:'Sleep',l:'Short for recovery',s:'Aim for 7 or more',why:['Below 7 hours strength and recovery suffer first.','The number comes from About me.'],act:{k:'tab',t:'Open About me',i:3}});
 // --- pořadí, jeden návrh na věc
 const c={},key2=new Set;return o.sort((a,q)=>q.pr-a.pr).map(q=>{c[q.k]=(c[q.k]||0)+1;if(c[q.k]>1)q.pr=q.pr/10+15-c[q.k];return q}).sort((a,q)=>q.pr-a.pr).filter(q=>!key2.has(q.key)&&key2.add(q.key))})}
/** Posledních 14 dní, 1 = den s tréninkem, pro který platí g. */
const pgDays14=g=>{const K=new Set(span(0,15).filter(g).map(h=>key(h.ts)));return Array.from({length:14},(_,i)=>+K.has(addD(tk(),i-13)))};
/** Kam přidat sérii: cvik na sval (nebo podle funkce) v rutině, nejméně sérií, ne ten, co stojí. */
const pgAdd=(m,G,I)=>{let b=null;for(const[i,z]of I){if(!z.q||G.get(i)?.st)continue;const x=X(i);if(!(typeof m=='function'?m(x):has(x.p,m)))continue;const n=z.it.sets.filter(work).length;if(n<5&&(!b||n<b.n))b={ex:i,q:z.q,n}}return b};
/** Který cvik na sval přesunout a kam: do rutiny stejné složky, která sval trénuje nejmíň. */
const pgMove=(m,rid)=>{const q=pgRout().find(q=>q.id==rid);if(!q)return null;const L=q.items.filter(i=>has(X(i.ex).p,m)&&!i.ss);if(L.length<2)return null;const n=z=>sumBy(z.items,i=>has(X(i.ex).p,m)?i.sets.filter(work).length:0),it=L.at(-1),to=pgRout().filter(z=>z!=q&&(z.fold||'')==(q.fold||'')&&!z.items.some(i=>i.ex==it.ex)).sort((a,b)=>n(a)-n(b))[0];return to?{ex:it.ex,to}:null};
/** Návrhy, které nejsou skryté. */
const pgShow=()=>insights().filter(q=>!(S.pg.x[q.id]>Date.now()));

// ---------- vyhodnocení (How it is going) ----------
// Energie, síla, regenerace a z nich jedna věta. Nic se nesoudí z nezapsaných dnů: bal() bere jen úplné dny a bez PGFD z nich rozhoduje jen váha.
/** Kolik úplných dnů jídla za 4 týdny je potřeba a kdy se cvik nebo celek bere jako silnější a slabší (v %, stejně jako muscle()). */
const PGFD=10,PGUP=1,PGDN=-1.5,pgSt=v=>v==null?'?':v>=PGUP?'up':v<=PGDN?'down':'flat',pg10=x=>Math.round(x/10)*10;
/** Největší přebytek, který se ještě využije k růstu: začátečník roste rychleji. Podle Training for v About me. */
const pgSurMax=()=>S.me.years<1?500:S.me.years<3?400:300;
/** Nejrychlejší rozumný deficit: 0,7 % váhy týdně, aspoň 500 kcal. */
const pgDefMax=()=>Math.max(500,.007*bw()*1100);
/** Co chybí ve váze pro trend (pgWt), prázdné = nic. */
const pgWtNeed=()=>{const W=S.wt,t=Date.now(),L=W.at(-1);if(pgWt())return'';if(!L)return'log your weight';if(t-L[0]>21*DAY)return`weigh in, the last entry is from ${dt(L[0])}`;const A=W.filter(w=>t-w[0]<43*DAY);return A.length<4?`weigh in ${4-A.length} more ${A.length==3?'time':'times'}`:`keep weighing in for ${pl(Math.max(1,Math.ceil(12-(A.at(-1)[0]-A[0][0])/DAY)),'more day')}`};
/**
 * Energie za 4 týdny: {d kcal/den|null, k 'def'|'eq'|'sur'|'?', big, fast, src 'both' jídlo i váha | 'scale' jen váha | 'formula' jídlo proti vzorci, conf 0 až 2,
 * W trend váhy v kcal/den|null, want plán kcal/den|null, dir směr plánu -1|0|1|null, off jídlo a váha si odporují, need [co chybí]}.
 */
const pgEnergy=()=>memo('pgenergy',()=>{const B=bal(),x=expend(),wt=pgWt(),W=wt?wt.sl*1100:null,T=tg(),w=x.w||bw(),gw=pgGoalW(),meas=x.src!='formula estimate',food=B.n>=PGFD&&B.d!=null;
 const want=T.gt?paceK(T.gt,T.pace,w,T.gw):null,dir=T.gt?Math.sign(want):gw&&w&&Math.abs(gw-w)>.7?Math.sign(gw-w):null,src=food&&meas?'both':W!=null?'scale':food?'formula':'',d=src=='scale'?W:src?B.d:null,off=src=='both'&&W!=null&&Math.abs(B.d-W)>400,lim=src=='formula'?300:150,
 conf=src=='both'?off?0:x.st=='stable'&&W!=null&&B.n>=20?2:1:src=='scale'?1:0,need=[];
 if(!food)need.push(B.n<PGFD?`log food on ${pl(PGFD-B.n,'more day')}`:'');if(src!='both'||W==null)need.push(pgWtNeed());if(src!='both'&&src!='scale'&&(!S.me.age||!S.me.h))need.push('add age and height in About me');
 return{d,k:d==null?'?':d<-lim?'def':d>lim?'sur':'eq',big:d>Math.max(pgSurMax(),want>0?want+250:0),fast:d!=null&&d<-Math.max(pgDefMax(),want<0?150-want:0),src,conf,W,want,dir,off,need:need.filter(Boolean)}});
/** Síla: {k, m prostřední změna v %, L [{x, tr %, k, n série za 8 týdnů}] nejvýš šest nejcvičenějších cviků, up, flat, down počty, off dní od tréninku, need}. */
const pgPower=()=>memo('pgpower',()=>{const H=span(0,56),c={};for(const h of H)for(const i of h.items)c[i.ex]=(c[i.ex]||0)+i.sets.filter(work).length;
 const all=Object.keys(c).map(i=>({x:X(i),n:c[i]})).filter(q=>q.x.name!=DEL.name&&reps(q.x)).sort((a,b)=>b.n-a.n),L=all.map(q=>({...q,tr:pgTrend(q.x)})).filter(q=>q.tr!=null).slice(0,6).map(q=>({...q,k:pgSt(q.tr)})),off=S.hist.length?pgSpan(S.hist.at(-1).ts,Date.now()):null,ok=L.length>1,m=ok?pgMed(L.map(q=>q.tr)):null,n=k=>L.filter(q=>q.k==k).length,need=[];
 if(!ok){const t0=all.length?Math.min(...all.map(q=>sessAll(q.x.id)[0].ts)):0,left=t0?21-Math.floor((Date.now()-t0)/DAY):21;need.push(off==null?'log your workouts':off>=14?'log a workout':left>0?`repeat the same lifts for ${pl(left,'more day')}`:'repeat at least two lifts from three weeks ago')}
 return{k:pgSt(m),m,L,up:n('up'),flat:n('flat'),down:n('down'),off,need}});
/** Regenerace a objem: sety za poslední 2 týdny proti 2 až 6 týdnům předtím. {now, was|null sérií týdně, M [[skupina, teď, dřív]], pr g/kg|null, sleep|null, rir|null, nr sérií s RIR, bad [[druh, text]]}. */
const pgRest=()=>memo('pgrest',()=>{const age=S.hist.length?(Date.now()-S.hist[0].ts)/DAY:0,a=clamp(age/7,1,2),b=clamp(age/7-2,0,4),H=span(0,14),O=span(14,42),A=pgCnt(H),C=pgCnt(O),now=sumBy(H,hsets)/a,was=b>=1&&O.length?sumBy(O,hsets)/b:null,e=pgEff(H),B=bal(),off=pgPower().off,
 M=MU.filter(m=>pgMine().has(m)).map(m=>[m,(A[m]||0)/a,was==null?null:(C[m]||0)/b]).sort((x,y)=>y[1]-x[1]),pr=B.n>=PGFD&&B.pr?B.pr:null,sleep=S.me.sleep||null,rir=e.n>=8?e.rir:null,bad=[];
 if(off>=10)bad.push(['off',`No workout in ${off} days`]);if(pr!=null&&pr<1.55)bad.push(['prot',`Protein ${f(pr,1)} g/kg, useful from 1.6`]);if(sleep&&sleep<7)bad.push(['sleep',`Sleep ${f(sleep,1)} h, useful from 7`]);if(rir>=2.5)bad.push(['rir',`${f(rir,1)} reps left on average, go closer`]);
 if(was&&off<10){if(now>was*1.4&&now-was>=4)bad.push(['more','Clearly more sets than usual']);else if(now<was*.6&&was-now>=4)bad.push(['less','Clearly fewer sets than usual'])}
 return{now,was,M,pr,sleep,rir,nr:e.n,bad}});
/** Jedna věta za poslední 4 týdny: {line, need [co chybí k jistotě], E, P, R}. */
const pgVerdict=()=>memo('pgverdict',()=>{const E=pgEnergy(),P=pgPower(),R=pgRest(),has1=k=>R.bad.some(q=>q[0]==k),need=[...(E.k=='?'||!E.conf?E.need:[]),...P.need],
 name={sur:E.big?'Large surplus':'Small surplus',eq:'Weight is steady',def:E.fast?'Fast loss':'Deficit'}[E.k],lead=name&&(!E.conf?'Probably '+({eq:'around maintenance',def:E.fast?'a fast loss':'a deficit',sur:E.big?'a large surplus':'a small surplus'}[E.k]):name),
 // Co je první na řadě, když je jídla dost a síla stojí.
 fix=has1('rir')?'Push the sets closer to failure.':has1('sleep')?'Look at sleep before adding anything.':has1('less')?'Get back to your usual sets.':has1('prot')?'Bring protein up first.':'',
 s={up:'strength going up',flat:'strength flat',down:'strength dropping'}[P.k];let line;
 if(E.k=='?'&&P.k=='?')line=P.off>=14?`No workout in ${P.off} days and not enough food or weight logged.`:'Too early to judge.';
 else if(E.k=='?')line={up:'Strength is going up. Food and weight are too thin to say more.',flat:'Strength is flat. Food and weight are too thin to say why.',down:'Strength is dropping. Food and weight are too thin to say why.'}[P.k];
 else if(P.k=='?')line=`${lead}. `+(P.off>=14?`No workout in ${P.off} days, so strength is left out.`:'Too early to judge strength.');
 else{let t;
  if(E.k=='sur')t=E.dir<0?'The plan is to lose, so eat less.':P.k=='up'?E.big?'You would grow on less.':'Keep it.':P.k=='flat'?fix||(E.big?'Likely more food than you can use.':'Food is there, so look at effort.'):has1('more')?'Take a few sets off.':fix||'Food is there, so rest a little more.';
  else if(E.k=='eq')t=E.dir<0&&P.k!='down'?'The plan is to lose, so eat a little less.':E.dir>0&&P.k!='up'?'The plan is to gain, so eat a little more.':P.k=='up'?'Keep it.':P.k=='flat'?fix||'A small surplus would help it move.':has1('more')?'Take a few sets off.':fix||'Rest a little more.';
  else t=E.dir>0?'The plan is to gain, so eat more.':P.k=='down'?E.fast?'Eat more.':fix||'Eat a little more.':E.fast?'Slow down a little to keep it that way.':'Good cut.';
  line=`${lead}, ${P.k=='flat'&&E.k=='def'?'strength holding':s}. ${t}`}
 return{line,need,E,P,R}});
const pgNeed=L=>L.length?(t=>t[0].toUpperCase()+t.slice(1)+'.')(L.join(L.length==2?' and ':', ')):'',PGCF=['Low confidence','Fair confidence','High confidence'];
const pgEnN=E=>E.d==null?'Not known yet':pgP(pg10(E.d))+' kcal a day',pgEnS=E=>E.d==null?pgNeed(E.need):[({sur:E.big?'Large surplus':'Surplus',eq:'Maintenance',def:E.fast?'Fast loss':'Deficit'})[E.k]+(E.src=='scale'?' from weight alone':'')+(E.want!=null?`, plan ${pgP(pg10(E.want))||'0'}`:''),PGCF[E.conf]].join('. ');
const pgPwS=P=>P.m==null?P.off>=14?`No workout in ${P.off} days`:pgNeed(P.need):['up','flat','down'].filter(k=>P[k]).map(k=>P[k]+' '+k).join(', ')+` of ${pl(P.L.length,'key lift')}`;
const pgRsS=R=>R.bad.length?R.bad[0][1]:[R.was!=null?`Usual ${r(R.was)}`:'',R.pr?`Protein ${f(R.pr,1)} g/kg`:'',R.rir!=null?`RIR ${f(R.rir,1)}`:''].filter(Boolean).join('. ')||'Two weeks of workouts show your usual';
const pgEvRow=(k,t,n,s,d)=>`<button class="pgev" data-a="pghow" data-i="${k}"><span class="g1"><small>${t}</small><b class="t17">${E(n)}</b><small>${E(s)}</small></span>${d}${ic('chevron.right',16)}</button>`;
const pgWkBars=(W,H)=>pgBars(pgWeeks(8).map(w=>sumBy(w.H,hsets)),W,H);
const pgGoing=()=>{const V=pgVerdict(),{E:e,P,R}=V;return sec('How it is going')+`<section class="card pgvd"><p class="t17">${E(V.line)}</p>${e.d!=null&&!e.conf&&e.need.length?`<small>${E(pgNeed(e.need))}</small>`:''}${pgEvRow('energy','Energy',pgEnN(e),pgEnS(e),DRAW.level(e.d,e.want))}${S.hist.length?pgEvRow('strength','Strength',P.m==null?'Not known yet':pgTr(P.m)||'0%',pgPwS(P),DRAW.lifts(P.L.map(q=>q.tr)))+pgEvRow('rest','Recovery and volume',pl(r(R.now),'set')+' a week',pgRsS(R),pgWkBars(84,32)):''}</section>`};
A.pghow=i=>push('pghow',{i});
const pgHR=(t,v,s='')=>row(t,{v,s,c:'pghr'});
/** Podrobnosti: jak číslo vzniklo, s jeho vlastními čísly. */
const PGHOW={
 energy(){const e=pgEnergy(),B=bal(),x=expend(),m=S.me,wt=pgWt(),b=bmr(),w=bw(),W=S.wt.filter(q=>Date.now()-q[0]<43*DAY);
  return head('Energy')+`<section class="card pgd"><div class="n36">${e.d==null?'–':pgP(pg10(e.d))||'0'} <i>kcal a day</i></div>${DRAW.level(e.d,e.want,350,58,1)}</section><p class="pghn">${E(e.d==null?pgNeed(e.need):{both:'What you ate against what you burn, last 4 weeks.',scale:'From the scale alone. There are too few complete days of food to use them.',formula:'What you ate against a formula. The scale has not confirmed it yet.'}[e.src]+(e.off?' Food and scale disagree, so take it as a rough number.':''))}</p>`
  +sec('From food')+card(pgHR('Eaten',B.n?nb(B.kc)+' kcal':'–',B.n<28?`Average of ${pl(B.n,'complete day')} out of 28, the rest is left out`:'Average of 28 complete days')+pgHR('Burned',B.tdee?nb(B.tdee)+' kcal':'–',x.src=='formula estimate'?'Formula, not measured yet':`Measured from food and weight, ± ${r(x.sd)}`)+pgHR('Difference',B.d==null||B.n<PGFD?'–':pgP(pg10(B.d))||'0',B.n<PGFD?`Needs ${PGFD} complete days`:''))
  +sec('From the scale')+card((wt?DRAW.weight(W.map(q=>q[1]),wt.A.map(q=>q[1]),null,350,72).replace('<svg class="d"','<svg class="d pgw pghw"'):'')+pgHR('Weight trend',wt?(pgP(r(wt.sl*100)/100,2)||'0')+' kg a week':'–',wt?`${pl(W.length,'weigh-in')} in 6 weeks`:E(pgNeed([pgWtNeed()])))+pgHR('As energy',wt?(pgP(pg10(e.W))||'0')+' kcal':'–','A kilogram is about 7,700 kcal'))
  +sec('What it is judged by')+card(pgHR('Your plan',e.want!=null?(pgP(pg10(e.want))||'0')+' kcal':e.dir?(e.dir<0?'Lose to ':'Gain to ')+f(pgGoalW())+' kg':'None',e.want!=null?'From your target settings':'')+pgHR('Useful surplus',`up to ${pgSurMax()} kcal`,m.years?`For ${f(m.years,1)} ${m.years==1?'year':'years'} of training`:'For a beginner')+(w?pgHR('Fastest deficit',`${nb(pg10(pgDefMax()))} kcal`,`0.7% of ${f(w,1)} kg a week, never under 500`):'')+pgHR('Confidence',PGCF[e.conf].split(' ')[0],E(e.need.length&&e.d!=null?pgNeed(e.need):e.conf==2?'Food and scale agree':'')))
  +(b?`<p class="pghn">The first guess of what you burn is 10 × ${f(w,1)} kg + 6.25 × ${f(m.h)} cm − 5 × ${f(m.age)} years ${m.sex=='m'?'+ 5':'− 161'} = ${nb(b)}, times ${f(m.act)} for activity = ${nb(b*m.act)} kcal. Your food and weight then correct it.</p>`:'')
  +btn('Open weight','mego','weight','line')+(Z.fstat?btn('Food statistics','pgf','','line'):'')},
 strength(){const P=pgPower(),y=S.me.years,pat=y<1?3:y<3?4:5;
  return head('Strength')+`<section class="card pgd"><div class="n36">${P.m==null?'–':pgTr(P.m)}</div>${P.L.length?DRAW.lifts(P.L.map(q=>q.tr),350,84):''}</section><p class="pghn">${P.m==null?E(P.off>=14?`No workout in ${P.off} days.`:pgNeed(P.need)):`The middle change of your ${P.L.length} most trained lifts. ${pgP(PGUP)}% or more is up, ${pgM(PGDN,1)}% or less is down.`}</p>`
  +(P.L.length?sec('Key lifts')+card(P.L.map(q=>pgExRow(q,`${pl(q.n,'set')} in 8 weeks, ${q.k}`)).join('')):'')
  +`<p class="pghn">Best set of the last 2 weeks against the best from 3 to 7 weeks ago, as an estimated max with the reps you had left added. Records count only reps you did.</p><p class="pghn">${y?`With ${f(y,1)} ${y==1?'year':'years'} of training`:'As a beginner'}, a lift counts as stalled after ${pat} sessions without a gain.</p>`},
 rest(){const R=pgRest(),mx=Math.max(1,...R.M.flatMap(q=>[q[1],q[2]||0]));
  return head('Recovery and volume')+`<section class="card pgd"><div class="n36">${r(R.now)} <i>${r(R.now)==1?'set':'sets'} a week</i></div>${pgWkBars(350,56).replace('<svg class="d"','<svg class="d pgw" viewBox="0 0 350 56"')}<div class="pgax"><span>${dt(+kd(pgWeeks(8)[0].k))}</span><span>this week</span></div></section><p class="pghn">${R.bad.length?R.bad.map(q=>E(q[1])+'.').join(' '):'Nothing here is in the way.'}</p>`
  +sec('What it is judged by')+card(pgHR('Sets a week',f(r(R.now)),R.was==null?'Your usual shows after 3 weeks':`Last 2 weeks, usual is ${r(R.was)}`)+pgHR('Reps left',R.rir==null?'–':f(R.rir,1),R.rir==null?'Log reps left on at least 8 sets':`Average of ${R.nr} sets in 2 weeks, 0 to 2 is close enough`)+pgHR('Protein',R.pr==null?'–':f(R.pr,1)+' g/kg',R.pr==null?(bw()?`Log food on ${pl(Math.max(1,PGFD-bal().n),'more day')}`:'Log your weight'):`${pl(bal().n,'complete day')} at ${f(bw(),1)} kg, useful from 1.6 to 2.2`)+pgHR('Sleep',R.sleep?f(R.sleep,1)+' h':'–',R.sleep?'From About me, useful from 7':'Fill it in in About me'))
  +(R.M.length?sec('Muscles',`<small>sets a week</small>`)+card(R.M.map(([m,a,b])=>`<button class="pgsr" data-a="pgm" data-i="${m}"><span>${m}</span>${bar(a/mx,b!=null?{tick:b/mx}:{})}<b>${f(pgH(a))}</b></button>`).join('')+(R.was!=null?'<small class="pgnote">Last 2 weeks, the tick is the 4 weeks before.</small>':''),'pgls'):'')}};
Z.pghow=o=>(PGHOW[o.i]||PGHOW.energy)();

/**
 * Krátké vyhodnocení jednoho tréninku pro závěrečnou obrazovku. h = trénink z S.hist, nebo běžící (start, série s done). Nic nemění.
 * Vrací {line věta, items:[{k 'last'|'rec'|'near'|'week', t název, v hodnota, s podrobnost, ex? cvik}]}; položka, ke které nejsou data, chybí.
 */
const workoutVerdict=h=>{const live=!h.ts&&!!h.start,ts=h.ts||h.start||Date.now(),I=h.items.map(i=>({...i,sets:i.sets.filter(s=>work(s)&&(!live||s.done))})).filter(i=>i.sets.length),items=[];if(!I.length)return{line:'No sets logged.',items};
 const G=new Map;for(const i of I)G.set(i.ex,[...(G.get(i.ex)||[]),...i.sets]);
 const val=(x,S1)=>[Math.max(0,...S1.map(s=>e1(x,s,ts,1))),sumBy(S1,s=>reps(x)?s.r||0:0)],top=(x,S1)=>S1.reduce((a,b)=>e1(x,b,ts,1)>e1(x,a,ts,1)?b:a),C=[];
 for(const[i,S1]of G){const x=X(i),p=sessAll(i).findLast(q=>q.ts<ts&&q.h.id!=h.id&&q.sets.length);if(!p||x.name==DEL.name)continue;const a=val(x,S1),b=val(x,p.sets),n=Math.min(S1.length,p.sets.length),R1=sumBy(S1.slice(0,n),s=>s.r||0),R2=sumBy(p.sets.slice(0,n),s=>s.r||0),sw=S1.slice(0,n).every((s,j)=>(s.w||0)==(p.sets[j].w||0)),e=b[0]?a[0]/b[0]-1:0;
  // Lepší je vyšší nejlepší série, při stejných vahách i víc opakování celkem.
  C.push({x,e,d:e>.001?1:e<-.001?-1:reps(x)&&sw&&R1!=R2?Math.sign(R1-R2):0,a:top(x,S1),b:top(x,p.sets)})}
 const up=C.filter(q=>q.d>0).length,dn=C.filter(q=>q.d<0).length,eq=C.length-up-dn,rec=records(live?h:{...h}).list,RN=[...new Set(rec.filter(q=>['e','w','r','a','s','d'].includes(q.k)).map(q=>q.ex))],sets=[...G.values()].flat(),Q=sets.filter(s=>s.rir!=null||s.t=='F'),near=Q.filter(s=>s.t=='F'||s.rir<=2).length;
 if(C.length){const z=C.reduce((a,b)=>b.d>a.d||b.d==a.d&&b.e>a.e?b:a);items.push({k:'last',t:'Against last time',v:[[up,'up'],[eq,'same'],[dn,'down']].filter(q=>q[0]).map(q=>q.join(' ')).join(', '),s:z.d>0?`${z.x.name} ${stx(z.x,z.a)}, was ${stx(z.x,z.b)}`:'',ex:z.x.id})}
 if(RN.length)items.push({k:'rec',t:RN.length==1?'Record':'Records',v:''+RN.length,s:RN.slice(0,3).map(i=>X(i).name).join(', ')+(RN.length>3?` and ${RN.length-3} more`:''),ex:RN[0]});
 if(Q.length)items.push({k:'near',t:'Close to failure',v:`${near} of ${pl(Q.length,'set')}`,s:Q.length<sets.length?`${sets.length-Q.length} without reps left logged`:'2 or fewer reps left'});
 const mon=+kd(monday(key(ts))),wk=pgCnt([...S.hist.filter(q=>q.ts>=mon&&q.ts<=ts&&q.id!=h.id),{items:I}]),now=pgCnt([{items:I}]),T=MU.filter(m=>now[m]>=1).sort((a,b)=>wk[b]-wk[a]).slice(0,3),left=MU.filter(m=>pgMine().has(m)&&!(wk[m]>=1));
 if(T.length)items.push({k:'week',t:'Sets this week',v:T.map(m=>`${m} ${f(pgH(wk[m]))}`).join(', '),s:left.length?`Not yet: ${left.slice(0,4).join(', ')}`:'Every group you train is covered'});
 const lazy=Q.length>=4&&near<Q.length/2,n=C.length,tail=lazy?' Most sets had more than 2 reps left.':'';
 const line=!n?'First time with these lifts. This is the baseline.':up>dn?(up==n?n==1?'Better than last time.':'Better than last time on every lift.':`Better than last time on ${up} of ${n} lifts.`)+(RN.length&&!lazy?` ${pl(RN.length,'record')}.`:''):!up&&!dn?'Same as last time.':up==dn?'About the same as last time.':`Below last time on ${dn} of ${pl(n,'lift')}.`+(lazy?'':pgEnergy().k=='def'?' Normal now and then in a deficit.':' One workout says little.');
 return{line:line+tail,items}};

// ---------- kresby ----------
// Dlaždice kreslí DRAW (154 × 48), hlavní návrh a detail širší verze odsud. Rozměr drží viewBox, šířku CSS.
const PGV={Chest:['f',310],Shoulders:['f',310],'Front delt':['f',310],'Side delt':['f',310],'Rear delt':['b',310],Lats:['b',445],'Upper back':['b',285],'Lower back':['b',530],'Elbow flexors':['f',395],Triceps:['b',400],Forearms:['b',545],Quads:['f',780],Hamstrings:['b',830],Glutes:['b',645],'Hip abductors':['f',690],'Hip adductors':['f',760],'Hip flexors':['f',690],Calves:['b',1080],Abs:['f',500],Neck:['f',200]};
const pgSvg=(w,h,s,c='')=>`<svg class="d pgw ${c}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${s}</svg>`,pgT=(x,y,t,a='middle',c='')=>`<text x="${f(x,1)}" y="${f(y,1)}" text-anchor="${a}"${c?` class="${c}"`:''}>${t}</text>`,pgS1=(...a)=>DRAW.S(...a);
/** Tvary těla pro sval nebo skupinu; jednotlivé hlavy bez vlastního tvaru svítí celou skupinou. */
const pgShapes=m=>m=='Shoulders'?MG.Shoulders.slice(0,3):PGV[m]?[m]:m=='Rotator cuff'?['Rear delt']:[GR[m]];
const pgView=m=>PGV[m]||PGV[pgShapes(m)[0]]||PGV.Chest;
/** Tělo z jedné strany, o.c(sval) = třída výplně, o.a akce po klepnutí. */
const pgBody=(side,c,o={})=>{const b=BODY[side];return`<svg class="d pgbody${o.vb?' crop':''}" viewBox="${o.vb||'190 55 640 1400'}" ${o.w?`width="${o.w}"`:''} ${o.h?`height="${o.h}"`:''} ${o.a?'data-a="pgnear"':''} aria-hidden="true"><path class="b" d="${b.o}"/>${Object.entries(b.m).map(([m,d])=>`<path class="${c(m)}" d="${d}" ${o.a?`data-a="${o.a}" data-i="${m}"`:''}/>`).join('')}</svg>`};
const pgCrop=(m,w,h)=>{const[s,y0]=pgView(m),on=pgShapes(m),v=h>60?300:170,y=y0-(v-170)/2,k=v/h;return pgBody(s,q=>on.includes(q)?'k':'p',{vb:`${f(512-w*k/2,0)} ${y} ${f(w*k,0)} ${v}`,w,h})};
const PGD={
 stall:(W,H,v,n)=>DRAW.stall(v,n,W,H),
 many(W,H,L){const c=Math.min(L.length,W>200?8:5),g=W>200?18:10,w1=(W-g*(c-1))/c;return pgSvg(W,H,L.slice(0,c).map(([w0,n],j)=>{let m=0;const v=w0.map(a=>m=Math.max(m,a)),lo=Math.min(...v),hi=Math.max(...v),x0=j*(w1+g),k=Math.max(0,v.length-1-n),P=v.map((a,i)=>f(x0+1.5+i*(w1-3)/(v.length-1),1)+','+f(H-5-(hi>lo?(a-lo)/(hi-lo):1)*(H-12),1));return`<polyline class="lm" points="${P.slice(0,k+1).join(' ')}"/><polyline class="lk" points="${P.slice(k).join(' ')}"/>`}).join(''))},
 bar:(W,H,per,add)=>pgSvg(W,48,DRAW.bar(per,add,W,48)),
 stack:(W,H,...a)=>pgSvg(W,48,DRAW.stack(...a,W,48)),
 db(W,H,w){const n=clamp(Math.ceil(w/5),1,5),Z=[42,36,30,24,19],c=W/2;let s=pgRect(c-15,22,30,4,'m');for(const d of[-1,1]){let x=c+d*16;Z.slice(0,n).forEach(h=>{s+=pgRect(d>0?x:x-6,24-h/2,6,h,'k');x+=d*8});const h=Z[n]||15;s+=`<rect class="h pgh" x="${f(d>0?x+.7:x-5.7,1)}" y="${24-h/2}" width="5" height="${h}" rx="1.5"/>`}return pgSvg(W,48,s)},
 sets(W,H,n,lo,hi){const N=Math.max(hi,Math.ceil(n)),p=Math.min(34,(W-4)/(N-1)),b=H-18,t=Math.min(56,b-2),X=i=>2+i*p;let s='';for(let i=0;i<N;i++){const q=n-i;s+=pgS1(X(i),b,t,q>0&&i>=hi?'h':'p',3);if(q>0&&i<hi)s+=pgS1(X(i),b,q>=1?t:t/2,'k',3)}return pgSvg(W,H,s+`<path class="lm" d="M${X(lo-1)-1.5} ${b+3}v2.5H${X(hi-1)+1.5}v-2.5"/>`+pgT(X(lo-1)-1.5,H,lo,'start')+pgT(X(hi-1)+1.5,H,hi,'end')+pgT(0,H,'week','start'))},
 over(W,H,n,cap){const p=Math.min(20,(W-24)/n),b=H-16;let s='';for(let i=0;i<Math.ceil(n);i++)s+=pgS1(2+i*p+(i>=cap?14:0),b,Math.min(56,b-2)*(n-i<1?.5:1),i<cap?'k':'h',3);return pgSvg(W,H,s+pgT(0,H,cap+' useful','start')+pgT(2+cap*p+12,H,'extra','start'))},
 ruler:(W,H,...a)=>pgSvg(W,48,DRAW.ruler(...a,W,48)),
 beam(W,H,d){const c=W/2,y=H-31,R=clamp(d/500,-1,1)*5,l=W>200?120:56;return pgSvg(W,H,`<path class="m" d="M${c} ${y+2}l7 12h-14z"/><g transform="rotate(${f(R,1)} ${c} ${y})"><rect class="k" x="${c-l}" y="${y-1}" width="${l*2}" height="2" rx="1"/>${[-1,1].map(q=>pgS1(c+q*l,y+13,26,'k',4)+pgS1(c+q*(l-8),y+9,18,'k',4)).join('')}</g>`+pgT(c-l,H,'burned')+pgT(c+l,H,'eaten'))},
 body:(W,H,m)=>H>120?`<div class="pgfig">${['f','b'].map(s=>pgBody(s,q=>pgShapes(m).includes(q)?'k':'p',{h:H})).join('')}</div>`:pgCrop(m,W,H),
 days(W,H,a){const p=(W-3)/(a.length-1),b=H-16,t=Math.min(48,b-2);return pgSvg(W,H,a.map((v,i)=>pgS1(1.5+i*p,b,v?t:8,v?'k':'p',3)).join('')+pgT(0,H,'2 weeks','start')+pgT(W,H,'today','end'))},
 drop(W,H,R){const m=Math.max(...R),g=W>200?28:12,p=Math.min(W>200?10:6,(W-g*(R.length-1)-3)/(m*R.length-R.length+.01)),b=H-16;let s='';R.forEach((n,j)=>{const x=1.5+j*((m-1)*p+g);for(let i=0;i<m;i++)s+=pgS1(x+i*p,b,Math.min(48,b-2),i<n?'k':'p',2.5);s+=pgT(x-1.5,H,n,'start')});return pgSvg(W,H,s)},
 reserve(W,H,L){const n=sumBy(L,q=>q[0]+Math.ceil(q[1])),g=W>200?22:10,p=Math.min(W>200?11:6.6,(W-g*(L.length-1)-3)/n),b=H-(W>200?16:4);let x=1.5,s='';for(const[d,l]of L){const x0=x;for(let i=0;i<d+l;i++){s+=pgS1(x,b,Math.min(48,b-2),i<d?'k':'h',i<d?2:3);x+=p}if(W>200)s+=pgT(x0-1.5,H,`${d} done, ${f(l)} left`,'start');x+=g}return pgSvg(W,H,s)},
 sides(W,H,a,c,la,lb){const p=Math.min(W>200?8:5,(W/2-8)/Math.max(a,c)),b=H-16,t=Math.min(48,b-2);let s='';for(let i=0;i<Math.max(a,c);i++)s+=pgS1(W/2-6-i*p,b,t,i<a?'k':'p')+pgS1(W/2+6+i*p,b,t,i<c?'k':'p');return pgSvg(W,H,s+pgT(W/2-5,H,la,'end')+pgT(W/2+5,H,lb,'start'))},
 week(W,H,a,t,big){const mx=Math.max(...a,t)*1.02,p=(W-(big?40:6))/6,x0=big?20:3,b=H-16,top=big?16:2,Y=v=>v/mx*(b-top);return pgSvg(W,H,`<line class="hl" x1="0" x2="${W}" y1="${f(b-Y(t),1)}" y2="${f(b-Y(t),1)}"/>`+a.map((v,i)=>pgS1(x0+i*p,b,Y(v),v>t*1.1?'k':'m',5)+pgT(x0+i*p,H,'MTWTFSS'[i])+(big?pgT(x0+i*p,b-(v>t*1.1?Y(v):Math.max(Y(v),Y(t)))-5,nb(v)):'')).join(''))},
 weight:(W,H,w,tr,to)=>DRAW.weight(w,tr,to,W,H)};
const pgRect=(x,y,w,h,c)=>`<rect class="${c}" x="${f(x,1)}" y="${f(y,1)}" width="${w}" height="${h}" rx="1.5"/>`;
/** Kresba návrhu: s 0 dlaždice, 1 hlavní, 2 detail. */
const pgDraw=(d,s)=>{const[k,...a]=d,W=s?350:154;if(k=='week'&&s==2)a.push(1);return PGD[k](W,s==2?k=='body'?250:k=='stall'||k=='many'?120:k=='week'?112:84:s&&k=='body'?92:s&&(k=='stall'||k=='weight'||k=='many')?66:s&&k=='beam'?66:s?54:48,...a)};
/** Série jako čárky: n po půlkách, šedé do lo. */
const pgTally=(n,lo=0,h=12)=>{n=pgH(n);const N=Math.max(Math.ceil(n),lo),p=N>28?4:5;let s='';for(let i=0;i<N;i++)s+=pgS1(1+i*p,h,n-i>=1?h:n-i>0?h/2:h,n-i>0?'k':'p');return`<svg class="d" width="${Math.max(2,(N-1)*p+2)}" height="${h}" aria-hidden="true">${s}</svg>`};
/** Otisk tréninku do políčka kalendáře: čárka za sérii, skupiny po cvicích, zalomí se podle šířky. */
const pgPrint=(H,w=42)=>{let x=1,y=0,d='';for(const g of H.flatMap(h=>strokes(h.items))){const l=(g.length-1)*2.7;if(x>1&&x+l>w){x=1;y+=9}for(let i=0;i<g.length;i++){if(x>w){x=1;y+=9}d+=`M${f(x,1)} ${y}v7`;x+=2.7}x+=2}return`<svg class="pgf" width="${w+1}" height="${y+7}" aria-hidden="true"><path d="${d}"/></svg>`};
const pgTabs=(items,sel,a)=>`<div class="pgtabs">${items.map(([k,t])=>`<button class="${k==sel?'on':''}" data-a="${a}" data-i="${k}" aria-pressed="${k==sel}">${E(t)}</button>`).join('')}</div>`;
const pgChg=(a,b,g=x=>nb(x))=>b==null?'':a==b?'same':(a>b?'+':'−')+g(Math.abs(a-b));

// ---------- přehled ----------
V[2]=()=>head('Progress',{k:'pg'})+seg(['Overview','Calendar','Exercises'],S.seg,'seg',1)+[pgOver,()=>pgCal(),pgExs][clamp(S.seg||0,0,2)]();
const pgLead=q=>`<button class="card pgl" data-a="pgi" data-i="${E(q.id)}" data-lp="pghide" aria-label="${E(`${q.t}, ${q.n} ${q.u}, ${q.l}`)}"><span class="pglh"><span class="g1"><b class="t17 el">${E(q.t)}</b><small class="el">${E(q.l)}</small></span><b class="n28">${E(q.n)}${q.n.endsWith('%')?'':` <i>${E(q.u)}</i>`}</b></span>${pgDraw(q.d,1)}</button>`;
const pgTile=q=>`<button class="card pgt" data-a="pgi" data-i="${E(q.id)}" data-lp="pghide" aria-label="${E(`${q.t}, ${q.n} ${q.u}, ${q.l}`)}">${pgDraw(q.d,0)}<b class="t20 el">${E(q.n)} <i>${E(q.u)}</i></b><small class="el">${E(q.s)}</small></button>`;
const pgOver=()=>{
 if(!S.hist.length&&!S.wt.length&&!Object.keys(S.log).some(k=>S.log[k].length))return pgEmpty();
 const L=pgShow(),n=L.length,first=S.pg.seen!=tk();if(first&&n)S.pg.seen=tk();
 const week=span(0,7),I=!n?`<div class="card pgq"><div class="g1"><b class="t17">${S.hist.length<6?'Too early to tell':'Nothing to change'}</b><small>${week.length?pl(week.length,'workout')+' in 7 days':'No workout in 7 days'}</small></div>${week.length?DRAW.tally(week.flatMap(h=>[strokes(h.items).flat()]),18,{pitch:4,gap:8}):''}</div>`:
  pgLead(L[0])+(n==2?pgLead(L[1]):n>2?`<div class="pg2">${L.slice(1,n==4?3:5).map(pgTile).join('')}</div>`:'')+(n>5||n==4?`<button class="pgmore" data-a="pgall">${n==4?1:n-5} more</button>`:'');
 return pgGoing()+`<div class="${first?'pgin':''}">${sec('What to do next')}${I}</div>${S.hist.length?pgWeek():''}<section class="card pgrows">${S.hist.length?row('All statistics',{ch:1,a:'pgs',v:`<small>${nb(S.hist.length)} ${S.hist.length==1?'workout':'workouts'}</small>`}):''}</section>`};
const pgEmpty=()=>`<div class="pgzero"><div class="pgfig">${['f','b'].map(q=>pgBody(q,()=>'p',{h:250})).join('')}</div><b class="t20">No workout yet</b><p>One stroke is one set. Muscles fill in as you train them.</p>${btn('Start a workout','pgstart','','fill s')}${Z.imp?btn('Import from Hevy','pgimp','','line'):''}</div>`;
// --- tělo za týden
const pgLvl=n=>n<=0?'p':n<PGLO?'m':n<PGHI*.8?'s':'k';
/** Série na svaly pro přepnuté období, na týden. */
const pgSets=()=>{const H=span(0,S.pg.w?28:7),k=S.pg.w?pgWks():1,M=memo('pgm'+S.pg.w,()=>pgCnt(H));return{H,k,g:m=>(M[m]||0)/k}};
/** Skupiny, které opravdu cvičí (hlavní sval v posledních 8 týdnech), bez těch vedlejších. */
const pgMine=()=>memo('pgmine',()=>{const s=new Set;for(const h of span(0,56))for(const i of h.items)for(const m of X(i.ex).p)if(GR[m]&&!PGSIDE.includes(GR[m]))s.add(GR[m]);return s});
const pgFig=(g,h=250)=>`<div class="pgfig">${pgBody('f',m=>pgLvl(g(m)),{h,a:'pgm'})}${pgBody('b',m=>pgLvl(g(m)),{h,a:'pgm'})}</div><div class="pgleg" aria-hidden="true">${[['p','0'],['m','under '+PGLO],['s',PGLO+' to '+(PGHI*.8-1)],['k',PGHI*.8+' or more sets']].map(([c,t])=>`<span><i class="${c}"></i>${t}</span>`).join('')}</div>`;
const pgWeek=()=>{const{H,k,g}=pgSets(),n=sumBy(H,hsets)/k,L=MU.map(m=>[m,pgH(g(m))]).sort((a,b)=>b[1]-a[1]),mine=pgMine(),short=L.filter(([m,v])=>v<PGLO&&mine.has(m)).length,on=L.filter(q=>q[1]>0||mine.has(q[0])),show=S.pg.all?L:on.slice(0,5);
 return`<section class="card pgwk"><div class="pgh">${pgTabs([[0,'7 days'],[1,'4 weeks']],S.pg.w,'pgw')}<small>${pl(r(n),'set')}${S.pg.w?' a week':''}${short&&Date.now()-S.hist[0].ts>PGW7?`, ${pl(short,'group')} short`:''}</small></div>${pgFig(g)}${show.map(([m,v])=>`<button class="pgmr" data-a="pgm" data-i="${m}"><span>${m}</span>${pgTally(v,mine.has(m)?PGLO:0)}<b>${f(v)}</b></button>`).join('')}<button class="pgmore in" data-a="pgx">${S.pg.all?'Fewer groups':'All groups'}</button></section>`};
// --- detail návrhu a seznam
const pgFind=id=>insights().find(q=>q.id==id);
Z.pgi=o=>{const q=pgFind(o.i);if(!q)return head('')+empty('This one is settled.','Back','close');const ex=q.ex&&q.act.v!='exd',m=q.m&&q.act.v!='mus';
 return head(q.t,{r:hb('ellipsis','pghide',q.id,'More')})+`<section class="card pgd"><div class="n36">${E(q.n)} <i>${E(q.u)}</i></div>${pgDraw(q.d,2)}${pgAxis(q)}</section><div class="pgwhy">${q.why.map(t=>`<p>${E(t)}</p>`).join('')}</div>${btn(q.act.t,'pgdo',q.id)}${ex?btn('Open '+X(q.ex).name,'pgex',q.ex,'line'):''}${m?btn('Open '+q.m,'pgm',q.m,'line'):''}`};
/** Popisky pod kresbou detailu, kde je kresba nemá v sobě. */
const pgAxis=q=>{const h=q.ex?sess(q.ex):[],k=q.d[1]?.length;return q.k=='stall'&&q.ex&&h.length?`<div class="pgax"><span>${dt(h[Math.max(0,h.length-k)].ts)}</span><span style="left:${(k-1)/(k+4)*100}%">${dt(h.at(-1).ts)}</span><span>next 5</span></div>`:q.d[0]=='weight'?`<div class="pgax"><span>${dt(S.wt.find(w=>Date.now()-w[0]<43*DAY)[0])}</span><span>${f(pgGoalW())} kg</span></div>`:''};
Z.pgins=()=>head('What to do next')+(L=>L.length?`<div class="pg2 lst">${L.map(pgTile).join('')}</div>`:empty('Nothing to change'))(pgShow())+(L=>L.length?btn(`Show ${pl(L.length,'hidden tip')}`,'pgback','','line'):'')(insights().filter(q=>S.pg.x[q.id]>Date.now()));
// --- akce
/** Undo jen toho, co úprava změnila: volat před ní, výsledek .mark() po ní. Co se změní potom, zůstane. */
const pgUndo=()=>{const K=['ex','rout'],V=['goal','gp','pg'],j=JSON.stringify,get=()=>clone({ex:S.ex,rout:S.rout,goal:S.goal,gp:S.gp,pg:S.pg}),b=get();let a=b;const u=()=>{for(const k of K){const B=new Map(b[k].map(x=>[x.id,x])),A=new Map(a[k].map(x=>[x.id,j(x)]));S[k]=S[k].map(x=>B.has(x.id)&&A.get(x.id)!=j(B.get(x.id))?B.get(x.id):x).filter(x=>B.has(x.id)||!A.has(x.id));b[k].forEach((x,i)=>{if(!A.has(x.id)&&!S[k].some(y=>y.id==x.id))S[k].splice(i,0,x)})}
 for(const k of V)if(j(a[k])!=j(b[k]))S[k]=b[k]};u.mark=()=>{a=get();return u};return u};
const pgIt=(ex,g)=>{for(const q of pgRout())for(const it of q.items)if(it.ex==ex)g(it,q)};
/** Je plán série právě jednorázový cíl t ze S.pg.t? */
const pgIs=(t,z)=>!!t?.s.some(q=>z.pw==q.w&&z.pr==q.r);
/** Jednorázový cíl: zapíše plán do rutin (kromě drop setů, ty jdou od předchozí série dolů samy) a po nejbližším tréninku cviku ho zase uvolní (pgFree), aby dál platil návrh z historie. Vlastní pevný plán uživatele počká v po = [pw,pr] a pak se vrátí. */
const pgPlan=(ex,s)=>{const o=S.pg.t[ex];pgIt(ex,it=>it.sets.filter(z=>work(z)&&z.t!='D').forEach((z,j)=>{const t=s[Math.min(j,s.length-1)];if(!pgIs(o,z)){delete z.po;if(z.pw!=null||z.pr!=null)z.po=[z.pw??null,z.pr??null]}z.pw=t.w;z.pr=t.r}));S.pg.t[ex]={at:Date.now(),s}};
const pgFree=()=>{for(const ex in S.pg.t){const t=S.pg.t[ex];if(!(sessAll(ex).at(-1)?.ts>t.at))continue;for(const q of S.rout)for(const it of q.items)if(it.ex==ex)for(const z of it.sets){if(pgIs(t,z)){const[w,n]=z.po||[];w==null?delete z.pw:z.pw=w;n==null?delete z.pr:z.pr=n}delete z.po}delete S.pg.t[ex]}};
AFTER.push(()=>{if(S.pg.t&&Object.keys(S.pg.t).length)pgFree()});
/** Přepnutí v kartě týdne překreslí jen ji, návrhy se znovu nepočítají. */
const pgPart=()=>{const e=!S.stk.length&&$('view').querySelector('.pgwk');if(!e)return draw();e.outerHTML=pgWeek();save()};
/** Klepnutí vedle svalu otevře nejbližší do 20 bodů. */
let pgXY=[0,0];document.addEventListener('pointerdown',e=>{pgXY=[e.clientX,e.clientY]},{capture:true,passive:true});
A.pgnear=()=>{for(const d of[5,10,15,20])for(let a=0;a<8;a++){const e=document.elementFromPoint(pgXY[0]+d*Math.cos(a*Math.PI/4),pgXY[1]+d*Math.sin(a*Math.PI/4));if(e?.dataset?.a=='pgm')return A.pgm(e.dataset.i)}};
const pgGoTab=i=>{S.stk=[];S.tab=i};
const PGDO={
 target:a=>{pgPlan(a.ex,a.s);const q=a.s[0];return`${X(a.ex).name}: ${q.w?f(q.w)+' kg':pl(q.r,'rep')} next time`},
 targets:a=>{a.L.forEach(q=>pgPlan(q.ex,q.s));return'Lighter targets are set for next time'},
 addset:a=>{const q=S.rout.find(q=>q.id==a.i),it=q?.items.find(i=>i.ex==a.ex);if(!it)return;const k=it.sets.findLastIndex(s=>work(s)&&s.t!='D');it.sets.splice(k<0?it.sets.length:k+1,0,{...it.sets[k],t:'N'});return`${X(a.ex).name}: ${pl(it.sets.filter(work).length,'set')} in ${q.name}`},
 rest:a=>{pgIt(a.ex,it=>it.rest=a.s);const x=S.ex.find(x=>x.id==a.ex);if(x?.rest!=null)x.rest=a.s;return`${X(a.ex).name}: rest ${hms(a.s)}`},
 move:a=>{const q=S.rout.find(q=>q.id==a.i),z=S.rout.find(q=>q.id==a.to),k=q?.items.findIndex(i=>i.ex==a.ex);if(!z||!(k>=0))return;z.items.push(q.items.splice(k,1)[0]);return`${X(a.ex).name} moved to ${z.name}`},
 gp:a=>{S.gp=a.v;return`Protein target ${a.v} g`},goal:a=>{S.goal=a.v;return`Target ${nb(a.v)} kcal`}};
/** Udělá návrh. Po zásahu do dat návrh na čas zmizí a jde vrátit. */
A.pgdo=(id,el)=>{const q=pgFind(id);if(!q)return pop();const a=q.act;
 if(a.k=='open')return Z[a.v]?push(a.v,a.i?{i:a.i}:{}):toast('This screen is not ready yet');
 if(a.k=='tab'){pgGoTab(a.i);return draw()}
 if(a.k=='day'){pgGoTab(0);S.fday=dayDiff(tk(),a.i);return draw()}
 if(a.k=='go')return A.pgstart(a.i);
 const u=pgUndo(),t=PGDO[a.k]?.(a);if(!t)return toast('The routine has changed');S.pg.x[q.id]=Date.now()+(a.k=='addset'||a.k=='move'?21:7)*DAY;hap('success');if(topv()?.v=='pgi')S.stk.pop();draw();toast(t,u.mark())};
Object.assign(A,{
 pgi:i=>push('pgi',{i}),pgall:()=>push('pgins'),pgm:i=>push('mus',{i}),pgex:i=>{if(Z.exd)push('exd',{i})},pgs:()=>push('gstat'),pgf:()=>push('fstat'),pgimp:()=>push('imp'),
 pgw(i){S.pg.w=+i;pgPart()},pgx(){S.pg.all=+!S.pg.all;pgPart()},pgback(){S.pg.x={};draw()},
 pgstart(i){pgGoTab(1);if(S.act||!A.go){draw();if(S.act)toast('A workout is already running')}else return A.go(i||'')},
 pghide(i,el){const q=pgFind(i);if(!q)return;return menu(el,[['Hide for 7 days',()=>{const x=clone(S.pg.x);S.pg.x[i]=Date.now()+7*DAY;if(topv()?.v=='pgi')S.stk.pop();draw();toast('Hidden for 7 days',()=>S.pg.x=x)},{ic:'eye.slash'}],q.ex&&Z.exd&&['Open '+X(q.ex).name,()=>push('exd',{i:q.ex}),{ic:'chart.xyaxis.line'}],q.m&&['Open '+q.m,()=>push('mus',{i:q.m}),{ic:'person'}]],q.t)}});
READY.push(()=>{const t=Date.now();for(const k in S.pg.x)if(!(S.pg.x[k]>t))delete S.pg.x[k]});

// ---------- sval ----------
/** Týdny od pondělí, poslední je tenhle: [{k pondělí, H tréninky}]. */
const pgWeeks=n=>memo('pgweeks'+n,()=>{const m=monday(tk()),o=Array.from({length:n},(_,i)=>({k:addD(m,(i-n+1)*7),H:[]})),w0=pgWn(+kd(o[0].k));for(let i=S.hist.length-1;i>=0;i--){const h=S.hist[i],w=pgWn(h.ts)-w0;if(w<0)break;if(w<n)o[w].H.unshift(h)}return o});
const pgDay=ts=>{const d=new Date(ts);return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/DAY},pgWn=ts=>Math.floor((pgDay(ts)+3)/7);
/** Sloupce z vodorovných čárek, jedna čárka = jedna série; pás ukazuje užitečný rozsah. */
const pgStack=(V,lab)=>{const W=350,n=V.length,mx=Math.max(PGHI,Math.ceil(Math.max(...V))),p=Math.min(6,96/mx),b=mx*p+4,H=b+16,R=24,c=(W-R)/n,w=Math.min(20,c-6),y=i=>b-i*p;let s=`<path class="hl" style="fill:none" d="M0 ${f(y(PGLO)+p/2-1,1)}H${W-R}M0 ${f(y(PGHI)+p/2-1,1)}H${W-R}"/>`+pgT(W,y(PGLO)+p/2+3,PGLO,'end')+pgT(W,y(PGHI)+p/2+3,PGHI,'end');
 V.forEach((v,j)=>{for(let i=0;i<Math.ceil(v);i++)s+=`<rect class="${j==n-1?'m':'k'}" x="${f(j*c+(c-w)/2,1)}" y="${f(y(i)-p+1,1)}" width="${v-i>=1?w:w/2}" height="${f(Math.min(3,p*.55),1)}" rx="1"/>`});
 return pgSvg(W,H,s+pgT((c-w)/2,H,lab[0],'start')+pgT((n-1)*c+(c+w)/2,H,lab[1],'end'))};
/** Signál k růstu: 50 čárek ze 100, ty chybějící rozdělené podle toho, co je bere. */
const pgSig=q=>{const L=[['volume',100*(1-q.vf)],['energy',100*q.vf*(1-q.en)],['protein',100*q.vf*q.en*(1-q.pf)]].map(([n,v])=>[n,Math.round(v)]).filter(l=>l[1]>0),W=350,g=26,N=50,k=L.map(l=>Math.max(1,Math.round(l[1]/2))),on=Math.max(0,N-k.reduce((a,b)=>a+b,0)),p=(W-3-g*L.length)/(N-1);let x=1.5,s='',le=-9,H=56;
 for(let i=0;i<on;i++){s+=pgS1(x,40,36,'k');x+=p}if(!on)s+=pgT(0,54,'0','start');L.forEach(([n,v],j)=>{x+=j||on?g:0;const x0=x;for(let i=0;i<k[j];i++){s+=pgS1(x,40,36,'p');x+=p}const T=`${n} −${v}`,tw=T.length*6,en=x0>W-60,l=en?W-tw:x0-1,y=l<le+4?(H=68,66):54;if(y==54)le=l+tw;s+=pgT(en?W:l,y,T,en?'end':'start')});return pgSvg(W,H,s)};
/** Cviky na sval: [{x, main, n série týdně, tr změna v %}], nejdřív hlavní a nejvíc cvičené. */
const pgBy=m=>{const c={},k=pgWks();for(const h of span(0,28))for(const i of h.items){const x=X(i.ex);if(has(x.p,m)||has(x.s,m))c[x.id]=(c[x.id]||0)+i.sets.filter(work).length}
 return S.ex.filter(x=>!x.arch&&(has(x.p,m)||has(x.s,m))&&index().has(x.id)).map(x=>({x,main:has(x.p,m),n:(c[x.id]||0)/k,ts:sessAll(x.id).at(-1).ts})).sort((a,b)=>b.main-a.main||b.n-a.n||b.ts-a.ts)};
/** Odhad maxima v čase, posledních n tréninků. */
const pgBest=(x,n=14)=>sessAll(x.id).slice(-n).map(q=>pgB(x,q)).filter(v=>v);
const pgTr=v=>v==null?'':Math.abs(v)<.05?'0%':pgP(r(v*10)/10,1)+'%';
const pgExRow=(q,sub)=>row(q.x.name,{a:Z.exd?'pgex':'',i:q.x.id,s:sub,l:'',v:`<span class="pgsp">${spark(pgBest(q.x),{w:72,h:24})}<b>${pgTr(pgTrend(q.x))}</b></span>`});
Z.mus=o=>{const m=o.i,g=GR[m]||m;if(!MG[g])return head('Muscle')+empty('Not found');
 const q=muscle(m),W=pgWeeks(12),V=W.map(w=>pgH(pgCnt(w.H)[m]||0)),L=pgBy(m),main=L.filter(z=>z.main&&pgTrend(z.x)!=null),sh=pgShapes(m),heads=MG[m]||[],n=pgH(q.set),st={'not enough data':'Not enough data for a trend','getting stronger':'Getting stronger','getting weaker':'Getting weaker',holding:'Strength is holding'}[q.st],rest=L.filter(z=>!z.n).length,show=o.all?L:L.filter(z=>z.n).concat(L.some(z=>z.n)?[]:L.slice(0,5));
 return head(m)+`<section class="card pgmh"><div class="pgcr">${pgBody(pgView(m)[0],k=>sh.includes(k)?'k':'p',{vb:`232 ${pgView(m)[1]-100} 560 420`,h:88,w:117})}</div><div class="g1"><b class="n28">${f(n)}</b> <small>${n==1?'set':'sets'} a week</small><small>${q.freq?f(q.freq,1)+` ${q.freq==1?'day':'days'} a week`:'Not trained in 4 weeks'}</small><small>${st}${q.trend==null?'':', '+pgTr(q.trend)}</small></div></section>`
 +(V.some(v=>v)?sec('Sets by week')+card(pgStack(V,[fmt(kd(W[0].k),{day:'numeric',month:'short'}),'this week']),'p'):'')
 +(q.set?`<div class="sec"><h2>Growth signal</h2><b>${q.sig}<small> of 100</small></b></div>`+card(pgSig(q)+`<small class="pgnote">${pgSigT(q)}</small>`,'p'):'')
 +(heads.length>1?sec('Heads')+card(heads.map(h=>{const v=pgH(muscle(h).set);return`<button class="pgmr" data-a="pgm" data-i="${E(h)}"><span>${E(h)}</span>${pgTally(v)}<b>${f(v)}</b></button>`}).join(''),'pgls'):'')
 +sec('Exercises')+(L.length?card(show.map(z=>pgExRow(z,z.n?`${pl(pgH(z.n),'set')} a week${z.main?'':', helps'}`:'last '+dt(z.ts))).join(''))+(rest&&!o.all&&show.length<L.length?`<button class="pgmore" data-a="pgmall">${L.length-show.length} more</button>`:''):empty('No exercise you logged trains it yet'))};
A.pgmall=()=>{topv().all=1;draw()};
const pgSigT=q=>{const L=[['sets',1-q.vf],['energy',1-q.en],['protein',1-q.pf]].sort((a,b)=>b[1]-a[1])[0];return L[1]<.08?'Nothing holds it back. A model, not a measurement.':`Held back most by ${L[0]}. A model, not a measurement.`};

// ---------- kalendář ----------
const pgYM=(y,m)=>new Date(y,m,1),pgIn=(a,b)=>{const H=S.hist;let i=0,j=H.length;while(i<j){const m=(i+j)>>1;H[m].ts<a?i=m+1:j=m}const o=[];for(;i<H.length&&H[i].ts<b;i++)o.push(H[i]);return o};
/** Součty: {n tréninky, s série, v objem, d čas}. */
const pgSum=H=>{const o={n:H.length,s:0,v:0,d:0};for(const h of H){const q=pgOne(h);o.s+=q.s;o.v+=q.v;o.d+=h.dur||0}return o};
/** Jeden trénink: {s pracovní série, v objem stejně jako hvol()}. */
const pgOne=h=>{const M=memo('pgone',()=>new Map);let o=M.get(h);if(!o){o={s:0,v:0};for(const i of h.items){const x=X(i.ex),k=reps(x)?x.one?2:1:0;for(const s of i.sets)if(work(s)){o.s++;if(k)o.v+=load(x,s,h.ts)*(s.r||0)*k}}M.set(h,o)}return o};
/** Týdny v řadě: {now, best}. Týden, který ještě nezačal cvičením, řadu neruší. */
const pgStreak=()=>memo('pgstr',()=>{const W=new Set;let l=null;for(const h of S.hist)W.add(l=pgWn(h.ts));const A=[...W].sort((a,b)=>a-b);let best=0,c=0,p=null;for(const w of A){c=p!=null&&w==p+1?c+1:1;best=Math.max(best,c);p=w}let w=pgWn(Date.now()),now=0;if(!W.has(w))w--;while(W.has(w)){now++;w--}return{now,best}});
/** Měsíc posunutý o i proti dnešnímu a srovnání: běžící měsíc jen se stejnou částí minulého. */
const pgMon=i=>{const n=new Date(),a=pgYM(n.getFullYear(),n.getMonth()+i),b=pgYM(a.getFullYear(),a.getMonth()+1),pa=pgYM(a.getFullYear(),a.getMonth()-1),pl_=new Date(a.getFullYear(),a.getMonth(),0).getDate(),d=Math.min(n.getDate(),pl_),pb=i==0?new Date(pa.getFullYear(),pa.getMonth(),d+1):a;return{a,b,H:pgIn(+a,+b),pa,P:pgIn(+pa,+pb),part:i==0&&d<pl_?`1 to ${d} ${fmt(pa,{month:'short'})}`:fmt(pa,{month:'long'})}};
const pgGrid=(a,H,mini)=>{const y=a.getFullYear(),m=a.getMonth(),o=(a.getDay()+6)%7,c=new Date(y,m+1,0).getDate(),D={},t=tk();for(const h of H)(D[new Date(h.ts).getDate()]??=[]).push(h);
 if(mini){let on='',off='',td='';for(let i=1;i<=c;i++){const q=o+i-1,x=1.5+q%7*15,y0=Math.floor(q/7)*13;if(D[i])on+=`M${x} ${y0+1.5}v7`;else off+=`M${x} ${y0+6.5}v2`}return`<svg class="pgmini" viewBox="0 0 93 75" aria-hidden="true"><path class="o" d="${off}"/><path d="${on}"/></svg>`}
 return`<div class="pgcal"><div class="wd">${'Mon Tue Wed Thu Fri Sat Sun'.split(' ').map(d=>`<small>${d}</small>`).join('')}</div>${'<i></i>'.repeat(o)}${Array.from({length:c},(_,j)=>{const k=key(new Date(y,m,j+1)),h=D[j+1],td=k==t?' td':'';return h?`<button class="on${td}" data-a="pgday" data-i="${k}" aria-label="${E(dt(h[0].ts)+', '+h.map(q=>q.name).join(', '))}"><b>${j+1}</b>${pgPrint(h)}</button>`:`<span class="${td}${k>t?' fu':''}">${j+1}</span>`}).join('')}</div>`};
/** Tabulka srovnání: [[název, teď, dřív, formát]]. */
const pgCmp=(L,head)=>`<div class="pgcmp${head?'':' one'}">${head?`<div class="h"><span></span><small>${E(head[0])}</small><small>${E(head[1])}</small></div>`:''}${L.map(([n,a,b,g=nb])=>`<div><span>${n}</span><b>${g(a)}</b>${head?`<small>${b==null?'':g(b)}</small>`:''}</div>`).join('')}</div>`;
const pgTot=(a,b)=>[['Workouts',a.n,b?.n],['Time',a.d,b?.d,s=>s?mins(s):'0 min'],['Sets',a.s,b?.s],['Volume',a.v,b?.v,pgKg]],pgKg=v=>v>=1e6?nb(v/1000)+' t':v>=1e5?f(v/1000,1)+' t':nb(v)+' kg';
const pgWkRow=h=>row(h.name||'Workout',{a:Z.wk?'pgwk':'',i:h.id,s:`${fmt(h.ts,{weekday:'short',day:'numeric',month:'short'})}, ${mins(h.dur||0)}`,v:DRAW.tally(strokes(h.items),12,{pitch:4,gap:4})});
function pgCal(){const p=S.pg;if(!S.hist.length)return pgEmpty();const st=pgStreak(),line=st.now>1?`${st.now} weeks in a row${st.best>st.now?`, longest ${st.best}`:''}`:st.best>1?`Longest run ${st.best} weeks`:'';
 const nav=(t,a,prev,next)=>`<div class="pgnav"><button data-a="pgmv" data-i="-1" aria-label="Previous" ${prev?'':'disabled'}>${ic('chevron.left',18)}</button><button class="t17" data-a="${a}">${E(t)}${ic(p.yr?'chevron.up':'chevron.down',14)}</button><button data-a="pgmv" data-i="1" aria-label="Next" ${next?'':'disabled'}>${ic('chevron.right',18)}</button></div>`,t0=S.hist[0].ts,now=new Date();
 if(p.yr){const y=now.getFullYear()+p.y,H=pgIn(+pgYM(y,0),+pgYM(y+1,0)),T=pgSum(H),D=new Set(H.map(h=>pgDay(h.ts))).size;
  return nav(''+y,'pgyr',new Date(t0).getFullYear()<y,p.y<0)+`<p class="pgline">${pl(D,'day')} trained${line&&!p.y?', '+line:''}</p><section class="card pgyear">${Array.from({length:12},(_,m)=>{const L=H.filter(h=>new Date(h.ts).getMonth()==m),fu=+pgYM(y,m)>Date.now();return`<button data-a="pgmo" data-i="${m-now.getMonth()+p.y*12}" ${fu?'disabled':''} aria-label="${fmt(pgYM(y,m),{month:'long'})}, ${pl(L.length,'workout')}"><span><b>${fmt(pgYM(y,m),{month:'short'}).slice(0,3)}</b><small>${L.length||''}</small></span>${pgGrid(pgYM(y,m),L,1)}</button>`}).join('')}</section>`+card(pgCmp(pgTot(T)),'pgtb')}
 const M=pgMon(p.m),T=pgSum(M.H),P=pgSum(M.P);
 return nav(fmt(M.a,{month:'long',year:'numeric'}),'pgyr',+M.a>t0,p.m<0)+`<section class="card pgmonth">${pgGrid(M.a,M.H)}</section>${line&&!p.m?`<p class="pgline">${line}</p>`:''}`+card(pgCmp(pgTot(T,P),[p.m?fmt(M.a,{month:'long'}):'So far',M.part]),'pgtb')+(M.H.length?card(M.H.toReversed().map(pgWkRow).join(''))+`<button class="pgmore" data-a="pgrep" data-i="${key(M.a).slice(0,7)}">${fmt(M.a,{month:'long'})} report</button>`:'')}
Z.cal=()=>head('Calendar')+pgCal();
Object.assign(A,{
 pgmv(i){const k=S.pg.yr?'y':'m';S.pg[k]=Math.min(0,S.pg[k]+ +i);draw()},pgmo(i){S.pg.m=+i;S.pg.yr=0;draw()},
 pgyr(){const p=S.pg,n=new Date();if(!p.yr)p.y=pgYM(n.getFullYear(),n.getMonth()+p.m).getFullYear()-n.getFullYear();p.yr=+!p.yr;draw()},
 pgwk(i){if(Z.wk)push('wk',{i})},pgrep:k=>push('pgrep',{k}),
 pgday(k,el){const L=S.hist.filter(h=>key(h.ts)==k),go=h=>Z.wk?push('wk',{i:h.id}):toast(h.name);return L.length==1?go(L[0]):menu(el,L.map(h=>[`${hm(h.ts)} ${h.name}`,()=>go(h)]),dt(L[0].ts))}});

// ---------- cviky ----------
let pgQ='';
const pgSorts=[['recent','Recent'],['name','Name'],['progress','Progress'],['count','Most used']];
const pgExList=()=>{const I=index(),L=S.ex.filter(x=>!x.arch||I.has(x.id)).map(x=>({x,q:I.get(x.id)||[]})),t=q=>q.q.at(-1)?.ts||0,s=S.pg.sort;
 return L.sort(s=='name'?(a,b)=>nz(a.x.name)<nz(b.x.name)?-1:1:s=='progress'?(a,b)=>(pgTrend(b.x)??-1e9)-(pgTrend(a.x)??-1e9)||t(b)-t(a):s=='count'?(a,b)=>b.q.length-a.q.length||t(b)-t(a):(a,b)=>t(b)-t(a))};
/** Nejlepší série posledního tréninku. */
const pgTop=(x,l)=>{const s=l.sets.filter(work).reduce((a,b)=>!a||(e1(x,b,l.ts)-e1(x,a,l.ts)||(b.r||0)-(a.r||0))>0?b:a,null);return s?stx(x,s):''};
function pgExs(){if(!S.ex.length)return pgEmpty();const L=pgExList(),q=nz(pgQ);
 return`<label class="pgsearch">${ic('magnifyingglass',18)}<input id="pgq" data-on="pgq" value="${E(pgQ)}" placeholder="Search ${pl(S.ex.length,'exercise')}" aria-label="Search exercises" autocomplete="off" enterkeyhint="done"></label>${pgTabs(pgSorts,S.pg.sort,'pgsort').replace('pgtabs','pgtabs sm')}<section class="card" id="pgex">${L.map(({x,q:h})=>{const l=h.at(-1),hide=q&&!pgHitQ(x,q);return`<button class="row pger" data-a="pgex" data-i="${x.id}" data-q="${E(nz(x.name+' '+grp(x.p)))}" ${hide?'hidden':''}><span class="rt"><span>${E(x.name)}</span><small>${l?`${pgTop(x,l)}, ${dt(l.ts)}`:'No sets yet'}</small></span>${l?`<span class="pgsp">${spark(pgBest(x,12),{w:64,h:24})}<b>${s_(x,h)}</b></span>`:''}${ic('chevron.right',16)}</button>`}).join('')}</section><p class="note" id="pgnone" ${q&&!L.some(l=>pgHitQ(l.x,q))?'':'hidden'}>Nothing found.</p>`+note('Lines are the estimated max of the last 12 sessions with reps left added, percent is the change over about 5 weeks. Records count only reps you did.')}
const pgHitQ=(x,q)=>q.split(/\s+/).every(w=>nz(x.name+' '+grp(x.p)).includes(w)),s_=(x,h)=>S.pg.sort=='count'?h.length+'×':pgTr(pgTrend(x));
ON.pgq=el=>{pgQ=el.value;const W=nz(pgQ).split(/\s+/);let n=0;for(const b of $('pgex').children){const on=W.every(w=>b.dataset.q.includes(w));b.hidden=!on;n+=on}$('pgnone').hidden=!!n};
A.pgsort=i=>{S.pg.sort=i;draw()};

// ---------- statistiky ----------
const PGP=[[0,'12 weeks'],[1,'Year'],[2,'All']];
/** Období p: {from, H, P předchozí stejně dlouhé|null, B sloupce [{t, H}], lab popisky krajů, u jednotka sloupce, w počet týdnů}. */
const pgPer=p=>memo('pgper'+p,()=>{const n=new Date(),t=Date.now(),first=S.hist[0]?.ts||t,ym=d=>d.getFullYear()*12+d.getMonth();let from,B,ix,u,P=null;
 if(p==0){const k=addD(monday(tk()),-77),w=pgWn(+kd(k));from=+new Date(+kd(k)-12*36e5);from=+new Date(new Date(from).setHours(0,0,0,0));B=Array.from({length:12},(_,i)=>({t:+kd(addD(k,i*7)),H:[]}));ix=h=>pgWn(h.ts)-w;u='week';const s=new Date(from);s.setDate(s.getDate()-84);const e=new Date(t);e.setDate(e.getDate()-84);P=pgIn(+s,+e)}
 else if(p==1){const a=pgYM(n.getFullYear(),n.getMonth()-11);from=+a;B=Array.from({length:12},(_,i)=>({t:+pgYM(a.getFullYear(),a.getMonth()+i),H:[]}));ix=h=>ym(new Date(h.ts))-ym(a);u='month';const e=new Date(t);e.setFullYear(e.getFullYear()-1);P=pgIn(+pgYM(a.getFullYear()-1,a.getMonth()),+e)}
 else{const a=new Date(first),m=ym(n)-ym(a)+1,g=m<=24?1:m<=72?3:12,m0=Math.floor(ym(a)/g)*g,c=Math.floor(ym(n)/g)-m0/g+1;from=+pgYM(0,m0);B=Array.from({length:c},(_,i)=>({t:+new Date(Math.floor((m0+i*g)/12),(m0+i*g)%12,1),H:[]}));from=B[0].t;ix=h=>Math.floor((ym(new Date(h.ts))-m0)/g);u=g==1?'month':g==3?'quarter':'year'}
 const H=pgIn(from,t+DAY);for(const h of H)B[ix(h)]?.H.push(h);
 return{from,H,P:P?.length?P:null,B,u,w:Math.max(1,(t-Math.max(from,first))/PGW7),pw:p==0?12:52}});
const pgLab=(q,t)=>q.u=='week'?fmt(t,{day:'numeric',month:'short'}):q.u=='month'?fmt(t,{month:'short',...(q.B.length>12?{year:'2-digit'}:{})}):q.u=='quarter'?'Q'+(Math.floor(new Date(t).getMonth()/3)+1)+' '+fmt(t,{year:'2-digit'}):''+new Date(t).getFullYear();
/** Sloupce tenkých čar, poslední neúplné období šedě. */
const pgBars=(V,W=170,H=40)=>{const mx=Math.max(...V,1e-9),p=(W-4)/Math.max(1,V.length-1),w=clamp(p*.42,1.5,5);return`<svg class="d" width="${W}" height="${H}" aria-hidden="true">${V.map((v,i)=>pgS1(w/2+i*(W-w)/Math.max(1,V.length-1),H,v?Math.max(2.5,v/mx*H):2,!v?'p':i==V.length-1?'m':'k',+w.toFixed(1))).join('')}</svg>`};
const PGMET=[['n','Workouts',h=>1,x=>nb(x)],['s','Sets',h=>pgOne(h).s,x=>nb(x)],['v','Volume',h=>pgOne(h).v,x=>pgKg(x)],['d','Time',h=>h.dur||0,x=>x?mins(x):'0 min']];
const pgPct=(a,b)=>b?pgP(r((a/b-1)*100))+'%':'';
/** Rekordy od času t, stejné jako v detailu cviku (records()): jen odcvičená opakování, první trénink cviku se nepočítá. Od cviku a tréninku nejvýš jeden, nejcennější podle PGRK. [{x, ts, k druh, v, was, s série, h}], nejnovější první. */
const PGRK={wr:['e','w'],bw:['w','r'],as:['a','r']},pgRecs=t=>memo('pgrec'+t,()=>{const o=[];for(let i=S.hist.length-1;i>=0;i--){const h=S.hist[i];if(h.ts<t)break;const L=records(h).list,M=new Map;for(const q of L){const x=X(q.ex),R=PGRK[x.type],n=R?R.indexOf(q.k):-1,z=M.get(q.ex);if(n>=0&&x.name!=DEL.name&&(!z||n<R.indexOf(z.k)))M.set(q.ex,q)}for(const q of M.values())o.push({x:X(q.ex),ts:h.ts,k:q.k,v:q.v,was:q.was,s:h.items[q.i].sets[q.j],h})}return o});
const pgRecRow=q=>row(q.x.name,{a:Z.exd?'pgex':'',i:q.x.id,s:`${stx(q.x,q.s)}, ${dt(q.ts)}`,v:q.k=='e'?pgTr((q.v/q.was-1)*100):q.k=='r'?'+'+pl(q.v-q.was,'rep'):(q.k=='a'?'−':'+')+f(q.v-q.was)+' kg'});
/** Podíl svalových skupin na sériích: [[skupina, teď 0..1, dřív|null, série]]. */
const pgCnt=H=>{const c=new Map,o={};for(const h of H)for(const i of h.items){let n=0;for(const s of i.sets)if(work(s))n++;c.set(i.ex,(c.get(i.ex)||0)+n)}for(const[id,n]of c){const x=X(id);if(!reps(x)&&x.type!='dur'&&x.type!='dw'&&x.type!='wd')continue;const C=co(x);for(const m in C)o[m]=(o[m]||0)+n*C[m]}return o};
const pgSplit=(H,P)=>{const a=pgCnt(H),b=P&&pgCnt(P),A=sumBy(MU,m=>a[m]),B=b?sumBy(MU,m=>b[m]):0;return MU.map(m=>[m,A?(a[m]||0)/A:0,B?(b[m]||0)/B:null,a[m]||0]).filter(q=>q[1]||q[2]).sort((x,y)=>y[1]-x[1])};
const pgSplitH=L=>{const mx=Math.max(...L.flatMap(q=>[q[1],q[2]||0]),.01);return L.map(([m,a,b])=>`<button class="pgsr" data-a="pgm" data-i="${m}"><span>${m}</span>${bar(a/mx,b!=null?{tick:b/mx}:{})}<b>${r(a*100)}%</b></button>`).join('')};
const pgFreq=H=>{const c={};for(const h of H)for(const i of new Set(h.items.map(i=>i.ex)))c[i]=(c[i]||0)+1;return Object.entries(c).map(([i,n])=>[X(i),n]).filter(q=>q[0].name!=DEL.name).sort((a,b)=>b[1]-a[1])};
const pgTopEx=(H,n=5)=>{const L=pgFreq(H).slice(0,n);return L.map(([x,c])=>`<button class="pgsr" data-a="pgex" data-i="${x.id}"><span>${E(x.name)}</span>${bar(c/L[0][1])}<b>${c}×</b></button>`).join('')};
/** Tlak, tah, nohy: série týdně podle hlavního svalu. */
const pgPPL=(H,w)=>{const o={push:0,pull:0,legs:0};for(const h of H)for(const i of h.items){const p=pgPat(X(i.ex));if(p in o)o[p]+=i.sets.filter(work).length}return Object.entries(o).map(([k,n])=>[k,n/w])};
const pgPPLd=L=>{const W=350,c=W/3,mx=Math.max(1,...L.map(q=>Math.ceil(q[1]))),p=Math.min(6,(c-18)/Math.max(1,mx-1));return pgSvg(W,62,L.map(([k,v],j)=>{let s='';const n=pgH(v),x=j*c+1;for(let i=0;i<Math.ceil(n);i++)s+=pgS1(x+i*p,28,n-i>=1?28:14,'k');return s+pgT(x-1,46,k[0].toUpperCase()+k.slice(1),'start','big')+pgT(x-1,61,`${f(n)} a week`,'start')}).join(''))};
/** Úsilí a tempo: {rir průměr, f podíl do selhání, n série s RIR, tps sekundy na sérii}. */
const pgEff=H=>{let a=0,n=0,z=0,d=0,s=0;for(const h of H){const k=hsets(h);if(k&&h.dur){d+=h.dur;s+=k}for(const i of h.items)for(const q of i.sets)if(work(q)&&(q.rir!=null||q.t=='F')){n++;const v=q.t=='F'?0:q.rir;a+=v;z+=v==0}}return{rir:n?a/n:null,f:n?z/n:null,n,tps:s?d/s:null}};
/** Rekordy na časové ose: čárka = rekord, spodní řada = dny s tréninkem. */
const pgLine=(R,H,a,b)=>{const W=350,Y=t=>1.5+clamp((t-a)/Math.max(1,b-a),0,1)*(W-3);let on='',off='';for(const h of H)off+=`M${f(Y(h.ts),1)} 34v4`;for(const q of R)on+=`M${f(Y(q.ts),1)} 4v24`;return`<svg class="pgtl" viewBox="0 0 ${W} 40" aria-hidden="true"><path class="o" d="${off}"/><path d="${on}"/></svg>`};
Z.gstat=()=>{if(!S.hist.length)return head('Statistics')+pgEmpty();const p=S.pg.p||0,q=pgPer(p),R=pgRecs(q.from),L=pgSplit(q.H,q.P),e=pgEff(q.H),st=pgStreak(),axis=`<div class="pgax"><span>${pgLab(q,q.B[0].t)}</span><span>${pgLab(q,q.B.at(-1).t)}</span></div>`,T=pgSum(q.H),P=q.P&&pgSum(q.P);
 return head('Statistics')+pgTabs(PGP,p,'pgp').replace('pgtabs','pgtabs top2')+card(PGMET.map(([k,n,g,fm])=>`<button class="pgmet" data-a="pgme" data-i="${k}"><span class="g1"><small>${n}</small><b class="t20">${fm(T[k])}</b><small>${[k=='n'?`${f(T.n/q.w,1)} a week`:`${fm(T[k]/Math.max(1,T.n))} a workout`,P?pgPct(T[k],P[k]):''].filter(Boolean).join(', ')}</small></span><span>${pgBars(q.B.map(b=>sumBy(b.H,g)))}</span></button>`).join('')+`<div class="pgmax">${axis}</div>`)
 +(q.P?`<p class="pgline">Percent compares with the ${p?'year':'12 weeks'} before.</p>`:'')
 +sec('Push, pull, legs')+card(pgPPLd(pgPPL(q.H,q.w)),'p')
 +(L.length?sec('Muscles')+card(pgSplitH(o_(L))+(L.length>8?`<button class="pgmore in" data-a="pgx">${S.pg.all?'Fewer groups':'All groups'}</button>`:'')+(q.P?'<small class="pgnote">Share of sets, the tick is the period before.</small>':''),'pgls'):'')
 +sec('Records',R.length?`<b>${nb(R.length)}</b>`:'')+(R.length?card((R.length>120?pgBars(q.B.map((b,i)=>R.filter(z=>z.ts>=b.t&&z.ts<(q.B[i+1]?.t||1/0)).length),350,36).replace('<svg class="d"','<svg class="d pgw" viewBox="0 0 350 36"'):pgLine(R,q.H,q.from,Date.now()))+axis,'p')+card(R.slice(0,topv()?.rec?60:5).map(pgRecRow).join('')+(R.length>5&&!topv()?.rec?`<button class="pgmore in" data-a="pgrc">${nb(R.length-5)} more</button>`:'')):note('No new best in this period.'))
 +sec('Most used')+card(pgTopEx(q.H),'pgls nm')
 +sec('Effort and pace')+card(pgCmp([...(e.n?[['Reps left',e.rir,null,v=>f(v,1)],['Sets to failure',e.f,null,v=>r(v*100)+'%']]:[]),...(e.tps?[['Time per set',e.tps,null,v=>hms(v)]]:[]),['Weeks in a row',st.now],['Longest run',st.best,null,v=>pl(v,'week')]]),'pgtb')
 +row(fmt(pgYM(new Date().getFullYear(),new Date().getMonth()-1),{month:'long'})+' report',{a:'pgrep',i:key(pgYM(new Date().getFullYear(),new Date().getMonth()-1)).slice(0,7),ch:1,c:'pgcard'})};
const o_=L=>S.pg.all?L:L.slice(0,8);
/** Jedna statistika přes celou šířku s ukazatelem pod prstem. */
Z.pgmet=o=>{const m=PGMET.find(q=>q[0]==o.i)||PGMET[0],q=pgPer(S.pg.p||0),V=q.B.map(b=>sumBy(b.H,m[2])),done=V.slice(Math.max(0,q.B.findIndex(b=>b.H.length)),-1),T=pgSum(q.H)[m[0]];
 return head(m[1])+pgTabs(PGP,S.pg.p||0,'pgp').replace('pgtabs','pgtabs top2')+card(`<div class="n36">${m[3](T)}</div>`+chart(q.B.map((b,i)=>[b.t,V[i]]),{fm:m[3],h:180,none:'The line appears after the second '+q.u+'.'}),'p')+card(pgCmp([['Average '+q.u,avg(done.length?done:V),null,m[3]],['Best '+q.u,Math.max(...V),null,m[3]]]),'pgtb')+card(q.B.map((b,i)=>[b,V[i]]).toReversed().slice(0,24).map(([b,v])=>`<div class="pgsr"><span>${pgLab(q,b.t)}</span>${bar(v/Math.max(...V,1e-9))}<b>${m[3](v)}</b></div>`).join(''),'pgls wide')};
// ---------- měsíční přehled ----------
Z.pgrep=o=>{const[y,m]=o.k.split('-').map(Number),a=pgYM(y,m-1),n=new Date(),i=(y-n.getFullYear())*12+m-1-n.getMonth(),M=pgMon(i),T=pgSum(M.H),t=fmt(a,{month:'long',year:'numeric'}),nav=NV?hb('square.and.arrow.up','pgshare',o.k,'Share'):'';if(!M.H.length)return head(t)+empty('No workout in this month');
 const R=pgRecs(+M.a).filter(q=>q.ts<+M.b),mm=pgCnt(M.H),days=Math.max(7,(Math.min(+M.b,Date.now())-Math.max(+M.a,S.hist[0].ts))/DAY),g=m=>(mm[m]||0)/days*7;
 return head(t,{r:nav})+`<section class="card pgmonth">${pgGrid(M.a,M.H)}</section>`+card(pgCmp(pgTot(T,pgSum(M.P)),[i?fmt(M.a,{month:'long'}):'So far',M.part]),'pgtb')+sec('Muscles',`<small>sets a week</small>`)+`<section class="card pgwk" style="padding-block:12px 4px">${pgFig(g,220)}</section>`+(R.length?sec('Records',`<b>${R.length}</b>`)+card(R.slice(0,o.rec?60:5).map(pgRecRow).join('')+(R.length>5&&!o.rec?`<button class="pgmore in" data-a="pgrc">${R.length-5} more</button>`:'')):'')+sec('Most used')+card(pgTopEx(M.H),'pgls nm')};
const pgText=k=>{const[y,m]=k.split('-').map(Number),n=new Date(),M=pgMon((y-n.getFullYear())*12+m-1-n.getMonth()),T=pgSum(M.H),R=pgRecs(+M.a).filter(q=>q.ts<+M.b);return[fmt(M.a,{month:'long',year:'numeric'}),'',...pgTot(T).map(([a,v,,g=nb])=>a+': '+g(v)),...(R.length?['','Records',...R.map(q=>`${q.x.name} ${stx(q.x,q.s)}, ${dt(q.ts)}`)]:[]),'','Most used',...pgFreq(M.H).slice(0,5).map(([x,c])=>`${x.name} ${c}×`)].join('\n')};
Object.assign(A,{pgp(i){S.pg.p=+i;draw()},pgme:i=>push('pgmet',{i}),pgrc(){topv().rec=1;draw()},pgshare:k=>nat('share',{name:`NYX ${k}.txt`,text:pgText(k)}).catch(()=>toast('Sharing did not work'))});
