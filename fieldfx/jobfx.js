/* 손맛 온라인 · 10레벨 전직 연출 (fieldfx/jobfx.js, 빌드 489, 기본 OFF)
   일반 레벨업(약 1.8초 금빛 기둥)과 확실히 다른, 약 4초짜리 전직 전용 연출입니다. 모두 우리 손으로 짠 코드와 그림입니다.
     0.0~1.0초 ① 전직 시작: 발밑에 직업 마법진이 한 바퀴 그려지며 나타나고, 가장자리에서 빛 알갱이가 천천히 올라옴
     1.0~2.0초 ② 각성: 빛 알갱이가 몸을 감싸 돌며 올라가고, 1.35초에 빛 기둥이 솟음. 기둥이 가장 밝은 1.55초에 새 직업 모습으로 바뀜
     2.0~3.0초 ③ 직업 각성 자세: 무기를 들어 올린 자세를 유지. 여명기사 금빛 불꽃, 숲그림자 바람과 나뭇잎 회오리, 별술사 지팡이 끝 작은 마법진
     3.0~4.2초 ④ 전직 완료: 직업별 원형 파동(금빛 충격파 / 나뭇잎 돌풍 / 마력 폭발)과 머리 위 직업 이름, 이어서 평소 서기 자세로 돌아감
   지키는 것: 전직 판정·능력치·보상·저장은 index.html pickCls가 연출 시작 전에 그대로 끝냄(저장 먼저). 이 파일은 그림과 소리 차례만 다룸.
     연출 중 접속이 끊겨도 이미 저장된 전직 결과가 유지되고, 다시 들어오면 연출 없이 새 직업으로 보임.
   주변 유저: 다른 유저의 직업이 견습 모험가 → 전직 직업으로 바뀌는 것을 보는 쪽 화면에서 알아채 같은 연출을 그 유저 자리에 보여 줌(소리 없음).
     서버·Firebase·보내는 데이터는 바꾸지 않음.
   움직이거나 공격하면 그 자리에서 0.3초 만에 조용히 끝나고 바로 새 모습으로 돌아감(조작을 막지 않음).
   선명함 우선: 화면 전체를 덮는 빛·블러·뿌연 막 없음. 마법진·파동은 또렷한 가는 선, 빛은 몸 둘레 작은 범위만.
   그림은 처음 한 번 직업별로 작은 캔버스에 구워 두고 매 프레임은 drawImage와 짧은 선만 그림. 폰·저화질에서 알갱이 수를 줄임.
   ?jobfx=2 는 내 화면에 큰 전직 무대(fieldfx/jobfx2.js)를 먼저 보여 주고, 이 파일의 마무리 자세로 이어짐.
   빌드 489: 실기기 확인용으로 기본 OFF. 주소 뒤에 ?jobfx=1 이 있을 때만 켜짐(그 밖에는 예전 전직: 금빛 알갱이 + '전직!' 글자). 기본 ON 전환은 운영자 최종 승인 뒤. */
(function(){'use strict';
if(!/[?&]jobfx=[12]\b/.test(location.search)){window.JOBFX=null;return}
const T_SWAP=1.55,T_DONE=3.0,T_END=4.2,T_POSE=3.45,T_IDLE=3.6;
let clock=()=>performance.now()/1000;
const ST=new WeakMap(),JC=new WeakMap(),JL=new WeakMap();const LIVE=new Set();
const PAL={
  knight:{nm:'여명기사',c:'255,204,84',l:'255,246,206',d:'214,138,26',txt:'#ffe08a'},
  elf:{nm:'숲그림자',c:'72,226,150',l:'226,255,236',d:'28,150,92',txt:'#9af5c4'},
  mage:{nm:'별술사',c:'150,128,255',l:'238,232,255',d:'92,70,222',txt:'#cdbfff'}};
/* the raised-weapon frame of each class's attack sheet (S row): knight sword held high, bow drawn, staff raised */
const POSE={knight:t=>1,elf:t=>t<2.2?3:t<T_DONE?4:5,mage:t=>t>=T_DONE&&t<3.3?3:1};
const hash=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)};
const sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const eo=x=>x<=0?0:x>=1?1:1-Math.pow(1-x,3);

