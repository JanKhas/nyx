'use strict';
// Forma, databáze potravin: načtení, hledání, zápis větou, čtení etiket. Žádné obrazovky.
// Ven: foodById(id), dbReady() (základní potraviny a jídla), dbReady(1) (i balené), fsearch(q,{m,k,limit,f}), fdUse(m), foodSay(text), aiLines(text), byCode(ean), parseLabel(řádky), kcalOf(v).

/** Pořadí 30 mikroživin v poli mi: [název, jednotka]. */
const FMI=[['Cholesterol','mg'],['Monounsaturated','g'],['Polyunsaturated','g'],['Omega 3','g'],['Omega 6','g'],['Alcohol','g'],['Water','g'],['Vitamin A','µg'],['Vitamin D','µg'],['Vitamin E','mg'],['Vitamin K','µg'],['Vitamin B1','mg'],['Vitamin B2','mg'],['Vitamin B3','mg'],['Vitamin B5','mg'],['Vitamin B6','mg'],['Vitamin B7','µg'],['Vitamin B9','µg'],['Vitamin B12','µg'],['Vitamin C','mg'],['Potassium','mg'],['Calcium','mg'],['Magnesium','mg'],['Phosphorus','mg'],['Iron','mg'],['Zinc','mg'],['Iodine','µg'],['Copper','mg'],['Manganese','mg'],['Leucine','g']];
/** Energie z makroživin podle pravidel EU (vláknina 2 kcal). */
const kcalOf=v=>4*(v[1]||0)+4*(v[2]||0)+9*(v[3]||0)+2*(v[4]||0);

// bcl: čárový kód -> id potraviny, kterou mu Honza přiřadil; scans: posledních 30 kódů {c,n,id,t}
defs({bcl:{},scans:[]});

// ---------- text ----------
/** Text pro hledání: bez diakritiky, jen a-z a číslice, desetinná čárka jako podtržítko. Zachová konce řádků. */
const ffold=s=>nz(s).replace(/(\d)[.,](?=\d)/g,'$1_').replace(/[^a-z0-9_\n]+/g,' ');
const ftok=s=>ffold(s).split(/\s+/).filter(Boolean);
const FSTOP=new Set('s se a i na v ve z ze do k ke u o od pro with and of the in on for or an'.split(' '));
/** Kmen slova: české a anglické koncovky a pohyblivé e (párek, párky). */
const fstem=w=>{let s=FSC.get(w);if(s===undefined){if(FSC.size>40000)FSC.clear();FSC.set(w,s=fstem0(w))}return s},FSC=new Map(),fstem0=w=>{if(w.length<4||/\d/.test(w))return w;const cut=(s,x)=>{const t=s.replace(x,'');return t.length>2?t:s};
 let s=cut(w,/(iho|imi|ymi|ami|emi|ych|ich|ach|ech|eho|emu|ou|em|im|ym|um|es)$/);if(s==w)s=cut(w,/(?<=[^aiousy])s$/);s=cut(s,/[aeiouy]$/);return s.length>3?s.replace(/([^aeiouy])e([kcn])$/,'$1$2'):s};
/** Liší se nejvýš jedním překlepem (záměna, vynechání, přidání, prohození)? */
const fdTypo=(a,b)=>{const m=a.length,n=b.length;if(Math.abs(m-n)>1)return false;let i=0;while(i<m&&i<n&&a.charCodeAt(i)==b.charCodeAt(i))i++;if(i==m&&i==n)return true;
 const eq=(x,y)=>{while(x<m&&y<n)if(a.charCodeAt(x++)!=b.charCodeAt(y++))return false;return x==m&&y==n};
 return m==n?eq(i+1,i+1)||i+1<m&&a[i]==b[i+1]&&a[i+1]==b[i]&&eq(i+2,i+2):m>n?eq(i+1,i):eq(i,i+1)};
/** Slovo dotazu: t text, s kmen, alt jiná slova stejného významu. */
const FALT={__proto__:null,mliko:['mleko'],mlika:['mleko'],mozarella:['mozzarella'],mozarela:['mozzarella'],brocoli:['broccoli'],spagetti:['spaghetti','spagety'],cooked:['boiled'],varene:['boiled'],varena:['boiled'],vareny:['boiled'],yoghurt:['yogurt'],yogurt:['yoghurt'],prawns:['shrimp'],chips:['crisps'],fries:['hranolky'],oatmeal:['oats','porridge'],minced:['mince'],ground:['mince'],courgette:['zucchini'],zucchini:['courgette'],aubergine:['eggplant'],eggplant:['aubergine'],curd:['quark'],cottage:['cottage'],toast:['toust'],vajicko:['vejce'],vajicka:['vejce'],chlebik:['chleb'],pecivo:['rohlik'],bilkoviny:['protein'],bilkovina:['protein']};
const fterms=q=>{let T=ftok(q);const c=T.filter(t=>!FSTOP.has(t));if(c.length)T=c;return T.slice(0,7).map((t,i,a)=>({t,s:fstem(t),pl:/...[aio]s$/.test(t)?t.slice(0,-1):'',last:i==a.length-1,num:/^\d/.test(t),alt:(FALT[t]||[]).map(x=>({t:x,s:fstem(x)}))}))};
/** Jak dobře slovo w (s kmenem ws) odpovídá slovu dotazu: 1 stejné, .93 jiný tvar, míň začátek slova, 0 nic. */
const fq1=(q,w,ws)=>{if(w==q.t)return 1;if(q.num)return 0;if(ws==q.s&&q.s.length>2||q.pl&&w==q.pl)return .93;if(w.startsWith(q.t))return q.last?.9-Math.min(.12,(w.length-q.t.length)*.015):.76;if(q.s.length>3&&w.startsWith(q.s))return .74;return 0};
const fqual=(q,w,ws)=>{let b=fq1(q,w,ws);if(b<.95&&q.alt)for(const a of q.alt)b=Math.max(b,(a.t==w||a.s==ws)?.95:0);return b};
const ftypo=(q,w,ws)=>{if(q.num||q.t.length<4||w.length<3)return 0;if(fdTypo(q.t,w)||q.s.length>3&&ws.length>3&&fdTypo(q.s,ws))return w[0]==q.t[0]?.72:.62;if(q.last&&q.t.length>4&&w.length>q.t.length&&(fdTypo(q.t,w.slice(0,q.t.length))))return .64;return 0};

// ---------- načtení ----------
// Index základních potravin a jídel: D záznamy, W slovník [slovo, kmen, čísla záznamů]. Balené: P surový text, H text bez diakritiky, o a h začátky řádků, w seřazený slovník, q a p výrobky ke slovům, M značky při hledání.
/** Anglický název s hlavním slovem na začátku: „Semi-skimmed milk, 1.5 %“ -> „milk semi skimmed 1_5“. Vlnka na konci značí, že první slovo bylo jinde. */
const fhead=n=>{const a=n.replace(/\(.*?\)/g,' ').split(',')[0],w=ftok(a.split(/ with | in | without | from | for /)[0]).filter(x=>!/^\d/.test(x)),h=w.at(-1);if(!h||w.length<2)return ffold(n).trim();const all=ftok(n);all.splice(all.indexOf(h),1);return h+' '+all.join(' ')+' ~'};
const FDB={D:[],id:new Map(),W:[],B:null,ok:0,all:0,P:'',H:'',o:null,h:null,n:0,w:[],q:null,p:null,M:null};
const FDC=new Map();
const FPREP=/,.*(stewed|dried|canned|drained|grilled|poached|frozen|baked|roasted|braised|fried|salted|smoked|steamed|cooked, |candied|sweetened|warmed)/;
function*fdBase(){
 const V=new Map(),add=(id,kind,rk,line,phr,more=[])=>{const i=FDB.D.length,L=phr.split('\n'),d={id,kind,rk,line,ph:phr,hd:[L[0].split(' ')[0],(L[1]||'').split(' ')[0]],pv:kind=='b'&&FPREP.test(line.slice(0,160).split('|')[1])};FDB.D.push(d);FDB.id.set(id,i);for(const w of new Set([...phr.split(/[ \n]+/),...more])){if(!w||w=='~')continue;let a=V.get(w);if(!a)V.set(w,a=[]);a.push(i)}};
 const B=FDB.B=new Map();let n=0;
 for(const l of(window.FOODS||'').split('\n')){const a=l.split('|',12);if(a.length<12)continue;const m=l.split('|')[12];B.set(a[0],l);add('b:'+a[0],'b',+m||0,l,fhead(a[1])+'\n'+ffold(a[2].replace(/;/g,'\n')).trim(),/without fat$/.test(a[1])?['bez','tuku']:[]);if(!(++n%200))yield}
 for(const l of(window.DISHES||'').split('\n')){const a=l.split('|');if(a.length<8)continue;add('d:'+a[0],'d',0,l,ffold(a[1]).trim()+'\n'+fhead(a[2])+'\n'+ffold(a[3].replace(/;/g,'\n')).trim());if(!(++n%200))yield}
 for(const[w,a]of V)FDB.W.push([w,fstem(w),a]);FDB.ok=1}
