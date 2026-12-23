/* Forma drawings. Pure functions, each returns an SVG string. No dependencies, no colours: classes only.
   .k ink = happened   .p plan = grey, planned or remaining   .m mark = secondary data   .h hollow = to be added
   CSS needed:
   .d{display:block;overflow:visible}.d .k{fill:var(--ink)}.d .p{fill:var(--off)}.d .m{fill:var(--mark)}.d .b{fill:var(--body)}
   .d .h{fill:none;stroke:var(--ink);stroke-width:1.2}.d .lk{fill:none;stroke:var(--ink);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
   .d .lm{fill:none;stroke:var(--mark);stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}.d .lp{fill:none;stroke:var(--dim);stroke-width:2;stroke-linecap:round;stroke-dasharray:.1 5}
   .d .hl{stroke:var(--mark);stroke-width:1}.d text{fill:var(--dim);font-size:11px;font-weight:500} */
(root=>{
const q=v=>+v.toFixed(1),svg=(w,h,s,a='')=>`<svg class="d" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true" ${a}>${s}</svg>`;
/** One stroke: centre x, bottom y, height, class, width. */
const S=(x,y,h,c='k',w=2)=>`<rect class="${c}" x="${q(x-w/2)}" y="${q(y-h)}" width="${w}" height="${q(h)}" rx="${Math.min(1.5,w/2)}"/>`;
const T=(x,y,t,a='middle')=>`<text x="${q(x)}" y="${y}" text-anchor="${a}">${t}</text>`;
const D={S,
/** Tally: groups=[[state,...],...], state 1 done, 0 planned, 2 best (taller), 3 now (tall, planned). pitch 5, group gap +5. */
tally(groups,h=14,o={}){const p=o.pitch||5,g=o.gap??5,w=o.w||2;let x=w/2,s='';for(const a of groups){for(const v of a){s+=S(x,h,v==2?h:v==3?h:h*.72,v==1||v==2?'k':v==3?'m':'p',w);x+=p}x+=g}return svg(q(Math.max(w,x-p-g+w/2)),h,s)},
/** 1 Stall: rise, ceiling, the flat run in ink, then the proposed deload as a dotted path. v values, n = flat sessions at the end. */
stall(v,n,W=354,H=64){const lo=Math.min(...v,v.at(-1)*.9),hi=Math.max(...v)*1.03,N=v.length+5,X=i=>4+i*(W-8)/(N-1),Y=a=>q(H-5-(a-lo)/(hi-lo||1)*(H-12)),pt=v.map((a,i)=>[q(X(i)),Y(a)]),k=v.length-n,t=v.at(-1),pl=[t,t*.9,t*.94,t*.98,t*1.02,t*1.03].map((a,i)=>[q(X(v.length-1+i)),Y(a)]);
 return svg(W,H,`<line class="hl" x1="${pt[k][0]}" x2="${W-4}" y1="${Y(Math.max(...v))-8}" y2="${Y(Math.max(...v))-8}"/><polyline class="lm" points="${pt.slice(0,k+1).join(' ')}"/><polyline class="lp" points="${pl.join(' ')}"/>${pt.map(([x,y],i)=>`<circle class="${i<k?'m':'k'}" cx="${x}" cy="${y}" r="${i<k?2:3.5}"/>`).join('')}`)},
/** 2 Sets per week against the useful range. n may be x.5 (half stroke). */
sets(n,lo,hi,W=154,H=48){const p=Math.min(12,(W-4)/Math.max(hi,Math.ceil(n)));let s='';for(let i=0;i<Math.max(hi,Math.ceil(n));i++){const x=2+i*p,f=n-i;s+=S(x,30,26,f>0&&i>=hi?'h':'p',3);if(f>0&&i<hi)s+=S(x,30,f>=1?26:13,'k',3)}const a=2+(lo-1)*p-1.5,b=2+(hi-1)*p+1.5;return svg(W,H,s+`<path class="lm" d="M${q(a)} 33.5v2.5h${q(b-a)}v-2.5"/>`+T(a,H,lo,'start')+T(b,H,hi,'end'))},
/** 3 Too much in one session: everything past the cap is hollow. */
over(n,cap,W=154,H=48){const p=Math.min(10,(W-12)/n);let s='';for(let i=0;i<n;i++)s+=S(2+i*p+(i>=cap?8:0),34,28,i<cap?'k':'h',3);return svg(W,H,s+T(0,H,cap+' useful','start'))},
/** 4 Ruler with a useful range. Ticks every step, long tick every 'long' ticks, one tall marker. */
ruler(v,lo,hi,a,b,step,long,W=154,H=48){const n=Math.round((b-a)/step),X=t=>2+(t-a)/(b-a)*(W-4);let s='';for(let i=0;i<=n;i++){const t=a+i*step,k=t>=lo-1e-6&&t<=hi+1e-6;s+=S(X(t),34,i%long?8:13,k?'m':'p',1.5)}return svg(W,H,s+S(X(Math.min(b,Math.max(a,v))),34,32,'k',3)+T(X(lo),H,lo)+T(X(hi),H,hi))},
/** 5 Energy balance as a beam. d kcal a day; full tilt 9 degrees at 500. */
beam(d,W=154,H=48){const c=W/2,r=Math.max(-1,Math.min(1,d/500))*9;return svg(W,H,`<path class="m" d="M${c} 23l6 11h-12z"/><g transform="rotate(${q(r)} ${c} 21)"><rect class="k" x="${c-56}" y="20" width="112" height="2" rx="1"/>${S(c-56,30,18,'k',3)}${S(c-50,27,12,'k',3)}${S(c+56,30,18,'k',3)}${S(c+50,27,12,'k',3)}</g>`+T(c-56,H,'burned')+T(c+56,H,'eaten'))},
/** 6 Body crop with one muscle in ink. */
body(B,side,g,vb,W=154,H=48){const f=B[side];return`<svg class="d" width="${W}" height="${H}" viewBox="${vb}" preserveAspectRatio="xMidYMid slice" style="overflow:hidden" aria-hidden="true"><path class="b" d="${f.o}"/>${Object.entries(f.m).map(([k,d])=>`<path class="${g.includes(k)?'k':'p'}" d="${d}" style="stroke:var(--body);stroke-width:3"/>`).join('')}</svg>`},
/** 7 Bar loaded from the side. per = plates on one side now, add = the plate to add (hollow). */
bar(per,add,W=154,H=48){const Z={25:[46,8],20:[46,7],15:[39,6],10:[32,6],5:[26,5],2.5:[20,4],1.25:[15,4]};let x=30,s=`<rect class="m" x="0" y="23" width="26" height="2"/><rect class="m" x="24" y="17" width="4" height="14" rx="1"/><rect class="m" x="28" y="21.5" width="${W-34}" height="5" rx="1"/>`;for(const[k,c]of[...per.map(k=>[k,'k']),...(add==null?[]:[[add,'a']])]){const[h,w]=Z[k]||[Math.max(12,Math.min(46,14+k*1.5)),5];s+=c=='a'?`<rect x="${x+1}" y="${q(24-h/2)}" width="${w+1}" height="${h}" rx="1.5" style="fill:var(--card);stroke:var(--ink);stroke-width:1.5"/>`:`<rect class="k" x="${x}" y="${24-h/2}" width="${w}" height="${h}" rx="1.5"/>`;x+=w+2}return svg(W,H,s)},
/** 7b Pin stack for machines: n plates, pin now, pin next. */
stack(n,now,next,W=154,H=48){const p=(H-2)/n;let s='';for(let i=0;i<n;i++)s+=`<rect class="${i<now?'k':'p'}" x="${W/2-28}" y="${q(i*p)}" width="56" height="${q(p-1.5)}" rx="1"/>`;return svg(W,H,s+`<rect class="h" x="${W/2-28.5}" y="${q((next-1)*p-.5)}" width="57" height="${q(p-.5)}" rx="1"/><path class="lk" d="M${W/2+34} ${q((next-.6)*p)}h14"/>`)},
/** 8 Body weight: raw days as dots, trend in ink, plan dotted. w daily, tr trend, to = goal in the same unit, null = none. */
weight(w,tr,to,W=154,H=48){const g=to!=null,all=[...w,...tr,...(g?[to]:[])],lo=Math.min(...all),hi=Math.max(...all),X=i=>2+i*(W-(g?40:4))/Math.max(1,w.length-1),Y=a=>q(4+(hi-a)/(hi-lo||1)*(H-8));return svg(W,H,w.map((a,i)=>`<circle class="m" cx="${q(X(i))}" cy="${Y(a)}" r="1.5"/>`).join('')+`<polyline class="lk" points="${tr.map((a,i)=>q(X(i))+','+Y(a)).join(' ')}"/>`+(g?`<path class="lp" d="M${q(X(w.length-1))} ${Y(tr.at(-1))}L${W-3} ${Y(to)}"/>`+S(W-2,Y(to)+6,12,'m',2):''))},
/** 9 Fourteen days, tall ink = trained this muscle. */
days(a,W=154,H=48){const p=(W-3)/(a.length-1);return svg(W,H,a.map((v,i)=>S(1.5+i*p,34,v?28:8,v?'k':'p',3)).join('')+T(0,H,'2 weeks','start')+T(W,H,'today','end'))},
/** 10 Reps lost between sets: ink done, grey lost. */
drop(r,W=154,H=48){const m=r[0],p=Math.min(6,(W-20)/(m*r.length));let x=1.5,s='';for(const n of r){for(let i=0;i<m;i++){s+=S(x,34,26,i<n?'k':'p',2.5);x+=p}x+=10}return svg(W,H,s+r.map((n,i)=>T(1.5+i*(m*p+10),H,n,'start')).join(''))},
/** 11 Two sides of the same joint: left group, right group from a centre gap. */
sides(a,b,la,lb,W=154,H=48){const p=Math.min(5,(W/2-6)/Math.max(a,b));let s='';for(let i=0;i<Math.max(a,b);i++){s+=S(W/2-6-i*p,34,26,i<a?'k':'p');s+=S(W/2+6+i*p,34,26,i<b?'k':'p')}return svg(W,H,s+T(W/2-5,H,la,'end')+T(W/2+5,H,lb,'start'))},
/** 12 Seven days against a target line. a values, t target, i0 index of the first highlighted day. */
week(a,t,hot,L=['M','T','W','T','F','S','S'],W=154,H=48){const mx=Math.max(...a,t)*1.02,p=(W-6)/6,Y=v=>v/mx*32;return svg(W,H,`<line class="hl" x1="0" x2="${W}" y1="${q(34-Y(t))}" y2="${q(34-Y(t))}"/>`+a.map((v,i)=>S(3+i*p,34,Y(v),hot(v,i)?'k':'m',5)+T(3+i*p,H,L[i])).join(''))},
/** 13 Reps in reserve: ink done, hollow left in the tank. sets=[[done,rir],...] */
reserve(sets,W=154,H=48){const t=sets.reduce((a,[n,r])=>a+n+r,0),p=Math.min(6.6,(W-10*(sets.length-1))/t);let x=1.5,s='';for(const[n,r]of sets){for(let i=0;i<n+r;i++){s+=S(x,34,26,i<n?'k':'h',i<n?2:3);x+=p}x+=10}return svg(W,H,s)},
/** Food day: one stroke = unit kcal, grouped by meal, ink eaten, grey left. meals=[[label,kcal],...] */
day(meals,goal,W=378,H=36,unit=50){const eaten=meals.reduce((a,m)=>a+m[1],0),n=Math.ceil(Math.max(goal,eaten)/unit),g=8,p=(W-2-g*meals.length)/(n-1),gx=Math.ceil(goal/unit);let x=1,i=0,s='',acc=0;for(const[l,k]of meals){const x0=x;acc+=k;const to=Math.round(acc/unit);for(;i<to;i++){s+=S(x,22,i>=gx?22:16,i>=gx?'h':'k');x+=p}s+=T(x0-1,H-1,l,'start');x+=g}for(;i<n;i++){s+=S(x,22,i==gx-1?22:16,i==gx-1?'m':'p');x+=p}return svg(W,H,s)},
/** Energy balance on a line: zero in the middle, ink bar to d, thin mark at the plan. d and want in kcal a day, null = unknown. big = with labels. */
level(d,want,W=84,H=32,big=0){const c=W/2,R=Math.max(600,Math.abs(d||0),Math.abs(want||0)),X=v=>c+v/R*(c-3),y=big?16:H/2,h=big?14:10,x=X(d||0);return svg(W,H,`<rect class="p" x="0" y="${y-1}" width="${W}" height="2" rx="1"/>`+(d==null?'':`<rect class="k" x="${q(Math.min(c,x))}" y="${y-h/2}" width="${q(Math.max(2,Math.abs(x-c)))}" height="${h}" rx="1.5"/>`)+S(c,y+h/2+3,h+6,'m',1.5)+(want==null||Math.abs(want)<1?'':`<rect class="h" x="${q(X(want)-1.5)}" y="${y-h/2-4}" width="3" height="${h+8}" rx="1.5" style="fill:var(--card)"/>`)+(big?T(0,H,'deficit','start')+T(c,H,'0')+T(W,H,'surplus','end')+(want==null||Math.abs(want)<1||Math.abs(X(want)-c)<34||Math.abs(X(want)-c)>c-70?'':T(X(want),H,'plan')):''))},
/** Lifts: one stroke per lift from a middle line, up = stronger, down = weaker, short grey = flat. a in percent. */
lifts(a,W=84,H=32){const m=Math.max(4,...a.map(Math.abs)),n=a.length,p=Math.min(W>200?40:12,(W-4)/Math.max(1,n)),x0=W>200?(W-(n-1)*p)/2:W-2-(n-1)*p,c=H/2,w=W>200?4:3;return svg(W,H,(n?`<line class="hl" x1="${q(x0-6)}" x2="${q(x0+(n-1)*p+6)}" y1="${c}" y2="${c}"/>`:'')+a.map((v,i)=>{const l=Math.max(3,Math.abs(v)/m*(c-2)),f=v<1&&v>-1.5;return S(x0+i*p,v>=0?c:c+l,l,f?'m':'k',w)}).join(''))},
/** Slim macro scale: 2 px line, tick at the target. */
macro(v,t,W=112){const f=Math.min(1,v/(t*1.15)),g=1/1.15;return svg(W,8,`<rect class="p" x="0" y="3" width="${W}" height="2" rx="1"/><rect class="k" x="0" y="3" width="${q(W*f)}" height="2" rx="1"/>`+S(W*g,8,8,'m'))}
};
root.DRAW=D;if(typeof module!='undefined')module.exports=D})(typeof window!='undefined'?window:globalThis);