/* ---------- baked sprites (once per class) ---------- */
const SPR={};
function mk(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c}
function rg(g,r,st){const q=g.createRadialGradient(0,0,0,0,0,r);st.forEach(([o,c])=>q.addColorStop(o,c));return q}
/* z: how many times larger than 256 px to bake it (the big stage in jobfx2.js needs a sharp large one) */
function bakeCirc(cls,z){const p=PAL[cls];return mk(Math.round(256*z),Math.round(256*z),(g)=>{g.scale(z,z);g.translate(128,128);g.lineCap='round';g.lineJoin='round';
    const lines=(col,lw)=>{g.strokeStyle=col;g.fillStyle=col;
      const ring=(r,w)=>{g.lineWidth=w*lw;g.beginPath();g.arc(0,0,r,0,6.283);g.stroke()};
      ring(120,2.4);ring(112,1.1);ring(74,1.5);ring(40,1.2);
      /* tick band between the outer rings */
      g.lineWidth=1.3*lw;for(let i=0;i<36;i++){const a=i/36*6.283,r0=i%3?114.5:113,r1=i%3?118:119;g.beginPath();g.moveTo(Math.cos(a)*r0,Math.sin(a)*r0);g.lineTo(Math.cos(a)*r1,Math.sin(a)*r1);g.stroke()}
      /* rune band: our own small glyphs, a different set per class */
      const gl=cls=='knight'?[0,1,4]:cls=='elf'?[2,3,5]:[0,3,6];
      for(let i=0;i<16;i++){const a=i/16*6.283;g.save();g.rotate(a);g.translate(0,-93);g.lineWidth=1.6*lw;g.beginPath();const t=gl[(i*5+1)%3];
        if(t==0){g.moveTo(0,-8);g.lineTo(0,8);g.moveTo(-5,-3);g.lineTo(5,-3)}
        else if(t==1){g.moveTo(-5,6);g.lineTo(0,-7);g.lineTo(5,6);g.moveTo(-3,1);g.lineTo(3,1)}
        else if(t==2){g.moveTo(0,8);g.quadraticCurveTo(-7,0,0,-8);g.quadraticCurveTo(7,0,0,8);g.moveTo(0,6);g.lineTo(0,-5)}
        else if(t==3){g.arc(0,0,5,.6,5.7);g.moveTo(0,-1.5);g.arc(0,0,1.5,0,6.283)}
        else if(t==4){g.moveTo(-5,-6);g.lineTo(5,-6);g.moveTo(0,-6);g.lineTo(0,7);g.moveTo(-4,7);g.lineTo(4,7)}
        else if(t==5){g.moveTo(-6,5);g.quadraticCurveTo(0,-10,6,5)}
        else{g.moveTo(0,-8);g.lineTo(2,-2);g.lineTo(8,0);g.lineTo(2,2);g.lineTo(0,8);g.lineTo(-2,2);g.lineTo(-8,0);g.lineTo(-2,-2);g.closePath()}
        g.stroke();g.restore()}
      /* the class sigil inside the middle ring */
      g.lineWidth=1.6*lw;
      if(cls=='knight'){/* sword over a crest and four rays */
        g.beginPath();g.moveTo(0,-62);g.lineTo(5,-48);g.lineTo(5,26);g.lineTo(-5,26);g.lineTo(-5,-48);g.closePath();g.stroke();
        g.beginPath();g.moveTo(-22,26);g.lineTo(22,26);g.moveTo(0,26);g.lineTo(0,46);g.stroke();
        g.beginPath();g.moveTo(-34,-30);g.lineTo(34,-30);g.lineTo(30,8);g.quadraticCurveTo(22,40,0,56);g.quadraticCurveTo(-22,40,-30,8);g.closePath();g.stroke();
        for(let i=0;i<4;i++){const a=i/4*6.283+.785;g.beginPath();g.moveTo(Math.cos(a)*46,Math.sin(a)*46);g.lineTo(Math.cos(a)*68,Math.sin(a)*68);g.stroke()}}
      else if(cls=='elf'){/* three leaves turning round a centre: wind */
        for(let i=0;i<3;i++){g.save();g.rotate(i/3*6.283);g.beginPath();g.moveTo(0,-8);g.quadraticCurveTo(26,-30,10,-66);g.quadraticCurveTo(-14,-36,0,-8);g.stroke();
          g.beginPath();g.moveTo(1,-14);g.quadraticCurveTo(6,-38,9,-58);g.stroke();
          g.beginPath();g.arc(0,0,58,-2.0,-1.1);g.stroke();g.restore()}
        g.beginPath();g.arc(0,0,8,0,6.283);g.stroke()}
      else{/* eight-point star in a turned square */
        g.beginPath();for(let i=0;i<=16;i++){const a=i/16*6.283-1.5708,r=i%2?26:70;g[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}g.stroke();
        g.save();g.rotate(.785);g.strokeRect(-36,-36,72,72);g.restore();g.strokeRect(-36,-36,72,72);
        for(let i=0;i<8;i++){const a=i/8*6.283;g.beginPath();g.arc(Math.cos(a)*57,Math.sin(a)*57,2.6*lw,0,6.283);g.fill()}}};
    /* faint fill, a narrow coloured lift, then the sharp line on top */
    g.fillStyle=rg(g,124,[[0,`rgba(${p.c},.10)`],[.7,`rgba(${p.c},.07)`],[.97,`rgba(${p.c},.16)`],[1,`rgba(${p.c},0)`]]);g.beginPath();g.arc(0,0,124,0,6.283);g.fill();
    g.save();g.shadowColor=`rgba(${p.c},1)`;g.shadowBlur=4;lines(`rgba(${p.c},.75)`,2.2);g.restore();
    lines(`rgba(${p.l},.95)`,1)});}
function spr(cls){if(SPR[cls])return SPR[cls];const p=PAL[cls],S={};
  /* the class circle seen from straight above: crisp thin lines, a small lift of colour round them (no wide glow) */
  S.circ=bakeCirc(cls,1);
  /* the column: bright narrow core inside a coloured sheath, fading to the sky */
  S.beam=mk(32,256,(g,w,h)=>{for(let i=0;i<w;i++){const d=Math.abs(i-15.5)/16,e=Math.pow(1-d,2.4);const q=g.createLinearGradient(0,h,0,0);
      q.addColorStop(0,`rgba(${p.c},${e})`);q.addColorStop(.5,`rgba(${p.c},${e*.5})`);q.addColorStop(1,`rgba(${p.c},0)`);g.fillStyle=q;g.fillRect(i,0,1,h)}
    const c=g.createLinearGradient(0,h,0,0);c.addColorStop(0,'rgba(255,255,250,.95)');c.addColorStop(.6,`rgba(${p.l},.4)`);c.addColorStop(1,`rgba(${p.l},0)`);g.fillStyle=c;g.fillRect(14,0,4,h)});
  /* small mote: hard bright core, short halo */
  S.dot=mk(16,16,(g)=>{g.translate(8,8);g.fillStyle=rg(g,8,[[0,'rgba(255,255,255,1)'],[.28,`rgba(${p.l},.95)`],[.55,`rgba(${p.c},.45)`],[1,`rgba(${p.c},0)`]]);g.fillRect(-8,-8,16,16)});
  /* four-point glint */
  S.star=mk(32,32,(g)=>{g.translate(16,16);g.fillStyle=rg(g,10,[[0,`rgba(${p.l},.8)`],[1,`rgba(${p.c},0)`]]);g.fillRect(-16,-16,32,32);g.fillStyle='rgba(255,255,250,1)';
    g.beginPath();g.moveTo(0,-15);g.lineTo(1.4,-1.4);g.lineTo(15,0);g.lineTo(1.4,1.4);g.lineTo(0,15);g.lineTo(-1.4,1.4);g.lineTo(-15,0);g.lineTo(-1.4,-1.4);g.closePath();g.fill()});
  S.pool=mk(64,64,(g)=>{g.translate(32,32);g.fillStyle=rg(g,32,[[0,`rgba(${p.c},.75)`],[.55,`rgba(${p.c},.25)`],[1,`rgba(${p.c},0)`]]);g.fillRect(-32,-32,64,64)});
  if(cls=='elf'){/* two leaf shapes, solid with a dark edge so they read on grass */
    S.leaf=['#6fdc8e','#c8e86a','#3fb874'].map(col=>mk(18,12,(g)=>{g.translate(9,6);g.fillStyle=col;g.strokeStyle='rgba(16,52,28,.9)';g.lineWidth=1;
      g.beginPath();g.moveTo(-8,0);g.quadraticCurveTo(-1,-6,8,0);g.quadraticCurveTo(-1,6,-8,0);g.closePath();g.fill();g.stroke();
      g.strokeStyle='rgba(255,255,230,.55)';g.beginPath();g.moveTo(-6,0);g.lineTo(6,0);g.stroke()}))}
  if(cls=='mage'){/* the small floating circle at the staff tip */
    S.mini=mk(96,96,(g)=>{g.translate(48,48);g.lineCap='round';const L=(col,lw)=>{g.strokeStyle=col;g.lineWidth=lw;g.beginPath();g.arc(0,0,44,0,6.283);g.stroke();g.lineWidth=lw*.8;g.beginPath();g.arc(0,0,36,0,6.283);g.stroke();
      g.beginPath();for(let i=0;i<=5;i++){const a=i*4/5*3.1416-1.5708;g[i?'lineTo':'moveTo'](Math.cos(a)*34,Math.sin(a)*34)}g.stroke()};
      g.save();g.shadowColor=`rgba(${p.c},1)`;g.shadowBlur=3;L(`rgba(${p.c},.8)`,3);g.restore();L(`rgba(${p.l},1)`,1.4)})}
  return SPR[cls]=S}

/* ---------- state ---------- */
/* ent: the player object (P) or another player's record; the entry lives in a WeakMap so nothing is added to saved or sent data */
function begin(ent,o){const st={t0:clock()-(o.at||0),cls:o.cls,old:o.old||null,neu:o.neu||null,swapped:!o.old,cut:0,fired:{},snd:o.snd||null,done:o.done||null,seed:Math.floor(Math.random()*997),mine:!!o.mine};
  ST.set(ent,st);LIVE.add(st);if(!tickT)tickT=setInterval(tick,120);return st}
function get(ent){const st=ent&&ST.get(ent);if(!st)return null;const t=clock()-st.t0;if(t>T_END||(st.cut&&t-st.cut>.3)){ST.delete(ent);LIVE.delete(st);fire(st,'done');return null}return st}
function fire(st,k){if(st.fired[k])return;st.fired[k]=1;try{if(k=='done'){st.done&&st.done()}else st.snd&&st.snd(k)}catch(e){}}
/* sounds and the closing message keep their beat even when the hero is off screen */
let tickT=0;
function tick(){for(const st of LIVE){const t=clock()-st.t0;if(t>=T_SWAP-.05&&!st.cut)fire(st,'jobB');if(t>=T_END-.15)fire(st,'done');if(t>=T_DONE&&!st.cut)fire(st,'job'+st.cls[0].toUpperCase());if(t>T_END+.5||st.cut){fire(st,'done');LIVE.delete(st)}}
  if(!LIVE.size){clearInterval(tickT);tickT=0}}

/* ---------- drawing helpers ---------- */
let ctx=null,lite=false,cur=null;
const img=(c,x,y,w,h,a)=>{if(a<=.01)return;ctx.globalAlpha=Math.min(1,a);ctx.drawImage(c,x,y,w,h)};
function fadeOf(st,t){return st.cut?Math.max(0,1-(t-st.cut)/.3):1}

/* back half: drawn under the hero sprite (origin at the feet) */
function back(c,lq,mob){const st=get(cur);if(!st)return;ctx=c;lite=!!(mob||lq>0);const t=clock()-st.t0,S=spr(st.cls),p=PAL[st.cls],F=fadeOf(st,t);if(F<=0)return;
  tick();
  ctx.save();ctx.globalCompositeOperation='lighter';
  /* ground: pool, circle drawn round once, then flaring at the finish and fading */
  const ca=(t<.15?t/.15:1)*(1-sm(3.5,T_END,t))*F,R=(34+6*eo(t/.8)+(t>T_DONE?10*eo((t-T_DONE)/.35):0));
  ctx.save();ctx.scale(1,.5);
  img(S.pool,-R*1.5,-R*1.5,R*3,R*3,.32*ca*(1+.6*Math.max(0,1-Math.abs(t-T_DONE)/.4)));
  const rot=t*.35+(t>T_DONE?(t-T_DONE)*.8:0),sweep=Math.min(1,eo(t/.85));
  ctx.save();ctx.rotate(rot);if(sweep<1){ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,R*1.3,-1.5708-rot,-1.5708-rot+sweep*6.283);ctx.closePath();ctx.clip()}
  const flare=t>T_DONE?Math.max(0,1-(t-T_DONE)/.5):0;img(S.circ,-R,-R,R*2,R*2,ca*(.85+.15*Math.sin(t*9)+.5*flare));ctx.restore();
  /* the leading spark that draws the circle */
  if(sweep<1){const a=-1.5708+sweep*6.283;img(S.star,Math.cos(a)*R*.94-7,Math.sin(a)*R*.94-7,14,14,F)}
  /* finishing waves on the ground */
  if(t>=T_DONE)wave(st,t-T_DONE,S,p,F);
  ctx.restore();
  /* column */
  if(t>1.3&&t<2.4){const u=(t-1.3)/1.1,up=Math.min(1,(t-1.3)/.18),a=(t<1.55?1:1-sm(1.55,2.4,t))*F,bw=34-18*sm(1.55,2.3,t),bh=150*up;
    img(S.beam,-bw*1.3,-bh*.75,bw*2.6,bh*.75+3,.28*a);img(S.beam,-bw/2,-bh,bw,bh+3,.9*a)}
  motes(st,t,S,-1,F);
  ctx.restore()}

