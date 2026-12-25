/* 손맛 온라인 · 필드 전직 연출 (fieldfx/jobfx3.js, ?jobfx=3, 기본 OFF)
   전직은 게임 화면을 벗어나는 일이 아니라, 캐릭터가 서 있는 그 자리에서 약 2초 동안 일어나는 일이다.
     0.0~0.5초 기운이 발밑으로 모인다 · 0.5~1.0초 몸을 감싸며 솟는다 · 1.0초 외형이 바뀐다 · 1.5~2.0초 마지막 빛이 흩어진다
       여명기사: 발밑 금빛 충격파 → 금빛 기둥 → 갑옷과 무기에 한 번 번쩍임, 쇳소리
       숲그림자: 발밑 녹색 바람 → 몸을 감는 바람과 도는 나뭇잎 → 바람이 밖으로 흩어짐, 활시위 소리
       별술사: 발밑 보랏빛 마법진 → 오르는 별빛과 수정 조각 → 지팡이 끝에서 퍼지는 빛, 마법 소리
   지키는 것: 화면을 가리거나 어둡게 하지 않고, 카메라와 조작과 몬스터를 건드리지 않는다. 이펙트는 움직이는 캐릭터를 따라간다.
     직업·장비·저장은 index.html pickCls 가 이 연출보다 먼저 끝낸다. 이 파일은 그림과 소리만 맡고 체력, 피해, 저장 값을 읽지도 쓰지도 않는다.
     주변 유저의 전직은 그 유저의 직업이 견습에서 바뀌는 것을 보는 쪽 화면에서 알아채 같은 자리에 같은 이펙트를 보인다(소리 없음, 보내는 데이터 추가 없음).
   그림: art/field/jobfx_<직업>.webp (우리 게임을 기준으로 새로 그린 손그림, 4칸×2줄). 전직 창에서 직업을 고를 때 한 장만 읽는다.
   다시 쓰기: 직업 하나는 SCENE 의 함수 하나와 그림 한 장이다. 40레벨 2차 전직은 여기에 이름과 그림을 더하고 z(크기)만 키우면 된다.
   예전 방식은 그대로 보관한다: ?jobfx=1 필드 4초판(jobfx.js), ?jobfx=2 전체 화면 무대(jobfx2.js). */
(function(){'use strict';
if(!/[?&]jobfx=3\b/.test(location.search))return;
const SWAP=1,END=2,LATE=2.6/* the new look may still be loading: wait for it this long */,CW=288,CH=384;
let clock=()=>performance.now()/1000;
const PAL={knight:{nm:'여명기사',l:'255,196,92'},elf:{nm:'숲그림자',l:'130,230,140'},mage:{nm:'별술사',l:'176,136,255'}};
const cl=(a,b,x)=>Math.min(1,Math.max(0,(x-a)/(b-a))),sm=(a,b,x)=>{x=cl(a,b,x);return x*x*(3-2*x)},eo=x=>1-Math.pow(1-Math.min(1,Math.max(0,x)),3);
const hash=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)};

