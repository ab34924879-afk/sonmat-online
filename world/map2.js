/* 손맛 온라인 · 새 미니맵과 지도 창 (지역 지도, 세계 지도)
   지도 바탕은 게임 화면을 그대로 줄여 구운 그림(art/map/*.webp, tools/map)이라 건물·길·강·호수·울타리가 실제와 같은 자리에 있습니다.
   바탕은 옆 캔버스에 한 번만 그려 두고, 매 프레임에는 그 그림을 옮기고 내 화살표만 그립니다.
   읽기만 하는 화면입니다: 지형·충돌·몬스터·저장·Firebase를 건드리지 않고, 자동 이동과 몬스터 위치 표시가 없습니다.
   지금은 시안이라 기본은 꺼짐. 켜기 ?map2=1 */
window.MAP2=!/[?&]map2=1\b/.test(location.search)||!window.MAP2DATA?null:(()=>{'use strict';
const D=window.MAP2DATA,V='?v=1',SH=D.sheets,OX=21120,$=i=>document.getElementById(i);
let E=null,ready=false;
/* 세계 좌표(칸) -> 지도 px(칸 하나 = 가로 64, 세로 32) */
const wx=(x,y)=>(x-y)*32+OX,wy=(x,y)=>(x+y)*16;
/* ---- 지역 ---- in: 안에 적을 이름, out: 이어진 지역으로 나가는 자리 */
const R={
  sol:{n:'솔빛 섬',at:[158,76],t:['t_sol'],in:[['이끼 들판',150,100],['솔빛 들녘',163,55],['솔빛 거미 숲',66,122],['가시덤불 숲',150,205],['오크 정찰 야영지',201,129]],out:[['dawn',228.5,153.2,'ship']]},
  wolf:{n:'늑대 고원',at:[317,75],in:[['달빛 늑대인간 언덕',360,42],['은빛 달의 제단',360,56]],out:[['dawn',300,149]]},
  dawn:{n:'여명의 들',at:[225,315],t:['t_dawn'],in:[['무너진 감시탑',363,240],['여명의 들녘 (북쪽)',345,172],['여명의 들녘 (서쪽)',172,300]],out:[['wolf',300,149],['orc',401,305],['web',149,250],['web',149,318],['web2',205,395],['rough',210,390],['rough',313,389],['sol',225,223.7,'ship'],['ice',315.5,278,'air']]},
  web:{n:'거미 숲',at:[73,300],in:[],out:[['dawn',149,250],['dawn',149,318],['web2',75,395]]},
  web2:{n:'거미 숲 (남쪽)',at:[95,560],in:[],out:[['web',75,395],['dawn',205,395],['rough',206,514]]},
  rough:{n:'거친 땅',at:[302,524],in:[],out:[['dawn',210,390],['dawn',313,389],['web2',206,514],['desert',398,419],['desert',398,485],['desert',398,625]]},
  orc:{n:'오크 벌판',at:[478,322],t:['t_hv'],in:[['오크 야영지',450,300]],out:[['dawn',401,305],['desert',461,395],['brave',548,365],['brave',600,302],['fire',545,266,'ship']]},
  brave:{n:'용기의 평원',at:[603,484],in:[],out:[['orc',548,365],['orc',600,302],['desert',548,417],['desert',548,647]]},
  desert:{n:'불모의 사막',at:[475,560],t:['t_dv'],in:[['모래바람 오아시스',468,480],['잊힌 사막 신전',513,444]],out:[['orc',461,395],['rough',398,419],['rough',398,485],['rough',398,625],['brave',548,417],['brave',548,647]]},
  ice:{n:'서리 왕국',at:[500,88],t:['t_ik'],in:[['빙결 호수',439.5,82.5],['서리 여왕의 왕좌',472.5,33.6],['얼어붙은 숲',540,64],['서리 설원',468,135]],out:[['dawn',469.5,163,'air']]},
  fire:{n:'화염의 섬',at:[622,180],t:['t_iv'],in:[['불타는 분화구',612,184],['잿날개 둥지',636,120]],out:[['orc',612,272,'ship']]}};
const TW={t_sol:{n:'솔빛 마을',k:'sol',x:138,y:138,r:14},t_dawn:{n:'여명의 마을',k:'dawn',x:306.5,y:306.5,r:22},t_hv:{n:'바람항',k:'orc',x:531,y:264,r:11},t_dv:{n:'붉은모래 마을',k:'desert',x:440.5,y:481.5,r:18},t_iv:{n:'잿불 마을',k:'fire',x:612.4,y:266,r:9},t_ik:{n:'서리성 마을',k:'ice',x:468.5,y:155.6,r:11}};
const DG=[['솔빛 던전',63.5,165.5,'sol'],['어둠의 지하던전',84,522,'web2'],['서리 던전',588.5,37.5,'ice'],['용기의 탑',570.5,360.5,'brave']];
const name=k=>TW[k]?TW[k].n:R[k]?R[k].n:'세계 지도',regOf=k=>TW[k]?TW[k].k:k;
/* 폴리곤 안인지 (눌러서 지역 고르기, 지금 지역 찾기) */
const inP=(k,x,y)=>{const p=D.poly[k];let c=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)if((p[i+1]>y)!=(p[j+1]>y)&&x<(p[j]-p[i])*(y-p[i+1])/(p[j+1]-p[i+1])+p[i])c=!c;return c};
const regAt=(x,y)=>{for(const k in R)if(inP(k,x,y))return k;return null};
/* 지금 보여 줄 지도. 마을을 드나드는 경계에서 깜빡이지 않게 나갈 때는 조금 더 여유를 둠 */
let cur=null;
function where(){const P=E.P(),x=P.x,y=P.y;for(const t in TW){const w=TW[t];if(Math.hypot(x-w.x,y-w.y)<w.r+(cur==t?3:0))return t}
  const k=regAt(x,y);if(k)return k;/* 바다 위: 지나던 지역을 그대로, 벗어나면 가장 가까운 지역 */
  const o=regOf(cur);if(o&&R[o]){const s=SH[o].r,u=x-y,v=x+y;if(u>s[0]&&u<s[1]&&v>s[2]&&v<s[3])return o}
  let b='dawn',bd=1e9;for(const q in R){const d=Math.hypot(x-R[q].at[0],y-R[q].at[1]);if(d<bd){bd=d;b=q}}return b}
/* ---- 그림 ---- 필요할 때 받고, 지금 지역과 마을 것만 계속 갖고 있음 */
const IM=new Map();function img(k,cb){let o=IM.get(k);if(!o){const im=new Image();o={im,ok:false,cb:[]};IM.set(k,o);im.src='art/map/'+k+'.webp'+V;(im.decode?im.decode():new Promise((a,b)=>{im.onload=a;im.onerror=b})).then(()=>{o.ok=true;for(const f of o.cb.splice(0))f()},()=>{IM.delete(k)})}if(cb&&!o.ok)o.cb.push(cb);return o.ok?o.im:null}
function trim(){const keep=new Set([cur,regOf(cur)]);for(const[k,o]of IM)if(o.ok&&!keep.has(k)){IM.delete(k);o.im.src=''}}
/* ---- 아이콘 ---- 24칸 그림. 어두운 바탕 원에 밝은 그림이라 작은 폰에서도 구분됨 */
const IC={weapon:['#ffd36a','M17.5 4.5l2 2-9 9-2-2zM6.5 13.5l4 4-1.3 1.3-1.6-1.6-2.2 2.3-1.4-1.4 2.3-2.2-1.6-1.6z'],
  armor:['#ffa978','M12 4l7 2.5v5c0 4.4-3 7.2-7 8.8-4-1.6-7-4.4-7-8.8v-5z'],
  potion:['#ff8fb0','M9.5 4h5v1.8h-1v3.4l4.3 7.3c.9 1.7-.2 3.5-2 3.5H8.2c-1.8 0-2.9-1.8-2-3.5l4.3-7.3V5.8h-1z'],
  skill:['#8fd0ff','M12 3.500l2.300 6.200 6.200 2.300-6.200 2.300L12 20.500l-2.300-6.200L3.500 12l6.200-2.300z'],
  acc:['#dba6ff','M12 3.500l3 3-1.700 2.200a6 6 0 1 1-2.600 0L9 6.500zM12 11a3.600 3.600 0 1 0 0 7.200A3.600 3.600 0 0 0 12 11z'],
  store:['#e8c48a','M4.500 10a4 4 0 0 1 4-4h7a4 4 0 0 1 4 4v1.300h-5.800v-1h-3.400v1H4.500zM4.500 12.800h5.800v1.700h3.400v-1.700h5.800V19h-15z'],
  hunt:['#c8f08a','M5 4.500h14V16H5zM7.500 7v1.500h9V7zM7.500 10v1.500h9V10zM7.500 13v1.300h6V13zM11 16h2v4.500h-2z'],
  ship:['#9fe6ff','M11.200 3.500h1.600v3c3.500.7 5.700 3.200 6 6.700h-6v1.300H20c-.6 3-2.500 5-5 5H9c-2.500 0-4.400-2-5-5h7.200z'],
  air:['#ffe6a8','M12 3.500c4.800 0 8.500 2.300 8.500 5.300S16.800 14 12 14s-8.500-2.200-8.500-5.200S7.200 3.500 12 3.500zM8.500 15.500h7l-1 4.500h-5z'],
  dun:['#d8b8ff','M4.500 20v-8a7.500 7.500 0 0 1 15 0v8h-4v-7.500a3.500 3.500 0 0 0-7 0V20zM10 16.500h4V18h-4z'],
  tower:['#ffe08a','M7 20V9H5.500V4.500h2.700V6.300h2.300V4.500h3v1.800h2.300V4.500h2.700V9H17v11h-3.300v-4a1.700 1.700 0 0 0-3.400 0v4z'],
  town:['#ffe08a','M12 3.800l9 7.700-1.500 1.700-1-.8V20h-4.700v-4.800h-3.600V20H5.500v-7.600l-1 .8L3 11.500z'],
  talk:['#d8d2c2','M12 4a3.600 3.600 0 1 1 0 7.200A3.600 3.600 0 0 1 12 4zM5 20c0-4.500 3-7.200 7-7.200s7 2.700 7 7.200z']};
const PC={};
function icon(g,k,x,y,r){const c=IC[k];if(!c)return;g.beginPath();g.arc(x,y,r,0,6.283);g.fillStyle='#17110b';g.fill();g.lineWidth=Math.max(1,r*.13);g.strokeStyle=c[0];g.stroke();const s=r*1.36/24;g.save();g.translate(x-12*s,y-12*s);g.scale(s,s);g.fillStyle=c[0];g.fill(PC[k]||(PC[k]=new Path2D(c[1])),k=='acc'?'evenodd':'nonzero');g.restore()}
const kindOf=n=>({raft:'ship',ferry:'ship',airship:'air'})[n.kind]||n.kind;
/* 지도에 놓을 것: [아이콘, 이름, x, y, 순위] */
function marks(k){const L=[],t=TW[k];
  if(t){for(const n of E.NPCS)if(Math.hypot(n.x-t.x,n.y-t.y)<t.r+12){const q=kindOf(n);if(!IC[q])continue;const lab=q=='talk'?n.name.split(' ').pop():q=='hunt'?'게시판':q=='ship'?'여객선':q=='air'?'비행선':n.title.replace(/ · .*/,'');L.push([q,lab,...E.at(n),q=='talk'?3:q=='hunt'?2:1])}return L}
  for(const q of R[k].t||[])L.push(['town',TW[q].n,TW[q].x,TW[q].y,0,q]);for(const d of DG)if(d[3]==k)L.push([d[0]=='용기의 탑'?'tower':'dun',d[0],d[1],d[2],0]);return L}
/* 글자: 어두운 테두리를 두른 또렷한 글자 */
const FONT=(px,b='bold')=>`${b} ${px}px "Gowun Dodum",sans-serif`;
function text(g,t,x,y,px,col,al='center'){g.font=FONT(px);g.textAlign=al;g.textBaseline='middle';g.lineJoin='round';g.lineWidth=Math.max(2.4,px*.26);g.strokeStyle='#120c07';g.strokeText(t,x,y);g.fillStyle=col;g.fillText(t,x,y)}
function arrow(g,x,y,a,r){g.save();g.translate(x,y);g.rotate(a);g.beginPath();g.moveTo(r,0);g.lineTo(-r*.72,r*.7);g.lineTo(-r*.36,0);g.lineTo(-r*.72,-r*.7);g.closePath();g.lineJoin='round';g.lineWidth=r*.52;g.strokeStyle='#120c07';g.stroke();g.fillStyle='#fff';g.fill();g.lineWidth=r*.14;g.strokeStyle='#e2542f';g.stroke();g.restore()}
const face=P=>Math.atan2((P.fx+P.fy)/2,P.fx-P.fy);
/* ---------- 미니맵 ---------- 바탕(C)은 보이는 칸보다 넓게 한 번 그려 두고 옮기기만 함 */
const C=document.createElement('canvas');let CK='',cx0=0,cy0=0,chk=0;
function mini(mx,mm){if(E.lay())return false;const now=performance.now();if(now>chk||!cur){chk=now+250;const n=where();if(n!=cur){cur=n;if(!open_)trim();img(regOf(cur))}}
  const S=SH[cur],W=mm.width,H=mm.height,im=img(cur),P=E.P(),Z=E.zoom(),dpr=W/Math.max(60,mm.clientWidth||98);
  /* 마을에서는 건물이 보이게 가까이, 사냥터에서는 길이 보이게 넓게 */
  const view=(TW[cur]?1750:3300)/Z,s=W/view,x0=S.r[0]*32+OX,y0=S.r[2]*16,x1=S.r[1]*32+OX,y1=S.r[3]*16,vw=view,vh=H/s;
  const px=wx(P.x,P.y),py=wy(P.x,P.y),cl=(v,a,b)=>a>b?(a+b)/2:Math.max(a,Math.min(b,v)),X=cl(px,x0+vw/2,x1-vw/2)-vw/2,Y=cl(py,y0+vh/2,y1-vh/2)-vh/2;
  mx.setTransform(1,0,0,1,0,0);
  if(!im){mx.fillStyle='#17110b';mx.fillRect(0,0,W,H)}else{const cw=Math.ceil(W*1.6),ch=Math.ceil(H*1.6),key=[cur,W,H,Z,dpr].join();
    if(key!=CK||X<cx0||Y<cy0||X+vw>cx0+cw/s||Y+vh>cy0+ch/s){CK=key;cx0=X-(cw/s-vw)/2;cy0=Y-(ch/s-vh)/2;if(C.width!=cw||C.height!=ch){C.width=cw;C.height=ch}const g=C.getContext('2d');g.setTransform(1,0,0,1,0,0);g.fillStyle='#14100c';g.fillRect(0,0,cw,ch);
      const q=S.w/(x1-x0);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.setTransform(s/q,0,0,s/q,(x0-cx0)*s,(y0-cy0)*s);g.drawImage(im,0,0);g.setTransform(1,0,0,1,0,0);
      const r=(TW[cur]?5.8:6.4)*dpr;for(const m of marks(cur)){if(m[0]=='talk')continue;icon(g,m[0],(wx(m[2],m[3])-cx0)*s,(wy(m[2],m[3])-cy0)*s-(TW[cur]?r*.6:0),r)}}
    mx.imageSmoothingEnabled=false;mx.drawImage(C,-Math.round((X-cx0)*s),-Math.round((Y-cy0)*s))}
  arrow(mx,(px-X)*s,(py-Y)*s,face(P),6.2*dpr);
  /* 가는 골드 테두리 */const l=Math.max(1,Math.round(dpr));mx.strokeStyle='#120c07';mx.lineWidth=l*2;mx.strokeRect(0,0,W,H);mx.strokeStyle='#b8925a';mx.lineWidth=l;mx.strokeRect(l*1.5,l*1.5,W-l*3,H-l*3);return true}
/* ---------- 지도 창 ---------- */
let open_=false,ov=null,cv=null,view='world',Zm=1,px_=0,py_=0,hits=[],B=document.createElement('canvas'),BK='',info=null,raf=0,LV=null,dun=null;
/* 지역 레벨: 지금 사는 몬스터에서 한 번만 셈 (한 지역에서 4%보다 적은 종류와 보스는 뺌) */
function levels(){if(LV)return LV;const c={};for(const m of E.mobs){if(m.lay||m.t.guard||m.tmp||m.t.boss)continue;const k=regAt(m.hx,m.hy);if(!k)continue;const o=c[k]||(c[k]={n:0,t:new Map()});o.n++;o.t.set(m.t,(o.t.get(m.t)||0)+1)}
  LV={};for(const k in c){const L=[...c[k].t].filter(e=>e[1]>=c[k].n*.04).sort((a,b)=>b[1]-a[1]);const v=L.map(e=>e[0].lv);LV[k]={lo:Math.min(...v),hi:Math.max(...v),m:L.slice(0,4).map(e=>e[0].name)}}return LV}
const lvT=k=>{const l=levels()[k];return l?`Lv ${l.lo}~${l.hi}`:''};
const css=`#map2Ov{padding:0;overflow:hidden;background:#0b0806;touch-action:none}#map2Ov .mW{position:relative;flex:1;display:flex;flex-direction:column;min-width:0;background:#17110b;border:1px solid #b8925a;box-shadow:inset 0 0 0 2px #17110b,inset 0 0 0 3px #5a4426;box-sizing:border-box}
#map2Ov .mH{display:flex;align-items:center;gap:8px;padding:5px max(8px,env(safe-area-inset-right)) 5px max(12px,env(safe-area-inset-left));background:linear-gradient(#3a2a1a,#241910);border-bottom:1px solid #b8925a;min-height:44px;box-sizing:border-box}
#map2Ov h3{margin:0;font:400 20px/1.1 'SonmatUI','Gowun Batang',serif;letter-spacing:.04em;color:#f1d48a;white-space:nowrap}#map2Ov .mL{font:700 13px/1 'Gowun Dodum',sans-serif;color:#e6d6b4;white-space:nowrap}#map2Ov .mT{margin-left:auto;display:flex;gap:4px}
#map2Ov button{font:700 13px/1 'Gowun Dodum',sans-serif;min-height:34px;min-width:40px;padding:0 12px;border-radius:5px;border:1px solid #7d6238;background:#2a1e13;color:#e9d9b6;cursor:pointer;white-space:nowrap;touch-action:manipulation}#map2Ov button.on{background:#b8925a;border-color:#e2c083;color:#1c1209}#map2Ov button:active{filter:brightness(1.25)}
#map2Ov .mB{position:relative;flex:1;min-height:0}#map2Ov canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab}
#map2Ov .mZ{position:absolute;right:max(8px,env(safe-area-inset-right));bottom:8px;display:flex;flex-direction:column;gap:4px}#map2Ov .mZ button{width:40px;padding:0;min-height:38px;font-size:18px;background:#2a1e13f2}#map2Ov .mZ .me{font-size:11px;line-height:1.15;white-space:normal}
#map2Ov .mI{position:absolute;left:max(8px,env(safe-area-inset-left));bottom:8px;max-width:min(300px,42%);padding:8px 10px;border-radius:5px;border:1px solid #b8925a;background:#1c140cf5;color:#eadcbd;font:13px/1.4 'Gowun Dodum',sans-serif;word-break:keep-all}#map2Ov .mI[hidden]{display:none}#map2Ov .mI b{display:block;font:400 17px/1.25 'SonmatUI','Gowun Batang',serif;color:#f1d48a}#map2Ov .mI em{font-style:normal;font-weight:700;color:#fff3d4}#map2Ov .mI div{display:flex;gap:4px;margin-top:6px}#map2Ov .mI button{min-height:32px}
@media (min-width:1000px) and (min-height:600px){#map2Ov:not(.fs){padding:28px;background:#0b0806d9}#map2Ov .mW{max-width:1500px;margin:auto;height:100%}#map2Ov h3{font-size:24px}#map2Ov .mL{font-size:15px}#map2Ov button{font-size:14px}#map2Ov .mI{font-size:14px}}
@media (max-width:520px){#map2Ov .mH{flex-wrap:wrap}#map2Ov .mI{max-width:calc(100% - 72px)}}
/* 접은 미니맵(폰 가로)을 조금 크게: 98x52 -> 144x77 */
html.ui3.map2 body.touch.dock:not(.port).mmTight:not(.mmBig) #mapbox{grid-template-columns:42px 144px;grid-template-rows:77px}
html.ui3.map2 body.touch.dock:not(.port).mmTight:not(.mmBig) #mapbox #mm{width:144px!important;height:77px!important}
html.ui3.map2 body.touch.dock:not(.port).mmTight:not(.mmBig) #zRow2{width:42px;grid-template-rows:37px 37px}
html.ui3.map2 body.touch.dock:not(.port).mmTight:not(.mmBig) #mmBig,html.ui3.map2 body.touch.dock:not(.port).mmTight:not(.mmBig) #mmZB button{height:37px}
html.map2 #mm{cursor:pointer}`;
function ui(){if(ov)return;const s=document.createElement('style');s.textContent=css;document.head.append(s);document.documentElement.classList.add('map2');
  ov=document.createElement('div');ov.className='ov';ov.id='map2Ov';ov.hidden=true;ov.innerHTML='<div class="mW"><div class="mH"><h3></h3><span class="mL"></span><div class="mT"><button type="button" data-v="town">마을</button><button type="button" data-v="reg">지역</button><button type="button" data-v="world">세계</button><button type="button" class="x">닫기</button></div></div><div class="mB"><canvas></canvas><div class="mI" hidden></div><div class="mZ"><button type="button" class="me">내<br>위치</button><button type="button" aria-label="지도 확대">+</button><button type="button" aria-label="지도 축소">−</button></div></div></div>';
  $('manOv').after(ov);cv=ov.querySelector('canvas');info=ov.querySelector('.mI');ov.querySelector('.x').onclick=()=>E.closeUI();
  ov.querySelector('.mT').onclick=e=>{const v=e.target.dataset&&e.target.dataset.v;if(!v)return;E.click();const b=regOf(view=='world'?where():view);go(v=='world'?'world':v=='reg'?b:(R[b].t||[])[0]||b)};
  const[me,p,m]=ov.querySelectorAll('.mZ button');me.onclick=()=>{E.click();const k=view=='world'||view=='dun'?view:where();if(k!=view)go(k);const P=E.P();if(Zm<1.5)Zm=2;center(P.x,P.y)};p.onclick=()=>zoom(1.5);m.onclick=()=>zoom(1/1.5);
  const tp=new Map();let mv=0,d0=0,z0=1;const pos=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
  cv.addEventListener('pointerdown',e=>{if(e.button>0)return;try{cv.setPointerCapture(e.pointerId)}catch(_){}tp.set(e.pointerId,pos(e));if(tp.size==1)mv=0;else{const[a,b]=[...tp.values()];d0=Math.hypot(a[0]-b[0],a[1]-b[1])||1;z0=Zm;mv=99}e.stopPropagation()});
  cv.addEventListener('pointermove',e=>{const o=tp.get(e.pointerId);if(!o)return;const n=pos(e);tp.set(e.pointerId,n);if(tp.size==1){mv+=Math.hypot(n[0]-o[0],n[1]-o[1]);if(mv>7){const f=fit();px_-=(n[0]-o[0])/f.s;py_-=(n[1]-o[1])/f.s;paint()}}else if(tp.size==2){const[a,b]=[...tp.values()];zoom(z0*Math.hypot(a[0]-b[0],a[1]-b[1])/d0/Zm,[(a[0]+b[0])/2,(a[1]+b[1])/2])}});
  for(const ev of['pointerup','pointercancel'])cv.addEventListener(ev,e=>{const o=tp.get(e.pointerId);tp.delete(e.pointerId);if(o&&ev=='pointerup'&&mv<=7&&!tp.size)tap(pos(e))});
  cv.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY<0?1.2:1/1.2,pos(e))},{passive:false});addEventListener('resize',()=>{if(open_)paint()})}