/* front half: over the hero sprite */
function front(c,lq,mob){const st=get(cur);if(!st)return;ctx=c;lite=!!(mob||lq>0);const t=clock()-st.t0,S=spr(st.cls),p=PAL[st.cls],F=fadeOf(st,t);
  ctx.save();ctx.globalCompositeOperation='lighter';
  if(F>0){motes(st,t,S,1,F);
    /* the change itself: a short flash on the body as the column peaks, kept small so the new look shows at once */
    {const u=(t-(T_SWAP-.06))/.3;if(u>0&&u<1){const z=26+10*u;img(S.pool,-z,-34-z,z*2,z*2,(1-u)*(1-u)*.75*F);img(S.dot,-6,-60-u*20,12,12,(1-u)*F)}}
    /* class glints at the raised weapon */
    if(st.swapped&&t>T_SWAP&&t<3.5){const g=GL[st.cls],pa=sm(T_SWAP,T_SWAP+.25,t)*(1-sm(3.2,3.5,t))*F,pul=1+.25*Math.sin(t*12);
      if(st.cls=='mage'&&S.mini&&!(t>=T_DONE&&t<3.3)){ctx.save();ctx.translate(g[0],g[1]);ctx.scale(1,.55);ctx.rotate(t*1.6);const z=9+2*sm(T_SWAP,2.2,t)+(t>T_DONE?6*eo((t-T_DONE)/.3):0);img(S.mini,-z,-z,z*2,z*2,pa*(t>T_DONE?.5:1));ctx.restore()}
      if(st.cls!='elf'&&!(st.cls=='mage'&&t>=T_DONE&&t<3.3)){const z=(st.cls=='knight'?8:5)*pul*(t>T_DONE-.15&&t<T_DONE+.2?1.6:1);img(S.star,g[0]-z,g[1]-z,z*2,z*2,pa)}}}
  ctx.restore();
  /* the class name over the head, sharp text (normal blending) */
  if(t>T_DONE-.1)title(st,t-(T_DONE-.1),p);
  }