/* ---------- pictures: one sheet per class; F is its top row with the middle thinned, for the half drawn over the hero ---------- */
const SH={};
/* the half in front of the hero, by class: how strong at the sides, over the body, over the feet */
const VEIL={knight:[.9,.09,.42],elf:[.6,.03,.3],mage:[.85,.03,.3]};
function art(cls){let s=SH[cls];if(s)return s;s=SH[cls]={ok:0,im:new Image(),F:null};s.im.decoding='async';
  const bake=()=>{/* the sheet is kept as a canvas: a picture is decoded again at its first draw, a pause right as the effect starts */const im=s.im,k=document.createElement('canvas');k.width=CW*4;k.height=CH*2;k.getContext('2d').drawImage(im,0,0);s.im=k;const c=document.createElement('canvas');c.width=CW*4;c.height=CH;const g=c.getContext('2d');g.drawImage(s.im,0,0,CW*4,CH,0,0,CW*4,CH);g.globalCompositeOperation='destination-in';
    /* per cell: strong at the two sides, almost nothing over the body and face, little over the feet, so the hero and where they stand always show */const[sd,bd,ft]=VEIL[cls];
    const m=document.createElement('canvas');m.width=CW;m.height=CH;const q=m.getContext('2d');let r=q.createLinearGradient(50,0,CW-50,0);[[0,sd],[.12,sd],[.27,bd],[.73,bd],[.88,sd],[1,sd]].forEach(([o,a])=>r.addColorStop(o,`rgba(0,0,0,${a})`));q.fillStyle=r;q.fillRect(0,0,CW,CH);
    r=q.createLinearGradient(0,CH*.76,0,CH*.9);r.addColorStop(0,'rgba(0,0,0,0)');r.addColorStop(1,`rgba(0,0,0,${ft})`);q.fillStyle=r;q.fillRect(0,0,CW,CH);
    const w=document.createElement('canvas');w.width=CW*4;w.height=CH;const v=w.getContext('2d');for(let i=0;i<4;i++)v.drawImage(m,i*CW,0);g.drawImage(w,0,0);s.F=c;s.dayIm=s.im;s.dayF=c;s.ok=1};
  s.im.onload=()=>{s.im.onload=null;const go=()=>setTimeout(bake,0);s.im.decode?s.im.decode().then(go,go):go()};
  s.im.onerror=()=>{s.bad=1;setTimeout(()=>{if(SH[cls]===s)delete SH[cls]},4000)};s.im.src=`art/field/jobfx_${cls}.webp?v=1`;return s}

/* the forest green sinks into dark grass at night: a second pair of canvases, a little brighter, made the first time it is needed at night. Day keeps the painted colour */
const GAIN={elf:.19};
function tone(s,cls){const k=GAIN[cls]&&window.DAYNIGHT&&DAYNIGHT.k>.5;if(k&&!s.nIm){const up=c=>{const o=document.createElement('canvas');o.width=c.width;o.height=c.height;const g=o.getContext('2d');g.drawImage(c,0,0);g.globalCompositeOperation='lighter';g.globalAlpha=GAIN[cls];g.drawImage(c,0,0);return o};s.nIm=up(s.dayIm);s.nF=up(s.dayF)}
  s.im=k?s.nIm:s.dayIm;s.F=k?s.nF:s.dayF}

/* ---------- state: kept beside the player objects, never in them ---------- */
const ST=new WeakMap(),LIVE=new Set(),SEEN=new Map();let cur=null,cd=1/* the way your own hero faces */,tickT=0,E=null;
/* another player's record is made anew whenever they send their whole state, and changing class is just that: so they are known by uid */
function key(ent){if(!ent||!ent.uid)return ent;let s=SEEN.get(ent.uid);if(!s){if(SEEN.size>200)SEEN.delete(SEEN.keys().next().value);SEEN.set(ent.uid,s={cls:'',old:null,at:-9,ent})}s.ent=ent;return s}
function begin(ent,o){ent=key(ent);const st={t0:clock()-(o.at||0),cls:o.cls,old:o.old||null,neu:o.neu||null,swapped:!o.old,sw:o.old?0:SWAP,fired:{},snd:o.snd||null,done:o.done||null,seed:Math.floor(Math.random()*997),mine:!!o.mine};
  art(o.cls);ST.set(ent,st);LIVE.add(st);if(!tickT)tickT=setInterval(tick,60);tick();return st}
/* t runs on past the change only once the new look is really shown */
function T(st){const t=clock()-st.t0;return st.swapped?t-(st.sw-SWAP):Math.min(t,SWAP)}
function get(ent){ent=key(ent);const st=ent&&ST.get(ent);if(!st)return null;if(T(st)>=END){ST.delete(ent);LIVE.delete(st);fin(st);return null}return st}
function fin(st){if(st.fired.done)return;st.fired.done=1;try{st.done&&st.done()}catch(e){}}
/* the game's own sounds by name, so a sound that is replaced later is replaced here too */
const SND3={gather:()=>['jobA'],swap:c=>[{knight:'jobK',elf:'jobE',mage:'jobM'}[c]],end:c=>({knight:['clang',{big:true}],elf:['bow'],mage:['zap']})[c]};
function fire(st,k){if(st.fired[k])return;st.fired[k]=1;try{st.snd&&st.snd(...SND3[k](st.cls))}catch(e){}}
/* sounds keep their beat even when the hero is off screen or the tab draws slowly */
function tick(){for(const st of LIVE){let t=T(st);
    if(!st.swapped&&clock()-st.t0>=SWAP&&(!st.neu||!K||K.has(st.neu,st.mine)||clock()-st.t0>LATE)){st.swapped=true;st.sw=clock()-st.t0;t=SWAP}
    fire(st,'gather');if(t>=SWAP)fire(st,'swap');if(t>=1.45)fire(st,'end');if(t>=END){fin(st);LIVE.delete(st)}}
  if(!LIVE.size){clearInterval(tickT);tickT=0}}

