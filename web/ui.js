'use strict';
// Forma, stavebnice obrazovek. Moduly skládají obrazovky z těchto funkcí, vlastní HTML a CSS jen když nic nesedí.

// ---------- ikony ----------
// Názvy jsou SF Symbols (v liště je kreslí iOS), tvary v obsahu jsou z Lucide (ISC).
const ICON={
 'plus':'<path d="M5 12h14"/> <path d="M12 5v14"/>',
 'minus':'<path d="M5 12h14"/>',
 'xmark':'<path d="M18 6 6 18"/> <path d="m6 6 12 12"/>',
 'chevron.left':'<path d="m15 18-6-6 6-6"/>',
 'chevron.right':'<path d="m9 18 6-6-6-6"/>',
 'chevron.down':'<path d="m6 9 6 6 6-6"/>',
 'chevron.up':'<path d="m18 15-6-6-6 6"/>',
 'ellipsis':'<circle cx="12" cy="12" r="1"/> <circle cx="19" cy="12" r="1"/> <circle cx="5" cy="12" r="1"/>',
 'pause.fill':'<rect x="14" y="3" width="5" height="18" rx="1"/> <rect x="5" y="3" width="5" height="18" rx="1"/>',
 'play.fill':'<path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"/>',
 'checkmark':'<path d="M20 6 9 17l-5-5"/>',
 'trash':'<path d="M10 11v6"/> <path d="M14 11v6"/> <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/> <path d="M3 6h18"/> <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
 'pencil':'<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/> <path d="m15 5 4 4"/>',
 'barcode':'<path d="M3 7V5a2 2 0 0 1 2-2h2"/> <path d="M17 3h2a2 2 0 0 1 2 2v2"/> <path d="M21 17v2a2 2 0 0 1-2 2h-2"/> <path d="M7 21H5a2 2 0 0 1-2-2v-2"/> <path d="M8 7v10"/> <path d="M12 7v10"/> <path d="M17 7v10"/>',
 'camera':'<path d="M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z"/> <circle cx="12" cy="13" r="3"/>',
 'magnifyingglass':'<path d="m21 21-4.34-4.34"/> <circle cx="11" cy="11" r="8"/>',
 'star':'<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.12 2.12 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.12 2.12 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.12 2.12 0 0 0 1.597-1.16z"/>',
 'star.fill':'<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.12 2.12 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.12 2.12 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.12 2.12 0 0 0 1.597-1.16z"/>',
 'timer':'<line x1="10" x2="14" y1="2" y2="2"/> <line x1="12" x2="15" y1="14" y2="11"/> <circle cx="12" cy="14" r="8"/>',
 'clock':'<circle cx="12" cy="12" r="10"/> <path d="M12 6v6l4 2"/>',
 'calendar':'<path d="M8 2v3"/> <path d="M16 2v3"/> <rect x="3" y="3" width="18" height="18" rx="2"/> <path d="M3 9h18"/> <path d="M8 13h.01"/> <path d="M12 13h.01"/> <path d="M16 13h.01"/> <path d="M8 17h.01"/> <path d="M12 17h.01"/> <path d="M16 17h.01"/>',
 'line.3.horizontal':'<circle cx="9" cy="12" r="1"/> <circle cx="9" cy="5" r="1"/> <circle cx="9" cy="19" r="1"/> <circle cx="15" cy="12" r="1"/> <circle cx="15" cy="5" r="1"/> <circle cx="15" cy="19" r="1"/>',
 'drop':'<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5S5 13 5 15a7 7 0 0 0 7 7"/>',
 'pill':'<path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/> <path d="m8.5 8.5 7 7"/>',
 'flame':'<path d="M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4"/>',
 'note.text':'<path d="M13.4 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.4"/> <path d="M2 6h4"/> <path d="M2 10h4"/> <path d="M2 14h4"/> <path d="M2 18h4"/> <path d="M21.378 5.626a1 1 0 1 0-3.004-3.004l-5.01 5.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z"/>',
 'doc.on.doc':'<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/> <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
 'link':'<path d="M9 17H7A5 5 0 0 1 7 7h2"/> <path d="M15 7h2a5 5 0 1 1 0 10h-2"/> <line x1="8" x2="16" y1="12" y2="12"/>',
 'chart.bar':'<path d="M5 21v-6"/> <path d="M12 21V3"/> <path d="M19 21V9"/>',
 'chart.xyaxis.line':'<path d="M3 3v16a2 2 0 0 0 2 2h16"/> <path d="m19 9-5 5-4-4-3 3"/>',
 'gearshape':'<path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"/> <circle cx="12" cy="12" r="3"/>',
 'scalemass':'<circle cx="12" cy="5" r="3"/> <path d="M6.5 8a2 2 0 0 0-1.905 1.46L2.1 18.5A2 2 0 0 0 4 21h16a2 2 0 0 0 1.925-2.54L19.4 9.5A2 2 0 0 0 17.48 8Z"/>',
 'photo':'<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/> <circle cx="9" cy="9" r="2"/> <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
 'text.viewfinder':'<path d="M3 7V5a2 2 0 0 1 2-2h2"/> <path d="M17 3h2a2 2 0 0 1 2 2v2"/> <path d="M21 17v2a2 2 0 0 1-2 2h-2"/> <path d="M7 21H5a2 2 0 0 1-2-2v-2"/> <path d="M7 8h8"/> <path d="M7 12h10"/> <path d="M7 16h6"/>',
 'moon':'<path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"/>',
 'arrow.counterclockwise':'<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/> <path d="M3 3v5h5"/>',
 'square.and.arrow.up':'<path d="M12 2v13"/> <path d="m16 6-4-4-4 4"/> <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/>',
 'square.and.arrow.down':'<path d="M12 15V3"/> <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/> <path d="m7 10 5 5 5-5"/>',
 'fork.knife':'<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/> <path d="M7 2v20"/> <path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2zm0 0v7"/>',
 'dumbbell':'<path d="M17.596 12.768a2 2 0 1 0 2.829-2.829l-1.768-1.767a2 2 0 0 0 2.828-2.829l-2.828-2.828a2 2 0 0 0-2.829 2.828l-1.767-1.768a2 2 0 1 0-2.829 2.829z"/> <path d="m2.5 21.5 1.4-1.4"/> <path d="m20.1 3.9 1.4-1.4"/> <path d="M5.343 21.485a2 2 0 1 0 2.829-2.828l1.767 1.768a2 2 0 1 0 2.829-2.829l-6.364-6.364a2 2 0 1 0-2.829 2.829l1.768 1.767a2 2 0 0 0-2.828 2.829z"/> <path d="m9.6 14.4 4.8-4.8"/>',
 'person':'<circle cx="12" cy="8" r="5"/> <path d="M20 21a8 8 0 0 0-16 0"/>',
 'folder':'<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
 'list.bullet':'<path d="M3 5h.01"/> <path d="M3 12h.01"/> <path d="M3 19h.01"/> <path d="M8 5h13"/> <path d="M8 12h13"/> <path d="M8 19h13"/>',
 'arrow.up.arrow.down':'<path d="m21 16-4 4-4-4"/> <path d="M17 20V4"/> <path d="m3 8 4-4 4 4"/> <path d="M7 4v16"/>',
 'arrow.left.arrow.right':'<path d="M8 3 4 7l4 4"/> <path d="M4 7h16"/> <path d="m16 21 4-4-4-4"/> <path d="M20 17H4"/>',
 'slider.horizontal.3':'<path d="M10 5H3"/> <path d="M12 19H3"/> <path d="M14 3v4"/> <path d="M16 17v4"/> <path d="M21 12h-9"/> <path d="M21 19h-5"/> <path d="M21 5h-7"/> <path d="M8 10v4"/> <path d="M8 12H3"/>',
 'bell':'<path d="M10.268 21a2 2 0 0 0 3.464 0"/> <path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>',
 'figure.walk':'<path d="M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0"/> <path d="M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0"/> <path d="M16 17h4"/> <path d="M4 13h4"/>',
 'trophy':'<path d="M10 14.66V17a1 1 0 0 1-1 1 2 2 0 0 0-2 2v2"/> <path d="M14 14.66V17a1 1 0 0 0 1 1 2 2 0 0 1 2 2v2"/> <path d="M17.916 10H19.5A2.5 2.5 0 0 0 22 7.5V5a1 1 0 0 0-1-1h-3"/> <path d="M4 22h16"/> <path d="M6 9a6 6 0 0 0 12 0V3a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1z"/> <path d="M6.084 10H4.5A2.5 2.5 0 0 1 2 7.5V5a1 1 0 0 1 1-1h3"/>',
 'ruler':'<path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z"/> <path d="m14.5 12.5 2-2"/> <path d="m11.5 9.5 2-2"/> <path d="m8.5 6.5 2-2"/> <path d="m17.5 15.5 2-2"/>',
 'book':'<path d="M12 5v16"/> <path d="M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z"/>',
 'cart':'<path d="m2.05 2.05 1.099-.028a1 1 0 0 1 1.008.815l2.69 14.347A1 1 0 0 0 7.83 18H18"/> <path d="M4.563 5h16.435a1 1 0 0 1 .981 1.204l-1.026 6.226A2 2 0 0 1 18.962 14H6.25"/> <circle cx="18" cy="20" r="2"/> <circle cx="8" cy="20" r="2"/>',
 'sparkles':'<path d="M3 7V5a2 2 0 0 1 2-2h2"/> <path d="M17 3h2a2 2 0 0 1 2 2v2"/> <path d="M21 17v2a2 2 0 0 1-2 2h-2"/> <path d="M7 21H5a2 2 0 0 1-2-2v-2"/> <circle cx="12" cy="12" r="1"/> <path d="M18.944 12.33a1 1 0 0 0 0-.66 7.5 7.5 0 0 0-13.888 0 1 1 0 0 0 0 .66 7.5 7.5 0 0 0 13.888 0"/>',
 'info.circle':'<circle cx="12" cy="12" r="10"/> <path d="M12 16v-4"/> <path d="M12 8h.01"/>',
 'plusminus':'<path d="M12 3v14"/> <path d="M5 10h14"/> <path d="M5 21h14"/>',
 'percent':'<line x1="19" x2="5" y1="5" y2="19"/> <circle cx="6.5" cy="6.5" r="2.5"/> <circle cx="17.5" cy="17.5" r="2.5"/>',
 'target':'<circle cx="12" cy="12" r="10"/> <circle cx="12" cy="12" r="6"/> <circle cx="12" cy="12" r="2"/>',
 'bolt':'<path d="M15.914 4a1.5 1.5 0 0 0-2.474-1.561l-9 9A1.5 1.5 0 0 0 5.5 14h4.002a.5.5 0 0 1 .471.666L8.086 20a1.5 1.5 0 0 0 2.475 1.56l9-9A1.5 1.5 0 0 0 18.5 10h-3.997a.5.5 0 0 1-.472-.667z"/>',
 'keyboard':'<path d="M10 8h.01"/> <path d="M12 12h.01"/> <path d="M14 8h.01"/> <path d="M16 12h.01"/> <path d="M18 8h.01"/> <path d="M6 8h.01"/> <path d="M7 16h10"/> <path d="M8 12h.01"/> <rect width="20" height="16" x="2" y="4" rx="2"/>',
 'eye.slash':'<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.8 10.8 0 0 1-1.444 2.49"/> <path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/> <path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/> <path d="m2 2 20 20"/>',
 'circle.dashed':'<path d="M10.1 2.182a10 10 0 0 1 3.8 0"/> <path d="M13.9 21.818a10 10 0 0 1-3.8 0"/> <path d="M17.609 3.721a10 10 0 0 1 2.69 2.7"/> <path d="M2.182 13.9a10 10 0 0 1 0-3.8"/> <path d="M20.279 17.609a10 10 0 0 1-2.7 2.69"/> <path d="M21.818 10.1a10 10 0 0 1 0 3.8"/> <path d="M3.721 6.391a10 10 0 0 1 2.7-2.69"/> <path d="M6.391 20.279a10 10 0 0 1-2.69-2.7"/>',
 'equal':'<line x1="5" x2="19" y1="9" y2="9"/> <line x1="5" x2="19" y1="15" y2="15"/>',
 'arrow.up':'<path d="m5 12 7-7 7 7"/> <path d="M12 19V5"/>',
 'arrow.down':'<path d="M12 5v14"/> <path d="m19 12-7 7-7-7"/>',
 'arrow.right':'<path d="M5 12h14"/> <path d="m12 5 7 7-7 7"/>',
 'bookmark':'<path d="M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z"/>',
 'mic':'<path d="M12 19v3"/> <path d="M19 10v2a7 7 0 0 1-14 0v-2"/> <rect x="9" y="2" width="6" height="13" rx="3"/>',
 'repeat':'<path d="m17 2 4 4-4 4"/> <path d="M3 11v-1a4 4 0 0 1 4-4h14"/> <path d="m7 22-4-4 4-4"/> <path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
 'heart':'<path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"/>'
};
const ic=(n,s=20)=>`<svg class="i${n=='star.fill'||n.endsWith('.fill')?' fl':''}" viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true">${ICON[n]||''}</svg>`;