/* glint spots in hero-local game px (S row, raised-weapon frame) */
const GL={knight:[-6,-60],elf:[2,-36],mage:[-11,-53]};

/* rising motes and the spiral round the body; side -1 = behind the hero, 1 = in front */
function motes(st,t,S,side,F){const n=lite?9:16,seed=st.seed;
  /* ① motes rising from the circle's edge */
  for(let i=0;i<n;i++){const d=hash(seed+i)*1.1,tt=t-d;if(tt<0||tt>1.3)continue;const th=hash(seed+i*7)*6.283,sn=Math.sin(th);if((sn<0?-1:1)!=side)continue;
    const u=tt/1.3,r=38*(1-u*.25),x=Math.cos(th)*r,y=sn*r*.5-u*(46+hash(seed+i*3)*26),z=3+hash(seed+i*5)*2.5;img(S.dot,x-z,y-z,z*2,z*2,Math.sin(u*3.1416)*F*(side>0?1:.75))}
  /* ② the spiral: strands climbing round the hero, each a head with a short tail */
  const ns=lite?2:3,tl=lite?3:5;
  for(let j=0;j<ns;j++)for(let q=0;q<tl;q++){const tt=t-1.0-j*.08-q*.035;if(tt<0||tt>1.15)continue;const u=tt/1.15,th=j/ns*6.283+u*9,sn=Math.sin(th);if((sn<0?-1:1)!=side)continue;
    const r=24-u*8,x=Math.cos(th)*r,y=sn*r*.42-u*78-4,z=(q?2.6:4)*(1-q/tl*.5),a=Math.sin(Math.min(1,u*1.3)*3.1416)*(1-q/tl)*F;img(S.dot,x-z,y-z,z*2,z*2,a)}
  /* ③ class motif while the new hero holds the pose */
  if(t>T_SWAP&&t<3.5){const pa=sm(T_SWAP,1.8,t)*(1-sm(3.1,3.5,t))*F;
    if(st.cls=='knight'){/* gold sparks drifting up from the shoulders, thin vertical streaks */
      const m=lite?5:9;for(let i=0;i<m;i++){const per=.7,tt=((t-T_SWAP+hash(seed+i)*per)%per)/per,th=hash(seed+i*11)*6.283,sn=Math.sin(th);if((sn<0?-1:1)!=side)continue;
        const x=Math.cos(th)*(14+hash(seed+i*2)*10),y=sn*6-20-tt*60;if(i%3==0){ctx.globalAlpha=pa*(1-tt)*.9;ctx.strokeStyle=`rgba(${PAL.knight.l},1)`;ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(x,y+12);ctx.lineTo(x,y);ctx.stroke()}else img(S.dot,x-2.5,y-2.5,5,5,pa*(1-tt))}}
    else if(st.cls=='elf'){/* wind: leaves turning round the hero on a rising helix, two thin wind arcs */
      const m=lite?7:12;for(let i=0;i<m;i++){const th=i/m*6.283+(t-T_SWAP)*(4.2+hash(seed+i)*1.4),sn=Math.sin(th);if((sn<0?-1:1)!=side)continue;
        const r=24+hash(seed+i*3)*10,x=Math.cos(th)*r,y=sn*r*.42-8-((i*13)%40)-Math.sin(t*2+i)*4,L=S.leaf[i%3];
        ctx.save();ctx.globalCompositeOperation='source-over';ctx.globalAlpha=pa*(side>0?1:.85);ctx.translate(x,y);ctx.rotate(th*1.7+i);ctx.drawImage(L,-6,-4,12,8);ctx.restore()}
      /* two thin wind arcs round the legs and hips, split so the front part passes in front of the body and the back part behind it */
      ctx.lineWidth=1.1;ctx.strokeStyle=`rgba(${PAL.elf.l},1)`;for(let k=0;k<2;k++){const a0=(t-T_SWAP)*5+k*3.1416,yy=-8-k*20,rx=27-k*4,ry=10-k*2;ctx.globalAlpha=pa*.55;ctx.beginPath();let on=false;
        for(let q=0;q<=10;q++){const a=a0+q/10*1.3;if((Math.sin(a)<0?-1:1)!=side){on=false;continue}const x=Math.cos(a)*rx,y=yy+Math.sin(a)*ry;if(on)ctx.lineTo(x,y);else{ctx.moveTo(x,y);on=true}}ctx.stroke()}}
    else{/* stars orbiting the staff tip, the ground circle answers with a second faint ring */
      const g=GL.mage,m=lite?4:7;for(let i=0;i<m;i++){const th=i/m*6.283+t*3.2,sn=Math.sin(th);if((sn<0?-1:1)!=side)continue;const r=12+4*Math.sin(t*4+i);
        img(S.dot,g[0]+Math.cos(th)*r-2.5,g[1]+sn*r*.5-2.5,5,5,pa)}}}}

