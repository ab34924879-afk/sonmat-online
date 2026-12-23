/* 손맛 온라인 · 몬스터 대기 자세와 걸음 다듬기 (mobart/mobmo.js, 시안. 기본 꺼짐)
   그림만 바꿉니다. 공격 속도, 피해량, 공격 범위, 이동 속도, 위치, 저장은 건드리지 않습니다. 원래 그림(art/mobs/*)도 그대로 둡니다.
   art/mobs/mo/에 새 대기·걷기 시트가 있는 대표 몬스터에만 적용됩니다(tools/build_mobmo.py가 승인된 대기 그림 한 장을 조금씩 굽혀서 만듦).
   켜기: ?mo=1 (i, w, t) 또는 글자를 골라서 ?mo=iwta. a는 승인된 타격감(빌드 566)에 더해지므로 글자로 적을 때만 켜짐. 몬스터 겹침(?crowd), 타격 시점(?feel) 시안과 따로 켜고 끕니다.
     i  대기: 서로 다른 네 장을 번갈아 보이던 것을 한 자세의 호흡으로. 빠르기는 몸집에 맞게, 시작 시점은 한 마리마다 다르게
     w  걷기: 두 발이 번갈아 나가고, 디딘 발이 땅에서 밀리지 않게 실제 걸은 거리로 장면을 넘김. 멈출 때는 딛던 걸음을 마저 딛고 섬
     t  방향 전환: 반대로 돌 때 옆모습을 거쳐 돌고, 두 방향의 경계에서 왔다 갔다 하지 않음
     a  공격할 때 몸무게를 싣는 움직임: 준비할 때 조금 물러났다가 때리는 장면에 앞으로 (그림 위치만, 판정은 그대로) */