function*fdPack(){
 const P=FDB.P=window.PRODUCTS||'';delete window.PRODUCTS;if(!P){FDB.all=1;return}
 const o=[],h=[],H=[],V=new Map();let i=0,L=0,I=new Uint32Array(6e5),N=new Uint32Array(6e5),k=0;
 while(i<P.length){let c='';const n0=o.length;for(let q=0;q<400&&i<P.length;q++){let e=P.indexOf('\n',i);if(e<0)e=P.length;const a=P.indexOf('|',i),b=P.indexOf('|',a+1),d=P.indexOf('|',b+1);o.push(i);c+=' '+P.slice(a+1,b)+' _ '+P.slice(b+1,d)+' \n';i=e+1}
  c=ffold(c);H.push(c);let j=0,n=n0;while(j<c.length){const e=c.indexOf('\n',j);h.push(L+j);for(const w of c.slice(j,e).split(' ')){if(!w||w=='_')continue;let id=V.get(w);if(id===undefined)V.set(w,id=V.size);if(k==I.length){const a=new Uint32Array(k*2),b=new Uint32Array(k*2);a.set(I);b.set(N);I=a;N=b}I[k]=id;N[k++]=n}n++;j=e+1}L+=c.length;yield}
 // Seřazený slovník a k němu čísla výrobků za sebou: začátek slova = souvislý úsek.
 const B=new Map();for(const w of V.keys()){const a=w.slice(0,2);B.has(a)?B.get(a).push(w):B.set(a,[w])}yield;const W=[];for(const a of[...B.keys()].sort())for(const w of B.get(a).sort())W.push(w);yield;
 const rk=new Uint32Array(W.length),q=new Uint32Array(W.length+1),p=new Uint32Array(k);W.forEach((w,r)=>rk[V.get(w)]=r);for(let a=0;a<k;a++)q[rk[I[a]]+1]++;for(let a=0;a<W.length;a++)q[a+1]+=q[a];yield;const at=q.slice();for(let a=0;a<k;a++)p[at[rk[I[a]]]++]=N[a];yield;
 FDB.H=new TextDecoder().decode(new TextEncoder().encode(H.join('')));yield;Object.assign(FDB,{o:Uint32Array.from(o),h:Uint32Array.from(h),n:o.length,w:W,q,p,M:new Uint8Array(o.length)});FDB.all=1}
/** Úsek slovníku balených potravin se slovy na x: [od, do). */
const fdRange=x=>{const W=FDB.w,lb=z=>{let a=0,b=W.length;while(a<b){const c=(a+b)>>1;W[c]<z?a=c+1:b=c}return a};return[lb(x),lb(x+'~')]};
const fdRun=async g=>{let t=performance.now();while(!g.next().done)if(performance.now()-t>10){await new Promise(r=>setTimeout(r));t=performance.now()}};
/** Bez čekání, pro testy. */
const dbBuild=()=>{for(const _ of fdBase());for(const _ of fdPack());FDC.clear();MEM.clear()};
const fdTag=u=>new Promise(ok=>{if(!document.head)return ok();const s=document.createElement('script');s.src=u;s.async=true;s.onload=()=>{s.remove();ok()};s.onerror=()=>{s.remove();log('Missing '+u);ok()};document.head.append(s)});
let fdP1=null,fdP2=null;
const dbReady=all=>{fdP1??=(async()=>{await Promise.all([fdTag('foods.js'),fdTag('dishes.js')]);await fdRun(fdBase());FDC.clear();MEM.clear();fdCzRun();delete window.FOODS;delete window.DISHES})();
 fdP2??=fdP1.then(async()=>{await new Promise(r=>setTimeout(r,60));await fdTag('products.js');await new Promise(r=>setTimeout(r));await fdRun(fdPack())});return all?fdP2:fdP1};
/** Záloha pro anglické dotazy: americká databáze USDA. */
const fdUsRows=s=>s.split('\n').filter(Boolean).map(l=>[' '+ffold(l.slice(0,l.indexOf('|'))),l]),fdUsHas=(h,q)=>{if(!h.includes(' '+q.t[0])&&!q.alt.length)return false;for(const w of h.split(' '))if(w&&(w==q.t||q.last&&q.t.length>2&&w.startsWith(q.t)||!q.num&&(q.s.length>3||/s$/.test(q.t)||/s$/.test(w))&&fqual(q,w,fstem(w))>.9))return true;return false};
let fdUS=null;const fdUsda=(T,n)=>{if(fdUS==null){fdUS=[];fdTag('usda.js').then(()=>{fdUS=fdUsRows(window.USDA||'');delete window.USDA});return[]}
 const out=[];for(const[h,l]of fdUS){let ok=1;for(const q of T)if(!fdUsHas(h,q)){ok=0;break}if(ok)out.push(l)}return out.sort((a,b)=>a.length-b.length).slice(0,n).map(l=>{const a=l.split('|');return{n:a[0],v:[...a.slice(1,5).map(Number),null,null,null,null],us:[],src:'USDA'}})};
READY.push(()=>{(window.requestIdleCallback||(g=>setTimeout(g,350)))(()=>dbReady(),{timeout:1500})});

// ---------- záznamy ----------
const fnum=x=>x===''||x==null?null:+x,funits=s=>(s||'').split(';').filter(Boolean).map(x=>{const i=x.lastIndexOf(':');return[x.slice(0,i),+x.slice(i+1)]}).filter(x=>x[1]>0);
const fliq=us=>us.some(x=>/^(glass|bottle|can|shot|half litre|large beer|small beer|pint)/.test(x[0]))?1:0;
/** Hodnoty na 100 g hotového jídla ze surovin [{v,g,mi?}] a hotové váhy. Co chybí u víc než pětiny váhy, je neznámé. */
const fsum=(it,y,n,get)=>{const W=sumBy(it,x=>x.g)||1,Y=y||W,V=it.map(get);return Array.from({length:n},(_,i)=>{let s=0,miss=0;for(let k=0;k<it.length;k++){const q=V[k]?.[i],g=it[k].g;if(q==null)miss+=g;else s+=q*g}return miss>W*.2?null:s/Y})};
const fmix=(it,y)=>fsum(it,y,8,x=>x.v),fmB=new Set(),fmixMi=(it,y)=>{const M=it.map(x=>{if(fmB.has(x.id))return;fmB.add(x.id);try{return foodById(x.id)?.mi}finally{fmB.delete(x.id)}});return M.some(Boolean)?fsum(it,y,30,x=>M[it.indexOf(x)]):null};
/** Mikroživiny spočítá až při prvním čtení; do kopií ({...x}) se nedostanou. */
const fdLazy=(x,g)=>{let m;return Object.defineProperty(x,'mi',{get:()=>m===undefined?m=g():m,enumerable:false,configurable:true})};
const fdMk=(kind,l)=>{const a=l.split('|');
 if(kind=='b'){const us=funits(a[11]);return fdLazy({id:'b:'+a[0],n:a[2].split(';')[0].trim(),en:a[1],v:a.slice(3,11).map(fnum),us,u:us[0],l:fliq(us),rk:+a[12],src:'BLS food database'},()=>{const m=(a[13]||'').split(',');return Array.from({length:30},(_,i)=>fnum(m[i]))})}
 if(kind=='d'){const np=a[2].match(/, (\d+) (slice|piece|egg)s$/),it=a[7].split(',').map(x=>{const[c,g]=x.trim().split('*'),b=foodById('b:'+c);return b?{id:b.id,n:b.n,v:b.v,g:+g}:null}).filter(Boolean),us=funits(a[5]),y=+a[6]||0;if(np&&us.length==1)us.push([np[2],r(us[0][1]/np[1]*10)/10]);return fdLazy({id:'d:'+a[0],n:a[1],en:a[2],v:fmix(it,y),us,u:us[0],l:a[4]=='drink'?1:0,it,y,cat:a[4],src:'Average recipe'},()=>fmixMi(it,y))}
 const us=[];if(+a[11]>0)us.push(['serving',+a[11]]);if(+a[12]>0&&+a[12]!=+a[11])us.push(['pack',+a[12]]);return{id:'p:'+a[0],bc:a[0],n:a[1],br:a[2],v:a.slice(3,11).map(fnum),us,u:us.find(x=>x[1]<1000&&!(a[3]*x[1]>1e5)),src:'Open Food Facts'}};
const fdLine=i=>{const s=FDB.o[i];return FDB.P.slice(s,i+1<FDB.n?FDB.o[i+1]-1:FDB.P.length)};
const fdPacked=c=>{if(!FDB.P||!c)return null;let i=FDB.P.startsWith(c+'|')?0:FDB.P.indexOf('\n'+c+'|')+1;if(!i&&!FDB.P.startsWith(c+'|'))return null;const e=FDB.P.indexOf('\n',i);return fdMk('p',FDB.P.slice(i,e<0?FDB.P.length:e))};
const fdRec=x=>{const it=x.it||[],W=sumBy(it,i=>i.g),Y=x.y||W,p=Y/(x.por||1),u=x.por&&Y?['portion',r(p*10)/10]:null;return fdLazy({id:x.id,n:x.n,v:fmix(it,Y),us:u?[u]:[],...(u?{u}:{}),it,y:Y,src:'My recipe'},()=>fmixMi(it,Y))};
const fdOwn=x=>({...x,us:x.us?.length?x.us:x.u?[x.u]:[],u:x.u||x.us?.[0],src:'My food'});
/** Potravina podle id, nebo null. b: základní, d: jídlo, p: balená, m: vlastní, r: recept. */
function foodById(id){
 if(!id)return null;const t=id[0];if(t=='m'){const x=S.foods.find(q=>q.id==id);return x?fdOwn(x):null}if(t=='r'){const x=S.rec.find(q=>q.id==id);return x?fdRec(x):null}
 if(FDC.has(id))return FDC.get(id);let x=null;if(t=='b'){const l=FDB.B?.get(id.slice(2));x=l?fdMk('b',l):null}else if(t=='d'){const i=FDB.id.get(id);x=i!=null?fdMk('d',FDB.D[i].line):null}else if(t=='p')x=fdPacked(id.slice(2));
 if(x){if(FDC.size>3000)FDC.clear();FDC.set(id,x)}return x}
