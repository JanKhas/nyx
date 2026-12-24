'use strict';
// Forma, zápis jídla: hledání, množství, čárový kód, fotka, etiketa, vlastní potraviny, recepty a uložená jídla.
// Ven: push('add',{m,k,q?}), editEntry(k,i), foodLog(k,položka), logText(text,m), A.scan(m), push('rec'), push('meals').
// Vrstva add umí i vybírat pro obrazovku pod sebou: to:'it' přidává suroviny do jejího seznamu, to:'one' vymění položku ix, to:'link' přiřadí kódu c.

const ADP=`<svg class="ad-x" width="14" height="14" aria-hidden="true"><path d="M7 1v12M1 7h12"/></svg>`,ADC=`<svg class="ad-x" width="14" height="14" aria-hidden="true"><path d="M1.5 7.5l4 4 7-9"/></svg>`;
const adSec=m=>S.secs[m]??S.secs.at(-1)??'Meal',adPath=p=>'stk.'+(S.stk.length-1)+'.'+p,adCount=u=>u&&!/^(serving|portion|tbsp|tsp|ml|cup|handful|floret|pinch|leaf|cube)$/.test(u[0]);
/** Množství slovy: '2 pieces', '180 g', '250 ml'. */
const adPl=(w,q)=>{if(q<=1||/sp$/.test(w))return w.replace(/ M$/,'');const z=w.match(/^(.*?)( [A-Z])$/);if(z)return adPl(z[1],q)+(z[2]==' M'?'':z[2]);return w=='rohlik'?'rohliky':/(s|x|ch|sh)$/.test(w)?w+'es':/[^aeiou]y$/.test(w)?w.slice(0,-1)+'ies':/(half|leaf|loaf)$/.test(w)?w.slice(0,-1)+'ves':/^half /.test(w)?w:w+'s'};
const adAmt=(g,u,l)=>{if(u&&u[1]>1&&u[0]!='ml'&&u[0]!='serving'){const n=g/u[1],q=r(n*4)/4;if(q&&Math.abs(n-q)<.011*q&&(adCount(u)||q==1||/sp$/.test(u[0])))return f(q)+' '+adPl(u[0],q)}return f(g,g<10?1:0)+(l||u?.[0]=='ml'?' ml':' g')};
/** Výchozí množství: posledně, jinak jedna porce, jinak 100 g. */
const adG=x=>x.g??x.u?.[1]??100;
/** Položka do deníku z potraviny. */
const adEntry=(x,g,m,u)=>({n:x.br&&!nz(x.n).includes(nz(x.br).split(' ')[0])?`${x.n}, ${x.br}`:x.n,v:[...x.v],g:r(g*10)/10,m,...((u=u===0?null:u||(x.l&&!(x.u&&adAmt(g,x.u)!=adAmt(g))?['ml',1]:x.u))?{u:[...u]}:{}),...(x.id?{id:x.id}:{})});
let adT=0;
/** Zapíše položku do dne k (budoucí den jako plán) a vrátí ji. Čas t je zároveň její značka pro vrácení. */
const foodLog=(k,e)=>{const n=new Date(),d=kd(k);d.setHours(n.getHours(),n.getMinutes(),n.getSeconds(),n.getMilliseconds());e.t??=k==tk()?Date.now():+d;if(e.t<=adT&&adT-e.t<1e4)e.t=adT+1;adT=e.t;if(k>tk())e.pl=1;dayMut(k).push(e);MEM.clear();save();return e};
const adKc=(v,g)=>v[0]==null?0:v[0]*g/100;
/** Odebere zápisy podle značek, vrátí jejich kcal. */
const adUnlog=(k,T)=>{const L=S.log[k];let c=0;if(!L)return c;for(const t of[].concat(T)){const i=L.findIndex(e=>e.t==t);if(i>=0)for(const e of L.splice(i,1))c+=adKc(e.v,e.g)}MEM.clear();save();return c};
/** Výměna položky o.rep za jednu nebo víc jiných; zavře hledání o. */
const adSwap=(o,N1)=>{const u=fdSnap(o.k),D=dayMut(o.k),old=D[o.rep],t=old?.t||Date.now();D.splice(o.rep,old?1:0,...N1.map(({t:_,pl,...e},i)=>({...clone(e),m:o.m,t:t+i,...(old?.pl||o.k>tk()?{pl:1}:{})})));S.stk.pop();hap('light');draw();toast(old?'Swapped '+old.n:'Added',u)};
/** Zapíše větu ze Siri nebo z odkazu. Když je všechno jasné a množství uvěřitelné, rovnou, jinak otevře kontrolu. */
async function logText(t,m=0){await dbReady();const it=foodSay(t);if(it.length&&it.every(e=>!e.no&&!e.gs&&e.g<=2000&&adKc(e.v,e.g)<=2500)){const k=tk(),T=it.map(e=>foodLog(k,adEntry(e,e.g,m)).t);toast(`Added ${pl(it.length,'food')}, ${nb(sumBy(it,e=>adKc(e.v,e.g)))} kcal`,()=>adUnlog(k,T));draw()}else if(it.length)push('chk',{m,k:tk(),it,src:'text'});else push('add',{m,k:tk(),q:t})}

// ---------- seznam ----------
let AL=[],ADON=null; // zobrazené řádky; poslední hledání na internetu {q,L}
const ADCOM=['E111132','V416132','C352032','K110132','B251000','B511000','M111200','M713100','C133000','F503100','F110100','Q611000'];
const adKey=x=>x.sav?'s:'+x.sav:x.id||'n:'+nz(x.n);
/** Anglický název jen jako vysvětlení, když se hledalo anglicky a v českém názvu to slovo není. */
const adEng=(q,x)=>{const c=ftok(x.n).map(fstem),e=ftok(x.en);return ftok(q||'').some(t=>t.length>2&&!/^\d/.test(t)&&!c.some(w=>w.startsWith(fstem(t)))&&e.some(w=>w.startsWith(t)))};
/** Dlouhý název základní potraviny na dva řádky: „Kuřecí prsa bez kůže (celá)“ a pod ním „grilovaná“, ať je příprava vidět. [název, zbytek] */
const adName=x=>{const i=/^[bd]:/.test(x.id||'')&&x.n.length>24?x.n.replace(/\(.*?\)/g,m=>'_'.repeat(m.length)).search(/, /):-1;return i<0?[x.n,'']:[x.n.slice(0,i),x.n.slice(i+2)]};
const adRow=(x,o)=>{const i=AL.push(x)-1,g=adG(x),on=o.ad?.[adKey(x)],am=x.sav?pl(x.it.length,'food'):adAmt(g,x.u,x.l),[nm,tail]=adName(x),sub=[tail,x.sub||(x.br&&x.id?.[0]=='p'?x.br:x.en&&x.q0&&!tail&&adEng(o.q,x)?x.en:x.br||'')].filter(Boolean).join(', '),two=sub||nm.length>24;
 return`<div class="ad-r ${on?'on':''}"><button data-a="adopen" data-i="${i}" ${x.sav||!x.id?'':`data-lp="adhold"`}><span class="ad-n"><span class="el">${E(nm)}</span>${two?'':`<small>${E(am)}</small>`}</span>${two?`<small class="el ad-s">${E(am)}<i>${E(sub)}</i></small>`:''}<small>${x.v[1]==null?'–':r(x.v[1]*g/100)}</small><span>${nb(adKc(x.v,g))}</span></button><button class="ad-p" data-a="adplus" data-i="${i}" aria-label="${on?'Remove':'Add'} ${E(x.n)}">${on?ADC:ADP}</button></div>`};
const adGrp=(t,L,o)=>L.length?`${t?`<h3 class="ad-h">${E(t)}</h3>`:''}<section class="card ad-l">${L.map(x=>adRow(x,o)).join('')}</section>`:'';
/** Uložené jídlo nebo skupina položek jako řádek. */
const adSav=(id,n,it,sub='')=>{const t=tot(it.map(({pl,...e})=>e)),g=100;return{sav:id,n,it,g,v:[t[0],t[1]],sub:sub||it.map(e=>e.n.split(',')[0]).join(', ')}};
/** Obvyklé jídlo: aspoň 2 potraviny, které se v tomto jídle sešly nejméně 3 dny z posledních 14. */
const adUsual=(m,k)=>memo('adusual'+m,()=>{const t=tk(),D=[];for(let i=1;i<=14;i++){const L=(S.log[addD(t,-i)]||[]).filter(e=>e.m==m&&!e.q&&!e.pl);if(L.length)D.push(new Map(L.map(e=>[fdKey(e),e])))}
 const c=new Map();for(const d of D)for(const q of d.keys())c.set(q,(c.get(q)||0)+1);const F=[];for(const[q,n]of[...c].sort((a,b)=>b[1]-a[1])){if(n<3)break;if(D.filter(d=>[...F,q].every(z=>d.has(z))).length>=3)F.push(q)}
 return F.length>1?F.map(q=>D.find(d=>d.has(q)).get(q)):null});
const adFromUse=u=>u.c?{...u.c,g:u.g,used:1}:{...fdFrom(u.e),n:u.e.n,g:u.g,used:1};
/** Prázdné hledání: obvyklé pro toto jídlo a hodinu, oblíbené, poslední. */
function adStart(o){
 const U=[...fdUse(o.m).values()],seen=new Set(),take=(L,n)=>{const out=[];for(const u of L){if(out.length>=n)break;if(seen.has(u.key))continue;seen.add(u.key);out.push(adFromUse(u))}return out},us=adUsual(o.m),h=o.to?'':adGrp('',us?[adSav('usual','Usual '+adSec(o.m).toLowerCase(),us)]:[],o);
 const now=take(U.filter(u=>u.mn>1||u.mn&&u.d<4).sort((a,b)=>b.s-a.s),8),fav=Object.keys(S.fav).map(i=>fdAlias().get(i)||i).filter(i=>!seen.has(i)).map(i=>{if(seen.has(i))return;seen.add(i);const u=fdUse(o.m).get(i),x=foodById(i);return x?{...x,g:u?.g}:u?adFromUse(u):null}).filter(Boolean),rec=take(U.sort((a,b)=>a.d-b.d||b.e.t-a.e.t),25);
 if(o.to)return adGrp('Recent',[...now,...rec],o)+adGrp('Favourites',fav,o)+(now.length+rec.length<4?adCommon(o,seen):'');
 return h+adGrp(now.length?`Often at ${adSec(o.m).toLowerCase()}`:'',now,o)+adGrp('Favourites',fav,o)+adGrp('Recent',rec,o)+(now.length+rec.length<4?adCommon(o,seen):'')}