// ---------- hlavička ----------
/** Tlačítko do hlavičky: hb('plus','add',0,'Add food') nebo s textem hb('','rsave','','Save',{st:1}). st = zvýrazněné. */
const hb=(icon,a,i='',label='',o={})=>`<button class="hb${o.st?' st':''}" data-a="${a}" data-i="${E(i)}" ${icon?`data-ic="${icon}" aria-label="${E(label)}"`:''} ${o.off?'disabled':''}>${icon?ic(icon,20):E(label)}</button>`;
/** Hlavička obrazovky. V aplikaci ji kreslí iOS (viz chrome()), v náhledu tenhle HTML.
 *  o.l, o.r: tlačítka vlevo a vpravo; výchozí vlevo je zpět, o.x = křížek místo šipky, o.l='' = nic; o.k: 'big' velký nadpis v obsahu, 'live' běžící trénink; o.s podtitul. */
const head=(t,o={})=>{const l=o.l??(S.stk.length?hb(o.x?'xmark':'chevron.left','close','',o.x?'Close':'Back'):'');return`<header class="top ${o.k||''}" data-t="${E(t)}" data-s="${E(o.s||'')}" data-k="${o.k||''}"><div class="hl">${l}</div><div class="ht"><b>${E(t)}</b>${o.s?`<small>${E(o.s)}</small>`:''}</div><div class="hr">${o.r||''}</div></header>${o.k=='big'?`<h1 class="h1">${E(t)}</h1>`:''}`};
/** Přepínač. nat=1 jen hned pod hlavičkou záložky: v aplikaci se z něj stane systémový v liště. */
const seg=(items,sel,a='seg',nat=0)=>`<div class="seg ${nat?'nat':''}">${items.map((t,i)=>{const[k,n]=Array.isArray(t)?t:[i,t];const on=String(k)==String(sel);return`<button class="${on?'on':''}" data-a="${a}" data-i="${E(k)}" aria-pressed="${on}">${E(n)}</button>`}).join('')}</div>`;