/** Zkrácený UPC-E (8 číslic od 0 nebo 1) na plný UPC-A, nebo '' při špatné kontrolní číslici. */
const fdUpcE=c=>{if(!/^[01]\d{7}$/.test(c))return'';const d=c.slice(1,7),l=+d[5],x=c[0]+(l<3?d.slice(0,2)+l+'0000'+d.slice(2,5):l==3?d.slice(0,3)+'00000'+d.slice(3,5):l==4?d.slice(0,4)+'00000'+d[4]:d.slice(0,5)+'0000'+l);let s=0;for(let i=0;i<11;i++)s+=x[i]*(i%2?1:3);return(10-s%10)%10==+c[7]?x+c[7]:''};
/** Možné zápisy téhož kódu (UPC-A s nulou i bez, EAN-8, UPC-E). */
const fdCodes=c=>{c=String(c).replace(/\D/g,'');const z=c.replace(/^0+/,''),e=fdUpcE(c);if(!z)return[];return[...new Set([c,z,z.padStart(8,'0'),z.padStart(12,'0'),z.padStart(13,'0'),...(e?[e,'0'+e]:[])])].filter(x=>x.length>5)};
/** Potravina podle čárového kódu: vlastní, propojená, balená, dřív zapsaná. */
const byCode=c=>{const C=fdCodes(c),m=S.foods.find(x=>x.bc&&C.some(q=>fdCodes(x.bc).includes(q)));if(m)return fdOwn(m);
 for(const q of C)if(S.bcl?.[q]){const x=foodById(S.bcl[q]);if(x)return x}for(const q of C){const x=foodById('p:'+q);if(x)return x}
 for(const k of Object.keys(S.log).sort().reverse())for(const e of S.log[k])if(e.id&&C.some(q=>e.id=='p:'+q))return fdFrom(e);return null};
/** Potravina z položky deníku, když v databázi není. */
const fdFrom=e=>({...(foodById(e.id)||{id:e.id,us:e.u?[e.u]:[],src:e.id?.[0]=='p'?'Open Food Facts':''}),n:e.n,v:e.v,...(e.u?{u:e.u}:{}),...(e.l?{l:1}:{})});

// ---------- české názvy ve starších zápisech ----------
/** Zápisy z doby, kdy databáze ukazovala anglické názvy, dostanou český. Jen potravina s id ze základní databáze (b:), jejíž uložený název je přesně ten anglický z databáze: vlastní, ručně psané a přejmenované zůstanou. Hodnoty, gramy a id se nemění, anglický název jde kdykoli dohledat přes id. Vrací počet změn. */
const fdCz=()=>{if(!FDB.B)return 0;let n=0;const one=e=>{if(!e||typeof e.id!='string'||!e.id.startsWith('b:')||!e.n)return;const l=FDB.B.get(e.id.slice(2));if(!l)return;const i=l.indexOf('|'),j=l.indexOf('|',i+1);if(e.n!==l.slice(i+1,j))return;e.n=l.slice(j+1,l.indexOf('|',j+1)).split(';')[0].trim();n++},all=L=>Array.isArray(L)&&L.forEach(one);
 for(const k in S.log)all(S.log[k]);for(const q of[...S.sav,...S.tpl,...S.rep,...S.rec])all(q?.it);for(const o of S.stk){all(o.it);all(o.d?.it);one(o.x)}if(n)MEM.clear();return n};
// Po načtení databáze a znovu, když se vymění deník (obnova ze zálohy, import).
let fdCzL=null,fdCzN=-1;const fdCzRun=()=>{const n=Object.keys(S.log).length;if(!FDB.B||fdCzL===S.log&&fdCzN==n)return;fdCzL=S.log;fdCzN=n;if(fdCz()){save();draw()}};
AFTER.push(fdCzRun);

// ---------- co jí nejčastěji ----------
const fdKey=e=>e.id||'n:'+nz(e.n);
/** Výrobky, které nahradila vlastní potravina se stejným kódem: id výrobku -> id vlastní. */
const fdAlias=()=>memo('fdalias',()=>new Map(S.foods.flatMap(x=>x.bc?fdCodes(x.bc).map(c=>['p:'+c,x.id]):[])));
/** Použité potraviny za půl roku: klíč -> {e poslední záznam, g obvyklé množství v tomto jídle, n kolikrát, s skóre, d před kolika dny, mn kolikrát v tomto jídle}. Skóre: 0,97^dny, stejné jídlo naplno (jiné třetinou), do 1,5 h dvakrát. Vlastní potravina a recept mají v c dnešní podobu, takže po opravě se nenabízí staré hodnoty, a množství v jednotkách drží počet („1 portion“). */
const fdUse=(m=0)=>memo('fduse'+m,()=>{const M=new Map(),AL1=fdAlias(),t=tk(),h=new Date().getHours()+new Date().getMinutes()/60;
 for(const k of Object.keys(S.log).sort().reverse()){if(k>t)continue;const d=dayDiff(k,t);if(d>180)break;const A=S.log[k];for(let i=A.length-1;i>=0;i--){const e=A[i];if(e.q||!e.n)continue;const key=AL1.get(e.id)||fdKey(e);let x=M.get(key);if(!x)M.set(key,x={key,e,g:e.g,u:e.u,gm:null,n:0,mn:0,s:0,d});
  let w=Math.pow(.97,d)*(e.m==m?1:.35);if(e.t){const T=new Date(e.t),dh=Math.abs(T.getHours()+T.getMinutes()/60-h);if(Math.min(dh,24-dh)<=1.5)w*=2}x.n++;x.s+=w;if(e.m==m){x.mn++;if(x.gm==null){x.gm=x.g=e.g;x.u=e.u}}}}
 for(const x of M.values()){const c=/^[mr]:/.test(x.key)&&foodById(x.key);if(!c)continue;const now=u=>u&&c.us.find(q=>q[0]==u[0]),u=now(x.u);if(u&&u[1]!=x.u[1]&&x.u[1]>1)x.g=r(x.g/x.u[1]*u[1]*10)/10;x.c=c;x.e={...x.e,id:c.id,v:c.v,u:now(x.e.u)||(x.e.u?.[0]=='ml'?x.e.u:undefined)}}
 return M});

// ---------- hledání ----------
const FTIER=[24,17,4,-14];
/** Jak velkou část názvu dotaz pokrývá (nejlepší z názvu a synonym) a jestli sedí hlavní slovo. */
const fcov=(T,ph)=>{let best=0,all=0;for(const p of ph.split('\n')){const en=p.endsWith('~'),w=p.split(' ').filter(x=>x&&x!='~'&&!FSTOP.has(x)&&!/^\d/.test(x));if(!w.length)continue;let c=0,h=0;const got=T.map(q=>q.num?1:0);
 w.forEach((x,i)=>{const s=fstem(x);let b=0;T.forEach((q,k)=>{const v=fqual(q,x,s);if(v){got[k]=1;b=Math.max(b,v==1?1:v>.91?.86:v>.7?.55:0)}});c+=b;if(!i)h=(en?.42:.38)*b;else if(en&&i==1)h=Math.max(h,.14*b)});
 const full=got.every(Boolean),v=(c/w.length*.62+h)*(full?1:.55);if(v>best)best=v;if(full)all=1}return best+(all?0:-.15)};
/** Příplatky a srážky: přesné hlavní slovo názvu, varianta přípravy (pv), o kterou si neřekl. Hotová jídla z BLS (X, Y) až za naše recepty. */
const FASK=/^(susen|pecen|smazen|gril|dusen|mrazen|uzen|konzerv|solen|dried|canned|grill|froz|bak|roast|brais|fried|salt|smok|steam)/,fextra=(d,T,ask)=>d.kind!='b'?(d.hd[0]==T[0].t?4:0):(T.some(q=>d.hd[0]==q.t||d.hd[1]==q.t)?6:0)-(d.pv&&!ask?9:0)-(/^b:([XY]|Z00003)/.test(d.id)?12:0);
/** Kandidáti ze základních potravin a jídel. need: kolik slov musí sedět. */
function fdHits(T,need,typos){const n=FDB.D.length,Q=T.map(q=>{const a=new Float32Array(n);let any=0;const run=g=>{for(const[w,s,D]of FDB.W){const v=g(q,w,s);if(v){any=1;for(const i of D)if(v>a[i])a[i]=v}}};run(fqual);if(!any&&typos){any=0;run(ftypo);q.ty=any&&!q.num&&fdCnt(q)<6;if(FDB.all&&fdHas(q)&&!q.ty)a.pen=1}return a}),out=[];
 for(let i=0;i<n;i++){let c=0,s=0;for(const a of Q)if(a[i]){c++;s+=a[i]-(a.pen?.35:0)}if(c>=need&&c)out.push([i,s/T.length,c])}return out}