/* ④ the closing wave on the ground (already squashed 1:2) */
function wave(st,u,S,p,F){const sh=st.cls;ctx.lineCap='round';
  if(sh=='knight'){/* gold shockwave: two crisp rings and short rays */
    for(let w=0;w<2;w++){const v=(u-w*.12)/.6;if(v<0||v>1)continue;const r=30+eo(v)*120,a=(1-v)*F;ctx.globalAlpha=a;ctx.strokeStyle=`rgba(${p.c},1)`;ctx.lineWidth=4*(1-v)+1;ctx.beginPath();ctx.arc(0,0,r,0,6.283);ctx.stroke();
      ctx.strokeStyle=`rgba(${p.l},1)`;ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(0,0,r-1.5,0,6.283);ctx.stroke()}
    const v=u/.45;if(v<1){ctx.globalAlpha=(1-v)*F;ctx.strokeStyle=`rgba(${p.l},1)`;ctx.lineWidth=2;const n=lite?8:12;for(let i=0;i<n;i++){const a=i/n*6.283+.13,r0=34+v*40,r1=r0+18*(1-v)+6;ctx.beginPath();ctx.moveTo(Math.cos(a)*r0,Math.sin(a)*r0);ctx.lineTo(Math.cos(a)*r1,Math.sin(a)*r1);ctx.stroke()}}}
  else if(sh=='elf'){/* gust: one green ring, leaves thrown outward */
    const v=u/.7;if(v<1){ctx.globalAlpha=(1-v)*F;ctx.strokeStyle=`rgba(${p.c},1)`;ctx.lineWidth=3*(1-v)+.8;ctx.beginPath();ctx.arc(0,0,28+eo(v)*100,0,6.283);ctx.stroke();
      ctx.strokeStyle=`rgba(${p.l},1)`;ctx.lineWidth=1;for(let k=0;k<3;k++){const a0=k*2.094+v*2;ctx.beginPath();ctx.arc(0,0,22+eo(v)*80,a0,a0+1.1);ctx.stroke()}}
    const n=lite?8:14,w=u/1.0;if(w<1)for(let i=0;i<n;i++){const a=i/n*6.283+hash(st.seed+i)*.4,r=30+eo(w)*(70+hash(st.seed+i*3)*50);
      ctx.save();ctx.globalCompositeOperation='source-over';ctx.globalAlpha=(1-w)*F;ctx.translate(Math.cos(a)*r,Math.sin(a)*r-eo(w)*30*hash(st.seed+i*5)*2);ctx.rotate(a+w*8);ctx.scale(1,2);ctx.drawImage(S.leaf[i%3],-7,-2.5,14,5);ctx.restore()}}
  else{/* arcane burst: ring and shards flying out, a second circle opening wide */
    const v=u/.55;if(v<1){ctx.globalAlpha=(1-v)*F;ctx.strokeStyle=`rgba(${p.c},1)`;ctx.lineWidth=3.5*(1-v)+1;ctx.beginPath();ctx.arc(0,0,30+eo(v)*105,0,6.283);ctx.stroke();
      ctx.strokeStyle=`rgba(${p.l},1)`;ctx.lineWidth=1.1;ctx.beginPath();ctx.arc(0,0,27+eo(v)*96,0,6.283);ctx.stroke()}
    const w=u/.8;if(w<1){ctx.save();ctx.rotate(-u*1.5);const z=50+eo(w)*45;img(S.circ,-z,-z,z*2,z*2,(1-w)*.55*F);ctx.restore()}
    const n=lite?6:10,s=u/.6;if(s<1)for(let i=0;i<n;i++){const a=i/n*6.283+.3,r=36+eo(s)*85,z=6*(1-s)+2;img(S.star,Math.cos(a)*r-z,Math.sin(a)*r-z,z*2,z*2,(1-s)*F)}}}