// ---------- bloky ----------
const card=(h,c='')=>`<section class="card ${c}">${h}</section>`;
/** Nadpis oddílu s volitelným tlačítkem vpravo: sec('History','see all','hist'). l = popisek pro VoiceOver, u samotné ikony je výchozí nadpis. */
const sec=(t,b='',a='',i='',l=/^<svg[^]*<\/svg>$/.test(b)?t:'')=>`<div class="sec"><h2>${E(t)}</h2>${b?`<button data-a="${a}" data-i="${E(i)}"${l?` aria-label="${E(l)}"`:''}>${b}</button>`:''}</div>`;
const note=t=>`<p class="note">${t}</p>`;
const empty=(t,b='',a='',i='')=>`<div class="empty"><p>${E(t)}</p>${b?`<button class="pill" data-a="${a}" data-i="${E(i)}">${E(b)}</button>`:''}</div>`;
/** Řádek seznamu. t název (text), o: s podtitul (HTML), v hodnota vpravo (HTML), vs druhý řádek hodnoty, a/i akce, l obsah vlevo (HTML), r obsah vpravo mimo klepnutí (HTML), sw/lp akce přejetí a podržení, c třída, ch šipka. */
const row=(t,o={})=>{const T=o.a?'button':'div',d=`${o.a?`data-a="${o.a}" data-i="${E(o.i??'')}"`:''} ${o.lp?`data-lp="${o.lp}"`:''}`,b=`<${T} class="row ${o.c||''}" ${d}>${o.l||''}<span class="rt"><span>${o.h?t:E(t)}</span>${o.s?`<small>${o.s}</small>`:''}</span>${o.v!=null||o.vs?`<span class="rv"><b>${o.v??''}</b>${o.vs?`<small>${o.vs}</small>`:''}</span>`:''}${o.ch?ic('chevron.right',16):''}</${T}>`;
 return o.r||o.sw?`<div class="rw" ${o.sw?`data-sw="${o.sw}" data-i="${E(o.i??'')}"`:''}>${b}${o.r||''}</div>`:b};
