'use strict';
// Forma, převody uložených dat ze starších verzí. Uživatelova data se nesmí ztratit.
// Každý převod pozná, co už je převedené, a nechá to být. Stav bez čísla verze tak projde všemi a nepřijde o nic.

/** Projde seznam a přeskočí, co není objekt. */
const mgEach=(a,g)=>{if(Array.isArray(a))a.forEach(x=>{if(x&&typeof x=='object')g(x)})};
/** 2 -> 3: česká verze náhledu, anglické názvy a jednotlivé svaly. */
MIG.push([3,S=>{
 const M={'Hrudník':[PS],'Přední delty':[FD],'Boční delty':[SD],'Zadní delty':[RD],Lats:[LD],'Horní záda':[MT,RH],Biceps:[BL,BS],Triceps:TR,'Předloktí':[BD],'Kvadricepsy':QU,'Hamstringy':HA,'Hýždě':[GM],'Adduktory':[AM],'Lýtka':['Gastrocnemius','Soleus'],'Břicho':['Rectus abdominis'],'Spodní záda':[ER]},
 T={'Přítahy na stroji':'Machine row','Stahování kladky':'Lat pulldown','Upažování na kladce':'Cable lateral raise','Triceps na kladce':'Triceps pushdown','Bicepsový zdvih':'Dumbbell curl','Hack dřep':'Hack squat','Rumunský mrtvý tah':'Romanian deadlift','Předkopávání':'Leg extension','Výpony':'Calf raise','Bench press':'Bench press','Pec deck':'Pec deck'},
 F={'Kuřecí prsa':'Chicken breast','Rýže vařená':'Cooked rice',Tvaroh:'Quark','Ovesné vločky':'Oats','Banán':'Banana','Proteinová tyčinka':'Protein bar'};
 // Sval už může být anglicky, jako celá skupina i jako jednotlivá hlava.
 const mu=a=>[a].flat().flatMap(m=>M[m]||MG[m]||(GR[m]?[m]:[])),cv=x=>{if(Array.isArray(x.p))return;const t=T[x.name];if(t){const g=guess(t);x.name=t;x.p=[...g[1]];x.s=[...g[2]]}else{x.p=mu(x.p);x.s=[...new Set(mu(x.s))].filter(m=>!x.p.includes(m))}};
 mgEach([...S.ex,S.xd],cv);mgEach(S.foods,x=>{if(Array.isArray(x))x[0]=F[x[0]]||x[0]});S.stk=[]}]);
/** 3 -> 4: deník po dnech. Jídlo, ke kterému potravina chybí, zůstane s gramy a neznámými hodnotami. */
MIG.push([4,S=>{const o=S.foods,k=key(Date.now()),L=(S.meals||[]).filter(Boolean).map(m=>{const x=Array.isArray(o[m.i])?o[m.i]:['Unknown food'];return{n:x[0],v:x.slice(1),g:m.g,m:0}});
 if(L.length)S.log[k]=[...(S.log[k]||[]),...L];S.foods=o.map(x=>Array.isArray(x)?{n:x[0],v:x.slice(1)}:x);delete S.meals;S.stk=[]}]);
/** 4 -> 5: osm živin místo čtyř, čas série ve vlastním poli, id vlastních potravin a uložených jídel. */
MIG.push([5,S=>{
 const v8=e=>{if(Array.isArray(e.v))while(e.v.length<8)e.v.push(null)},T=new Set(),fix=I=>mgEach(I,i=>{if(T.has(i.ex))mgEach(i.sets,s=>{if(s.s==null&&s.r!=null){s.s=s.r;delete s.r}if(s.pr!=null){s.ps=s.pr;delete s.pr}})});
 mgEach(S.ex,x=>{if(x.type=='dur')T.add(x.id)});Object.values(S.log).forEach(d=>mgEach(d,v8));mgEach(S.foods,x=>{v8(x);x.id??='m:'+uid()});mgEach(S.sav,q=>{q.id??=uid();mgEach(q.it,v8)});
 mgEach(S.hist,h=>fix(h.items));mgEach(S.rout,q=>fix(q.items));mgEach([S.act],q=>fix(q.items));
 S.stk=[];for(const k of['lay','lf','mn','sm','fx','ox','cal','yr','fe','nf','ph','sv','d','fd','fin','xd'])delete S[k]}]);
