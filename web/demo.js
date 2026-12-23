'use strict';
// Forma, ukázková data pro náhled v prohlížeči a pro průchod v simulátoru (-demo). V telefonu se nepoužijí.
function demo(){
 let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647,x=(name,eq,type='wr')=>{const q=guess(name)||[0,[],[]],o={id:uid(),name,p:[...q[1]],s:[...q[2]],eq,type,step:EQ[eq][1],img:''};S.ex.push(o);return o.id};
 const a=x('Bench press','osa'),b=x('Machine row','str'),c=x('Lat pulldown','kla'),d=x('Cable lateral raise','kla'),e=x('Triceps pushdown','kla'),g=x('Dumbbell curl','jed'),h=x('Hack squat','str'),i=x('Romanian deadlift','osa'),j=x('Leg extension','str'),k=x('Calf raise','str'),l=x('Pec deck','str');
 const base={[a]:70,[b]:60,[c]:60,[d]:10,[e]:25,[g]:14,[h]:90,[i]:80,[j]:55,[k]:80,[l]:55},it=(ex,n=2,lo=5,hi=8,rest=150)=>({ex,lo,hi,rest,note:'',ss:0,sets:Array.from({length:n},()=>({t:'N'}))}),wu=q=>(q.sets.unshift({t:'W'}),q);
 const F=uid();S.fold=[{id:F,name:'Upper / Lower'}];const R=(name,items)=>{const o={id:uid(),fold:F,name,note:'',items};S.rout.push(o);return o};
 const U1=R('Upper A',[wu(it(a)),it(b),it(d,2,8,12,90),it(e),it(g)]),L1=R('Lower A',[wu(it(h)),it(i),it(k,2,6,10,90)]),U2=R('Upper B',[it(c),it(l),it(b),it(d,2,8,12,90),it(e),it(g)]),L2=R('Lower B',[it(i),it(j),it(h),it(k,2,6,10,90)]);
 U1.items[3].ss=1;
 const t0=new Date();t0.setHours(17,20,0,0);for(let n=70;n>=1;n--){const T0=new Date(t0);T0.setDate(T0.getDate()-n);const t=+T0,q={1:U1,2:L1,4:U2,5:L2}[T0.getDay()];if(!q||rnd()<.07)continue;MEM.clear();
  S.hist.push({id:uid(),ts:t,dur:2900+r(rnd()*900),name:q.name,rid:q.id,note:'',items:q.items.map(z=>{const G=goal(z),bad=z.ex==g&&n<34,ok=!bad&&rnd()<.88;let k=0;return{ex:z.ex,ss:z.ss,note:'',sets:z.sets.map(s=>{if(s.t=='W')return{t:'W',w:base[z.ex]*.6,r:8,rir:null};const T=G.s[k]||{w:base[z.ex],r:z.lo+1},rr=clamp(ok||!G.s.length?T.r-(k&&rnd()<.12?1:0):T.r-1,z.lo,z.hi);k++;return{t:'N',w:bad&&S.hist.length?18:T.w,r:bad?z.lo+1:rr,rir:rnd()<.5?0:1}})}})})}
 for(let n=35;n>=1;n--){const q=addD(tk(),-n),t=+kd(q)-5*36e5;S.days[q]=[r(2720+rnd()*320),r(118+rnd()*26),r(330+rnd()*40),r(78+rnd()*18)];if(n%3==1)S.wt.push([t,r((77.4-n*.03+(rnd()-.5)*.5)*10)/10])}
 // Hodnoty podle foods.js: [název, 8 živin, id, porce]
 const Q={oat:['Ovesné vločky',[348,13.2,53.3,6.7,11,0.74,1.3,0],'b:C133000'],milk:['Mléko polotučné 1,5 %',[44,3.5,3.9,1.5,0,3.9,1,0.09],'b:M111200',['glass',250]],ban:['Banán',[79,1.3,15.9,0.4,2,13.9,0.07,0],'b:F503100',['piece',120]],chk:['Kuřecí prsa, opečená na pánvi',[137,30.8,0,1.6,0,0,0.36,0.15],'b:V416182'],rice:['Rýže bílá, vařená',[117,3.3,24.8,0.35,0.61,0.1,0.04,0.02],'b:C352032'],oil:['Olivový olej',[899,0,0,99.9,0,0,12,0],'b:Q120000',['tbsp',14]],beef:['Hovězí mleté maso, opečené na pánvi',[303,26.6,0,21.9,0,0,9.9,0.15],'b:U010182'],pas:['Těstoviny, vařené',[146,5.4,28.7,0.7,1.5,0.84,0.1,0],'b:E401032'],moz:['Mozzarella',[259,17.1,0,21,0,0,14.3,0.47],'b:M032100',['ball',125]],quark:['Tvaroh odtučněný',[66,11.8,3.7,0.18,0,3.7,0.11,0.08],'b:M713100'],alm:['Mandle',[544,22.3,3.9,46.6,10,3.6,4,0.01],'b:H210100',['handful',30]]};
 const en=(q,g,m)=>({n:Q[q][0],v:[...Q[q][1]],id:Q[q][2],u:Q[q][3],g,m,t:Date.now()});
 S.log[addD(tk(),-1)]=[en('oat',100,0),en('milk',250,0),en('ban',120,0),en('chk',200,1),en('rice',350,1),en('oil',10,1),en('beef',150,2),en('pas',300,2),en('moz',60,2),en('quark',250,3),en('alm',30,3)];
 S.log[tk()]=[en('oat',80,0),en('milk',200,0),en('ban',120,0),en('chk',180,1),en('rice',250,1)];
 Object.assign(S,{gc:340,gf:80});for(let n=24;n;n--)S.dx[addD(tk(),-n)]={on:n==13?0:2600,ot:2800,su:{...(n%9?{demoC:1}:{}),...(n%4?{demoD:1}:{})}};
 S.sup=[{id:'demoC',n:'Creatine',d:'5 g'},{id:'demoD',n:'Vitamin D',d:'2000 IU'}];S.dx[tk()]={w:1000,su:{demoC:Date.now()}};if(typeof demoMe=='function')demoMe();MEM.clear()}