/** Statistiky vedle sebe: [[popisek, hodnota, podtitul], ...]. */
const stats=(a,c='')=>`<div class="stats ${c}">${a.filter(Boolean).map(([n,v,s])=>`<div><small>${E(n)}</small><b>${v}</b>${s?`<small>${s}</small>`:''}</div>`).join('')}</div>`;
const btn=(t,a,i='',c='fill',x='')=>`<button class="${c}" data-a="${a}" data-i="${E(i)}" ${x}>${E(t)}</button>`;
const chips=(items,a,sel)=>`<div class="chips">${items.filter(Boolean).map(([k,t])=>`<button class="${sel!=null&&String(k)==String(sel)?'on':''}" data-a="${a}" data-i="${E(k)}">${E(t)}</button>`).join('')}</div>`;

// ---------- formulář ----------
const pid=p=>p.replace(/\./g,'-');
/** Číslo svázané se stavem: num('me.h',S.me.h,{ph:'–',w:64}). z = prázdné pole uloží 0, on = funkce z ON po každé změně, r = překreslit. */
const num=(p,v,o={})=>`<input class="num ${o.c||''}" ${o.w?`style="width:${o.w}px"`:''} id="${pid(p)}" data-p="${p}" data-n ${o.z?'data-z':''} ${o.on?`data-on="${o.on}"`:''} ${o.r?'data-r':''} ${o.ch?`data-ch="${o.ch}"`:''} inputmode="${o.int?'numeric':'decimal'}" enterkeyhint="done" aria-label="${E(o.l||'')}" placeholder="${E(o.ph??'–')}" value="${f(v,o.d??2)}" autocomplete="off">`;
/** Řádek s číslem a jednotkou. */
const field=(t,p,v,u='',o={})=>`<label class="row fld"><span class="rt"><span>${E(t)}</span>${o.s?`<small>${o.s}</small>`:''}</span>${num(p,o.keep0?v:v||null,{l:t,z:1,...o})}<small class="u">${E(u)}</small></label>`;
/** Řádek s výběrem: opts [[hodnota, text], ...]. n = číselná hodnota. Po změně se překreslí. */
const pick=(t,p,v,opts,o={})=>`<label class="row fld"><span class="rt"><span>${E(t)}</span>${o.s?`<small>${o.s}</small>`:''}</span><select id="${pid(p)}" data-p="${p}" ${o.n?'data-n':''} ${o.on?`data-on="${o.on}"`:''} data-r aria-label="${E(t)}">${opts.map(([k,n])=>`<option value="${E(k)}" ${String(k)==String(v)?'selected':''}>${E(n)}</option>`).join('')}</select>${ic('chevron.down',14)}</label>`;
/** Přepínač zapnuto/vypnuto, ukládá 1 a 0. */
const tog=(t,p,v,o={})=>`<label class="row fld"><span class="rt"><span>${E(t)}</span>${o.s?`<small>${o.s}</small>`:''}</span><input type="checkbox" class="sw" id="${pid(p)}" data-p="${p}" ${o.on?`data-on="${o.on}"`:''} data-r ${v?'checked':''}></label>`;
const text=(p,v,ph,o={})=>`<input class="full ${o.c||''}" id="${o.id||pid(p)}" data-p="${p}" ${o.on?`data-on="${o.on}"`:''} ${o.enter?`data-enter="${o.enter}"`:''} placeholder="${E(ph)}" aria-label="${E(ph)}" value="${E(v)}" autocomplete="off" enterkeyhint="done">`;
const area=(p,v,ph,rows=2)=>`<textarea id="${pid(p)}" data-p="${p}" rows="${rows}" placeholder="${E(ph)}" aria-label="${E(ph)}">${E(v)}</textarea>`;