/* the class name pops over the head, then fades; black edge so it reads on snow and sand alike */
function title(st,u,p){if(u>1.3)return;const a=Math.min(1,u/.12)*(u>.95?Math.max(0,1-(u-.95)/.35):1);if(a<=0)return;const s=u<.18?1.3-.3*eo(u/.18):1;
  ctx.save();ctx.globalCompositeOperation='source-over';ctx.globalAlpha*=a;ctx.translate(0,-98);ctx.scale(s,s);ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.lineJoin='round';
  ctx.font="700 15px 'Gowun Batang',serif";ctx.lineWidth=3.2;ctx.strokeStyle='rgba(22,14,6,.92)';ctx.strokeText(p.nm,0,0);ctx.fillStyle=p.txt;ctx.fillText(p.nm,0,0);
  ctx.font="10px 'Gowun Dodum',sans-serif";ctx.lineWidth=2.6;ctx.strokeText('전직 완료',0,13);ctx.fillStyle='#fff6e0';ctx.fillText('전직 완료',0,13);
  /* two short rules either side of the small line */
  ctx.strokeStyle=p.txt;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-34,9.5);ctx.lineTo(-24,9.5);ctx.moveTo(24,9.5);ctx.lineTo(34,9.5);ctx.stroke();ctx.restore()}

