// Zbytek čárových kódů (Open Food Facts, ODbL): stovky tisíc výrobků v 256 souborech web/ean/00.js až ff.js, soubor = číslo kódu modulo 256.
// Při startu se nenačítá nic, jeden sken přečte jeden soubor (asi 140 kB) a zase ho pustí. Data vyrábí data/build_products.py.
// Ven: eanFind(kód) -> Promise záznamu jako z byCode(), nebo null. Výrobek, u kterého známe jen jméno, má bare:1 a v = samé null.
// Pořadí při skenu: byCode(c), pak eanFind(c), a teprve když nic nebo bare, internet.
const eanShard=c=>(Number(c)%256).toString(16).padStart(2,'0');
/** Načtení souboru značkou script, takže funguje v aplikaci i z file://. Text se smaže hned po přečtení. */
const eanLoad=async s=>{if(!window.EAN?.[s])await fdTag('ean/'+s+'.js');const t=window.EAN?.[s]||'';if(window.EAN)delete window.EAN[s];return t};
async function eanFind(code){
 const C=fdCodes(code).filter(c=>c.length==8||c.length==13),T={};
 for(const c of C){const id='p:'+c;if(FDC.has(id))return FDC.get(id);const s=eanShard(c),t='\n'+(T[s]??=await eanLoad(s))+'\n',i=t.indexOf('\n'+c+'|');if(i<0)continue;
  const l=JSON.parse(JSON.stringify(t.slice(i+1,t.indexOf('\n',i+1)))), /* opravdová kopie: výřez by v paměti držel celý soubor */
   bare=l.split('|').length<13,x=fdMk('p',bare?l+'||||||||||':l);if(bare)x.bare=1;else FDC.set(id,x);return x}
 return null}
