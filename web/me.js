'use strict';
// Forma, záložka About me: váha, míry, fotky, připomínky, data a zálohy, rozpoznávání z fotky, první spuštění, o aplikaci.
// Ostatní moduly můžou volat: setWeight(kg, ts), wtTrend(), wtRate(), meShare(název, text), A.copy() (celá záloha).

defs({steps:{},rem:[]});
defMe({gw:0,wr:91,own:[],st:0,hello:0});

// ---------- společné ----------
/** Skupina řádků s malým nadpisem. */
const mgr=(t,rows)=>`<h2 class="me-g">${E(t)}</h2>`+card(rows.filter(Boolean).join(''));
/** Text z pole na číslo: prázdné = null, nesmysl = NaN. Bere čárku i tečku. */
const mval=t=>{t=String(t??'').replace(/\s/g,'').replace(',','.');return t===''?null:/^\d*\.?\d+$|^\d+\.$/.test(t)?+t:NaN};
/** Povolené rozsahy: název, od, do, jednotka. */
const MV={age:['Age',10,100,'yrs'],h:['Height',100,230,'cm'],years:['Training for',0,70,'yrs'],sleep:['Sleep',2,16,'h'],gw:['Goal weight',30,300,'kg'],kg:['Weight',30,300,'kg']};
/** Kilogramy vždy na jedno desetinné místo, ať čísla pod sebou sedí. */
const k1=v=>v?(+v).toFixed(1):'–';
const mok=(k,v)=>v!=null&&v>=MV[k][1]&&v<=MV[k][2],mbad=k=>toast(`${MV[k][0]} is ${MV[k][1]} to ${MV[k][2]} ${MV[k][3]}`);
/** Řádek s kontrolovaným číslem profilu. Ukládá se při psaní, jen když je v rozsahu; při odchodu z pole se nesmysl vrátí zpět. */
const mfld=(k,o={})=>`<label class="row fld"><span class="rt"><span>${E(o.t||MV[k][0])}</span></span><input class="num" id="me-${k}" data-on="mnum" data-ch="mnumx" data-mk="${k}" inputmode="decimal" enterkeyhint="done" autocomplete="off" aria-label="${E(MV[k][0])}" placeholder="–" value="${f(S.me[k]||null,1)}"><small class="u">${S.me[k]==1&&MV[k][3]=='yrs'?'yr':MV[k][3]}</small></label>`;
ON.mnum=t=>{const k=t.dataset.mk,v=mval(t.value);if(v===null||v===0)S.me[k]=0;else if(mok(k,v))S.me[k]=v;else return;MEM.clear();save();if(k=='gw'){gwSync();wgoalLive()}};
ON.mnumx=t=>{const k=t.dataset.mk,v=mval(t.value);if(v&&!mok(k,v)||Number.isNaN(v)){mbad(k);t.value=f(S.me[k]||null,1)}};
/** Datum a čas jako text, pod ním neviditelné systémové pole. on = funkce z ON. */
const mdate=(ts,on,time=1)=>`<label class="me-date"><span>${mdt(ts,time)}</span><input type="${time?'datetime-local':'date'}" data-on="${on}" aria-label="Date${time?' and time':''}" max="${key(Date.now())+(time?'T23:59':'')}" value="${time?key(ts||Date.now())+'T'+hm(ts||Date.now()):key(ts||Date.now())}"></label>`;
const mdt=(ts,time=1)=>dayName(key(ts||Date.now()))+(time?', '+hm(ts||Date.now()):'');
/** Hodnota pole s datem na čas, nikdy do budoucnosti. */
const mts=(v,old)=>{const t=v.length<11?+new Date(+kd(v)):+new Date(v);return Number.isNaN(t)?old:Math.min(t,Date.now())};
document.addEventListener('click',e=>{const i=e.target.closest?.('.me-date input');if(i&&!NV)try{i.showPicker()}catch{}});
/** Uloží nebo pošle textový soubor. V aplikaci systémové sdílení, v prohlížeči stažení. */
const meShare=async(name,text)=>{if(NV)return nat('share',{name,text}).catch(e=>toast(err(e)));const a=document.createElement('a'),u=URL.createObjectURL(new Blob([text],{type:/json$/.test(name)?'application/json':'text/csv'}));a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5e3);toast('Saved '+name)};
const csv=a=>a.map(q=>q.map(x=>'"'+String(x??'').replace(/"/g,'""')+'"').join(',')).join('\n')+'\n';
A.mego=i=>typeof Z[i]=='function'?push(i):toast('Not available yet');
/** Podržení tlačítka s data-rep opakuje jeho akci. */
let MR=null;const mrs=()=>{if(MR){clearTimeout(MR.t);if(MR.n)noClick=1;MR=null}};
document.addEventListener('pointerdown',e=>{const b=e.target.closest?.('[data-rep]');if(!b||e.button)return;const q=MR={n:0},go=()=>{if(MR!=q)return;q.n++;A[b.dataset.a](b.dataset.i,b);q.t=setTimeout(go,q.n>12?35:85)};q.t=setTimeout(go,420)});
document.addEventListener('pointerup',mrs,true);document.addEventListener('pointercancel',mrs,true);

// ---------- záložka ----------
const ago=t=>{const s=(Date.now()-t)/1e3;return s<90?'just now':s<5400?r(s/60)+' min ago':s<DAY/1e3?r(s/3600)+' h ago':r(s/86400)<2?'yesterday':r(s/86400)<60?r(s/86400)+' days ago':dt(t)};
const wsig=v=>(v>0?'+':v<0?'−':'')+f(Math.abs(v),1);
const mweek=()=>{const v=wtRate();return v==null?'':Math.abs(v)<.05?'Steady':`${wsig(v)} kg a week`};
/** Profilovka a jméno. Bez fotky klepnutí rovnou vybírá, s fotkou nabídne změnu. */
const mProf=()=>{const m=S.me,p=m.pic&&imgUrl(m.pic),n=S.hist.length,o=n?S.hist[0].ts:0;
 return`<div class="me-p"><label class="me-av" ${p?'data-a="mava"':''} aria-label="${p?'Profile photo':'Add profile photo'}">${p?`<img src="${E(p)}" alt="">`:ic('camera',20)}${p?'':'<input type="file" accept="image/*" data-file="mava" aria-label="Add profile photo">'}</label><div class="g1">${`<input id="me-nm" class="t20" data-p="me.nm" value="${E(m.nm||'')}" placeholder="Your name" aria-label="Your name" autocomplete="off" enterkeyhint="done">`}<small>${n?`${pl(n,'workout')} since ${fmt(o,{month:'long',year:'numeric'})}`:''}</small></div><input type="file" id="me-avf" accept="image/*" data-file="mava" hidden></div>`};
A.mava=(_,el)=>menu(el,[['Change photo',()=>$('me-avf').click(),{ic:'photo'}],['Remove photo',()=>{const o=S.me.pic;S.me.pic='';draw();toast('Photo removed',()=>{S.me.pic=o});mPicGone([o])},{x:1,ic:'trash'}]]);
ON.mava=async file=>{try{const id=await imgSave(await shrink(file,900,.86)),o=S.me.pic;S.me.pic=id;if(o)imgDel(o);draw()}catch(e){toast(err(e))}};
V[3]=()=>{const m=S.me,W=S.wt,n=Math.max(2,W.filter(w=>w[0]>Date.now()-62*DAY).length),T=wtTrend(),st=mstepAvg(),rem=S.rem.filter(q=>q.on).length,b=S.body.at(-1),pc=S.pics.at(-1);
 return head('About me',{k:'big'})+`<div class="me">
 ${mProf()}
 <section class="card"><button class="me-w" data-a="mego" data-i="weight"><span class="g1"><b class="n28">${k1(bw())}<small> kg</small></b><small>${W.length?mweek()||mdt(W.at(-1)[0],0):'Log weight'}</small></span>${W.length>2?DRAW.weight(W.slice(-n).map(w=>w[1]),T.slice(-n).map(w=>w[1]),wgoalNear()?m.gw:null,180,56):''}${ic('chevron.right',16)}</button>
 ${row('Measurements',{a:'mego',ch:1,i:'measure',v:b?mdt(b.ts,0):''})}${row('Progress photos',{a:'mego',ch:1,i:'photos',v:pc?mdt(pc.ts,0):''})}${NV||st?row('Steps',{a:'mego',ch:1,i:'steps',v:st?nb(st)+' a day':m.st?'':'Off'}):''}</section>
 ${mgr('You',mYou())}
 ${mgr('Food',[row('Daily targets',{a:'mego',ch:1,i:'targets',v:mTarget()}),typeof burn=='function'&&row('Daily burn',{a:'mego',ch:1,i:'burn',v:burn()?.v?nb(burn().v)+' kcal':'Not known yet'}),row('Parts of the day',{a:'mego',ch:1,i:'secs',v:E(S.secs.slice(0,2).join(', '))+(S.secs.length>2?' +'+(S.secs.length-2):'')}),Z.foodset&&row('Food options',{a:'mego',ch:1,i:'foodset'}),row('Photo recognition',{a:'mego',ch:1,i:'photoai',v:m.ai=='auto'?'Automatic':AIN[m.ai]||'Automatic'})])}
 ${mgr('App',[Z.gymset&&row('Workout defaults',{a:'mego',ch:1,i:'gymset',v:`${m.sets} × ${m.lo}–${m.hi}`}),row('Reminders',{a:'mego',ch:1,i:'remind',v:rem?rem+' on':'Off'}),pick('Appearance','th',S.th,[['auto','Same as iPhone'],['light','Light'],['dark','Dark']]),row('Data and backup',{a:'mego',ch:1,i:'data',v:mBackAge()}),row('About',{a:'mego',ch:1,i:'about',v:MI?.version?E(MI.version):''})])}
 </div>`};
const mTarget=()=>S.goal?nb(S.goal)+' kcal'+(S.gp?', '+r(S.gp)+' g protein':''):'None';
// Průvodce cíli ukládá ženu jako 'z' a má vlastní stupně aktivity. Tady se musí ukázat, co opravdu platí, ne první položka seznamu.
const mFem=x=>x=='f'||x=='z',mSex=()=>pick('Sex','me.sex',mFem(S.me.sex)?'f':'m',[['m','Male'],['f','Female']]),mAct=()=>{const v=S.me.act;return pick('Activity','me.act',v,ACTS.some(a=>a[0]==v)?ACTS:[...ACTS,[v,'Own, '+f(v)]],{n:1})};
const mYou=()=>[mSex(),mfld('age'),mfld('h'),mAct(),mfld('years'),mfld('sleep')];

// ---------- váha ----------
/** Vážená přímka přes posledních 60 dní, starší záznamy váží míň (tau dní). Vrací [hodnota dnes, sklon kg za den]. Málo dat táhne sklon k nule. */
const wtFit=(W,k,tau)=>{const t=W[k][0];let a=0,b=0,c=40,y=0,z=0;for(let i=k;i>=0;i--){const x=(W[i][0]-t)/DAY;if(x<-60)break;const w=Math.exp(x/tau);a+=w;b+=w*x;c+=w*x*x;y+=w*W[i][1];z+=w*x*W[i][1]}const D=a*c-b*b;return[(y*c-b*z)/D,(a*z-b*y)/D]};
const wtTrend=()=>memo('wtTr',()=>S.wt.map((w,i)=>[w[0],wtFit(S.wt,i,10)[0]]));
/** Změna váhy v kg za týden, null když dat není dost nebo jsou stará. */
const wtRate=()=>memo('wtRt',()=>{const W=S.wt.filter(w=>w[0]>Date.now()-60*DAY);return W.length<4||W.at(-1)[0]-W[0][0]<7*DAY||W.at(-1)[0]<Date.now()-21*DAY?null:wtFit(S.wt,S.wt.length-1,14)[1]*7});
/** Kdy trend dojde na cílovou váhu: {t čas} nebo {s slovy}. */
const wtGoal=()=>{const g=S.me.gw,T=wtTrend().at(-1)?.[1],v=wtRate();if(!g||!T)return null;const d=g-T;return Math.abs(d)<.25?{s:'Reached'}:v==null?{s:'After a week of entries'}:Math.abs(v)<.05?{s:'Weight is steady'}:d*v<0?{s:'Moving away'}:d/v>104?{s:'More than 2 years'}:{t:Date.now()+d/v*7*DAY}};
const wgoalNear=()=>S.me.gw&&S.wt.length&&Math.abs(S.me.gw-bw())<6;
const wgoalText=()=>{const g=wtGoal();return!g?'':g.t?dt(g.t)+(r((g.t-Date.now())/DAY/7)>1?`, ${r((g.t-Date.now())/DAY/7)} weeks`:''):g.s};
const wgoalLive=()=>{const e=$('mwg');if(e){e.textContent=wgoalText();e.closest('.row').hidden=!S.me.gw}};
/** Zapíše váhu, záznam ze stejného dne nahradí. Vrací předchozí stav pro vrácení. */
const wtPut=(kg,ts,old)=>{const was=S.wt,k=key(ts);S.wt=[...was.filter(w=>w[0]!=old&&key(w[0])!=k),[ts,r(kg*100)/100]].sort((a,b)=>a[0]-b[0]);MEM.clear();return was};
const setWeight=(kg,ts=Date.now())=>mok('kg',kg)?wtPut(kg,ts):null;
const wDay=ts=>S.wt.find(w=>key(w[0])==key(ts||Date.now()));
const wRep=o=>{const w=wDay(o.ts);return w&&w[0]!=o.ts0?`Replaces ${f(w[1],1)} kg`:''};
/** Zadání váhy: o.w číslo, o.ts čas (nic = teď), o.ts0 upravovaný záznam. */
const wed=o=>`<div class="card p"><div class="me-ed"><button data-a="wstep" data-i="-1" data-rep aria-label="Less">${ic('minus',22)}</button><label><input class="n36${o.t||wDay(o.ts)?'':' pl'}" id="mw" data-on="mw" data-enter="wlog" inputmode="decimal" enterkeyhint="done" autocomplete="off" aria-label="Weight in kilograms" placeholder="0" value="${o.w>0?r(o.w*10)==o.w*10?k1(o.w):f(o.w,2):''}"><span>kg</span></label><button data-a="wstep" data-i="1" data-rep aria-label="More">${ic('plus',22)}</button></div><div class="me-when">${mdate(o.ts,'mwd')}<small id="mwr">${wRep(o)}</small></div><button class="fill" data-a="wlog">${o.ts0?'Save':'Log'}</button></div>`;
ON.mw=t=>{const o=topv();o.w=mval(t.value);o.t=1;t.classList.remove('pl')};
ON.mwd=t=>{const o=topv();o.ts=mts(t.value,o.ts);t.previousElementSibling.textContent=mdt(o.ts);$('mwr').textContent=wRep(o)};
A.wstep=i=>{const o=topv(),v=o.w>0?o.w:bw()||75;o.w=clamp(r((v+ +i*.1)*10)/10,30,300);o.t=1;$('mw').value=k1(o.w);$('mw').classList.remove('pl');hap('select')};
A.wlog=()=>{const o=topv();if(!o||!('w'in o))return;if(!mok('kg',o.w)){mbad('kg');return $('mw')?.focus()}const w=o.w,ts=o.ts||Date.now(),was=wtPut(w,ts,o.ts0),undo=()=>{S.wt=was};hap('success');if(o.ts0)pop();else{o.ts=null;o.t=0;draw()}toast('Logged '+f(w,2)+' kg',undo)};
const WR=[[30,'Month'],[91,'3 months'],[365,'Year'],[0,'All']];
Z.weight=o=>{if(!(o.w>0))o.w=bw()||null;const W=S.wt,T=wtTrend(),from=S.me.wr?Date.now()-S.me.wr*DAY:0,a=W.filter(w=>w[0]>=from),L=[...W].reverse(),n=o.n||10;
 return head('Weight',{})+`<div class="me">${wed(o)}${W.length>1?card(`<div class="me-ch">${mchart(a,T.filter(w=>w[0]>=from),{ref:S.me.gw,rate:wtRate(),fm:v=>k1(v)+' kg trend',none:'Fewer than two entries in this range.'})}<b class="me-r">${mweek()}</b></div>${seg(WR,S.me.wr,'wrange')}`,'me-c'):''}
 ${card(mfld('gw',{t:'Goal'})+`<div class="row" ${S.me.gw?'':'hidden'}><span class="rt"><span>At this pace</span></span><span class="rv"><b id="mwg">${wgoalText()}</b></span></div>`)}
 ${L.length?card(L.slice(0,n).map(w=>row(mdt(w[0],0),{a:'wopen',i:w[0],sw:'wdel',v:`<i>${hm(w[0])}</i>${k1(w[1])} kg`})).join('')+(L.length>n?`<button class="me-more" data-a="wmore">${L.length-n} older</button>`:'')):''}</div>`};
Z.wedit=o=>head(mdt(o.ts0,0),{x:1,r:hb('trash','wdelx',o.ts0,'Delete')})+`<div class="me">${wed(o)}</div>`;
Object.assign(A,{wrange(i){S.me.wr=+i;draw()},wmore(){topv().n=(topv().n||10)+60;draw()},wopen(i){const w=S.wt.find(w=>w[0]==i);if(w)push('wedit',{ts0:w[0],ts:w[0],w:w[1]})},
 wdel(i){const was=S.wt,w=was.find(w=>w[0]==i);if(!w)return;S.wt=was.filter(q=>q!=w);draw();toast('Deleted '+f(w[1],1)+' kg',()=>{S.wt=was})},wdelx(i){S.stk.pop();A.wdel(i)}});
/** Graf: tečky = naměřeno, čára = trend, tečkovaně výhled. Obě řady [[čas, hodnota]], trend může být i jiná řada (pak o.two = tenčí čára). */
const mchart=(raw,tr,o={})=>{
 if(raw.length<2)return`<p class="note">${o.none||'The chart appears after the second entry.'}</p>`;
 const w=350,h=o.h||158,pt=28,pb=18,fm=o.fm||(v=>f(v,1)),pr=o.rate!=null&&tr.length>1&&Math.abs(o.rate)>=.05,t0=raw[0][0],t1=raw.at(-1)[0],t2=pr?t1+(t1-t0)*.14:t1,k=(t2-t1)/DAY/7,e=pr?tr.at(-1)[1]+o.rate*k:null,V0=[...raw,...tr,...(o.two||[])].map(p=>p[1]);if(pr)V0.push(e);
 let lo=Math.min(...V0),hi=Math.max(...V0);const near=o.ref&&o.ref>lo-(hi-lo)*1.5-1&&o.ref<hi+(hi-lo)*1.5+1;if(near){lo=Math.min(lo,o.ref);hi=Math.max(hi,o.ref)}if(hi-lo<1){const c=(hi+lo)/2;lo=c-.5;hi=c+.5}const pd=(hi-lo)*.05;lo-=pd;hi+=pd;
 const X=t=>r((2+(t-t0)/Math.max(1,t2-t0)*(w-34))*10)/10,Y=v=>r((pt+(1-(v-lo)/(hi-lo))*(h-pt-pb))*10)/10,st=[.5,1,2,5,10,20,50].find(q=>(hi-lo)/q<=4.4)||100,G=[];for(let v=Math.ceil(lo/st)*st;v<=hi;v+=st)G.push(v);
 const th=a=>{const q=Math.ceil(a.length/220);return q<2?a:a.filter((_,i)=>i%q==0||i==a.length-1)},P=a=>th(a).map(p=>X(p[0])+','+Y(p[1])).join(' '),L=tr.at(-1),id='c'+(chn++%40);CH[id]={pts:th(tr),X,Y,fm,w};
 return`<div class="chart" data-chart="${id}"><div class="cv"><b>${fm(L[1])}</b><small>${dt(L[0])}</small></div><svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${G.map(v=>`<path class="gr" d="M0 ${Y(v)}H${w-32}"/><text x="${w}" y="${Y(v)+4}" text-anchor="end">${f(v,1)}</text>`).join('')}${near?`<path class="ref" d="M0 ${Y(o.ref)}H${w-32}"/>`:''}${tr!=raw?th(raw).map(p=>`<circle class="raw" cx="${X(p[0])}" cy="${Y(p[1])}" r="1.6"/>`).join(''):''}${o.two?.length>1?`<polyline class="two" points="${P(o.two)}"/>`:''}<polyline points="${P(tr)}"/>${pr?`<path class="fut" d="M${X(t1)} ${Y(L[1])}L${X(t2)} ${Y(e)}"/>`:''}<path class="cur" d="M${X(L[0])} ${pt-4}V${h-pb}"/><circle class="cp" cx="${X(L[0])}" cy="${Y(L[1])}" r="4"/><text x="2" y="${h-3}">${dt(t0)}</text><text x="${X(t1)}" y="${h-3}" text-anchor="${pr?'middle':'end'}">${dt(t1)}</text></svg></div>`};

/** Cílová váha je jedna pro celou aplikaci: S.me.gw a S.tg.gw se drží stejné, platí ta naposledy změněná. */
let GWL;const gwSync=()=>{if(!loaded||typeof tg!='function')return;const t=tg(),a=S.me.gw||0,b=t.gw||0;if(a==b){GWL=a;return}const v=GWL===undefined?a||b:a!=GWL?a:b;S.me.gw=t.gw=GWL=v;save()};
TICK.push(gwSync);

// ---------- sekce jídel ----------
/** Všechno, co má v poli m index části dne: položky deníku, šablon a opakování, opakování samo a připomínky jídel. */
const secAll=()=>[...Object.values(S.log),...S.tpl.map(q=>q.it||[]),S.rep,...S.rep.map(q=>q.it||[]),S.rem.filter(q=>q.k=='meal')].flat().filter(e=>e.m!=null),secNotes=()=>Object.values(S.dx).filter(d=>d?.mn);
/** Přečísluje části dne všude, kde na ně něco odkazuje, i v poznámkách k jídlům. g(starý index) = nový index. Poznámky, které se potkají, se spojí pod sebe. */
const secMap=g=>{for(const e of secAll())e.m=g(+e.m);for(const d of secNotes())d.mn=Object.keys(d.mn).reduce((o,i)=>{const j=g(+i);o[j]=o[j]?o[j]+'\n'+d.mn[i]:d.mn[i];return o},{})};
/** Vrátí přečíslování i smazané připomínky. Co se zapsalo mezitím, zůstane a dostane index podle b(nový index). */
const secKeep=(b=m=>m)=>{const at=new Map(secAll().map(e=>[e,e.m])),mn=new Map(secNotes().map(d=>[d,{...d.mn}])),rem=S.rem;return()=>{S.rem=[...rem,...S.rem.filter(q=>!rem.includes(q))];for(const e of secAll())e.m=at.get(e)??b(+e.m);for(const[d,o]of mn)d.mn=o}};
Z.secs=()=>head('Parts of the day',{r:hb('arrow.up.arrow.down','secord','','Reorder',{off:S.secs.length<2})+hb('plus','secadd','','Add meal')})+`<div class="me">${card(S.secs.map((n,i)=>`<div class="row"><input class="g1 me-in" id="sec${i}" data-on="sec" data-ch="secx" data-i="${i}" enterkeyhint="done" autocomplete="off" maxlength="24" aria-label="Meal ${i+1}" value="${E(n)}"><button class="hit" data-a="secdel" data-i="${i}" aria-label="Delete ${E(n)}" ${S.secs.length<2?'disabled':''}>${ic('trash',18)}</button></div>`).join(''))}</div>`;
ON.sec=t=>{if(t.value.trim()){S.secs[t.dataset.i]=t.value.trim();save()}};ON.secx=t=>{const i=t.dataset.i;if(!t.value.trim()){S.secs[i]=t.defaultValue;save()}t.value=t.defaultValue=S.secs[i]};
Object.assign(A,{secadd(){S.secs.push('Meal '+(S.secs.length+1));draw();const e=$('sec'+(S.secs.length-1));e.focus();e.select?.()},
 secord(){reorder('Reorder meals',S.secs,o=>{const s=S.secs;S.secs=o.map(i=>s[i]);secMap(i=>Math.max(0,o.indexOf(i)))})},
 secdel(q){const i=+q,n=S.secs[i],to=Math.max(0,i-1),c=sumBy(Object.values(S.log),d=>d.filter(e=>e.m==i).length),back=secKeep(m=>m>=i?m+1:m),undo=()=>{S.secs.splice(i,0,n);back()};if(S.secs.length<2)return;S.rem=S.rem.filter(x=>x.k!='meal'||x.m!=i);S.secs.splice(i,1);secMap(m=>m==i?to:m>i?m-1:m);draw();toast(c?`${n} deleted, ${pl(c,'food')} moved to ${S.secs[to]}`:n+' deleted',undo)}});

// ---------- míry ----------
/** [klíč, název, jednotka, dvě strany]. Dvě strany se ukládají jako klíč+L a klíč+R, vlastní míry v x podle názvu. */
const MM=[['fat','Body fat','%'],['neck','Neck','cm'],['sh','Shoulders','cm'],['chest','Chest','cm'],['waist','Waist','cm'],['hips','Hips','cm'],['arm','Arms','cm',1],['fa','Forearms','cm',1],['th','Thighs','cm',1],['calf','Calves','cm',1]],MMX=[['abdomen','Abdomen','cm'],['lean','Lean mass','kg']];
/** Klíče, pod kterými míry ukládala první verze importu. Čtou se obojí. */
const MAL={sh:'shoulders',faL:'foreL',faR:'foreR',thL:'thighL',thR:'thighR'};
const mown=()=>memo('mown',()=>[...new Set([...S.me.own,...S.body.flatMap(e=>Object.keys(e.x||{}))])]),mall=()=>[...MM,...MMX.filter(m=>S.body.some(e=>e[m[0]]!=null)),...mown().map(n=>['x:'+n,n,'cm'])],mdef=k=>mall().find(m=>m[0]==k)||[k,k.replace(/^x:/,''),'cm'];
const mkeys=m=>m[3]?[m[0]+'L',m[0]+'R']:[m[0]],mget=(e,k)=>(k.startsWith('x:')?e?.x?.[k.slice(2)]:e?.[k]??e?.[MAL[k]])??null;
const mput=(e,k,v)=>{if(k.startsWith('x:')){e.x??={};v==null?delete e.x[k.slice(2)]:e.x[k.slice(2)]=v}else{delete e[MAL[k]];v==null?delete e[k]:e[k]=v}};
const mser=k=>memo('ms'+k,()=>S.body.filter(e=>mget(e,k)!=null).map(e=>[e.ts,mget(e,k)])),mlast=k=>mser(k).at(-1)?.[1]??null;
/** Změna za 3 měsíce: poslední hodnota proti poslední starší než 91 dní, jinak proti první. */
const mdiff=k=>{const a=mser(k),l=a.at(-1);if(a.length<2)return null;const b=a.filter(q=>q[0]<=Date.now()-91*DAY).at(-1)||a[0];return b==l?null:l[1]-b[1]};
const mflat=e=>{const d={};for(const m of mall())for(const k of mkeys(m)){const v=mget(e,k);if(v!=null)d[k]=v}return d},mok2=(k,v)=>k=='fat'?v>=2&&v<=70:v>=5&&v<=300;
/** Odhad tuku podle obvodů (metoda US Navy). */
const navy=(sex,h,w,n,hip)=>{if(!h||!w||!n)return null;const L=Math.log10,q=mFem(sex)?hip&&w+hip>n?495/(1.29579-.35004*L(w+hip-n)+.221*L(h))-450:null:w>n?495/(1.0324-.19077*L(w-n)+.15456*L(h))-450:null;return q==null||q<2||q>70?null:r(q*10)/10};
const mnavy=d=>navy(S.me.sex,S.me.h,d.waist??mlast('waist'),d.neck??mlast('neck'),d.hips??mlast('hips'));
const mnavyText=o=>{const v=mnavy(o.d);return v==null?'':`Estimate from waist and neck: ${f(v,1)} %`};
Z.measure=()=>{const L=mall().filter(m=>mkeys(m).some(k=>mser(k).length));
 return head('Measurements',{r:hb('plus','mnew','','Measure')})+`<div class="me">${L.length?card(`<div class="me-mh t11"><span></span><span></span><span>Last</span><span>3 months</span></div>`+L.map(m=>{const K=mkeys(m),a=mser(K[0]).length?mser(K[0]):mser(K[1]),df=K.map(mdiff).filter(x=>x!=null),d=df.length?avg(df):null;return`<button class="me-mr" data-a="mhist" data-i="${E(m[0])}"><span class="el">${E(m[1])}</span>${spark(a.slice(-12).map(p=>p[1]),{w:64,h:22})}<b>${K.map(k=>f(mlast(k),1)||'–').join(' / ')}<small> ${m[2]}</small></b><span class="dim">${d==null?'':Math.abs(d)<.05?'0':wsig(d)}</span></button>`}).join('')):empty('Nothing measured yet','Measure','mnew')}</div>`};
Z.mnew=o=>{o.d??={};const inp=(k,l)=>`<input class="me-mi" data-on="mm" data-ch="mmx" data-mk="${E(k)}" inputmode="decimal" enterkeyhint="done" autocomplete="off" aria-label="${E(l)}" placeholder="${f(mlast(k),1)||'–'}" value="${f(o.d[k]??null,1)}">`,rw=m=>`<div class="me-mn"><span class="el">${E(m[1])}</span>${mkeys(m).map((k,i)=>inp(k,m[1]+(m[3]?i?' right':' left':''))).join('')}<small>${m[2]}</small></div>`;
 return head(o.ts0?mdt(o.ts0,0):'Measure',{x:1,r:hb('checkmark','msave','','Save',{st:1})})+`<div class="me">${card(`<div class="row"><span class="rt">Date</span>${mdate(o.ts||o.ts0,'mmd',0)}</div>`+mall().filter(m=>!m[3]&&!m[0].startsWith('x:')).map(rw).join('')+`<button class="me-more" data-a="mnavy" id="mnv">${mnavyText(o)}</button>`)}
 ${card(`<div class="me-mn t11"><span></span><span>Left</span><span>Right</span><small></small></div>`+MM.filter(m=>m[3]).map(rw).join(''))}
 ${card(mown().map(n=>rw(['x:'+n,n,'cm'])).join('')+`<div class="me-mn"><input class="me-in g1" id="mon" data-enter="mown" maxlength="24" autocomplete="off" enterkeyhint="done" placeholder="Add your own" aria-label="Add your own measure"><button class="hit" data-a="mown" aria-label="Add">${ic('plus',20)}</button></div>`)}</div>`};
ON.mm=t=>{const o=topv(),v=mval(t.value),k=t.dataset.mk;t.classList.remove('bad');if(v===null)delete o.d[k];else o.d[k]=v;save();const e=$('mnv');if(e)e.textContent=mnavyText(o)};
ON.mmx=t=>{const v=mval(t.value);t.classList.toggle('bad',v!==null&&!mok2(t.dataset.mk,v))};
ON.mmd=t=>{const o=topv();o.ts=mts(t.value,o.ts);t.previousElementSibling.textContent=mdt(o.ts,0)};
Object.assign(A,{mnew(){const e=S.body.find(e=>key(e.ts)==tk());push('mnew',e?{ts0:e.ts,ts:e.ts,d:mflat(e)}:{d:{}})},
 mnavy(){const o=topv(),v=mnavy(o.d);if(v!=null){o.d.fat=v;draw()}},
 mown(){const n=$('mon').value.trim();if(!n)return $('mon').focus();if(!mall().some(m=>nz(m[1])==nz(n)))S.me.own.push(n);draw()},
 msave(){const o=topv();for(const k in o.d)if(o.d[k]==null)delete o.d[k];const bad=Object.keys(o.d).find(k=>!mok2(k,o.d[k]));if(bad){const e=[...document.querySelectorAll('.me-mi')].find(q=>q.dataset.mk==bad);e?.classList.add('bad');e?.focus();return toast('Check '+mdef(bad.replace(/[LR]$/,''))[1].toLowerCase())}
  if(!Object.keys(o.d).length&&!o.ts0)return pop();const was=clone(S.body),ts=o.ts||o.ts0||Date.now(),old=S.body.find(e=>e.ts==o.ts0),same=S.body.find(e=>e!=old&&key(e.ts)==key(ts)),n={...(same||{}),ts:same?same.ts:ts};if(same?.x)n.x={...same.x};
  for(const k in o.d)mput(n,k,o.d[k]);S.body=S.body.filter(e=>e!=old&&e!=same);if(Object.keys(mflat(n)).length)S.body.push(n);S.body.sort((a,b)=>a.ts-b.ts);hap('success');pop();toast('Saved',()=>{S.body=was})},
 mhist(i){push('mhist',{k:i})},
 medit(ts){const e=S.body.find(e=>e.ts==ts);if(e)push('mnew',{ts0:e.ts,ts:e.ts,d:mflat(e)})},
 mdel(ts){const o=topv(),was=clone(S.body),e=S.body.find(e=>e.ts==ts);if(!e)return;for(const k of mkeys(mdef(o.k)))mput(e,k,null);if(!Object.keys(mflat(e)).length)S.body=S.body.filter(q=>q!=e);draw();toast('Deleted',()=>{S.body=was})},
 mmenu(_,el){const o=topv(),n=o.k.slice(2);menu(el,[['Delete measure',()=>{const was=clone(S.body),own=[...S.me.own];S.me.own=own.filter(q=>q!=n);S.body.forEach(e=>mput(e,o.k,null));S.body=S.body.filter(e=>Object.keys(mflat(e)).length);pop();toast('Deleted '+n,()=>{S.body=was;S.me.own=own})},{x:1,ic:'trash'}]])}});
Z.mhist=o=>{const m=mdef(o.k),K=mkeys(m),a=mser(K[0]),b=K[1]?mser(K[1]):[],main=a.length?a:b,D=S.body.filter(e=>K.some(k=>mget(e,k)!=null)).reverse();
 return head(m[1],{r:o.k.startsWith('x:')?hb('ellipsis','mmenu','','More'):''})+`<div class="me">${main.length>1?card(`<div class="me-ch">${mchart(main,main,{two:a.length?b:[],fm:v=>f(v,1)+' '+m[2]+(b.length&&a.length?' left':'')})}${b.length&&a.length?`<small class="me-r">thin line right</small>`:''}</div>`,'me-c'):''}${card(D.map(e=>row(mdt(e.ts,0),{a:'medit',i:e.ts,sw:'mdel',v:K.map(k=>f(mget(e,k),1)||'–').join(' / ')+' '+m[2]})).join(''))}</div>`};

// ---------- připomínky ----------
/** {id, k druh meal|weigh|gym|water|own, m sekce, t text, h, mi, d dny 1–7 (po–ne) nebo null = každý den, on, ev po kolika hodinách, to do kolika hodin}. */
const remInit=()=>{const R=S.rem,add=(k,o)=>R.push({id:uid(),k,t:'',h:8,mi:0,d:null,on:0,...o});if(!R.some(q=>q.k=='weigh'))add('weigh',{h:7});
 S.secs.forEach((_,m)=>{if(!R.some(q=>q.k=='meal'&&q.m==m))add('meal',{m,h:[8,12,18,15][m]??20,mi:m==1||m==2?30:0})});if(!R.some(q=>q.k=='water'))add('water',{h:9,to:21,ev:2});
 if(!R.some(q=>q.k=='gym')){const d=usual().d.map(i=>i+1);add('gym',{h:16,d:d.length?d:[1,3,5]})}};
const REMO={weigh:0,meal:1,water:2,gym:3,own:4},remName=q=>q.k=='weigh'?'Weigh-in':q.k=='meal'?S.secs[q.m]||'Meal':q.k=='water'?'Water':q.k=='gym'?'Workout days':q.t||'Reminder';
const DN=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],remDays=d=>!d||d.length==7?'every day':String(d)=='1,2,3,4,5'?'weekdays':String(d)=='6,7'?'weekends':d.map(i=>DN[i-1]).join(', '),remWhen=q=>(q.k=='water'?`Every ${q.ev} h, ${p2(q.h)}:${p2(q.mi)} to ${p2(q.to)}:00`:p2(q.h)+':'+p2(q.mi))+', '+remDays(q.d);
/** Všechna zapnutá upozornění: {id, h, m, days, title, body}. */
const remAll=()=>{const L=[];for(const q of S.rem.filter(q=>q.on)){const days=!q.d||q.d.length==7?null:q.d,a=(h)=>L.push({id:q.id+'.'+h,h,m:q.mi,days,title:q.k=='gym'?'Workout':remName(q),body:q.k=='water'?'Time for a glass':''});if(q.k=='water')for(let h=q.h;h==q.h||h*60+q.mi<=q.to*60;h+=Math.max(1,q.ev))a(h);else a(q.h)}return L},remN=q=>q.days?.length||1;
/** Seznam pro iOS, nejvýš 60 upozornění (limit systému je 64). Co se nevejde, řekne obrazovka připomínek. */
const remList=()=>{let n=0;return remAll().filter(q=>n+remN(q)<=60&&(n+=remN(q)))};
let REML,REMX='';const remSync=()=>{if(!NV)return;const L=remList(),j=JSON.stringify(L);if(j==REML)return;const first=REML===undefined;REML=j;if(first&&!L.length)return;nat('remind',{list:L}).then(v=>{const x=v===false||v?.ok===false?'x':'';if(x!=REMX){REMX=x;if(topv()?.v=='remind')draw()}}).catch(e=>{log('remind: '+err(e));REMX='x';if(topv()?.v=='remind')draw()})};
AFTER.push(()=>{if(loaded&&!window.DEMO)remSync()});
Z.remind=()=>{remInit();const no=sumBy(remAll(),remN)-sumBy(remList(),remN),L=[...S.rem].sort((a,b)=>REMO[a.k]-REMO[b.k]||(a.m||0)-(b.m||0)||a.h*60+a.mi-b.h*60-b.mi);
 return head('Reminders',{r:hb('plus','remadd','','Add reminder')})+`<div class="me">${REMX&&S.rem.some(q=>q.on)?`<p class="note me-warn">Notifications are off. Allow them in Settings, Notifications, NYX.</p>`:''}${no?`<p class="note me-warn">iOS allows 60 reminders a week, ${no} of these will not come.</p>`:''}${card(L.map(q=>row(remName(q),{a:'remopen',i:q.id,s:remWhen(q),r:`<input type="checkbox" class="sw" data-ch="remon" data-i="${q.id}" aria-label="${E(remName(q))}" ${q.on?'checked':''}>`,sw:q.k=='own'?'remdel':''})).join(''))}${NV&&MI?.expires?card(row('Refresh NYX',{s:'the day before it is due',r:`<input type="checkbox" class="sw" data-ch="remsig" aria-label="Refresh in SideStore" ${MSG?'checked':''}>`})):''}${NV?'':note('Reminders are sent only by the app on the phone.')}</div>`};
let MSG=false;ON.remsig=async t=>{const on=t.checked;MSG=on;hap('light');try{await nat('signature',{on})}catch(e){MSG=false;toast(err(e));if(topv()?.v=='remind')draw()}};
const remOf=i=>S.rem.find(q=>q.id==i),mtime=(id,h,m,on)=>`<span class="me-date"><span>${p2(h)}:${p2(m)}</span><input type="time" id="${id}" data-on="${on}" aria-label="Time" value="${p2(h)}:${p2(m)}"></span>`;
Z.remedit=o=>{const q=remOf(o.id);if(!q)return head('Reminder');const all=!q.d||q.d.length==7;
 return head(q.k=='own'?'Reminder':remName(q),{r:q.k=='own'?hb('trash','remdelx',q.id,'Delete'):''})+`<div class="me">${q.k=='own'?`<input class="full" id="remt" data-on="remt" placeholder="Creatine" aria-label="Text" maxlength="60" autocomplete="off" enterkeyhint="done" value="${E(q.t)}">`:''}
 ${card(`<label class="row fld"><span class="rt">${q.k=='water'?'From':'Time'}</span>${mtime('remh',q.h,q.mi,'remh')}</label>`+(q.k=='water'?`<label class="row fld"><span class="rt">To</span><select data-ch="remto">${Array.from({length:24-q.h},(_,i)=>i+q.h).map(h=>`<option value="${h}" ${h==q.to?'selected':''}>${p2(h)}:00</option>`).join('')}</select></label><label class="row fld"><span class="rt">Every</span><select data-ch="remev">${[1,2,3,4,5,6].map(h=>`<option value="${h}" ${h==q.ev?'selected':''}>${h} h</option>`).join('')}</select></label>`:'')+`<div class="me-days">${DN.map((n,i)=>`<button class="${all||q.d.includes(i+1)?'on':''}" data-a="remday" data-i="${i+1}" aria-label="${n}" aria-pressed="${!!(all||q.d.includes(i+1))}">${n[0]}</button>`).join('')}</div>`)}</div>`};
const remTop=()=>remOf(topv()?.id);
ON.remon=t=>{const q=remOf(t.dataset.i);if(!q)return;q.on=+t.checked;hap('light');draw()};
ON.remh=t=>{const q=remTop(),[h,m]=t.value.split(':').map(Number);if(!q||Number.isNaN(h)||m==null)return;q.h=h;q.mi=m;if(q.k=='water')q.to=Math.max(q.to,h);t.previousElementSibling.textContent=p2(h)+':'+p2(m);save()};
ON.remt=t=>{const q=remTop();if(q){q.t=t.value.trim();save()}};ON.remto=t=>{remTop().to=+t.value;draw()};ON.remev=t=>{remTop().ev=+t.value;draw()};
Object.assign(A,{remopen(i){push('remedit',{id:i})},remadd(){const q={id:uid(),k:'own',t:'',h:9,mi:0,d:null,on:1};S.rem.push(q);push('remedit',{id:q.id});if(!NV)$('remt')?.focus()},
 remday(i){const q=remTop(),d=new Set(q.d||[1,2,3,4,5,6,7]);d.has(+i)?d.delete(+i):d.add(+i);if(!d.size)return;q.d=d.size==7?null:[...d].sort();draw()},
 remdel(i){const q=remOf(i);if(!q)return;S.rem=S.rem.filter(x=>x!=q);draw();toast('Reminder deleted',()=>{S.rem.push(q)})},remdelx(i){S.stk.pop();A.remdel(i)}});

// ---------- data a zálohy ----------
let MB,MI=null,RST=null,MSZ=null,MBT=0,MF=null,MP=null,MPB=0;
const mRe=()=>topv()?.v=='data'&&draw();
/** Zálohy v telefonu (MB) a stav zvolené složky (MF: {ts,err,list}). Složka může být pomalá, nečeká se na ni. */
const mBacks=async()=>{if(!NV)return;MBT=Date.now();mFold().then(mRe);try{MB=(await nat('backups')||[]).sort((a,b)=>b.ts-a.ts)}catch(e){log('backups: '+err(e));MB=[]}},mFold=async()=>{if(NV&&MI?.folder)try{MF=await nat('folder')}catch(e){log('folder: '+err(e))}};
/** Obojí dohromady od nejnovější. Stejná kopie (den a velikost) jen jednou, dnešní soubor ve složce je vždy kopie toho z telefonu. */
const mList=()=>{const k=b=>b.name.slice(0,16)+b.size,H=new Set((MB||[]).map(k));return[...MB||[],...(MF?.list||[]).filter(b=>!b.mine&&!H.has(k(b))).map(b=>({...b,dir:1}))].sort((a,b)=>b.ts-a.ts)};
/** Id všech fotek, které stav zmiňuje: postava, cviky, tréninky, profil i rozepsané. */
const mImgs=(s=S)=>[...new Set([s.me?.pic,s.gyx?.img,s.gyf?.pic,...(s.pics||[]).map(p=>p?.id),...(s.ex||[]).map(x=>x?.img),...(s.hist||[]).map(h=>h?.pic)].filter(i=>i&&typeof i=='string'&&!/^data:/.test(i)))];
/** Srovná fotky se složkou: chybějící vrátí, nové uloží. Jde po krocích, ať je vidět průběh. MP: {missing,lost,folder}. */
const mPhotos=async()=>{if(!NV||MPB||window.DEMO)return;MPB=1;let n=0;try{do{MP=await nat('photos',{ids:mImgs()});n+=MP?.back||0;mRe()}while(MP?.more)}catch(e){log('photos: '+err(e))}MPB=0;
 if(n){if(typeof gyGone!='undefined')gyGone.clear();if(!document.activeElement?.matches?.('input,textarea,select'))draw()}};
const mBackAge=()=>MB?.length?ago(MB[0].ts):'';
const mbyt=n=>n<1e6?Math.max(1,r(n/1e3))+' kB':f(n/1e6,1)+' MB',mfile=x=>`forma-${tk()}${x}`;
const mfull=()=>JSON.stringify({...S,stk:[]}),mdays=s=>Object.values(s.log||{}).filter(d=>d.length).length;
/** Bezpečnostní kopie před nevratnou věcí: do záloh v telefonu, a když to nejde, nabídne soubor k uložení. false = není žádná, věc se nesmí udělat. */
const mSafe=async tag=>{if(!NV)return true;try{if(await flush()===false)throw'not saved';await nat('backupnow',{tag});return true}catch(e){log('backupnow: '+err(e));try{await nat('share',{name:mfile('-'+tag+'.json'),text:mfull()});return true}catch(x){log('share: '+err(x));toast('No backup could be saved, so nothing was changed');return false}}};
/** Deník jídla jako tabulka. Tréninky a míry umí import.js ve sloupcích Hevy. */
const meFood=()=>csv([['date','meal','food','grams','kcal','protein','carbs','fat','fibre','sugar','saturated','salt'],...Object.keys(S.log).sort().flatMap(k=>S.log[k].filter(e=>!e.pl).map(e=>[k,S.secs[e.m]||'',e.n,f(e.g,1),...nut(e).map(x=>f(x,2))]))]);
Z.data=()=>{if(!MSZ||Date.now()-MSZ.t>3e4)MSZ={t:Date.now(),n:new Blob([mfull()]).size};if(NV&&(!MB||Date.now()-MBT>2e4)){MB??=[];mBacks().then(mRe);mPhotos()}const B=mList(),n=topv().n||4,P=mImgs().length,D=MI?.folder,F=MF||{},mis=MP?.missing?.length;
 return head('Data and backup',{})+`<div class="me">${card(row('Import',{a:'mego',i:'imp',v:'Hevy, backup'})+(S.hist.length&&Z.hvrt?row('Rebuild routines from history',{a:'hvroutines',ch:1}):''))}
 ${mgr('Export',[row('Full backup',{a:'copy',v:mbyt(MSZ.n),s:P?'Without photos':''}),NV&&P&&row('Backup with photos',{a:'copyzip',v:pl(P,'photo'),s:'Zip'}),typeof expHevy=='function'&&row('Workouts',{a:'mexp',i:'gym',v:S.hist.length}),row('Food diary',{a:'mexp',i:'food',v:pl(mdays(S),'day')}),typeof expMeas=='function'&&row('Weight and measurements',{a:'mexp',i:'body',v:S.wt.length+S.body.length})])}
 ${NV?mgr('Automatic backups',[...B.slice(0,n).map(b=>row(`${mdt(b.ts)}`,{a:'bkopen',i:(b.dir?'/':'')+b.name,v:b.size?mbyt(b.size):'',s:b.dir?E(D):''})),!B.length&&'<div class="row dim">None yet</div>',B.length>n&&`<button class="me-more" data-a="bkmore">${B.length-n} older</button>`,row('Also save to a folder',{a:'bkdir',v:D?E(D):'Choose',s:D?(F.err?`<span class="me-warn">Last save failed.</span> `:'')+(F.ts?'Saved '+ago(F.ts):MF?'Not saved yet':''):mEmpty()?'Or choose your old one to restore from it':''}),
  D&&P&&row('Photos in the folder',{v:MP?.folder==null?'':MP.folder<P?`${MP.folder} of ${P}`:P,s:'Photos you delete here stay there'}),mis&&row('Photos missing on this iPhone',{v:mis})]):''}
 ${P&&!D?mgr('Not in backups',[row('Photos',{v:P,s:NV?'Choose a folder to save them too':''})]):''}
 ${card(`<button class="row" data-a="mwipe"><span class="rt">Delete everything</span></button>`)}</div>`};
/** Srovnání zálohy s tím, co je v telefonu teď. RST.lost = kolik fotek ze zálohy už nikde není. */
const MCMP=[['Workouts',s=>(s.hist||[]).length],['Routines',s=>(s.rout||[]).length],['Exercises',s=>(s.ex||[]).length],['Days of food',mdays],['Own foods and recipes',s=>(s.foods||[]).length+(s.rec||[]).length],['Weight entries',s=>(s.wt||[]).length],['Measurements',s=>(s.body||[]).length],['Photos',s=>mImgs(s).length]];
Z.restore=()=>{if(!RST)return head('Backup')+empty('Open the backup again.');const a=RST.s,l=RST.lost;
 return head('Backup',{s:RST.ts?mdt(RST.ts):''})+`<div class="me">${card(`<div class="me-rs t11"><span></span><span>Backup</span><span>Now</span></div>`+MCMP.map(([n,g])=>`<div class="me-rs"><span>${n}</span><b>${nb(g(a))}</b><span class="dim">${nb(g(S))}</span></div>`).join(''))}${l?note(`${pl(l,'photo')} ${l==1?'is':'are'} not on this iPhone${MI?.folder?' or in the folder':'. Choose your backup folder to bring them back'}.`):''}<button class="fill" data-a="bkrest">Restore this backup</button></div>`};
const isState=s=>!!s&&s.v>=2&&Array.isArray(s.ex)&&Array.isArray(s.hist);
/** Nahradí celý stav zálohou. Vrací funkci, která vrátí původní. */
const mReplace=s=>{const was=S;S=clone(BLANK);try{put(s)}catch(e){S=was;throw e}S.stk=[];S.tab=3;MEM.clear();return()=>{S=was;S.stk=[];S.tab=3;MEM.clear()}};
/** Otevře obsah zálohy (text) k porovnání a obnovení, volá i import. */
const openBackup=(text,ts,name='')=>{let s=null;try{s=JSON.parse(text)}catch{}if(!isState(s))return toast('This is not a NYX backup');const q=RST={s,ts,name};push('restore');if(NV)nat('photos',{ids:mImgs(s),look:1}).then(v=>{q.lost=v?.lost;if(q.lost&&RST==q&&topv()?.v=='restore')draw()}).catch(e=>log('photos: '+err(e)))};
/** Nová instalace a stará složka: nabídne nejnovější zálohu, ve které je víc než tady. Jinak se hledí jen na tu poslední. */
const mOffer=async()=>{for(const b of(MF?.list||[]).filter(b=>!b.mine).sort((a,b)=>b.ts-a.ts).slice(0,mEmpty()?5:1))try{const t=await nat('backup',{name:b.name,dir:1}),s=JSON.parse(t);if(isState(s)&&MCMP.some(([,g])=>g(s)>g(S)))return openBackup(t,b.ts,b.name)}catch(e){log('offer: '+err(e))}};
Object.assign(A,{copy:()=>meShare(mfile('.json'),mfull()),mexp:i=>meShare(mfile({gym:'-workouts.csv',food:'-food.csv',body:'-measurements.csv'}[i]),i=='gym'?expHevy():i=='food'?meFood():expMeas()),
 bkmore(){topv().n=(topv().n||4)+20;draw()},async bkopen(i){try{const dir=i[0]=='/',n=dir?i.slice(1):i,b=mList().find(q=>q.name==n&&!!q.dir==dir);openBackup(await nat('backup',dir?{name:n,dir:1}:{name:n}),b?.ts,n)}catch(e){toast(err(e))}},
 copyzip(){return nat('backupzip',{name:mfile(''),text:mfull(),ids:mImgs()}).catch(e=>toast(err(e)))},
 bkdir(_,el){const go=async()=>{try{const v=await nat('backupdir');if(!v)return;MI={...MI,folder:v.name||'On'};MF=MP=null;draw();await mFold();mRe();mPhotos();await mOffer()}catch(e){toast(err(e))}};
  return MI?.folder?menu(el,[['Choose another folder',go,{ic:'folder'}],['Stop saving there',async()=>{await nat('backupdir',{off:1});MI={...MI,folder:null};MF=MP=null;draw()},{x:1}]],MI.folder):go()},
 bkrest(_,el){const q=RST;if(!q)return;return sure(el,'Replace everything in the app with this backup?','Restore',async()=>{if(q.on)return;q.on=1;let undo;if(!await mSafe('restore')||RST!=q)return void(q.on=0);try{undo=mReplace(q.s)}catch(e){q.on=0;log('restore: '+err(e));return toast('This backup could not be read')}RST=MSZ=null;draw();await flush();mBacks();toast('Backup restored',undo);mPhotos()})},
 mwipe(_,el){return sure(el,`${pl(S.hist.length,'workout')}, ${pl(mdays(S),'day')} of food, ${pl(S.wt.length,'weight entry','weight entries')}`,'Delete everything',()=>sure(el,'A backup is saved first. Delete?','Yes, delete',async()=>{if(!await mSafe('delete'))return;const was=clone(S);wipe();S.tab=3;S.me.hello=1;S.rem=[];MB=undefined;MSZ=null;draw();await flush();toast('Everything deleted',()=>{S=was;S.stk=[]});{const K=new Set(mImgs());mPicGone(mImgs(was).filter(i=>!K.has(i)))}}))}});
// Aplikace běží na pozadí i celé dny: po návratu se stáří zálohy zjistí znovu. Po startu se doplní fotky, které v telefonu chybí.
if(NV){document.addEventListener('visibilitychange',()=>{if(document.hidden||!loaded||Date.now()-MBT<2e4)return;const a=mBackAge();mBacks().then(()=>{if(S.tab==3&&a!=mBackAge()&&!document.activeElement?.matches?.('input,textarea,select'))draw()})});READY.push(()=>{mPhotos()})}
// Fotka ze staré zálohy už nemusí existovat: místo rozbitého obrázku zůstane prázdné místo.
document.addEventListener('error',e=>{const t=e.target;if(t?.tagName=='IMG'&&/(^|\/)img\//.test(t.getAttribute('src')))t.src='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'},true);

// ---------- rozpoznávání z fotky ----------
// Cesty a jejich pořadí jsou v ai.js. MAT = výsledky zkoušky, MAK = ověřování klíče, jen v paměti.
let MAt,MAT=null,MAK='';
const mai=async()=>{if(!NV)return;clearTimeout(MAt);const o=JSON.stringify({...AIST,p:0});let bad='';try{await aiStat()}catch(e){bad=AIST.err=err(e)}const on=topv()?.v=='photoai',ld=AIST.dev=='loading',b=$('aip');if(on&&ld&&b){b.style.width=AIST.p*100+'%';$('ait').textContent=r(AIST.p*100)+' %'}
 // Stahuje se model, nebo ho iOS teprve chystá: stav se obnovuje sám.
 MAt=on&&!bad?setTimeout(mai,ld?1000:4000):0;if(on&&(o!=JSON.stringify({...AIST,p:0})||!$('mai')?.dataset.ok)&&!document.activeElement?.matches?.('#gk'))draw()};
Z.photoai=()=>{const s=AIST,m=aiMode(),L=NV?aiReady():[],dl=s.dev=='loading';if(NV&&!MAt)MAt=setTimeout(mai,0);
 const opt=(k,t,u)=>row(t,{a:'mai',i:k,s:u,v:m==k?ic('checkmark',18):'',c:'me-ai'}),W=e=>NV?aiWhy(e)||'Ready':'Works in the app';
 const top=!NV?'The app reads food from a photo.':L.length?`Ready. Photos are read by ${aiNm(L[0])}${L.length>1?', '+L.slice(1).map(aiNm).join(' and ')+' steps in when it fails':''}.`:m=='auto'?'Not ready. One of the three ways below is enough.':'Not ready. Choose Automatic, or finish the one you chose.';
 return head('Photo recognition',{})+`<div class="me" id="mai" data-ok="${MAt?1:''}">${note(E(top))}
 ${card(opt('auto','Automatic','Uses what works, best first')+opt('net','Groq',W('net')+(NV&&s.key?', photos are sent to Groq':''))+opt('apple','Apple Intelligence',W('apple')+(NV&&s.apple=='ready'?', private, works offline':''))+opt('dev','Downloaded model',W('dev')+(NV&&s.dev=='ready'?', private, works offline':'')))}
 ${L.length?card(`<button class="row" data-a="aitest" ${MAT?.on?'disabled':''}><span class="rt">Try it on a sample picture</span></button><label class="row"><span class="rt">Try it on your own photo</span><input type="file" accept="image/*" data-file="aitest" hidden></label>`):''}${MAT?`<img class="ad-im" src="${MAT.img}" alt="Tested picture">`+card(MAT.L.map(x=>row(AIN[x.e],{s:E(x.t||'Reading'),v:x.t?aiSec(x.ms):'',c:'me-ai'+(x.t&&!x.ok?' bad':'')})).join('')):''}
 ${NV&&!['ready','old',''].includes(s.apple||'')?mgr('Apple Intelligence',[row('1. Settings > General > Language & Region: English',{c:'me-ai'}),row('2. Settings > Siri: language English',{c:'me-ai'}),row('3. Leave the phone on Wi-Fi and power until it is ready',{c:'me-ai'}),row('Open Settings',{a:'aiset',ch:1})]):''}
 ${!NV?'':mgr('Groq, free',s.key?[row('Key',{v:E(MAK||'Saved')}),row('Check the key',{a:'aikeytest'}),row('Remove key',{a:'aikeydel'})]:[`<a class="row me-ai" href="https://console.groq.com/keys"><span class="rt"><span>1. Open console.groq.com/keys and sign in</span></span>${ic('chevron.right',16)}</a>`,row('2. Create API Key, then copy it',{c:'me-ai'}),`<div class="row"><input class="me-in g1" id="gk" type="password" data-enter="aikey" placeholder="3. Paste the key" aria-label="Groq API key" autocomplete="off" enterkeyhint="done"><button data-a="aikey"><b>Save</b></button></div>`])+(MAK&&!s.key?note(E(MAK)):'')}
 ${!NV?'':mgr('Downloaded model',s.dev=='ready'?[`<button class="row" data-a="aidel"><span class="rt">Delete model</span><span class="rv"><b>3 GB</b></span></button>`]:dl?[`<div class="row"><span class="rt">Downloading</span><span class="rv"><b id="ait">${r(s.p*100)} %</b></span></div><div class="me-dl"><div class="bar"><i id="aip" style="width:${s.p*100}%"></i></div></div>`,`<button class="row" data-a="aistop"><span class="rt">Stop</span></button>`]:[row('Download, 3 GB',{a:'aiget',s:'Only needed when the other two do not work'})])+(dl?note('Keep the app open until it finishes.'):'')}${s.err?`<p class="note me-warn">${E(s.err)}</p>`:''}</div>`};
/** Zkouška všech připravených cest na jednom obrázku, jedna po druhé. */
const maTest=async img=>{const me=MAT={img,on:1,L:aiReady().map(e=>({e}))},sq=AISQ;draw();await dbReady().catch(()=>{});for(const x of me.L){
 // Odešel jinam nebo začal číst fotku: zkouška by jí sebrala model.
 if(topv()?.v!='photoai'||sq!=AISQ){if(MAT==me)MAT=null;return}Object.assign(x,await aiTry(x.e,img));if(MAT!=me)return;if(topv()?.v=='photoai')draw()}me.on=0;if(topv()?.v=='photoai')draw()};
ON.aitest=async file=>{try{await maTest(await shrink(file,768,.75))}catch(e){toast(err(e))}};
/** Krátký dotaz na Groq: ověří klíč, síť i model naráz. */
const maKey=async()=>{MAK='Checking';draw();try{await nat('ask',{engine:'net',prompt:'Reply with exactly this line and nothing else: Egg | 50'});MAK='Works'}catch(e){MAK='Saved, not verified';AIST.err=err(e)}if(!AIST.key)return void(MAK=AIST.err='',draw());draw();toast(MAK=='Works'?'The key works':AIST.err)};
Object.assign(A,{mai(i){S.me.ai=i;draw()},aitest(){if(!MAT?.on)return maTest(aiSample())},aiset(){return nat('settings').catch(e=>toast(err(e)))},
 async aiget(){try{await nat('download')}catch(e){toast(err(e))}Object.assign(AIST,{dev:'loading',p:0,err:''});draw();mai()},async aistop(){await nat('cancel').catch(()=>{});AIST.dev='';mai()},
 aidel(_,el){return sure(el,'Delete the model from the phone?','Delete',async()=>{await nat('delete');AIST.dev='';mai()})},
 async aikey(){const e=$('gk'),k=e.value.trim();if(!k)return e.focus();try{await nat('key',{key:k});e.blur();await aiStat()}catch(x){MAK=err(x);draw();return toast(MAK)}return maKey()},aikeytest(){if(MAK!='Checking')return maKey()},async aikeydel(){MAK='';await nat('key',{key:''}).catch(()=>{});await aiStat().catch(()=>0);draw()}});

// ---------- fotky postavy ----------
const ANG=[['f','Front'],['s','Side'],['b','Back']],angN=a=>(ANG.find(q=>q[0]==a)||ANG[0])[1],mpW=p=>S.wt.length?f(bwAt(p.ts+DAY/2),1)+' kg':'';
const SIDE='M515 75C497 75 474 88 462 100C450 112 446 136 440 150C434 164 425 176 424 184C423 192 434 194 436 200C438 206 431 214 433 222C435 230 439 239 446 246C453 253 468 254 474 262C480 270 484 282 480 296C476 310 459 324 450 346C441 368 427 398 424 425C421 452 431 478 434 505C437 532 442 558 442 585C442 612 438 638 436 665C434 692 431 717 428 745C425 773 418 801 418 835C418 869 426 916 430 950C434 984 440 1013 442 1040C444 1067 438 1075 440 1110C442 1145 452 1206 456 1250C460 1294 466 1345 462 1375C458 1405 444 1414 432 1428C420 1442 394 1453 388 1462C382 1471 382 1477 396 1480C410 1483 446 1482 470 1482C494 1482 526 1486 540 1480C554 1474 556 1462 554 1446C552 1430 529 1419 530 1385C531 1351 551 1282 558 1240C565 1198 576 1163 574 1130C572 1097 545 1073 546 1040C547 1007 570 972 580 930C590 888 604 828 606 790C608 752 604 730 594 700C584 670 555 640 548 610C541 580 543 551 550 520C557 489 583 454 588 425C593 396 587 367 580 345C573 323 551 308 546 292C541 276 542 262 548 248C554 234 574 221 582 205C590 189 596 168 594 150C592 132 581 110 568 98C555 86 533 75 515 75z';
/** Šedá postava: čelní a zadní z mapy svalů, boční vlastní tvar. */
const mfig=(a,c='b')=>`<path class="${c}" d="${a=='s'?SIDE:BODY[a].o}"/>`;
/** Tři místa na dnešní fotky. Šedá postava = ještě chybí. */
const pslots=ts=>`<div class="me-ps">${ANG.map(([a,n])=>{const p=S.pics.find(p=>(p.a||'f')==a&&key(p.ts)==key(ts||Date.now()));return`<label class="me-pt">${p?`<img src="${E(imgUrl(p.id))}" alt="${n}">`:`<svg viewBox="190 30 640 1460" aria-hidden="true">${mfig(a)}</svg>`}<small>${n}</small><input type="file" accept="image/*" data-file="mpic" data-i="${a}" aria-label="${n} photo"></label>`}).join('')}</div>`;
Z.pnew=o=>head('Add photos',{x:1})+`<div class="me">${pslots(o.ts)}${card(`<div class="row"><span class="rt">Date</span>${mdate(o.ts,'mpd',0)}</div>`)}</div>`;
ON.mpd=t=>{const o=topv();o.ts=mts(t.value,o.ts);t.previousElementSibling.textContent=mdt(o.ts,0)};
ON.mpic=async(file,t)=>{const a=t.dataset.i,ts=topv()?.ts||Date.now();try{const id=await imgSave(await shrink(file,1440,.85)),old=S.pics.find(p=>(p.a||'f')==a&&key(p.ts)==key(ts));const n={id,ts,a};mPicPut(n,old);hap('success');if(topv()?.v=='photos')push('pnew');else draw();if(old)toast('Photo replaced',()=>mPicPut(old,n))}catch(e){toast(err(e))}};
/** Přidá fotku místo jiné (nebo žádné) a drží pořadí podle data. */
const mPicPut=(p,old)=>{S.pics=[...S.pics.filter(q=>q!=old&&q!=p),p].sort((x,y)=>x.ts-y.ts);if(old)mPicGone([old.id])};
/** Soubor smazané fotky zmizí až po chvíli, aby šlo smazání vrátit. Každé smazání čeká svůj čas, seznam S.me.pdel přežije zavření aplikace. */
const mPicGone=ids=>{ids=ids.filter(i=>i&&!/^data:/.test(i));if(!ids.length)return;S.me.pdel=[...(S.me.pdel||[]),...ids];save();setTimeout(()=>mPicClean(ids),2e4)},mPicUsed=i=>mImgs().includes(i),mPicClean=(ids=S.me.pdel||[])=>{if(!ids.length)return;S.me.pdel=(S.me.pdel||[]).filter(i=>!ids.includes(i));for(const i of ids)if(!mPicUsed(i))imgDel(i);save()};
Z.photos=o=>{const L=[...S.pics].sort((a,b)=>key(a.ts)==key(b.ts)?'fsb'.indexOf(a.a||'f')-'fsb'.indexOf(b.a||'f'):b.ts-a.ts),M=new Map();for(const p of L){const k=fmt(p.ts,{month:'long',year:'numeric'});M.has(k)?M.get(k).push(p):M.set(k,[p])}
 return head('Progress photos',{r:(ANG.some(([a])=>mPicOf(a).length>1)?hb('arrow.left.arrow.right','pcmp','','Compare'):'')+(L.length?hb('plus','pnew','','Add photos'):'')})+`<div class="me">${L.length?[...M].map(([k,a])=>`<div class="sec"><h2>${k}</h2></div><div class="me-ps">${a.map(p=>`<button class="me-pt" data-a="pshow" data-i="${E(p.id)}"><img loading="lazy" src="${E(imgUrl(p.id))}" alt="${angN(p.a)}, ${dt(p.ts)}"><small>${fmt(p.ts,{day:'numeric',month:'short'})}${mpW(p)?', '+mpW(p):''}</small></button>`).join('')}</div>`).join(''):pslots(0)}</div>`};
const picOf=i=>S.pics.find(p=>p.id==i),mPicOf=a=>S.pics.filter(p=>(p.a||'f')==a);
Z.pshow=o=>{const p=picOf(o.id);if(!p)return head('Photo');return head(angN(p.a),{r:hb('ellipsis','pmenu','','More')})+`<div class="me"><img class="me-big" src="${E(imgUrl(p.id))}" alt="${angN(p.a)}">${card(`<div class="row"><span class="rt">Date</span>${mdate(p.ts,'mpe',0)}</div>`+(S.wt.length?row('Weight',{v:mpW(p)}):''))}</div>`};
ON.mpe=t=>{const p=picOf(topv().id);p.ts=mts(t.value,p.ts);S.pics.sort((a,b)=>a.ts-b.ts);MEM.clear();t.previousElementSibling.textContent=mdt(p.ts,0);save()};
/** Porovnání: o.g úhel, o.a a o.b id fotek, o.m 1 = vedle sebe, o.x poloha předělu v %. */
Z.pcmp=o=>{const by=mPicOf;if(!o.g||by(o.g).length<2)o.g=[...ANG].sort((a,b)=>by(b[0]).length-by(a[0]).length)[0][0];const L=by(o.g);if(!L.some(p=>p.id==o.a))o.a=L[0]?.id;if(!L.some(p=>p.id==o.b))o.b=L.at(-1)?.id;const a=picOf(o.a),b=picOf(o.b);if(!a||!b||L.length<2)return head('Compare')+empty('Add a second photo from the same side.');
 const sl=(p,k)=>`<label class="me-cs"><span>${dt(p.ts)}<small>${mpW(p)}</small></span><select data-ch="pcs" data-mk="${k}" aria-label="Date">${L.map(q=>`<option value="${E(q.id)}" ${q.id==p.id?'selected':''}>${dt(q.ts)}</option>`).join('')}</select></label>`,n=Math.abs(dayDiff(key(a.ts),key(b.ts))),dw=S.wt.length?bwAt(b.ts+DAY/2)-bwAt(a.ts+DAY/2):0;
 return head('Compare',{r:hb(o.m?'slider.horizontal.3':'arrow.left.arrow.right','pcm','',o.m?'Slider':'Side by side')})+`<div class="me">${ANG.filter(q=>by(q[0]).length>1).length>1?seg(ANG.filter(q=>by(q[0]).length>1),o.g,'pcg'):''}${o.m?`<div class="me-two"><img src="${E(imgUrl(a.id))}" alt="${dt(a.ts)}"><img src="${E(imgUrl(b.id))}" alt="${dt(b.ts)}"></div>`:`<div class="me-cmp" style="--x:${o.x??50}%"><img src="${E(imgUrl(b.id))}" alt="${dt(b.ts)}"><img class="ov" src="${E(imgUrl(a.id))}" alt="${dt(a.ts)}"><i></i></div>`}
 <div class="me-cr">${sl(a,'a')}<span class="t13 dim">${n<14?pl(n,'day'):pl(r(n/7),'week')}${S.wt.length?`<br><b>${wsig(dw)||'0'} kg</b>`:''}</span>${sl(b,'b')}</div></div>`};
ON.pcs=t=>{topv()[t.dataset.mk]=t.value;draw()};
Object.assign(A,{pnew(){push('pnew',{})},pshow(i){push('pshow',{id:i})},pcmp(){push('pcmp',{})},pcm(){const o=topv();o.m=o.m?0:1;draw()},pcg(i){const o=topv();o.g=i;o.a=o.b='';draw()},
 pmenu(_,el){const p=picOf(topv().id);if(p)return menu(el,[S.pics.filter(q=>(q.a||'f')==(p.a||'f')).length>1&&['Compare',()=>{const L=S.pics.filter(q=>(q.a||'f')==(p.a||'f'));push('pcmp',{g:p.a||'f',a:p==L.at(-1)?L[0].id:p.id,b:L.at(-1).id})},{ic:'arrow.left.arrow.right'}],...ANG.map(([a,n])=>[n,()=>{p.a=a;draw()},{on:(p.a||'f')==a}]),['Delete',()=>{S.pics=S.pics.filter(q=>q!=p);pop();mPicGone([p.id]);toast('Photo deleted',()=>mPicPut(p))},{x:1,ic:'trash'}]])}});
{const mv=e=>{const c=e.target.closest?.('.me-cmp');if(!c||e.type=='pointermove'&&!e.buttons)return;const b=c.getBoundingClientRect(),x=clamp((e.clientX-b.left)/b.width*100,0,100);c.style.setProperty('--x',x+'%');const o=topv();if(o)o.x=r(x)};document.addEventListener('pointerdown',mv);document.addEventListener('pointermove',mv,{passive:true})}

// ---------- kroky ----------
const mstepAvg=()=>{const a=Array.from({length:7},(_,i)=>S.steps[addD(tk(),-1-i)]).filter(x=>x>0);return a.length?r(avg(a)):0};
/** Načte kroky za 7 dní. Větší uložené číslo se nikdy nepřepíše menším (nejstarší den bývá neúplný). */
const mstepLoad=async()=>{const L=await nat('steps')||[];for(const d of L){const k=key(d.day);S.steps[k]=Math.max(S.steps[k]||0,r(d.steps))}S.me.st=1};
Z.steps=o=>{const D=o.n||7,a=Array.from({length:D},(_,i)=>{const k=addD(tk(),i-D+1);return[k,S.steps[k]||0]}),all=a.filter(q=>q[1]);
 return head('Steps',{})+`<div class="me">${all.length?card(`<div class="me-st"><b class="n28">${nb(avg(all.map(q=>q[1])))}</b> <span class="dim">a day</span></div>`+cols(a.map(([k,v],i)=>[D==7?fmt(kd(k),{weekday:'narrow'}):i%7==D%7-1||i==D-1?kd(k).getDate():'',v,k==tk()?'lo':'']),{h:96,fm:D==7?v=>nb(v):0})+seg([[7,'Week'],[28,'4 weeks']],D,'stepn'),'p me-c'):S.me.st?empty('No steps recorded yet'):empty('Count steps with this iPhone',NV?'Turn on':'','stepon')}${o.e?`<p class="note me-warn">${E(o.e)}</p>`:''}</div>`};
Object.assign(A,{stepn(i){topv().n=+i;draw()},async stepon(){const o=topv();try{await mstepLoad();o.e=''}catch(e){o.e=err(e)}draw()}});

// ---------- první spuštění ----------
const mEmpty=()=>!S.hist.length&&!Object.keys(S.log).length&&!S.rout.length;
Z.hello=()=>{const m=S.me,d=[S.hist.length>0,!!(m.age&&m.h&&S.wt.length),S.goal>0],st=(i,t)=>`<h2 class="me-g"><span class="me-hn">${DRAW.tally([d.map((x,j)=>j==i?(x?1:3):x?1:0)],14)}</span>${t}</h2>`;
 return head('Set up',{x:1})+`<div class="me">${st(0,'History')}${card(row('Import from Hevy',{a:'mego',i:'imp',v:S.hist.length?pl(S.hist.length,'workout'):'CSV'})+(NV&&mEmpty()?row('Restore from a folder',{a:'bkdir',ch:1}):''))}
 ${st(1,'Body')}${card(mSex()+mfld('age')+mfld('h')+row('Weight',{a:'mego',i:'weight',v:S.wt.length?f(bw(),1)+' kg':'–'})+mAct())}
 ${st(2,'Food')}${card(row('Daily targets',{a:'mego',i:'targets',v:mTarget()}))}${btn('Done','close')}</div>`};

// ---------- o aplikaci ----------
const MIT=c=>`${c}\n\nPermission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.`;
/** [název, licence, text]. */
const LIC=[['BLS 4.0, foods','CC BY 4.0','Bundeslebensmittelschlüssel 4.0, Max Rubner-Institut, Karlsruhe.\nDOI 10.25826/Data20251217-134202-0\ncreativecommons.org/licenses/by/4.0\n\nNames translated, nutrients reduced to the ones NYX shows.'],
 ['Open Food Facts, packaged foods','ODbL 1.0','Open Food Facts contributors, openfoodfacts.org\nDatabase: Open Database License, opendatacommons.org/licenses/odbl/1-0\nContents: Database Contents License.'],
 ['USDA FoodData Central','Public domain','U.S. Department of Agriculture, Agricultural Research Service. fdc.nal.usda.gov'],
 ['MuscleMap, body shapes','MIT',MIT('Copyright (c) 2026 Jsplice / MuscleMap contributors')],
 ['Lucide, icons','ISC','Copyright (c) Lucide Contributors. Portions Copyright (c) Cole Bemis (Feather, MIT).\n\nPermission to use, copy, modify, and/or distribute this software for any purpose with or without fee is hereby granted, provided that the above copyright notice and this permission notice appear in all copies.\n\nTHE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.'],
 ['Qwen, photo recognition','Apache 2.0','Copyright Alibaba Cloud. Licensed under the Apache License 2.0.\nwww.apache.org/licenses/LICENSE-2.0'],
 ['MLX','MIT',MIT('Copyright (c) 2023-2026 Apple Inc.')]];
const mExp=()=>{const t=MI?.expires;if(!t)return'';const n=Math.ceil((t-Date.now())/DAY);return n<0?'See siboot':`${fmt(t,{day:'numeric',month:'short'})}, ${n<1?'today':'in '+pl(n,'day')}`};
/** Verze obrazovek (App/WebUpdate.swift): stav se ptá aplikace, dokud se stahuje. */
let WEB=null;const mWebLoad=async()=>{try{WEB=await nat('web')}catch(e){return log('web: '+err(e))}if(topv()?.v!='about')return;draw();if(WEB?.busy)setTimeout(mWebLoad,700)};
let webAt=0;const mWeb=()=>{const w=WEB;if(Date.now()-webAt>3e3){webAt=Date.now();setTimeout(mWebLoad)}if(!w)return'';const s=w.busy?(w.part?`Downloading, ${Math.round(w.part*100)} %`:'Checking'):w.err?E(w.err):w.ready?'A newer one is downloaded':w.checked?'Up to date, checked '+fmt(w.checked,{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}):'Not checked yet';
 return card(row('Version '+w.version,{s})+(w.ready?row(`Use version ${w.ready} now`,{a:'mwebuse',s:'Otherwise it starts with the next launch',ch:1}):'')+(w.busy?'':row('Check now',{a:'mwebcheck'}))+row('Update automatically',{s:'Screens and food database only',r:`<input type="checkbox" class="sw" aria-label="Update automatically" data-on="mwebauto" ${w.auto?'checked':''}>`}))};
Object.assign(A,{async mwebcheck(){await nat('webcheck');await mWebLoad()},async mwebuse(){if(S.act)return toast('Finish the workout first');if(!await flush())return;if(!await nat('webuse'))toast('It could not be used')}});
ON.mwebauto=t=>nat('webauto',{on:t.checked}).then(mWebLoad,e=>toast(err(e)));
Z.about=()=>{const i=MI||{},yn=(t,v,a,b)=>v==null?'':row(t,{v:v?a:b});return head('About',{})+`<div class="me">${card([row('NYX',{v:i.version?E(i.version)+(i.build?` (${E(i.build)})`:''):'Preview'}),i.expires?row('Refresh by',{v:mExp()}):'',yn('Extra memory for the model',i.memory??i.mem,'Allowed','Not allowed'),yn('Steps',NV?S.me.st:null,'Allowed','Off'),NV?row('Check this iPhone',{a:'mcheck',ch:1}):''].filter(Boolean).join(''))}
 ${NV?mWeb():''}${mgr('Data and licences',LIC.map((q,k)=>row(q[0],{a:'lic',i:k,v:q[1]})))}</div>`};
Z.lic=o=>head(LIC[o.i][0].split(',')[0])+`<div class="me">${card(`<p class="me-tx">${E(LIC[o.i][2])}</p>`,'p')}</div>`;
// Kontrola telefonu (jen v aplikaci). Do zprávy nepatří jídlo, váha ani fotky, texty v uvozovkách z chyb se proto vynechají.
let MCK=null;const MCS={ok:'OK',warn:'Check',fail:'Problem',skipped:'Not tested'},MCO={fail:0,warn:1,ok:2,skipped:3};
const mErrs=()=>ERR.slice(-5).map(e=>e.replace(/"[^"]*("|$)/g,'"…"').replace(/\s+/g,' ').slice(0,200));
const mFoods=()=>Promise.race([dbReady().then(()=>({state:'ok',detail:'Loaded'})),new Promise(q=>setTimeout(q,1e4,{state:'fail',detail:'Did not load in 10 seconds'}))]).catch(e=>({state:'fail',detail:err(e)})).then(q=>({name:'Food database',...q}));
const mRun=async()=>{const me=MCK={L:null};let L;try{L=await nat('selfcheck')||[]}catch(e){L=[{name:'This check',state:'fail',detail:err(e)}]}L=[...L,await mFoods()];const x=mErrs();L.push({name:'Errors since start',state:x.length?'warn':'ok',detail:x.join('\n')||'None'});
 me.at=Date.now();me.L=L;const dr=()=>{me.L.sort((a,b)=>MCO[a.state]-MCO[b.state]);if(MCK==me&&topv()?.v=='check')draw()};dr();
 // Cesty pro fotku se zkoušejí doopravdy, model v telefonu může trvat i minutu.
 await aiStat().catch(()=>0);await aiCheck(q=>{const i=me.L.findIndex(x=>x.name==q.name);if(i<0)me.L.push(q);else me.L[i]=q;dr()},()=>MCK==me&&topv()?.v=='check')};
const mReport=()=>['NYX check, '+new Date(MCK.at).toISOString().slice(0,16).replace('T',' ')+' UTC',...MCK.L.map(q=>`[${q.state}] ${q.name}: ${q.detail}`)].join('\n');
Z.check=()=>{const L=MCK?.L,n=k=>L.filter(q=>q.state==k).length;if(!L)return head('Check this iPhone')+`<div class="me">${note('Checking, up to 10 seconds.')}</div>`;
 const bad=n('fail'),w=n('warn');return head('Check this iPhone',{r:hb('square.and.arrow.up','mckshare','','Share')})+`<div class="me me-ck">${note(bad||w?[bad&&pl(bad,'problem'),w&&w+' to check'].filter(Boolean).join(', ')+'. Copy the report and send it.':'Everything tested works.')}<button class="fill" data-a="mckcopy">Copy report</button>
 ${card(L.map(q=>row(q.name,{s:E(q.detail),v:MCS[q.state]||E(q.state),c:q.state=='fail'?'bad':''})).join(''))}</div>`};
Object.assign(A,{lic(i){push('lic',{i:+i})},mcheck(){push('check');mRun()},mckshare(){if(MCK?.L)meShare('nyx-check.txt',mReport())},mckcopy(){nat('copy',{text:mReport()}).then(()=>toast('Report copied'),e=>toast(err(e)))}});

// ---------- po startu ----------
if(NV)READY.push(async()=>{try{MI=await nat('info');if(MI?.expires)MSG=(await nat('signature'))?.on}catch(e){log('info: '+err(e))}await mBacks();mPicClean();if(S.me.st&&!window.DEMO)await mstepLoad().catch(e=>log('steps: '+err(e)));if(!S.me.hello&&!window.DEMO){S.me.hello=1;if(mEmpty()&&!S.stk.length&&S.tab!=0)return push('hello');save()}if(S.tab==3)draw()});
/** Ukázka: míry, postavy místo fotek, kroky. Volá demo(). */
function demoMe(){S.me.nm='Honza';
 const T=n=>+kd(addD(tk(),-n))-4*36e5;S.body=[[98,15.5,37.6,117,101,36.1,36.6,82.5,96.5,57,57.4],[70,15,37.8,118,101.8,36.5,37,82,96.6,57.4,57.9],[41,14.6,38,119,102.6,36.9,37.4,81.8,97,58,58.3],[12,14.2,38.1,120,103.4,37.4,37.8,81.5,97.2,58.6,58.8]].map(([n,fat,neck,sh,chest,armL,armR,waist,hips,thL,thR])=>({ts:T(n),fat,neck,sh,chest,armL,armR,waist,hips,thL,thR}));
 const pic=(a,k)=>'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="480" height="640" viewBox="-40 20 1104 1472"><path fill="#2b2b2d" d="M-40 20h1104v1472H-40z"/><path transform="translate(512 0) scale(${k} 1) translate(-512 0)" fill="${k<1?'#6b6a66':'#a5a29b'}" d="${a=='s'?SIDE:BODY[a].o}"/></svg>`);
 S.pics=[[97,.94],[41,.98],[12,1.04]].flatMap(([n,k])=>ANG.map(([a])=>({ts:T(n),a,id:pic(a,k)}))).filter((p,i)=>i!=4);
 for(let i=0;i<40;i++)S.steps[addD(tk(),-i)]=5200+(i*3761)%6100}