/* ---------- the drawn hero during the change: old look before the swap, then the raised-weapon pose ---------- */
const K=window.KSPR;
if(K&&K.pick&&!K.__jobfx){K.__jobfx=1;const oPick=K.pick,oWait=K.wait;
  K.pick=function(look,d,an,walk,k,ent){
    if(ent&&ent!==K&&look){
      /* someone else: notice their class changing from squire, once, while they are on screen */
      if(ent!==K.me){const prev=JC.get(ent);JC.set(ent,look.cls);
        if(prev==='squire'&&PAL[look.cls]&&!ST.get(ent)){const old=JL.get(ent);begin(ent,{cls:look.cls,old:old&&K.has(old)?old:null,neu:look})}
        if(look.cls==='squire')JL.set(ent,{g:look.g,cls:'squire',eq:Object.assign({},look.eq)})}
      cur=ent;const st=get(ent);
      if(st){const t=clock()-st.t0;
        if(an!=='idle'&&an!=='hit'&&t>.25&&!st.cut){st.cut=t;st.swapped=true}
        if(!st.swapped&&t>=T_SWAP&&(!st.neu||K.has(st.neu,st.mine)||t>3.2))st.swapped=true;
        if(!st.swapped&&st.old)return oPick.call(K,st.old,d,an,walk,k,ent);
        if(!st.cut&&t>=T_SWAP&&t<T_IDLE&&an==='idle'){return oPick.call(K,look,2,'sA',walk,t<T_POSE?POSE[st.cls](t):0,ent)}}}
    else cur=null;
    return oPick.apply(K,arguments)};
  /* your own hero: while the old look is still showing, do not wait for the new set to arrive */
  K.wait=function(look,mine){if(mine&&K.me){const st=ST.get(K.me);if(st&&!st.swapped&&st.old&&K.has(st.old,true))return false}return oWait.apply(K,arguments)}}

window.JOBFX={on:true,PAL,bakeCirc,
  /* called by pickCls after the change is saved: o = {cls, old, neu, snd(name), done(), at: seconds already played} */
  start(ent,o){if(!ent||!PAL[o.cls])return false;if(o.neu&&K)try{K.has(o.neu,true)}catch(e){}
    const st=begin(ent,{...o,mine:true,old:o.old&&K&&K.has(o.old,true)?o.old:null});fire(st,'jobA');return true},
  back,front,
  active:ent=>!!get(ent),live:()=>LIVE.size,
  /* test harness only: drive the clock by hand for frame-by-frame captures */
  setClock(f){clock=f||(()=>performance.now()/1000)}};
})();