/** Kandidáti z balených, nejoblíbenější první: výrobky, kde jsou začátky všech slov. */
const fpre=q=>q.num?q.t:q.last&&q.t.length<4?q.t:q.s.length>2?q.s:q.t;
function fdPackHits(T,cap=160){if(!FDB.all||!FDB.n||!T.length)return[];const{q,p,M,h,H,w}=FDB,R=T.map(t=>{const x=fpre(t),[a,b]=fdRange(x);return t.num?(w[a]==x?[q[a],q[a+1]]:[0,0]):[q[a],q[b]]}).sort((a,b)=>(a[1]-a[0])-(b[1]-b[0])),out=[];
 if(R[0][0]==R[0][1])return out;M.fill(0);R.forEach(([a,b],k)=>{for(let i=a;i<b;i++)if(M[p[i]]==k)M[p[i]]=k+1});const n=R.length;for(let i=0;i<M.length&&out.length<cap;i++)if(M[i]==n)out.push([i,H.slice(h[i],i+1<h.length?h[i+1]:H.length)]);return out}
/** Oprava překlepu podle slov z balených potravin. */
const fdFix=q=>{if(q.num||q.t.length<4)return null;const W=FDB.w,D=FDB.q,L=q.t.length;let b=null,bn=0;for(let i=0;i<W.length;i++){const w=W[i];if(w.length<L-1||w.length>L+1)continue;const c=(D[i+1]-D[i])*(w[0]==q.t[0]?3:1);if(c>bn&&c>1&&fdTypo(q.t,w)){b=w;bn=c}}return b&&{...q,t:b,s:fstem(b),fix:1}},fdCnt=q=>{if(!FDB.all||!FDB.n)return 0;const[a,b]=fdRange(q.t);return FDB.q[b]-FDB.q[a]},fdHas=q=>{if(!FDB.all||!FDB.n)return false;const[a,b]=fdRange(q.s.length>2?q.s:q.t);return b>a};
// Názvy výrobků, které v základní databázi zastupuje jen obecná potravina.
const FBRAND=/^(tatrank|horalk|fidork|studentsk|margot|kinder|twix|mars|bounty|oreo|kit ?kat|milka|pribinac|lipanek|termix|kostici|monte|actimel|activia|lucin|philadelph|majka|birell|kofol|mila|disko|pedro|pringles|jojo|haribo|semtex|tiger|monster)/;
/** Záznamy, které nejlépe odpovídají obvyklému významu slova (FSAY). */
const fdSameC=new Map(),fdSame=A=>{let x=fdSameC.get(A);if(!x){const T=fterms(A);let L=fdHits(T,T.length).filter(h=>FDB.D[h[0]].rk<2).map(h=>[h[0],fcov(T,FDB.D[h[0]].ph)]);const B=L.filter(h=>FDB.D[h[0]].kind=='b');const mc=Q=>Math.max(...Q.map(h=>h[1]));if(B.length&&(T.length<4||mc(B)>mc(L)-.03))L=B; /* delší název míří přesně, třeba na jídlo */const m=Math.max(...L.map(h=>h[1]));x=new Set(L.filter(h=>h[1]>m-.03).map(h=>h[0]));fdSameC.set(A,x)}return x};
/** Řádek výrobku se všemi třemi makry; neúplné jdou při shodě až za úplné. */
const FFULL=/^(?:[^|]*\|){4}(?:[^|]+\|){3}/;
/** Hledání: fsearch('kureci prsa',{m:jídlo,limit:40,f:''|'b'|'d'|'p'|'m'}). Vrací potraviny s g (obvyklé množství) a used. Číslice = čárový kód. */
function fsearch(q,o={}){
 const lim=o.limit||40,f=o.f||'';const bc=/^[\d\s-]+$/.test(q)?q.replace(/\D/g,''):'';if(bc.length>7&&bc.length<15){const x=byCode(bc);return x?[{...x,g:fdUse(o.m).get(x.id)?.g}]:[]}
 const T=fterms(q);if(!T.length)return[];const U=fdUse(o.m),F=S.fav,R=[],ub=x=>x?30+Math.min(26,9*Math.log2(1+x.s*2)):0;
 const own=memo('fdown'+(o.m||0),()=>{const a=[],add=(x,t,ph,g)=>{const w=[...new Set(ph.split(/[ \n]+/))].filter(Boolean);a.push({x,t,ph,w:w.map(z=>[z,fstem(z)]),g})};for(const x of S.foods){const z=fdOwn(x);add(z,30,ffold(x.n+(x.br?'\n'+x.n+' '+x.br:'')))}for(const x of S.rec)add(()=>fdRec(x),30,ffold(x.n));for(const[k,u]of U)if(!/^[mr]:/.test(k)&&!FDB.id.has(k))add(()=>fdFrom(u.e),0,ffold(u.e.n+(u.e.br?'\n'+u.e.n+' '+u.e.br:'')),u);return a});
 const seen=new Set(fdAlias().keys()),pushOwn=(T,typ)=>{for(const z of own){let c=0,s=0;for(const q of T){let b=0;for(const[w,k]of z.w){const v=fqual(q,w,k)||(typ?ftypo(q,w,k):0);if(v>b)b=v}if(b){c++;s+=b}}if(c==T.length){const x=typeof z.x=='function'?z.x():z.x,u=z.g||U.get(x.id);const id=x.id||'n:'+nz(x.n);if(seen.has(id))continue;seen.add(id);if(f&&f!=(id[0]=='n'?'':id[0]=='r'?'m':id[0]))continue;R.push([100*s/T.length+24*fcov(T,z.ph)+z.t+ub(u)+(F[id]?24:0),x,u])}}};
 const base=(T,need,typ)=>{if(f&&f!='b'&&f!='d')return;const A=T.some(q=>FBRAND.test(q.t))?'':fsay(T.map(q=>q.s))||fsay(T.filter(q=>!FADJ.test(q.t)).map(q=>q.s)),A2=A?fdSame(A):null;const ask=T.some(q=>FASK.test(q.t));const own1=A2&&!T.some(q=>FADJ.test(q.t));let H=fdHits(T,need,typ);if(own1)H=H.filter(x=>!A2.has(x[0])).concat([...A2].map(i=>[i,1,T.length]));let C=H.map(([i,s,c])=>{const d=FDB.D[i];return[100*s+(d.kind=='d'?16:FTIER[d.rk])+fextra(d,T,ask)+(A2?.has(i)?22:0)+(U.has(d.id)?30:0),i,s,c]}).filter(x=>!f||FDB.D[x[1]].kind==f);if(C.length>130)C=C.sort((a,b)=>b[0]-a[0]).slice(0,130);
  for(const[k,i,s]of C){const d=FDB.D[i];if(seen.has(d.id))continue;seen.add(d.id);const u=U.get(d.id);R.push([k-(u?30:0)+24*(own1&&A2.has(i)?1:fcov(T,d.ph))+ub(u)+(F[d.id]?24:0),d,u])}};
 const pack=T=>{if(f&&f!='p')return;const ln=Math.log(FDB.n+1),C=fdPackHits(T),qf=ftok(q).join(' '),off=FBRAND.test(qf)||C.slice(0,80).some(x=>x[1].endsWith(' _ '+qf+' \n')||x[1].endsWith(' _ '+qf+'\n'))&&!R.some(x=>x[1].kind=='b'&&x[1].rk<2&&x[1].line.split('|').slice(1,3).some(p=>ftok(p.split(';')[0].replace(/\(.*?\)/g,'')).some(w=>fstem(w)==T[0].s)));for(const[i,L]of C){const nm=L.trim().split(' _ '),w=(nm[0]+' '+(nm[1]||'')).trim().split(' ');let s=0;for(const q of T){let b=0;for(const x of w){const v=fqual(q,x,fstem(x));if(v>b)b=v;if(b==1)break}s+=b}if(!s)continue;R.push([100*s/T.length+16*fcov(T,nm[0]+'\n'+w.join(' '))+14*(1-Math.log(i+1)/ln)-(T[0].fix?28:0)-(T.some(q=>q.ty&&!(' '+(nm[1]||'')+' ').includes(' '+q.t+' '))?45:0)-(nm[0]==qf&&(nm[1]||'').includes(qf)||FFULL.test(fdLine(i))?0:8)+(off&&(nm[1]?.trim()==qf||nm[0].startsWith(qf))?42:0),i,null])}};
 pushOwn(T,0);base(T,T.length,1);pack(T);
 // Nic nesedí celé: překlepy v balených a vlastních, pak i neúplná shoda.
 if(R.length<3){pushOwn(T,1);if(FDB.all){const X=T.map(q=>fdHas(q)?q:fdFix(q)||q);if(X.some(q=>q.fix)){X[0].fix=1;pack(X)}}}
 const none=!R.length;if(none&&T.length>1)base(T,Math.max(1,T.length-1),1);
 R.sort((a,b)=>b[0]-a[0]);
 // Skoro stejné položky ne vedle sebe: varianty jedné potraviny a balené se stejným názvem a energií jdou až za ostatní.
 const out=[],late=[],grp=new Map(),names=new Map();for(const[k,z,u]of R){if(out.length>=lim)break;const x=typeof z=='number'?fdMk('p',fdLine(z)):z.kind?foodById(z.id):z;if(!x||x.v[0]==null)continue;const id=x.id||'';if(typeof z=='number'){if(seen.has(id))continue;seen.add(id)}
  const key=ftok(x.n).filter(w=>!/^\d|^(uht|fresh|lactose|free|bez|laktozy|cerstv.|trvanliv.)$/.test(w)).map(fstem).sort().join(' '),kc=x.v[0],dup=names.get(key)?.some(z=>Math.abs(z-kc)<=Math.max(6,z*.08)||id[0]=='b'&&!x.n.includes('%')),g=id[0]=='b'?id.slice(0,6):id[0]=='p'?'p'+key:id,c=grp.get(g)||0,y={...x,g:u?.g,used:u?1:0};if(o.dbg)y.k=k;
  if(!u&&(dup||id[0]=='b'&&c>=3||id[0]=='p'&&c>=2)){late.push(y);continue}grp.set(g,c+1);names.set(key,[...(names.get(key)||[]),kc]);out.push(y)}
 const res=out.concat(late).slice(0,lim);if(none&&!f&&T.some(q=>q.t.length>3)){const us=fdUsda(T,12).map(x=>({...x,used:0}));return[...us,...res].slice(0,lim)}return res}