/* ---------- drawing: origin at the hero's feet, plain blending so the paint keeps its own colour on snow, sand and at night ---------- */
let g=null,lite=false,S=null,fr=false,Q=1/* the whole effect's strength: lower while a monster is fighting right here */;
/* a loose piece in front of the hero fades as it crosses the body; h = height over the feet */
const clear=(x,h,lo=.12,w=0)=>fr&&h>2&&h<72?lo+(1-lo)*sm(11+w,21+w,Math.abs(x)):1;
/* top-row picture i standing on the feet, z = size, up = how tall it stands so far (0..1, growing from the ground) */
const FOOT={knight:372,elf:369,mage:344};
function col(cls,i,z,a,up=1,dy=0){if(a<=.01||up<=0)return;const src=fr?S.F:S.im,k=z*.25,w=CW*k,f=FOOT[cls]*k*up;g.globalAlpha=Math.min(1,a)*Q;g.drawImage(src,i*CW,0,CW,CH,-w/2,5-f+dy,w,CH*k*up)}
/* bottom-row picture i centred on x,y; s = px per 288; rot */
function bit(i,x,y,s,a,rot){if(a<=.01||s<=0)return;const h=s*CH/CW;g.globalAlpha=Math.min(1,a)*Q;if(rot){g.save();g.translate(x,y);g.rotate(rot);g.drawImage(S.im,i*CW,CH,CW,CH,-s/2,-h/2,s,h);g.restore()}else g.drawImage(S.im,i*CW,CH,CW,CH,x-s/2,y-h/2,s,h)}
/* a ring painted at the ground's angle, turned on the ground */
function ring(i,s,a,rot){if(a<=.01)return;g.save();g.scale(1,.5);g.rotate(rot||0);g.scale(1,2);bit(i,0,0,s,a);g.restore()}
/* one small piece out of a six-piece cell (three across, two down) */
const SIX={knight:[[176,110,14,40],[39,111,42,119],[141,149,19,75],[175,155,27,49],[92,172,24,80],[216,174,28,68],[186,214,13,37]],elf:[[117,120,54,74],[188,120,61,75],[39,123,56,72],[186,223,71,59],[38,224,54,62],[112,225,59,59]],mage:[[109,98,70,69],[39,103,52,62],[199,103,49,59],[51,192,36,59],[199,200,38,45],[133,205,24,44]]};
function six(cls,j,x,y,s,a,rot){if(a<=.01)return;const[u,v,w,h]=SIX[cls][j%SIX[cls].length],k=s/Math.max(w,h);g.save();g.translate(x,y);if(rot)g.rotate(rot);g.globalAlpha=Math.min(1,a)*Q;g.drawImage(S.im,2*CW+u,CH+v,w,h,-w*k/2,-h*k/2,w*k,h*k);g.restore()}
/* side of an orbiting piece: behind the hero or in front of it */
const on=sn=>(sn>=0)===fr;

