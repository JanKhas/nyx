'use strict';
// Forma, jen náhled v prohlížeči: spodní lišta, panel pauzy a ukázka widgetů. Sklo je v style.css, bez lomu, aby vypadalo stejně ve všech prohlížečích. V aplikaci lišty kreslí iOS (App/Chrome.swift).
const NAV=[['Food','fork.knife'],['Workout','dumbbell'],['Progress','chart.bar'],['About me','person']];
if(!NV){
 // Tlačítka vzniknou jednou, jinak by překreslení uprostřed klepnutí nebo zmenšování lišty bliklo.
 $('nav').innerHTML=NAV.map(([t,i],k)=>`<button data-a="tab" data-i="${k}">${ic(i,23)}<span>${t}</span></button>`).join('');
 let y0=0;AFTER.push(()=>{[...$('nav').children].forEach((b,k)=>b.classList.toggle('on',k==S.tab));const e=$(topv()?'sheet':'view');y0=e.scrollTop;if(y0<30)$('phone').classList.remove('min');e.classList.toggle('sc',y0>8)});
 // Panel pauzy a běžícího tréninku, v aplikaci ho kreslí iOS (UITabAccessory).
 let was='';TICK.push(()=>{const R=$('rest'),l=Math.ceil((S.end-Date.now())/1e3),k=l>0?'r':S.act&&S.tab!=1?'w':'';if(k!=was){was=k;R.hidden=!k;R.innerHTML=k=='r'?'<b id="left"></b><button data-a="rm15" aria-label="Subtract 15 seconds">−15</button><button data-a="rp15" aria-label="Add 15 seconds">+15</button><button data-a="skip"><b>Skip</b></button>':k?`<button data-a="tab" data-i="1" class="rw1">${ic('dumbbell',18)}<b>${E(S.act.name)}</b><span id="left"></span></button>`:''}
  $('phone').dataset.acc=k;if(k)$('left').textContent=k=='r'?hms(l):hms(((S.act.pause||Date.now())-S.act.start-S.act.off)/1e3)});
 // Lišta se při posunu dolů zmenší, nahoru nebo klepnutím roztáhne. Klepnutí se chytá na window, dřív než akce v core.js, jinak by zároveň přepnulo záložku a zavřelo otevřenou vrstvu.
 addEventListener('click',e=>{if(e.target.closest?.('#nav')&&$('phone').classList.contains('min')){e.stopPropagation();e.preventDefault();$('phone').classList.remove('min')}},true);
 for(const el of[$('view'),$('sheet')])el.addEventListener('scroll',()=>{const m=el.scrollHeight-el.clientHeight,y=clamp(el.scrollTop,0,m);if(Math.abs(y-y0)>6){$('phone').classList.toggle('min',y>y0&&y>30&&m>60);y0=y}el.classList.toggle('sc',y>8)})}
