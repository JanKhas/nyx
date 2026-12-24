// Rozpoznání jídla modelem: tři cesty, jejich pořadí a přechod na další, když jedna selže. Obrazovka Photo recognition je v me.js.
// Ostatní moduly můžou volat: aiAsk('photo'|'text', {image,text,on}) -> {t: řádky „název | gramy“, by, ms, why}, aiStat(), aiWhy(cesta), aiTry(cesta, obrázek), aiReady().
// Cesty: net = Groq s vlastním klíčem (fotka jde na server), apple = Apple Intelligence v telefonu, dev = stažený Qwen v telefonu.

const AIN={net:'Groq',apple:'Apple Intelligence',dev:'Downloaded model'};
/** Pořadí podle volby v S.me.ai. Kdo si zvolil cestu v telefonu, tomu fotka nikdy neodejde ven, ani když selže. */
const AIO={auto:['net','apple','dev'],net:['net','apple','dev'],apple:['apple','dev'],dev:['dev','apple']};
/** Název cesty uprostřed věty. */
const aiNm=e=>e=='dev'?'the downloaded model':AIN[e];
let AIST={dev:'none',p:0,key:false,err:'',apple:''};
const aiStat=async()=>{if(NV)AIST={...AIST,...await nat('ai')};return AIST};
const aiMode=()=>AIO[S.me.ai]?S.me.ai:'auto';
/** Co cestě chybí, jednou větou. '' = připravená. */
const AIAP={old:'Needs iOS 27.',loading:'iOS is still downloading it. Keep the phone on Wi-Fi and power, then try again later.',language:'Set iPhone and Siri language to English.',off:'Turn on Apple Intelligence in Settings.',device:'Needs iPhone 15 Pro or newer with iPhone and Siri language set to English and free storage.',other:'iOS does not offer it right now. Set iPhone and Siri language to English and try again later.'};
const aiWhy=(e,s=AIST)=>e=='net'?s.key?'':'Add a free key.':e=='apple'?s.apple=='ready'?'':AIAP[s.apple]||'Update NYX.':s.dev=='ready'?'':s.dev=='loading'?'The model is still downloading.':'Download the model, 3 GB.';
/** Připravené cesty v pořadí, v jakém se zkusí. Bez sítě jde Groq až na konec: hlášení o síti se může mýlit. */
const aiReady=(s=AIST,m=aiMode())=>{const L=AIO[m].filter(e=>!aiWhy(e,s));return globalThis.navigator?.onLine===false?[...L.filter(e=>e!='net'),...L.filter(e=>e=='net')]:L};

// Zadání: model vrací jen názvy a gramy, hodnoty bere aplikace z databáze. Apple má tvar odpovědi daný (AppleAI.swift), řádky mu nepopisujeme.
const AIL={photo:'List every food in this photo, one per line, as: name | grams\nUse short common English names with preparation, for example: Chicken breast, cooked | 150\nEstimate the grams from the size on the plate. Name each food once. No other text.',text:'Rewrite these foods from a diary, one per line, as: short common English name | grams\nThe note may be in Czech. Use the amounts given, otherwise a typical serving. No other text.\n\n'};
const AILA={photo:'List all food items in this photo with their weight in grams. Estimate the weight from the size on the plate. Name each food once and include sauces and drinks.',text:'List these foods from a diary with their weight in grams. Use the amounts given, otherwise a typical serving.\n\n'};
/** Počká na odpověď, dokud ji někdo chce. Jinak zastaví práci v telefonu (starší aplikace operaci nezná) a skončí. */
const aiWait=(p,ok,mine)=>{let t;return Promise.race([p,new Promise((_,no)=>{t=setInterval(()=>{if(ok())return;clearInterval(t);if(mine())nat('aistop').catch(()=>{});no(new Error(AIEND))},400)})]).finally(()=>clearInterval(t))};
/** Jeden dotaz jednou cestou. */
const aiOne=async(e,kind,{image,text=''}={})=>{const t0=Date.now(),t=String(await nat('ask',{engine:e,prompt:(e=='apple'?AILA:AIL)[kind]+text,...(image?{image}:{})})??'').trim();return{t,by:e,ms:Date.now()-t0}};
/** Zeptá se první připravené cesty a po chybě nebo prázdné odpovědi další. on(cesta) před každým pokusem. Když selžou všechny, chyba řekne co s každou. */
// Novější dotaz nebo zavřená obrazovka (o.live() == false) starší dotaz ukončí: další cestu už nezkusí, jinak by zastavil model, který čte novou fotku.
let AISQ=0;const AIEND='Stopped.';
const aiAsk=async(kind,o={})=>{const me=++AISQ,ok=()=>me==AISQ&&(!o.live||!!o.live()),go=()=>{if(!ok())throw new Error(AIEND)},s=await aiStat();go();const L=aiReady(s),why=[];let none=null;
 for(const e of L){go();o.on?.(e);try{const x=await aiWait(aiOne(e,kind,o),ok,()=>me==AISQ);if(aiLines(x.t).length)return{...x,why};none||=x;why.push(AIN[e]+': no food found')}catch(x){const m=err(x);if(/^Stopped/.test(m))throw x;why.push(AIN[e]+': '+m)}}
 if(none)return{...none,why:[]};
 // Připravená nebyla žádná, nebo všechny selhaly. Co chybí ostatním, se píše jen u cest povolených volbou.
 throw new Error([L.length?'':'Photo recognition is not ready.',...why.map(w=>/[.!?)]$/.test(w)?w:w+'.'),...AIO[aiMode()].filter(e=>!L.includes(e)).map(e=>`${AIN[e]}: ${aiWhy(e,s)}`)].filter(Boolean).join('\n'))};