const SCENE={
knight(st,t){const n=lite?6:9;
  if(!fr){/* the ring draws in under the feet, then bursts out as the ground shock at the change */
    ring(0,86-22*eo(t/.5),sm(0,.18,t)*(1-sm(.85,1.05,t)),0);
    const u=t-SWAP;if(u>=0&&u<.62){const v=eo(u/.62);ring(0,70+120*v,1-sm(.05,.3,u),0);ring(1,70+150*v,sm(.05,.2,u)*(1-sm(.3,.62,u)),0)}}
  /* splinters of light pulled in to the feet */
  if(t<.62)for(let i=0;i<n;i++){const d=hash(st.seed+i)*.2,u=cl(d,d+.42,t);if(u<=0||u>=1)continue;const th=i/n*6.283+hash(st.seed+i*3)*.6,sn=Math.sin(th);if(!on(sn))continue;const r=52*(1-eo(u))+13;six('knight',i,Math.cos(th)*r,sn*r*.5-6-10*u,15,Math.sin(u*3.14),0)}
  /* the pillar: crown, shoot up, full, shreds */
  const Z=1.06,O=.87;col('knight',0,Z,O*sm(.28,.42,t)*(1-sm(.56,.66,t)),sm(.28,.5,t));col('knight',1,Z,O*sm(.5,.58,t)*(1-sm(.74,.84,t)),.45+.55*sm(.5,.72,t));
  col('knight',2,Z,O*sm(.72,.84,t)*(1-sm(1.16,1.4,t)),.75+.25*sm(.72,.9,t));col('knight',3,Z,O*sm(1.16,1.34,t)*(1-sm(1.55,1.95,t)),1,-14*sm(1.3,1.95,t));
  /* the last glint runs over the new armour */
  if(fr&&t>1.38&&t<1.86){const u=(t-1.38)/.48,z=Math.sin(u*3.14);bit(3,-9+18*u,-50+26*u,60*z+8,z)}},
elf(st,t){const n=lite?7:11,out=eo(cl(1.45,END,t));
  if(!fr){ring(0,(92-24*eo(t/.5))+20*sm(1.0,1.5,t),sm(0,.16,t)*(1-sm(1.35,1.55,t)),t*5.5);
    if(t>1.42)ring(1,70+120*out,(1-sm(1.65,END,t)),t*2.2)}
  const Z=1.06;col('elf',0,Z,sm(.22,.36,t)*(1-sm(.54,.66,t)));col('elf',1,Z,sm(.5,.62,t)*(1-sm(.76,.88,t)),.4+.6*sm(.5,.74,t));
  col('elf',2,Z,sm(.76,.88,t)*(1-sm(1.36,1.52,t)),.7+.3*sm(.76,.94,t));if(t>1.36)col('elf',3,Z*(1+.35*out),sm(1.36,1.5,t)*(1-sm(1.62,END-.05,t)),1,0);
  /* leaves turning round the body, drawn in at first, thrown out at the end */
  for(let i=0;i<n;i++){const d=hash(st.seed+i)*.3,a=sm(d,d+.16,t)*(1-sm(1.7,END,t));const th=i/n*6.283+t*(6.4+hash(st.seed+i*5)*1.6),sn=Math.sin(th);if(!on(sn))continue;
    const r=(58-34*eo((t-d)/.55))+hash(st.seed+i*3)*7+46*out,h=6+(i*17%56)*sm(.3,.9,t);const x=Math.cos(th)*r;six('elf',i,x,sn*r*.42-h-8*out,11.5,a*clear(x,h),th*1.4+i)}},
mage(st,t){const n=lite?6:10;
  if(!fr){/* the circle opens on the ground, turning slowly; it lets go outward at the end */
    const a=sm(0,.3,t)*(1-sm(1.55,END-.05,t)),s=(36+65*eo(t/.45))+30*eo(cl(1.45,END,t));g.save();g.scale(1,.5);g.rotate(-1.2+t*1.1);bit(0,0,s*.0,s,a);g.restore()}
  const Z=1.08;col('mage',0,Z,sm(.26,.4,t)*(1-sm(.56,.68,t)));col('mage',1,Z,sm(.5,.62,t)*(1-sm(.76,.88,t)),.4+.6*sm(.5,.76,t));
  col('mage',2,Z,sm(.76,.9,t)*(1-sm(1.2,1.42,t)),.7+.3*sm(.76,.94,t));col('mage',3,Z,sm(1.2,1.4,t)*(1-sm(1.62,END,t)),1,-16*sm(1.3,END,t));
  /* stars and crystal shards climbing from the rim of the circle */
  for(let i=0;i<n;i++){const d=.12+i/n*.95,u=(t-d)/.75;if(u<=0||u>=1)continue;const th=i*2.4+st.seed+u*2.2,sn=Math.sin(th);if(!on(sn))continue;const r=34-10*u;const x=Math.cos(th)*r;six('mage',i,x,sn*r*.5-u*66,i%6>2?11:13,Math.sin(u*3.14)*(1-sm(1.7,END,t))*clear(x,u*66,.05,2),0)}
  /* the light runs from the circle up to the head of the new staff, opens there, and two trails of stars leave it */
  if(fr&&t>1.06){const p=tipOf(st),sx=p[0]<0?-1:1,bx=sx*Math.max(30,Math.abs(p[0])+14),by=3;
    if(t<1.6){const u=cl(1.06,1.42,t),e=u*u*(3-2*u),hx=bx+(p[0]-bx)*e+sx*9*Math.sin(e*3.14),hy=by+(p[1]-by)*e;trail(bx+(p[0]-bx)*e*.25+sx*4,by+(p[1]-by)*Math.max(0,e-.62),hx,hy,sx,sm(1.06,1.16,t)*(1-sm(1.42,1.6,t)))}
    if(t>1.38){const u=(t-1.38)/.6,z=eo(u);if(u<1){for(const k of[-1,1]){const an=k*(.5+1.5*z)-1.57,d=10+30*z;trail(p[0]+Math.cos(an-k*.75)*d*.75,p[1]+Math.sin(an-k*.75)*d*.75,p[0]+Math.cos(an)*d,p[1]+Math.sin(an)*d,k,sm(0,.12,u)*(1-sm(.6,1,u)))}
      bit(1,p[0],p[1],22+42*z,1-sm(.5,1,u),.25*u)}}}}};
