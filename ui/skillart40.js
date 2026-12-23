/* 새 스킬 그림 12개 (방패 방어 등 액티브 9개, 패시브 3개). ui/skillart.js와 같은 방식: 금테는 SKBOX가 그리고 여기에는 안쪽 그림만 있음 */
window.SKART40=box=>{
const lg=(id,a,x2=0,y2=1)=>`<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${a.map((c,i)=>`<stop offset="${i/(a.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const D=s=>`<defs>${s}</defs>`;
const P=(d,fill,edge,w=1.6,x='')=>`<path d="${d}" fill="${fill}" stroke="${edge}" stroke-width="${w}" stroke-linejoin="round" ${x}/>`;
const S=(d,c,w,x='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
const O=(d,c,e,w)=>S(d,e,w+3)+S(d,c,w);/* a line with a dark rim */
const f=v=>+v.toFixed(1);
const star=(x,y,r,q=.3,n=4,a0=-Math.PI/2)=>'M'+[...Array(n*2)].map((_,i)=>{const a=a0+i*Math.PI/n,s=i%2?r*q:r;return`${f(x+Math.cos(a)*s)} ${f(y+Math.sin(a)*s)}`}).join('L')+'z';
const SH='M32 8Q41 14 51 13Q53 38 32 56Q11 38 13 13Q23 14 32 8z',SHR='M32 8Q41 14 51 13Q53 38 32 56z';
const shield=(k,s,x,y,r=0)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s}) translate(-32 -32)">`+P(SH,'#ffcf5a','#241004',5)+`<g transform="translate(32 32) scale(.8) translate(-32 -32)">`+P(SH,`url(#${k}s)`,'#14264e',2)+P(SHR,'#1d3f80','none',0,'opacity=".65"')+'</g>'+P(star(32,30,13,.42,8),'#ffe9a0','#3a1c04',1.8)+'<circle cx="32" cy="30" r="3.6" fill="#fff"/></g>';
const SD=k=>D(lg(k+'s',['#8fc0ff','#3f78cc','#234a92']));
const arrow=(c,h,e)=>S('M-20 0H12',e,6)+S('M-20 0H12',c,3)+P('M24 0L9 -8 13 0 9 8z',h,e,2)+P('M-20 0L-28 -7H-19L-12 0-19 7H-28z',c,e,1.8);
return{
guard:box('kZA','#3a4f86','#0a1026',k=>SD(k)+S('M8 20L14 23M7 34H14M9 47L15 43M56 20L50 23M57 34H50M55 47L49 43','#ffe9a0',2.4)+shield(k,.94,32,33)),
bash:box('kZB','#8a4a16','#1a0a04',k=>SD(k)+P(star(43,30,21,.5,9,.2),'#ff9a2e','#2a0e02',2)+P(star(43,30,14,.5,9,.5),'#fff2b8','none',0)+S('M6 20H15M4 32H12M6 44H15','#ffd890',2.6)+shield(k,.72,26,33,-14)),
pull:box('kZC','#6e4312','#150a03',k=>{const ln=(x,y,a)=>`<g transform="translate(${x} ${y}) rotate(${a})"><ellipse rx="5.6" ry="3.4" fill="none" stroke="#241004" stroke-width="5"/><ellipse rx="5.6" ry="3.4" fill="none" stroke="#ffd36a" stroke-width="2.6"/></g>`;
  return[[12,12,45],[52,12,135],[12,52,-45],[52,52,-135]].map(([x,y,a])=>ln(x,y,a)+ln(x+(32-x)*.36,y+(32-y)*.36,a)).join('')+'<circle cx="32" cy="32" r="14.5" fill="#8a4a12" stroke="#241004" stroke-width="5"/><circle cx="32" cy="32" r="14.5" fill="none" stroke="#ffe08a" stroke-width="2.6"/>'+P('M32 20L35 23V35H40V38.4H34.4V44H29.6V38.4H24V35H29V23z','#fff6dc','#3a1c04',1.8)}),
aim:box('kZD','#2f6a3a','#06160c',k=>[0,1,2,3].map(i=>`<g transform="rotate(${i*90} 32 32)">`+O('M38.6 12.6A20.5 20.5 0 0 1 51.4 25.4','#ffd95e','#241a04',3.2)+O('M32 7V15','#ffd95e','#241a04',2.4)+'</g>').join('')+`<g transform="translate(30 34) rotate(-45) scale(.86)">${arrow('#fff1c0','#fff','#241a04')}</g><circle cx="45" cy="19" r="4" fill="#ff5a3c" stroke="#241a04" stroke-width="1.8"/>`),
evade:box('kZE','#1f7a66','#04180f',k=>P('M9 42C10 22 26 8 46 11C33 14 23 24 22 40C21 47 12 49 9 42z','#8df0c8','#06281e',2.2)+P('M55 22C56 42 40 57 19 54C32 50 41 40 42 25C43 17 53 15 55 22z','#d6ffec','#06281e',2.2)+`<g transform="translate(33 32) rotate(-35) scale(.72)">${arrow('#e6d29a','#fff','#1a1204')}</g>`),
back:box('kZF','#2a6a8a','#04121c',k=>`<g transform="translate(40 24) rotate(-28) scale(.72)">${arrow('#e6d29a','#fff','#0c1a14')}</g>`+O('M52 44H26','#d6ffec','#06281e',4)+P('M8 44L25 32V56z','#8df0c8','#06281e',2.4)+O('M54 53H33M50 35H34','#8df0c8','#06281e',2.4)),
mbolt:box('kZG','#3d3aa8','#080622',k=>P('M8 56L30 26 38 34z','#5b57e0','#0b0a3a',2)+P('M15 49L33 28 37 32z','#b9c4ff','none',0)+P(star(39,25,19,.34),'#8fb0ff','#0b0a3a',3)+P(star(39,25,12,.36),'#ffffff','none',0)+P(star(17,20,6.5,.32),'#c4c0ff','#0b0a3a',1.6)+P(star(48,49,6,.32),'#c4c0ff','#0b0a3a',1.6)),
frost:box('kZH','#1f6aa8','#04132a',k=>S('M10 40L18 34M14 54L24 45M26 58L33 51','#bfeeff',2.6)+P('M56 8L46 32 26 48 12 52 16 38 32 18z','#5cb9ee','#08204a',3)+P('M56 8L32 18 16 38 12 52z','#dff7ff','none',0)+P('M56 8L38 28 26 48 46 32z','#2f86c8','none',0)+S('M50 13L18 46','#fff',1.6)+P('M43 47L50 42 53 50 46 55z','#a9e4ff','#08204a',1.8)),
blink:box('kZI','#4a3aa0','#090522',k=>P(star(16,50,8,.4,5,.4),'#8f8bff','#0b0a3a',2)+P(star(27,38,8.6,.4,5,.4),'#b0b4ff','#0b0a3a',2)+S('M10 38L16 32M22 56L28 50M36 48L41 43','#c9ceff',2)+P(star(44,22,17,.42,5),'#e4e9ff','#0b0a3a',3)+P(star(44,22,9,.44,5),'#fff','none',0)),
iron:box('kZJ','#5a2420','#140605',k=>D(lg(k+'p',['#f2f6ff','#a9b7d0','#5f6f8e']))+P('M32 9L51 18V38L32 55 13 38V18z',`url(#${k}p)`,'#160a08',4)+P('M32 9L51 18V38L32 55z','#4c5a78','none',0,'opacity=".55"')+P('M32 9L51 18 32 27 13 18z','#fff','none',0,'opacity=".55"')+P('M32 45C24 38 21 33 24 28.500C27 25 31 27 32 30C33 27 37 25 40 28.500C43 33 40 38 32 45z','#ff5a48','#2a0806',2.2)),
wind:box('kZK','#2e7f58','#05180e',k=>P('M12 52C10 30 24 12 52 10C52 34 38 52 18 50z','#7fe0a4','#06281e',3)+P('M12 52C16 36 30 20 52 10C42 32 32 46 18 50z','#d6ffe4','none',0,'opacity=".75"')+S('M11 55L42 21M22 42L22 32M29 34.500L41 34','#0c4a2c',2)+O('M36 52Q47 52 51 43M44 57Q54 55 57 47','#d6ffec','#06281e',2.2)),
flow:box('kZL','#2450a8','#050d2a',k=>O('M13 25A21 21 0 0 1 49 20','#8fc4ff','#06123a',4.4)+P('M55 11L54 27 41 19z','#8fc4ff','#06123a',2)+O('M51 39A21 21 0 0 1 15 44','#8fc4ff','#06123a',4.4)+P('M9 53L10 37 23 45z','#8fc4ff','#06123a',2)+P('M32 18C38 27 41 31 41 36A9 9 0 0 1 23 36C23 31 26 27 32 18z','#4aa0ff','#06123a',2.4)+S('M28 36A4.5 4.5 0 0 0 31.5 40.5','#fff',2))
}};