(function(){'use strict';
const KEYS='iwta',q=(/[?&]mo=([a-z0-9]+)/.exec(location.search)||[])[1]||'',META=window.MOBMO_META,B=window.MOBART,BM=window.MOBART_META;
const F={i:0,w:0,t:0,a:0,KEYS};window.MOBMO=F;
F.set=v=>{v=v==='1'?'iwt':String(v||'');for(const k of KEYS)F[k]=v.includes(k)?1:0;return F.str()};
F.str=()=>[...KEYS].filter(k=>F[k]).join('');
F.set(q);
if(!META||!B)return;
F.has=t=>!!META[t];
const SETS={},ROW=[2,1,0,1,2,3,4,3];
function load(type){const S={ready:false,img:{}};SETS[type]=S;let left=2;
  for(const an of['idle','walk']){const im=new Image();im.decoding='async';im.onload=()=>{S.img[an]=im;if(!--left)S.ready=true};im.onerror=()=>console.warn('MOBMO: missing',type,an);im.src='art/mobs/mo/'+type+'_'+an+'.webp?v=1'}
  return S}
/* the area warm-up also waits for these sheets */
const sheets0=B.sheets;B.sheets=t=>{const L=sheets0(t);if(!L||!META[t]||!(F.i||F.w))return L;const S=SETS[t]||load(t);return S.ready?[...L,S.img.idle,S.img.walk]:null};
/* fam: [seconds to turn by one eighth, how far the body goes into a blow (share of its height)] */
const FAM={blob:[.035,.10],small:[.035,.08],bug:[.035,.13],beast:[.04,.14],human:[.045,.05],bone:[.045,.05],spirit:[.05,.08],giant:[.07,.035],golem:[.085,.03]};
/* the painted attack frame on which the blow lands (the same reading as fieldfx/feel2.js). Not listed: 4 */
const STRIKE={slime:3,gwolf:3,skel:3,spider:3};
/* two numbers of its own per monster, from the place it was born (not Math.random, so the game's dice are never touched) */
const fr=v=>v-Math.floor(v),seed=m=>m._mo||(m._mo={a:fr(Math.sin(m.hx*12.9898+m.hy*78.233)*43758.5453),b:fr(Math.sin(m.hx*39.346+m.hy*11.135)*24634.6345),d:null,td:0,x:0,tx:0,f:0,tw:0,aw:0,k:0});
/* the facing to show now, stepping round one eighth at a time */
function turn(m,s,d,time,atk){d=((d%8)+8)%8;if(s.d==null||m.dead||time<s.td||time-s.sn>.5){s.d=d;s.td=s.sn=time;return d}s.sn=time;if(d===s.d){s.td=time;return d}
  let e=(d-s.d+12)%8-4;
  if(Math.abs(e)===1&&m._afa!=null){/* stay with the facing it has until the new one is clearly nearer */const c=Math.cos(m._afa),n=Math.sin(m._afa),a=Math.atan2((c+n)/2,c-n)/(Math.PI/4),r=a-Math.round(a);if(Math.sign(r)===-e&&Math.abs(r)>.36)return s.d}
  if(e===-4)e=s.a<.5?-4:4;
  const w=atk?.022:FAM[META[m.type].fam][0];if(time-s.td>=w){const n=Math.min(Math.abs(e),Math.max(1,Math.floor((time-s.td)/w)));s.d=(s.d+Math.sign(e)*n+8)%8;s.td=time}
  return s.d}
const UX=[0,-.7,-1,-.7,0],UY=[.5,.35,0,-.35,-.5];
const pick0=B.pick;
B.pick=function(m,time,d,H){const M=META[m.type];if(!M||!(F.i||F.w||F.t||F.a))return pick0(m,time,d,H);
  const s=seed(m);if(F.t)d=turn(m,s,d,time,m.ak>0);
  const A=pick0(m,time,d,H);if(!A||m.dead)return A;const row=ROW[((d%8)+8)%8],dt=Math.max(0,Math.min(.1,time-s.tx));s.tx=time;
  if(F.a){/* how far the body leans into the blow: eased, so it reads as one push */const h=BM[m.type].h,S=STRIKE[m.type]||4,k=Math.round(A.sx/A.w),R=FAM[M.fam][1]*h;
    const to=A.an!=='atk'?0:k===S-1?-.35*R:k===S?R:k>S?.45*R:-.15*R;s.x+=(to-s.x)*(1-Math.exp(-dt*(to===R?38:16)));
    if(Math.abs(s.x)>.2){A.fx-=UX[row]*s.x;A.fy-=UY[row]*s.x}}
  if(A.an==='atk')return A;
  const T=SETS[m.type]||((F.i||F.w)&&load(m.type));if(!T||!T.ready)return A;
  let an=A.an,k=0;
  if(an==='walk'&&F.w){const n=M.walk[0],aw=m._awk||0;
    if(aw!==s.aw){s.aw=aw;s.tw=time;s.f=aw/7/M.cyc*n+s.a*n}
    else if(time-s.tw>.05&&F.i){/* it has stopped: put the raised foot down (the feet pass each other on frames 2 and 6), then stand */const f=s.f%n,to=f<=2?2:f<=6?6:n+2,g=f+(time-s.tw-.05)/.03;if(g>=to)an='idle';else k=Math.floor(g)%n}
    if(an==='walk'&&!k)k=Math.floor(s.f)%n}
  else if(an==='walk')return A;
  if(an==='idle'){if(!F.i)return A;const n=M.idle[0];if(!(m.fl>0))s.k=Math.floor((time/(M.per*(.88+.24*s.b))+s.a)*n)%n;/* struck: hold the pose it was in */k=s.k}
  const c=M[an],ox=BM[m.type][A.an],lx=A.fx-ox[3],ly=A.fy-ox[4];
  A.im=T.img[an];A.sx=k*c[1];A.sy=row*c[2];A.w=c[1];A.h=c[2];A.fx=c[3]+lx;A.fy=c[4]+ly;A.an=an;return A};
})();