const adCommon=(o,seen)=>adGrp('Common foods',ADCOM.map(c=>foodById('b:'+c)).filter(x=>x&&!seen.has(x.id)),o);
/** Záložka Meals: uložená jídla a stejné jídlo z posledních dnů. */
function adMeals(o){
 const L=S.sav.map(x=>adSav(x.id,x.n,x.it)),D=[];for(let i=1;i<=21&&D.length<7;i++){const k=addD(o.k,-i),a=(S.log[k]||[]).filter(e=>e.m==o.m&&!e.pl);if(a.length)D.push(adSav('d'+k,dayName(k),a))}
 return adGrp(L.length?'Saved':'',L,o)+adGrp(D.length?`Earlier at ${adSec(o.m).toLowerCase()}`:'',D,o)+adEnd([['mealnew','New saved meal'],['adgo','Recipes','rec']])}
function adMine(o){const U=fdUse(o.m),R=S.rec.map(fdRec).sort((a,b)=>(U.get(a.id)?.d??999)-(U.get(b.id)?.d??999)),F=S.foods.map(fdOwn).sort((a,b)=>(U.get(a.id)?.d??999)-(U.get(b.id)?.d??999)||a.n.localeCompare(b.n)),g=x=>({...x,g:U.get(x.id)?.g});
 return adGrp(R.length?'Recipes':'',R.map(g),o)+adGrp(F.length?'Foods':'',F.map(g),o)+adEnd([['ownnew','Create food'],['recnew','New recipe'],['adgo','Manage recipes','rec']].slice(0,R.length?3:2))}
const adEnd=L=>`<section class="card ad-e">${L.filter(Boolean).map(([a,t,i])=>`<button class="row" data-a="${a}" data-i="${E(i||'')}">${E(t)}</button>`).join('')}</section>`;
/** „150 g tvaroh“, „tvaroh 150g“, „2 lžíce oleje“, „půl avokáda“: množství zvlášť od hledaných slov, stejnými pravidly jako věta. {q slova, t název pro novou potravinu, n počet, u jednotka z FUN}. Číslo za slovy bez jednotky je součást názvu („pivo 12“). */
const adSplit=q=>{const G=fdCut(q),c=G.length==1?G[0]:null;if(c&&(c.un||c.n!=null&&!c.post))return{q:c.q.filter(x=>x!='&').join(' '),t:c.raw.join(' '),n:c.n,u:c.un};const m=q.match(/^(.*[^\d\s].*?)\s+(\d+(?:[.,]\d+)?)\s*x\s*$/i);return m?{q:m[1],n:N(m[2])}:{q}};
function adFind(o){
 const cd=/^[\d\s-]+$/.test(o.q)?o.q.replace(/\D/g,''):'';if(cd.length>7&&cd.length<15){const x=byCode(cd);return x?adGrp('',[{...x,g:fdUse(o.m).get(x.id)?.g}],o):adEnd([['adcodeq',FDB.all?'Not found, look it up online':'Loading products',cd]])}
 const nn=ftok(o.q).filter(w=>/^\d/.test(w)||FNUM[w]!=null).length,sent=(!o.to||o.to=='it')&&(/[,;+\n]/.test(o.q)||nn>1||nn&&/\s(a|and|s|se|with)\s/i.test(o.q))&&!/^\S+\s*\d+[.,]\d+\s*%?$/.test(o.q)?foodSay(o.q):[],many=sent.length>1&&sent.filter(e=>!e.no).length>=sent.length/2,p=adSplit(o.q),un=p.u||null;
 const L=many?[]:fsearch(p.q,{m:o.m,limit:45,f:o.sf||''}).map(x=>({...x,q0:1,...(p.n>0||un&&p.n==null?{g:r(fdGrams(x,p.n,un)[0]*10)/10,u:un?.[2]&&x.us?.find(z=>un[2].test(z[0]))||(typeof un?.[1]=='number'?undefined:x.u)}:{})}));
 const top=many?`<section class="card ad-l"><button class="ad-many" data-a="adsay"><b>Add ${pl(sent.length,'food')}</b><small class="el">${E(sent.map(e=>e.no?'? '+e.n:adAmt(e.g,e.u?.[0]=='ml'?e.u:null)+' '+e.n.split(',')[0]).join(', '))}</small><span>${nb(sumBy(sent,e=>adKc(e.v,e.g)))}</span></button></section>`:'';
 const on=ADON?.q==o.q?adGrp(ADON.L.length?'Open Food Facts online':'',ADON.L,o):'';
 return top+(L.length?adGrp('',L,o):many||on?'':FDB.ok?`<p class="empty">Nothing matches</p>`:'<p class="empty">Loading foods</p>')+on+adEnd([!on&&NV&&!o.sf&&['adonline','Search online'],['quick','Quick add'],['ownnew','Create food',p.t||p.q]].filter(x=>x&&!(o.to&&x[0]=='quick')))}
const adList=o=>{AL=[];const q=(o.q||'').trim();if(q)return adFind(o);const t=o.f||'rec',h=o.to&&t=='meal'?'':t=='meal'?adMeals(o):t=='mine'?adMine(o):adStart(o);return h+(t=='rec'?adEnd([!o.to&&['quick','Quick add'],['ownnew','Create food']]):'')};
const adTabs=o=>{const q=(o.q||'').trim(),L=q?[['','All'],['b','Basics'],['d','Dishes'],['p','Packaged'],['m','Mine']]:[['rec','Recent'],!o.to&&['meal','Meals'],['mine','Mine']].filter(Boolean),s=q?o.sf||'':o.f||'rec';return L.map(([k,t])=>`<button class="${k==s?'on':''}" data-a="adtab" data-i="${k}" aria-pressed="${k==s}">${t}</button>`).join('')};
const adField=o=>`<div class="ad-f">${ic('magnifyingglass',18)}<input id="adq" value="${E(o.q||'')}" data-on="adq" data-enter="adenter" placeholder="${o.to?'Search':'Search or describe'}" aria-label="${o.to?'Search food':'Search or describe'}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"><button class="ad-g" data-a="adclear" aria-label="Clear" id="adclr" ${o.q?'':'hidden'}>${ic('xmark',18)}</button><span id="adgl" ${o.q?'hidden':''}><button class="ad-g" data-a="scan" aria-label="Scan a barcode">${ic('barcode',22)}</button><button class="ad-g" data-a="adcam" aria-label="Photo" aria-expanded="${!!o.cam}">${ic('camera',22)}</button></span></div>${o.cam?adCam():''}`;
const adCam=()=>`<div class="ad-c"><label class="ad-cb">${ic('fork.knife',18)}<span>Photo of the meal</span><input type="file" accept="image/*" data-file="admeal"></label><label class="ad-cb">${ic('text.viewfinder',18)}<span>Nutrition label</span><input type="file" accept="image/*" data-file="adlabel"></label></div>`;
const adHead=o=>head(o.to=='one'||o.rep!=null?'Swap food':o.to=='link'?'Choose food':o.n?`${o.n} added${o.to?'':`, ${nb(o.kc)} kcal`}`:o.to?'Add ingredient':adSec(o.m),{x:1,s:o.k&&o.k!=tk()&&!o.to?dayName(o.k):'',r:o.n?hb('','close','','Done',{st:1}):o.to?'':hb('ellipsis','admenu','','More')});
Z.add=o=>{if(!FDB.ok)dbReady().then(()=>{if(topv()==o)adDraw()});if(!FDB.all)dbReady(1).then(()=>{if(topv()==o&&o.q)adDraw()});return adHead(o)+adField(o)+`<div class="ad-t" id="adt">${adTabs(o)}</div><div id="adl">${adList(o)}</div>`};
/** Překreslí jen seznam, pole a klávesnice zůstanou. */
const adDraw=()=>{const o=topv(),l=$('adl');if(!l||o?.v!='add')return;MEM.clear();l.innerHTML=adList(o);$('adt').innerHTML=adTabs(o);$('adclr').hidden=!o.q;$('adgl').hidden=!!o.q};
const adHeadDraw=()=>{const o=topv(),h=$('sheet').querySelector('.top');if(h&&o?.v=='add'){h.outerHTML=adHead(o);chrome()}};
ON.adq=t=>{const o=topv();if(o?.v!='add')return;o.q=t.value;if(!o.q.trim())o.sf='';adDraw();save()};
// Klepnutí v seznamu nesmí sebrat klávesnici.
document.addEventListener('mousedown',e=>{if(document.activeElement?.id=='adq'&&e.target.closest?.('.ad-r,.ad-t,.ad-g'))e.preventDefault()});
/** Cíl výběru surovin: seznam v obrazovce pod hledáním. */
const adInto=()=>{const q=S.stk.findLast(x=>x.v!='add'&&x.v!='por'&&(x.d?.it||x.it));return q?.d?.it||q?.it};
const adItem=(x,g)=>{const e=adEntry(x,g,0);delete e.m;return{...e,us:x.us}};
/** Vybrat potravinu podle toho, k čemu hledání slouží. Vrací značku zápisu. */
function adTake(o,x,g,u,m=o.m){
 if(o.to=='one'){const L=adInto(),i=L[o.ix];L[o.ix]={...adItem(x,i?.g||g),...(i?.m!=null?{m:i.m}:{})};pop(1);return}
 if(o.to=='link'){if(x.id)for(const c of[o.c])S.bcl[c]=x.id;S.stk.splice(-1);if(topv()?.scan)S.stk.pop();push('por',adPor(x,{m:o.m,k:o.k}));toast('Barcode linked');return}
 if(o.to){const L=adInto(),e=adItem(x,g);if(u)e.u=u;else if(u===0)delete e.u;L.push(e);o.n=(o.n||0)+1;hap('light');return L.length}
 if(o.rep!=null){const L=dayMut(o.k),old=L[o.rep];S.stk.pop();if(old)L[o.rep]={...adEntry(x,g,m,u),t:old.t,...(old.pl?{pl:1}:{})};hap('light');draw();return}
 const e=foodLog(o.k,adEntry(x,g,m,u));o.n=(o.n||0)+1;o.kc=(o.kc||0)+adKc(e.v,e.g);hap('light');return e.t}