// ---------- kresby z dat ----------
const bar=(p,o={})=>`<div class="bar ${o.c||''}"><i style="width:${clamp(p||0,0,1)*100}%"></i>${o.tick!=null?`<u style="left:${clamp(o.tick,0,1)*100}%"></u>`:''}</div>`;
const ring=(p,c='',k='')=>`<div class="ring ${k}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44"/>${p>0?`<circle class="v" cx="50" cy="50" r="44" pathLength="100" stroke-dasharray="${clamp(p,0,1)*100} 100"/>`:''}</svg><div>${c}</div></div>`;
/** Malá čára bez os. o.w,o.h rozměr, o.ref vodorovná čárkovaná hodnota, o.dot index zvýrazněného bodu (výchozí poslední). */
const spark=(v,o={})=>{const w=o.w||72,h=o.h||24,n=(v=v.map(x=>Number.isFinite(x)?x:null)).filter(x=>x!=null);if(n.length<2)return`<svg class="spark" width="${w}" height="${h}"></svg>`;const lo=Math.min(...n,...(o.ref!=null?[o.ref]:[])),hi=Math.max(...n,...(o.ref!=null?[o.ref]:[])),Y=y=>r((h-4-(hi>lo?(y-lo)/(hi-lo):.5)*(h-8))*10)/10,X=i=>r((3+i*(w-6)/(v.length-1))*10)/10,k=o.dot??v.length-1;
 return`<svg class="spark" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${o.ref!=null?`<path class="ref" d="M2 ${Y(o.ref)}H${w-2}"/>`:''}<polyline points="${v.map((y,i)=>y==null?'':X(i)+','+Y(y)).filter(Boolean).join(' ')}"/>${v[k]!=null?`<circle cx="${X(k)}" cy="${Y(v[k])}" r="2.6"/>`:''}</svg>`};