/* the painted trail of stars (first arc of the last cell) laid from x0,y0 to its bright star at x1,y1 */
function trail(x0,y0,x1,y1,side,a){const l=Math.hypot(x1-x0,y1-y0);if(a<=.01||l<5)return;const k=l/152;g.save();g.translate(x1,y1);g.rotate(Math.atan2(y1-y0,x1-x0));if(side<0)g.scale(1,-1);g.rotate(.467);g.scale(k,Math.max(k,.3));g.globalAlpha=Math.min(1,a)*Q;g.drawImage(S.im,3*CW+34,CH+56,206,104,34-178,56-83,206,104);g.restore()}
/* where the staff's head is drawn right now; the tables belong to your own hero, another player's is taken as beside the head */
function tipOf(st){try{if(st.mine&&window.MAGEFX&&E){const s=MAGEFX.tip(E.time);if(s)return s}}catch(e){}return[(st.d|0)>=2&&(st.d|0)<=5?-11:11,-54]}

function paint(c,lq,mob,front){const st=get(cur);if(!st)return;S=art(st.cls);if(!S.ok)return;tone(S,st.cls);if(!front){tick();light(st,cur);calm(st,cur)}g=c;Q=st.q;fr=front;lite=!!(mob||lq>0);
  g.save();g.imageSmoothingQuality='high';g.globalCompositeOperation='source-over';SCENE[st.cls](st,T(st));g.restore()}
/* a monster fighting within two tiles comes first: the effect thins so its blows and the hits on it stay readable */
function calm(st,ent){let near=false;try{const x=st.mine?ent.x:ent.dx,y=st.mine?ent.y:ent.dy;if(E&&E.mobs)for(const m of E.mobs)if(!m.dead&&(m.aggro||m.hurtT>0||m.fl>0)&&Math.abs(m.x-x)<2&&Math.abs(m.y-y)<2){near=true;break}}catch(e){}
  const n=clock(),to=near?.68:1;st.q=st.q==null?to:st.q+(to-st.q)*Math.min(1,(n-st.qt)*9);st.qt=n}
/* a small pool of its own light in the game's own lamp list, only seen at night */
function light(st,ent){try{const t=T(st),a=sm(.1,.8,t)*(1-sm(1.4,END,t));if(a>.02&&E){const[X,Y]=st.mine?E.isoP():E.isoH(ent.dx,ent.dy);E.lights.push([X,Y-26,64,PAL[st.cls].l,.13*a])}}catch(e){}}