/* 화면 맞춤: 지도 전체가 들어가는 배율 x 확대 */
const rect=()=>view=='world'?[0,0,42240,21120]:view=='dun'?[0,0,1200,640]:[SH[view].r[0]*32+OX,SH[view].r[2]*16,SH[view].r[1]*32+OX,SH[view].r[3]*16];
function fit(){const w=cv.clientWidth||1,h=cv.clientHeight||1,r=rect();const a=Math.min(w/(r[2]-r[0]),h/(r[3]-r[1])),b=Math.max(w/(r[2]-r[0]),h/(r[3]-r[1])),s=(view=='world'||view=='dun'?a:Math.min(b,a*(TW[view]?1.35:1.06)))*Zm,vw=w/s,vh=h/s,cl=(v,p,q,n)=>q-p<=n?(p+q)/2:Math.max(p+n/2,Math.min(q-n/2,v));px_=cl(px_,r[0],r[2],vw);py_=cl(py_,r[1],r[3],vh);return{w,h,s,x:px_-vw/2,y:py_-vh/2,r}}
function zoom(k,at){const f=fit(),z=Math.max(1,Math.min(view=='world'?5:4,Zm*k));at=at||[f.w/2,f.h/2];const X=f.x+at[0]/f.s,Y=f.y+at[1]/f.s;Zm=z;const w=f.w,h=f.h;px_=X;py_=Y;const g=fit();px_=X-(at[0]-w/2)/g.s;py_=Y-(at[1]-h/2)/g.s;paint()}
function center(x,y){px_=wx(x,y);py_=wy(x,y);paint()}
function go(k){view=k;/* 폰 세로: 옆으로 긴 지도가 가늘어지지 않게 처음부터 내 주위를 크게. 축소하면 전체 */const tall=cv.clientHeight>cv.clientWidth*1.1;Zm=!tall||k=='dun'?1:k=='world'?2:TW[k]?1.6:1.5;const r=rect();px_=(r[0]+r[2])/2;py_=(r[1]+r[3])/2;if(tall&&!E.lay()&&(k=='world'||k==regOf(cur))){const P=E.P();px_=wx(P.x,P.y);py_=wy(P.x,P.y)}info.hidden=true;head();if(k!='dun'&&!img(k,()=>{if(open_&&view==k)paint()})){}
  if(TW[k]){const t=TW[k];px_=wx(t.x,t.y);py_=wy(t.x,t.y)}paint()}