/** Sloupce: [[popisek, hodnota, třída], ...]. o.ref čárkovaná hodnota s popiskem o.rl, o.fm formát hodnoty nad sloupcem, o.h výška. */
const cols=(a,o={})=>{const mx=Math.max(1e-9,o.max||0,o.ref||0,...a.map(x=>x[1]||0)),h=o.h||96;return`<div class="cols" style="--h:${h}px">${o.ref?`<u style="bottom:${o.ref/mx*h+20}px"><small>${o.rl||''}</small></u>`:''}${a.map(([n,v,c])=>`<div class="${c||''}">${o.fm&&v?`<small>${o.fm(v)}</small>`:''}<i style="height:${Math.max(v?3:1,(v||0)/mx*h)}px"></i><small>${n}</small></div>`).join('')}</div>`};
/** Graf v čase s ukazatelem pod prstem: chart([[ts, hodnota], ...],{fm:v=>v+' kg'}). o.two druhá řada (tenčí), o.ref cíl. */
const CH={};let chn=0;
const chart=(pts,o={})=>{
 pts=pts.filter(p=>p[1]!=null&&!Number.isNaN(p[1]));if(pts.length<2)return`<p class="note">${o.none||'The chart appears after your second entry.'}</p>`;
 const w=360,h=o.h||150,pb=20,pt=26,fm=o.fm||(v=>f(v,1)),two=o.two||[],all=[...pts.map(p=>p[1]),...two.map(p=>p[1]),...(o.ref!=null?[o.ref]:[])];let lo=Math.min(...all),hi=Math.max(...all);if(hi==lo){hi+=1;lo-=1}const pad=(hi-lo)*.08;lo-=pad;hi+=pad;
 const t0=pts[0][0],t1=pts.at(-1)[0],X=t=>r((2+(t-t0)/Math.max(1,t1-t0)*(w-4))*10)/10,Y=v=>r((pt+(1-(v-lo)/(hi-lo))*(h-pt-pb))*10)/10,id='c'+(chn++%40);CH[id]={pts,X,Y,fm,w};
 const P=a=>a.map(p=>X(p[0])+','+Y(p[1])).join(' '),L=pts.at(-1);
 return`<div class="chart" data-chart="${id}"><div class="cv"><b>${fm(L[1])}</b><small>${dt(L[0])}</small></div><svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${o.ref!=null?`<path class="ref" d="M0 ${Y(o.ref)}H${w}"/>`:''}${two.length>1?`<polyline class="two" points="${P(two)}"/>`:''}<polyline points="${P(pts)}"/>${pts.length<16?pts.map(p=>`<circle class="pt" cx="${X(p[0])}" cy="${Y(p[1])}" r="2"/>`).join(''):''}<path class="cur" d="M${X(L[0])} ${pt-4}V${h-pb}"/><circle class="cp" cx="${X(L[0])}" cy="${Y(L[1])}" r="4"/><text x="2" y="${h-4}">${dt(t0)}</text><text x="${w-2}" y="${h-4}" text-anchor="end">${dt(t1)}</text></svg></div>`};