Object.assign(A,{
 adtab(i){const o=topv();if((o.q||'').trim())o.sf=i;else o.f=i;adDraw();save()},
 adclear(){const o=topv();o.q='';o.sf='';const q=$('adq');q.value='';adDraw();q.focus()},
 adenter(){const o=topv(),b=$('adl')?.querySelector('.ad-many');if(b)A.adsay();else adDraw()},
 adcam(){const o=topv();o.cam=o.cam?0:1;draw()},adgo(v){push(v,{})},
 admenu(_,el){const o=topv();return menu(el,[...S.secs.map((s,m)=>['Add to '+s.toLowerCase(),()=>{o.m=m;draw()},{on:m==o.m}]),['Recent scans',()=>push('adcode',{m:o.m,k:o.k}),{ic:'barcode'}],['Saved meals',()=>push('meals'),{ic:'bookmark'}],['Recipes',()=>push('rec'),{ic:'book'}]])},
 adopen(i){const o=topv(),x=AL[i];if(!x)return;$('adq')?.blur();if(x.sav)return push('chk',{m:o.m,k:o.k,it:x.it.map(({m,t,pl,...e})=>({...clone(e)})),src:'meal',ti:x.n,sav:S.sav.some(q=>q.id==x.sav)?x.sav:''});if(o.to=='one'||o.to=='link')return adTake(o,x,adG(x));push('por',adPor(x,{m:o.m,k:o.k,g:x.g,to:o.to||''}))},
 adplus(i,el){const o=topv(),x=AL[i];if(!x)return;const K=adKey(x);o.ad??={};if(o.rep!=null&&x.sav)return adSwap(o,x.it);if(o.to=='one'||o.to=='link'||o.rep!=null)return adTake(o,x,adG(x));
  const R=el.closest('.ad-r'),mark=on=>{R.classList.toggle('on',on);el.innerHTML=on?ADC:ADP;el.setAttribute('aria-label',(on?'Remove ':'Add ')+x.n)},back=()=>{const T=o.ad[K];if(T==null)return;if(o.to){const L=adInto(),j=L.findLastIndex(e=>fdKey(e)==K);if(j>=0)L.splice(j,1)}else o.kc-=adUnlog(o.k,T);delete o.ad[K];o.n--;if(!o.n)o.kc=0};
  if(o.ad[K]!=null){back();mark(false);adHeadDraw();return save()}
  if(x.sav){const T=x.it.map(({pl,t,id,...e})=>foodLog(o.k,{...clone(e),...(id?{id}:{}),m:o.m}).t);o.ad[K]=T;o.n=(o.n||0)+1;o.kc=(o.kc||0)+adKc(x.v,100);hap('light')}else o.ad[K]=adTake(o,x,adG(x));
  mark(true);adHeadDraw();save();if(!o.to)toast(`Added ${x.n}`,()=>{back();o.ad[K]=undefined;delete o.ad[K]})},
 adhold(_,el){const x=AL[el.dataset.i];if(!x?.id)return;return menu(el,[[S.fav[x.id]?'Remove from favourites':'Add to favourites',()=>{S.fav[x.id]?delete S.fav[x.id]:S.fav[x.id]=1;hap('select');adDraw();save()},{ic:S.fav[x.id]?'star.fill':'star'}],['Change amount',()=>A.adopen(el.dataset.i),{ic:'ruler'}],x.id[0]=='m'&&foodById(x.id)&&['Edit food',()=>push('own',{d:ownDraft(foodById(x.id))}),{ic:'pencil'}],x.id[0]=='r'&&foodById(x.id)&&['Edit recipe',()=>A.recopen(x.id),{ic:'pencil'}]],x.n)},
 adsay(){const o=topv();push('chk',{m:o.m,k:o.k,it:foodSay(o.q),src:'text',to:o.to||''})},
 async adonline(_,b){const o=topv(),q=o.q;b.textContent='Searching';try{const L=await nat('search',{q});ADON={q,L:(L||[]).map(adNet)};if(!ADON.L.length)toast('Nothing found online')}catch(e){return b.textContent=err(e)}if(topv()==o)adDraw()},
 adcodeq(c){const o=topv();return adCode(c,{m:o.m,k:o.k,to:o.to||''})}});
/** Potravina z internetu ve tvaru ostatních. */
const adNet=x=>({id:x.bc?'p:'+x.bc:undefined,bc:x.bc,n:x.n,br:x.br||'',v:Array.from({length:8},(_,i)=>x.v[i]??null),us:x.u?[x.u]:[],u:x.u||undefined,src:'Open Food Facts'});

// ---------- množství ----------
/** Součet na kuchyňské váze: „250-38“, „2*60+15“. Neplatné = 0. */
const adSum=s=>{s=String(s).replace(/,/g,'.').replace(/[×x]/g,'*').replace(/[−–]/g,'-').replace(/÷|:/g,'/').replace(/\s/g,'');const T=s.match(/\d*\.?\d+|[+\-*/]/g);if(!T||T.join('')!=s)return 0;let sum=0,sg=1,cur=null,op='';
 for(const t of T){if(/^[+\-*/]$/.test(t)){if(t=='+'||t=='-'){if(cur!=null)sum+=sg*cur;cur=null;sg=t=='-'?-1:1;op=''}else op=t;continue}const v=+t;if(cur==null)cur=v;else if(op=='*')cur*=v;else if(op=='/')cur=v?cur/v:0;op=''}
 if(cur!=null)sum+=sg*cur;return Number.isFinite(sum)?Math.max(0,sum):0};
/** Obrazovka množství pro potravinu x. o: {m,k,g výchozí gramy,to,t,ed index upravované položky}. Kopie hodnot zůstává v zásobníku. */
const adPor=(x,o={})=>{const lu=fdUse(o.m||0).get(x.id||'n:'+nz(x.n)),pr=o.u!==undefined?o.u:lu&&(o.g==null||o.g==lu.g)?lu.e.u||null:x.u,g=o.g??lu?.g??adG(x),us=(x.us||[]).filter(u=>u[0]!='ml'&&u[1]>0),q={x:{id:x.id,n:x.n,en:x.en,br:x.br,v:[...x.v],us,l:x.l,src:x.src},un:-1,a:'',g,m:o.m||0,k:o.k||dk(),t:o.t||0,to:o.to||''};
 if(o.ed!=null)q.ed=o.ed;const i=[pr?us.findIndex(u=>u[0]==pr[0]&&u[1]==pr[1]):-1].find(i=>i>=0&&adCount(us[i])&&Math.abs(g/us[i][1]*4-r(g/us[i][1]*4))<.02&&g/us[i][1]<13);if(i!=null){q.un=i;q.a=f(g/us[i][1])}else q.a=f(g,1);
 q.st=q.un<0?(us.some(u=>/sp$|pinch/.test(u[0]))&&g<=60||g<30?1:g>900?10:5):0;return q};
const adGr=o=>Math.min(99999,r(adSum(o.a)*(o.un<0?1:o.x.us[o.un][1])*10)/10);
/** Den bez upravované položky: součet a cíle. */
const adDay=o=>{const L=(S.log[o.k]||[]).filter((_,i)=>i!==o.ed);return{t:totAll(L),g:typeof targets=='function'?targets(o.k):{k:S.goal,p:S.gp,c:S.gc,f:S.gf}}};
/** Měřítko dne: snědeno plné, tahle potravina obrysem, cíl značka. */
const adScale=(e,a,t,W=108)=>{const M=Math.max(t*1.15,e+a)||1,X=v=>v/M*W;return`<svg class="d" width="${W}" height="10" viewBox="0 0 ${W} 10" aria-hidden="true"><rect class="p" x="0" y="4" width="${W}" height="2" rx="1"/><rect class="k" x="0" y="4" width="${f(X(e),1)}" height="2" rx="1"/>${a>0?`<rect class="h" x="${f(X(e)+.6,1)}" y="1.6" width="${f(Math.max(2,X(a)-1.2),1)}" height="6.8" rx="1.5"/>`:''}${DRAW.S(X(t),10,10,'m')}</svg>`};
const adRes=o=>{const g=adGr(o),v=o.x.v.map(q=>q==null?null:q*g/100),{t,g:G}=adDay(o),left=G.k-t[0]-(v[0]||0),show=!o.to;
 return`<div class="fx ad-k"><span class="n28">${nb(v[0]||0)}</span><span class="dim g1">kcal</span>${show&&G.k?`<small>${left>=0?nb(left)+' left after':nb(-left)+' over'}</small>`:''}</div><div class="ad-m">${[['Protein',1,G.p],['Carbs',2,G.c],['Fat',3,G.f]].map(([n,i,c])=>`<div><span><small>${n}</small><b>${v[i]==null?'–':f(v[i],v[i]<10?1:0)+' g'}</b></span>${show&&c?adScale(t[i],v[i]||0,c):''}</div>`).join('')}</div>`};
