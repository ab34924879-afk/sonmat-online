/* 손맛 온라인 · 몬스터 대기, 걸음, 전투 자세 다듬기 (mobart/mobmo.js, 3차 시안. 기본 꺼짐)
   그림만 바꿉니다. 공격 속도, 피해량, 공격 범위, 이동 속도, 위치, 저장은 건드리지 않습니다. 원래 그림(art/mobs/*)도 그대로 둡니다.
   art/mobs/mo/에 새 그림이 있는 대표 몬스터 10종에만 적용됩니다(tools/build_mobmo.py가 승인된 그림을 관절별로 나눠 팔, 다리, 고개를 따로 움직여 만듦).
   켜기: ?mo=1 (전부) 또는 글자를 골라서 ?mo=mth. 몬스터 겹침(?crowd), 타격 시점(?feel)과 따로 켜고 끕니다.
     m  대기, 걸음, 경계, 공격, 쓰러짐. 한 마리마다 다른 때에 움직이고 사이사이 가만히 멈춤. 디딘 발이 밀리지 않게 실제 걸은 거리로 장면을 넘김.
        공격은 준비, 공격, 타격, 회복을 이어 주는 장면을 더했을 뿐, 때리는 장면이 나오는 순간은 fieldfx/feel2.js가 정한 그대로
     t  방향 전환: 반대로 돌 때 옆모습을 거쳐 돌고, 두 방향의 경계에서 왔다 갔다 하지 않음
     h  맞는 자세 시험: 돌 골렘, 오우거, 스켈레톤(방패), 청동 태엽 전갈(기계)
     d  쓰러지는 그림 오류 고침: 청동 태엽 전갈이 남서쪽으로 쓰러질 때 두 마리로 보이던 것 (tools/fix_mob_die.py)
   메모리: 한 종류의 그림은 파일 하나(<종류>.pack)에 동작·방향별로 따로 들어 있고, 화면에 나온 동작·방향과 곧 화면에 들어올 몬스터의 서 있는 그림만 풀어 둡니다. 같은 종류는 몇 마리든 함께 씁니다.
   푼 그림의 합이 한도(CAP)를 넘으면 오래 안 쓴 것부터, 한도 안이어도 12초 동안 안 쓴 것은 비웁니다. m이 켜진 종류는 원래 시트를 아예 불러오지 않습니다. */
