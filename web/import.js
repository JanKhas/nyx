'use strict';
// Forma, import z Hevy, Strongu a ze zálohy, export zpět do formátu Hevy.
//   push('imp') obrazovka importu, A.opened() soubor otevřený z jiné aplikace, impOpen(název, text) rozpozná a připraví náhled.
//   expHevy() a expMeas() vrací CSV, sdílí je obrazovka Data v me.js. impUndo(id) vrátí celý import.
// Stav: S.imps [{id,at,kind,file,n,ex,hv,rout,fold,folds,wt,body}] = co který import přidal, aby šel kdykoli vrátit.
//   hist[].src 'hevy'|'strong', hist[].imp id importu; ex[].hv [názvy v Hevy], podle nich se příště cvik najde i po přejmenování.
defs({imps:[]});

// ---------- čtení ----------
const LBKG=.45359237,MIKM=1.609344,rn=(x,d)=>Math.round((x+Number.EPSILON)*10**d)/10**d;
/** CSV podle RFC 4180 na {h hlavička, R řádky, at začátky řádků}. Oddělovač pozná, konce řádků v uvozovkách nechá. raw = uvnitř textu jsou nezdvojené uvozovky.
 *  cut = index posledního řádku, když soubor končí uprostřed něj (jinak -1), long = řádky s buňkami navíc mají posunuté sloupce. */
function impCSV(t,raw){
 if(t.charCodeAt(0)==0xfeff)t=t.slice(1);
 t=t.replace(/^\s*[\r\n]+/,'');let i=0,open=0;const sm=t.match(/^"?sep=(.)"?\r?\n/i);if(sm)i=sm[0].length;
 const e1=t.slice(i).search(/[\r\n]/),h0=(e1<0?t.slice(i):t.slice(i,i+e1)).replace(/"[^"]*"/g,''),D=sm?sm[1]:[',',';','\t'].map(c=>[h0.split(c).length,c]).sort((a,b)=>b[0]-a[0])[0][1],dc=D.charCodeAt(0),n=t.length,R=[],at=[];
 let row=[],st=i;const end=()=>{if(row.length>1||row[0]?.trim()){R.push(row);at.push(st)}row=[]};
 while(i<n){let v,c=t.charCodeAt(i);
  if(c==34){let a=i+1,s='';for(let k=a;;){const e=t.indexOf('"',k);if(e<0){v=s+t.slice(a);i=n;open=1;break}const x=t.charCodeAt(e+1),cl=e+1>=n||x==dc||x==10||x==13;if(cl){v=s+t.slice(a,e);i=e+1;break}if(x==34&&!raw){s+=t.slice(a,e+1);a=k=e+2}else k=e+1}if(raw)v=v.replace(/""/g,'"')}
  else{let e=i;while(e<n&&(c=t.charCodeAt(e))!=dc&&c!=10&&c!=13)e++;v=t.slice(i,e);i=e}
  row.push(v);c=t.charCodeAt(i);
  if(c==dc){i++;if(i>=n)row.push('')}else{if(c==13)i++;if(t.charCodeAt(i)==10)i++;end();st=i}}
 if(row.length)end();
 const h0r=(R.shift()||[]).map(x=>x.trim()),h=h0r.map(x=>x.toLowerCase());at.shift();
 // Konec uprostřed řádku: neuzavřené uvozovky, chybějící buňky bez konce řádku, nebo useknuté RPE (Hevy zná 6 až 10).
 const l=R.length-1,z=R[l],cut=l>=0&&(open||!/[\r\n]$/.test(t)&&(z.length<h.length||z.length==h.length&&h.at(-1)=='rpe'&&/^1$|[.,]$/.test(z.at(-1))))?l:-1;
 // Nezdvojené uvozovky: druhý pokus, jen když nesedí i jiný řádek než ten useknutý.
 if(!raw&&R.some((x,i)=>x.length!=h.length&&i!=cut)){const z=impCSV(t,1),m=z.R.length-1;if(m>=0&&z.R.every((x,i)=>x.length==h.length||i==m&&z.cut==m))return z}
 return{h,H:h0r,R,at,t,cut,long:R.some(x=>x.length==h.length)}}
const IMON={1:'jan ene gen led sty oca янв يناير',2:'feb fev fév uno lut sub фев',3:'mar mär bre мар',4:'apr abr avr dub kwi nis апр',5:'may mai maj mag maig kve май мая',6:'jun jui giu cvn cze haz июн',7:'jul juil lug cvc lip tem июл',8:'aug ag ago aou srp sie agu авг',9:'sep set zar wrz eyl сен',10:'oct okt ott out rij paz eki окт',11:'nov lis kas ноя',12:'dec dez dic des pro gru ara дек'};
const imfold=s=>s.toLowerCase().replace(/ı/g,'i').normalize('NFD').replace(/[\u0300-\u036f]/g,''),IMOF=Object.fromEntries(Object.entries(IMON).flatMap(([k,w])=>w.split(' ').map(x=>[imfold(x),+k]))),imMonth=w=>{w=imfold(w);return IMOF[w.slice(0,4)]||IMOF[w.slice(0,3)]||0};
const IMDQ=/^(\d{1,2}) ([A-Z][a-z]{2}) (\d{4}), (\d{2}):(\d{2})$/,IMDM={Jan:0,Feb:1,Mar:2,Apr:3,May:4,Jun:5,Jul:6,Aug:7,Sep:8,Oct:9,Nov:10,Dec:11};
/** Datum z exportu na místní čas v ms, nebo null. Zná měsíce v jazycích Hevy, 12hodinový čas i ISO. day = stačí den bez hodin, ord = pořadí v číselném datu z impOrd(). */
function impDate(raw,day,ord){const t=impDat(raw,day,ord),y=t==null?0:new Date(t).getFullYear();return y>=1970&&y<2100?t:null}
/** Pořadí dne a měsíce v datech s lomítkem podle celého souboru: 'd', 'm', nebo '' když to nejde poznat. Rozhodují čísla nad 12 (většina). Bez nich to pořadí, ve kterém nic není v budoucnosti a tréninky jsou blíž u sebe: 9/3 a 7/3 jsou spíš dva dny v březnu než září a červenec. Takový odhad se v náhledu ukáže a jde přepnout: C.od = {v pořadí, s příklad data}. */
const impOrd=(C,i)=>{let e='',ap=0;const n=[0,0],L=[];for(const v of C.R){const m=/^\s*(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(v[i]||'');if(!m)continue;const[a,b,y]=[+m[1],+m[2],+m[3]];if(a>12&&b<13)n[0]++;else if(b>12&&a<13)n[1]++;L.push([a,b,y]);if(a!=b)e||=m[0].trim();if(/\d\s*[ap]\.?m/i.test(v[i]))ap=1}
 if(n[0]||n[1])return n[1]>n[0]?'m':'d';
 const far=k=>{let a0=1/0,b0=0;for(const[a,b,y]of L){const t=Date.UTC(y,(k?a:b)-1,k?b:a);a0=Math.min(a0,t);b0=Math.max(b0,t)}return b0-a0+(b0>Date.now()+2*DAY?1e14:0)},x=L.length&&far(0),z=L.length&&far(1);if(!e)return'';const v=C.ord||(x==z?ap?'m':'d':x<z?'d':'m');C.od={v,s:e};return v};
function impDat(raw,day,ord){
 const q0=IMDQ.exec(raw);if(q0){const m0=IMDM[q0[2]],d0=m0>=0?new Date(+q0[3],m0,+q0[1],+q0[4],+q0[5]):0;if(d0&&d0.getDate()==q0[1])return+d0}
 const s=String(raw||'').replace(/[\u00a0\u202f\u2009]/g,' ').trim();let m,y,mo,d,t=s.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([ap])?/i);
 if(/^\d{4}-\d{2}-\d{2}T.*(Z|[+-]\d{2}:?\d{2})$/.test(s))return+new Date(s)||null;
 if(m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))[,y,mo,d]=m;
 else{const h=s.replace(/\d{1,2}:\d{2}.*$/,''),w=(h.match(/\p{L}{2,}/gu)||[]).map(imMonth).find(Boolean),n=h.match(/\d+/g)||[];y=n.find(x=>x.length==4);
  if(w){mo=w;d=n.find(x=>x.length<3)}else if(n.length>2)n[0].length==4?[,mo,d]=n:/\//.test(h)&&(ord?ord=='m':+n[1]>12||(t&&t[4]))?[mo,d]=n:[d,mo]=n}
 if(!y||!mo||!d||!t&&!day)return null;
 let H=t?+t[1]:0;if(t?.[4])H=H%12+(/p/i.test(t[4])?12:0);const q=new Date(+y,mo-1,+d,H,t?+t[2]:0,t?.[3]?+t[3]:0);return q.getDate()==d&&q.getMonth()==mo-1?+q:null}
/** Číslo z buňky: prázdné je null, čárka i tečka jako desetinná. */
const impN=v=>{if(v==null||v==='')return null;const q=+v;if(q===q&&v.trim())return Number.isFinite(q)?q:null;if((v=v.trim())==='')return null;v=v.replace(/\s/g,'');if(v.includes(','))v=v.includes('.')?(v.indexOf(',')<v.indexOf('.')?v.replace(/,/g,''):v.replace(/\./g,'').replace(',','.')):v.replace(',','.');v=+v;return Number.isFinite(v)?v:null};
const IMST={normal:'N',warmup:'W',warm_up:'W',dropset:'D',drop_set:'D',drop:'D',failure:'F'};
const impCol=(h,...a)=>{for(const q of a){const i=h.findIndex(x=>q instanceof RegExp?q.test(x):x==q);if(i>=0)return i}return-1};
/** Buňka s číslem, které nejde přečíst: text pro chybu, jinak ''. */
const impNaN=(v,I)=>{for(const i of I)if(i>=0&&v[i]&&+v[i]!=+v[i]&&impN(v[i])==null&&!/^\s*(-+|–|null|nan|n\/a)?\s*$/i.test(v[i]))return`Number not understood: ${v[i].slice(0,40)}`;return''};
/** Proč řádek nejde použít kvůli tvaru, jinak ''. Prázdné buňky na konci smí chybět (Excel je vynechává), opakování ne. */
const impRow=(C,v,k,rp)=>k==C.cut?'The file ends in the middle of this row':v.length>C.h.length&&C.long?'Too many cells in this row':v.length<C.h.length&&v.length<=rp?'This row is incomplete':'';
/** Je useknutý řádek k (sloupce I) pokračováním předchozího tréninku? Poslední buňka může být jen začátek. */
const impSame=(C,k,I)=>{const v=C.R[k],p=C.R[k-1];return!!p&&I.every(i=>i<0||i>=v.length||(i==v.length-1?(p[i]||'').startsWith(v[i]):p[i]===v[i]))};
/** Co je to za soubor: {kind:'hevy'|'meas'|'strong'|'forma'|'other', why}. */
function impKind(t){
 const s=t.slice(0,4000).replace(/^\ufeff/,'').trimStart();if(!s)return{kind:'other',why:'The file is empty.'};
 if(s[0]=='{'||s[0]=='['){let o;try{o=JSON.parse(t.replace(/^\ufeff/,''))}catch{return{kind:'other',why:'This looks like a damaged JSON file.'}}return Array.isArray(o?.hist)&&Array.isArray(o?.ex)&&o.v>=2?{kind:'forma',o}:{kind:'other',why:'This JSON file is not a NYX backup.'}}
 if(s.startsWith('PK'))return{kind:'other',why:'This is a zip archive. Unpack it first and choose the CSV inside.'};
 if(/[\0-\x08\x0e-\x1f\ufffd]/.test(s))return{kind:'other',why:'This is not a text file. Choose the CSV from Hevy.'};
 if(/^<(!doctype|html)/i.test(s))return{kind:'other',why:'This is a web page, not an export.'};
 const h=impCSV(s.split(/\r?\n/).slice(0,3).join('\n')).h,H=q=>impCol(h,...q)>=0;
 if(H(['start_time'])&&H(['exercise_title'])&&H(['set_index']))return{kind:'hevy'};
 if(H(['exercise name'])&&H(['date'])&&H(['set order']))return{kind:'strong'};
 if(H(['date','measured_at','start_time'])&&h.some(x=>IMEA.test(x)))return{kind:'meas'};
 return{kind:'other',why:h.length>1?`Columns “${h.slice(0,3).join(', ')}” are not from Hevy, Strong or NYX.`:'This is not an export from Hevy, Strong or NYX.'}}