/** Kdo odpověděl, drobně pod fotku. */
const aiBy=x=>`Read by ${aiNm(x.by)} in ${aiSec(x.ms)}${x.why?.length?'. '+x.why.join(' '):''}`,aiSec=ms=>f(Math.max(.1,ms/1e3),1)+' s';

// ---------- zkouška ----------
/** Vlastní kresba jídla (volské oko, hrášek a mrkev na talíři). Stačí na ověření, že cesta fotky opravdu čte. */
const aiSample=()=>{const c=document.createElement('canvas');c.width=c.height=768;const g=c.getContext('2d'),el=(x,y,a,b,s,rot=0)=>{g.fillStyle=s;g.beginPath();g.ellipse(x,y,a,b,rot,0,7);g.fill()},gr=(x,y,q,...C)=>{const G=g.createRadialGradient(x-q*.3,y-q*.35,q*.1,x,y,q);C.forEach((k,i)=>G.addColorStop(i/(C.length-1),k));return G};
 g.fillStyle='#8a6748';g.fillRect(0,0,768,768);g.strokeStyle='#7c5b3e';g.lineWidth=5;for(let y=60;y<768;y+=118){g.beginPath();g.moveTo(0,y);g.bezierCurveTo(250,y+16,500,y-14,768,y+6);g.stroke()}
 g.shadowColor='#0007';g.shadowBlur=34;g.shadowOffsetY=16;el(384,384,330,330,'#f3f1ec');g.shadowColor='transparent';el(384,384,250,250,gr(384,384,250,'#fbfaf7','#ece9e2'));g.lineWidth=4;g.strokeStyle='#dcd8cf';g.beginPath();g.arc(384,384,252,0,7);g.stroke();
 g.shadowColor='#0004';g.shadowBlur=12;g.shadowOffsetY=6;for(const[x,y]of[[285,300],[430,250]]){g.fillStyle='#fffdf6';g.strokeStyle='#d9a55a';g.lineWidth=5;g.beginPath();for(let i=0;i<=40;i++){const a=i/40*Math.PI*2,q=92+9*Math.sin(a*3+x)+6*Math.cos(a*5);g[i?'lineTo':'moveTo'](x+q*Math.cos(a),y+q*.9*Math.sin(a))}g.closePath();g.fill();g.stroke();el(x+4,y-2,37,35,gr(x,y,38,'#ffd873','#fbb324','#ee930c'));el(x-9,y-15,9,6,'#fff9',-.5)}
 g.shadowBlur=5;g.shadowOffsetY=3;for(let i=0;i<95;i++){const a=i*2.4,q=8.3*Math.sqrt(i),x=465+q*Math.cos(a)*1.05,y=478+q*Math.sin(a)*.85;el(x,y,11,11,gr(x,y,11,'#b5dc6a','#6fae35','#4b8524'))}
 for(let i=0;i<20;i++){const a=i*2.4,q=17*Math.sqrt(i),x=278+q*Math.cos(a),y=490+q*Math.sin(a)*.8;el(x,y,24,20,gr(x,y,24,'#ffb057','#f58220','#d9650f'),a);el(x,y,8,6,'#ffc27a',a)}
 return c.toDataURL('image/jpeg',.8)};
/** Zkusí jednu cestu na obrázku: {ok, t: co poznala nebo proč ne, no: odpověděla bez jídla, ms}. */
const aiTry=async(e,img)=>{const t0=Date.now();try{const x=await aiOne(e,'photo',{image:img.split(',')[1]}),L=aiLines(x.t);return{ok:L.length>0,no:!L.length,t:L.length?x.t.split('\n').map(l=>l.replace(/\s*\|\s*([\d.,]+).*$/,' $1 g')).join(', '):'No food found',ms:x.ms}}catch(x){return{ok:false,t:err(x),ms:Date.now()-t0}}};
/** Řádky pro Check this iPhone: každá cesta na ukázce, jedna po druhé. put(řádek) po každé. Fotka uživatele nebo zavřená obrazovka (live) zkoušku ukončí. */
const aiCheck=async(put,live=()=>true)=>{let img='';const me=AISQ;for(const e of['net','apple','dev']){if(!live())return;const n='Photo with '+aiNm(e),w=aiWhy(e);if(w){put({name:n,state:'skipped',detail:w});continue}if(me!=AISQ){put({name:n,state:'skipped',detail:'A photo was being read. Run the check again.'});continue}put({name:n,state:'skipped',detail:'Testing'});img||=aiSample();const x=await aiTry(e,img);put({name:n,state:x.ok?'ok':x.no?'warn':'fail',detail:`${x.t} (${aiSec(x.ms)})`})}};

// ---------- start ----------
// Dřív byla výchozí volba „dev“, i když ji nikdo nezvolil. Kdo nemá klíč ani model, přejde jednou na Automatic.
if(NV)READY.push(async()=>{try{const s=await aiStat();if(!S.me.aiv){S.me.aiv=1;if(S.me.ai=='dev'?s.dev=='none'&&!s.p&&!s.key:S.me.ai=='net'?!s.key:!AIO[S.me.ai])S.me.ai='auto';save()}}catch(e){log('ai: '+err(e))}});
// Model Apple se načte dopředu, dokud uživatel vybírá fotku.
document.addEventListener('click',e=>{if(NV&&e.target.closest?.('[data-file=admeal]')&&aiReady()[0]=='apple')say('aiwarm')});