function head(){const h=ov.querySelector('h3'),l=ov.querySelector('.mL'),rk=regOf(view);h.textContent=view=='dun'?E.zone().split(' · ')[0]:name(view);l.textContent=view=='world'?'지역을 누르면 정보가 나와요':view=='dun'?'':TW[view]?'안전한 마을':'몬스터 '+lvT(view);
  for(const b of ov.querySelectorAll('[data-v]')){const v=b.dataset.v;b.classList.toggle('on',v=='world'?view=='world':v=='town'?!!TW[view]:!!R[view]);b.hidden=v=='town'&&!((R[rk]||R[regOf(cur)||'dawn']).t)}}
/* 겹치지 않는 자리에만 이름을 씀 */
function placer(){const put=[];return(x,y,w,h,force)=>{const b=[x-w/2,y-h/2,x+w/2,y+h/2];if(!force&&put.some(p=>b[0]<p[2]&&b[2]>p[0]&&b[1]<p[3]&&b[3]>p[1]))return false;put.push(b);return true}}
function paint(){if(!open_||raf)return;raf=requestAnimationFrame(()=>{raf=0;if(open_)draw()})}
function poly(g,k,f){const p=D.poly[k];g.beginPath();const n=p.length/2,q=i=>{i=(i%n)*2;return[(wx(p[i],p[i+1])-f.x)*f.s,(wy(p[i],p[i+1])-f.y)*f.s]};for(let i=0;i<n;i++){/* 짧은 톱니는 둥글게, 긴 직선 경계는 그대로 */const a=q(i),b=q(i+1),c=q(i+2),l=Math.hypot(b[0]-a[0],b[1]-a[1]),m=Math.hypot(c[0]-b[0],c[1]-b[1]),u=Math.min(.5,14/l),v=Math.min(.5,14/m);if(!i)g.moveTo(b[0]+(a[0]-b[0])*u,b[1]+(a[1]-b[1])*u);else g.lineTo(b[0]+(a[0]-b[0])*u,b[1]+(a[1]-b[1])*u);g.quadraticCurveTo(b[0],b[1],b[0]+(c[0]-b[0])*v,b[1]+(c[1]-b[1])*v)}g.closePath()}
function route(g,f,L,col){g.beginPath();L.forEach(([x,y],i)=>{const X=(wx(x,y)-f.x)*f.s,Y=(wy(x,y)-f.y)*f.s;i?g.lineTo(X,Y):g.moveTo(X,Y)});g.lineCap='round';g.setLineDash([]);g.lineWidth=4;g.strokeStyle='#120c07aa';g.stroke();g.setLineDash([6,6]);g.lineWidth=2;g.strokeStyle=col;g.stroke();g.setLineDash([])}
/* 바탕+이름은 옆 캔버스(B)에 그려 두고, 내 화살표만 다시 그림 */
function base(f,dpr){const g=B.getContext('2d'),W=Math.round(f.w*dpr),H=Math.round(f.h*dpr);if(B.width!=W||B.height!=H){B.width=W;B.height=H}g.setTransform(1,0,0,1,0,0);g.fillStyle='#14100c';g.fillRect(0,0,W,H);hits=[];
  const im=view=='dun'?dun&&dun.c:img(view);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  if(im){const q=f.s*(f.r[2]-f.r[0])/(im.naturalWidth||im.width)*dpr;g.setTransform(q,0,0,q,(f.r[0]-f.x)*f.s*dpr,(f.r[1]-f.y)*f.s*dpr);g.drawImage(im,0,0)}g.setTransform(dpr,0,0,dpr,0,0);
  if(!im&&view!='dun')text(g,'지도를 펼치는 중…',f.w/2,f.h/2,15,'#e6d6b4');if(view=='dun')return;
  const X=(x,y)=>(wx(x,y)-f.x)*f.s,Y=(x,y)=>(wy(x,y)-f.y)*f.s,big=f.w>1000&&f.h>560,fz=big?15:12.5,ir=big?13:10.5,put=placer(),here=where();
  if(view=='world'){const hk=regOf(here),tiny=f.s*42240<620/* 폰 세로 전체 보기: 지역 이름만 */;const rt=E.routes();route(g,f,rt.ship1,'#9fe6ff');route(g,f,rt.ship2,'#9fe6ff');route(g,f,rt.air,'#ffe08a');
    poly(g,hk,f);g.lineJoin='round';g.lineWidth=5;g.strokeStyle='#120c07';g.stroke();g.lineWidth=2.5;g.strokeStyle='#ffd873';g.stroke();
    if(info._k&&!info.hidden&&info._k!=hk){poly(g,info._k,f);g.lineWidth=2;g.strokeStyle='#fff3d4';g.stroke()}
    for(const t in TW){const w=TW[t],x=X(w.x,w.y),y=Y(w.x,w.y);if(!tiny)put(x,y,ir*1.8,ir*1.8,true);icon(g,'town',x,y,ir*(tiny?.6:.82));hits.push([x,y,20,()=>card(w.k,t)])}
    for(const d of DG){const x=X(d[1],d[2]),y=Y(d[1],d[2]);if(!tiny)put(x,y,ir*1.7,ir*1.7,true);icon(g,d[0]=='용기의 탑'?'tower':'dun',x,y,ir*(tiny?.55:.74))}
    for(const[k,x,y]of[['ship',...rt.s1],['ship',...rt.s2],['ship',...rt.s3],['air',...rt.a]]){const a=X(x,y),b=Y(x,y);if(!tiny)put(a,b,ir*1.7,ir*1.7,true);icon(g,k,a,b,ir*(tiny?.5:.74))}
    for(const k in R){const a=R[k].at,F=tiny?11:fz+(big?3:1.5);g.font=FONT(F);const n=R[k].n,w=Math.max(g.measureText(n).width,tiny?0:60)+(tiny?2:6),h=F*(tiny?1.1:2.3);for(const[dx,dy]of[[0,0],[0,-.6],[0,.6],[0,-1],[0,1],[.5,0],[-.5,0],[.5,.7],[-.5,.7],[0,1.5],[0,-1.5]]){const x=X(...a)+dx*w,y=Y(...a)+dy*h;if(!put(x,y,w,h))continue;text(g,n,x,tiny?y:y-F*.5,F,k==hk?'#ffe08a':'#fff6e2');if(!tiny)text(g,lvT(k),x,y+F*.62,F*.82,'#e8d3a4');break}}
    if(!tiny)for(const t in TW){const w=TW[t],n=w.n,x=X(w.x,w.y),y=Y(w.x,w.y);g.font=FONT(fz*.92);const tw=g.measureText(n).width+4;for(const[dx,dy]of[[0,1],[0,-1],[1,0],[-1,0]]){const a=x+dx*(tw/2+ir),b=y+dy*(ir+fz*.55);if(put(a,b,tw,fz)){text(g,n,a,b,fz*.92,'#ffe9b0');break}}}
    if(!tiny)for(const d of DG){const n=d[0].replace('어둠의 ',''),x=X(d[1],d[2]),y=Y(d[1],d[2]);g.font=FONT(fz*.92);const tw=g.measureText(n).width+4;for(const[dx,dy]of[[0,1],[0,-1],[1,0],[-1,0]]){const a=Math.min(f.w-tw/2-2,x+dx*(tw/2+ir)),b=y+dy*(ir+fz*.5);if(put(a,b,tw,fz)){text(g,n,a,b,fz*.92,'#e2ccff');break}}}
    /* 범례: 지도 밖 빈 왼쪽 위 */
    [['town','마을'],['dun','던전'],['ship','여객선'],['air','비행선']].forEach(([k,n],i)=>{const x=ir+10,y=ir+12+i*(ir*2+7);icon(g,k,x,y,ir*.8);text(g,n,x+ir+4,y,fz*.96,'#e6d6b4','left')});
    return}
  const ML=marks(view).sort((a,b)=>a[4]-b[4]),up=TW[view]?ir*.5:0;for(const m of ML)if(m[0]!='talk')put(X(m[2],m[3]),Y(m[2],m[3])-up,ir*1.9,ir*1.9,true);
  /* 다른 지역으로 이어지는 자리: 화살표 꼬리표. 지도 밖이면 가장자리에 붙임 */
  if(R[view]){const ct=R[view].at;for(const[k,x,y,how]of R[view].out){const n=(how=='ship'?'여객선 · ':how=='air'?'비행선 · ':'')+R[k].n;g.font=FONT(fz);const w=g.measureText(n).width+(how?14:28),h=fz+9;let a=X(x,y),b=Y(x,y);if(a<-8||b<-8||a>f.w+8||b>f.h+8)continue;const an=Math.atan2(wy(x,y)-wy(...ct),wx(x,y)-wx(...ct)),qx=a,qy=b;if(how){icon(g,how,qx,qy,ir);put(qx,qy,ir*2,ir*2,true)}
      let ok=false;for(const e of[1,1.5,2.1,.4,-1,-1.6]){a=qx+Math.cos(an)*e*(w*.5+(how?ir:0));b=qy+Math.sin(an)*e*(h+(how?ir*.4:0));a=Math.max(w/2+4,Math.min(f.w-w/2-52,a));b=Math.max(h/2+4,Math.min(f.h-h/2-4,b));if(put(a,b,w,h)){ok=true;break}}if(!ok)continue;
      g.beginPath();g.roundRect(a-w/2,b-h/2,w,h,4);g.fillStyle='#1c140c';g.fill();g.lineWidth=1;g.strokeStyle='#d9b878';g.stroke();g.font=FONT(fz);g.textAlign='left';g.textBaseline='middle';g.fillStyle='#ffe9b8';g.fillText(n,a-w/2+7,b+.5);if(!how){/* 나가는 쪽 꺾쇠 (흰 화살표는 나에게만 씀) */g.save();g.translate(a+w/2-12,b);g.rotate(an);const c=fz*.32;g.beginPath();g.moveTo(-c*.6,-c);g.lineTo(c*.7,0);g.lineTo(-c*.6,c);g.lineWidth=2.4;g.lineCap=g.lineJoin='round';g.strokeStyle='#ffc95e';g.stroke();g.restore()}hits.push([a,b,w/2+4,()=>go(k),h/2+8])}}
  for(const m of ML){const x=X(m[2],m[3]),y=Y(m[2],m[3])-up;if(m[0]=='talk'){if(Zm<1.4&&!big||!put(x,y,ir*1.2,ir*1.2))continue;icon(g,'talk',x,y,ir*.62)}else icon(g,m[0],x,y,ir);const F=m[0]=='talk'?fz*.88:fz*(m[4]?1:1.08);g.font=FONT(F);const w=g.measureText(m[1]).width+4;for(const[dx,dy]of[[0,1],[0,-1],[1,0],[-1,0],[1,.7],[-1,.7]]){const a=x+dx*(w/2+ir+1),b=y+dy*(ir+F*.6);if(!put(a,b,w,F+1))continue;text(g,m[1],a,b,F,m[0]=='talk'?'#ded6c2':m[4]?'#fff6e2':'#ffe08a');break}if(m[5])hits.push([x,y,22,()=>go(m[5])])}
  if(R[view])for(const[n,x,y]of R[view].in){const F=fz*1.04;g.font=FONT(F);const w=g.measureText(n).width+6,b=Y(x,y);let a=X(x,y);if(a>-w/2&&a<f.w+w/2)a=Math.max(w/2+4,Math.min(f.w-w/2-4,a));for(const dy of[0,-1.2,1.2,-2.2,2.2])if(put(a,b+dy*F,w,F+3)){text(g,n,a,b+dy*F,F,'#f0ead8');break}}}
