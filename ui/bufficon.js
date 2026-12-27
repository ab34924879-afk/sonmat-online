/* 버프 표시줄 그림 14개와 배치 (기본: 그림 아래 시간. ?buffui=0 예전, ?buffui=a 그림 옆 시간).
   그림은 한 번만 만들어 두고 다시 쓰며, 1초마다 시간 글자만 바뀜. 버프 효과와 시간 계산은 index.html 그대로. */
(()=>{const m=new URLSearchParams(location.search).get('buffui');const MODE=m||'b';if(MODE=='0')return;
const lg=(id,a,x2=0,y2=1)=>`<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${a.map((c,i)=>`<stop offset="${i/(a.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const rg=(id,a,cx=.5,cy=.4,r=.75)=>`<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${a.map((c,i)=>`<stop offset="${i/(a.length-1)}" stop-color="${c}"/>`).join('')}</radialGradient>`;
const P=(d,f,e='#0a0806',w=3,x='')=>`<path d="${d}" fill="${f}" stroke="${e}" stroke-width="${w}" stroke-linejoin="round" ${x}/>`;
const F=(d,f,o=1)=>`<path d="${d}" fill="${f}" opacity="${o}"/>`;
const L=(d,c,w,o=1)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`;
const LL=(d,c,e,w)=>L(d,e,w+3.6)+L(d,c,w);
const poly=(n,cx,cy,R,q,a0=-Math.PI/2)=>'M'+[...Array(n*2)].map((_,i)=>{const a=a0+i*Math.PI/n,r=i%2?R*q:R;return(cx+Math.cos(a)*r).toFixed(1)+' '+(cy+Math.sin(a)*r).toFixed(1)}).join('L')+'z';
/* 칸: 모든 버프가 같은 황동 테두리. 바탕색만 그림에 맞춤 */
const T=(c0,c1,defs,art)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs>${rg('B',[c0,c1],.5,.42,.72)}${lg('R',['#f3d58a','#b07f34','#6b4717','#c79a4c'],1,1)}<clipPath id="K"><rect x="3" y="3" width="58" height="58" rx="9"/></clipPath>${defs}</defs><rect x=".5" y=".5" width="63" height="63" rx="11.500" fill="#0a0806"/><rect x="3" y="3" width="58" height="58" rx="9" fill="url(#B)"/><g clip-path="url(#K)">${art}</g><rect x="2.600" y="2.600" width="58.800" height="58.800" rx="9.400" fill="none" stroke="url(#R)" stroke-width="2.600"/><rect x="4.600" y="4.600" width="54.800" height="54.800" rx="7.600" fill="none" stroke="#0a0806" stroke-opacity=".55" stroke-width="1.400"/></svg>`;
/* 물약: 유리병, 찰랑이는 액체, 마개. q=1 이면 각진 병 */
const flask=(liq,edge,mark,q)=>{const b=q?'M26 14H38V22L51 37 44 57H20L13 37 26 22z':'M26 14H38V24C47 27 52 34 52 41.500A20 17.500 0 0 1 12 41.500C12 34 17 27 26 24z';
  return`${F(b,'#0b1016',.75)}<clipPath id="Q"><path d="${b}"/></clipPath><g clip-path="url(#Q)"><path d="M6 34Q19 29 32 34T58 34V64H6z" fill="url(#W)"/><path d="M6 34Q19 29 32 34T58 34" fill="none" stroke="${liq}" stroke-width="2.600"/><path d="M52 30C52 48 44 56 28 60H60V30z" fill="#000" opacity=".25"/></g>`+
  L(b+'',edge,3.4)+(q?L('M18 37L27 26','#fff',3,.9)+L('M20 46L18.500 41','#fff',2.4,.6):L('M17.500 40C18 34 21 30.500 25.500 28.500','#fff',3.2,.92)+L('M19 47L18 44.500','#fff',2.6,.6))+
  P('M24 6H40V14H24z','url(#C)',edge,2.6)+F('M26 7.500H30V12.500H26z','#fff',.45)+mark};
const wd=(a,b,c)=>lg('W',[a,b,c])+lg('C',['#e2b072','#a4682e','#5e3512'],1,0);
const SHD='M32 9Q42 15 53 14Q55 41 32 57Q9 41 11 14Q22 15 32 9z';
const A={
speed:()=>T('#2f7a46','#07170d',wd('#8dffac','#2fc768','#0b6a35'),flask('#d8ffe2','#062012',P('M36 30L22 46H30L27 58 43 41H34.500L38.500 30z','#fff2a0','#2a1c02',2.6)+F('M36 30L22 46H30L31 41z','#fff',.8))),
mana:()=>T('#2c5cb0','#060d24',wd('#9ed0ff','#3a83ee','#12388e'),flask('#dcefff','#050f2c',P('M32 32C36 38 40 42 40 46.500A8 7.600 0 0 1 24 46.500C24 42 28 38 32 32z','#eaf6ff','#0a2a6c',2.4)+L('M28 47A4.500 4.500 0 0 0 31.500 50.500','#5aa0f0',2.2))),
boost:()=>T('#8c3420','#1a0504',wd('#ffb45a','#ea4a24','#7c100e'),flask('#ffe2a8','#260604',P('M32 26L36 31V45H42V49H34.500V56H29.500V49H22V45H28V31z','#fff4dc','#3a0a04',2.4)+F('M32 26L36 31V45H32z','#e8b98a'),1)),
curse:()=>T('#5a3a90','#0d0520',lg('S',['#f4ecff','#c3aee6','#7a5fae']),
  F('M8 60C4 40 14 32 12 14C20 20 20 26 23 28C22 16 30 12 32 3C36 13 43 16 42 28C45 25 46 20 52 13C51 32 60 40 56 60z','#8a4fe0')+F('M15 60C12 44 20 38 19 28C24 32 26 34 27 36C27 24 31 22 32 14C35 23 39 26 38 36C40 34 42 32 46 27C45 40 52 44 49 60z','#c58cff')+
  P('M32 22C44 22 50 30 50 39C50 45 47 48 43.500 50V57H20.500V50C17 48 14 45 14 39C14 30 20 22 32 22z','url(#S)','#160828',3)+F('M20 36C24 33 29 36 29 41C29 45 24 46 21 44C18.500 42 18 38 20 36zM44 36C40 33 35 36 35 41C35 45 40 46 43 44C45.500 42 46 38 44 36zM32 44L35 49.500H29z','#160828')+L('M27 53V57M32 53V57M37 53V57','#160828',2.2)+L('M21 31C24 27 28 26 32 26','#fff',2.4,.8)),
gale:()=>T('#2f8a5c','#06190f',lg('S',['#e8c48a','#a86a34','#5c3214'],.6,1),
  LL('M5 18H24M4 28H18M5 40H15','#c9ffe0','#06281a',3)+
  P('M27 8H48L46 32C49 36 58 38 58 46V52H22L23 40C26 30 27 20 27 8z','url(#S)','#1a0c04',3)+F('M25 8H50V15H25z','#f0d8a4')+L('M25.500 15.500H48.500','#1a0c04',2)+F('M42 16H47L45 33C41 31 41 24 42 16z','#3a1c08',.45)+P('M20 51H59V57H20z','#4a2a12','#1a0c04',2.4)+L('M30 20L29 34','#fff0c8',2.4,.75)+
  P('M30 34C22 34 13 28 9 18C17 21 23 21 28 20C24 17 22 14 21 9C28 14 35 18 38 27C38 32 35 34 30 34z','#eafff3','#0a3a24',2.6)+L('M15 23C21 27 27 28 33 28M26 15C29 19 32 21 35 25','#5cc795',2)),
sight:()=>T('#1f8a78','#041a18',rg('S',['#d6ff9a','#3ddc84','#0a6a48'],.5,.5,.55),
  LL('M6 14Q22 6 40 11M24 57Q44 59 58 50','#a8ffe0','#052a22',2.8)+
  P('M4 33C14 18 24 15 33 15C44 15 53 22 60 33C52 45 43 50 32 50C21 50 12 45 4 33z','#f4fff8','#04201a',3.4)+F('M7 32C15 21 24 18 33 18C44 18 51 24 57 32C49 25 41 23 32 23C22 23 15 26 7 32z','#6fa898',.65)+
  '<circle cx="32" cy="33" r="13.500" fill="url(#S)" stroke="#04201a" stroke-width="2.800"/>'+P('M32 23L35.500 33 32 43 28.500 33z','#03120e','none',0)+'<circle cx="27" cy="28" r="3.600" fill="#fff"/><circle cx="37.500" cy="38.500" r="1.900" fill="#fff" opacity=".8"/>'),
edge:()=>T('#2f74b4','#061226',lg('S',['#ffffff','#a8dcff','#3f8ad8'],1,1),
  L('M8 30C16 18 28 9 42 7M22 58C38 54 52 44 57 28','#0a2444',7)+L('M8 30C16 18 28 9 42 7M22 58C38 54 52 44 57 28','#8fe0ff',3.4)+
  LL('M8 56L36 28','#d9a860','#1c1004',4)+P('M8 56L6 45 15 38 17 47 26 49 19 58z','#eef8ff','#0a1c34',2.4)+
  P('M56 8L50 36 38 32 28 40 32 26 28 14z','#3f8ad8','#071428',3.2)+P('M56 8L28 14 32 26z','#ffffff','none',0)+P('M56 8L32 26 28 40 38 32z','#9ad4ff','none',0)+L('M55 9L33 31','#fff',2)),
dawn:()=>T('#b8651c','#2a0c06',lg('S',['#ffffff','#dfe8f4','#8a9cb8'],1,0)+rg('G',['#fffbe0','#ffd24a','#f08a1c'],.5,.5,.55),
  F(poly(12,32,38,40,.5),'#ffb43a',.75)+'<circle cx="32" cy="38" r="17" fill="url(#G)" stroke="#5a2204" stroke-width="2.600"/>'+F('M0 48H64V64H0z','#4a1a0c')+L('M3 48H61','#ffdf8a',2.4)+
  P('M32 4L37.500 11V42H26.500V11z','url(#S)','#160a04',3)+F('M32 6L36 11.500V41H32z','#7f93b4')+P('M18 41H46V47H18z','#f2c04a','#160a04',2.6)+P('M29 47H35V56H29z','#8a4420','#160a04',2.4)+'<circle cx="32" cy="58" r="3.600" fill="#f2c04a" stroke="#160a04" stroke-width="2"/>'),
star:()=>T('#4a48c0','#090824','',
  L('M9 16L20 9M50 9L57 20M8 46L16 56M48 56L57 47','#aab4ff',2.2)+'<g fill="#fff" stroke="#12104a" stroke-width="1.600"><circle cx="9" cy="16" r="3.200"/><circle cx="56" cy="20" r="3.200"/><circle cx="16" cy="56" r="3.200"/></g>'+
  P(poly(5,32,33,26,.45),'#c8d4ff','#0c0a3a',3.6)+[...Array(5)].map((_,i)=>{const a=-Math.PI/2+i*Math.PI*.4,b=a+Math.PI/5,q=(t,r)=>(32+Math.cos(t)*r).toFixed(1)+' '+(33+Math.sin(t)*r).toFixed(1);return F(`M32 33L${q(a,25)} ${q(b,11.7)}z`,'#6d7be8')+F(`M32 33L${q(a,25)} ${q(a-Math.PI/5,11.7)}z`,'#ffffff')}).join('')),
j2wall:()=>T('#a86a1e','#200d04',lg('S',['#dfe9f6','#8fa4c4','#4a5c80']),
  F(poly(12,32,32,48,.5),'#ffc84a',.8)+P(SHD,'#f0b83c','#1c0c02',3.4)+'<g transform="translate(32 33) scale(.8) translate(-32 -33)">'+P(SHD,'url(#S)','#2a1604',2.4)+F('M32 9Q42 15 53 14Q55 41 32 57z','#22345c',.45)+'</g>'+P(poly(8,32,31,13,.55),'#fff0a8','#4a2604',2.4)+'<circle cx="32" cy="31" r="4.200" fill="#fff"/>'+L('M15 19Q24 19 31 14','#fff6d0',2.2,.9)),
j2pact:()=>T('#8a1430','#150207',lg('S',['#6e5c70','#33222f','#120810'],1,1)+lg('H',['#d8c4b0','#8a6a58','#3a2018'],0,1),
  F('M8 62C4 48 13 42 13 28C19 33 21 38 23 42C26 32 30 26 32 12C35 26 39 32 41 42C43 38 45 33 51 28C51 42 60 48 56 62z','#d8242c')+F('M16 62C14 50 20 46 21 38L43 38C44 46 50 50 48 62z','#ff8a3c')+
  P('M20 28C10 27 4 18 7 4C12 13 19 16 27 18zM44 28C54 27 60 18 57 4C52 13 45 16 37 18z','url(#H)','#0a0204',2.8)+
  P('M32 13C43 13 49 20 49 31L46 47 37 58H27L18 47 15 31C15 20 21 13 32 13z','url(#S)','#0a0204',3.2)+F('M32 13C43 13 49 20 49 31L46 47 37 58H32z','#000',.28)+
  P('M19 31L30 36.500 29 41 21 38.500zM45 31L34 36.500 35 41 43 38.500z','#ff4a30','#0a0204',1.8)+F('M22 34L28.500 37.300 28 39 23 37zM42 34L35.500 37.300 36 39 41 37z','#ffe08a')+P('M32 13L35 34 32 50 29 34z','#8d7a90','#0a0204',1.8)+L('M27 49V55M37 49V55','#0a0204',2.4)+L('M20 25C22 20 25 18 28 17.500','#cbb8cf',2.2,.85)),
j2eye:()=>T('#94702a','#170d04',lg('S',['#fff8e2','#e2c48a','#9a6a30'])+lg('H',['#ffe28a','#f0a020','#8a4c08'],.4,1),
  P('M5 60C5 40 6 24 18 14C27 6 41 7 47 17C49 21 49 26 47 30C42 42 34 44 33 60z','url(#S)','#1c0e04',3.2)+F('M5 60C6 50 9 46 8 36C13 42 15 44 15 50C19 45 20 42 20 37C24 43 25 48 23 60z','#8a5a28',.85)+
  P('M43 17C54 18 61 25 59 41C55 35 50 33 43 34C40 29 40 22 43 17z','url(#H)','#1c0e04',3)+L('M46 21C51 22 54 25 56 30','#fff6c8',2.4,.9)+
  P('M20 17L44 20 42 25C36 24 28 23 20 17z','#5a3414','#1c0e04',1.6)+'<circle cx="33.500" cy="27" r="6.600" fill="#ffc62e" stroke="#1c0e04" stroke-width="2.600"/><circle cx="34.500" cy="27" r="3.200" fill="#120802"/><circle cx="32.500" cy="25" r="1.500" fill="#fff"/>'),
j2mist:()=>T('#5a3588','#0c0518',lg('S',['#ffffff','#e6d4ff','#a98ad8'],.6,1),
  P('M40 5A24 24 0 1 0 57 37A20 20 0 0 1 40 5z','url(#S)','#140824',3.2)+L('M17 28C18 19 23 12 31 9','#fff',2.6,.9)+P(poly(4,49,18,8,.32),'#fff','#140824',1.8)+
  LL('M2 44H26C32 44 33 37 28 36.500','#c9a4f4','#1a0a30',4)+LL('M14 53H46C54 53 55 44 48 43.500','#e8d6ff','#1a0a30',4)+LL('M4 60H34','#a57ada','#1a0a30',3.400)),
j2void:()=>T('#4a2aa0','#070216',rg('S',['#05010e','#12052e','#5a28c8','#d2b0ff'],.5,.5,.5)+lg('H',['#ffffff','#c8a4ff','#6a3ad8'],1,1),
  '<circle cx="32" cy="32" r="24" fill="url(#S)" stroke="#0a0320" stroke-width="3"/>'+L('M14 25A20 20 0 0 1 30 12M50 39A20 20 0 0 1 35 52','#fff',3.200,.95)+
  P('M32 16L44 21V32C44 40 38 45 32 48C26 45 20 40 20 32V21z','url(#H)','#0a0320',3)+F('M32 16L44 21V32C44 40 38 45 32 48z','#4a20b0',.5)+P('M32 23C37 29 37 36 32 42C27 36 27 29 32 23z','#0a0320','none',0)+
  '<g fill="#e8d6ff" stroke="#0a0320" stroke-width="1.800">'+['M8 8L14 12 9 16z','M55 7L58 14 51 13z','M7 50L13 53 8 58z','M52 52L58 50 57 58z'].map(d=>`<path d="${d}"/>`).join('')+'</g>')};
const NM={speed:'속도 향상',mana:'마나 회복 증가',boost:'투지',curse:'저주: 이동 느려짐',gale:'바람걸음',sight:'바람의 시야',edge:'날 선 바람',dawn:'여명의 가호',star:'별빛 각성',j2wall:'해무리 방벽',j2pact:'어둠의 계약',j2eye:'매의 눈',j2mist:'밤안개',j2void:'공허 보호막'};
const URI={},uri=k=>URI[k]||(URI[k]='data:image/svg+xml,'+encodeURIComponent(A[k]()));
const css=document.createElement('style');css.textContent=`
#buffs.bfa{gap:4px}#buffs.bfa div{gap:4px;padding:1px 6px 1px 1px;border-color:rgba(214,176,106,.45);color:#efe6d2;font-size:11.500px;font-variant-numeric:tabular-nums}
#buffs.bfa img{width:25px;height:25px;display:block;flex:none}
#buffs.bfb{gap:2px;max-width:min(460px,50vw)}#buffs.bfb div{flex-direction:column;gap:0;padding:0;background:none;border:0;border-radius:0;color:#fff6e2;font-size:9.5px;line-height:10px;font-weight:600;min-width:22px;font-variant-numeric:tabular-nums;text-shadow:-1px 0 #0a0806,1px 0 #0a0806,0 -1px #0a0806,0 1px #0a0806}
#buffs.bfb img{width:22px;height:22px;display:block;flex:none}#buffs.bfb span{margin-top:-3px;position:relative}`;document.head.appendChild(css);
let key='',els=[];
window.BUFFUI={A,draw(box,list){const l=list.filter(b=>A[b.kind]),k=l.map(b=>b.kind).join();if(k!==key||els.length&&!els[0].isConnected){key=k;box.className=MODE=='b'?'bfb':'bfa';box.textContent='';els=l.map(b=>{const d=document.createElement('div'),i=new Image(),t=document.createElement('span');d.title=NM[b.kind];i.alt=NM[b.kind];i.draggable=false;i.src=uri(b.kind);d.append(i,t);box.append(d);return t})}
  l.forEach((b,n)=>{const t=Math.ceil(b.t),s=b.kind=='curse'?t+'':Math.floor(t/60)+':'+String(t%60).padStart(2,'0');if(els[n].textContent!==s)els[n].textContent=s})}};
})();
