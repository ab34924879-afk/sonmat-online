/* 손맛 온라인 · 몬스터 움직임 (mobmove.js)
   몬스터 모양·크기·능력치는 그대로 두고, 굽는 프레임의 자세(대기·걷기·공격·피격·죽음)만 실제 동물·사람의 움직임에 맞춰 다시 짭니다.
   참고한 실제 움직임(분위기·원리만 참고, 동작은 전부 우리 손으로 짠 코드):
   - 늑대·개의 속보: 대각선 두 다리가 함께 딛고(앞다리가 아주 살짝 먼저), 몸통은 단단히 위아래로만 출렁, 머리는 등 높이로 낮게.
   - 사슴의 걸음: 옆쪽 순서 4박자(뒷발→같은 쪽 앞발), 앞발이 땅에 닿을 때마다 고개가 끄덕.
   - 곰의 걸음: 같은 쪽 다리가 거의 함께 움직이는 느린 걸음, 어깨와 몸통이 좌우로 크게 구르고 머리가 낮게 흔들림.
   - 도마뱀·도롱뇽: 다리가 옆으로 벌어진 채 대각선으로 걷고, 몸통이 좌우로 물결치며 꼬리가 그 물결을 늦게 따라감.
   - 사람의 걸음: 디딜 때 무릎이 살짝 굽어 몸이 내려앉고, 디딘 다리 위로 골반이 옮겨 가며, 골반과 어깨가 서로 반대로 비틀림. 무거울수록 이 흔들림이 큼.
   - 멧돼지: 머리를 낮췄다가 돌진하며 엄니를 위로 걷어 올리고 옆으로 털어 냄.
   - 곤충·거미: 세 다리씩 번갈아 딛는 걸음(앞·뒤가 한쪽, 가운데가 반대쪽), 죽으면 다리를 몸 아래로 오므림.
   발이 땅에서 미끄러지지 않게, 디딘 발은 몸이 나아가는 만큼만 뒤로 밀리고(fpt) 몸 높이는 실제 딛은 발에 맞춰 내려앉습니다(plant).
   자세 계산은 프레임을 구울 때만 돌기 때문에 게임 중 프레임 속도에는 영향이 없어요. 죽음·공격처럼 몸 전체를 땅에 맞추는 계산은 종류마다 한 번만 하고 기억합니다.
   끄기: localStorage.setItem('af-mobmove','0') 후 새로고침 (예전 동작으로 돌아감). */