// ---------- zápis větou (čeština i angličtina, bez AI) ----------
const FNUM={__proto__:null,pul:.5,pulka:.5,pulku:.5,pulky:.5,half:.5,ctvrt:.25,ctvrtka:.25,quarter:.25,jeden:1,jedna:1,jedno:1,jednu:1,one:1,an:1,dva:2,dve:2,two:2,tri:3,three:3,ctyri:4,four:4,pet:5,five:5,sest:6,six:6,sedm:7,seven:7,osm:8,eight:8,devet:9,nine:9,deset:10,ten:10,jedenact:11,eleven:11,dvanact:12,twelve:12,trinact:13,ctrnact:14,patnact:15,fifteen:15,sestnact:16,sedmnact:17,osmnact:18,devatenact:19,dvacet:20,twenty:20,tricet:30,thirty:30,ctyricet:40,forty:40,padesat:50,fifty:50,sedesat:60,sixty:60,sedmdesat:70,seventy:70,osmdesat:80,eighty:80,devadesat:90,ninety:90,sto:100,hundred:100,dveste:200,tisic:1000,thousand:1000,dvema:2,dvou:2,tremi:3,ctyr:4,ctyrmi:4,peti:5,sesti:6,sedmi:7,osmi:8,deviti:9,deseti:10,puldruheho:1.5,puldruhe:1.5};
// [vzor, gramy nebo '' = počet, hledaná jednotka potraviny]. Jen tvary jednotek, ne začátky slov: „kuskus“ není kus a „plátek“ není plate.
const FUN=[[/^(kg|kilo|kila|kilogram\w*)$/,1000],[/^(g|gr|gram\w*|ml|mililitr\w*|millilit\w*)$/,1],[/^(dkg|dag|deka|deko|deky)$/,10],[/^(dl|dcl|deci|decka|decek)$/,100],[/^(cl)$/,10],[/^(l|litr\w*|liter\w*|litre\w*)$/,1000],
 [/^pullitr\w*$/,500,/half litre/],[/^pulkil\w*$/,500],[/^ctvrt(litr|kil)\w*$/,250],[/^pints?$/,500,/pint|half litre/],[/^(oz|ounces?)$/,28.35],[/^(lbs?|pounds)$/,453.6],
 [/^(lzic(e|i|ich|emi)?|pl|tbsps?|tablespoon\w*)$/,14,/tbsp/],[/^(lzicek|lzick\w*|kl|tsps?|teaspoon\w*)$/,5,/tsp/],[/^(hrst\w*|handful\w*)$/,30,/handful/],[/^(odmer(ka|ky|ku|kou|ek|ce)|scoops?|kopec(ek|k\w*))$/,30,/scoop/],[/^(sklenic\w*|sklenick\w*|sklen(ka|ky|ku|kou|ek|ce)|glass(es)?)$/,250,/glass/],[/^(hrn(ek|ec|ky|ku|kem|ce|icek|ick(y|u|em)|ecek|eck(y|u|em))|salek|salk\w*|cups?|mugs?)$/,240,/cup|glass|mug/],[/^(mis(ka|ky|ku|kou|ek|ce|a|u|y)|bowls?|talir(e|u|em|ek|ky|ku)?|plates?)$/,300,/bowl|serving|plate/],
 [/^(plat(ek|k(y|u|em|um|ech|ama))|krajic\w*|kole(cko|cka|cek)|skyv\w*|slices?)$/,'',/slice/],[/^(kous(ek|k(y|u|em|um|ech))|ctverec(ek|k(y|u|em|um|ech))|squares?)$/,'',/slice|square|piece/],[/^zvajec$/,55,/^egg/],[/^tabul(ka|ky|ku|ek|kou)$/,100,/bar/],[/^(porc(e|i|ich|emi)|portions?|servings?)$/,'',/serving|portion/],[/^(balen(i|im|ich)|balic(ek|k(y|u|em|um))|kelim(ek|k(y|u|em|um))|packs?|packets?|packages?|tubs?|plechov(ka|ky|ku|kou|ek|ce)|konzerv(a|u|y)|krabic(e|i|ka|ky|ku|ek)|sac(ek|k(y|u|em))|cans?|tins?|lahev|lahv\w*|bottles?)$/,'',/pack|tub|can|bottle/],[/^par(y|u)?$/,'',/pair/],[/^(kus(y|u|em|um|ech)?|ks|pieces?|pcs?|cele|celou|cely)$/,'']];
const FSKIP=/^(k|ke|na|v|ve|do|z|ze|jsem|si|sem|dal|dala|mel|mela|jedl|jedla|snedl|vypil|snidan\w*|obedu|obed|vecer\w*|svacin\w*|the|of|i|had|ate|for|breakfast|lunch|dinner|snack|asi|cca|circa|about|around|trochu|some|velk\w*|mal(y|a|e|ou)|to|jeste|pak|potom|then|taky|also|my|a|plus|x|big|small|large)$/;
// Obecná slova, pod kterými myslíme konkrétní potravinu.
const FSAY=Object.assign(Object.create(null),Object.fromEntries(Object.entries({chicken:'chicken breast fillet',kure:'chicken breast fillet','kureci maso':'chicken breast fillet','chicken meat':'chicken breast fillet',beef:'beef mince',hovezi:'beef mince',bread:'konzumni chleb',chleba:'konzumni chleb',protein:'whey protein powder',whey:'whey protein powder',sunka:'cooked ham',ham:'cooked ham',cheese:'eidam 30',syr:'eidam 30',eidam:'eidam 30',edam:'eidam 30',yogurt:'jogurt bily 3_5',yoghurt:'jogurt bily 3_5',jogurt:'jogurt bily 3_5',coffee:'coffee black',kava:'coffee black',espresso:'espresso',oats:'rolled oats',vlocky:'rolled oats',fish:'salmon',ryba:'salmon',losos:'salmon',salmon:'salmon',cocka:'lentils',cocky:'lentils','hovezi polevka':'hovezi vyvar s masem a nudlemi',polevka:'vegetable soup',soup:'vegetable soup','ryze kuretem':'kure s ryzi','vejce tvrdo':'egg boiled','hovezi platek':'beef steak','testoviny syrem':'four cheese pasta','kureci prsa':'chicken breast fillet','kruti prsa':'turkey breast skinless','vyvar kurete':'kureci vyvar s nudlemi',pivo:'pivo lezak plzenskeho',beer:'pivo lezak plzenskeho',roll:'bread roll white',mleko:'mleko polotucne 1_5',milk:'mleko polotucne 1_5',pasta:'pasta',testoviny:'pasta',spagety:'pasta',ryze:'white rice',rice:'white rice',butter:'maslo',maslo:'maslo',tuna:'tunak v oleji',tunak:'tunak v oleji',egg:'egg boiled',vejce:'egg boiled',potato:'potatoes boiled',spaghetti:'pasta',macaroni:'pasta',penne:'pasta','greek yogurt':'greek yogurt 5','greek yoghurt':'greek yogurt 5','recky jogurt':'greek yogurt 5',corn:'sweetcorn','sweet corn':'sweetcorn',kukurice:'sweetcorn','ryzove chlebicky':'rice cakes unsalted','rice cakes':'rice cakes unsalted',brambory:'potatoes boiled',kureci:'chicken breast fillet',kurete:'chicken breast fillet','chicken breast':'chicken breast fillet',svickova:'svickova na smetane maso s omackou','svickova smetane':'svickova na smetane maso s omackou',mac:'double decker burger','mac cheese':'four cheese pasta',caj:'black tea',tea:'black tea',
 vino:'white wine dry',okurka:'cucumber',vajicko:'egg boiled',vajicek:'egg boiled',veprove:'pork muscle meat','veprove maso':'pork muscle meat',kruti:'turkey breast skinless',turkey:'turkey breast skinless',cabbage:'white cabbage',musli:'muesli with dried fruit unsweetened',muesli:'muesli with dried fruit unsweetened',kesu:'cashew nuts',cashew:'cashew nuts',cashews:'cashew nuts',arasidy:'peanuts roasted',buraky:'peanuts roasted',peanut:'peanuts roasted',ovoce:'fruit salad unsweetened',fruit:'fruit salad unsweetened',por:'leek raw',pepr:'black pepper',tycinky:'pretzel sticks',chips:'potato crisps',flour:'wheat flour plain',coke:'cola',kola:'cola',knedlik:'houskovy knedlik czech dumpling',potatos:'potatoes boiled',tomatos:'tomato','oat milk':'oat drink unsweetened','soy milk':'soya drink unsweetened','soya milk':'soya drink unsweetened','almond milk':'almond drink unsweetened',omeleta:'omeleta prirodni',omelette:'omeleta prirodni','skimmed milk':'skimmed milk 0_1','odtucnene mleko':'skimmed milk 0_1','bily jogurt':'jogurt bily 3_5'}).map(([k,v])=>[k.split(' ').map(fstem).sort().join(' '),v])));