const scrub=e=>{const c=e.target.closest?.('[data-chart]');if(!c||e.type=='pointermove'&&e.pointerType=='mouse'&&!e.buttons&&0)return;const o=CH[c.dataset.chart],s=c.querySelector('svg'),b=s.getBoundingClientRect(),x=(e.clientX-b.left)/b.width*o.w;let k=0,m=1e9;o.pts.forEach((p,i)=>{const d=Math.abs(o.X(p[0])-x);if(d<m){m=d;k=i}});if(c.k==k)return;c.k=k;const p=o.pts[k];c.classList.add('on');s.querySelector('.cp').setAttribute('cx',o.X(p[0]));s.querySelector('.cp').setAttribute('cy',o.Y(p[1]));s.querySelector('.cur').setAttribute('d',s.querySelector('.cur').getAttribute('d').replace(/^M\S+/,'M'+o.X(p[0])));c.querySelector('.cv b').textContent=o.fm(p[1]);c.querySelector('.cv small').textContent=dt(p[0])};
document.addEventListener('pointerdown',scrub);document.addEventListener('pointermove',scrub,{passive:true});

// ---------- nabídka, hláška, přeřazení ----------
/** Nabídka u tlačítka: menu(el,[['Duplicate',()=>...,{ic:'doc.on.doc'}],['Delete',()=>...,{x:1}]],'Nadpis'). x = červené mazání, on = zatržené, off = nejde. V aplikaci systémová. */
const menu=async(el,items,title='')=>{
 items=items.filter(Boolean);if(!items.length)return;let k=null;const b=el?.getBoundingClientRect?.()||{x:0,y:0,width:0,height:0};
 if(NV)k=await nat('menu',{title,items:items.map(([t,,o={}])=>({t,icon:o.ic||'',x:!!o.x,on:!!o.on,off:!!o.off})),x:b.x,y:b.y,w:b.width,h:b.height});
 else k=await new Promise(done=>{const P=$('phone'),p=P.getBoundingClientRect(),m=document.createElement('div');m.className='mwrap';m.innerHTML=`<div class="menu" role="menu">${title?`<small>${E(title)}</small>`:''}${items.map(([t,,o={}],i)=>`<button role="menuitem" data-k="${i}" class="${o.x?'x':''}" ${o.off?'disabled':''}><span>${E(t)}</span>${o.on?ic('checkmark',17):o.ic?ic(o.ic,17):''}</button>`).join('')}</div>`;P.append(m);
   const q=m.firstChild,w=q.offsetWidth,h=q.offsetHeight,x=clamp(b.x-p.x+b.width/2-w/2,12,p.width-w-12),dn=b.y-p.y+b.height+8;q.style.left=x+'px';q.style.top=clamp(dn+h>p.height-12?b.y-p.y-h-8:dn,12,p.height-h-12)+'px';
   m.addEventListener('click',e=>{e.stopPropagation();const z=e.target.closest('[data-k]');m.remove();done(z?+z.dataset.k:null)},true)});
 if(k!=null&&items[k]){MEM.clear();return items[k][1]?.()}};