(function(){'use strict';
let OFF=false;try{OFF=localStorage.getItem('af-mobmove')==='0'}catch(e){}
if(OFF){window.MOBMOVE=null;return}
const TAU=Math.PI*2,cl=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,sm=t=>t*t*(3-2*t),fr=x=>((x%1)+1)%1;
/* frame counts: idle gets 6 frames (a 1.5 s breath at the game's 4 fps idle clock), death 6 (the game's death clock already asks for a 6th) */
/* the bake camera sits at +x+z; a body lying toward it would run off the bottom of the sprite, so falls go the other way: into the scene.
   returns the horizontal 'away from the viewer' direction in the model's own frame (x right, z forward) for the direction being baked */
function away(H){const th=H.root.rotation.y,xw=-Math.SQRT1_2,zw=-Math.SQRT1_2;return[xw*Math.cos(th)-zw*Math.sin(th),xw*Math.sin(th)+zw*Math.cos(th)]}
let QA_=null,QB_=null,AX=null;
/* tip the body by angle a toward heading h (radians, 0 = its own forward), after turning it by tw about its own up axis */
function tip(H,a,h,tw){const T=window.THREE;if(!QA_){QA_=new T.Quaternion();QB_=new T.Quaternion();AX=new T.Vector3()}
  AX.set(Math.cos(h),0,-Math.sin(h));QA_.setFromAxisAngle(AX,a);QB_.setFromAxisAngle(AX.set(0,1,0),tw||0);H.body.quaternion.copy(QA_).multiply(QB_)}
const MAN={idle:6,walk:8,atk:6,hit:2,die:6,still:1};
/* cyclic key curve: keys [[phase,value],...] with smooth in-betweens */
function cyc(K,x){x=fr(x);const n=K.length;for(let i=0;i<n;i++){const a=K[i],b=K[(i+1)%n];const x0=a[0],x1=i==n-1?b[0]+1:b[0];let xx=x;if(i==n-1&&xx<a[0])xx+=1;if(xx>=x0&&xx<=x1)return lerp(a[1],b[1],sm((xx-x0)/((x1-x0)||1)))}return K[0][1]}
/* per-frame tables: T[ch][k] (missing channel = 0) */
const tv=(T,ch,k)=>{const a=T[ch];return a?a[Math.min(k,a.length-1)]:0};

/* ---------- who moves how ---------- */
const QP={
  wolf:{g:'trot',A:.4,KF:1.05,KH:.9,hb:.26,comp:.14,head:.2,roll:.02,nod:.03,tailUp:0,atk:'bite',idle:'wolf'},
  boar:{g:'trot',A:.3,KF:.85,KH:.75,hb:.12,comp:.1,head:.28,roll:.025,nod:.02,atk:'gore',idle:'root'},
  bear:{g:'amble',A:.36,KF:.95,KH:.65,hb:.16,comp:.16,head:.22,roll:.075,yaw:.12,nod:.02,atk:'maul',idle:'bear'},
  stag:{g:'walk',A:.34,KF:1.3,KH:1.05,hb:.3,comp:.08,head:-.12,roll:.02,nod:.09,atk:'butt',idle:'stag'},
  salam:{g:'sprawl',A:.5,KF:.7,KH:.7,hb:0,comp:.05,head:0,roll:0,splay:.55,wave:.16,atk:'snap',idle:'lizard'}};
const QT={gwolf:'wolf',dwolf:'wolf',fwolf:'wolf',thornw:'wolf',ashh:'wolf',fhound:'wolf',boar:'boar',iboar:'boar',dbear:'bear',tstag:'stag',salam:'salam'};
/* leg order in the quad rig: 0 front(-x) 1 front(+x) 2 hind(-x) 3 hind(+x); offsets = how far ahead in the cycle each leg is */
const GAIT={trot:{o:[0,.5,.46,-.04],d:.5},walk:{o:[-.25,-.75,0,-.5],d:.64},amble:{o:[-.18,-.68,0,-.5],d:.6},sprawl:{o:[0,.5,.48,-.02],d:.56}};
const HP={
  soldier:{st:1,kn:1,sway:1,pel:1,arm:1,lean:0,dip:1,mass:1,die:'crumple',idle:'stand'},
  brute:{st:1,kn:1,sway:1.4,pel:1.2,arm:.9,lean:.05,dip:1.25,mass:.85,die:'crumple',idle:'stand'},
  heavy:{st:.82,kn:.78,sway:2.3,pel:1.4,arm:.6,lean:.08,dip:1.8,mass:.6,waddle:1,die:'topple',idle:'heave'},
  golem:{st:1.05,kn:.6,sway:2.6,pel:.7,arm:.45,lean:.03,dip:1.5,mass:.5,waddle:1.2,stiff:1,die:'crumble',idle:'golem'},
  small:{st:1.1,kn:1.2,sway:.6,pel:.8,arm:1.3,lean:.12,dip:.7,mass:1.3,die:'crumple',idle:'twitchy'},
  undead:{st:.72,kn:.6,sway:1.7,pel:1,arm:.25,lean:.1,dip:1.3,mass:1,drag:1,die:'crumple',idle:'loll'},
  skel:{st:.95,kn:.95,sway:.8,pel:.6,arm:.8,lean:0,dip:.8,mass:1.2,jit:1,die:'collapse',idle:'rattle'},
  beast:{st:1.15,kn:1.25,sway:.9,pel:1.2,arm:1.15,lean:.1,dip:1.15,mass:.9,die:'side',idle:'prowl'}};
const HT={};
for(const[p,l]of[['small','goblin miner gsham fcsham fimp mushr'],['brute','orc orcw orca orcl orcs fcraid fcbers fraid dwarf bandit'],
  ['heavy','ogre yeti gtroll itroll ggrd gking garch flord bogel fcexec warden ashk ashm'],['golem','sgolem rgolem cgolem mgolem ogolem tgolem igolem iglem sboss fcauto fcward gargo igargo'],
  ['undead','zombie zombie2 ghoul ghoul2 ighoul mummy bogm fcminer'],['skel','skel skel2 gskel'],['beast','wwolf iwwolf wwarch wwspear wwaxe wwalpha lizard'],
  ['soldier','dknight dknight2 dlord iknight fcguard fcpriest']])for(const t of l.split(' '))HT[t]=p;
function prof(H,type){if(H._mm)return H._mm;const o=H.o||{};let P;
  if(H.rig=='quad')P=QP[QT[type]]||(o.len>1.3&&o.lh<.2?QP.salam:o.s>1.35?QP.bear:QP.wolf);
  else if(H.rig=='hum'){let k=HT[type];if(!k)k=o.seg=='rock'?'golem':o.seg=='bone'?'skel':(o.bw||1)>=1.35?'heavy':(o.leg||1)<.85?'small':'soldier';P=HP[k]}
  else P={};return H._mm=P}

/* ---------- feet and ground ---------- */
let V=null;const vec=()=>V||(V=new window.THREE.Vector3());
function feet(H){if(H._ft)return H._ft;const o=H.o||{},F=[];
  if(H.rig=='quad'){const lh=o.lh||.32;H.legs.forEach((L,i)=>F.push({o:L.kn,p:[0,-lh*.5-.03,.01],i}))}
  else if(H.rig=='hum'){const fw=o.fw||1;for(const[f,i]of[[H.ftL,0],[H.ftR,1]])if(f){F.push({o:f,p:[0,-.05,-.05*fw],i});F.push({o:f,p:[0,-.05,.13*fw],i})}}
  return H._ft=F}
function footY(f){const v=vec().set(f.p[0],f.p[1],f.p[2]);return f.o.localToWorld(v).y}
/* lowest drawn point of the whole model (sampled vertices of visible meshes) */
function modelMin(H){let mn=1e9;const v=vec();H.root.traverse(o=>{if(!o.isMesh||!o.visible)return;const M=o.material;if(M&&(M.visible===false||M.opacity<.05))return;
  let q=o.parent;while(q&&q!==H.root){if(!q.visible)return;q=q.parent}
  const P=o.geometry&&o.geometry.attributes&&o.geometry.attributes.position;if(!P)return;const st=P.count>400?4:P.count>120?2:1;
  for(let i=0;i<P.count;i+=st){v.fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld);if(v.y<mn)mn=v.y}});return mn}
/* ground references, taken once from the game's own resting pose (the one the model was fitted on) */
function ground(H,base){if(H._g0!=null)return;const ry=H.root.rotation.y;H.root.rotation.y=0;base(H,'idle',0);H.root.updateMatrixWorld(true);
  const F=feet(H);H._g0=F.length?Math.min(...F.map(footY)):0;H._m0=modelMin(H);
  const r={};for(const j of['shL','shR','elL','elR'])if(H[j])r[j]=[H[j].rotation.x,H[j].rotation.z];H._r=r;
  if(H.tail&&!Array.isArray(H.tail))H._tx=H.tail.rotation.x;H.root.rotation.y=ry}
/* lift or drop the body so the planted feet (or, for falls, the lowest point of the body) rest on the ground. Cached per frame: all 8 directions share it */
function settle(H,key,mode,which){const C=H._pc||(H._pc={});let c=C[key];
  if(c==null){const ry=H.root.rotation.y;H.root.rotation.y=0;H.root.updateMatrixWorld(true);let mn;
    if(mode=='all')mn=modelMin(H);else{const F=feet(H).filter(f=>!which||which.includes(f.i));mn=F.length?Math.min(...F.map(footY)):H._g0}
    const ref=mode=='all'?Math.min(H._m0,H._g0):H._g0;c=C[key]=(ref-mn)/(H.fit.scale.y||1);H.root.rotation.y=ry}
  H.body.position.y+=c}
/* quad: pitch the trunk so front and hind stance feet both reach the ground (a leg folded under lowers its end of the body) */
function pitchQ(H,key,st){const C=H._pq||(H._pq={});let c=C[key];
  if(c==null){const ry=H.root.rotation.y;H.root.rotation.y=0;H.root.updateMatrixWorld(true);const F=feet(H);
    const yf=Math.min(...F.filter(f=>f.i<2&&st[f.i]).map(footY).concat([1e9])),yh=Math.min(...F.filter(f=>f.i>1&&st[f.i]).map(footY).concat([1e9]));
    const span=Math.abs(H.legs[0].th.position.z-H.legs[2].th.position.z)*(H.fit.scale.y||1);
    c=C[key]=(yf<1e8&&yh<1e8&&span>0)?cl(Math.atan2(yf-yh,span),-.18,.18):0;H.root.rotation.y=ry}
  H.trunk.rotation.x+=c}

/* ======================= four-legged beasts ======================= */
function qLegRest(H,P){H.legs.forEach((L,i)=>{const hb=i<2?0:P.hb;L.th.rotation.x=-hb;L.kn.rotation.x=hb*1.8+(i<2?.04:0);L.th.rotation.z=0;L.kn.rotation.z=0;L.th.rotation.y=0;if(P.splay){const x=i%2?1:-1;L.th.rotation.z=x*P.splay;L.kn.rotation.z=-x*P.splay*1.5}})}
function qTail(H,a,ax){if(H.tailS){const n=H.tailS.length;H.tailS.forEach((p,i)=>{p.rotation.y=a(i)*2.2/n})}else if(H.tail){H.tail.rotation.y=a(0);if(H._tx!=null)H.tail.rotation.x=H._tx+(ax||0)}}
function quadPose(H,P,anim,k,n){const t=k/n*TAU,u=(k+.5)/n;qLegRest(H,P);H.trunk.rotation.set(0,0,0);H.head.rotation.set(0,0,0);H.body.rotation.set(0,0,0);H.body.position.set(0,0,0);
  const G=GAIT[P.g],legs=H.legs,X=i=>i%2?1:-1;
  if(anim=='walk'){const p=k/n,st=[];
    legs.forEach((L,i)=>{const front=i<2,ph=fr(p+G.o[i]),D=G.d,A=P.A,K=front?P.KF:P.KH,hb=front?0:P.hb;let hip,kn=0,lift=0;
      if(ph<D){const s=ph/D;hip=lerp(-A,A,s);kn=P.comp*Math.sin(Math.PI*s);st[i]=1}
      else{const s=(ph-D)/(1-D);hip=lerp(A,-A*1.06,sm(s));const f=Math.sin(Math.PI*Math.min(1,s*1.12));kn=K*f*f*(front?1:.9)+.05;lift=f;st[i]=0}
      if(P.splay){const x=X(i);L.th.rotation.y=x*hip*1.1;L.th.rotation.x=0;L.th.rotation.z=x*(P.splay+lift*.35);L.kn.rotation.z=-x*P.splay*1.5;L.kn.rotation.x=kn*.4}
      else{L.th.rotation.x=hip-hb;L.kn.rotation.x=kn+hb*1.8+(front?.04:0)}});
    /* trunk: roll over the side that carries the weight, a little yaw for ambling or the lizard's body wave */
    const lt=G.o[2],dmid=G.d/2;const side=Math.cos(TAU*(p+lt-dmid));
    H.trunk.rotation.z=(P.roll||0)*side;if(P.yaw)H.trunk.rotation.y=P.yaw*.4*side;
    if(P.wave){const w=Math.sin(TAU*(p+.1));H.trunk.rotation.y=P.wave*w;H.head.rotation.y=-P.wave*.8*w}
    if(!P.splay)pitchQ(H,'w'+k,st);
    /* head carriage + nod when a front foot lands; bear swings its head low from side to side */
    H.head.rotation.x=P.head-H.trunk.rotation.x*.8+(P.nod||0)*Math.cos(2*TAU*(p-G.o[0]*0));if(P.yaw)H.head.rotation.y=-P.yaw*side;
    const ta=P.wave?(i)=>-P.wave*1.1*Math.sin(TAU*(p+.1)-(i+1)*.75):(i)=>Math.sin(TAU*p*2-i*.6)*.12-(P.roll?side*.15:0);
    qTail(H,ta,-.05);settle(H,'w'+k,'feet',null);return}
  if(anim=='idle'||anim=='still'){const b=Math.sin(t),b2=Math.sin(2*t);
    if(P.idle=='wolf'){H.head.rotation.x=P.head*.5+.05*b2;H.head.rotation.y=.2*Math.sin(t+.6);H.trunk.rotation.z=.012*b;H.trunk.rotation.x=.012*b2;qTail(H,i=>.1*Math.sin(t-i*.5),0)}
    else if(P.idle=='root'){H.head.rotation.x=.42+.07*Math.max(0,b2)+.03*Math.cos(3*t);H.head.rotation.y=.12*Math.sin(t);H.trunk.rotation.x=.04;legs[0].th.rotation.x=-.08;legs[1].th.rotation.x=-.08;qTail(H,i=>.35*Math.cos(3*t),0)}
    else if(P.idle=='bear'){H.head.rotation.x=P.head+.1*Math.sin(t+1.5)-.12*Math.max(0,Math.sin(t-1));H.head.rotation.y=.18*b;H.trunk.rotation.z=.03*b;H.trunk.rotation.x=-.015*b2;qTail(H,i=>0,0)}
    else if(P.idle=='stag'){H.head.rotation.x=P.head+.06*b2-.04;H.head.rotation.y=.24*Math.sin(t);H.trunk.rotation.x=.008*b2;qTail(H,i=>.25*Math.cos(3*t)*(b>0?1:.3),0)}
    else{H.head.rotation.y=.1*Math.sin(t);H.head.rotation.x=-.04*b;H.trunk.rotation.y=.03*b;qTail(H,i=>.1*Math.sin(t-i*.6),0)}
    if(anim!='still')settle(H,'i'+k,'feet',null);else settle(H,'i0','feet',null);return}
  if(anim=='atk'){const T=QA[P.atk]||QA.bite;
    H.body.position.z=tv(T,'bz',k);H.body.rotation.x=tv(T,'bp',k);H.trunk.rotation.x=tv(T,'tp',k);H.trunk.rotation.y=tv(T,'ty',k);
    H.head.rotation.x=P.head*.6+tv(T,'hx',k);H.head.rotation.y=tv(T,'hy',k);H.head.rotation.z=tv(T,'hz',k);
    legs.forEach((L,i)=>{const front=i<2;const bp=H.body.rotation.x;if(P.splay){const x=X(i);L.th.rotation.y=x*(front?tv(T,'fl',k):tv(T,'hl',k))}else{L.th.rotation.x+=(front?tv(T,'fl',k):tv(T,'hl',k)-bp);L.kn.rotation.x+=front?tv(T,'fk',k):tv(T,'hk',k)}});
    qTail(H,i=>tv(T,'ty',k)*-1.5*(1+i*.2)+(P.wave?Math.sin(k*1.7-i*.8)*.25:0),tv(T,'tl',k));
    settle(H,'a'+k,'feet',T.rear&&T.rear[k]?[2,3]:null);return}
  if(anim=='hit'){const e=k?.45:1;H.body.position.z=-.07*e;H.trunk.rotation.x=-.12*e;H.trunk.rotation.z=.07*e;H.head.rotation.x=P.head*.5-.4*e;H.head.rotation.z=.15*e;H.head.rotation.y=-.12*e;
    legs.forEach((L,i)=>{if(P.splay)return;L.th.rotation.x+=(i<2?-.18:.12)*e;L.kn.rotation.x+=(i<2?.1:.2)*e});qTail(H,i=>.2*e,-.25*e);settle(H,'h'+k,'feet',null);return}
  if(anim=='die'){const T=QD,sg=away(H)[0]>0?-1:1;
    H.body.rotation.z=sg*tv(T,'roll',k)*(P.splay?.22:1);H.trunk.rotation.x=tv(T,'tp',k)*(P.splay?.15:1);H.head.rotation.x=tv(T,'hx',k)*(P.splay?.4:1);H.head.rotation.y=sg*tv(T,'hy',k);H.head.rotation.z=sg*tv(T,'hz',k);
    legs.forEach((L,i)=>{const front=i<2;if(P.splay){L.th.rotation.z*=1-.5*tv(T,'roll',k)/1.5;return}L.th.rotation.x+=front?tv(T,'fl',k):tv(T,'hl',k);L.kn.rotation.x+=front?tv(T,'fk',k):tv(T,'hk',k);
      /* lying on the side, the upper legs sag onto the lower ones */if(k>=4)L.th.rotation.z=sg*(i%2?1:-1)*-.18});
    qTail(H,i=>(H.tailS?.25:.1)*(k>3?1:0)*Math.sin(1+i*.5),-.3*Math.min(1,k/3));
    /* antlers and horns: the head turns up as the body rolls so they do not dig into the ground */if(P.atk=='butt')H.head.rotation.z-=sg*tv(T,'roll',k)*.85;
    settle(H,'d'+k,'all');return}}
/* quad attacks, frame by frame (6 frames, the blow lands on frame 1 when the game applies the damage) */
const QA={
  /* wolf: a short coil, the lunge with the head driving forward, the snap down, a hard head shake, back off */
  bite:{bz:[-.04,.17,.2,.15,.07,0],tp:[.12,-.05,.07,.05,.02,0],hx:[-.28,.12,.38,.22,.1,0],hy:[0,0,.05,.32,-.26,0],hz:[0,0,.1,.28,-.22,0],
    fl:[.28,-.55,-.42,-.22,-.1,0],fk:[.55,.15,.32,.22,.1,0],hl:[-.22,.45,.35,.2,.1,0],hk:[.4,-.05,.1,.1,.05,0],tl:[.25,.35,.35,.25,.1,0]},
  /* boar: head dropped low, the charge, tusks hooked up through the target, a sideways rip, settle */
  gore:{bz:[-.06,.22,.28,.2,.08,0],tp:[.14,.06,-.1,-.05,0,0],hx:[.42,.28,-.38,-.2,.08,0],hy:[0,0,.18,-.26,-.05,0],hz:[0,0,.16,-.3,-.1,0],
    fl:[.22,-.48,-.32,-.12,0,0],fk:[.6,.3,.1,.12,.05,0],hl:[-.28,.52,.42,.22,.1,0],hk:[.5,0,0,.05,.05,0],tl:[.3,.5,.5,.35,.15,0]},
  /* bear: rears onto the hind legs, both forepaws come down on the target, the weight lands, rises back */
  maul:{bp:[-.38,-.62,-.08,.07,.02,0],bz:[-.04,-.06,.15,.2,.08,0],hx:[-.25,-.35,.28,.32,.12,0],hy:[0,.08,-.08,0,0,0],
    fl:[-.7,-1.15,-.55,-.12,-.04,0],fk:[.95,1.15,.25,.3,.1,0],hl:[.15,.35,.05,.05,0,0],hk:[.25,.35,.12,.04,0,0],tl:[0,0,0,0,0,0],rear:[1,1,0,0,0,0]},
  /* stag: antlers lowered, a driving butt, the head hooks up and twists, back */
  butt:{bz:[-.05,.18,.24,.16,.06,0],tp:[.13,.08,-.05,0,0,0],hx:[.55,.62,.12,-.12,0,0],hz:[0,0,.22,-.16,0,0],
    fl:[.15,-.42,-.35,-.15,-.05,0],fk:[.3,.1,.1,.1,0,0],hl:[-.15,.45,.35,.2,.1,0],hk:[.3,0,0,0,0,0],tl:[.3,.4,.4,.2,0,0]},
  /* salamander: head cocked aside, a whipping side snap, the body bends into it, the tail lashes */
  snap:{bz:[-.03,.15,.18,.1,.04,0],hx:[-.3,.18,.3,.12,0,0],hy:[.38,-.28,-.12,0,0,0],ty:[-.2,.16,.1,.05,0,0],fl:[.3,-.25,-.2,-.1,0,0],hl:[-.1,.2,.15,.05,0,0]}};
/* quad death: stagger, front legs buckle, hindquarters go, roll onto the side, legs go loose, head settles on the ground */
const QD={roll:[0,.08,.4,.95,1.42,1.5],tp:[.05,.26,.14,.06,0,0],hx:[.3,.48,.5,.25,-.08,-.04],hy:[0,.05,.1,.2,.15,.12],hz:[0,0,.1,.15,.2,.25],
  fl:[0,-.32,-.25,-.12,-.3,-.34],fk:[.1,1.35,1.2,.85,.38,.32],hl:[0,.05,-.55,-.25,.18,.22],hk:[.3,.45,1.2,.75,.45,.4]};

/* ======================= humanoids ======================= */
/* one leg's walk curves over its own cycle (0 = heel strike, ~.6 = toe off) */
const HIP=[[0,-.44],[.5,.2],[.62,.14],[.86,-.47]],
  KNEE=[[0,.04],[.13,.3],[.42,.06],[.6,.5],[.72,1.08],[.9,.14]],
  FOOT=[[0,-.22],[.1,0],[.48,.06],[.62,.55],[.74,.1],[.9,-.16]];
function humWalk(H,P,o,k,n){const p=k/n,g=(o.gait||1)*P.st,arms=P.arm;
  for(const[S,off]of[['L',.75],['R',.25]]){const ph=fr(p+off),th=H['th'+S],kn=H['kn'+S],ft=H['ft'+S];if(!th)continue;
    const drag=P.drag&&S=='R';let knee=cyc(KNEE,ph)*P.kn;if(ph<.3)knee+=(P.dip-1)*.12*Math.sin(Math.PI*ph/.3);
    th.rotation.x=cyc(HIP,ph)*g*(drag?.7:1);kn.rotation.x=knee*(drag?.4:1)*(P.stiff?.8:1)+.04;if(ft)ft.rotation.x=cyc(FOOT,ph)*(drag?.15:P.stiff?.4:1)+(drag?.25:0)}
  const s=Math.sin(TAU*p),w=Math.sin(TAU*(p-.3));
  H.hips.rotation.y=-.09*P.pel*s;H.hips.rotation.z=.05*P.pel*w;H.body.position.x=.022*P.sway*w;
  H.torso.rotation.y=.12*P.pel*s;H.torso.rotation.z=-.03*w-(P.waddle?.05*P.waddle*w:0);H.torso.rotation.x+=P.lean;
  if(P.jit)H.head.rotation.z+=(k%2?.05:-.04);
  /* head keeps looking ahead while hips and shoulders turn under it */
  H.head.rotation.y=-(H.torso.rotation.y+H.hips.rotation.y)*.8;H.head.rotation.z+=-(H.torso.rotation.z+H.hips.rotation.z)*.7;
  if(P.drag){H.head.rotation.z+=.1+.05*s;H.torso.rotation.z+=.04}
  /* arm swing: scale the game's own swing; the arm swinging forward bends at the elbow */
  const a=o.armsFwd?.15:.55,sw=Math.sin(TAU*p-.35);
  if(!H.shd&&!H.bow){H.shL.rotation.x+=s*a*(arms-1)+(sw-s)*a*.5*arms;H.elL.rotation.x-=Math.max(0,-sw)*.32*arms}
  if(!(H.wpn&&o.atk!='cast')){H.shR.rotation.x+=-s*a*(arms-1)-(sw-s)*a*.5*arms;H.elR.rotation.x-=Math.max(0,sw)*.32*arms}
  if(H.tail)H.tail.forEach((q,i)=>q.rotation.y=Math.sin(TAU*p-.6-i*.55)*.2);
  settle(H,'w'+k,'feet',null)}
function humIdle(H,P,o,k,n,still){const t=k/n*TAU,b=Math.sin(t),b2=Math.sin(2*t);const ty=P.idle;
  /* weight on the right leg, left knee relaxed, pelvis tips toward the free leg, chest counter-tilts */
  const cp=P.stiff?.4:1;H.thL.rotation.x=-.07*cp;H.knL.rotation.x=.17*cp;if(H.ftL)H.ftL.rotation.x=.04*cp;H.thR.rotation.x=.02;H.knR.rotation.x=.03;
  H.hips.rotation.z=-.035*cp;H.torso.rotation.z=.028*cp;H.body.position.x=-.012*cp;H.thL.rotation.z=.04*cp;
  let br=.022,hy=.1,hz=0,hx=0;
  if(ty=='heave'){br=.045;hy=.08;hx=-.04*b}else if(ty=='golem'){br=.008;hy=.07}else if(ty=='twitchy'){br=.03;hy=.22;hx=.03*b2}
  else if(ty=='loll'){br=.02;hy=.08;hz=.14*Math.sin(t+.7)+.05*b2;H.torso.rotation.z+=.04*Math.sin(t)}else if(ty=='rattle'){br=.012;hy=.12;hz=(k%2?.05:-.03)}
  else if(ty=='prowl'){br=.02;hy=.26;H.torso.rotation.x+=.03*b2;H.shL.rotation.z+=.02*b2;H.shR.rotation.z-=.02*b2}
  H.torso.rotation.x+=br*b;H.shL.rotation.z+=br*.9*b;H.shR.rotation.z-=br*.9*b;H.head.rotation.x+=-br*.6*b+hx;H.head.rotation.y=hy*Math.sin(t+.8);H.head.rotation.z+=hz;
  if(H.tail)H.tail.forEach((q,i)=>q.rotation.y=Math.sin(t-i*.5)*.12);
  settle(H,still?'i0':'i'+k,'feet',null)}
/* attacks: the blow lands on frame 1, in step with the moment the game deals the damage. Front foot steps in, hips drive, the chest follows through */
const HA={
  chop:{sR:[-2.75,-.5,-.18,-.32,-.62,null],eR:[-1.0,-.15,-.04,-.2,-.35,null],tx:[-.16,.32,.4,.3,.14,0],ty:[.36,-.3,-.42,-.32,-.12,0],hy:[.12,-.16,-.2,-.14,-.06,0],bz:[-.02,.1,.12,.1,.05,0],
    tL:[-.35,-.42,-.42,-.38,-.2,-.07],kL:[.25,.48,.5,.45,.22,.17],tR:[.2,.36,.38,.32,.15,.02],kR:[.15,.1,.1,.1,.08,.03]},
  stab:{sR:[-.55,-1.55,-1.5,-1.0,-.7,null],eR:[-1.55,-.04,-.06,-.8,-.6,null],tx:[-.04,.26,.28,.15,.06,0],ty:[.32,-.3,-.3,-.1,0,0],hy:[.1,-.12,-.12,-.05,0,0],bz:[-.03,.16,.16,.1,.04,0],
    tL:[-.15,-.52,-.52,-.4,-.2,-.07],kL:[.15,.52,.5,.38,.2,.17],tR:[.2,.38,.38,.3,.15,.02],kR:[.15,.08,.1,.1,.08,.03]},
  /* claws: a right-hand rake then a left-hand rake, the body twisting into each */
  claw:{sR:[-2.4,-.4,-.7,-.9,-.7,null],eR:[-1.0,-.1,-.4,-.6,-.5,null],zR:[-.55,.35,.1,0,0,null],sL:[-.7,-1.0,-2.3,-.35,-.6,null],eL:[-.5,-.6,-1.0,-.1,-.4,null],zL:[0,0,.5,-.35,-.1,null],
    tx:[-.12,.3,.05,.32,.12,0],ty:[.38,-.42,.25,.42,.1,0],hy:[.12,-.15,.08,.15,.04,0],bz:[0,.12,.08,.14,.05,0],tL:[-.3,-.4,-.35,-.4,-.2,-.07],kL:[.3,.5,.4,.5,.25,.17],tR:[.2,.3,.25,.3,.15,.02],kR:[.2,.15,.2,.15,.1,.03]}};
function humAtk(H,P,o,k,n){const st=o.atk||'chop',T=HA[st=='claw'?'claw':st=='stab'?'stab':st=='chop'?'chop':''];const m=P.mass||1,r=H._r||{};
  if(!T){/* shot / cast: the game's arms, plus a planted, braced stance and a lean into the release */
    H.thL.rotation.x-=.18;H.knL.rotation.x+=.14;H.thR.rotation.x+=.16;H.knR.rotation.x+=.08;H.torso.rotation.x+=st=='shot'?0:(k<2?-.08:.1);settle(H,'a'+k,'feet',null);return}
  const two=o.two;const V=(ch,base)=>{const v=tv(T,ch,k);return v==null?base:v};
  H.shR.rotation.x=V('sR',r.shR?r.shR[0]:-.1);H.elR.rotation.x=V('eR',r.elR?r.elR[0]:-.25);if(T.zR)H.shR.rotation.z=V('zR',-.14);
  if(T.sL){H.shL.rotation.x=V('sL',r.shL?r.shL[0]:-.1);H.elL.rotation.x=V('eL',-.25);H.shL.rotation.z=V('zL',.14)}
  else if(two){H.shL.rotation.x=H.shR.rotation.x;H.elL.rotation.x=H.elR.rotation.x;H.shL.rotation.z=-.42;H.shR.rotation.z=.42}
  else if(!H.shd&&!H.bow){/* free hand counterbalances */H.shL.rotation.x=(r.shL?r.shL[0]:0)+[.3,-.35,-.4,-.3,-.15,0][k];H.elL.rotation.x=-.25-[.2,.5,.5,.4,.2,0][k]}
  const hv=1/m,body=P.stiff?.6:1;
  H.torso.rotation.x=(o.hunch||0)+tv(T,'tx',k)*Math.min(1.3,hv)*body;H.torso.rotation.y=tv(T,'ty',k)*body;H.hips.rotation.y=-tv(T,'ty',k)*.35;
  H.head.rotation.y=tv(T,'hy',k);H.head.rotation.x=-(o.hunch||0)*.7-tv(T,'tx',k)*.4;H.body.position.z=tv(T,'bz',k)*(m>1?1.2:1);
  H.thL.rotation.x=tv(T,'tL',k);H.knL.rotation.x=tv(T,'kL',k);H.thR.rotation.x=tv(T,'tR',k);H.knR.rotation.x=tv(T,'kR',k);
  if(H.ftL)H.ftL.rotation.x=-H.thL.rotation.x-H.knL.rotation.x*.5;if(H.ftR)H.ftR.rotation.x=Math.max(0,-(H.thR.rotation.x-H.knR.rotation.x))*.6+.15*(k>0&&k<4);
  settle(H,'a'+k,'feet',null)}
function humHit(H,P,o,k){const e=(k?.45:1)*(P.mass||1);
  H.torso.rotation.x=(o.hunch||0)-.32*e;H.torso.rotation.y=.18*e;H.torso.rotation.z=.07*e;H.head.rotation.x=-(o.hunch||0)*.7-.32*e;H.head.rotation.z=-.13*e;H.head.rotation.y=-.1*e;
  if(!H.shd&&!H.bow){H.shL.rotation.x-=.45*e;H.elL.rotation.x=-1.1*e-.25*(1-e)}H.shR.rotation.x-=.28*e;H.elR.rotation.x-=.4*e;H.shL.rotation.z+=.1*e;H.shR.rotation.z-=.1*e;
  /* the right foot steps back to catch the weight, knees give */
  H.thR.rotation.x=.32*e;H.knR.rotation.x=.28*e;H.thL.rotation.x=-.08*e;H.knL.rotation.x=.3*e;if(H.ftR)H.ftR.rotation.x=-.2*e;H.body.position.z=-.06*e;
  settle(H,'h'+k,'feet',null)}
/* deaths (6 frames). Every death falls away from the viewer (into the scene), so the body never runs out of the sprite:
   facing the viewer it is knocked back and goes down on its back, facing away it pitches forward onto its chest.
   The body then settles onto the ground each frame (lowest point = ground), so knees, hips and chests land instead of sinking or floating */
const HD={
  /* forward: knees buckle, drops to the knees, pitches onto the chest, the head turns aside */
  crumple:{bx:[0,0,.12,.72,1.36,1.5],tx:[-.24,.36,.5,.42,.14,.08],hx:[-.34,.32,.36,.2,.0,0],hz:[0,0,.05,.2,.42,.5],
    tL:[-.05,-.42,-.12,-.2,-.25,-.25],kL:[.2,1.05,1.75,1.35,.85,.8],tR:[0,-.34,-.08,-.1,-.1,-.12],kR:[.25,.98,1.7,1.25,.6,.55],
    sL:[-.55,.15,.25,-.8,-1.55,-1.6],eL:[-.4,-.3,-.25,-.3,-.25,-.2],zL:[.15,.12,.1,.4,.55,.6],sR:[-.6,.2,.25,-.9,-1.6,-1.65],eR:[-.4,-.3,-.25,-.25,-.2,-.2],zR:[-.15,-.12,-.1,-.45,-.5,-.55]},
  /* backward: snapped back by the blow, knees give, sits down hard, falls onto the back, arms flung out */
  crumpleB:{bx:[.06,.12,.22,.7,1.28,1.45],tx:[-.3,-.12,.12,.05,-.08,-.12],hx:[-.38,-.12,.2,-.05,-.3,-.25],hz:[0,.05,.1,.25,.4,.45],
    tL:[-.05,-.5,-1.1,-.9,-.5,-.35],kL:[.2,.9,1.45,1.0,.5,.4],tR:[0,-.45,-1.0,-.7,-.3,-.22],kR:[.22,.85,1.35,.8,.35,.3],
    sL:[-.5,-.6,-.4,-.5,-.6,-.6],eL:[-.4,-.6,-.7,-.65,-.55,-.5],zL:[.15,.28,.35,.5,.7,.75],sR:[-.5,-.55,-.4,-.45,-.5,-.55],eR:[-.4,-.6,-.7,-.6,-.5,-.45],zR:[-.15,-.28,-.35,-.48,-.65,-.7]},
  /* a big body, forward: staggers, drops onto one knee, then goes over */
  topple:{bx:[-.08,-.12,.04,.5,1.08,1.4],tw:[0,0,.1,.3,.45,.5],tx:[-.28,-.1,.3,.3,.15,.1],hx:[-.32,-.1,.3,.25,.1,.05],hz:[0,0,.05,.15,.3,.35],
    tL:[0,.05,-.08,-.1,-.2,-.25],kL:[.15,.55,1.6,1.4,.9,.8],tR:[.35,.3,-.68,-.55,-.3,-.25],kR:[.1,.4,.9,.8,.5,.45],
    sL:[-.4,-.2,.05,-.6,-1.3,-1.45],eL:[-.5,-.3,-.25,-.3,-.25,-.2],zL:[.2,.15,.12,.5,.7,.75],sR:[-.45,-.25,.05,-.4,-.9,-1.0],eR:[-.5,-.3,-.2,-.25,-.2,-.2],zR:[-.2,-.15,-.12,-.3,-.35,-.4]},
  /* a big body, backward: rocks back on its heels, a step to catch itself that does not hold, falls back like a felled tree */
  toppleB:{bx:[.06,.14,.32,.72,1.22,1.42],tw:[0,.05,.12,.2,.25,.25],tx:[-.25,-.3,-.2,-.1,-.05,-.05],hx:[-.3,-.35,-.3,-.2,-.28,-.22],hz:[0,0,.05,.15,.3,.35],
    tL:[0,-.12,-.3,-.38,-.32,-.3],kL:[.15,.35,.5,.35,.22,.2],tR:[.32,.22,-.08,-.25,-.25,-.25],kR:[.1,.3,.45,.3,.2,.2],
    sL:[-.4,-.7,-.9,-.85,-.7,-.65],eL:[-.5,-.55,-.5,-.45,-.4,-.4],zL:[.2,.35,.5,.65,.75,.78],sR:[-.4,-.65,-.85,-.8,-.65,-.6],eR:[-.5,-.55,-.5,-.45,-.4,-.4],zR:[-.2,-.35,-.48,-.6,-.7,-.72]},
  /* stone, forward: no give, the joints stop holding: sags, kneels hard, falls forward stiff */
  crumble:{bx:[0,.02,.06,.25,.95,1.42],tx:[-.1,.22,.42,.55,.5,.4],hx:[-.12,.2,.4,.4,.2,.1],tL:[0,-.2,-.5,-.15,-.15,-.15],kL:[.1,.5,1.25,1.8,1.5,1.2],tR:[0,-.18,-.45,-.1,-.12,-.12],kR:[.1,.45,1.2,1.75,1.4,1.1],
    sL:[-.2,0,.05,0,-.6,-1.2],eL:[-.2,-.1,0,0,0,0],zL:[.1,.1,.1,.1,.2,.4],sR:[-.2,0,.05,0,-.6,-1.2],eR:[-.2,-.1,0,0,0,0],zR:[-.1,-.1,-.1,-.1,-.2,-.4]},
  /* stone, backward: sags, sits down heavily, tips back */
  crumbleB:{bx:[0,.02,.1,.4,1.0,1.38],tx:[-.1,.15,.25,.2,0,-.05],hx:[-.12,.15,.25,.1,-.15,-.15],tL:[0,-.3,-.9,-1.2,-.9,-.7],kL:[.1,.6,1.3,1.4,.9,.7],tR:[0,-.28,-.85,-1.1,-.8,-.6],kR:[.1,.55,1.25,1.3,.85,.65],
    sL:[-.2,0,.1,-.2,-.5,-.6],eL:[-.2,-.1,0,0,0,0],zL:[.1,.1,.15,.3,.5,.6],sR:[-.2,0,.1,-.2,-.5,-.6],eR:[-.2,-.1,0,0,0,0],zR:[-.1,-.1,-.15,-.3,-.5,-.6]},
  /* bones: everything drops straight down into a heap, the skull rolls off to the side */
  collapse:{bx:[0,0,.08,.14,.22,.26],tx:[-.2,.3,.75,1.05,1.2,1.25],hx:[-.3,.25,.5,.7,.9,.95],hz:[0,0,.2,.45,.7,.8],tL:[0,-.9,-1.5,-1.6,-1.55,-1.55],kL:[.2,1.2,2.2,2.4,2.4,2.4],tR:[0,-.85,-1.45,-1.55,-1.5,-1.5],kR:[.2,1.15,2.1,2.35,2.35,2.35],
    sL:[-.5,.1,.3,.35,.2,.15],eL:[-.4,-.2,0,0,0,0],zL:[.15,.2,.35,.5,.6,.6],sR:[-.5,.1,.3,.35,.2,.15],eR:[-.4,-.2,0,0,0,0],zR:[-.15,-.2,-.35,-.5,-.6,-.6]}};
HD.collapseB=HD.collapse;
function humDie(H,P,o,k){const A=away(H),fwd=A[1]>0,h=Math.atan2(A[0],A[1]),st=P.die=='side'?'crumple':P.die||'crumple',T=HD[st+(fwd?'':'B')]||HD.crumple;
  /* beasts roll onto a flank as they go down; everything else falls straight along its heading */
  const tw=tv(T,'tw',k)*(A[0]>0?1:-1)+(P.die=='side'?(fwd?.5:-.5)*Math.min(1,k/3)*(A[0]>0?1:-1):0);
  H.torso.rotation.x=(o.hunch||0)*.5+tv(T,'tx',k);H.head.rotation.x=tv(T,'hx',k);H.head.rotation.z=tv(T,'hz',k);
  H.thL.rotation.x=tv(T,'tL',k);H.knL.rotation.x=tv(T,'kL',k);H.thR.rotation.x=tv(T,'tR',k);H.knR.rotation.x=tv(T,'kR',k);
  if(!H.shd&&!H.bow){H.shL.rotation.x=tv(T,'sL',k);H.elL.rotation.x=tv(T,'eL',k);H.shL.rotation.z=tv(T,'zL',k)}H.shR.rotation.x=tv(T,'sR',k);H.elR.rotation.x=tv(T,'eR',k);H.shR.rotation.z=tv(T,'zR',k);
  if(H.ftL){H.ftL.rotation.x=k>2?.5:0;H.ftR.rotation.x=k>2?.45:0}
  /* a weapon hand goes slack: the arm drops to the side instead of holding the weapon up */if(H.wpn&&!fwd){H.shR.rotation.x=[-.5,-.3,0,.2,.35,.4][k];H.shR.rotation.z=[-.15,-.25,-.35,-.5,-.6,-.6][k];H.elR.rotation.x=-.2}
  if(H.tail)H.tail.forEach((q,i)=>q.rotation.y=.15*(i+1)*Math.min(1,k/3));
  /* ground contact is measured once per frame and side (forward/back) with a straight heading, then the real heading is applied */
  tip(H,tv(T,'bx',k),fwd?0:Math.PI,tw);settle(H,'d'+k+(fwd?'f':'b'),'all');tip(H,tv(T,'bx',k),h,tw)}

/* ======================= floating spirits ======================= */
function floPose(H,o,anim,k,n){const t=k/n*TAU,u=(k+.5)/n;
  if(anim=='walk'){/* glide: leaning in, the robe trails, arms drift behind, the head stays level */H.hips.rotation.x=.3+.04*Math.sin(t);H.torso.rotation.x=-.08;H.head.rotation.x=-.15;
    H.shL.rotation.x=.15+.12*Math.sin(t+.5);H.shR.rotation.x=.15+.12*Math.sin(t+2);H.elL.rotation.x=H.elR.rotation.x=-.35;H.body.position.y=.03*Math.sin(t)+.02;H.torso.rotation.z=.04*Math.sin(t)}
  else if(anim=='idle'||anim=='still'){const b=Math.sin(t);H.body.position.y=.035*b;H.hips.rotation.x=.06+.03*Math.sin(t-.8);H.torso.rotation.z=.025*Math.sin(t+.4);
    H.head.rotation.z=.06*Math.sin(t+1.2);H.head.rotation.y=.1*Math.sin(t);H.shL.rotation.x=-.4+.12*Math.sin(t-.6);H.shR.rotation.x=-.4+.12*Math.sin(t-1.2);H.elL.rotation.x=-.5+.08*Math.sin(t-1.4);H.elR.rotation.x=-.5+.08*Math.sin(t-2)}
  else if(anim=='atk'){/* the spirit surges in low, arms sweeping through, then drifts back up */H.body.position.z=[-.03,.2,.22,.14,.06,0][k];H.body.position.y=[.06,-.04,-.05,0,.03,.02][k];H.hips.rotation.x=[.0,.45,.5,.35,.15,.05][k]}
  else if(anim=='hit'){const e=k?.45:1;H.body.position.z=-.08*e;H.body.position.y=.04*e;H.hips.rotation.x=-.25*e;H.head.rotation.z=.2*e}
  else if(anim=='die'){/* flung up and back, arms thrown wide, then the form folds and sinks into a heap of cloth */
    H.body.position.y=[.06,.12,.06,-.12,-.3,-.4][k];H.body.rotation.x=[-.15,-.3,-.15,.3,.65,.8][k];H.body.rotation.y=[0,.25,.5,.6,.65,.65][k];H.hips.rotation.x=[0,-.2,.1,.4,.6,.7][k];
    H.shL.rotation.x=H.shR.rotation.x=[-1.2,-2.4,-2.0,-.8,-.2,0][k];H.shL.rotation.z=[.3,.7,.6,.3,.1,.05][k];H.shR.rotation.z=-H.shL.rotation.z;H.elL.rotation.x=H.elR.rotation.x=[-.4,-.2,-.3,-.5,-.3,-.2][k];
    H.head.rotation.x=[-.4,-.5,-.2,.4,.7,.8][k]}}

/* ======================= slimes ======================= */
const BW={y:[0,0,0,0,.06,.14,.08,.01],sy:[.78,1.06,.97,.84,1.2,1.08,1.12,.9],sx:[1.14,.97,1.02,1.1,.9,.95,.93,1.07],rx:[0,-.04,0,.1,.15,.05,-.05,-.03]};
function blobPose(H,o,anim,k,n){const t=k/n*TAU;let sx=1,sy=1,sz=1,y=0,z=0,rx=0;
  if(anim=='walk'){/* a hop: squash on landing, rebound, gather, launch stretched, hang, stretch down, land */y=BW.y[k];sy=BW.sy[k];sx=BW.sx[k];sz=sx;rx=BW.rx[k]}
  else if(anim=='idle'||anim=='still'){/* jelly wobble: width and depth jiggle out of step with the height */sy=1+.05*Math.sin(t);sx=1-.035*Math.sin(t)+.012*Math.sin(2*t);sz=1-.035*Math.sin(t+.9)}
  else if(anim=='atk'){const A=[[-.05,0,.74,1.16,0],[.26,.1,1.15,.9,.35],[.29,.02,.8,1.2,.05],[.16,0,1.08,.95,-.05],[.05,0,.95,1.04,0],[0,0,1,1,0]][k];z=A[0];y=A[1];sy=A[2];sx=A[3];sz=sx;rx=A[4]}
  else if(anim=='hit'){if(k==0){sy=.8;sx=1.17;sz=1.1;z=-.04;rx=-.15}else{sy=1.07;sx=.96;sz=.97}}
  else if(anim=='die'){/* one last shudder, then it runs flat into a puddle */const A=[[.85,1.1],[1.1,.92],[.6,1.3],[.36,1.52],[.2,1.66],[.14,1.72]][k];sy=A[0];sx=A[1];sz=sx}
  H.b.scale.set(sx,sy,sz);H.b.position.set(0,y*(o.s||1)*.6,z);H.b.rotation.set(rx,0,0)}

/* ======================= scorpions & spiders ======================= */
/* the second joint of an arthropod leg (not listed by the rig): the empty pivot under the first one */
function knee(L){if(L._b===undefined){L._b=L.a.children.find(c=>!c.isMesh&&c.children&&c.children.length)||null;if(L._b)L._b0=L._b.rotation.x}return L._b}
function scorpPose(H,o,anim,k,n,base){const t=k/n*TAU,p=k/n,spider=!H.tl||!H.tl.length;H.legs.forEach(L=>{const j=knee(L);if(j)j.rotation.x=L._b0});
  const legW=(ph,D,A,L)=>{let sw,lift=0;if(ph<D){sw=lerp(A,-A,ph/D)}else{const s=(ph-D)/(1-D);sw=lerp(-A,A,sm(s));lift=Math.sin(Math.PI*s)}L.a.rotation.y=-L.x*sw;L.a.rotation.x=-lift*.42};
  if(anim=='walk'){/* alternating tetrapod: legs 1 and 3 of one side step with 2 and 4 of the other, a small wave front to back */
    H.legs.forEach(L=>{const grp=((L.k%2)+(L.x>0?1:0))%2;legW(fr(p+grp*.5+L.k*.05),.52,spider?.32:.28,L)});H.trunk.rotation.z=.025*Math.sin(2*t);H.body.position.y=.006*Math.cos(2*t)}
  else if(anim=='idle'||anim=='still'){/* mostly still, one leg at a time shifting its footing */H.legs.forEach((L,i)=>{const on=(i%MAN.idle)==k&&anim!='still';L.a.rotation.x=on?-.22:0;L.a.rotation.y=on?-L.x*.08:0});H.trunk.rotation.x=.012*Math.sin(t)}
  else if(anim=='hit'){const e=k?.45:1;H.legs.forEach(L=>{L.a.rotation.x=.1*e;L.a.rotation.y=L.x*.08*e})}
  if(anim=='atk'){if(spider){/* rears up, front legs raised high, then drives down onto the target fangs first */
      H.trunk.rotation.x=[-.38,.18,.22,.1,.03,0][k];H.body.position.z=[-.03,.13,.15,.1,.04,0][k];H.body.position.y=[.04,0,-.01,0,0,0][k];
      H.legs.forEach(L=>{if(L.k==0){L.a.rotation.x=[-1.0,.2,.15,0,-.1,0][k];L.a.rotation.y=-L.x*[.3,.35,.3,.15,.05,0][k]}else if(L.k==1){L.a.rotation.x=[-.45,.1,.1,0,0,0][k]}});
      H.claws.forEach(c=>{if(c.j)c.j.rotation.x=[-.4,.5,.6,.3,.1,0][k]})}
    else{/* pincers spread then clamp, the tail cocks back then whips over the head */H.trunk.rotation.x=[-.08,.1,.12,.06,.02,0][k];H.body.position.z=[-.03,.1,.12,.08,.03,0][k];
      const cur=[-.5,-.4,-.4,-.35,-.3,-.25],d=[.25,-.55,-.5,-.25,-.08,0][k];H.tl.forEach((q,i)=>q.rotation.x=cur[i]+d*(i<2?.6:1));
      H.claws.forEach(c=>{c.p.rotation.y=-c.x*[.85,.1,.05,.25,.4,.5][k];if(c.f2)c.f2.rotation.y=c.x*[.6,0,0,.2,.25,.25][k]})}}
  if(anim=='die'){/* legs draw in under the body, the body sinks onto the ground and slumps to one side, the tail sags */
    const e=[.15,.4,.7,.9,1,1][k];H.body.rotation.z=[0,.05,.15,.25,.32,.35][k];H.legs.forEach(L=>{L.a.rotation.x=-.45*e;L.a.rotation.y=L.x*.2*e;const j=knee(L);if(j)j.rotation.x=1.7*e});H.trunk.rotation.x=.08*e;
    if(H.tl&&H.tl.length)H.tl.forEach((q,i)=>q.rotation.x=[-.5,-.4,-.4,-.35,-.3,-.25][i]*(1-.45*e));H.claws.forEach(c=>{c.p.rotation.y=-c.x*(.5+.3*e)});settle(H,'d'+k,'all')}}

/* ======================= sand worm ======================= */
function wormPose(H,o,anim,k,n){const t=k/n*TAU;if(!H.seg)return;
  if(anim=='walk'||anim=='idle'||anim=='still'){const a=anim=='walk'?1:.5;H.seg.forEach((p,i)=>{p.rotation.z+=Math.sin(t-i*.8)*.05*a;p.rotation.x+=Math.sin(t-i*.8+1.2)*.03*a})}
  if(anim=='die'){/* thrashes, then slumps over and sinks */const th=[.12,-.14,.1,-.04,0,0][k];H.seg.forEach((p,i)=>{p.rotation.z+=th})}}

/* ======================= entry ======================= */
function pose(H,anim,k,base,type,MN){const o=H.o||{};
  if(H._g0==null)try{ground(H,base)}catch(e){H._g0=0;H._m0=0}
  const n=(MN||MAN)[anim]||1;
  /* the game's own pose first: it resets every joint and keeps weapon grips, wings and anything a rig adds */
  base(H,anim=='still'?'idle':anim,anim=='still'?0:k);
  const P=prof(H,type);
  try{
    if(H.rig=='quad')quadPose(H,P,anim,k,n);
    else if(H.rig=='hum'){if(anim=='walk')humWalk(H,P,o,k,n);else if(anim=='idle'||anim=='still')humIdle(H,P,o,anim=='still'?0:k,n,anim=='still');else if(anim=='atk')humAtk(H,P,o,k,n);else if(anim=='hit')humHit(H,P,o,k);else if(anim=='die')humDie(H,P,o,k)}
    else if(H.rig=='flo')floPose(H,o,anim,k,n);
    else if(H.rig=='blob')blobPose(H,o,anim,k,n);
    else if(H.rig=='scorp')scorpPose(H,o,anim,k,n,base);
    else if(H.rig=='worm')wormPose(H,o,anim,k,n);
  }catch(e){if(!pose.warned){pose.warned=1;console.warn('MOBMOVE',e)}}
  if(H.bow&&H.shL)H.bow.rotation.x=-(H.shL.rotation.x+H.elL.rotation.x);if(H.wpn&&H.wpn.rotation&&o.atk=='cast'&&H.shR)H.wpn.rotation.x=-(H.shR.rotation.x+H.elR.rotation.x)}

/* frames of the walk cycle per tile travelled, so planted feet keep pace with the ground: measured from the walk pose itself */
function fpt(H,pxu,hw,MN,base,type){if(H._fpt)return H._fpt;if(!(H.rig=='quad'||H.rig=='hum'))return H._fpt=6.5;
  const n=(MN||MAN).walk,F=feet(H),ry=H.root.rotation.y;H.root.rotation.y=0;const tr=F.map(()=>[]);
  for(let k=0;k<n;k++){pose(H,'walk',k,base,type,MN);H.root.updateMatrixWorld(true);F.forEach((f,i)=>{const v=vec().set(f.p[0],f.p[1],f.p[2]);f.o.localToWorld(v);tr[i].push([v.y,v.z])})}
  H.root.rotation.y=ry;let sum=0,cnt=0;const g=H._g0;
  tr.forEach(T=>{for(let k=0;k<n;k++){const a=T[k],b=T[(k+1)%n];if(a[0]<g+.02&&b[0]<g+.02&&b[1]<a[1]){sum+=a[1]-b[1];cnt++}}});
  if(!cnt)return H._fpt=6.5;const v=sum/cnt;/* world units the planted foot slides back per frame */
  const L=Math.SQRT2*hw/(pxu*(H.sc||1));/* one tile in model world units */
  return H._fpt=cl(L/v,3,18)}
window.MOBMOVE={MAN,pose,fpt,prof:(H,t)=>prof(H,t)};
})();