/** Staví tréninky z řádků: add(řádek) s poli už převedenými na kg, km a sekundy. */
const impBuild=()=>{const W=[],K=new Map,tot={w:0,s:0,r:0,v:0};let w=null,ka,kb,kc,it=null,px=-1;
 return{W,tot,
  /** Rozepsaná položka, když patří ke stejnému tréninku a cviku. */
  cur:(a,b,x)=>w&&a===ka&&b===kb&&it?.title===x?it:null,
  /** Vynechá trénink posledního řádku, když začal v a. Neúplný by po novém exportu zůstal v historii jako hotový. */
  drop(a){const q=w;if(!q||a!==ka)return null;W.splice(W.indexOf(q),1);tot.w--;for(const i of q.items)for(const s of i.sets){tot.s--;tot.r-=s.r||0;tot.v=rn(tot.v-(s.w||0)*(s.r||0),6)}w=null;return q},
  add(a,b,c,mk,o){
  if(!w||a!==ka||b!==kb||c!==kc){ka=a;kb=b;kc=c;const k=a+'\0'+b+'\0'+c;w=K.get(k);if(!w){w=mk();K.set(k,w);W.push(w);tot.w++}it=null}
  // Nový blok cviku: jiný název, nebo číslo série začalo znovu.
  if(!it||it.title!==o.title||o.x!=null&&px!=null&&o.x<=px){it={title:o.title,note:o.note||'',sg:o.sg,sets:[]};w.items.push(it);px=-1}
  if(o.x!=null)px=o.x;if(o.note&&!it.note)it.note=o.note;
  const s={t:o.t};if(o.w!=null)s.w=o.w;if(o.r!=null)s.r=o.r;if(o.s!=null)s.s=o.s;if(o.d!=null)s.d=o.d;if(o.rpe!=null&&o.rpe>0&&o.rpe<=10)s.rir=rn(10-o.rpe,1);it.sets.push(s);
  tot.s++;tot.r+=o.r||0;tot.v+=(o.w||0)*(o.r||0)}}};
function impHevy(C){
 const h=C.h,c=n=>impCol(h,n),T=c('title'),A0=c('start_time'),B0=c('end_time'),DS=c('description'),XT=c('exercise_title'),SG=c('superset_id'),NT=c('exercise_notes'),IX=c('set_index'),TY0=c('set_type'),KG=c('weight_kg'),LB=impCol(h,/^weight_lbs?$/),RP=c('reps'),KM=c('distance_km'),MI=impCol(h,/^distance_mi(les)?$/),ME=impCol(h,/^distance_m(eters)?$/),SE=c('duration_seconds'),PE=c('rpe'),B=impBuild(),bad=[],DC=new Map,od=impOrd(C,A0),date=s=>{let v=DC.get(s);if(v===undefined)DC.set(s,v=impDate(s,0,od));return v},num1=(v,i)=>i<0?null:impN(v[i]);
 const NU=[KG,LB,RP,KM,MI,ME,SE].filter(i=>i>=0);let cut=null;C.R.forEach((v,k)=>{const no=impRow(C,v,k,RP)||impNaN(v,NU);if(no){bad.push({k,why:no});if(k==C.cut)cut={w:impSame(C,k,[T,A0,B0])?B.drop(C.R[k-1][A0]):null};return}
  const a=date(v[A0]),x=(v[XT]||'').trim();if(a==null||!x){bad.push({k,why:x?`Date not understood: ${v[A0]||'empty'}`:'No exercise name'});return}
  const kg0=num1(v,KG),lb=num1(v,LB),km=num1(v,KM),mi=num1(v,MI),me=num1(v,ME),wt0=kg0!=null?rn(kg0,4):(lb==null?null:rn(lb*LBKG,2)),ds=km??(mi==null?me==null?null:rn(me/1e3,4):rn(mi*MIKM,3));
  B.add(v[A0],v[T]||'',v[B0]||'',()=>{const b=B0<0?null:date(v[B0]);return{name:(v[T]||'').trim()||'Workout',ts:a,dur:b>a?r((b-a)/1e3):0,note:DS<0?'':(v[DS]||'').trim(),items:[]}},
   {title:x,note:NT<0?'':(v[NT]||'').trim(),sg:SG<0?'':(v[SG]||'').trim(),x:num1(v,IX),t:IMST[v[TY0]]||IMST[(v[TY0]||'normal').trim().toLowerCase()]||'N',w:wt0,r:num1(v,RP),s:num1(v,SE),d:ds,rpe:num1(v,PE)})});
 return{kind:'hevy',od:C.od,cut,W:B.W,tot:B.tot,bad:impBad(C,bad),lb:KG<0&&LB>=0}}
/** Strong: tři rozložení, váha někdy bez jednotky (unit se zeptá), nula v čase a vzdálenosti znamená prázdno. */
function impStrong(C,unit){
 const h=C.h,c=(...n)=>impCol(h,...n),D=c('date'),WN=c('workout name'),DU=c('workout duration',/^duration/),EX=c('exercise name'),SO=c('set order'),WE=c('weight',/^weight \(/),WU=c('weight unit'),RP=c('reps'),PE=c('rpe'),DI=c('distance',/^distance \(/),DX=c('distance unit'),SE=c('seconds'),NT=c('notes'),WT=c('workout notes'),B=impBuild(),bad=[],od=impOrd(C,D),suf=i=>(h[i]?.match(/\(([^)]+)\)/)?.[1]||'').toLowerCase(),num1=(v,i)=>i<0?null:impN(v[i]);
 const known=suf(WE)||WU>=0,secs=s=>{s=String(s||'').trim();if(/^\d+$/.test(s))return+s;let t=0;for(const[,n,u]of s.matchAll(/(\d+)\s*([hms])/g))t+=n*{h:3600,m:60,s:1}[u];return t};
 let cut=null,pn=null;C.R.forEach((v,k)=>{const so=(v[SO]||'').trim(),rest=/^(rest timer|note)$/i.test(so),no=impRow(C,v,k,rest?-1:RP)||(rest?'':impNaN(v,[WE,RP,DI,SE]));if(no){bad.push({k,why:no});if(k==C.cut)cut={w:impSame(C,k,[D,WN])?B.drop(C.R[k-1][D]):null};return}
  const x=(v[EX]||'').trim();
  // Poznámka ke cviku na vlastním řádku, před sériemi nebo za nimi.
  if(rest){const t=/^note$/i.test(so)&&NT>=0?(v[NT]||'').trim():'';if(t){const q=B.cur(v[D],v[WN]||'',x);if(q)q.note=q.note?q.note+'\n'+t:t;else pn={d:v[D],x,t}}return}
  const a=impDate(v[D],0,od);let nt=NT<0?'':(v[NT]||'').trim();if(pn){if(pn.d===v[D]&&pn.x===x)nt=nt?pn.t+'\n'+nt:pn.t;pn=null}if(a==null||!x){bad.push({k,why:x?`Date not understood: ${v[D]||'empty'}`:'No exercise name'});return}
  const u=(suf(WE)||(WU>=0&&v[WU])||unit||'kg').toLowerCase(),lb=/lb|pound/.test(u),du=(suf(DI)||(DX>=0&&v[DX])||(unit=='lb'?'mi':'km')).toLowerCase(),w=num1(v,WE),d=num1(v,DI)||null,s=num1(v,SE)||null;
  B.add(v[D],v[WN]||'','',()=>({name:(v[WN]||'').trim()||'Workout',ts:a,dur:DU<0?0:secs(v[DU]),note:WT<0?'':(v[WT]||'').trim(),items:[]}),
   {title:x,note:nt,sg:'',x:/^\d+$/.test(so)?+so:null,t:{w:'W',d:'D',f:'F'}[so.toLowerCase()]||'N',w:w?rn(Math.abs(w)*(lb?LBKG:1),2):null,r:num1(v,RP)||(d||s?null:num1(v,RP)),s,d:d==null?null:/^mi/.test(du)?rn(d*MIKM,3):/^m(eter|etre)?s?$/.test(du)?rn(d/1e3,4):d,rpe:num1(v,PE)});
  if(WT>=0&&v[WT]){const q=B.W.at(-1);if(!q.note)q.note=v[WT].trim()}});
 return{kind:'strong',od:C.od,cut,W:B.W,tot:B.tot,bad:impBad(C,bad),ask:!known}}
/** Přeskočené řádky s číslem řádku v souboru. */
const impBad=(C,a)=>{let p=0,n=1;return a.map(({k,why})=>{for(;p<C.at[k];p++)if(C.t.charCodeAt(p)==10)n++;return{line:n,why}})};

const IMEA=/^(left[_ ]|right[_ ])?(weight|lean[_ ]mass|body[_ ]fat|fat|neck|shoulders?|chest|biceps?|forearms?|abdomen|waist|hips?|thighs?|calf|calves)([_ ]?\(?(percent|%|kg|lbs?|cm|in|inches)\)?)?$/;
/** Míry: název v Hevy bez jednotky -> klíč v S.body podle MM v me.js, x: = vlastní míra podle názvu. */
const IMBO={fat:'fat',lean_mass:'lean',neck:'neck',shoulder:'sh',chest:'chest',left_bicep:'armL',right_bicep:'armR',left_forearm:'faL',right_forearm:'faR',abdomen:'x:Abdomen',waist:'waist',hips:'hips',left_thigh:'thL',right_thigh:'thR',left_calf:'calfL',right_calf:'calfR'};
const imbSet=(o,k,v)=>{if(k[1]==':')(o.x??={})[k.slice(2)]=v;else o[k]=v},imbGet=(o,k)=>k[1]==':'?o.x?.[k.slice(2)]:o[k];
function impMeas(C){
 const D=impCol(C.h,'date','measured_at','start_time'),F=C.h.map((x,i)=>{if(x.startsWith('x:'))return{k:C.H[i],m:1};const m=x.match(IMEA);if(!m)return null;let b=m[2].replace(' ','_').replace('body_fat','fat').replace(/^shoulders$/,'shoulder').replace(/^biceps$/,'bicep').replace(/^(forearm|thigh)s$/,'$1').replace('calves','calf').replace(/^hip$/,'hips');const k=(m[1]||'').replace(' ','_')+b,u=m[4]||'';return{k:b=='weight'?'weight':IMBO[k]||IMBO['left_'+b]||b,m:/lb/.test(u)?LBKG:/^in/.test(u)?2.54:1}}),M=[],bad=[],od=impOrd(C,D),NU=F.flatMap((q,j)=>q?[j]:[]);
 C.R.forEach((v,i)=>{const no=impRow(C,v,i,-1)||impNaN(v,NU);if(no){bad.push({k:i,why:no});return}const ts=impDate(v[D],1,od);if(ts==null){bad.push({k:i,why:`Date not understood: ${v[D]||'empty'}`});return}const o={ts,b:{}};F.forEach((q,j)=>{if(!q)return;const n=impN(v[j]);if(n==null||!n)return;const z=q.m==1?n:rn(n*q.m,q.k=='weight'?2:1);q.k=='weight'?o.kg=z:imbSet(o.b,q.k,z)});if(o.kg||Object.keys(o.b).length)M.push(o)});
 return{kind:'meas',od:C.od,cut:C.cut<0?null:{},M:M.sort((a,b)=>a.ts-b.ts),bad:impBad(C,bad)}}

// ---------- plán importu ----------
// Váha na 4 místa jako při čtení: starší verze ji ukládala nezaokrouhlenou a stejný trénink by vypadal jako změněný.
const impMin=t=>Math.floor(t/6e4),impSig=I=>I.map(i=>i.sets.map(s=>[s.t,s.w==null?'':rn(s.w,4),s.r??'',s.s??'',s.d??''].join()).join(';')).join('|');
/** Typ cviku podle vyplněných sloupců; katalog platí, jen když se s nimi nehádá. F = počty vyplněných {w,r,s,d}, n série. */
function impType(c,F,n){
 const k=q=>F[q]>n*.2,e=k('r')?(k('w')?'wr':'bw'):k('d')?(k('w')?'wd':'dd'):k('s')?(k('w')?'dw':'dur'):'';
 if(!c?.type)return e||'wr';if(!e)return c.type;
 // Bez závaží v názvu, ale se závažím v datech: vlastní cvik na činku nebo stroj, pokud taková varianta existuje.
 if(c.type=='bw'&&e=='wr'&&!c.exact&&catIdx().B.get(catInfo(c.n)?.b)?.some(x=>x.type=='wr'))return'wr';
 const fl=TY[c.type].slice(1);return['w','r','s','d'].every(q=>!k(q)||fl.includes(q))&&(e!='bw'||reps(c)||c.type=='st')?c.type:e}
/** Porovná soubor se stavem: co už v aplikaci je, které cviky se použijí a které vzniknou. */
function impPlan(I){
 // Už importované: stejná minuta začátku a název; stejná minuta u importu nebo se stejným obsahem; stejný název a obsah do jednoho dne s posunem po čtvrthodinách (jiné časové pásmo). Každý trénink v aplikaci pokryje jen jeden ze souboru.
 const byM=new Map,byN=new Map,used=new Set,put2=(M,k,h)=>{const a=M.get(k);a?a.push(h):M.set(k,[h])};for(const h of S.hist){put2(byM,impMin(h.ts),h);put2(byN,nz(h.name),h)}
 const sg=new Map,sig=h=>{let v=sg.get(h);if(v===undefined)sg.set(h,v=impSig(h.items));return v},hit=new Map,go=g=>{for(const w of I.W)if(!hit.has(w)){const h=g(w)?.find;if(h&&!used.has(h)){used.add(h);hit.set(w,h)}}},fr=(a,g)=>({find:a?.find(h=>!used.has(h)&&g(h))});
 if(S.hist.length){go(w=>fr(byM.get(impMin(w.ts)),h=>nz(h.name)==nz(w.name)));go(w=>fr(byM.get(impMin(w.ts)),h=>h.src||sig(h)==impSig(w.items)));go(w=>fr(byN.get(nz(w.name)),h=>Math.abs(h.ts-w.ts)<DAY&&(impMin(h.ts)-impMin(w.ts))%15==0&&sig(h)==impSig(w.items)))}
 I.dup=I.W.filter(w=>hit.has(w)).map(w=>({w,h:hit.get(w).id,diff:sig(hit.get(w))!=impSig(w.items)}));I.add=I.W.filter(w=>!hit.has(w)).sort((a,b)=>a.ts-b.ts);
 const T=new Map,old=new Map((I.T||[]).map(t=>[t.title,t]));
 for(const w of I.add){const seen=new Set;for(const i of w.items){let t=T.get(i.title);if(!t)T.set(i.title,t={title:i.title,n:0,h:0,F:{w:0,r:0,s:0,d:0},ts:0});t.n+=i.sets.length;t.ts=w.ts;if(!seen.has(i.title)){seen.add(i.title);t.h++}for(const s of i.sets){if(s.w)t.F.w++;if(s.r!=null)t.F.r++;if(s.s!=null)t.F.s++;if(s.d!=null)t.F.d++}}}
 const hv=new Map,nm=new Map,ct=new Map,ck=(c,eq)=>c?.n&&c.sure?c.n.replace(/\s*\([^)]*\)$/,'')+'|'+(eq||c.eq):'';
 for(const x of S.ex){for(const q of x.hv||[])hv.set(q.toLowerCase(),x);if(!nm.has(nz(x.name)))nm.set(nz(x.name),x);const k=ck(catFind(x.name),x.eq);if(k&&!ct.has(k))ct.set(k,x)}
 // Dva názvy v jednom souboru jsou dva cviky, i když je katalog zná pod jedním: podobný název se použije, jen když ho soubor sám nemá.
 I.T=[...T.values()].map(t=>{const p=old.get(t.title);if(p?.mine)return{...p,n:t.n,h:t.h,F:t.F,ts:t.ts};
  const c=catFind(t.title),ex=catInfo(t.title);if(c&&ex)c.exact=1;const type=impType(c,t.F,t.n),z=ct.get(ck(c)),x=hv.get(t.title.toLowerCase())||nm.get(nz(t.title))||(z&&![z.name,...z.hv||[]].some(q=>q!=t.title&&T.has(q))?z:null),fit=x&&(x.type==type||reps(x)&&['wr','bw','as'].includes(type));
  t.x={name:t.title,p:c?.p||[],s:c?.s||[],eq:type=='bw'&&c?.type!='bw'?'bez':c?.eq||(type=='wr'?'jin':'bez'),type};
  t.to=fit||x&&hv.get(t.title.toLowerCase())==x?x.id:'';t.why=t.to?'':x?'type':!c?'none':!c.sure?'guess':'';t.sure=!t.why;return t}).sort((a,b)=>a.sure-b.sure||b.n-a.n);
 return I}