function draw(){const f=fit(),dpr=Math.min(3,window.devicePixelRatio||1),key=[view,f.w,f.h,f.s.toFixed(6),f.x.toFixed(1),f.y.toFixed(1),info.hidden?'':info._k,!!(view=='dun'||img(view)),document.fonts?.status].join();if(key!=BK){BK=key;base(f,dpr)}
  if(cv.width!=B.width||cv.height!=B.height){cv.width=B.width;cv.height=B.height}const g=cv.getContext('2d');g.setTransform(1,0,0,1,0,0);g.drawImage(B,0,0);g.setTransform(dpr,0,0,dpr,0,0);
  const P=E.P();let X,Y;if(view=='dun'){const q=dun.pt(P.x,P.y);X=q[0]*8;Y=q[1]*8}else{X=wx(P.x,P.y);Y=wy(P.x,P.y);if(E.lay())return}
  const a=(X-f.x)*f.s,b=(Y-f.y)*f.s;if(a>-20&&b>-20&&a<f.w+20&&b<f.h+20)arrow(g,a,b,face(P),f.w>1000?13:10.5)}
/* 세계 지도에서 지역을 누르면 나오는 설명 */
function card(k,t){info._k=k;const l=levels()[k],me=E.P().lv;info.innerHTML=`<b>${R[k].n}</b><em>${l?`권장 레벨 ${l.lo}~${l.hi}`:''}</em>${l?` · 내 레벨 ${me}`:''}<br>${l?l.m.join(', '):''}${R[k].t?`<br>마을: ${R[k].t.map(q=>TW[q].n).join(', ')}`:''}${DG.filter(d=>d[3]==k).map(d=>`<br>던전: ${d[0]}`).join('')}<div><button type="button" class="on">${t?"마을":"지역"} 지도 보기</button></div>`;info.hidden=false;info.querySelector('button').onclick=()=>{E.click();go(t||k)};paint()}
function tap([x,y]){for(let i=hits.length-1;i>=0;i--){const h=hits[i];if(Math.abs(x-h[0])<=h[2]&&Math.abs(y-h[1])<=(h[4]||h[2])){E.click();h[3]();return}}
  if(view=='world'){const f=fit(),u=(f.x+x/f.s-OX)/32,v=(f.y+y/f.s)/16,k=regAt((u+v)/2,(v-u)/2);if(k){E.click();card(k)}else{info.hidden=true;paint()}}}