/* ---------- which hero is drawn: the old look until the change, then the new one with the weapon raised while standing still ---------- */
const K=window.KSPR;let P0=()=>null;
/* frames of the approved attack sheet: weapon up, held, back to the guard */
const POSE={knight:t=>t<1.75?1:0,elf:t=>t<1.45?3:t<1.7?5:0,mage:t=>t<1.8?1:0};
if(K&&K.pick&&!K.__jobfx){K.__jobfx=1;const oPick=K.pick,oWait=K.wait;const none={};P0=(look,d,an)=>{const l=K.last;const r=oPick.call(K,look,d,an,0,1,an==='sA'&&K.me||none/* as your own: this also fetches the extra blows of the new weapon now, not in the middle of the light */);K.last=l;return r};
  /* another player: notice the class turning from squire, once, while they are on screen */
  function watch(ent,look){const s=key(ent),t=performance.now()/1000,near=t-s.at<6/* seen as an apprentice a moment ago, not on an earlier visit */;if(s===ent)return;
    if(near&&s.cls==='squire'&&PAL[look.cls]&&!ST.get(s))begin(ent,{cls:look.cls,old:s.old&&K.has(s.old)?s.old:null,neu:look});
    s.cls=look.cls;s.at=t;if(look.cls==='squire')s.old={g:look.g,cls:'squire',eq:look.eq}}
  K.pick=function(look,d,an,walk,k,ent){
    if(ent&&ent!==K&&look){
      if(ent!==K.me)watch(ent,look);
      if(ent===K.me)cd=d;cur=ent;const st=get(ent);
      if(st){tick();st.d=d;const t=T(st);
        if(!st.swapped&&st.old)return oPick.call(K,st.old,d,an,walk,k,ent);
        /* walking, attacking or being hit always shows its own motion */
        if(t>SWAP+.1&&t<END-.05&&an==='idle'){const r=oPick.call(K,look,d,'sA',walk,POSE[st.cls](t),ent);if(r)return r}}}
    else cur=null;
    return oPick.apply(K,arguments)};
  /* while the old look is still showing, do not hide the hero until the new set arrives (ent: another player's record) */
  K.wait=function(look,mine,ent){const e=mine?K.me:ent;if(ent&&look)watch(ent,look);const st=e&&ST.get(key(e));if(st&&!st.swapped&&st.old&&K.has(st.old,!!mine))return false;return oWait.apply(K,arguments)}}

/* the first draw of a new figure's strip costs a long pause (the graphics card gets it then), so each strip the change will show is drawn once,
   tiny and unseen, a few frames apart, while the player is still in the window or the light is still rising */
let WQ=[],wt=0,wc=null;const WD=new Set();
/* sheets asked for in here are unpacked and cut in small turns, so choosing a class does not stop the game (sprite/hero-sprites.js softCut) */
function soft(f){K.soft=true;try{return f()}finally{K.soft=false}}
function warm(look,d){for(const an of['idle','sA','walk'])WQ.push([look,d,an,performance.now()]);if(!wt)wt=setInterval(()=>{const q=WQ[0];if(!q||performance.now()-q[3]>20000){WQ.shift();if(!WQ.length){clearInterval(wt);wt=0}return}
    if(!K.has(q[0],true))return;WQ.shift();const f=soft(()=>P0(q[0],q[1],q[2]));if(!f||WD.has(f.f.s.c))return;if(WD.size>40)WD.clear();WD.add(f.f.s.c);if(!wc){wc=document.createElement('canvas');wc.width=wc.height=8}const x=wc.getContext('2d'),c=f.f.s.c;x.drawImage(c,0,0,c.width,c.height,0,0,8,8);x.getImageData(0,0,1,1)},70)}

window.JOBFX={on:true,v:3,PAL,env(e){E=e},
  /* read a class's picture and the hero's new look before they are needed */
  pre(cls,look){art(cls);if(look&&K)try{soft(()=>K.has(look,true));warm(look,cd)}catch(e){}},
  start(ent,o){if(!ent||!PAL[o.cls])return false;if(o.neu&&K)try{soft(()=>K.has(o.neu,true));warm(o.neu,cd)}catch(e){}
    begin(ent,{...o,mine:true,old:o.old&&K&&K.has(o.old,true)?o.old:null});return true},
  back(c,lq,mob){paint(c,lq,mob,false)},front(c,lq,mob){paint(c,lq,mob,true)},
  active:ent=>!!get(ent),live:()=>LIVE.size,setClock(f){clock=f||(()=>performance.now()/1000)}};
})();