const fsay=L=>FSAY[[...L].sort().join(' ')];
const FADJ=/^(syrov|such|varen|pecen|smazen|grilov|dusen|mrazen|uzen|raw|dry|cooked|boiled|fried|baked|grilled|roasted|frozen)/;const fcook=/boiled|cooked|vařen|fried without|baked/,fraw=/^(syrov|such|raw|dry|nevar)/;
/** Jídlo má v názvu úpravu nebo přílohu, kterou věta neřekla („Smažený kapr“, „Bulgur se zeleninou“): samotná surovina má přednost. */
const fdExtra=(d,W)=>{const n=ftok(d.line.split('|')[1]);return n.some(x=>FADJ.test(x)&&!W.some(w=>w.slice(0,5)==x.slice(0,5)))||n.length>W.length&&/ (s|se|na|v|with) /.test(ffold(d.line.split('|')[1]))};
/** Nejlepší jistá potravina pro slova věty, nebo null. */
const fdBest=(words,strict)=>{words=words.filter(x=>x).flatMap(x=>/^milk[au]$/.test(x)?['mlecna','cokolada']:x=='pork'?['veprove']:x=='porridge'&&words.length==1?['ovesna','kase']:x);const w=words.join(' '),j=words.filter(z=>FADJ.test(z)),nu=words.filter(z=>/^\d/.test(z)),B0=words.filter(z=>!FADJ.test(z)).map(fstem),A0=fsay(B0.filter(z=>!/^\d/.test(z))),A=fsay(B0)||(A0&&nu.every(z=>(' '+A0+' ').includes(' '+z+' '))?A0:''),T=fterms(A?(j.length?A.replace(/ ?boiled/,''):A)+' '+j.join(' '):w).map(q=>({...q,last:false}));if(!T.length)return null;const raw=words.some(x=>fraw.test(x)),U=fdUse(0);let b=null,bs=0;
 const prep=/^(cooked|boiled|varen\w*|fried|smazen\w*|grilled|grilovan\w*|baked|pecen\w*|roasted|steamed|raw|syrov\w*|fresh|cerstv\w*|sliced|plain|bil\w*|white|mixed)$/,core=T.filter(q=>!prep.test(q.t)),need=core.length?core:T;
 const take=(ph,W,get,tier)=>{let s=0,ws=0,miss=0;for(const q of T){let v=0;const wt=need.includes(q)?1:.12;ws+=wt;for(const[x,k]of W){const z=fq1(q,x,k)||0,a=q.alt.some(n=>n.t==x||n.s==k)?.95:0;v=Math.max(v,z>=.92||z==.74||z==.76&&x.length-q.t.length<4?z:0,a)}if(!v&&q.t.length>4)for(const[x,k]of W)v=Math.max(v,ftypo(q,x,k));if(!v){if(need.includes(q))miss++;continue}s+=v*wt}
  if(miss>(strict?0:need.length>2?1:0))return;const k=100*s/ws+34*fcov(T,ph)+tier;if(k>bs){bs=k;b=get}};
 for(const x of S.foods)take(ffold(x.n),ftok(x.n).map(z=>[z,fstem(z)]),()=>fdOwn(x),34);for(const x of S.rec)take(ffold(x.n),ftok(x.n).map(z=>[z,fstem(z)]),()=>fdRec(x),34);
 for(const[k,u]of U)if(!/^[mr]:/.test(k)&&!FDB.id.has(k))take(ffold(u.e.n),ftok(u.e.n).map(z=>[z,fstem(z)]),()=>fdFrom(u.e),20);
 const C=fdHits(T,Math.max(1,T.length-1-(T.length-need.length)),1).filter(([i])=>FDB.D[i].kind=='d'||FDB.D[i].rk<2).sort((a,b)=>b[1]-a[1]).slice(0,300);
 for(const[i]of C){const d=FDB.D[i],W=d.ph.split(/[ \n]+/).map(z=>[z,fstem(z)]),nm=d.line.slice(0,160),grp=/^[CEHKTUV]/.test(d.line)&&!/oats|flour|semolina|flakes|bran/i.test(nm),ex=A||d.kind=='d'&&fdExtra(d,words);take(d.ph,W,()=>foodById(d.id),(d.kind=='d'?ex?8:14:FTIER[d.rk])-(/^b:([XY]|Z00003|Z000015)/.test(d.id)?12:0)+(!ex&&('\n'+d.ph+'\n').includes('\n'+w+'\n')?10:0)+(U.has(d.id)?16:0)+(d.kind=='b'&&!raw&&fcook.test(nm.split('|')[1])?grp?7:T.length>need.length?0:-6:0)-(d.pv&&T.length==need.length?6:0)+(raw&&d.kind=='b'&&!fcook.test(nm.split('|')[1])?9:0))}
 return bs>=88?b():null};
/** Množství v gramech: počet n a jednotka. Vrací [gramy, odhad?]. */
const fdGrams=(x,n,un)=>{const us=x?.us||[],cnt=us.filter(q=>!/tbsp|tsp|cup|handful|pack|tub|bottle|cube/.test(q[0])),one=((n!=null&&!un||un?.[1]===''&&!un[2])&&cnt.find(q=>!/^(serving|portion|plate|bowl)$/.test(q[0]))||cnt[0]||us[0])?.[1];
 if(un){const p=un[2]&&us.find(q=>un[2].test(q[0]));if(un[1]===''){if(p)return[(n??1)*p[1],0];return[(n??1)*(one||100),one&&!un[2]?0:1]}return[(n??1)*(p?p[1]:un[1]),0]}
 if(n!=null)return n>=20?[n,0]:[n*(one||100),one?0:1];return[one||100,1]};
/** Řádek věty na úseky {n počet, un jednotka, q slova ('&' = spojka), raw původní slova, post 1 = množství až za slovy, sw 1 = spojka „s“, tu [místo, jednotka] bez čísla za slovy: „hovězí plátek“}. */
const fdCut=line=>{const neu=()=>({n:null,un:null,q:[],raw:[],post:0}),G=[];let c=neu();const cut=()=>{if(c.q.length)G.push(c);else if(G.length&&c.n!=null&&G.at(-1).n==null){G.at(-1).n=c.n;G.at(-1).un=c.un}c=neu()};
 const W=line.replace(/(\d)(?:\u00a0(?=\d{3}(?!\d))| (?=000(?!\d)))/g,'$1').replace(/(\d)[.,](?=\d)/g,'$1.').replace(/½/g,' 0.5 ').replace(/¼/g,' 0.25 ').replace(/(\d+)\s*\/\s*(\d+)/g,(m,a,b)=>+b?' '+(+a/+b)+' ':m).replace(/(\d)\s*[x×]\s*(?=\d)/gi,'$1 * ').replace(/(\d)\s*%/g,'$1%').replace(/(\d)([^\d\s.%*])/g,'$1 $2')
  // „na tvrdo“ jedním slovem, „polévková lžíce“ je lžíce, „ze 3 vajec“ je váha vajec.
  .replace(/(^|\s)na\s+(tvrdo|m[eě]kko)/gi,'$1na$2').replace(/(pol[eé]vkov|k[aá]vov|[cč]ajov)\S*\s+(?=l[zž][ií][cč])/gi,'').replace(/(^|\s)ze?\s+(\S+)\s+vaj(?:ec|[ií][cč]ek)(?=\s|$)/gi,'$1$2 zvajec').split(/\s+/);
 W.forEach((w,i)=>{const t=nz(w).replace(/^[^a-z0-9.%*]+|[^a-z0-9.%*]+$/g,'').replace(/\.$/,'');if(!t)return;if(t=='*'){c.mul=1;return}
  const v=/^\d*\.?\d+$/.test(t)?+t:FNUM[t];if(c.n>0&&!c.q.length&&c.un==null){if(c.n<10&&/^(sta|ste|set|hundred)$/.test(t)){c.n*=100;c.w=100;return}if(/^(ctvrte|ctvrtiny|quarters)$/.test(t)){c.n/=4;return}}
  if(v!=null){if(t=='an'&&c.n!=null&&!c.q.length)return;if(c.mul&&c.n!=null){c.n*=v;c.mul=0;return}if(c.n==null&&c.q.at(-1)=='&')cut();const wd=!/\d/.test(t);if(wd&&c.w>=20&&v<c.w&&!c.q.length&&c.un==null){c.n+=v;c.w=v;return}c.w=wd?v:0;if(c.q.length&&c.n!=null||c.q.length&&c.post)cut();if(c.q.length)c.post=1;c.n=c.n==null?v:v<1?c.n+v:v;return}
  const u=/^(glass|cup|mug)$/.test(t)&&/^(noodle|cake)/i.test(W[i+1]||'')||c.n==null&&/^(kousk|platk|kus|slice|piece|square)(y|u|s)$/.test(t)?null:FUN.find(z=>z[0].test(t));
  if(u&&!(c.un&&c.q.length)&&!(/^(cele|cely|celou|l|cl)$/.test(t)&&c.n==null)){if(c.n==null&&c.q.at(-1)=='&')cut();
   if(c.n==null&&c.un==null&&c.q.length)c.tu??=[c.q.length,u];else{if(c.un==null){c.un=u;if(c.q.length)c.post=1}return}}
  if(c.post&&c.n!=null&&!/^(s|se|with|a|and)$/.test(t)&&!/%$/.test(t)&&!FADJ.test(t))cut();
  if(/^(s|se|with|a|and|i|plus|\+)$/.test(t)){if(!c.q.length)return;
   // „2 vejce a chleba“ jsou dvě jídla, počet patří jen prvnímu.
   if(!/^(s|se|with)$/.test(t)&&c.n!=null&&(!c.un||c.un[1]==='')&&!c.q.includes('&'))return cut();if(/^(s|se|with)$/.test(t))c.sw=1;c.raw.push(w);c.q.push('&');return}
  if(t=='x')return;if(FSKIP.test(t)&&!/%$/.test(t)){c.raw.push(w);return}
  c.q.push((/^sýrov/i.test(w)?'sý'+t.slice(2):t).replace('.','_').replace('%',''));c.raw.push(w)});
 cut();for(const g of G)while(g.q.at(-1)=='&'){g.q.pop();g.raw.pop()}return G.filter(g=>g.q.length)};