/** Potvrzení nevratné věci. */
const sure=(el,q,t,g)=>menu(el,[[t,g,{x:1}]],q);
/** Krátká hláška dole, s undo i tlačítkem Vrátit zpět. */
let tt;const toast=(t,undo)=>{
 if(NV)return nat('toast',{text:t,action:undo?'Undo':''}).then(v=>{if(v&&undo){MEM.clear();undo();draw()}}).catch(e=>log('toast: '+err(e)));
 $('toast')?.remove();clearTimeout(tt);const d=document.createElement('div');d.id='toast';d.innerHTML=`<span>${E(t)}</span>${undo?'<button>Undo</button>':''}`;$('phone').append(d);const b=d.querySelector('button');if(b)b.onclick=e=>{e.stopPropagation();d.remove();MEM.clear();undo();draw()};tt=setTimeout(()=>d.remove(),undo?5000:2200)};
/** Obrazovka na přeřazení tažením: reorder('Reorder exercises',[názvy],pořadí=>...). Pořadí jsou původní indexy. */
let ORD=null;const reorder=(t,names,g)=>{ORD={t,names,o:names.map((_,i)=>i),g};push('ord')};
Z.ord=()=>ORD?head(ORD.t,{x:1,r:hb('checkmark','ordok','','Done',{st:1})})+`<div class="ord">${ORD.o.map(i=>`<div class="row" data-o="${i}"><span class="rt"><span>${E(ORD.names[i])}</span></span><span class="grip" aria-label="Drag">${ic('line.3.horizontal',20)}</span></div>`).join('')}</div>`:head('',{});
A.ordok=()=>{const o=ORD;ORD=null;S.stk.pop();o?.g(o.o);draw()};
document.addEventListener('pointerdown',e=>{const g=e.target.closest('.grip');if(!g||!ORD)return;e.preventDefault();const R=g.closest('.row'),L=R.parentNode,y0=e.clientY,h=R.offsetHeight,all=[...L.children],i0=all.indexOf(R);let to=i0;R.classList.add('drag');g.setPointerCapture(e.pointerId);
 const mv=q=>{const d=q.clientY-y0;R.style.transform=`translateY(${d}px)`;const n=clamp(i0+r(d/h),0,all.length-1);if(n!=to){to=n;hap('select');all.forEach((x,i)=>{if(x!=R)x.style.transform=`translateY(${i>i0&&i<=to?-h:i<i0&&i>=to?h:0}px)`})}},
 up=()=>{g.removeEventListener('pointermove',mv);const o=ORD.o,[x]=o.splice(i0,1);o.splice(to,0,x);draw()};g.addEventListener('pointermove',mv);g.addEventListener('pointerup',up,{once:true});g.addEventListener('pointercancel',up,{once:true})});