function open(v){ui();if(open_)return E.closeUI();dun=E.lay()?E.dun():null;cur=E.lay()?cur:where();E.showUI('map2Ov');open_=true;go(v||(E.lay()?'dun':cur));
  /* 창이 어떻게 닫히든(닫기, Esc, 다른 창) 뒷정리 */const mo=new MutationObserver(()=>{if(ov.hidden){mo.disconnect();open_=false;B.width=B.height=cv.width=cv.height=1;BK='';dun=null;trim()}});mo.observe(ov,{attributeFilter:['hidden']})}
function apply(e){E=e;ui();const mm=$('mm');let d=null;mm.title='누르면 지도가 크게 열려요';mm.addEventListener('pointerdown',e=>{d=d&&d.id!=e.pointerId&&performance.now()-d.t<600?{id:-1}:{id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now()}},true);
  /* PC에서는 미니맵 상자가 마우스를 붙잡아(상자 끌기) 클릭이 상자로 오므로 상자에서 받음. 끌었으면 열지 않음 */$('mapbox').addEventListener('click',e=>{const q=d;d=null;if(!q||q.id<0||Math.hypot(e.clientX-q.x,e.clientY-q.y)>8||performance.now()-q.t>600)return;e.stopPropagation();open()});const k=$('kM');if(k){k.textContent='M';$('kMt').textContent='지도 열기/닫기 (미니맵을 눌러도 열려요)';const a=document.createElement('dt'),b=document.createElement('dd');a.textContent='N';b.textContent='배경음악 켜기/끄기';$('kMt').after(a,b)}ready=true}
return{on:true,apply,mini,open,go:k=>go(k),where,card:k=>card(k),get state(){return{open:open_,view,cur,Zm,ims:[...IM.keys()]}}}})();