/** Zastupuje základní potravina „X s Y“ celá? Má spojku v názvu, nebo je X její hlavní slovo: „koláč s tvarohem“ ano, „protein s mlékem“ (Protein milk drink) ne. */
const fdWhole=(x,w,s)=>{const h=fstem(w);return(s?/ (s|se|with|in|v|a|and) /:/ (a|and) /).test(ffold(x.n+' '+(x.en||'')))||!!s&&(ftok(x.n).some(z=>fstem(z)==h)||fstem(fhead(x.en||x.n).split(' ')[0])==h)};
/** Věta na položky: [{n,v,u,us,id,g,gs odhadnuté množství,no neznámá,q0 původní text}]. '3 vejce, 2 rohlíky, 20 g másla' i '150g chicken 200g rice'. */
function foodSay(txt,strict){
 const mk=(n,un,q,raw,tu)=>{let x=fdBest(q,strict);if(!x&&tu&&q.length>1){x=fdBest(q.filter((_,i)=>i!=tu[0]),strict);un=tu[1]}const[g,gs]=fdGrams(x,n,un),G=r(g*10)/10;return x?{n:x.n,v:[...x.v],u:x.u,us:x.us,id:x.id,...(x.l?{l:1}:{}),...(x.br?{br:x.br}:{}),g:G,gs:gs,q0:raw}:{n:raw,v:[0,0,0,0,null,null,null,null],g:G,gs,no:1,q0:raw}};
 const out=[];for(let line of String(txt).split(/[;\n]|(?<!\d),|,(?!\d)|\s\+\s/)){line=line.replace(/^[\s\-•*·]+/,'').trim();if(!line)continue;
  for(const g of fdCut(line)){const raw=g.raw.join(' '),W=g.q.filter(x=>x!='&');
   // „chléb s máslem“: nejdřív jako jedno jídlo, jinak po částech. Potravina ze surovin zastoupí „sýr a šunka“ jen se spojkou v názvu.
   if(g.q.includes('&')){const x=fdBest(W,1);if(!x||g.un?.[2]&&!x.us?.some(u=>g.un[2].test(u[0]))||x.id?.[0]=='b'&&!fdWhole(x,W[0],g.sw)){const P=[];let p=[];for(const z of g.q)z=='&'?(p.length&&P.push(p),p=[]):p.push(z);if(p.length)P.push(p);const E=P.map((p,i)=>mk(i?null:g.n,i?null:g.un,p,p.join(' '))),k=E.filter(e=>!e.no).length;if(k==E.length||!x&&k){out.push(...E);continue}}}
   out.push(mk(g.n,g.un,W,raw,g.tu))}}
 return out.slice(0,40)}
// Jak modely píšou jídla anglicky, když obecné párování vybere něco jiného („white bread“ na knedlík, „black beans“ na fazolové lusky). * = platí pro každou úpravu.
const FAI=`d:stripsy=fried chicken,chicken nuggets;d:rizek-kureci=*breaded chicken cutlet,*breaded chicken breast,*breaded chicken;b:Y332132=*pork schnitzel,*breaded pork cutlet,*schnitzel;b:X742233=*macaroni and cheese,*mac and cheese;b:B311000=*white bread;b:K110162=roasted potatoes,roasted potatoes with herbs;d:hranolky=*french fries,*fries;b:K130262=baked french fries;b:H742132=*black beans,*refried beans;b:M012200=*feta cheese,*feta,*crumbled feta cheese;b:M303700=*cheddar cheese,*cheddar;b:M402600=*gouda cheese,*gouda;b:M304600=*swiss cheese,*emmental cheese,*emmental;b:M306400=*parmesan cheese,*parmesan;b:M401400=*cheese;d:smazeny-syr=fried cheese,*breaded cheese;b:G620132=carrots;b:G312132=broccoli;b:X331353=*tomato sauce,*marinara sauce,*marinara;b:F092100=*mixed berries,*berries;d:ryze-smazena=fried rice;b:E432032=*egg noodles,*noodles;d:nudle-smazene=fried noodles;d:ramen=*ramen,*ramen noodles,*ramen soup;b:U574162=roast pork,pork;b:U221162=roast beef;b:U261142=beef;d:salat-zeleninovy-zalivka=*salad,*side salad,*green salad,*garden salad,*mixed green salad;b:G520802=*pickles,*pickled cucumber,*gherkins,*dill pickles;b:G994182=fried vegetables,fried mixed vegetables;b:G090132=*vegetables,*mixed vegetables;b:G090162=roasted vegetables,roasted mixed vegetables;d:zelenina-grilovana=grilled vegetables;b:H810000=*mixed nuts,*nuts;b:F110100=*apple;b:Y921062=*shawarma;d:houska-sunka-syr=*sandwich;b:T890100=*crab sticks,*surimi;b:W211200=*hot dog sausage;b:W561000=*turkey slices,*turkey ham,*deli turkey;b:V486162=*ground turkey;b:G220100=*celery,*celery stalks;b:B314072=*toast with butter,*buttered toast;d:zebra-pecena=*pork ribs,*ribs,*bbq ribs;b:X359912=*salad dressing;d:file-smazene=*breaded fish;b:T121902=*canned tuna`;
/** Klíč názvu od modelu: [slova, úprava]. Vařené je výchozí a nepíše se, krájení nic nemění. */
const fdAiKey=w=>{let m='';const k=[];for(const t of w){if(/^(raw|smoked|dried)$/.test(t))m='r';else if(/^(roast(ed)?|baked|oven)$/.test(t))m='o';else if(/^(fr(ied|y)|pan|stir|deep|saute(ed)?)$/.test(t))m='f';else if(/^(grilled|barbecued)$/.test(t))m='g';else if(!/^(cooked|boiled|steamed|toasted|sliced?|slices|diced|cubed|chopped|grated|shredded|fresh|plain|pieces?|homemade)$/.test(t))k.push(fstem(t))}return[k.sort().join(' '),m]};
let FAIM=null;const fdAi=w=>{if(!FAIM){FAIM=new Map();for(const e of FAI.split(';')){const[id,L]=e.split('=');for(const n of L.split(',')){const[k,m]=fdAiKey(ftok(n).filter(x=>!FSTOP.has(x)));FAIM.set(k+'|'+(n[0]=='*'?'*':m),id)}}}const[k,m]=fdAiKey(w);if(!k)return null;const id=FAIM.get(k+'|'+m)||m!='r'&&FAIM.get(k+'|*');return id?foodById(id):null};
/** Gramy z druhého sloupce: „150 g“, „1,200 g“, „0.2 kg“, „100-150 g“, „2 pieces (120 g)“. Kusy bez gramů převede podle potraviny x, nesmyslně velké číslo nahradí porcí. */
const fdAiG=(t,x)=>{const s=t.replace(/(\d)[,.\s](?=\d{3}(?!\d|\s*(kg|l\b)))/g,(m,a,_,__,i)=>a=='0'&&!/\d/.test(t[i-1]||'')?m:a).replace(/,/g,'.'),N='(\\d+(?:\\.\\d+)?)',q=(re)=>s.match(new RegExp(re,'i')),k=/\d\s*(kg|l\b)/i.test(s)?1000:1;
 let m=q(N+'\\s*(?:k?g|grams?|m?l)?\\s*(?:[-–—]|to|až)\\s*'+N),g=m?(+m[1]+ +m[2])/2*k:(m=q(N+'\\s*(?:k?g|gr|grams?|m?l)\\b'))?m[1]*k:null;if(g==null){m=q(N);if(!m)return 0;g=+m[1];if(/\d\s*(ks|kus|pcs?\b|piece)/i.test(s))g=fdGrams(x,g<20?g:1)[0]}return g>3000?fdGrams(x,null)[0]:g};
/** Odpověď AI: řádky „název | gramy“. Hodnoty se berou jen z databáze, množství je vždy odhad. Vlastní potravina má přednost před tabulkou FAI. */
const aiLines=t=>String(t).replace(/<think>[\s\S]*?<\/think>/g,'').split('\n').map(l=>{const a=l.replace(/^[\s*\-•\d.)]+(?=[^\d])/,'').split('|').map(s=>s.replace(/\*/g,'').trim());if(!a[0]||!/[1-9]/.test(a[1]||''))return null;
 const w=ftok(a[0]).filter(x=>!FSTOP.has(x)&&!FSKIP.test(x)),b=w.length?fdBest(w):null,x=w.length?(/^[mr]/.test(b?.id||'')?b:fdAi(w)||b||fsearch(a[0],{limit:1,f:'b'})[0]):null,g=fdAiG(a[1],x);if(!(g>0))return null;return x?{n:x.n,v:[...x.v],u:x.u,us:x.us,id:x.id,...(x.l?{l:1}:{}),g:Math.max(1,r(g)),gs:1,q0:a[0]}:{n:a[0],v:[0,0,0,0,null,null,null,null],g:Math.max(1,r(g)),gs:1,no:1,q0:a[0]}}).filter(Boolean);