let IMP=null;
/** Rozpozná soubor a připraví náhled. Vrací stejný objekt, který drží IMP. ord = pořadí dne a měsíce zvolené v náhledu. */
function impOpen(name,text,unit,ord){
 const k=impKind(text);let I;
 if(k.kind=='hevy'||k.kind=='strong'){const C=impCSV(text);C.ord=ord;I=k.kind=='hevy'?impHevy(C):impStrong(C,unit);I.unit=unit||'kg';if(I.ask||I.od){I.text=text;if((unit||ord)&&IMP?.text===text)I.T=IMP.T}impPlan(I)}
 else if(k.kind=='meas'){const C=impCSV(text);C.ord=ord;I=impMeas(C);I.text=text;const d=new Set(S.wt.map(w=>key(w[0]))),b=new Set(S.body.map(q=>key(q.ts)));I.wt=[];I.body=[];I.old=0;
  // Jeden záznam na den: co už v aplikaci je, zůstane, ze souboru platí poslední hodnota dne.
  const L=new Map;for(const m of I.M){const o=L.get(key(m.ts));L.set(key(m.ts),o?{ts:m.ts,kg:m.kg??o.kg,b:{...o.b,...m.b,...(o.b.x||m.b.x?{x:{...o.b.x,...m.b.x}}:{})}}:m)}
  for(const m of L.values()){const q=key(m.ts);let n=0;if(m.kg&&!d.has(q)&&(typeof mok!='function'||mok('kg',m.kg))){d.add(q);I.wt.push([m.ts,m.kg]);n=1}if(Object.keys(m.b).length&&!b.has(q)){b.add(q);I.body.push({ts:m.ts,...m.b});n=1}if(!n)I.old++}}
 else I={...k};
 I.file=name||'';return IMP=I}
/** Zapíše naplánovaný import do stavu. Vrací záznam pro S.imps. */
function impRun(I){
 const B={id:uid(),at:Date.now(),kind:I.kind,file:I.file,n:0,ex:[],hv:[],rout:[],fold:'',wt:[],body:[]};
 if(I.kind=='meas'){S.wt=[...S.wt,...I.wt].sort((a,b)=>a[0]-b[0]);S.body=[...S.body,...I.body].sort((a,b)=>a.ts-b.ts);B.wt=I.wt.map(w=>w[0]);B.body=I.body.map(b=>b.ts)}
 else{const id={},ex=[...S.ex],mk={};
  for(const t of I.T){if(t.to&&S.ex.some(x=>x.id==t.to)){id[t.title]=t.to;const x=ex.find(q=>q.id==t.to);if(x.name!=t.title&&!x.hv?.includes(t.title)){(x.hv??=[]).push(t.title);B.hv.push([x.id,t.title])}continue}
   // Dva názvy sloučené pod jeden nový cvik.
   const k=nz(t.x.name);if(mk[k]){id[t.title]=mk[k].id;mk[k].hv.push(t.title);continue}
   const x={id:uid(),name:t.x.name,p:[...t.x.p],s:[...t.x.s],eq:t.x.eq,type:t.x.type,step:EQ[t.x.eq][1],img:'',hv:[t.title]};mk[k]=x;ex.push(x);B.ex.push(x.id);id[t.title]=x.id}
  const rid=new Map(S.rout.map(q=>[nz(q.name),q.id]));
  const H=I.add.map(w=>({id:uid(),ts:w.ts,dur:w.dur,name:w.name,rid:rid.get(nz(w.name))||'',note:w.note,items:w.items.map((i,j)=>({ex:id[i.title],...(i.sg!==''&&w.items[j+1]?.sg===i.sg?{ss:1}:{}),note:i.note,sets:i.sets.map(s=>({...s}))})),src:I.kind,imp:B.id}));
  S.ex=ex;S.hist=[...S.hist,...H].sort((a,b)=>a.ts-b.ts);B.n=H.length}
 S.imps.push(B);I.done=B.id;MEM.clear();return B}
/** Vrátí celý import: tréninky, vytvořené cviky, které nic jiného nepoužívá, váhy, míry a rutiny z něj. */
function impUndo(bid){
 const B=S.imps.find(b=>b.id==bid);if(!B)return;const R=new Set(B.rout),wt=new Set(B.wt),bo=new Set(B.body);
 S.hist=S.hist.filter(h=>h.imp!=bid).map(h=>R.has(h.rid)?{...h,rid:''}:h);S.rout=S.rout.filter(q=>!R.has(q.id));
 const fo=new Set([B.fold,...(B.folds||[])]);S.fold=S.fold.filter(f=>!fo.has(f.id)||S.rout.some(q=>q.fold==f.id));
 const use=new Set([...S.hist,...S.rout,...(S.act?[S.act]:[])].flatMap(h=>h.items.map(i=>i.ex))),mk=new Set(B.ex);S.ex=S.ex.filter(x=>!mk.has(x.id)||use.has(x.id));
 for(const[i,t]of B.hv)S.ex=S.ex.map(x=>{if(x.id!=i||!x.hv)return x;const{hv,...o}=x,L=hv.filter(q=>q!=t);return L.length?{...o,hv:L}:o});
 S.wt=S.wt.filter(w=>!wt.has(w[0]));S.body=S.body.filter(b=>!bo.has(b.ts));S.imps=S.imps.filter(b=>b!=B);MEM.clear()}
/** Součty pro kontrolu: soubor proti tomu, co je teď v aplikaci (přidané i dřív importované). */
function impCheck(I){const D=new Set(I.dup.map(d=>d.h)),o={w:0,s:0,r:0,v:0};for(const h of S.hist)if(h.imp==I.done||D.has(h.id)){o.w++;for(const i of h.items)for(const s of i.sets){o.s++;o.r+=s.r||0;o.v+=(s.w||0)*(s.r||0)}}return[['Workouts',I.tot.w,o.w],['Sets',I.tot.s,o.s],['Reps',I.tot.r,o.r],['kg lifted',r(I.tot.v),r(o.v)]].map(q=>[...q,q[1]==q[2]])}