const adEq=o=>{const g=adGr(o),op=/[+\-−*/×]/.test(String(o.a).slice(1));return o.un>=0?adAmt(g,null,o.x.l):op?'= '+adAmt(g,null,o.x.l):''};
const adOpts=o=>{const x=o.x,u=fdUse(o.m).get(x.id||'n:'+nz(x.n)),L=[[-1,x.l?'ml':'g'],...x.us.map((q,i)=>[i,q[0]+' '+f(q[1],1)+(x.l?' ml':' g')])];return(u&&!o.to?`<button data-a="porlast">Last ${E(adAmt(u.g,u.e.u,x.l&&!u.e.u))}</button>`:'')+L.map(([i,t])=>`<button data-a="porun" data-i="${i}" class="${i==o.un?'on':''}" aria-pressed="${i==o.un}">${E(t)}</button>`).join('')};
const adBig=L=>[...L].sort((a,b)=>/^Water/.test(a.n)-/^Water/.test(b.n)||b.g-a.g);
/** Suroviny jídla nebo receptu přepočtené na zvolenou porci. */
const adIngr=o=>{const x=foodById(o.x.id);if(!x?.it?.length)return'';const k=adGr(o)/(x.y||sumBy(x.it,i=>i.g)||1);return(x.id[0]=='d'?adBig(x.it):x.it).map(i=>`<div class="ad-i"><span class="el">${E(i.n)}</span><small>${f(i.g*k,i.g*k<10?1:0)} g</small><span>${nb(adKc(i.v,i.g*k))}</span></div>`).join('')};
/** Výrobek s kódem a vlastní potravina: název jde upravit rovnou z množství. */
const adOwnable=x=>x.id?.[0]=='p'||x.id?.[0]=='m'&&!!foodById(x.id);
Z.por=o=>{const x=o.x,ing=adIngr(o),u=o.un<0?(x.l?'ml':'g'):x.us[o.un][0],src=[x.br,x.en,x.src].filter(Boolean),un=[4,5,6,7].filter(i=>x.v[i]!=null);
 return head(o.to?'Amount':adSec(o.m),{s:!o.to&&o.k!=tk()?dayName(o.k):'',r:(x.id?hb(S.fav[x.id]?'star.fill':'star','porfav','',S.fav[x.id]?'Remove from favourites':'Add to favourites'):'')+hb('ellipsis','pormenu','','More')})
 +`<div class="ad-w">${adOwnable(x)?`<button class="ad-nm" data-a="porname" aria-label="Edit ${E(x.n)}"><h2 class="t20">${E(x.n)}</h2>${ic('pencil',16)}</button>`:`<h2 class="t20">${E(x.n)}</h2>`}<small>${E(src.join(', '))}</small>
 <div class="ad-a"><input id="ada" class="n36" inputmode="decimal" enterkeyhint="done" autocomplete="off" aria-label="Amount" data-on="porin" data-enter="porok" value="${E(o.a)}" style="width:${adCh(o.a)}"><label for="ada" class="dim">${E(u)}</label><small id="ad-eq" class="g1">${adEq(o)}</small><button class="ad-o" data-a="porop" data-i="−" aria-label="Minus">${ic('minus',18)}</button><button class="ad-o" data-a="porop" data-i="+" aria-label="Plus">${ic('plus',18)}</button></div></div>
 <div class="ad-rw"><div class="ad-rl" id="ad-rl" data-st="${o.un<0?o.st:.25}" style="--lg:${o.un<0?80:32}px" tabindex="-1" aria-hidden="true"><div style="width:${(o.un<0?400:160)*8}px"></div></div><i></i></div>
 <div class="ad-u">${adOpts(o)}</div>
 <div class="ad-w" id="ad-res">${adRes(o)}</div>`
 +(o.to?'':`<div class="ad-mt"><label><select data-p="${adPath('m')}" data-n data-r aria-label="Meal">${S.secs.map((s,m)=>`<option value="${m}" ${m==o.m?'selected':''}>${E(s)}</option>`).join('')}</select>${ic('chevron.down',14)}</label><label class="ad-tm"><input type="time" data-ch="portime" aria-label="Time" value="${hm(o.t||Date.now())}"></label></div>`)
 +`<button class="fill" id="ad-ok" data-a="porok" ${adGr(o)>0?'':'disabled'}>${o.ed!=null?'Save':o.k>tk()&&!o.to?'Plan':'Add'}</button>`
 +(ing?sec(x.id[0]=='d'?'Average recipe':'Ingredients',x.id[0]=='d'?'Make my version':'Edit',x.id[0]=='d'?'poradapt':'recopen',x.id)+card(`<div id="ad-ing">${ing}</div>`,'ad-ic'):'')
 +card(row('Nutrients',{a:'pornut',ch:1,s:un.length?`<span class="el">${un.map(i=>(i==6?'saturated':NU[i].toLowerCase())+' '+f(x.v[i],i==7?2:1)).join(', ')} in 100 ${x.l?'ml':'g'}</span>`:''}),'ad-last')};
const adCh=a=>Math.max(.75,String(a).length*.61+.12)+'em';
/** Živá čísla bez překreslení, klávesnice zůstane. */
const adLive=(o,ruler=1)=>{o.g=adGr(o);const q=i=>$(i);q('ad-res').innerHTML=adRes(o);q('ad-eq').textContent=adEq(o);if(q('ad-ing'))q('ad-ing').innerHTML=adIngr(o);q('ad-ok').disabled=!(o.g>0);$('sheet').querySelector('.ad-u').innerHTML=adOpts(o);const a=q('ada');a.style.width=adCh(a.value);if(ruler)adRule(o);save()};
/** Nastaví pravítko podle množství. */
const adRule=o=>{const R=$('ad-rl');if(!R)return;const x=adSum(o.a)/R.dataset.st*8;R.lock=Date.now();R.scrollLeft=x;R.tick=r(R.scrollLeft/8)};
AFTER.push(()=>{const o=topv(),R=o?.v=='por'&&$('ad-rl');if(!R)return;adRule(o);if(R.on)return;R.on=1;const free=()=>{R.lock=0;$('ada')?.blur()};
 for(const e of['pointerdown','touchstart','wheel'])R.addEventListener(e,free,{passive:true});
 R.addEventListener('scroll',()=>{if(R.lock)return;const n=r(R.scrollLeft/8);if(n==R.tick)return;R.tick=n;hap('select');o.a=f(n*R.dataset.st);$('ada').value=o.a;adLive(o,0)},{passive:true});
 // Myší v náhledu se pravítko táhne.
 R.addEventListener('pointerdown',e=>{if(e.pointerType!='mouse')return;const x0=e.clientX,s0=R.scrollLeft,mv=q=>{R.scrollLeft=s0-(q.clientX-x0)},up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up)};addEventListener('pointermove',mv);addEventListener('pointerup',up)})});
ON.porin=t=>{const o=topv();o.a=t.value;adLive(o)};
ON.portime=t=>{const o=topv();if(!t.value){t.value=hm(o.t||Date.now());return}const[h,m]=t.value.split(':'),d=kd(o.k);d.setHours(+h||0,+m||0,0,Date.now()%1000);o.t=+d;save()};
/** Tatáž základní potravina syrová, vařená, pečená... */
const adVar=x=>x.id?.[0]=='b'?FDB.D.filter(d=>d.kind=='b'&&d.rk<2&&d.id.slice(0,6)==x.id.slice(0,6)).slice(0,8).map(d=>foodById(d.id)):[];
const porFit=(o,i,left)=>{const v=o.x.v[i];if(!(v>0)||left<=0)return;o.un=-1;o.st=5;o.a=f(clamp(r(left/v*100),1,2000));draw()};
Object.assign(A,{
 porun(i){const o=topv(),g=adGr(o);i=+i;if(i==o.un)return;o.un=i;if(i<0){o.a=f(g||o.x.us[0]?.[1]||100,1);o.st=o.st||5}else{const n=g/o.x.us[i][1];o.a=f(n>=.25&&Math.abs(n*4-r(n*4))<.03&&n<=12?n:1)}draw()},
 porlast(){const o=topv(),u=fdUse(o.m).get(o.x.id||'n:'+nz(o.x.n));Object.assign(o,adPor(o.x,{...o,g:u.g,u:u.e.u||null}));hap('select');draw()},
 porop(c){const o=topv(),a=$('ada');a.focus();o.a=a.value=String(a.value).replace(/[+\-−]$/,'')+c;a.setSelectionRange(9999,9999);adLive(o)},
 porfav(){const o=topv(),i=o.x.id;S.fav[i]?delete S.fav[i]:S.fav[i]=1;hap('select');draw()},
 porname(){const x=topv().x;push('own',x.id[0]=='m'?{d:ownDraft(foodById(x.id))}:{d:ownDraft({...x,id:'',bc:x.id.slice(2)}),cp:1});const n=$('ownn');if(n&&!NV){n.focus();n.select()}},
 pornut(){const o=topv();push('adnut',{id:o.x.id,n:o.x.n,val:o.x.v,g:adGr(o),l:o.x.l})},
 pormenu(_,el){const o=topv(),x=o.x,t=x.id?.[0],{t:T,g:G}=adDay(o),fit=(n,i,q)=>!o.to&&q>T[i]&&x.v[i]>0&&[`Fit remaining ${n}`,()=>porFit(o,i,q-T[i]),{ic:'target'}];
  return menu(el,[fit('protein',1,G.p),fit('carbs',2,G.c),fit('kcal',0,G.k),t=='m'&&foodById(x.id)?['Edit food',()=>push('own',{d:ownDraft(foodById(x.id))}),{ic:'pencil'}]:t=='r'?S.rec.some(q=>q.id==x.id)&&['Edit recipe',()=>A.recopen(x.id),{ic:'pencil'}]:t=='d'?['Make my version',()=>A.poradapt(x.id),{ic:'doc.on.doc'}]:['Edit values',()=>push('own',{d:ownDraft({...x,id:'',bc:t=='p'?x.id.slice(2):''}),cp:1}),{ic:'pencil'}],
   ['Nutrients',()=>A.pornut(),{ic:'list.bullet'}],adVar(x).length>1&&['Raw or cooked',()=>menu(el,adVar(x).map(y=>[y.n,()=>{Object.assign(x,{id:y.id,n:y.n,en:y.en,v:[...y.v],us:y.us,l:y.l});if(o.un>=0){o.a=f(o.g,1);o.un=-1;o.st=5}draw()},{on:y.id==x.id}])),{ic:'flame'}],o.ed!=null&&!o.to&&['Swap food',()=>{const m=o.m,k=o.k,i=o.ed;pop();push('add',{m,k,rep:i})},{ic:'arrow.left.arrow.right'}],o.ed!=null&&['Delete',()=>A.pordel(),{x:1}]])},
 pordel(){const o=topv();S.stk.pop();if(o.to){adInto()?.splice(o.ed,1);return draw()}const e=S.log[o.k]?.splice(o.ed,1)[0];draw();if(e)toast('Deleted '+e.n,()=>S.log[o.k].splice(o.ed,0,e))},
 porok(){const o=topv(),g=adGr(o),x=o.x;if(!(g>0))return $('ada')?.focus();const u=o.un>=0?x.us[o.un]:x.l?['ml',1]:0;
  if(o.ed!=null){if(o.to){const L=adInto(),i=L[o.ed];L[o.ed]={...adItem(x,g),...(i?.m!=null?{m:i.m}:{}),u:u||undefined};return pop()}const L=dayMut(o.k),old=L[o.ed],e={...old,...adEntry(x,g,o.m,u),t:o.t||old.t};if(!u)delete e.u;L[o.ed]=e;hap('light');return pop()}
  S.stk.pop();const p=topv();if(p?.v=='add'){const T=adTake(p,x,g,u,o.m);if(T!=null){const e=S.log[o.k]?.at(-1);if(!o.to&&o.t&&e)e.t=o.t;(p.ad??={})[x.id||'n:'+nz(x.n)]=!o.to&&e?e.t:T}p.q='';p.sf='';return draw()}
  if(o.to){adInto()?.push({...adItem(x,g),...(u?{u}:{u:undefined})});return draw()}
  const e=foodLog(o.k,{...adEntry(x,g,o.m,u),...(o.t?{t:o.t}:{})});hap('light');draw();toast(`Added ${e.n}`,()=>adUnlog(o.k,e.t))},
 poradapt(i){const x=foodById(i);if(x)push('reced',{d:{id:'',n:x.n,it:adBig(x.it).map(({mi,...q})=>({...clone(q),g:q.g>=100?r(q.g):r(q.g*10)/10})),por:Math.max(1,r(x.y/(x.u?.[1]||x.y))),y:x.y,note:''},cp:1})}});