// ---------- etiketa ----------
/** Výživová tabulka z obalu (cs, sk, de, pl, en). Vstup: řádky textu, nebo výstup nat('ocr') [{t,x,y,w,h}].
 *  Vrací {v:[8] na 100 g/ml (neznámé null), bad:[indexy nejistých], ml, por: gramy porce, ok}. */
const parseLabel=(()=>{
 const KEYS=[['sat',/nasyc|nasyt|gesattigt|saturat|\bnmk\b/],['skip',/mono|poly|alkohol|starke|skrob|starch|mehrwertig|skrobia/],['sug',/cukr|zucker|sugars?\b/],['carb',/sachar|weglowod|kohlenhydr|carbohydr|\bcarbs?\b/],['fib',/vlakn|ballast|blonnik|fib(re|er)/],['prot',/[b8]ilkovin|[b8]ielkov|[b8]ialk|eiwei|protein/],['sod',/\bsodik|\bsodium|\bnatrium|\bsod\b/],['salt',/\bsul\b|\bsol\b|\bsalz\b|\bsalt\b/],['fat',/\btuk|tluszcz|\bfett|\bfat\b/],['en',/energ|brennwert|kalori/]];
 const key=l=>{const s=nz(l);if(/nenasyc|nenasyt|ungesattigt|unsaturat|jednonien|wielonien/.test(s))return'skip';for(const[k,x]of KEYS)if(x.test(s))return k};
 const fix=s=>s.replace(/(?<![A-Za-zÀ-ž])[OoIl|](?=[.,]\s?\d)/g,c=>/[Oo]/.test(c)?'0':'1').replace(/(?<=\d)[Oo](?=\d|\s*(?:k?[JjCc]|g\b))/g,'0').replace(/(\d)\s*[.,]\s*(?=\d)/g,'$1.').replace(/(\d)\s(?=\d{3}\s*k[Jc])/gi,'$1');
 const vals=(l,k)=>{const s=fix(l).replace(/\d+(?:\.\d+)?\s*%/g,' ').replace(k=='sod'?/$^/:/\d+(?:\.\d+)?\s*(mg|µg|μg|ug|ml)\b/gi,' '),o=[];
  for(const m of s.matchAll(/([<≤]?)\s*(\d+(?:\.\d+)?)\s*(kcal|kj|mg|g\b)?(?![\dA-Za-zÀ-ž])/gi)){let v=+m[2],u=(m[3]||'').toLowerCase(),t=m[2];if(!u&&k!='en'&&/9$/.test(t)){const d=(t.split('.')[1]||'').length,mx=k=='salt'?2:1;if(d>mx||d==0&&t.length>1&&v>=100){v=+t.slice(0,-1);u='g'}}if(u=='mg'){v/=1000;u='g'}o.push({v,u,lt:!!m[1]})}return o};
 const HEAD=/(na|ve?|w|pro|per|je|in)\s*(100\s*(g|ml)|porc|portion)|^\s*100\s*(g|ml)\s*$|porc|portion|serving|nutri|vyziv|nahrwert|wartosc odz|rhp|\brm\b|\bri\b/;
 /** Kousky z OCR na řádky podle výšky. */
 const rows=B=>{if(typeof B[0]=='string')return B;const L=[];for(const b of[...B].sort((a,c)=>a.y+a.h/2-c.y-c.h/2)){const m=b.y+b.h/2,q=L.at(-1);if(q&&Math.abs(q.m-m)<Math.min(q.h,b.h)*.55){q.a.push(b);q.m=(q.m*(q.a.length-1)+m)/q.a.length}else L.push({m,h:b.h,a:[b]})}return L.map(q=>q.a.sort((a,c)=>a.x-c.x).map(b=>b.t).join(' '))};
 const NAMES=['kcal','prot','carb','fat','fib','sug','sat','salt'],est=p=>9*p.fat+4*p.carb+4*p.prot+2*(p.fib||0);
 return inp=>{
  const none={v:Array(8).fill(null),bad:[],ml:0,por:null,ok:false};if(!inp?.length)return none;
  let L=rows(inp).map(x=>String(x).trim()).filter(x=>x&&!/refere|dospel|erwachsen|doros|adult/.test(nz(x))||/8\s?400\s?kj/i.test(x)&&0),R={},all=L.join('\n').replace(/-\n(?=[a-zà-ž])/g,'');
  L=all.split('\n');if(L.some(l=>(l.match(/,\s*[^\d\s]/g)||[]).length>=2&&/\d/.test(l)))L=L.join(' ').split(/[,;:]\s+(?=[^\d])|\.\s*$/);
  // Sloupec porce před sloupcem na 100 g?
  const hd=nz(all),i100=hd.search(/100\s*(g|ml)/),ip=hd.search(/porc|portion|serving/),swap=ip>=0&&i100>ip&&/(porc|portion|serving)[^\n]*100\s*(g|ml)/.test(hd)&&!/100\s*(g|ml)[^\n]*(porc|portion|serving)/.test(hd);
  const pm=nz(fix(all)).match(/(?:porc\w*|portion|serving|kapsl\w*|scoop|odmerk\w*)\D{0,12}?(\d+(?:\.\d+)?)\s*(g|ml)\b/),pg=pm&&+pm[1]!=100?+pm[1]:null;
  const names=[],nums=[];for(const l of L){const k=key(l),s=nz(l),h=HEAD.test(s)&&k!='en'&&!(k&&/\d\s*g/.test(s)&&k!='skip'),v=h?[]:vals(l,k);if(h&&!k){nums.push(['H',l]);continue}if(k&&v.length)R[k]??=v;else if(k){names.push(k);nums.push(['K',k])}else if(v.length)nums.push(['V',v])}
  if(names.length>=4){const V=nums.filter(x=>x[0]=='V').map(x=>x[1]),En=V.filter(v=>/k/.test(v[0].u)),q=V.filter(v=>!/k/.test(v[0].u)),ks=names.filter(k=>k!='en');if(names.includes('en')&&En.length)R.en??=En.flat().slice(0,2);ks.forEach((k,i)=>{if(k!='skip'&&q[i])R[k]??=q[i]})}
  else nums.forEach(([t,k],i)=>{const n=nums[i+1];if(t=='K'&&n?.[0]=='V')R[k]??=n[1]});
  for(const[t,v]of nums)if(t=='V'&&v[0].u=='kcal'&&R.en&&!R.en.some(x=>x.u=='kcal'))R.en.push(v[0]);
  const e=R.en||[],pick=a=>swap&&a.length>1?a[1]:a[0],o={},c=pick(e.filter(x=>x.u=='kcal')),j=pick(e.filter(x=>x.u=='kj'));o.kcal=c?.v;
  // Bez jednotek: větší číslo je kJ, poměr je kolem 4,2.
  if(o.kcal==null&&!j&&e.length>1){const[a,b]=[e[0].v,e[1].v].sort((x,y)=>x-y);if(b/a>3.9&&b/a<4.5)o.kcal=a}
  if(o.kcal==null&&j)o.kcal=r(j.v/4.184);
  for(const k of['fat','sat','carb','sug','fib','prot','salt'])if(R[k]){const x=pick(R[k]);o[k]=x.lt?0:x.v}
  if(o.salt==null&&R.sod)o.salt=r(pick(R.sod).v*250)/100;
  const full=['kcal','prot','carb','fat'].every(k=>o[k]!=null),ok=p=>full&&Math.abs(est(p)-p.kcal)<=Math.max(12,.08*p.kcal)&&!(p.sat>p.fat)&&!(p.sug>p.carb);let P=o,good=ok(o),fx=null;
  if(!good&&full){const C=['fat','carb','prot'].flatMap(k=>[10,100].map(d=>[{...o,[k]:r(o[k]/d*100)/100},k])).filter(x=>ok(x[0]));if(C.length&&C.every(x=>x[1]==C[0][1])){[P,fx]=C.sort((x,y)=>Math.abs(est(x[0])-o.kcal)-Math.abs(est(y[0])-o.kcal))[0];good=true}}
  // Tabulka jen na porci: přepočet na 100 g, k potvrzení.
  const per=i100<0&&pg&&/(na|pro|per|w|v|ve|je|in|1)\s+(1\s+)?(porc\w*|portion|serving)/.test(hd);let up=0;if(per&&pg<100){const q={};for(const k of NAMES)if(P[k]!=null)q[k]=r(P[k]*(k=='salt'?1e4:1e3)/pg)/(k=='salt'?100:10);if((q.prot||0)+(q.carb||0)+(q.fat||0)<=101&&!(q.kcal>905)){P=q;up=1}}
  const bad=new Set;if(up)for(const i of[0,1,2,3])bad.add(i);if(fx)bad.add(NAMES.indexOf(fx));if(!good)for(const i of[0,1,2,3])bad.add(i);if(P.sat>P.fat)bad.add(6).add(3);if(P.sug>P.carb)bad.add(5).add(2);NAMES.forEach((k,i)=>{if(i<4&&P[k]==null)bad.add(i);if(i&&P[k]>100)bad.add(i)});
  return{v:NAMES.map(k=>P[k]??null),bad:[...bad].sort(),ml:/100\s*ml/i.test(all)?1:0,por:pg,ok:good}}})();