// ---------- rutiny a složky z historie ----------
// CSV z Hevy rutiny ani složky nemá, jen hotové tréninky. hvPlan() je z nich složí, obrazovka hvrt je ukáže k úpravě a hvMake() uloží.
//   A.hvroutines() nebo push('hvrt') otevře, hvCard() je jednorázová nabídka na úvodní stránku Workout ('' = není co nabízet).
// S.hvrt {at kdy uloženo, no 1 = nabídka zavřená, seen [klíče]}: co už jednou viděl, se podruhé samo nezaškrtne.
defs({hvrt:{at:0,no:0,seen:[]}});
const HVOLD=120*DAY,HVGEN=/^((quick|early|late|my|new|rychly|muj|novy) )*((morning|noon|midday|afternoon|evening|night|midnight|lunch|lunchtime|empty|ranni|dopoledni|poledni|odpoledni|vecerni|nocni) )?(workout|training|session|trenink)?$/;
const HVF={U:/\b(upper|vrsek|vrch)/,L:/\b(lower|spodek|spodni)/,P:/\b(push|tlak)/,T:/\b(pull|tah)/,G:/\b(legs?|nohy|quad|hamstring|glute)/,F:/\b(full ?body|cele telo)/,C:/\b(chest|prsa|hrudnik)/,B:/\b(back|zada)/,S:/\b(shoulder|ramena|delt)/,A:/\b(arms?\b|ruce|biceps|triceps)/,O:/\b(torso|trup)/,M:/\b(limbs?|koncetiny)/,X:/\banterior/,Z:/\bposterior/};
/** Název bez data a „(copy)“ na konci a zdvojených mezer; klíč navíc bez velikosti písmen, háčků, mezer a pomlček. */
const hvName=s=>String(s||'').replace(/\s+/g,' ').replace(/(\s*[\s(-]copy( \d+)?\)?)+\s*$/i,'').replace(/[\s,(-]*\b(\d{4}-\d{2}-\d{2}|\d{1,2}[./]\s?\d{1,2}([./]\s?(\d{4}|\d{2}))?\.?)\)?\s*$/,'').trim(),hvKey=s=>nz(hvName(s)).replace(/[\s\-–—_:|,]+/g,'');
const hvGen=s=>HVGEN.test(nz(hvName(s)).replace(/[^a-z ]+/g,' ').replace(/ +/g,' ').trim())&&!/\d/.test(hvName(s)),hvFam=s=>{s=nz(s);return Object.keys(HVF).filter(k=>HVF[k].test(s))};
/** Název bez posledního rozlišení: Upper A -> Upper. */
const hvStem=s=>s.replace(/[\s\-–—:#(]+([A-Fa-f]|\d{1,2}|I{1,3}|IV|V)\)?$/,'')||s;
/** Program před názvem dne: „PPL - Push“ -> PPL. Den, týden a část těla programem nejsou. */
const hvPre=s=>{const m=s.match(/^(.{2,40}?)(?:\s+[-–—|]\s+|:\s+)\S/);return m&&!/^(day|week|den|tyden|workout|trenink)\b/.test(nz(m[1]))&&!hvFam(m[1]).length?m[1].trim():''};
/** Společný konec za částí těla: „Upper Doma“, „Posterior Doma“ -> Doma. Popis zaměření nebo pořadí složkou není. */
const hvSuf=s=>{const w=s.split(' ');for(let i=1;i<Math.min(w.length,4);i++){const t=w.slice(i).join(' ');if(hvFam(w.slice(0,i).join(' ')).length&&!hvFam(t).length)return/^\p{L}[\p{L} ]{2,}$/u.test(t)&&!/\b(day|den|body|workout|trenink|session|routine|training|heavy|light|volume|strength|power|hypertrophy|emphasis|focus(ed)?|full|new|old|try|tryout|am|pm|and|a|s|with|short|long|home|day)\b/.test(nz(t))?t:''}return''};
/** Liší se dva názvy jen překlepem v jednom slově (jedno písmeno, nebo dvě prohozená), nebo nedopsaným posledním slovem? Čísla a krátká slova musí sedět přesně. */
const hvTypo=(a,b,few)=>{const A=nz(hvName(a)).split(/[^a-z0-9]+/).filter(Boolean),B=nz(hvName(b)).split(/[^a-z0-9]+/).filter(Boolean),D=A.map((x,i)=>i).filter(i=>A[i]!=B[i]);if(A.length!=B.length||D.length!=1)return false;
 let x=A[D[0]],y=B[D[0]];if(/\d/.test(x+y))return false;if(few&&D[0]&&D[0]==A.length-1&&x.length>3&&y.startsWith(x))return true;if(x.length>y.length)[x,y]=[y,x];if(x.length<6||y.length-x.length>1)return false;
 let i=0;while(i<x.length&&x[i]==y[i])i++;return x.length<y.length?x.slice(i)==y.slice(i+1):x.slice(i+1)==y.slice(i+1)||x[i]==y[i+1]&&x[i+1]==y[i]&&x.slice(i+2)==y.slice(i+2)};
const hvJac=(a,b)=>{let n=0;for(const x of a)if(b.has(x))n++;return n/(a.size+b.size-n||1)};
/** Jméno složky pro pár názvů, které se střídaly. */
function hvFold(N,ts){
 const W=N.map(n=>n.split(' ')),c=[];for(let i=0;W.every(w=>w[i]&&nz(w[i])==nz(W[0][i])&&w.length>i+1);i++)c.push(W[0][i]);const p=c.join(' ').replace(/[\s\-–—|:]+$/,'');if(p.length>1&&!/^(day|week|den|tyden|workout|trenink|routine)$/.test(nz(p)))return p;
 const F=new Set(N.flatMap(hvFam)),h=(...a)=>a.every(x=>F.has(x)),ul=h('U','L');
 if(h('P','T'))return'Push Pull'+(F.has('G')?' Legs':'')+(ul?' Upper Lower':'');if(ul)return'Upper Lower';if(h('O','M'))return'Torso Limbs';if(h('X','Z'))return'Anterior Posterior';if(['C','B','S','A','G'].filter(x=>F.has(x)).length>2)return'Body part split';
 const st=[...new Set(N.map(hvStem))];return st.length>1&&st.length<4&&st.join(', ').length<33?st.join(', '):'Split '+fmt(ts,{month:'short',year:'numeric'})}
/** Pořadí, v jakém se rutiny opravdu střídají; první je A nebo 1, Upper nebo Push, jinak ta, kterou nejčastěji začínal týden. L = [{key,H}]. */
function hvOrder(L){
 if(L.length<2)return L;const t=L.flatMap((g,i)=>g.H.slice(-20).map(h=>[h.ts,i])).sort((a,b)=>a[0]-b[0]),n=L.length,M=L.map(()=>new Array(n).fill(0)),st=new Array(n).fill(0);let wk='';
 t.forEach(([ts,i],k)=>{if(k)M[t[k-1][1]][i]++;const w=monday(key(ts));if(w!=wk)st[i]++;wk=w});let best=null,bs=-1;
 for(let a=0;a<n;a++){const o=[a];let s=0;while(o.length<n){const l=o.at(-1);let m=-1;for(let j=0;j<n;j++)if(!o.includes(j)&&(m<0||M[l][j]>M[l][m]||M[l][j]==M[l][m]&&L[j].name.localeCompare(L[m].name)<0))m=j;s+=M[l][m];o.push(m)}s+=M[o.at(-1)][a];if(s>bs||s==bs&&st[a]>st[best[0]]){bs=s;best=o}}
 const rk=i=>{const n=L[i].name,t=n.slice(hvStem(n).length).match(/[a-z]|\d+/i)?.[0]||'';return(t?/\d/.test(t)?+t:nz(t).charCodeAt(0)-96:1)*1e4+(L[i].fam.some(f=>'UPOXF'.includes(f))?0:5e3)-st[i]},k=best.reduce((a,i,j)=>rk(i)<rk(best[a])?j:a,0);return[...best.slice(k),...best.slice(0,k)].map(i=>L[i])}
/** Cviky rutiny z posledních šesti tréninků skupiny: co se opakuje aspoň ve třetině, nejvýš tolik, kolik jich trénink obvykle má, v obvyklém pořadí, s nejčastějším rozpisem sérií.
 *  Dva cviky na stejné svaly, které se nikdy nepotkaly, jsou náhrada jeden za druhý a zůstane častější. Rozsah opakování je z posledních osmi. Váhy se neukládají, navrhují se samy podle minula. */
function hvItems(H,ids){
 const L=H.filter(h=>h.items.some(i=>i.sets.length&&ids.has(i.ex))).slice(-6),P=H.slice(-8),n=L.length,M=new Map,cnt=[];
 L.forEach((h,w)=>{const oc={},I=h.items.filter(i=>i.sets.length&&ids.has(i.ex)),K=I.map(i=>i.ex+'#'+(oc[i.ex]=(oc[i.ex]||0)+1));cnt.push(I.length);
  I.forEach((i,j)=>{let m=M.get(K[j]);if(!m)M.set(K[j],m={k:K[j],ex:i.ex,W:new Set,sc:0,pos:0,T:new Map,ss:new Map});m.W.add(w);m.sc+=1+w/n/2;m.pos+=I.length>1?j/(I.length-1):0;const t=i.sets.map(s=>s.t).join('');m.T.set(t,(m.T.get(t)||0)+1+w/n/9);m.last=i;const z=i.ss&&K[j+1]||'';m.ss.set(z,(m.ss.get(z)||0)+1+w/n/9)})});
 const top=q=>[...q].sort((a,b)=>b[1]-a[1])[0][0],size=cnt.sort((a,b)=>a-b)[n>>1]||0,O=[],same=(a,b)=>a.ex!=b.ex&&grp(X(a.ex).p)&&grp(X(a.ex).p)==grp(X(b.ex).p)&&![...a.W].some(w=>b.W.has(w));
 for(const m of[...M.values()].filter(m=>m.W.size>=Math.ceil(n/3)).sort((a,b)=>b.sc-a.sc||a.pos/a.W.size-b.pos/b.W.size))if(O.length<size&&!O.some(o=>same(o,m)))O.push(m);
 O.sort((a,b)=>a.pos/a.W.size-b.pos/b.W.size);
 // Superset zůstane pohromadě, i když průměrné pořadí vyjde jinak.
 for(const o of[...O]){const k=top(o.ss),j=O.findIndex(z=>z.k==k);if(k&&j>=0&&O[O.indexOf(o)+1]!=O[j]){const[z]=O.splice(j,1);O.splice(O.indexOf(o)+1,0,z)}}
 return O.map((m,j)=>{const x=X(m.ex),R=P.flatMap(q=>q.items.filter(z=>z.ex==m.ex).flatMap(z=>z.sets.filter(s=>(s.t=='N'||s.t=='F')&&s.r).map(s=>s.r))).sort((p,q)=>p-q);let lo=x.lo||S.me.lo,hi=x.hi||S.me.hi;
  if(R.length&&reps(x)){lo=R[Math.floor((R.length-1)*.1)];hi=R[Math.ceil((R.length-1)*.9)];const m=R[R.length>>1];if(hi-lo>6){lo=Math.max(lo,m-3);hi=Math.min(hi,m+3)}if(hi-lo<2)hi=lo+2}
  // Poznámka patří k rutině, jen když byla stejná i v posledních dvou trénincích s tímto cvikem.
  const N=P.flatMap(q=>q.items.filter(z=>z.ex==m.ex)).slice(-2),nt=N.length>1&&N[0].note==N[1].note?N[0].note:'';
  return{ex:m.ex,lo,hi,rest:x.rest??S.me.rest,note:nt,ss:top(m.ss)&&O[j+1]?.k==top(m.ss)?1:0,sets:[...top(m.T)].map(t=>({t}))}})}
const hvSig=()=>[S.hist.length,S.hist.at(-1)?.id,S.hist[0]?.id,S.ex[0]?.id,S.rout.map(q=>q.id+q.name+q.fold).join(),S.fold.map(q=>q.id+q.name).join(),S.ex.length,S.hvrt.at].join('|');
/** own [[id rutiny, která už je, [id tréninků téhož názvu]]]. {F:[{id existující složka|'',name}], R:[{name,key,id existující rutina k přesunu|'',hs,n,ts,items,f index do F|-1,on,once}], have} */
function hvPlan(){
 const last=S.hist.at(-1),P={k:hvSig(),F:[],R:[],have:0,own:[]};if(!last)return P;
 const ids=new Set(S.ex.map(x=>x.id)),G=new Map,gen=[],xs=h=>new Set(h.items.map(i=>i.ex).filter(e=>ids.has(e)));
 for(const h of S.hist){if(!xs(h).size)continue;if(hvGen(h.name)){gen.push(h);continue}const k=hvKey(h.name)||nz(h.name);let g=G.get(k);if(!g)G.set(k,g={key:k,H:[],N:new Map});g.H.push(h);const n=hvName(h.name)||h.name,c=(g.N.get(n)||0)+1;g.N.set(n,c);if(!(g.N.get(g.name)>c))g.name=n}
 // Překlepy a nedopsané názvy k častějšímu z obou, stejně psaný název zůstane ten běžnější.
 for(const g of[...G.values()].sort((a,b)=>a.H.length-b.H.length)){const t=[...G.values()].filter(t=>t!=g&&(t.H.length>g.H.length||t.H.length==g.H.length&&t.H.at(-1).ts>g.H.at(-1).ts)&&hvTypo(g.name,t.name,g.H.length<3&&t.H.length>2)).sort((a,b)=>b.H.length-a.H.length)[0];if(t){t.H=[...t.H,...g.H].sort((a,b)=>a.ts-b.ts);t.ks=[...(t.ks||[t.key]),...(g.ks||[g.key])];G.delete(g.key)}}
 // Tréninky bez vlastního názvu: jen když se opakují s podobným obsahem a nejsou to jen nepojmenované známé rutiny.
 const known=[...G.values()].map(g=>xs(g.H.at(-1))),C=[];for(const h of gen){const x=xs(h);if(known.some(k=>hvJac(k,x)>=.6))continue;const c=C.findLast(c=>hvJac(c.x,x)>=.6);c?(c.H.push(h),c.x=x):C.push({x,H:[h]})}
 for(const c of C)if(c.H.length>1&&c.x.size>1){const m=mus(c.H.at(-1).items),b=MU.filter(q=>m[q]).sort((a,b)=>m[b].n-m[a].n).slice(0,2).join(' and ')||'Routine';let n=b,i=2;while(G.has(hvKey(n)))n=b+' '+i++;G.set(hvKey(n),{key:hvKey(n),name:n,H:c.H})}
 // Co už mezi rutinami je. Do nových složek se přesouvají jen ty ze společné složky Hevy, kterou dělala starší verze.
 const flat=new Set(S.fold.filter(f=>f.name=='Hevy'&&S.imps.some(b=>b.fold==f.id)).map(f=>f.id)),byK=new Map(S.rout.map(q=>[hvKey(q.name)||nz(q.name),q])),byI=new Map(S.rout.map(q=>[q.id,q])),L=[...G.values()];
 for(const g of L){const l=g.H.at(-1);g.ks||=[g.key];g.q=g.ks.map(k=>byK.get(k)).find(Boolean)||byI.get(l.rid);g.mv=!!g.q&&!g.q.arch&&flat.has(g.q.fold);g.have=!!g.q&&!g.mv;g.ts=l.ts;g.n=g.H.length;g.fam=hvFam(g.name);g.b=new Set(g.H.filter(h=>h.ts>l.ts-182*DAY).map(h=>Math.floor(h.ts/(14*DAY))));g.cur=last.ts-g.ts<HVOLD||g.n>3&&last.ts-g.ts<270*DAY;g.once=!g.q&&(g.n<2&&!(last.ts-g.ts<28*DAY&&g.fam.length)||g.n<3&&!g.cur)}
 const U=L.filter(g=>!g.once);let K=[];
 // 1. společný začátek nebo konec názvu, 2. co se střídalo ve stejných týdnech, 3. zbylé dny, které do takového období patří.
 const pre=new Map;for(const g of U){const p=nz(hvPre(g.name));if(p)pre.set(p,[...(pre.get(p)||[]),g])}for(const[,a]of pre)if(a.length>1)K.push({g:a,name:hvPre(a.reduce((x,y)=>y.ts>x.ts?y:x).name)});
 const suf=new Map;for(const g of U){if(K.some(c=>c.g.includes(g)))continue;const p=nz(hvSuf(g.name));if(p)suf.set(p,[...(suf.get(p)||[]),g])}for(const[,a]of suf)if(a.length>1)K.push({g:a,name:hvSuf(a.reduce((x,y)=>y.n>x.n?y:x).name)});
 const inP=new Set(K.flatMap(c=>c.g));let V0=U.filter(g=>!inP.has(g)).map(g=>({g:[g]}));const sim=new Map,sm=(a,b)=>{let m=sim.get(a);if(!m)sim.set(a,m=new Map);let v=m.get(b);if(v===undefined)m.set(b,v=hvJac(a.b,b.b));return v},link=(a,b)=>sumBy(a.g,x=>sumBy(b.g,y=>sm(x,y)))/a.g.length/b.g.length;
 for(;;){let bs=.4,q=null;for(let i=0;i<V0.length;i++)for(let j=i+1;j<V0.length;j++){const v=link(V0[i],V0[j]);if(v>=bs&&(v>bs||!q)){bs=v;q=[i,j]}}if(!q)break;V0[q[0]].g.push(...V0[q[1]].g);V0.splice(q[1],1)}
 for(const c of V0.filter(c=>c.g.length<2)){const g=c.g[0];let bs=.6,t=null;for(const d of V0)if(d.g.length>1){const u=new Set(d.g.flatMap(z=>[...z.b])),v=[...g.b].filter(x=>u.has(x)).length/g.b.size,near=d.g.some(z=>nz(hvStem(z.name))==nz(hvStem(g.name))||z.fam.some(x=>g.fam.includes(x)));if(v>=(near?.6:.9)&&v>bs){bs=v;t=d}}if(t){t.g.push(g);V0.splice(V0.indexOf(c),1)}}
 // Zbylé dny známého rozdělení k sobě, i když se nestřídaly pravidelně.
 for(const f of['PTG','UL','XZ']){const a=V0.filter(c=>c.g.length<2&&c.g[0].cur&&c.g[0].fam.length==1&&f.includes(c.g[0].fam[0]));if(a.length>1){V0=V0.filter(c=>!a.includes(c));V0.push({g:a.flatMap(c=>c.g)})}}
 K=[...K,...V0].map(c=>({...c,ts:Math.max(...c.g.map(g=>g.ts))})).sort((a,b)=>b.ts-a.ts);
 const seen=new Set(S.hvrt.seen),fi=(name,id='')=>{const f=S.fold.find(z=>id?z.id==id:nz(z.name)==nz(name)&&!flat.has(z.id)),i=P.F.findIndex(z=>f?z.id==f.id:nz(z.name)==nz(name));return i>=0?i:P.F.push({id:f?.id||'',name:f?.name||name})-1},
  put=(g,f)=>P.R.push({name:g.mv?g.q.name:g.name,key:g.key,ks:g.ks,id:g.mv?g.q.id:'',hs:g.H.map(h=>h.id),n:g.n,ts:g.ts,items:g.mv?g.q.items:hvItems(g.H,ids),f,on:g.once||g.ks.some(k=>seen.has(k))?0:1,once:g.once?1:0}),old=[];
 for(const c of K){const o=hvOrder(c.g),cur=o.filter(g=>g.cur),nw=cur.filter(g=>!g.have);old.push(...o.filter(g=>!g.cur&&!g.have));if(!nw.length)continue;
  // Dny bez společného jména jdou k tomu, který už ve složce je. Pojmenované rozdělení má svou.
  const at=c.name?'':cur.filter(g=>g.have&&S.fold.some(f=>f.id==g.q.fold)).map(g=>g.q.fold)[0];let f=-1;
  if(at)f=fi('',at);else if(cur.length>1||c.name){const b=c.name||hvFold(cur.map(g=>g.name),Math.min(...cur.map(g=>g.H[0].ts)));let n=b,i=2;while(P.F.some(z=>nz(z.name)==nz(n)))n=b+' '+i++;f=fi(n)}nw.forEach(g=>put(g,f))}
 if(old.length){const f=fi('Older');old.forEach(g=>put(g,f))}
 L.filter(g=>g.once).sort((a,b)=>b.ts-a.ts).slice(0,40).forEach(g=>put(g,-1));P.have=L.filter(g=>g.have).length;P.own=L.filter(g=>g.q).map(g=>[g.q.id,g.H.map(h=>h.id)]);return P}
let HV=null;const hvGet=()=>{if(HV?.k!==hvSig())HV=hvPlan();return HV},hvOn=P=>P.R.filter(q=>q.on);
/** Uloží zaškrtnuté: nové složky, nové rutiny, přesun starších ze složky Hevy; tréninky naváže na rutinu. */
function hvMake(P){
 const T=hvOn(P),id={},fold=[...S.fold],F=P.F.map((f,i)=>{if(!T.some(q=>q.f==i))return'';if(f.id&&fold.some(z=>z.id==f.id)){const z=fold.find(z=>z.id==f.id);if(z.name!=f.name)fold[fold.indexOf(z)]={...z,name:f.name};return f.id}const z={id:uid(),name:f.name};fold.push(z);return z.id}),
  N=T.filter(q=>!q.id).map(q=>({id:uid(),fold:F[q.f]||'',name:q.name,note:'',items:clone(q.items),k:q})),mv=T.filter(q=>q.id),rout=S.rout.map(z=>{const q=mv.find(q=>q.id==z.id);return q?{...z,name:q.name,fold:F[q.f]||''}:z}),im=new Map(S.hist.map(h=>[h.id,h.imp])),imps=S.imps.map(b=>({...b}));
 // Nové i přesunuté v pořadí, v jakém jsou na obrazovce: podle něj se počítá, co je na řadě.
 const nw=T.map(q=>{const o=q.id?rout.find(z=>z.id==q.id):N.find(z=>z.k==q);for(const h of q.hs)id[h]=o?.id;if(!q.id){const{k,...z}=o,b=imps.find(b=>b.id==im.get(q.hs.at(-1)));if(b)b.rout=[...(b.rout||[]),z.id];return z}return o}).filter(Boolean),ns=new Set(nw.map(z=>z.id)),was=new Set(S.fold.map(z=>z.id)),mine=new Set(S.rout.map(q=>q.id));
 const nf=fold.filter(z=>!was.has(z.id)).map(z=>z.id),b=imps.findLast(b=>b.rout?.some(i=>ns.has(i)));if(b&&nf.length)b.folds=[...(b.folds||[]),...nf];
 S.rout=[...rout.filter(z=>!ns.has(z.id)),...nw];S.fold=fold.filter(f=>!(f.name=='Hevy'&&mv.length&&S.rout.every(q=>q.fold!=f.id)));S.imps=imps;
 S.hist=S.hist.map(h=>id[h.id]&&!mine.has(h.rid)?{...h,rid:id[h.id]}:h);S.hvrt={...S.hvrt,at:Date.now(),seen:[...new Set([...S.hvrt.seen,...P.R.filter(q=>!q.once).flatMap(q=>q.ks)])]};MEM.clear();return nw}
/** Undo hromadného přidání: o = stav před ním, volá se hned po něm. Vrátí jen to, co přidání udělalo; co člověk stihl potom (rozběhnutý trénink, jídlo, úprava), zůstane. */
function backTo(o){
 const K=['ex','rout','fold','imps','hist'],B=Object.fromEntries(K.map(k=>[k,new Map(S[k].map(x=>[x.id,JSON.stringify(x)]))]));
 return()=>{const F={};
  for(const k of K){const C=new Map(S[k].map(x=>[x.id,x]));F[k]=[...o[k].filter(x=>C.has(x.id)||!B[k].has(x.id)).map(x=>{const c=C.get(x.id);return!c||JSON.stringify(c)==B[k].get(x.id)?x:c}),...S[k].filter(x=>!B[k].has(x.id))]}
  const use=new Set([...F.hist,...F.rout,...(S.act?[S.act]:[])].flatMap(h=>h.items.map(i=>i.ex))),ex=new Set(F.ex.map(x=>x.id)),fo=new Set(F.fold.map(f=>f.id));
  F.ex.push(...S.ex.filter(x=>use.has(x.id)&&!ex.has(x.id)));F.rout=F.rout.map(q=>q.fold&&!fo.has(q.fold)&&B.fold.has(q.fold)?{...q,fold:''}:q);
  const gone=new Set(S.rout.map(q=>q.id));F.rout.forEach(q=>gone.delete(q.id));const un=h=>gone.has(h.rid)?{...h,rid:''}:h;F.hist=F.hist.map(un).sort((a,b)=>a.ts-b.ts);
  S={...S,...F,act:S.act&&un(S.act),hvrt:o.hvrt};HV=null;MEM.clear()}}
/** Nabídka na úvodní stránku Workout: jen jednou, jen když je z čeho skládat. */
const hvCard=()=>{if(S.hvrt.at||S.hvrt.no||!S.hist.some(h=>h.src))return'';const n=hvOn(hvGet()).length;return n?card(`<div class="im-top"><b class="t17">${pl(n,'routine')} in your history</b></div>${btn('Review routines','hvroutines')}${btn('Not now','hvno','','line im-c')}`,'p'):''};
/** Vlastní cviky, u kterých se svaly nepoznaly. Kardio z katalogu svaly nemá schválně. */
const hvNoMus=()=>{const u=new Set(S.hist.flatMap(h=>h.items.map(i=>i.ex)));return S.ex.filter(x=>!x.arch&&!x.p?.length&&u.has(x.id)&&!catInfo(x.hv?.[0]||x.name))};
const hvRow=(P,q)=>{const i=P.R.indexOf(q);return`<div class="hv-r"><button class="hv-c" data-a="hvt" data-i="${i}" aria-pressed="${!!q.on}" aria-label="${E(q.name)}"><span class="im-ck ${q.on?'on':''}">${q.on?ic('checkmark',14):''}</span></button><button class="row" data-a="hvo" data-i="${i}"><span class="rt"><span>${E(q.name)}</span><small class="el">${E(q.items.map(i=>X(i.ex).name).join(', '))}</small></span><small class="hv-n">${q.n==1?'Once':nb(q.n)+' times'}<br>${dt(q.ts)}</small>${ic('chevron.right',16)}</button></div>`};
Z.hvrt=()=>{
 const P=hvGet(),T=hvOn(P),n=T.length,nf=new Set(T.map(q=>q.f).filter(f=>f>=0)).size,all=P.R.filter(q=>!q.once).every(q=>q.on),nm=hvNoMus().length,H=head('Your routines',{s:'From '+pl(S.hist.length,'workout')});
 const lib=card(row('Exercises in your library',{v:nb(S.ex.filter(x=>!x.arch).length),a:'hvlib',ch:1})+(nm?row('Without muscles',{v:nm,a:'hvmiss',ch:1}):''));
 if(!P.R.length)return H+empty(!S.hist.length?'There are no workouts to build from yet.':P.have?'Every routine in your history is already here.':'No workout repeats under one name yet.')+lib;
 const S1=(f,t,L)=>L.length?`<div class="sec"><h2>${E(t)}</h2>${f==='once'?'':`<button class="gmo" data-a="hvfm" data-i="${f}" aria-label="${E(t)}, folder menu">${ic('ellipsis',20)}</button>`}</div>`+card(L.map(q=>hvRow(P,q)).join('')):'';
 return H+card(`<div class="im-top"><span class="n28">${n}</span><b>${n==1?'routine':'routines'}</b><small>${nf?'in '+pl(nf,'folder'):''}</small></div>${n?btn(all?'Create all':`Create ${pl(n,'routine')}`,'hvsave'):''}`,'p')+note('Hevy does not export routines or folders. These come from what repeats in the latest workouts of each name.')
 +P.F.map((f,i)=>S1(i,f.name,P.R.filter(q=>q.f==i))).join('')+S1(-1,'No folder',P.R.filter(q=>q.f<0&&!q.once))+S1('once','Done once or twice',P.R.filter(q=>q.f<0&&q.once))+lib};
Z.hvone=o=>{const P=hvGet(),q=P.R[o.i];if(!q)return head('Routine')+empty('This is no longer here.','Back','close');let L=0;const h=S.hist.find(z=>z.id==q.hs.at(-1)),C=gyCards(q.items);
 return head(q.name,{r:hb('checkmark','close','','Done',{st:1})})+card(`<label class="row fld"><span class="rt"><span>Name</span></span><input class="im-in" id="hvn" data-on="hvname" aria-label="Name" value="${E(q.name)}" autocomplete="off" enterkeyhint="done"></label>`+row('Folder',{v:E(P.F[q.f]?.name||'No folder'),a:'hvto',i:o.i,ch:1}))
 +impSec('Exercises',q.items.length+', last done '+dt(q.ts))+card(C.map(c=>{const A=c.length>1?'ABCDEFGHIJ'[L++]||'':'';return c.map((i,k)=>{const it=q.items[i],x=X(it.ex),z=h?.items.filter(z=>z.ex==it.ex)[q.items.slice(0,i).filter(z=>z.ex==it.ex).length];return row((A?A+(k+1)+' ':'')+x.name,{s:E((z?.sets||[]).slice(0,6).map(s=>(s.t=='N'?'':s.t+' ')+stx(x,s)).join(', ')),v:`<span class="dim im-n">${pl(it.sets.length,'set')}${reps(x)?`, ${it.lo}–${it.hi}`:''}</span>`})}).join('')}).join(''))};
Z.hvfn=o=>{const P=hvGet();o.n??=P.F[o.f]?.name||'';return head(o.f==null?'New folder':'Rename folder',{x:1,r:hb('checkmark','hvfs','','Save',{st:1})})+text(`stk.${S.stk.length-1}.n`,o.n,'Folder name',{enter:'hvfs',id:'hvfi'})};
Z.hvmiss=()=>head('Without muscles')+card(hvNoMus().map(x=>row(x.name,{a:'hvex',i:x.id,ch:1})).join(''))+note('They are not counted in muscle statistics until you set them.');
Object.assign(A,{
 hvroutines(){push('hvrt')},hvno(){S.hvrt={...S.hvrt,no:1};draw();toast('Later in Data and backup',()=>S.hvrt={...S.hvrt,no:0})},hvlib(){push('gylib')},hvmiss(){push('hvmiss')},hvex(i){push('exedit',{i})},
 hvt(i){const q=hvGet().R[i];if(q)q.on=q.on?0:1;hap('select');draw()},hvo(i){push('hvone',{i:+i})},
 hvfm(i,el){const P=hvGet(),L=P.R.filter(q=>q.f==i&&!q.once),on=L.every(q=>q.on);return menu(el,[+i>=0&&['Rename',()=>push('hvfn',{f:+i}),{ic:'pencil'}],[on?'Untick all':'Tick all',()=>{L.forEach(q=>q.on=on?0:1);draw()},{ic:'checkmark'}]],P.F[i]?.name||'No folder')},
 hvto(i,el){const P=hvGet(),q=P.R[i],go=f=>{q.f=f;q.once=0;q.on=1;draw()};return menu(el,[...P.F.map((f,k)=>[f.name,()=>go(k),{on:q.f==k}]),['No folder',()=>go(-1),{on:q.f<0}],['New folder',()=>push('hvfn',{q:+i}),{ic:'folder'}]],'Move to')},
 hvfs(){const o=topv(),P=hvGet(),n=(o.n||'').trim();if(!n)return $('hvfi').focus();if(o.f!=null)P.F[o.f].name=n;else{let k=P.F.findIndex(f=>nz(f.name)==nz(n));if(k<0){const z=S.fold.find(f=>nz(f.name)==nz(n));k=P.F.push({id:z?.id||'',name:z?.name||n})-1}Object.assign(P.R[o.q],{f:k,on:1,once:0})}pop()},
 hvsave(){const P=hvGet();if(!hvOn(P).length)return;const o=S,im=IMP;S={...S};const L=hvMake(P),back=backTo(o);IMP=null;S.stk=[];S.tab=1;sy={};hap('success');draw();toast(`Created ${pl(L.length,'routine')}`,()=>{back();P.k=hvSig();HV=P;IMP=im;if(!S.stk.length&&S.tab==1&&!S.act)S.stk=o.stk})}});
ON.hvname=el=>{const q=hvGet().R[topv().i];if(q)q.name=el.value.trim()||q.name};

// ---------- export ----------
const EMON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],expDate=t=>{const d=new Date(t);return`${d.getDate()} ${EMON[d.getMonth()]} ${d.getFullYear()}, ${p2(d.getHours())}:${p2(d.getMinutes())}`},expQ=s=>'"'+String(s??'').replace(/"/g,'""')+'"';
/** Všechny tréninky přesně ve sloupcích Hevy, od nejnovějšího. */
function expHevy(H=S.hist){
 const T={N:'normal',W:'warmup',D:'dropset',F:'failure'},O=['"title","start_time","end_time","description","exercise_title","superset_id","exercise_notes","set_index","set_type","weight_kg","reps","distance_km","duration_seconds","rpe"'],nm=new Map(S.ex.map(x=>[x.id,x.name]));
 for(let k=H.length-1;k>=0;k--){const h=H[k],a=[expQ(h.name),expQ(expDate(h.ts)),expQ(expDate(h.ts+h.dur*1e3)),expQ(h.note)].join(',');let g=-1,on=0;
  h.items.forEach((i,j)=>{const nx=i.ss&&j<h.items.length-1;if(nx&&!on)g++;const sg=nx||on?g:'';on=nx;const b=','+expQ(nm.get(i.ex)||DEL.name)+','+sg+','+expQ(i.note)+',';
   i.sets.forEach((s,n)=>O.push(a+b+n+',"'+(T[s.t]||'normal')+'",'+(s.w==null?'':f(s.w,4))+','+(s.r??'')+','+(s.d==null?'':f(s.d,4))+','+(s.s==null?'':r(s.s))+','+(s.rir==null?'':f(10-s.rir,1))))})}
 return O.join('\n')+'\n'}
/** Váha a míry po dnech ve sloupcích Hevy, vlastní míry na konci jako x:název. */
function expMeas(){
 const own=[...new Set(S.body.flatMap(b=>Object.keys(b.x||{})))].filter(n=>n!='Abdomen').map(n=>['x:'+n,'x:'+n]),K=[...Object.entries(IMBO),...own],D=new Map,g=t=>{const k=key(t);if(!D.has(k))D.set(k,{ts:t});return D.get(k)};for(const[t,v]of S.wt)g(t).weight=v;for(const b of S.body)Object.assign(g(b.ts),b,{ts:g(b.ts).ts});
 return['"date","weight_kg",'+K.map(([k])=>k[1]==':'?expQ(k):`"${k=='fat'?'fat_percent':k=='lean_mass'?'lean_mass_kg':k+'_cm'}"`).join(','),...[...D.values()].sort((a,b)=>b.ts-a.ts).map(o=>[expQ(expDate(o.ts)),f(o.weight),...K.map(([,k])=>f(imbGet(o,k)))].join(','))].join('\n')+'\n'}

// ---------- obrazovky ----------
const impSec=(t,x='')=>`<div class="sec"><h2>${E(t)}</h2><small>${x}</small></div>`,impRange=(a,b)=>{const g=t=>fmt(t,{month:'short',year:'numeric'});return g(a)==g(b)?g(a):g(a)+' to '+g(b)};
/** Čárka za týden (u delší historie za měsíc), výška je počet tréninků. */
function impTime(W,w=350){
 if(!W.length)return'';const T=W.map(x=>x.ts),a=Math.min(...T),b=Math.max(...T),k0=monday(key(a)),wk=dayDiff(k0,monday(key(b)))/7+1,mo=wk*2.4>w,A=new Date(a),z0=+kd(k0)-13*36e5,ix=mo?t=>{const d=new Date(t);return(d.getFullYear()-A.getFullYear())*12+d.getMonth()-A.getMonth()}:t=>Math.floor((t-z0)/6048e5),n=ix(b)+1,c=new Array(n).fill(0);for(const t of T)c[ix(t)]++;
 const mx=Math.max(...c),p=Math.min(8,(w-3)/Math.max(1,n-1)),q=Math.min(3,p*.55);let s='',yr=0,lx=-40;c.forEach((v,i)=>{s+=DRAW.S(2+i*p,42,v?6+v/mx*36:4,v?'k':'p',+q.toFixed(1))});
 for(let y=A.getFullYear();y<=new Date(b).getFullYear();y++){const x=y==A.getFullYear()?0:2+ix(+new Date(y,0,mo?1:8))*p;if(x-lx>=34&&x<w-26){s+=`<text x="${r(x)}" y="57">${y}</text>`;lx=x}}
 return`<svg class="d im-time" width="${w}" height="60" viewBox="0 0 ${w} 60" aria-hidden="true">${s}</svg>`}
const impTable=(H,R)=>`<div class="im-t">${H.map(h=>`<small>${E(h)}</small>`).join('')}<small></small>${R.map(([n,a,b,ok])=>`<span>${E(n)}</span><b>${nb(a)}</b><b>${nb(b)}</b><i>${ok==null?'':ok?ic('checkmark',16):'<b>≠</b>'}</i>`).join('')}</div>`;
const impHow=()=>`<ol class="im-how"><li>Hevy: Profile, Settings, Export &amp; Import Data</li><li>Export Workouts, then share the file to NYX</li><li>The same with Export Measurements</li></ol>`;
function impStart(){const P=[...S.imps].reverse();
 return head('Import')+card(impHow()+(NV?btn('Choose file','impfile'):`<label class="fill im-file">Choose file<input type="file" accept=".csv,.json,.txt,text/csv,application/json" data-file="impfile"></label>`)+btn('Paste text','imppaste','','line im-c'),'p')+note('Reads Hevy and Strong CSV and NYX backups. Nothing is saved before you confirm.')
 +(S.hist.length?card(row('Rebuild routines from history',{a:'hvroutines',ch:1})):'')
 +(SEED?.v?card(row('Add my Hevy routines again',{a:'seedagain',ch:1})):'')
 +(P.length?impSec('Imported')+card(P.map(b=>row(b.kind=='meas'?'Measurements':b.kind=='strong'?'Strong':'Hevy',{s:dt(b.at)+', '+hm(b.at),v:b.kind=='meas'?pl(b.wt.length+b.body.length,'entry','entries'):pl(b.n,'workout'),a:'impold',i:b.id})).join('')):'')
}
/** Upozornění na useknutý soubor do náhledu. */
const impCutRow=I=>I.cut?row('The file is cut off',{s:(I.kind=='meas'?'The last row is incomplete and left out.':I.cut.w?`${E(I.cut.w.name)}, ${dt(I.cut.w.ts)}, is incomplete and left out.`:'The last workout is incomplete and left out.')+' Older entries may be missing. Export it again.'}):'';
/** Datum jen čísly do 12: který den to je, se jen odhaduje, proto jde přepnout. */
const impOrdRow=I=>{if(!I.od)return'';const[a,b,y]=I.od.s.split('/').map(Number),g=(m,d)=>fmt(new Date(y,m-1,d),{day:'numeric',month:'short'});return row(`${I.od.s} is`,{r:seg([['d',g(b,a)],['m',g(a,b)]],I.od.v,'impord')})};
const impLbl=t=>{if(t.to)return`Goes to ${E(X(t.to).name)}`;const m=grp(t.x.p);return t.why=='type'?'Same name but a different type':t.why=='none'?'No muscles found':(t.why=='guess'?'Guess: ':'')+E(m||TY[t.x.type][0])};
function impShow(I){
 const N=I.add.length,nw=I.T.filter(t=>!t.to),un=I.T.filter(t=>!t.sure&&!t.mine),ok=I.T.filter(t=>t.sure||t.mine),A=I.W.length?[Math.min(...I.W.map(w=>w.ts)),Math.max(...I.W.map(w=>w.ts))]:[0,0],ti=t=>I.T.indexOf(t),L=a=>card(a.map(t=>row(t.title,{s:impLbl(t),v:`<span class="dim im-n">${nb(t.n)} ${t.n==1?'set':'sets'}</span>`,a:'impmap',i:ti(t),ch:1})).join('')),W=N?I.add:I.W,ns=sumBy(W,w=>sumBy(w.items,i=>i.sets.length)),ne=new Set(W.flatMap(w=>w.items.map(i=>i.title))).size;
 const xs=I.dup.length||I.bad.length||I.ask||I.od?`<div class="im-x">${impCutRow(I)}${impOrdRow(I)}${I.ask?row('Weights in the file',{r:seg([['kg','kg'],['lb','lb']],I.unit,'impunit')}):''}${I.dup.length?row('Already in NYX',{v:nb(I.dup.length),s:I.dup.some(d=>d.diff)?`${I.dup.filter(d=>d.diff).length} different here, yours stay. To take one from the file, delete it here and import again.`:''}):''}${I.bad.length?row('Rows that could not be read',{v:nb(I.bad.length),a:'impbad',ch:1}):''}</div>`:'';
 return head(I.kind=='hevy'?'Hevy':'Strong',{s:I.file,l:hb('chevron.left','impclose','','Back')})
 +card(`<div class="im-top"><span class="n28">${nb(N)}</span><b>${N==1?'workout':'workouts'}${N<I.W.length?' to add':''}</b><small>${A[0]?impRange(...A):''}</small></div>${impTime(W)}<div class="im-f"><span><b>${nb(ns)}</b> ${ns==1?'set':'sets'}</span><span><b>${nb(ne)}</b> ${ne==1?'exercise':'exercises'}</span>${I.lb?'<span>lb converted to kg</span>':''}</div>${xs}${N?btn(`Import ${pl(N,'workout')}`.replace(/\d+/,q=>nb(+q)),'imprun'):''}`,'p')
 +(!N?(I.W.length?impSec('Everything is already here')+card(impTable(['','File','NYX'],impCheck(I)),'p'):empty('There are no workouts in this file.')):'')
 +(un.length?impSec('Check these',pl(un.length,'exercise'))+L(un):'')
 +(ok.length?impSec('Exercises',[nw.length?nw.length+' new':'',I.T.length-nw.length?I.T.length-nw.length+' already yours':''].filter(Boolean).join(', '))+L(ok):'')}
function impDone(I){
 const B=S.imps.find(b=>b.id==I.done);if(!B){IMP=null;return impStart()}
 const m=I.kind=='meas',n=m?0:hvOn(hvGet()).length,C=m?[]:impCheck(I),all=C.every(c=>c[3]);
 return head('Imported',{l:'',r:hb('','impclose','','Done',{st:!n})})
 +card(`<div class="im-top"><span class="n28">${nb(m?B.wt.length+B.body.length:B.n)}</span><b>${m?'entries added':(B.n==1?'workout':'workouts')+' added'}</b></div><div class="im-f">${m?`<span><b>${B.wt.length}</b> ${B.wt.length==1?'weight':'weights'}</span><span><b>${B.body.length}</b> body measurements</span>${I.old?`<span><b>${I.old}</b> already here</span>`:''}`:`<span><b>${nb(B.ex.length)}</b> new ${B.ex.length==1?'exercise':'exercises'}</span>${I.dup.length?`<span><b>${nb(I.dup.length)}</b> already here</span>`:''}${I.bad.length?`<span><b>${I.bad.length}</b> ${I.bad.length==1?'row':'rows'} skipped</span>`:''}`}</div>${I.cut?`<div class="im-x">${impCutRow(I)}</div>`:''}${n?btn(`Set up ${pl(n,'routine')}`,'hvroutines'):''}`,'p')
 +(m?'':impSec('Check',all?'File and app match':I.dup.some(d=>d.diff)?'Differs where you edited':'Does not match')+card(impTable(['','File','NYX'],C),'p'))
 +`<button class="line im-c x" data-a="impundo" data-i="${I.done}">Undo import</button>`}
function impMeasShow(I){const n=I.wt.length+I.body.length;
 return head('Measurements',{s:I.file,l:hb('chevron.left','impclose','','Back')})+(!n&&!I.old&&!I.bad.length?empty('There are no measurements in this file.','Choose another file','impclose'):'')+card(`<div class="im-top"><span class="n28">${nb(I.wt.length+I.body.length)}</span><b>${n==1?'entry':'entries'} to add</b><small>${I.M.length?impRange(I.M[0].ts,I.M.at(-1).ts):''}</small></div><div class="im-f"><span><b>${I.wt.length}</b> ${I.wt.length==1?'weight':'weights'}</span><span><b>${I.body.length}</b> body measurements</span></div>${I.old||I.bad.length||I.od?`<div class="im-x">${impCutRow(I)}${impOrdRow(I)}${I.old?row('Already in NYX',{v:I.old}):''}${I.bad.length?row('Rows that could not be read',{v:I.bad.length,a:'impbad',ch:1}):''}</div>`:''}${n?btn(`Add ${pl(n,'entry','entries')}`,'imprun'):''}`,'p')
 +(I.wt.length?impSec('Weight')+card(I.wt.slice(-6).reverse().map(w=>row(fmt(w[0],{day:'numeric',month:'short',year:'numeric'}),{v:f(w[1])+' kg'})).join('')):'')}
Object.assign(Z,{
 imp(o){if(IMP?.done&&!o.done)IMP=null;const I=IMP;return!I?impStart():I.kind=='other'?head('Import',{l:hb('chevron.left','impclose','','Back')})+empty(I.why,'Choose another file','impclose')+card(impHow(),'p'):I.done?impDone(I):I.kind=='meas'?impMeasShow(I):impShow(I)},
 imppaste:()=>head('Paste text',{x:1,r:hb('','impread','','Read',{st:1})})+`<textarea id="imtx" rows="14" placeholder="The whole content of the CSV or JSON file" aria-label="File content"></textarea>`,
 impbad:()=>head('Rows not read')+card((IMP?.bad||[]).slice(0,200).map(b=>row(b.why,{v:`<span class="dim">line ${b.line}</span>`})).join('')),
 // Přiřazení jednoho cviku: nový se svaly, nebo existující.
 impmap(o){const t=IMP?.T?.[o.i];if(!t)return head('Exercise');const k=o.k??(t.to?1:0),H=head(t.title,{r:hb('checkmark','close','','Done',{st:1})})+seg([[0,'New exercise'],[1,'One of mine']],k,'impk');
  if(k)return H+`<input class="full" id="imq" data-on="impq" placeholder="Search" aria-label="Search" value="${E(o.q||'')}" autocomplete="off"><div id="iml">${impList(o)}</div>`;
  const sel=(n,ch,v,O)=>`<label class="row fld"><span class="rt"><span>${n}</span></span><select data-ch="${ch}" aria-label="${n}">${O.map(([a,b])=>`<option value="${a}" ${a==v?'selected':''}>${E(b)}</option>`).join('')}</select>${ic('chevron.down',14)}</label>`,M=[...t.x.p,...t.x.s],mr=m=>{const l=t.x.p.includes(m)?'Primary':t.x.s.includes(m)?'Secondary':'';return`<button class="row" data-a="impmu" data-i="${E(m)}"><span class="rt"><span>${E(m)}</span></span><span class="${l=='Primary'?'':'dim'}">${l}</span></button>`};
  return H+card(`<label class="row fld"><span class="rt"><span>Name</span></span><input class="im-in" id="imn" data-on="impname" aria-label="Name" value="${E(t.x.name)}" autocomplete="off" enterkeyhint="done"></label>`+sel('Type','imptype',t.x.type,Object.entries(TY).map(([a,b])=>[a,b[0]]))+sel('Equipment','impeq',t.x.eq,Object.entries(EQ).map(([a,b])=>[a,b[0]])))
  +impSec('Muscles')+(M.length?card(M.map(mr).join('')):'')+(o.all?MU.map(g=>`<div class="im-g">${E(g)}</div>`+card(MG[g].map(mr).join(''))).join(''):`<button class="line" data-a="impall">${M.length?'Change muscles':'Choose muscles'}</button>`)}});
const impList=o=>{const t=IMP.T[o.i],G=new Set(t.x.p.map(m=>GR[m])),near=x=>x.p.some(m=>G.has(GR[m]))?1:0,q=nz(o.q||'').split(' ').filter(Boolean),L=S.ex.filter(x=>q.every(w=>nz(x.name).includes(w))).sort((a,b)=>(b.id==t.to)-(a.id==t.to)||near(b)-near(a)||a.name.localeCompare(b.name)).slice(0,60);return L.length?card(L.map(x=>`<button class="row" data-a="impto" data-i="${x.id}"><span class="rt"><span>${E(x.name)}</span><small>${E(grp(x.p)||TY[x.type]?.[0]||'')}</small></span>${x.id==t.to?ic('checkmark',18):''}</button>`).join('')):empty(S.ex.length?'No exercise with this name.':'You have no exercises yet.')};
const impCur=()=>IMP.T[topv().i],impEdit=g=>{const t=impCur();g(t);t.mine=1;t.to=''};
const impGo=(n,t,u,o)=>{let I;try{I=impOpen(n,t,u,o)}catch(e){log('import: '+(e?.stack||e));I=IMP={kind:'other',why:'The file could not be read.',file:n}}if(topv()?.v=='imppaste')S.stk.pop();if(I.kind=='forma'){IMP=null;if(topv()?.v=='imp')S.stk.pop();return openBackup(t.replace(/^\ufeff/,''),0,n)}if(topv()?.v!='imp')S.stk.push({v:'imp'});hap(I.kind=='other'?'warning':'light');draw()};
Object.assign(A,{
 async impfile(){const q=await nat('pick',{types:['csv','json','txt']});if(q?.text!=null)impGo(q.name,q.text)},
 imppaste(){push('imppaste')},impread(){const t=$('imtx')?.value||'';t.trim()?impGo('Pasted text',t):toast('There is nothing to read')},
 impclose(){const d=IMP?.done;IMP=null;d?pop():draw()},
 impunit(i){impGo(IMP.file,IMP.text,i,IMP.od?.v)},impord(i){impGo(IMP.file,IMP.text,IMP.unit,i)},impbad(){push('impbad')},
 imprun(){const I=IMP;if(!I||I.done||(I.kind=='meas'?!(I.wt.length+I.body.length):!I.add?.length))return;impRun(I);if(topv())topv().done=1;hap('success');sy={};draw()},
 impundo(i){const B=S.imps.find(b=>b.id==i);if(!B)return;const o=S;S={...S};impUndo(i);IMP=null;toast(`Removed ${B.kind=='meas'?'measurements':pl(B.n,'workout')}`,()=>{S=o});draw()},
 impold(i,el){const B=S.imps.find(b=>b.id==i);menu(el,[['Undo this import',()=>A.impundo(i),{x:1,ic:'arrow.counterclockwise'}]],B.file||'')},
 impmap(i){push('impmap',{i:+i})},impk(i){topv().k=+i;draw()},impall(){topv().all=1;draw()},
 impmu(m){impEdit(t=>{const p=t.x.p.includes(m),s=t.x.s.includes(m);t.x.p=t.x.p.filter(q=>q!=m);t.x.s=t.x.s.filter(q=>q!=m);if(p)t.x.s.push(m);else if(!s)t.x.p.push(m)});draw()},
 impto(i){const t=impCur();t.to=i;t.mine=1;pop()},
 async opened(){const q=await nat('opened').catch(()=>null);if(q?.text!=null){S.stk=[];S.tab=3;impGo(q.name,q.text)}}});
Object.assign(ON,{
 /** Soubor z prohlížeče: UTF-8, UTF-16 nebo starší kódování z Excelu. stream: soubor useknutý uprostřed písmene je pořád UTF-8. */
 async impfile(g){const b=await g.arrayBuffer(),u=new Uint8Array(b);let t;if(u[0]==255&&u[1]==254)t=new TextDecoder('utf-16le').decode(b);else try{t=new TextDecoder('utf-8',{fatal:true}).decode(b,{stream:true})}catch{t=new TextDecoder('windows-1250').decode(b)}impGo(g.name,t)},
 impq(el){topv().q=el.value;$('iml').innerHTML=impList(topv())},
 impname(el){impEdit(t=>t.x.name=el.value.trim()||t.title)},
 imptype(el){impEdit(t=>t.x.type=el.value)},impeq(el){impEdit(t=>t.x.eq=el.value)}});
READY.push(()=>NV&&A.opened());

// ---------- vlastní data z aplikace ----------
// Aplikace může v sobě mít export z Hevy (App/Seed, soukromý repozitář, sem nikdy nepatří). Přidá se jednou samo, po vykreslení a až když není co přerušit.
//   nat('seed',{do:''}) -> {v verze, done naposledy přidaná} nebo null, do:'read' -> text JSON {v,csv,ex:[{t název v Hevy,p,s,eq,step,was:[starší odhady]}]}, do:'done' zapíše, že je hotovo.
//   Hotovo se pamatuje v telefonu i ve stavu (S.seed), aby se po návratu starší zálohy ani po nové instalaci s obnovou nepřidalo znovu.
let SEED=null,seedOn=0;
const seedSig=x=>[x.p.join('+'),x.s.join('+'),x.eq].join('|'),seedFree=()=>!S.act&&!(IMP&&!IMP.done)&&!(S.stk||[]).some(o=>/^(rout|hvrt|hvone|imp|exedit|gypick|ord)/.test(o?.v||''));
/** Doplní do stavu, co v něm chybí: tréninky (jen když v něm žádné z Hevy nejsou), cviky, rutiny a složky. Vlastní a upravené věci nechá být. Vrací počty. force = i to, co už jednou viděl. */
function seedAdd(D,force){
 const I=impHevy(impCSV(D.csv)),O=new Map(D.ex.map(e=>[e.t,e])),n={hist:0,ex:0,rout:0,fix:0},by=new Map;I.file='Hevy';
 S={...S,ex:S.ex.map(x=>x.hv?{...x,hv:[...x.hv]}:x),imps:S.imps.map(b=>({...b})),hist:S.hist.map(h=>({...h}))};
 const was=new Set(S.ex.map(x=>x.id)),had=S.hist.length;impPlan(I);const have=I.dup.some(d=>S.hist.find(h=>h.id==d.h)?.src=='hevy'),im=S.hist.filter(h=>h.src=='hevy').map(h=>h.ts),fill=x=>{const e=O.get(x.hv?.[0]);if(e)Object.assign(x,{p:[...e.p],s:[...e.s],eq:e.eq,step:e.step})};
 // Importoval jen část (starší nebo useknutý soubor): doplní se, co je před ní a za ní. Díra uvnitř je smazaný trénink a zůstane.
 if(have&&I.add.length&&sumBy(S.imps.filter(b=>b.kind=='hevy'),b=>b.n)<I.W.length){const a=Math.min(...im),b=Math.max(...im),no=new Set(I.add.filter(w=>w.ts>=a&&w.ts<=b));I.W=I.W.filter(w=>!no.has(w));impPlan(I)}else if(have)I.add=[];
 if(I.add.length){impRun(I);S.ex.forEach(x=>was.has(x.id)||fill(x));n.hist=S.hist.length-had}
 if(have||!n.hist){
  // Historie už tu je. Chybějící cvik se doplní, jen když ho neměl žádný z jejích tréninků, jinak ho smazal nebo sloučil s jiným.
  const H=new Map(S.hist.map(h=>[h.id,h])),seen=new Set(I.dup.flatMap(d=>H.get(d.h).items.length?d.w.items.map(i=>i.title):[])),nm=new Set(S.ex.flatMap(x=>[x.name,...x.hv||[]]).map(nz));
  for(const e of D.ex)if(!seen.has(e.t)&&!nm.has(nz(e.t))){S.ex.push({id:uid(),name:e.t,p:[...e.p],s:[...e.s],eq:e.eq,type:e.type||'wr',step:e.step,img:'',hv:[e.t]});n.ex++}
  // Svaly, které starší import jen odhadl a od té doby se jich nikdo nedotkl.
  S.ex=S.ex.map(x=>{const e=O.get(x.hv?.[0]);const st=x.step==EQ[x.eq]?.[1]&&x.step!=e?.step;if(!e||x.name!=e.t||!e.was?.includes(seedSig(x))&&!(st&&seedSig(x)==seedSig(e)))return x;n.fix++;return{...x,p:[...e.p],s:[...e.s],eq:e.eq,step:x.step==EQ[x.eq]?.[1]?e.step:x.step}})}
 MEM.clear();if(force)S.hvrt={...S.hvrt,seen:[]};const P=hvPlan(),mine=new Set(S.rout.map(q=>q.id));
 // Tréninky bez rutiny se naváží na jeho vlastní rutinu stejného názvu.
 for(const[i,L]of P.own)for(const k of L){const h=S.hist.find(h=>h.id==k);if(h&&!mine.has(h.rid)){h.rid=i;n.link=1}}
 // Rutina ze staršího importu, které se nikdo nedotkl, je slepá kopie posledního tréninku: dostane nový obsah.
 const pat=I=>I.map(i=>i.ex+i.sets.map(s=>s.t).join('')).join();for(const q of P.R)if(q.id){const o=S.rout.find(z=>z.id==q.id),h=S.hist.findLast(h=>h.src&&nz(h.name)==nz(o.name));if(h&&pat(o.items)==pat(h.items.filter(i=>i.sets.length)))S.rout=S.rout.map(z=>z==o?{...o,items:hvItems(S.hist.filter(h=>q.hs.includes(h.id)),new Set(S.ex.map(x=>x.id)))}:z)}
 if(hvOn(P).length)n.rout=hvMake(P).length;MEM.clear();return n}
async function seedGo(force){
 if(!NV||window.DEMO||seedOn)return;seedOn=1;
 try{
  // Starší aplikace operaci nezná a není co řešit.
  try{SEED=await nat('seed',{do:''})}catch{SEED=null}
  if(!(SEED?.v>0))return;const v=SEED.v,old=S.seed?.v>=v;
  if(!force&&(old||SEED.done>=v)){if(old&&!(SEED.done>=v))await nat('seed',{do:'done'});return}
  if(force?!!S.act:!seedFree()){if(force)toast('Finish the workout first');else SEED.wait=1;return}
  const D=JSON.parse(await nat('seed',{do:'read'}));
  // Bez uloženého stavu a jeho kopie se nic nemění, zkusí se to při dalším spuštění.
  if(await flush()!==true)return;await nat('backupnow',{tag:'seed'});
  if(force?!!S.act:!seedFree()){SEED.wait=force?0:1;return}
  const o=S,mark={v,at:Date.now()};let n;try{n=seedAdd(D,force)}catch(e){S=o;MEM.clear();throw e}
  S.seed=mark;HV=null;const any=n.hist||n.ex||n.rout||n.fix,back=any&&backTo(o);draw();
  if(await flush()===true){await nat('seed',{do:'done'});SEED.done=v}
  if(any||force)toast(any?(n.hist?`${pl(n.hist,'workout')}${n.rout?' and '+pl(n.rout,'routine'):''} from Hevy added`:n.rout?`${pl(n.rout,'routine')} from Hevy added`:'Exercises from Hevy updated'):'Nothing new to add',back)
 }catch(e){log('seed: '+err(e));if(force)toast('Not added: '+err(e))}finally{seedOn=0}}
A.seedagain=()=>seedGo(1);
AFTER.push(()=>{if(SEED?.wait&&!seedOn&&seedFree()){SEED.wait=0;setTimeout(seedGo,400)}});
READY.push(()=>{if(NV&&!window.DEMO)setTimeout(seedGo,500)});