/** Úprava položky deníku. */
function editEntry(k,i){const e=S.log[k]?.[i];if(!e)return;if(e.q)return push('quick',{k,m:e.m,ed:i,t:e.t,d:{n:e.n=='Quick add'?'':e.n,v:e.v.slice(0,4).map(x=>x==null?null:r(x*e.g/10)/10)}});dbReady().then(()=>push('por',adPor(fdFrom(e),{k,m:e.m,g:e.g,u:e.u||null,t:e.t,ed:i})))}
/** Živiny jedné potraviny: na zvolené množství a na 100 g. */
Z.adnut=o=>{const mi=foodById(o.id)?.mi,g=o.g/100,nf=x=>x==null?'–':f(x,x<1?2:x<10?1:0),rw=(n,u,x,c='')=>`<div class="ad-i ad-3 ${c}"><span class="el">${n}</span><span>${x==null?'–':nf(x*g)+' '+u}</span><small>${nf(x)}</small></div>`,sb=[0,3,6,2,5,4,1,7],T=(a,b)=>FMI.slice(a,b).map((q,i)=>mi?.[a+i]==null||(a+i==6||a+i==5&&!mi[5])?'':rw(q[0],q[1],mi[a+i])).join('');
 return head(o.n)+`<div class="ad-i ad-3 ad-th"><span></span><small>${f(o.g,1)} ${o.l?'ml':'g'}</small><small>100 ${o.l?'ml':'g'}</small></div>`+card(sb.map(i=>rw(i==6||i==5?'of which '+(i==6?'saturated':'sugar'):NU[i],NUU[i],o.val[i],i==6||i==5?'dim':'')).join(''),'ad-ic')+(mi?sec('Vitamins')+card(T(7,20),'ad-ic')+sec('Minerals')+card(T(20,29),'ad-ic')+sec('Other')+card(T(0,7)+T(29,30),'ad-ic'):note('No vitamins or minerals are known for this food.'))};

// ---------- rychlý zápis ----------
const qkKc=v=>v[0]??(v.slice(1).some(x=>x!=null)?r(4*(v[1]||0)+4*(v[2]||0)+9*(v[3]||0)):null);
Z.quick=o=>{o.d??={n:'',v:[null,null,null,null]};const v=o.d.v;return head(o.ed!=null?'Quick add':'Quick add',{x:1,s:adSec(o.m)+(o.k!=tk()?', '+dayName(o.k):''),r:o.ed!=null?hb('trash','qkdel','','Delete'):''})
 +`<div class="ad-w ad-a ad-q"><input id="qk0" class="n36 num" inputmode="numeric" data-p="${adPath('d.v.0')}" data-n data-on="qk" placeholder="${qkKc([null,...v.slice(1)])??0}" value="${f(v[0],0)}" style="width:${adCh(f(v[0],0)||String(qkKc(v)??0))}" aria-label="Calories" autocomplete="off"><span class="dim">kcal</span></div>`
 +card(['Protein','Carbs','Fat'].map((n,i)=>field(n,adPath('d.v.'+(i+1)),v[i+1],'g',{z:0,keep0:1,on:'qk'}).replace('data-z','')).join('')+`<label class="row fld"><span class="rt"><span>Name</span></span><input class="ad-tx" data-p="${adPath('d.n')}" value="${E(o.d.n)}" placeholder="Optional" autocomplete="off" enterkeyhint="done"></label>`)
 +`<button class="fill" id="qkok" data-a="qkok" ${qkKc(v)>0?'':'disabled'}>${o.ed!=null?'Save':'Add'}</button>`};
ON.qk=()=>{const v=topv().d.v;const q=$('qk0');q.placeholder=qkKc([null,...v.slice(1)])??0;q.style.width=adCh(q.value||q.placeholder);$('qkok').disabled=!(qkKc(v)>0)};
Object.assign(A,{quick(){const o=topv(),a=o?.v=='add';push('quick',{m:a?o.m:0,k:a?o.k:dk()});if(!NV)$('qk0')?.focus()},
 qkok(){const o=topv(),v=o.d.v,kc=qkKc(v);if(!(kc>0))return;const e={n:o.d.n.trim()||'Quick add',v:[kc,v[1],v[2],v[3],null,null,null,null],g:100,m:o.m,q:1};S.stk.pop();if(o.ed!=null){Object.assign(dayMut(o.k)[o.ed],e);return draw()}const p=topv();if(p?.v=='add'&&p.rep!=null)return adSwap(p,[e]);foodLog(o.k,e);hap('light');if(p?.v=='add'){p.n=(p.n||0)+1;p.kc=(p.kc||0)+kc}draw();toast(`Added ${nb(kc)} kcal`,()=>{adUnlog(o.k,e.t);if(p?.v=='add'){p.n--;p.kc-=kc}})},
 qkdel(){const o=topv(),e=S.log[o.k].splice(o.ed,1)[0];pop();toast('Deleted '+e.n,()=>S.log[o.k].splice(o.ed,0,e))}});

// ---------- čárový kód ----------
/** Odpověď eanFind (řádek products.js, nebo {n,br,v,u|us}) ve tvaru potraviny, nebo null. */
const adEan=(x,c)=>!x?null:typeof x=='string'?fdMk('p',x):x.id&&x.us?{...x,id:'p:'+c,bc:c}:x.n?{...adNet({...x,bc:c}),...(x.us?.length?{us:x.us,u:x.u||x.us[0]}:{})}:null;
/** Formulář „Add this product“ s vyplněným kódem a tím, co je o výrobku známo (y). */
const adUnknown=(c,q,y,e='')=>({d:{...ownBlank(),...(y?ownDraft({...y,id:''}):{}),bc:c},c,e,m:q.m,k:q.k,to:q.to||'',log:1,scan:y?.n?2:1});
/** Vyhodnotí kód: známá potravina rovnou na množství, jinak doplňková databáze, internet a nakonec formulář nového výrobku. */
let adLast=0;
async function adCode(c,q){
 const me=++adLast,at=S.stk.length?topv():null,tab=S.tab;
 c=String(c).replace(/\D/g,'');if(c.length<6)return toast('This is not a barcode');if(!FDB.all){toast('Loading products');await dbReady(1)}
 const full=y=>y?.v?.[0]!=null;let x=byCode(c),y=null,e='';if(!full(x)){y=x;x=null}
 if(!x&&typeof eanFind=='function')try{const n=adEan(await eanFind(c),c);if(full(n))x=n;else y=n||y}catch(z){log('eanFind '+err(z))}
 if(!x&&NV){toast('Looking it up online');try{const n=await nat('product',{code:c}),z=n&&adNet({...n,bc:c});if(full(z)){x=z;if(y?.n)Object.assign(x,{n:y.n,br:y.br||x.br})}else y??=z?.n?z:null}catch(z){e=err(z)}}
 S.scans=[{c,n:(x||y)?.n||'',br:(x||y)?.br||'',t:Date.now()},...S.scans.filter(s=>s.c!=c)].slice(0,30);
 // Novější sken, nebo obrazovku mezitím zavřel: nic se přes ni neotevře, kód zůstane mezi naskenovanými.
 if(me!=adLast||tab!=S.tab||(S.stk.length?topv():null)!=at){save();return}if(topv()?.v=='adcode')S.stk.pop();
 if(!x)return push('own',adUnknown(c,q,y,e));hap('success');if(q.to=='one'){const o=topv();return adTake(o,x,adG(x))}push('por',adPor(x,q))}
Object.assign(A,{
 async scan(m){const o=topv(),a=o?.v=='add',q={m:a?o.m:+m||0,k:a?o.k:dk(),to:a?o.to||'':''};if(!NV)return push('adcode',q);let c;try{c=await nat('scan')}catch(e){return push('adcode',{...q,e:err(e)})}if(c)return adCode(c,q)},
 adfindc(){const o=topv(),c=$('adc').value;if(!c.trim())return $('adc').focus();const{m,k,to}=o;return adCode(c,{m,k,to})},
 adagain(c){const{m,k,to}=topv();return adCode(c,{m,k,to})},
 adlink(){const{c,m,k}=topv();push('add',{to:'link',c,m,k})}});
Z.adcode=o=>head('Barcode',{x:1})+(o.e?note(E(o.e)):'')+`<div class="ad-f">${ic('barcode',20)}<input id="adc" inputmode="numeric" data-enter="adfindc" placeholder="Number under the bars" aria-label="Barcode number" autocomplete="off" enterkeyhint="search"><button class="ad-go" data-a="adfindc">Find</button></div>`+(S.scans.length?sec('Last scans')+card(S.scans.map(s=>row(s.n||'Unknown product',{s:E(s.br||(s.n?'':s.c)),v:`<small>${dt(s.t)}</small>`,a:'adagain',i:s.c})).join('')):NV?'':sec('Try one')+card([['7622210449283','A known product'],['8590000000024','An unknown code']].map(([c,t])=>row(c,{s:t,a:'adagain',i:c})).join('')));
// Obrazovka „Not found“ ze starší verze, uložená v rozdělaném stavu.
READY.push(()=>{const L=S.stk.filter(o=>o.v=='adnone');for(const o of L)Object.assign(o,adUnknown(o.c,o,null),{v:'own'});if(L.length)draw()});

// ---------- etiketa a fotka ----------
let ADIMG=''; // poslední fotka etikety, jen v paměti
const ADPIC=new Map(),adImg=o=>ADPIC.get(o?.im)||''; // fotky jídla podle obrazovky (o.im), jen v paměti: druhá fotka nesmí přepsat první
const ADSMP=['Sample label','Výživové údaje na 100 g','Energetická hodnota 1 604 kJ / 379 kcal','Tuky 5,9 g','z toho nasycené mastné kyseliny 4,0 g','Sacharidy 7,5 g','z toho cukry 6,0 g','Bílkoviny 74 g','Sůl 0,50 g','1 porce (30 g)'];
ON.adlabel=async file=>{const o=topv(),q={bc:o.c||'',m:o.m||0,k:o.k||dk(),to:o.to||''};try{const img=await shrink(file,1800,.85);ADIMG=img;let L=ADSMP;if(NV){toast('Reading the label');L=await nat('ocr',{image:img.split(',')[1]})}
  const p=parseLabel(L||[]),d={...ownBlank(),bc:q.bc,per:p.ml?'ml':'g',v:p.v.slice(),bad:p.bad,us:p.por?[['serving',p.por]]:[],img:1};if(!p.v.some(x=>x!=null))d.none=1;if(o.v=='own'){Object.assign(o.d,{v:d.v,bad:d.bad,per:d.per,img:1,none:d.none});if(p.por&&!o.d.us.length)o.d.us=d.us;return draw()}o.cam=0;push('own',{d,m:q.m,k:q.k,to:q.to,log:1,smp:NV?0:1})}catch(e){toast(err(e))}};