(function(){'use strict';
const KEYS='mthd',q=(/[?&]mo=([a-z0-9]+)/.exec(location.search)||[])[1]||'',META=window.MOBMO_META,B=window.MOBART,BM=window.MOBART_META;
const F={m:0,t:0,h:0,d:0,KEYS};window.MOBMO=F;
F.set=v=>{v=v==='1'?KEYS:String(v||'');for(const k of KEYS)F[k]=v.includes(k)?1:0;return F.str()};
F.str=()=>[...KEYS].filter(k=>F[k]).join('');
F.set(q);
if(!META||!B)return;
F.has=t=>!!META[t]&&!!META[t].walk;
const ROW=[2,1,0,1,2,3,4,3],FLIP=[1,1,0,0,0,0,0,1];

/* ---------- the pictures ---------- */
const COARSE=(()=>{try{return matchMedia('(pointer:coarse)').matches}catch(e){return false}})();
F.CAP=(COARSE?40:80)*1e6;F.KEEP=12;/* bytes of opened strips; seconds an unused strip stays */
const PACK={},OPEN=new Set();let bytes=0,peak=0,tick=0,now=0,clk=-1;
/* file: null while it loads, false if it could not be had (then the painted sheets are used as before) */
function pack(t){let p=PACK[t];if(p)return p;p=PACK[t]={file:null,s:{}};
  fetch('art/mobs/mo/'+t+'.pack?v=3').then(r=>{if(!r.ok)throw r.status;return r.blob()}).then(b=>{p.file=b},e=>{p.file=false;console.warn('MOBMO: missing',t,e)});return p}
/* one strip = one motion in one facing. Its canvas object lives on when it is emptied, so what world/figclear.js made from it stays valid */
function strip(t,an,r){const p=pack(t);if(!p.file)return null;const k=an+r;let S=p.s[k];if(!S){const c=META[t][an][r];S=p.s[k]={c,cv:document.createElement('canvas'),st:0,used:now,tk:tick};S.cv.width=S.cv.height=1;S.cv.src=t+'/'+k/* a name, as an <img> has: world/crowd.js tells pictures apart by it */;S.cv.mob=t;S.cv.geo=[c[4]/c[2],BM[t].h/c[2]]/* whose picture it is; where the foot is and how tall the figure stands, as shares of the cell (world/relief.js) */}
  S.used=now;S.tk=tick;if(!S.st){S.st=1;const c=S.c,b=p.file.slice(c[5],c[5]+c[6],'image/webp');
    open(b).then(im=>{S.cv.width=c[0]*c[1];S.cv.height=c[2];S.cv.getContext('2d',{willReadFrequently:true}).drawImage(im,0,0);if(im.close)im.close();S.st=2;S.used=now;S.tk=tick;OPEN.add(S);bytes+=c[0]*c[1]*c[2]*4;if(bytes>peak)peak=bytes;if(bytes>F.CAP)tidy()},e=>{S.st=3;console.warn('MOBMO: cannot open',t,an,r,e)})}
  return S.st===2?S:null}
const open=b=>window.createImageBitmap?createImageBitmap(b):new Promise((ok,no)=>{const u=URL.createObjectURL(b),im=new Image();im.onload=()=>{ok(im);URL.revokeObjectURL(u)};im.onerror=no;im.src=u});
/* never one that was drawn in the last seconds: figclear.js may still be reading it */
const REST=6;
function shut(S){OPEN.delete(S);bytes-=S.c[0]*S.c[1]*S.c[2]*4;S.cv.width=S.cv.height=1;S.st=0}/* 1 x 1, not 0: a late reader then draws nothing instead of failing */
function tidy(){for(const S of OPEN)if(now-S.used>F.KEEP&&tick-S.tk>240)shut(S);if(bytes<=F.CAP)return;
  for(const S of[...OPEN].sort((a,b)=>a.used-b.used)){if(bytes<=F.CAP*.85)break;if(now-S.used>REST&&tick-S.tk>240)shut(S)}}
/* real time, not game time: the game clock may jump */
let last=0;const beat=time=>{if(time===clk)return;clk=time;tick++;now=performance.now()/1000;if(now-last>2){last=now;tidy()}};
setInterval(()=>{now=performance.now()/1000;tick+=60;tidy()},5000);/* also when no such monster is on screen any more */
/* monsters just outside the screen: their standing picture is opened before they come into view, so nothing else is ever shown for a moment */
F.NEAR=20;F.near=(mobs,hero,here,facing)=>{setInterval(()=>{if(!F.m||document.hidden)return;const h=hero();now=performance.now()/1000;
  for(const m of mobs())if(!m.dead&&F.has(m.type)&&Math.abs(m.x-h.x)<F.NEAR&&Math.abs(m.y-h.y)<F.NEAR&&here(m)&&on(m.type)&&!(m._mo&&now-m._mo.see<1))strip(m.type,'idle',ROW[facing(m)])},400)};
F.info=()=>({open:OPEN.size,mb:+(bytes/1e6).toFixed(1),peak:+(peak/1e6).toFixed(1),files:+(Object.values(PACK).reduce((a,p)=>a+(p.file?p.file.size:0),0)/1e6).toFixed(1),types:Object.keys(PACK).length});
const on=t=>F.m&&F.has(t)&&pack(t).file!==false;
/* the area warm-up: the standing and walking strips of the types that live here */
const sheets0=B.sheets,ready0=B.ready;
B.ready=t=>on(t)?Object.values(PACK[t].s).some(S=>S.st===2):ready0(t);
B.sheets=t=>{if(!on(t))return sheets0(t);if(!PACK[t].file)return null;const L=[];let all=1;for(let r=0;r<5;r++)for(const an of['idle','walk']){const S=strip(t,an,r);if(S)L.push(S.cv);else if(PACK[t].s[an+r].st<3)all=0}return all?L:null};

/* ---------- which frame ---------- */
/* fam: [seconds to turn by one eighth, seconds one attack column shows, share of the standing time it moves, how often it does one of its own gestures] */
const FAM={blob:[.035,.035,1,0],small:[.035,.032,.72,.55],bug:[.035,.03,.55,.6],beast:[.04,.032,.8,.5],human:[.045,.04,.8,.5],bone:[.045,.04,.4,.45],spirit:[.05,.045,1,0],giant:[.07,.052,.85,.45],golem:[.085,.055,.35,.4]};
/* two numbers of its own per monster, from the place it was born (not Math.random, so the game's dice are never touched) */
const fr=v=>v-Math.floor(v),seed=m=>m._mo||(m._mo={a:fr(Math.sin(m.hx*12.9898+m.hy*78.233)*43758.5453),b:fr(Math.sin(m.hx*39.346+m.hy*11.135)*24634.6345),d:null,td:0,f:0,tw:0,aw:0,wo:0,px:0,py:0,k:0,an:'',t0:0,ak:-1,kt:0,re:0,fl:0,th:-9,A:null,rq:-1,rt:0,ld:0,lt:-9,w0:-9});
/* the facing to show now, stepping round one eighth at a time */
function turn(m,s,d,time,atk){d=((d%8)+8)%8;if(s.d==null||m.dead||time<s.td||time-s.sn>.5){s.d=d;s.td=s.sn=time;return d}s.sn=time;if(d===s.d){s.td=time;s.rq=d;return d}
  /* a side step of a few frames, or a way that weaves round others, does not swing the body to and fro: a facing has to be asked for a moment before it is taken,
     longer when it would turn back to where it has just come from. A blow is never kept waiting */
  if(d!==s.rq){s.rq=d;s.rt=time}
  if(!atk&&m.st==='chase'){const e=(d-s.d+12)%8-4,back=e&&s.ld&&Math.sign(e)!==s.ld&&time-s.lt<.5;if(time-s.rt<(back?.18:m._amt>0&&s.an!=='walk'||time-s.w0<.1?.09:0))return s.d}
  let e=(d-s.d+12)%8-4;
  if(Math.abs(e)===1&&m._afa!=null){/* stay with the facing it has until the new one is clearly nearer */const c=Math.cos(m._afa),n=Math.sin(m._afa),a=Math.atan2((c+n)/2,c-n)/(Math.PI/4),r=a-Math.round(a);if(Math.sign(r)===-e&&Math.abs(r)>.36)return s.d}
  if(e===-4)e=s.a<.5?-4:4;
  const w=atk?.022:FAM[META[m.type].fam][0];if(time-s.td>=w){const n=Math.min(Math.abs(e),Math.max(1,Math.floor((time-s.td)/w)));s.d=(s.d+Math.sign(e)*n+8)%8;s.td=s.lt=time;s.ld=Math.sign(e)}
  return s.d}
/* attack: the key says which painted moment it is (the game's own clock), the columns of that key play while it lasts */
function blow(m,s,M,time){const n=6;let k;if(m._ft!=null){if(m._ft<0)return-1;k=Math.min(n-1,m._ft)}else if(m.ak>0)k=Math.max(0,Math.min(n-1,Math.floor((1-m.ak)*n)));else return-1;
  if(s.ak!==k||s.an!=='atk'){s.ak=k;s.kt=time}const c=M.key[k];return c[0]+Math.min((m.act&&c[1]>3?2:c[1])-1,Math.max(0,Math.floor((time-s.kt)/FAM[M.fam][1])))}
/* struck: 0.3 s, never over its own blow. A new hit during it only starts again once the first jolt is over */
const HITS=[.07,.14,.22,.30];
function struck(m,s,time){if(m.fl>s.fl+.02&&time-s.th>.12)s.th=time;s.fl=m.fl;const p=time-s.th;return p>=0&&p<.30?HITS.findIndex(v=>p<v):-1}
/* in a fight, facing the hero: does it walk backwards? Judged over the last tenth of a second, and only when clearly so. When it goes round the hero sideways
   the share of its way that leads towards the hero keeps changing sign, and the feet must not tread to and fro with it */
function backward(m,s,time){const x=m.x-s.px,y=m.y-s.py,v=Math.hypot(x,y)||1,c=(x*Math.cos(m._afa)+y*Math.sin(m._afa))/v;s.vb=s.vb==null?c:s.vb+(c-s.vb)*Math.min(1,(time-s.tx)/.1);return s.bk=s.vb<(s.bk?.1:-.45)}
function pose(m,s,M,time){const n=M.walk[0][0],G=FAM[M.fam],fresh=time-s.sw>.5,was=s.an;let an=m._amt>0?'walk':'idle',k;s.sw=time;
  if(an==='walk'){const aw=m._awk||0,go=was==='walk';
    if(m._fh&&!go&&!fresh&&aw-s.aw<.5)an='guard';/* in the fight it shifts its place by a hair now and then: no step for less than .07 tile */
    else{if(!go){/* set off from the frame where the feet are together, the other foot first each time */s.wo=(s.left=!s.left)?.25:.75;s.aw=aw;s.f=s.wo*n;s.tw=s.w0=time;s.vb=null;s.bk=false}
      if(aw!==s.aw){/* stepping back while it faces the hero (m._fh, world/crowd.js): the same steps, backwards */const back=m._fh&&!M.loop&&backward(m,s,time);let q=(aw-s.aw)/7/M.cyc;if(m._fh)q=Math.min(q,4*Math.min(.1,time-s.tx));/* a quick dash in: no more than four strides a second */s.f=(s.f+(back?-q:q)*n)%n;if(s.f<0)s.f+=n;s.aw=aw;s.tw=time}
      else if(go&&time-s.tw>.05){/* it has stopped: put the raised foot down where the feet pass each other, then stand */
        const f=s.f%n,to=M.loop?(f<n*.6?n*.6:f):f<=n/4?n/4:f<=n*.75?n*.75:n*1.25,g=f+(time-s.tw-.05)/.24*n;if(g>=to||M.fam==='spirit')an='idle';else k=Math.floor(g)%n}
      if(an==='walk'&&k==null)k=Math.floor(s.f)%n}}
  else s.aw=m._awk||0;
  if(an!=='walk'){an=m.st==='chase'?'guard':'idle';
    if(!M.loop&&M.guard[0][0]>6){/* after a blow: out of the deep pose, up into the guard */if(was==='atk'&&an==='guard')s.re=time;if(an==='guard'&&s.re&&time-s.re<.34){s.an='guard';s.k=6+Math.min(3,Math.floor((time-s.re)/.085));s.t0=time;return}s.re=0}
    const P=M.per*(.88+.24*s.b)*(an==='guard'?.62:1);
    if(was!==an||fresh)s.t0=fresh||!was?time-P*(2*s.a+Math.floor(s.b*97)*2):an==='guard'&&was==='atk'?time-P*.5:time;/* first seen: somewhere in its own round. After a blow: from the lowest pose up */
    const q=(time-s.t0)/P,x=q-Math.floor(q),N=M[an][0][0];
    if(M.loop)k=Math.floor(x*N)%N;
    else{const c=Math.floor(q),h=fr(Math.sin(c*7.13+s.a*91.7)*4137.31),g=G[3];
      if(an==='idle'&&c%2===1&&h<g){/* one of its two own gestures: in, held a while, out */const w=Math.min(.3,.55/P),v=Math.min(x,.94-x)/w;k=v<=.08?0:(h<g/2?6:11)+Math.min(4,Math.floor(v*5))}
      else if(an==='idle'){/* the quiet movement, then quite still for a while. Bones and stone mostly stand still */const u=x/G[2];k=u>=1||G[2]<.5&&c%2===1?0:Math.min(5,Math.floor((1-Math.cos(u*2*Math.PI))*3))}
      else k=Math.min(5,Math.floor((1-Math.cos(x*2*Math.PI))*3))}}
  s.an=an;s.k=k}
const pick0=B.pick;
/* the scorpion keeps its painted sheets; its mended fall and its struck pose come from the pack */
function part(m,A,t,an,k,d,H){const r=ROW[d],S=strip(t,an,r);if(!S)return A;const c=S.c;return{im:S.cv,sx:k*c[1],sy:0,w:c[1],h:c[2],fx:c[3],fy:c[4],flip:FLIP[d],sc:H/BM[t].h,an,row:r,own:an==='hit'?1:0}}
B.pick=function(m,time,d,H){const t=m.type,M=META[t];d=((d%8)+8)%8;if(!M||!(F.m||F.t||F.h||F.d))return pick0(m,time,d,H);beat(time);const s=seed(m);
  if(!M.walk){const A=pick0(m,time,d,H);if(!A)return A;if(m.dead){return F.d&&A.an==='die'?part(m,A,t,'die',Math.round(A.sx/A.w),d,H):A}
    if(F.h){if(m.st==='chase')strip(t,'hit',ROW[d]);const h=struck(m,s,time);if(h>=0&&A.an!=='atk')return part(m,A,t,'hit',h,d,H)}return A}
  if(F.t)d=turn(m,s,d,time,m.ak>0);if(!on(t))return pick0(m,time,d,H);
  const r=ROW[d];let an,k;
  if(m.dead){an='die';const n=M.die[0][0];k=Math.min(n-1,Math.floor((1-m.die/.6)*n*1.5))}
  else{if(m.st==='chase'){/* asked for before it is needed */strip(t,'atk',r);strip(t,'guard',r);strip(t,'die',r);if(F.h&&M.hit)strip(t,'hit',r)}
    const h=F.h&&M.hit?struck(m,s,time):-1;k=blow(m,s,M,time);
    if(k>=0){an='atk';s.an='atk'}
    else if(h>=0){an='hit';k=h;s.aw=m._awk||0;s.sw=time;if(s.an==='atk')s.an='guard'}
    else{if(!(m.fl>0&&!(F.h&&M.hit)&&s.an&&s.an!=='atk'&&time-s.sw<=.5))pose(m,s,M,time);else s.sw=time;/* struck, without a pose of its own: holds the one it was in */an=s.an;k=s.k}}
  s.tx=time;s.px=m.x;s.py=m.y;s.see=now;
  const S=strip(t,an,r);
  if(!S){/* being opened (a few ms): the last picture stays; at first sight any that is there */
    const L=s.A;if(L&&L.S.st===2){L.S.used=now;L.S.tk=tick;return Object.assign({},L.a,{sc:H/BM[t].h})}
    for(const a of['idle','guard','walk'])for(let j=0;j<5;j++){const o=PACK[t].s[a+j];if(o&&o.st===2)return done(m,s,t,a,0,d,H,o,j)}return null}
  return done(m,s,t,an,k,d,H,S,r)};
function done(m,s,t,an,k,d,H,S,r){const c=S.c,a={im:S.cv,sx:Math.min(k,c[0]-1)*c[1],sy:0,w:c[1],h:c[2],fx:c[3],fy:c[4],flip:FLIP[d],sc:H/BM[t].h,an,row:r,own:an==='hit'?1:0};S.used=now;S.tk=tick;s.A={S,a};return Object.assign({},a)}
})();