// 768 px stačí: Groq počítá každý obrázek jako 2 048 tokenů bez ohledu na velikost, Apple si ho zmenší sám.
ON.admeal=async file=>{const o=topv(),q={m:o.m||0,k:o.k||dk(),to:o.to||'',src:'photo',it:[],im:uid()};o.cam=0;let img;try{img=await shrink(file,768,.75);if(img.length<200)throw new Error('The picture could not be read.')}catch(e){return toast(err(e))}
 // Obrazovku mezitím zavřel: fotka se nikam neposílá.
 if(topv()!=o)return;for(const k of ADPIC.keys())if(!S.stk.some(x=>x.im==k))ADPIC.delete(k);ADPIC.set(q.im,img);
 if(!NV){await dbReady();return push('chk',{...q,smp:1,it:aiLines('Chicken breast, cooked | 160\nWhite rice, cooked | 200\nBroccoli, cooked | 90')})}
 push('chk',{...q,busy:1});return adRead(topv())};
/** Přečte fotku a doplní ji do rozdělané obrazovky c. Ručně přidané jídlo v seznamu zůstane. */
const adRead=async c=>{const me=c.rd=(c.rd||0)+1,image=adImg(c).split(',')[1],live=()=>c.rd==me&&S.stk.includes(c),on=e=>{c.eng=e;if(topv()==c)draw()};c.busy=1;c.err=c.by='';if(topv()==c)draw();try{await dbReady();if(!live())return;const x=await aiAsk('photo',{image,on,live}),L=aiOnce(aiLines(x.t));if(c.rd!=me)return;c.it=[...c.it,...L];if(L.length)c.by=aiBy(x);else c.err='No food recognised. Take the photo closer, or add it by hand.'}catch(e){if(c.rd!=me)return;c.err=err(e)}c.busy=0;c.eng='';if(topv()==c)draw()};
/** Fotku model čte tak, že každé jídlo jmenuje jednou. Zacyklený model opakuje stejný řádek. */
const aiOnce=L=>L.filter((e,i)=>L.findIndex(x=>nz(x.q0)==nz(e.q0)&&x.g==e.g)==i);
// Rozdělaná práce modelu nepřežije zavření aplikace, obrazovka ano.
READY.push(()=>{const L=S.stk.filter(o=>o.v=='chk'&&(o.busy||o.aib));for(const o of L){if(o.busy)o.err='The reading was interrupted. Take the photo again or add the food by hand.';o.busy=o.aib=0}if(L.length)draw()});

// ---------- kontrola seznamu (věta, fotka, uložené jídlo) ----------
const itSum=it=>{const t=tot(it.map(({pl,...e})=>({...e,g:e.g||0})));return`<b class="t17">${nb(t[0])}</b> kcal${['P','C','F'].map((n,i)=>`<span>${n} ${nb(t[i+1])}${t.miss[i+1]?'+':''}</span>`).join('')}`};
/** Řádky položek s upravitelnými gramy. p = cesta k seznamu ve stavu. Odhad je šedě, dokud ho nepotvrdí. */
const itRows=(it,p)=>it.map((e,i)=>`<div class="ad-g2" data-sw="itdel" data-i="${i}"><button data-a="itopen" data-i="${i}"><span class="el ${e.no?'dim':''}">${E(e.n)}</span>${e.no?'<small>No match, tap to choose</small>':e.u&&adCount(e.u)&&adAmt(e.g,e.u)!=adAmt(e.g)&&e.g>0?`<small id="itg${i}">${E(adAmt(e.g,e.u))}</small>`:e.br?`<small class="el">${E(e.br)}</small>`:''}</button><label class="ad-gf"><input class="num ${e.gs?'gs':''}" id="it${i}" inputmode="decimal" enterkeyhint="done" data-p="${p}.${i}.g" data-n data-z data-on="itg" data-i="${i}" value="${f(e.g,1)}" aria-label="Amount of ${E(e.n)}" autocomplete="off"><small>${e.u?.[0]=='ml'||e.l?'ml':'g'}</small></label><span id="itk${i}">${e.no?'–':nb(adKc(e.v,e.g||0))}</span></div>`).join('');
const itAt=()=>{const o=topv();return o.d?.it||o.it};
ON.itg=t=>{const L=itAt(),i=t.dataset.i,e=L[i];if(e.gs){delete e.gs;t.classList.remove('gs');if(!L.some(x=>x.gs))$('itgs')?.remove()}$('itg'+i)?.remove();$('itk'+i).textContent=e.no?'–':nb(adKc(e.v,e.g||0));const s=$('its');if(s)s.innerHTML=itSum(L);ON.itlive?.(topv())};
Z.chk=o=>{const n=o.it.length,no=o.it.filter(e=>e.no).length,ok=n-no;
 return head(o.ti||(o.src=='photo'?'Meal photo':'Check the foods'),{x:1,s:o.to?'':adSec(o.m)+(o.k&&o.k!=tk()?', '+dayName(o.k):''),r:o.src=='meal'&&o.sav?hb('ellipsis','chkmenu','','More'):o.src=='text'||o.src=='photo'||n>1?hb('bookmark','chksave','','Save as a meal',{off:!ok}):''})
 +(o.src=='photo'&&adImg(o)?`<img class="ad-im" src="${adImg(o)}" alt="Your photo">`:'')+(o.smp?note('Sample result, the app reads your photo.'):'')+(o.busy?`<p class="empty">Reading the photo${o.eng?' with '+aiNm(o.eng):''}</p>`:'')+(o.err?note(E(o.err).replace(/\n/g,'<br>')):'')+(o.by&&!o.busy?note(E(o.by)):'')
 +(o.it.some(e=>e.gs&&!e.no)?`<p class="note" id="itgs">Grey amounts are guesses.</p>`:'')+(n?`<section class="card ad-l">${itRows(o.it,adPath('it'))}</section>`:'')
 +(o.busy?'':adEnd([o.src=='photo'&&o.err&&NV&&adImg(o)&&['chkre','Try again'],o.err&&NV&&['mego','Photo recognition settings','photoai'],['chkadd','Add food'],no&&NV&&['chkai',o.aib?'Matching':'Match the rest with AI']]))
 +(n?`<p class="ad-tt" id="its">${itSum(o.it)}</p>${btn(o.to?`Add ${pl(ok,'ingredient')}`:`${o.k>tk()?'Plan':'Add'} ${pl(ok,'food')}`,'chkok','','fill',ok?'':'disabled')}`:'')};
Object.assign(A,{
 itdel(i){const L=itAt(),e=L.splice(i,1)[0];draw();toast('Removed '+e.n,()=>L.splice(i,0,e))},
 itopen(i,el){const L=itAt(),e=L[i];if(e.no)return push('add',{to:'one',ix:+i,m:topv().m||0,k:topv().k||tk(),q:e.n});return menu(el,[['Change amount',()=>{const x=fdFrom(e);push('por',adPor({...x,us:x.us?.length?x.us:e.us||[]},{to:'it',ed:+i,g:e.g,u:e.u||null}))},{ic:'ruler'}],['Swap food',()=>push('add',{to:'one',ix:+i,m:topv().m||0,k:topv().k||tk()}),{ic:'arrow.left.arrow.right'}],['Nutrients',()=>push('adnut',{id:e.id,n:e.n,val:e.v,g:e.g}),{ic:'list.bullet'}],['Remove',()=>A.itdel(i),{x:1}]],e.n)},
 chkadd(){const o=topv();push('add',{to:'it',m:o.m||0,k:o.k||tk()})},
 chkre(){const o=topv();if(!o.busy&&adImg(o))return adRead(o)},
 async chkai(){const o=topv();if(o.aib)return;o.aib=1;draw();try{const no=o.it.filter(e=>e.no),L=aiLines((await aiAsk('text',{live:()=>S.stk.includes(o),text:no.map(e=>e.n+(e.gs?'':' '+e.g+' g')).join('\n')})).t);if(L.length)o.it=[...o.it.filter(e=>!e.no||L.length<no.length||!no.includes(e)),...L];o.err=!L.length?'No match found. Tap a food to choose it.':L.length<no.length?'Some foods were not matched. Tap them to choose, or swipe to remove.':''}catch(e){o.err=err(e)}o.aib=0;if(topv()==o)draw()},
 chkok(){const o=topv(),it=o.it.filter(e=>!e.no&&e.g>0);if(!it.length)return;S.stk.pop();if(o.to){let p=topv();if(p?.v=='add')S.stk.pop();if(topv()?.v=='recp')S.stk.pop();const L=itAt();for(const e of it){const{gs,q0,...q}=e;L.push(q)}return draw()}
  const p=topv(),R=it.map(({gs,q0,us,br,l,no,t,pl,...e})=>({...clone(e),m:o.m,v:Array.from({length:8},(_,i)=>e.v[i]??null)}));ADPIC.delete(o.im);if(p?.v=='add'&&p.rep!=null)return adSwap(p,R);const T=R.map(e=>foodLog(o.k,e).t),kc=sumBy(it,e=>adKc(e.v,e.g));if(p?.v=='add'){p.n=(p.n||0)+it.length;p.kc=(p.kc||0)+kc;p.q='';p.sf=''}hap('success');draw();toast(`Added ${pl(it.length,'food')}, ${nb(kc)} kcal`,()=>{adUnlog(o.k,T);if(p?.v=='add'){p.n-=it.length;p.kc-=kc}})},
 chksave(){const o=topv();push('mealed',{d:{id:'',n:'',it:o.it.filter(e=>!e.no).map(mlItem)}})},
 chkmenu(_,el){const o=topv();return menu(el,[['Edit saved meal',()=>A.mealopen(o.sav),{ic:'pencil'}],['Delete',()=>{pop();A.mealdel(o.sav)},{x:1}]])}});

// ---------- vlastní potravina ----------
const ownBlank=()=>({id:'',n:'',br:'',bc:'',per:'g',pg:null,kj:0,v:Array(8).fill(null),us:[],bad:[]}),ownDraft=x=>({...ownBlank(),id:x.id?.[0]=='m'?x.id:'',n:x.n,br:x.br||'',bc:x.bc||'',per:x.l?'ml':'g',v:Array.from({length:8},(_,i)=>x.v[i]??null),us:clone(x.us||[]).filter(u=>u[0]!='ml')});
const OWNO=[[0,'Energy'],[3,'Fat'],[6,'of which saturated'],[2,'Carbs'],[5,'of which sugar'],[4,'Fibre'],[1,'Protein'],[7,'Salt']];
/** Kontrola konceptu: dopočtené kcal, hláška o neshodě. */
const ownCalc=d=>{const m=d.v.slice(1,4).some(x=>x!=null)?r(kcalOf(d.v)):null,k=d.v[0]==null?null:d.kj?d.v[0]/4.184:d.v[0];let w='';if(k!=null&&d.v.slice(1,4).every(x=>x!=null)&&Math.abs(m-k)>Math.max(12,k*.15))w=`Protein, carbs and fat give ${nb(m)} kcal, energy says ${nb(k)}.`;else if(d.per!='por'&&d.v.slice(1,5).reduce((a,x)=>a+(x||0),0)>101)w='More than 100 g of nutrients in 100 g.';else if(d.v[6]>d.v[3]&&d.v[3]!=null)w='Saturated fat is higher than fat.';else if(d.v[5]>d.v[2]&&d.v[2]!=null)w='Sugar is higher than carbs.';return{ph:m==null?'':d.kj?r(m*4.184):m,w,k:k??m}};
const ownLb=t=>`<label class="row ad-lb"><span>${t}</span><input type="file" accept="image/*" data-file="adlabel"></label>`;
Z.own=o=>{const d=o.d,c=ownCalc(d),P=p=>adPath('d.'+p);
 return head(d.id?'Edit food':o.scan?'Add this product':o.cp?d.bc?'Edit product':'My copy':'New food',{x:1,r:hb('','ownsave','','Save',{st:1})})
 +(d.img&&ADIMG?`<img class="ad-im" src="${ADIMG}" alt="Label">`:'')+(o.smp?note('Sample label, the app reads your photo.'):'')+(d.none?note('The label could not be read. Try again closer, or type it.'):d.bad.length?note('Check the marked values.'):'')
 +(o.scan?`<p class="note">${o.e?E(o.e)+' ':''}${o.scan==2?'Known product, only the values are missing.':'This code is not in the database yet.'} The next scan will find what you save here.</p>`+card(`<div class="row"><span class="rt"><span>Barcode</span></span><b>${E(d.bc)}</b></div>${ownLb('Fill from the label')}<button class="row" data-a="adlink">Use a food I already have</button>`):'')
 +text(P('n'),d.n,'Name',{c:'ttl',id:'ownn'})
 +card(`<label class="row fld"><span class="rt"><span>Brand</span></span><input class="ad-tx" data-p="${P('br')}" value="${E(d.br)}" placeholder="Optional" autocomplete="off" enterkeyhint="done"></label>`+pick('Values are for',P('per'),d.per,[['g','100 g'],['ml','100 ml'],['por','One portion']])+(d.per=='por'?field('Portion weighs',P('pg'),d.pg,'g'):'')
 +OWNO.map(([i,n])=>`<label class="row fld ${i==6||i==5?'ad-sb':''} ${d.bad.includes(i)?'ad-bad':''}"><span class="rt"><span>${n}${d.bad.includes(i)?' <small>check</small>':''}</span></span><input class="num" id="ownv${i}" inputmode="decimal" enterkeyhint="done" data-p="${P('v.'+i)}" data-n data-on="ownv" data-i="${i}" placeholder="${i?'–':c.ph||'–'}" value="${f(d.v[i])}" aria-label="${n}" autocomplete="off">${i?'<small class="u ad-uu">g</small>':`<button class="ad-kj" data-a="ownkj" aria-label="${d.kj?'kJ':'kcal'}, change unit">${d.kj?'kJ':'kcal'}</button>`}</label>`).join(''))
 +`<p class="note ad-wn" id="ownw">${E(c.w)}</p>`
 +(o.scan?card(field('Serving',P('sv'),d.sv??d.us.find(u=>u[0]=='serving')?.[1],d.per=='ml'?'ml':'g',{ph:'–'})):'')
 +sec('Units','Add','ownunit')+(d.us.length?card(d.us.map((u,i)=>`<div class="row ad-un"><input class="ad-tx" data-p="${P('us.'+i+'.0')}" value="${E(u[0])}" placeholder="piece, slice, scoop" aria-label="Unit name" autocomplete="off"><input class="num" inputmode="decimal" data-p="${P('us.'+i+'.1')}" data-n value="${f(u[1])}" placeholder="–" aria-label="Grams"><small class="u">g</small><button class="hit" data-a="ownunx" data-i="${i}" aria-label="Remove unit">${ic('xmark',16)}</button></div>`).join('')):'')
 +(o.scan?'':sec('Barcode')+card(`<div class="row"><input class="ad-tx ad-bc" inputmode="numeric" data-p="${P('bc')}" value="${E(d.bc)}" placeholder="None" aria-label="Barcode" autocomplete="off">${NV?`<button class="hit" data-a="ownscan" aria-label="Scan">${ic('barcode',20)}</button>`:''}</div>${ownLb(d.img?'Scan the label again':'Fill from the label')}`))
 +(d.id?btn('Delete food','owndel',d.id,'line x'):'')};
ON.ownv=t=>{const d=topv().d,i=+t.dataset.i;if(d.bad.includes(i)){d.bad=d.bad.filter(x=>x!=i);const l=t.closest('.ad-bad');l?.classList.remove('ad-bad');l?.querySelector('.rt small')?.remove()}const c=ownCalc(d);$('ownv0').placeholder=c.ph||'–';$('ownw').textContent=c.w};
Object.assign(A,{
 ownnew(q){const o=topv(),a=o?.v=='add';push('own',{d:{...ownBlank(),n:q&&/[a-z]/i.test(q)?q[0].toUpperCase()+q.slice(1):''},m:a?o.m:0,k:a?o.k:dk(),to:a?o.to||'':'',log:a?1:0})},
 ownkj(){const d=topv().d;d.kj=d.kj?0:1;if(d.v[0]!=null)d.v[0]=d.kj?r(d.v[0]*4.184):r(d.v[0]/4.184);draw()},
 ownunit(){topv().d.us.push(['',null]);draw();$('sheet').querySelector('.ad-un:last-child input')?.focus()},ownunx(i){topv().d.us.splice(i,1);draw()},
 async ownscan(){const o=topv();try{const c=await nat('scan');if(c){o.d.bc=c;draw()}}catch(e){toast(err(e))}},
 ownsave(){const o=topv(),d=o.d,c=ownCalc(d);if(!d.n.trim()){$('ownn').focus();return toast('Give it a name')}if(c.k==null){$('ownv0').focus();return toast('Energy or macros are missing')}if(d.per=='por'&&!(d.pg>0))return toast('How much does one portion weigh?');if(o.scan&&d.sv!==undefined){d.us=d.us.filter(u=>u[0]!='serving');if(d.sv>0)d.us.unshift(['serving',+d.sv])}
  const k=d.per=='por'?100/d.pg:1,rd=(x,n)=>x==null?null:+(x*k).toFixed(n),us=d.us.filter(u=>String(u[0]).trim()&&u[1]>0).map(u=>[String(u[0]).trim(),+u[1]]);if(d.per=='por'&&!us.some(u=>Math.abs(u[1]-d.pg)<.5))us.unshift(['portion',+d.pg]);
  const x={id:d.id||'m:'+uid(),n:d.n.trim(),v:[rd(c.k,1),...[1,2,3,4,5,6].map(i=>rd(d.v[i],2)),rd(d.v[7],3)],us,...(us.length?{u:us[0]}:{}),...(d.bc?{bc:String(d.bc).replace(/\D/g,'')}:{}),...(d.br.trim()?{br:d.br.trim()}:{}),...(d.per=='ml'?{l:1}:{})};
  const i=S.foods.findIndex(q=>q.id==x.id);i<0?S.foods.push(x):S.foods[i]=x;MEM.clear();if(i>=0)fdSync(x.id);if(x.bc){delete S.bcl[x.bc];for(const c of fdCodes(x.bc))if(S.fav['p:'+c]){delete S.fav['p:'+c];S.fav[x.id]=1}}ADIMG='';S.stk.pop();if(x.bc){const C=fdCodes(x.bc);for(const s of S.scans)if(C.includes(s.c))Object.assign(s,{n:x.n,br:x.br||''})}const p=topv(),y=foodById(x.id);
  if(p?.v=='por'&&(o.cp||p.x.id==x.id)){Object.assign(p.x,{id:y.id,n:y.n,br:y.br,en:'',v:[...y.v],us:y.us,l:y.l,src:y.src});if(p.un>=y.us.length){p.a=f(p.g,1);p.un=-1}draw();return toast('Saved')}
  if(p?.v=='add'&&(p.to=='one'||p.to=='link'))return adTake(p,y,adG(y));if(o.log)return push('por',adPor(y,{m:o.m,k:o.k,to:o.to||''}));draw();toast('Saved '+x.n)},
 owndel(i){const j=S.foods.findIndex(x=>x.id==i),x=S.foods.splice(j,1)[0],fv=S.fav[i];delete S.fav[i];S.stk.pop();if(topv()?.v=='por'&&topv().x.id==i&&topv().ed==null)S.stk.pop();draw();toast('Deleted '+x.n,()=>{S.foods.splice(j,0,x);if(fv)S.fav[i]=1})}});

// ---------- recepty ----------
const rcVal=d=>{const x=fdRec({...d,id:d.id||'r:new',por:d.por||1});return{x,p:x.u?x.v.map(q=>q==null?null:q*x.u[1]/100):[0]}},rcSum=d=>{if(!d.it.length)return'<small>Add the ingredients as they go into the pot.</small>';const{x,p}=rcVal(d);return`<div class="fx ad-k"><span class="n28">${nb(p[0])}</span><span class="dim g1">kcal a portion</span><small>${nb(x.v[0])} per 100 g</small></div><div class="ad-m">${[['Protein',1],['Carbs',2],['Fat',3]].map(([n,i])=>`<div><span><small>${n}</small><b>${p[i]==null?'–':f(p[i],p[i]<10?1:0)+' g'}</b></span></div>`).join('')}</div>`};
Z.rec=()=>head('Recipes',{r:hb('plus','recplus','','New recipe')})+(S.rec.length?card(S.rec.map((q,i)=>{const{x,p}=rcVal(q);return row(q.n,{s:`${pl(q.por||1,'portion')}, ${pl(q.it.length,'ingredient')}`,v:nb(p[0]),vs:'kcal',a:'recopen',i:q.id,lp:'rechold',sw:'recdel',r:`<button class="ad-p" data-a="reclog" data-i="${q.id}" aria-label="Log a portion of ${E(q.n)}">${ADP}</button>`})}).join(''),'ad-rc'):empty('No recipes yet','New recipe','recplus'));
Z.reced=o=>{const d=o.d,P=p=>adPath('d.'+p),W=sumBy(d.it,x=>x.g),one=(d.y||W)/(d.por||1);
 return head(d.id?'Recipe':'New recipe',{x:1,r:(d.id?hb('ellipsis','recmenu','','More'):'')+hb('','recsave','','Save',{st:1})})+text(P('n'),d.n,'Name',{c:'ttl',id:'recn'})+`<div class="ad-w" id="recs">${rcSum(d)}</div>`
 +(d.it.length?`<section class="card ad-l">${itRows(d.it,P('it'))}</section>`:'')+adEnd([['chkadd','Add ingredient'],['recpaste','Paste a list']])
 +card(field('Portions',P('por'),d.por,'',{ph:'1',on:'recl'})+field('Finished weight',P('y'),d.y,'g',{ph:f(W,0)||'–',on:'recl',s:'Weigh it after cooking. Empty means nothing evaporates.'})+`<div class="row"><span class="rt"><span>One portion</span></span><b id="recp1">${one?nb(one)+' g':'–'}</b></div>`)
 +area(P('note'),d.note,'Note',2)+(d.id&&d.it.length?btn('Log a portion','reclog2','','line'):'')};
ON.recl=()=>{const d=topv().d,W=sumBy(d.it,x=>x.g),q=(d.y||W)/(d.por||1);$('recs').innerHTML=rcSum(d);$('recp1').textContent=q?nb(q)+' g':'–';$(pid(adPath('d.y'))).placeholder=f(W,0)||'–'};ON.itlive=o=>{if(o?.v=='reced')ON.recl()};
/** Obsahuje potravina i (i přes jiné recepty) recept id? */
const recHas=(i,id,z=[])=>i==id||!z.includes(i)&&!!S.rec.find(x=>x.id==i)?.it.some(e=>recHas(e.id,id,[...z,i]));
/** Uloží rozepsaný recept, vrátí ho, nebo null. Surovina, která by recept vracela do sebe, zůstane jen jako hodnoty. */
const recPut=()=>{const d=topv().d;if(!d.it.some(e=>!e.no)){toast('Add an ingredient first');return null}if(!d.n.trim()){$('recn').focus();toast('Give it a name');return null}const q={id:d.id||'r:'+uid(),n:d.n.trim(),it:d.it.filter(e=>!e.no).map(({gs,q0,no,br,l,m,...e})=>{if(d.id&&recHas(e.id,d.id))delete e.id;return e}),y:d.y||0,por:d.por||1,note:d.note||''},i=S.rec.findIndex(x=>x.id==q.id);i<0?S.rec.push(q):S.rec[i]=q;MEM.clear();if(i>=0)fdSync(q.id);return q};
/** Změněná vlastní potravina nebo recept: nové hodnoty dostanou uložená jídla, šablony, opakování, recepty a nesnědený plán. Snědené se nemění. */
const fdSync=(id,seen=new Set())=>{if(seen.has(id))return;seen.add(id);MEM.clear();const x=foodById(id);if(!x)return;const put=L=>{let n=0;for(const e of L||[])if(e.id==id){e.v=[...x.v];n=1}return n};for(const q of[...S.sav,...S.tpl,...S.rep])put(q.it);const t=tk();for(const k in S.log)if(k>=t)put(S.log[k].filter(e=>e.pl));for(const q of S.rec)if(q.id!=id&&put(q.it))fdSync(q.id,seen);MEM.clear()};
/** Den a jídlo, do kterých se zapisuje z nejbližšího hledání, jinak dnešek. */
const adWhere=()=>{const a=S.stk.findLast(x=>x.v=='add');return{m:a?.m??(typeof nowSec=='function'?nowSec():0),k:a?.k||dk()}};
Object.assign(A,{
 recplus(_,el){return menu(el,[['New recipe',()=>A.recnew(),{ic:'plus'}],['From a pasted list',()=>push('recp',{}),{ic:'note.text'}],['From a built-in dish',()=>push('recd',{}),{ic:'book'}]])},
 recnew(){push('reced',{d:{id:'',n:'',it:[],por:1,y:0,note:''}});if(!NV)$('recn')?.focus()},recopen(i){const q=S.rec.find(x=>x.id==i);if(q)push('reced',{d:clone({note:'',y:0,por:1,...q})})},
 rechold(i,el){return menu(el,[['Log a portion',()=>A.reclog(i),{ic:'plus'}],['Edit',()=>A.recopen(i),{ic:'pencil'}],['Duplicate',()=>A.recdup(i),{ic:'doc.on.doc'}],['Delete',()=>A.recdel(i),{x:1}]])},
 recmenu(_,el){const d=topv().d;return menu(el,[['Log a portion',()=>A.reclog2(),{ic:'plus'}],['Duplicate',()=>{const q=recPut();if(q)A.recdup(q.id)},{ic:'doc.on.doc'}],['Delete',()=>{S.stk.pop();A.recdel(d.id)},{x:1}]])},
 recdup(i){const q=S.rec.find(x=>x.id==i);S.rec.push({...clone(q),id:'r:'+uid(),n:q.n+' copy'});if(topv()?.v=='reced')S.stk.pop();draw();toast('Duplicated')},
 recdel(i){const j=S.rec.findIndex(x=>x.id==i),q=S.rec.splice(j,1)[0];if(topv()?.v=='por'&&topv().x.id==i&&topv().ed==null)S.stk.pop();draw();toast('Deleted '+q.n,()=>S.rec.splice(j,0,q))},
 reclog(i){const x=foodById(i);if(x)push('por',adPor(x,adWhere()))},reclog2(){const q=recPut();if(!q)return;S.stk.pop();push('por',adPor(foodById(q.id),{...adWhere(),g:foodById(q.id).u?.[1]}))},
 recsave(){const o=topv(),q=recPut();if(!q)return;S.stk.pop();const p=topv(),x=foodById(q.id);if(p?.v=='por'&&(o.cp||p.x.id==q.id)){Object.assign(p.x,{id:x.id,n:x.n,en:'',v:[...x.v],us:x.us,src:x.src});if(p.un>=0)p.un=-1,p.a=f(p.g,1)}draw();toast('Saved '+q.n)},
 recpaste(){push('recp',{to:1})},recread(){const o=topv(),it=foodSay(o.t||'');if(!it.length)return toast('Nothing to read');if(o.to)return push('chk',{to:'it',src:'text',it});S.stk.pop();push('reced',{d:{id:'',n:'',it,por:1,y:0,note:''}})},
 recdish(i){S.stk.pop();return A.poradapt(i)}});
Z.recp=()=>{const o=topv();return head('Paste a list',{x:1,r:hb('','recread','','Read',{st:1})})+area(adPath('t'),o.t||'','500 g hovězí\n2 cibule\n3 lžíce oleje',12)+note('One ingredient on a line. Czech and English work.')};
const recdL=q=>{const L=q?fsearch(q,{f:'d',limit:40}):FDB.D.filter(d=>d.kind=='d').slice(0,30).map(d=>foodById(d.id));return L.length?card(L.map(x=>row(x.n,{s:E(x.en),a:'recdish',i:x.id})).join('')):'<p class="empty">Nothing matches</p>'};
Z.recd=o=>{if(!FDB.ok)dbReady().then(()=>topv()==o&&draw());return head('Built-in dishes')+`<div class="ad-f">${ic('magnifyingglass',18)}<input data-on="recd" value="${E(o.q||'')}" placeholder="Search dishes" aria-label="Search dishes" autocomplete="off" autocorrect="off"></div><div id="recdl">${recdL(o.q)}</div>`};
ON.recd=t=>{topv().q=t.value;$('recdl').innerHTML=recdL(t.value.trim())};

// ---------- uložená jídla ----------
/** Uloží rozepsané jídlo, vrátí ho, nebo null. */
const mealPut=()=>{const d=topv().d;if(!d.it.some(e=>!e.no)){toast('Add a food first');return null}if(!d.n.trim()){$('mln').focus();toast('Give it a name');return null}const q={id:d.id||uid(),n:d.n.trim(),it:d.it.filter(e=>!e.no).map(mlItem)},i=S.sav.findIndex(x=>x.id==q.id);i<0?S.sav.push(q):S.sav[i]=q;MEM.clear();return q};
const mlItem=({gs,q0,us,br,l,m,t,pl,no,...e})=>clone(e);
Z.meals=()=>head('Saved meals',{r:hb('plus','mealnew','','New meal')})+(S.sav.length?card(S.sav.map(q=>{const t=tot(q.it);return row(q.n,{s:E(q.it.map(e=>e.n.split(',')[0]).join(', ')),v:nb(t[0]),vs:'kcal',a:'mealopen',i:q.id,lp:'mealhold',sw:'mealdel',r:`<button class="ad-p" data-a="meallog" data-i="${q.id}" aria-label="Log ${E(q.n)}">${ADP}</button>`})}).join(''),'ad-rc'):empty('No saved meals yet','New saved meal','mealnew'));
Z.mealed=o=>{const d=o.d;return head(d.id?'Saved meal':'New saved meal',{x:1,r:(d.id?hb('ellipsis','mealmenu','','More'):'')+hb('','mealsave','','Save',{st:1})})+text(adPath('d.n'),d.n,'Name',{c:'ttl',id:'mln'})+(d.it.length?`<section class="card ad-l">${itRows(d.it,adPath('d.it'))}</section>`:'')+adEnd([['chkadd','Add food']])+(d.it.length?`<p class="ad-tt" id="its">${itSum(d.it)}</p>`:'')};
Object.assign(A,{
 mealnew(){push('mealed',{d:{id:'',n:'',it:[]}});if(!NV)$('mln')?.focus()},mealopen(i){const q=S.sav.find(x=>x.id==i);if(q)push('mealed',{d:clone(q)})},
 mealsave(){const q=mealPut();if(!q)return;S.stk.pop();const p=topv();if(p?.v=='chk'&&p.sav==q.id){p.it=clone(q.it);p.ti=q.n}draw();toast('Saved '+q.n)},
 mealdel(i){const j=S.sav.findIndex(x=>x.id==i),q=S.sav.splice(j,1)[0];draw();toast('Deleted '+q.n,()=>S.sav.splice(j,0,q))},
 meallog(i){const q=S.sav.find(x=>x.id==i),{m,k}=adWhere(),T=q.it.map(({pl,t,...e})=>foodLog(k,{...clone(e),m}).t);hap('success');const a=S.stk.findLast(x=>x.v=='add');if(a){a.n=(a.n||0)+1;a.kc=(a.kc||0)+tot(q.it)[0]}draw();toast(`Added ${q.n} to ${adSec(m).toLowerCase()}`,()=>{adUnlog(k,T);if(a){a.n--;a.kc-=tot(q.it)[0]}})},
 mealhold(i,el){return menu(el,[['Log all',()=>A.meallog(i),{ic:'plus'}],['Edit',()=>A.mealopen(i),{ic:'pencil'}],['Delete',()=>A.mealdel(i),{x:1}]])},
 mealmenu(_,el){const d=topv().d;return menu(el,[['Log all',()=>{const q=mealPut();if(q)A.meallog(q.id)},{ic:'plus'}],['Delete',()=>{S.stk.pop();A.mealdel(d.id)},{x:1}]])}});
