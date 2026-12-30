/* 자동으로 만든 파일. 고치지 마세요: node tools/build_server_rules.mjs (게임 index.html의 전투 규칙 그대로) */
'use strict';
/* W: 모두가 함께 쓰는 땅과 표 (server/world.js), E: 이 유저 한 명의 것 (server/room.js) */
module.exports=function(W,E){
const {N,id,RG,MT,MSK,solid,town,sightBlock,free,los,tPass,MOBR,MARTH,M3MUL,FX2W,isle1,dk1Edge}=W,{P,INV,R,stat}=E;
const {maxHp,defP,atkBonus,spellBonus,wDice,wKind,atkCdP,CL,mrP,hitChance,enhK,procKind,procChance,ITEMS,PROCW}=stat;
const Math=E.Math,Date=E.Date;
const HW=32,HH=16,HDIR=0,started=true,LQ=9,HUSH={push(){},splice(){},length:0};
const parts=HUSH,TELE=E.tele,eproj=E.eproj,skfx=HUSH,hitFx=HUSH,GUSTS=E.gusts,FIRES=E.fires,drops=E.drops;
const window={MOBR,FX2:{wind:FX2W,splash(){}/* 그림 */},SK40:{slow:m=>m.slowU>time?.7:1},DAYNIGHT:E.day},SK40=window.SK40,FX2=window.FX2,DAYNIGHT=E.day;
const SND=E.snd,CONS={},fmtN=v=>v,IT=k=>ITEMS[k],float=()=>{},ring=()=>{},toast=()=>{},gearFell=()=>{},log=()=>{},wallPuff=()=>{},blockedMsg=()=>{E.blocked()},guardAI=()=>{},mobH=()=>0,bossKilled=E.bossKilled,addBuff=E.addBuff,iso=()=>[0,0],knBash=()=>false,backSpot=()=>null;
let DLAY=0,time=0,mobs=[],shake=0,target=null,safe=false,SPACE=null;const setTarget=m=>{target=m};
const hurt=E.hurt,whiff=E.whiff,KN5=window.KN5=E.kn5,kn5E=E.kn5E,BOSSMARK=window.BOSSMARK={kill:m=>E.bossGear(m,it=>drops.push({x:m.x+(R()-.5)*1.4,y:m.y+(R()-.5)*1.4,k:'item',it,n:1,t:0}))};
const CONS_HOLD=new Set(['wsafe','asafe']);
/* 유저 몸은 엔진(SPACE.hero)을 거쳐야만 움직인다. 몬스터 걸음은 게임과 같다 */
const move=(e,dx,dy,r,mob)=>{if(!mob){if(SPACE.raw)E.hwalk(dx,dy);else SPACE.hero(dx,dy,r,SPACE.own||0);return}if(free(e.x+dx,e.y,r,true))e.x+=dx;if(free(e.x,e.y+dy,r,true))e.y+=dy};
const MELEE_STOP=.5;
const BAL_RANGE={bow:6.4,spell:7.6,sight:1.2,melee:.78,meleeAny:1.35};const MELEE_FMAX=1.9;
const meleeF=(a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy);if(L<1e-6)return 1;const e=Math.hypot(HW*(dx-dy),HH*1.05*(dx+dy));return Math.min(MELEE_FMAX,HW*Math.SQRT2*L/e)};
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)-(window.MOBR&&a&&b?(b.t&&b.type&&!a.type?MOBR(b):a.t&&a.type&&!b.type?MOBR(a):0):0);
const calm=m=>m.t.guard&&!m.aggro;
function mobSD(fa){const c=Math.cos(fa),s=Math.sin(fa);return(Math.round(Math.atan2((c+s)/2,c-s)/(Math.PI/4))+16)%8}
const BAL_MR={cls:{knight:0,elf:4,mage:8,squire:0},perLv:.2,k:60,cap:.6,rk:40,rcap:.75};
const mrCut=v=>Math.min(BAL_MR.cap,Math.max(0,v)/(Math.max(0,v)+BAL_MR.k)),mrResist=v=>Math.min(BAL_MR.rcap,Math.max(0,v)/(Math.max(0,v)+BAL_MR.rk));
const MHX=1,acCut=()=>({elf:1/3,mage:.2})[P.cls]||.5;
/* 몬스터 기본 공격의 빗나감과 마법 피해 줄이기: 게임의 MOBMISS에서 식만 */
const MOBMISS=(()=>{const T={a:[.02,.003,.25],b:[.03,.005,.4],c:[.03,.008,.5]};const q='b',M={mrk:40,mcut(v){return M.mrk?Math.min(BAL_MR.cap,Math.max(0,v)/(Math.max(0,v)+M.mrk)):mrCut(v)},
  pct(lv,boss){const[b,k,cap]=T[q]||[0,0,0];if(!cap)return 0;const v=Math.min(cap,Math.max(.01,b+k*Math.max(0,defP())+.01*Math.max(-10,Math.min(10,P.lv-lv))));return boss?v/2:v},
roll(m){return!!(m&&m.t)&&!m.t.guard&&R()<M.pct(Math.max(1,m.t.lv|0),m.t.boss)},show(){E.missed()}};return M})();
const UNDEAD=new Set(['zombie','ghoul','mummy','bogm','skel','gskel','skull','wraith','gwraith','banshee','zombie2','skull2','skel2','wraith2','ghoul2','banshee2','iwraith','ighoul']),UDN={atk:1.3,def:.8,spd:1.12};
const nightUD=m=>!!(m&&window.DAYNIGHT&&DAYNIGHT.night&&UNDEAD.has(m.type));
function mobBlow(m,k,mag){const lv=Math.max(1,m.t.lv|0),w=Math.min(1.45,Math.max(.7,m.t.atk/(4.6*lv+2)))*(m.t.boss?1.8:1),str=Math.min(30,11+lv/5)*w;
  const raw=(Math.floor(R()*lv)+str/2+1)*k*MHX*(nightUD(m)?UDN.atk:1),cut=mag?0:Math.floor(R()*(Math.floor((10+defP())*acCut())+1));return Math.max(1,Math.round(raw-cut))}
function mobMR(t){if(t.mr!=null)return t.mr;const lv=t.lv||1,sk=(typeof MSK!='undefined'&&MSK[Object.keys(MT).find(k=>MT[k]===t)])||[],cast=t.bolt||t.fire||sk.includes('mark')||sk.includes('nova');
  return t.mr=t.boss?Math.round(12+lv*.7):cast?Math.round(6+lv*.45):0}
const MSK_LV=20,mobNoSk=m=>!m.t.boss&&(m.t.lv||1)<=MSK_LV;const MINION={iqueen:'fcguard',bogel:'bogm',sboss:'skull',dlord:'skel2',wwalpha:'wwolf',orcl:'orc',kscorp:'scorp',gking:'gskel',tgolem:'sgolem',flord:'fspirit'};

function skRange(k,dp){return k=='charge'?dp>2&&dp<6.5:k=='leap'?dp>1.8&&dp<6.5:k=='slam'?dp<1.7:k=='poison'?dp<1.25:k=='mark'||k=='volley'?dp<7.5:k=='rock'?dp>1.2&&dp<7:k=='sting'?dp>.7&&dp<5.5:k=='nova'?dp<3:k=='summon'}
function knock(m,f){const dx=P.x-m.x,dy=P.y-m.y,L=Math.hypot(dx,dy)||1;if(window.SPACE)SPACE.thrown=1;for(let k=0;k<6;k++)move(P,dx/L*f/6,dy/L*f/6,.25,false);if(window.SPACE)SPACE.thrown=0}
function mobSkill(m,dp,dt){
  if(m.t.boss&&!m.enr&&m.hp<m.t.hp*.4){m.enr=true;float(m.x,m.y,'분노!','#ff5040',true);shake=Math.max(shake||0,.3);ring(m.x,m.y,2,'#ff6040',24)}
  const a=m.act;
  if(!a){m.skCd=(m.skCd??(2+R()*3))-dt;if(m.skCd>0||!MSK[m.type]||mobNoSk(m))return false;
    const ok=MSK[m.type].filter(k=>skRange(k,dp)&&(k!='summon'||mobs.filter(x=>x.tmp&&x.owner==m&&!x.dead).length<3));if(!ok.length)return false;
    const k=ok[Math.floor(R()*ok.length)];m.skCd=(m.t.boss?3.2:5.5)*(m.enr?.65:1)+R()*3;
    const A={k,t:0,sx:m.x,sy:m.y,tx:P.x,ty:P.y,hit:false};m.act=A;
    if(k=='charge'){const dx=P.x-m.x,dy=P.y-m.y,L=Math.hypot(dx,dy)||1;A.dx=dx/L;A.dy=dy/L;A.len=Math.min(7,L+1.2);A.tx=m.x+A.dx*A.len;A.ty=m.y+A.dy*A.len;/* B-136: told by an aura on the body for 1 s instead of a mark on the ground */if(!(A.lg=A.wind=window.FX2&&FX2.wind(k,m.type))){A.wind=.6;TELE.push({m,k:'line',x:m.x,y:m.y,x1:A.tx,y1:A.ty,w:.55,t:0,dur:.6})}}
    else if(k=='leap'){A.wind=.35;A.air=.55;A.r=m.t.boss?2:1.5;TELE.push({m,k:'circ',x:P.x,y:P.y,r:A.r,t:0,dur:.9})}
    else if(k=='slam'){A.r=m.t.boss?2.4:1.8;A.wind=.85;TELE.push({m,k:'circ',x:m.x,y:m.y,r:A.r,t:0,dur:.85,follow:true})}
    else if(k=='mark'){A.r=1.3;A.wind=1.05;TELE.push({m,k:'circ',x:P.x,y:P.y,r:A.r,t:0,dur:1.05,col:'150,110,255',mark:1})}
    else if(k=='rock'){/* golems lift rocks out of their own body, then hurl them where you stood */A.r=m.t.boss?1.8:1.3;A.wind=1.1;A.fly=.55;TELE.push({m,k:'circ',x:P.x,y:P.y,r:A.r,t:0,dur:A.wind+A.fly})}
    else if(k=='sting'){/* scorpions raise the tail and shoot a venom needle along a marked line */if(!(A.lg=A.wind=window.FX2&&FX2.wind(k,m.type))){A.wind=.55;const dx=P.x-m.x,dy=P.y-m.y,L=Math.hypot(dx,dy)||1;TELE.push({m,k:'line',x:m.x,y:m.y,x1:m.x+dx/L*7,y1:m.y+dy/L*7,w:.35,t:0,dur:.55})}}
    else if(k=='nova'){A.r=3.4;A.wind=1.3;TELE.push({m,k:'circ',x:m.x,y:m.y,r:A.r,t:0,dur:1.3,follow:true})}
    else if(k=='volley'){A.wind=.45}else if(k=='poison'){A.wind=.35}else if(k=='summon'){A.wind=.9}
    m.ak=1;m.am=k=='slam'||k=='nova'||k=='leap'||k=='rock'?1:2;return true}
  a.t+=dt;const ex=P.x-m.x,ey=P.y-m.y;if(a.k!='charge')m.face=(ex-ey)>=0?1:-1;
  const done=()=>{m.act=null;for(let i=TELE.length-1;i>=0;i--)if(TELE[i].m==m)TELE.splice(i,1)};
  if(a.k=='charge'){if(a.t<a.wind){m.lunge=.3;/* a long windup keeps its aim on the hero and locks it .6 s before the dash, as long as the short one gave to step aside */if(a.lg&&a.t<a.wind-.6){const L=dp||1;a.dx=ex/L;a.dy=ey/L;a.len=Math.min(7,L+1.2);a.tx=m.x+a.dx*a.len;a.ty=m.y+a.dy*a.len}return true}const sp=10*dt,L=Math.hypot(a.tx-m.x,a.ty-m.y);
    if(L<.2||a.t>a.wind+.9){done();return true}const ox=m.x,oy=m.y;mobMv(m,a.dx*Math.min(sp,L),a.dy*Math.min(sp,L),'charge');m.lunge=1;if(R()<.6)parts.push({x:m.x,y:m.y,vx:(R()-.5),vy:(R()-.5),z:2,vz:8,t:0,life:.4,col:'#b8a888'});
    if(!a.hit&&(dist(m,P)<.95||window.SPACE&&SPACE.on&&SPACE.touches(m))){a.hit=true;hurt(m,1.4);knock(m,1.1);shake=Math.max(shake||0,.1)}if(m.x==ox&&m.y==oy)done();return true}
  if(a.k=='leap'){if(a.t<a.wind){m.jz=0;return true}const u=Math.min(1,(a.t-a.wind)/a.air);const l_=window.SPACE&&SPACE.on?SPACE.land(m,a):null,lx=l_?l_.lx:a.tx,ly=l_?l_.ly:a.ty;m.x=a.sx+(lx-a.sx)*u;m.y=a.sy+(ly-a.sy)*u;m.jz=Math.sin(u*Math.PI)*(m.t.boss?60:42);
    if(u>=1){m.jz=0;if(solid(m.x,m.y)||town(m.x,m.y)){m.x=a.sx;m.y=a.sy}if(Math.hypot(P.x-a.tx,P.y-a.ty)<a.r){hurt(m,1.5);knock(m,.8)}shake=Math.max(shake||0,m.t.boss?.22:.13);if(!(window.MGRND&&MGRND.burst(m,a.tx,a.ty,a.r,time))){if(window.HITFEEL)HITFEEL.quake(a.tx,a.ty,a.r,iso,!!m.t.boss);ring(a.tx,a.ty,a.r,'#c8b090',14)}SND.play('die',{big:true,mob:m});done()}return true}
  if(a.k=='slam'||a.k=='nova'){if(a.t<a.wind)return true;if(dp<a.r){hurt(m,a.k=='nova'?1.8:1.3,a.k=='nova'?1:0);knock(m,a.k=='nova'?1.4:.6)}shake=Math.max(shake||0,a.k=='nova'?.24:.12);if(!(window.MGRND&&MGRND.burst(m,m.x,m.y,a.r,time))){if(window.HITFEEL)HITFEEL.quake(m.x,m.y,a.r,iso,!!m.t.boss||a.k=='nova');ring(m.x,m.y,a.r,a.k=='nova'?'#f0b878':'#c8b090',a.k=='nova'?22:13)}m.lunge=1;done();return true}
  if(a.k=='rock'){if(a.t<a.wind+a.fly){if(a.t<a.wind&&R()<.25)parts.push({x:m.x+(R()-.5)*.8,y:m.y+(R()-.5)*.8,vx:0,vy:0,z:4,vz:30,t:0,life:.45,col:'#a89878'});return true}
    if(Math.hypot(P.x-a.tx,P.y-a.ty)<a.r){hurt(m,1.4);knock(m,.5)}shake=Math.max(shake||0,m.t.boss?.2:.12);if(!(window.MGRND&&MGRND.burst(m,a.tx,a.ty,a.r,time)))ring(a.tx,a.ty,a.r,'#b8aa90',14);for(let k=0;k<7;k++)parts.push({x:a.tx+(R()-.5)*.8,y:a.ty+(R()-.5)*.8,vx:(R()-.5)*2,vy:(R()-.5)*2,z:6,vz:40+R()*50,t:0,life:.55,col:R()<.5?'#8a7a64':'#5e5448'});SND.play('die',{big:true,mob:m});done();return true}
  if(a.k=='sting'){if(a.t<a.wind){m.shot=.4;if(R()<.3)parts.push({x:m.x,y:m.y,vx:0,vy:0,z:30,vz:20,t:0,life:.35,col:'#9ae04a'});return true}const L=Math.hypot(ex,ey)||1,b=Math.atan2(ey/L,ex/L);for(const da of(m.t.boss?[-.22,0,.22]:[0]))eproj.push({x:m.x,y:m.y,m,t:0,k:'sting',fx:Math.cos(b+da),fy:Math.sin(b+da),vx:0,vy:0});SND.play('bow',{mob:m});done();return true}
  if(a.k=='mark'){if(a.t<a.wind)return true;if(Math.hypot(P.x-a.tx,P.y-a.ty)<a.r){hurt(m,1.5,1);if(!P.dead){if(R()>=mrResist(mrP())){addBuff('curse',.7,3);float(P.x,P.y,'저주: 느려짐','#b89cff','sm')}}}if(!(window.MSHOT&&MSHOT.thorns(a.tx,a.ty,a.r,time))){ring(a.tx,a.ty,a.r,'#c4b4f0',13);for(let k=0;k<8;k++)parts.push({x:a.tx+(R()-.5)*.6,y:a.ty+(R()-.5)*.6,vx:0,vy:0,z:4,vz:70+R()*60,t:0,life:.6,col:'#d8c8ff'})}SND.play('zap',{mob:m,ns:'curse'});done();return true}
  if(a.k=='volley'){if(a.t<a.wind){m.shot=.4;return true}const L=Math.hypot(ex,ey)||1,b=Math.atan2(ey/L,ex/L);for(const da of[-.28,0,.28])eproj.push({x:m.x,y:m.y,m,t:0,k:m.t.fire?'fbolt':m.t.bolt?'bolt':'arrow',fx:Math.cos(b+da),fy:Math.sin(b+da),vx:0,vy:0});SND.play(m.t.bolt?'zap':'bow',{mob:m});done();return true}
  if(a.k=='poison'){if(a.t<a.wind){m.lunge=.4;return true}m.lunge=1;if(dp<1.35){hurt(m,1.1);P.dot={t:4,acc:0,dps:Math.max(2,Math.round(m.t.atk*.08)),m}}done();return true}
  if(a.k=='summon'){if(a.t<a.wind){/* the dice are thrown either way, so the minions land where they always did */const dot=R()<.5&&{x:m.x+(R()-.5)*2,y:m.y+(R()-.5)*2,vx:0,vy:0,z:2,vz:40,t:0,life:.6,col:'#ffd080'};if(!(window.MGRND&&MGRND.call(m,a.t/a.wind,time))&&dot)parts.push(dot);return true}
    const tp=MINION[m.type];for(let k=0;k<2;k++){const an=R()*6.283,x=m.x+Math.cos(an)*1.6,y=m.y+Math.sin(an)*1.6;if(!free(x,y,.3,true))continue;const T2=MT[tp];
      mobs.push({type:tp,t:T2,x,y,hx:x,hy:y,hp:T2.hp,st:'chase',wt:0,tx:x,ty:y,cd:1,fl:0,dead:false,die:0,resp:0,face:1,ph:R()*6,aggro:true,lunge:0,tmp:true,owner:m});if(!(window.MGRND&&MGRND.burst(m,x,y,.8,time,1)))ring(x,y,.8,'#ffd080',12)}
    float(m.x,m.y,'부하 소환!','#ffd080',true);done();return true}
  done();return false}

function gridPath(sx,sy,tx,ty,lim){const si=Math.floor(sx),sj=Math.floor(sy),ti=Math.floor(tx),tj=Math.floor(ty);if(Math.abs(ti-si)>lim||Math.abs(tj-sj)>lim)return null;
  const W2=lim*2+1,ox=si-lim,oy=sj-lim,prev=new Int32Array(W2*W2).fill(-1),qx=[si],qy=[sj];prev[(sj-oy)*W2+(si-ox)]=-2;
  for(let h=0;h<qx.length;h++){const i=qx[h],j=qy[h];if(i==ti&&j==tj){const pts=[];let k=(j-oy)*W2+(i-ox);while(prev[k]!=-2){pts.push([k%W2+ox+.5,((k/W2)|0)+oy+.5]);k=prev[k]}return pts.reverse()}
    for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const ni=i+a,nj=j+b,li=ni-ox,lj=nj-oy;if(li<0||lj<0||li>=W2||lj>=W2)continue;const k=lj*W2+li;if(prev[k]!=-1)continue;
      if(!(ni==ti&&nj==tj)&&!tPass(ni,nj))continue;if(a&&b&&(!tPass(i+a,j)||!tPass(i,j+b)))continue;prev[k]=(j-oy)*W2+(i-ox);qx.push(ni);qy.push(nj)}}return null}

const mobMv=(m,dx,dy,why)=>{if(window.SPACE&&SPACE.on)SPACE.move(m,dx,dy,why);else move(m,dx,dy,.3,true)};
function unstick(m){let best=null,bd=1e9;const ci=Math.floor(m.x),cj=Math.floor(m.y);
  for(let r=1;r<=3&&!best;r++)for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){if(Math.max(Math.abs(a),Math.abs(b))!=r)continue;const x=ci+a+.5,y=cj+b+.5;if(!free(x,y,.3,true)||RG[id(ci+a,cj+b)]!=RG[id(ci,cj)])continue;const d=Math.hypot(x-P.x,y-P.y)+Math.hypot(a,b)*.6;if(d<bd){bd=d;best={x,y}}}
  if(best){for(let k=0;k<8;k++)parts.push({x:m.x,y:m.y,vx:(R()-.5)*1.5,vy:(R()-.5)*1.5,z:2,vz:30,t:0,life:.45,col:'#b8a888'});m.x=best.x;m.y=best.y;if(window.SPACE&&SPACE.on)SPACE.put(m,'fix')}m.stuck=0;m.path=null;m.slide=null}
/* 1층의 굽은 난간과 기둥 사이로 들어간 주인공에게 가는 길. 칸 단위 길찾기는 이런 틈을 못 보므로, 몸이 지나는지 .3칸(못 찾으면 .15칸) 간격으로 직접 살핌.
   가까이에서 막혔을 때만, .15초에 한 마리만, 못 찾으면 2.5초 뒤에 다시. m.path에 넣고 true */
let dk1PathT=-1;function dk1Path(m,spd){const dx=P.x-m.x,dy=P.y-m.y;if(DLAY!==1||Math.abs(dx)>4.5||Math.abs(dy)>4.5||m.dkT>time&&m.dkT<time+3||time>=dk1PathT&&time-dk1PathT<.15||!dk1Edge(P.x,P.y)&&!dk1Edge(m.x,m.y))return false;dk1PathT=time;
  /* 주인공 자리에서 거꾸로 번져 나감: 주인공이 선 좁은 틈에 간격이 맞음 */
  for(const S of[.3,.15]){const H=20,W=H*2+1,prev=new Int16Array(W*W).fill(-1),q=[H*W+H],X=k=>P.x+(k%W-H)*S,Y=k=>P.y+((k/W|0)-H)*S,ok=k=>free(X(k),Y(k),.3,true);prev[q[0]]=-2;
  for(let h=0;h<q.length;h++){const k=q[h],i=k%W,j=k/W|0,x=X(k),y=Y(k);
    if(h&&Math.abs(m.x-x)<=S+.01&&Math.abs(m.y-y)<=S+.01&&(free(x,m.y,.3,true)||free(m.x,y,.3,true))){const pts=[];for(let c=k;c!==-2;c=prev[c])pts.push([X(c),Y(c)]);pts.dk=1;m.path=pts;m.pt=pts.length*S*1.3/Math.max(.5,spd)+.3;return true}
    for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const I=i+a,J=j+b,n=J*W+I;if(I<0||J<0||I>=W||J>=W||prev[n]!==-1)continue;if(!ok(n)){prev[n]=-3;continue}if(a&&b&&(!ok(j*W+I)||!ok(J*W+i)))continue;prev[n]=k;q.push(n)}}if(q.length>800)break/* 넓은 곳이면 틈이 아님 */}
  m.dkT=time+2.5;return false}
function mobChase(m,dt,dp){const sp=m.t.spd*(m.enr?1.3:1)*(nightUD(m)?UDN.spd:1)*(window.SK40?SK40.slow(m):1)*dt,ox=m.x,oy=m.y;
  if(m.slide&&m.slide.t>0){m.slide.t-=dt;move(m,m.slide.dx*sp,m.slide.dy*sp,.3,true);if(Math.hypot(m.x-ox,m.y-oy)>sp*.35)return false;m.slide=null}
  let tx=P.x,ty=P.y;if(m.path&&m.path.length){m.pt-=dt;const[wx,wy]=m.path[0];if(Math.hypot(wx-m.x,wy-m.y)<(m.path.dk?.06:.25))m.path.shift();if(m.path.length){tx=m.path[0][0];ty=m.path[0][1]}if(m.pt<=0)m.path=null}
  const ex=tx-m.x,ey=ty-m.y,L=Math.hypot(ex,ey)||1,st=m.path&&m.path.dk?Math.min(sp,L):sp;move(m,ex/L*st,ey/L*st,.3,true);
  const moved=Math.hypot(m.x-ox,m.y-oy);if(moved<st*.35){m.stuck=(m.stuck||0)+dt;if(!m.path||!m.path.length){if(!dk1Path(m,sp/dt)){m.path=gridPath(m.x,m.y,P.x,P.y,14);m.pt=.5}}
    if(m.stuck>.6&&!m.slide){const a0=Math.atan2(ey,ex);for(const da of[1.2,-1.2,.6,-.6,1.9,-1.9,2.6,-2.6]){const dx=Math.cos(a0+da),dy=Math.sin(a0+da);if(free(m.x+dx*.4,m.y+dy*.4,.3,true)){m.slide={dx,dy,t:.45};break}}}
    if(m.stuck>2.2)unstick(m)}else m.stuck=Math.max(0,(m.stuck||0)-dt*2);
  return false}

function stepEProj(dt){for(let i=eproj.length-1;i>=0;i--){const q=eproj[i];q.t+=dt;if(q.m.dead&&window.FEEL2&&FEEL2.e){/* its owner is dead and it can no longer hurt: fade out */if((q.gone=(q.gone||0)+dt)>.12){eproj.splice(i,1);continue}}if(q.fx!=null){const sp=9*dt;q.x+=q.fx*sp;q.y+=q.fy*sp;q.vx=q.fx;q.vy=q.fy;if(!q.past&&Math.hypot(P.x-q.x,P.y-q.y)<.45&&!P.dead&&!town(P.x,P.y)&&!q.m.dead){const h0=P.hp;hurt(q.m,q.k=='sting'?.9:.8,q.k=='bolt'||q.k=='fbolt'?1:0);if(q.ms)MSHOT.hit(q,time,P.hp>=h0);if(q.k=='sting'&&window.FX2)FX2.splash((q.fx-q.fy)*HW,(q.fx+q.fy)*HH);if(q.k=='sting'&&!P.dead){P.dot={t:4,acc:0,dps:Math.max(2,Math.round(q.m.t.atk*.08)),m:q.m}}eproj.splice(i,1)}else if(q.t>(q.k=='sting'?.78:1.1)/* a sting flies 7 tiles, the rest 9.9 */||solid(q.x,q.y)||sightBlock(q.x,q.y))eproj.splice(i,1);continue}const ex=P.x-q.x,ey=P.y-q.y,L=Math.hypot(ex,ey);q.vx=ex/(L||1);q.vy=ey/(L||1);const sp=10*dt;
  if(L<=sp+.2&&!q.k.includes('bolt')&&!P.dead&&!town(P.x,P.y)&&!q.m.dead&&MOBMISS.roll(q.m)){/* 빗나간 화살은 옆으로 스쳐 지나감 */MOBMISS.show();const a=Math.atan2(ey,ex)+(R()<.5?-.16:.16);q.fx=Math.cos(a);q.fy=Math.sin(a);q.past=1;q.t=.8;continue}if(L<=sp+.2||q.t>2||P.dead||town(P.x,P.y)){if(L<=sp+.2&&!P.dead&&!town(P.x,P.y)&&!q.m.dead){const h0=P.hp;hurt(q.m,1,q.k=='bolt'||q.k=='fbolt'?1:0,1)/* 빗나감은 위에서 이미 정함 */;if(q.ms)MSHOT.hit(q,time,P.hp>=h0)}eproj.splice(i,1);continue}q.x+=q.vx*sp;q.y+=q.vy*sp;if(sightBlock(q.x,q.y)){wallPuff(q.x,q.y);eproj.splice(i,1)}}}
const OPTDROP=(()=>{const isOpt=k=>{const it=ITEMS[k];if(!it)return false;
    return !!(it.hpr||it.mpr||it.pb||it.ub||(typeof PROCW!='undefined'&&PROCW[k])||(/^[rne]$/.test(it.slot)&&it.set)||(it.slot=='c'&&(it.hp||it.mp||it.atk)))};
  const ks=Object.keys(ITEMS).filter(isOpt),
    A=ks.filter(k=>/^[rne]$/.test(ITEMS[k].slot)||k=='c_ember'),                       /* 장신구 세트, 잿불 망토 */
    C=ks.filter(k=>['dragon','moon','astral'].includes(ITEMS[k].set)||PROCW[k]||ITEMS[k].top||k=='c_dusk'), /* 최상급 세트, 발동 무기, 황혼 망토 */
    B=ks.filter(k=>!A.includes(k)&&!C.includes(k)&&k!='c_phoenix');                     /* 2단계 세트, 견갑, 생기·마력 바지 */
  const OPT=new Set(ks),bossT=lv=>lv<20?A.map(k=>[k,.03]):lv<35?[...A.map(k=>[k,.025]),...B.map(k=>[k,k[0]=='a'?.008:.012])]
    :[...A.map(k=>[k,.02]),...B.map(k=>[k,k[0]=='a'?.01:.015]),...C.map(k=>[k,PROCW[k]?.003:k[0]=='a'?.004:.006])];
  return{OPT,isOpt,
    /* a boss's loot with its band's option gear added once (lazy, so bosses added later get it too) */
    boss(t){if(!t._optd){t._optd=1;const have=new Set((t.loot||[]).map(x=>x[0]));t.loot=[...(t.loot||[]),...bossT(t.lv||1).filter(e=>!have.has(e[0]))]}return t.loot},
    /* a normal monster: Lv30+ only, one roll per kill */
    rare(t){if(t.boss||t.guard||(t.lv||0)<30)return null;if(R()>=((t.lv||0)>=40?1/2500:1/4000))return null;
      const pool=(t.lv||0)>=40&&R()<.25?C:B;return pool[Math.floor(R()*pool.length)]},
    ok:(t,k)=>!OPT.has(k)||t.boss||(t.lv||0)>=30}})();
const ISLEDROP={gold:0.6,
  field:{slime:[{c0:25},{s_cotton:1},{s_silk:0.05}],
    goblin:[{c0:15,s0:3},{w_dagger:1,h_leather:0.8},{g_sylv:0.03}],
    bslime:[{c0:20,mp:2},{of_orb1:0.7},{b_star:0.03}],
    mushr:[{c0:18,an:4},{st_oak:0.8},{h_star:0.03}],
    boar:[{c0:30},{b_leather:1,p_cloth:1},{b_guard:0.03}],
    miner:[{c0:22,h1:2},{sh_wood:0.8,g_leather:1},{e_copper:0.2,h_iron:0.05}],
    thornw:[{s0:6},{bw_hunt:0.8},{h_sylv:0.04}],
    spider:[{c0:18,an:6},{of_book1:0.7,c_wander:0.6},{g_star:0.05}],
    gwolf:[{s0:5,sp:0.5},{a_leather:0.7,p_leather:0.8},{n_bone:0.2,b_elf:0.05}],
    orc:[{c0:25,h1:5},{w_iron:1,h_leather:1},{r_power:0.15,w_great:0.08}],
    dwarf:[{h1:8},{sh_wood:1.2,w_iron:0.5},{r_guard:0.15,sh_kite:0.08,g_guard:0.05}],
    vspider:[{an:8,mp:4},{st_oak:1,of_orb1:0.7},{r_life:0.12,st_star:0.08}],
    orca:[{s0:6,sp:1},{bw_hunt:1,b_leather:1},{e_copper:0.2,bw_elven:0.1}]},
  dungeon:{dwarf:[{h1:10},{sh_wood:1,w_iron:0.7},{r_guard:0.2,g_iron:0.1,sh_kite:0.08}],
    vspider:[{an:8,mp:4},{st_oak:0.8,of_book1:1},{r_life:0.15,g_star:0.1}],
    orcw:[{h1:12},{w_iron:1,a_leather:1},{r_power:0.2,w_great:0.12}],
    orcs:[{mp:8},{of_orb1:1,c_wander:0.8},{n_bone:0.25,st_star:0.12}],
    dwolf:[{sp:2},{bw_hunt:1,p_leather:1.2},{b_elf:0.12,h_sylv:0.1}],
    zombie:[{h1:12,an:3},{a_leather:1.2},{s_silk:0.15,h_guard:0.12}],
    skull:[{mp:8},{st_oak:1},{h_star:0.15,st_elder:0.12}],
    skel:[{h1:12},{w_dagger:1,sh_wood:1},{w_knight:0.12,a_mail:0.12}],
    ghoul:[{an:6,sp:1.5},{g_leather:1.4,c_wander:1},{g_sylv:0.15,b_iron:0.12}],
    wraith:[{mp:8,sp:1},{of_book1:1},{bw_elven:0.15,b_star:0.15}],
    sboss:[{h2:100},{},{w_knight:8,bw_elven:8,st_star:8,a_mail:8,sh_kite:6,h_guard:5,h_sylv:5,h_star:5,wsafe:24,asafe:23}]},
  item:{c0:{k:'pot',g:0},h1:{k:'pot',g:1},h2:{k:'pot',g:2},mp:{k:'mpot'},s0:{k:'spot0'},sp:{k:'spot'},an:{k:'anti'}},
  /* the table for this kill, or null anywhere off the island; an island monster with no row (the guards) drops nothing but gold */
  row(m){const T=DLAY==3?this.dungeon:!DLAY&&isle1(m.x,m.y)?this.field:null;return T&&(T[m.type]||[{},{},{}])},
  one(o){let r=R()*100;for(const k in o){r-=o[k];if(r<0)return k}return null},
  drop(m,row){const put=(o,s)=>drops.push(Object.assign({x:m.x+(R()-.5)*s,y:m.y+(R()-.5)*s,n:1,t:0},o)),p=this.one(row[0]),it=this.one({...row[1],...row[2]});
    if(p)put({...this.item[p],n:m.t.boss?2:1},.8);
    if(it&&!CONS_HOLD.has(it))put({k:'item',it},1.2)}};

const RESPF=.5;function kill(m){
  if(window.TUT)try{TUT.ev('kill',m)}catch(e){}m.dead=true;m.act=null;m.jz=0;m.die=.6;m.dk=window.FEEL2&&FEEL2.d?FEEL2.fall(mobH(m),m.t.boss):1;if(window.HITFEEL)HITFEEL.die(m,iso);m.resp=m.t.boss?m.t.resp:m.t.resp*RESPF;if(m.t.boss)bossKilled(m);SND.play('die',{type:m.type,h:mobH(m),dx:m.x-P.x,dy:m.y-P.y,slime:m.type=='slime'||m.type=='bslime',big:m.type=='ashk'||m.type=='kscorp'||m.type=='mummy'||m.type=='orcl'||m.type=='warden'||m.type=='orcw'||m.type=='dknight'||m.type=='zombie'||m.type[0]=='g'&&m.type!='goblin'});if(target==m)setTarget(null);
  E.xp(m);const pxg=0;const dn0=drops.length;
  let g=m.t.gold[0]+Math.floor(R()*(m.t.gold[1]-m.t.gold[0]+1));const isle=ISLEDROP.row(m);if(isle&&g>0)g=Math.max(1,Math.floor(g*ISLEDROP.gold+R()));
  drops.push({x:m.x+(R()-.5)*.5,y:m.y+(R()-.5)*.5,k:'gold',n:g,t:0});
  if(isle)ISLEDROP.drop(m,isle);else{
  /* health potion grade by monster level: Lv1~15 일반, 16~25 중급, 26+ 중급 or 고급 at random */
  if(R()<m.t.pot){const L=m.t.lv||1,g=L<=15?1:L<=25?2:(R()<.5?2:3);drops.push({x:m.x+(R()-.5)*.6,y:m.y+(R()-.5)*.6,k:'pot',g,n:m.t.boss?5:1,t:0})}
  if(R()<m.t.pot*.8)drops.push({x:m.x+(R()-.5)*.8,y:m.y+(R()-.5)*.8,k:'mpot',n:m.t.boss?4:1,t:0});if(R()<m.t.pot*.22)drops.push({x:m.x+(R()-.5)*.8,y:m.y+(R()-.5)*.8,k:'spot',n:m.t.boss?2:1,t:0});{const ps=MSK[m.type]&&MSK[m.type].some(k=>k=='poison'||k=='sting');if(R()<(ps?m.t.pot*.4:.03))drops.push({x:m.x+(R()-.5)*.8,y:m.y+(R()-.5)*.8,k:'anti',n:m.t.boss?3:1,t:0})}}
  if(isle);else if(m.t.boss)OPTDROP.boss(m.t);else{const ok=OPTDROP.rare(m.t);if(ok){drops.push({x:m.x+(R()-.5)*1.2,y:m.y+(R()-.5)*1.2,k:'item',it:ok,n:1,t:0})}}
  if(m.t.loot){if(!isle){/* b657: nothing on CONS_HOLD (safe scrolls) drops, and nothing takes its place; every other chance is as before */let got=0;for(const[k,c]of m.t.loot)if(OPTDROP.ok(m.t,k)&&R()<c){got++;if(!CONS_HOLD.has(k))drops.push({x:m.x+(R()-.5)*1.4,y:m.y+(R()-.5)*1.4,k:'item',it:k,n:1,t:0})}if(!got&&!CONS_HOLD.has('wsafe'))drops.push({x:m.x+.4,y:m.y,k:'item',it:'wsafe',n:1,t:0})}
    toast(m.t.name+'을(를) 쓰러뜨렸다!',true);for(let k=0;k<40;k++)parts.push({x:m.x,y:m.y,vx:Math.cos(k/40*6.28)*3.5,vy:Math.sin(k/40*6.28)*3.5,z:6,vz:70,t:0,life:1,col:k%2?'#ffd23f':'#fff3c0'})}
  /* b687 (B-264): the boss's own mark, and now and then its own gear */if(window.BOSSMARK)BOSSMARK.kill(m);
  /* B-153: every piece of gear on the ground gives the same notice and sound (no grades). Drops live on the player's own device */
  for(let i=dn0;i<drops.length;i++)if(drops[i].k=='item'&&!CONS[drops[i].it])gearFell(m.t.name,drops[i].it);
  log(`${m.t.name}을(를) 쓰러뜨렸습니다.${pxg>0?` 경험치 +${fmtN(pxg)}`:''}`);
}
let procLock=false;
function weaponProc(m,dmg){const e=enhK(INV.eq.w),pk=procKind();if(!pk||procLock||R()>=procChance(e))return;procLock=true;const wind=pk=='wind',bonus=Math.max(1,Math.round(dmg*(.5+(e-6)*.08)));
  const dmgT=(t,d,tag,col)=>{t.hp-=d;t.fl=.12;t.aggro=true;t.st='chase';if(t.hp<=0&&t!==m&&!t.dead)kill(t)};
  if(pk=='bolt'){const tg=[m,...mobs.filter(x=>x!==m&&!x.dead&&!calm(x)&&dist(x,m)<3).sort((a,b)=>dist(a,m)-dist(b,m)).slice(0,2)];
    tg.forEach((t,i)=>{skfx.push({k:'tbolt',x:t.x,y:t.y,t:-i*.07,life:.55,big:i?0:1});dmgT(t,i?Math.round(bonus*.6):bonus,'벼락','#a8ecff')});SND.play('zap');shake=Math.max(shake||0,.16)}
  else if(pk=='fire'){for(const t of mobs){if(t.dead||dist(t,m)>1.7)continue;dmgT(t,t===m?bonus:Math.round(bonus*.5),'화염','#ffb070')}FIRES.push({x:m.x,y:m.y,t:0});SND.play('zap')}
  else{/* the gale hits only the struck target and keeps swirling round it for about 3 s */dmgT(m,bonus,'바람','#bfe8ff');for(const g of GUSTS)if(g.m===m)g.t=Math.min(g.t,.2);if(!GUSTS.some(g=>g.m===m))GUSTS.push({m,x:m.x,y:m.y,t:0,sx:P.x,sy:P.y});SND.play('swing',2)}
  procLock=false}
function hit(m,mult,sp,dk){if(P.voy)return;if(m.duel){if(los(P.x,P.y,m.x,m.y))DUEL.hit(m,mult,sp,dk);else blockedMsg();return}if(!los(P.x,P.y,m.x,m.y)){blockedMsg();return}if(window.KN5&&!sp)mult=KN5.third(mult,m,kn5E());if(!(sp&&P.cls=='mage')&&R()>hitChance(m)){whiff(m);return}
  const[da,db]=sp||wDice(m);let dmg=Math.round((da+Math.floor(R()*(db-da+1))+(sp?spellBonus():atkBonus()))*mult*(sp?1-mrCut(mobMR(m.t)):1))-(sp?0:Math.round(m.t.def/5))/* armour trims a little off each blow (classic damage reduction), it no longer swallows whole hits */;let crit=R()<CL().crit;if(crit)dmg=Math.round(dmg*1.5);if(nightUD(m))dmg=Math.round(dmg*UDN.def);dmg=Math.max(1,dmg);if(P.traitHit)dmg=P.traitHit(dmg,m.t);
  m.hp-=dmg;if(window.TUT)try{TUT.ev('hit',m)}catch(e){}m.fl=.12;if(!m.t.boss)m.hs=.12;m.lastHit=Date.now();m.aggro=true;if(m.t.guard)for(const g of mobs)if(g.t.guard&&!g.dead&&Math.hypot(g.x-m.x,g.y-m.y)<9)g.aggro=true;SND.play('hit',{crit,type:m.type,w:wKind(),h:mobH(m),wp:!sp&&window.FEEL2?FEEL2.wp(IT(INV.eq.w)):'',dx:m.x-P.x,dy:m.y-P.y,big:!!m.t.boss,slime:m.type=='slime'||m.type=='bslime'});m.st='chase';m.sw=0;
  
  /* no damage numbers on monsters: the HP bar tells it; a critical still flashes a short word */
  /* b446 타격감: the struck side gets a short cut, flare and sparks shaped by the weapon or spell, and the body is pushed back a few pixels (fieldfx/hitfeel.js; drawing only) */
  let bkS=null;const np=parts.length;if(window.HITFEEL){const hk=sp?sp.hk||(sp===SPDICE.bolt?'fire':sp===SPDICE.farrow?'flame':sp===SPDICE.thunder?'bolt':sp===SPDICE.brain?'storm':'fire'):wKind()=='bow'?'pierce':wKind()=='staff'||knBash()?'blunt':'slash';const sh=HITFEEL.hit(m,{ax:P.x,ay:P.y,kind:hk,crit,boss:!!m.t.boss,cs:P.cs,mv:hk=='slash'&&P.mix&&window.KSPR&&KSPR.mixBlow?KSPR.mixBlow({g:P.gender,cls:P.cls,eq:INV.eq},['sA','sB','sC','sE'][P.cs],(((P.hd??0)%8)+14)%8):null,ln:P.mix?heroLunge(.42):null,at:P.mix?heroBlade(atkSeq):null,lq:LQ,iso,spot:bkS=sp?null:backSpot(m,...iso(m.x,m.y)),thin:hk=='pierce'&&window.BOWFX?BOWFX.thin:0,wp:hk=='blunt'&&window.BASHFX&&BASHFX.ready()&&knBash()?'bash':hk=='blunt'&&window.MAGEFX&&MAGEFX.on(P,INV.eq)?MAGEFX.land(m):hk=='slash'&&window.FEEL2&&FEEL2.w?FEEL2.wp(IT(INV.eq.w)):hk=='frost'&&window.ICEFX&&ICEFX.ready()?'ice':''});if(sh)shake=Math.max(shake||0,sh)}
  else{for(let i=0;i<(crit?9:5);i++){const a=R()*6.283,v=2+R()*3;parts.push({x:m.x,y:m.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,z:18+R()*12,vz:40+R()*40,t:0,life:.25,ln:true,col:crit?'#ffe27a':'#fff6e0'})}hitFx.push({x:m.x,y:m.y,t:0,crit})}
  for(let i=0;i<(window.HITFEEL?3:5);i++)parts.push({x:m.x,y:m.y,vx:(R()-.5)*3,vy:(R()-.5)*3,z:16+R()*10,t:0,life:.35,hb:1,col:({slime:'#9fe06a',bslime:'#ff9ad0',ashk:'#c8c4bc',ashm:'#b8a8ff',boar:'#d9a066',goblin:'#8ab84a',miner:'#e0b070',orc:'#a0c060',orcw:'#a0c060',lizard:'#b0c060',scorp:'#e06040',kscorp:'#ffd040',mummy:'#e8dcb0',bandit:'#d8b080',orca:'#a0c060',orcl:'#c8e070',dwarf:'#e0a070',zombie:'#8aa070',skull:'#90ffb0',skel:'#f0e8d0',wraith:'#b0c8ff',dknight:'#c090ff',gskel:'#e8dcb8',gsham:'#80f0d0',ggrd:'#a8b0a0',gwraith:'#a8e8ff',gking:'#ffd870',sgolem:'#b0aca0',rgolem:'#80d8ff',cgolem:'#c8a0ff',mgolem:'#ff8040',tgolem:'#ffd080',lslime:'#ff7030',salam:'#ff9040',fspirit:'#ffc060',ogolem:'#8a60b0',flord:'#ff5020'})[m.type]||'#c6f6ff'});
  if(bkS)for(let i=np;i<parts.length;i++)parts[i].bk=1;
  weaponProc(m,dmg);
  if(m.hp<=0)kill(m)
}
function loop(dt){
  const PLAY=DLAY,CW=window.SPACE&&SPACE.on?SPACE:window.CROWD&&CROWD.on?CROWD:null;/* ?space=s|e (world/space.js), ?crowd=1 (world/crowd.js) */if(CW)CW.begin(mobs,dt);
  for(const m of mobs){if(m.pk)continue;
    if(m.dead){m.die=Math.max(0,m.die-dt/(m.dk||1));if(m.tmp)continue;m.resp-=dt;if(m.resp<=0&&!m.t.boss&&Math.hypot(P.x-m.hx,P.y-m.hy)>4){Object.assign(m,{dead:false,x:m.hx,y:m.hy,hp:m.t.hp,st:'idle',aggro:false,fl:0,wt:1});if(window.SPACE&&SPACE.on)SPACE.put(m,'spawn');if(window.HITFEEL)HITFEEL.reset(m);for(let k=0;k<10;k++)parts.push({x:m.x,y:m.y,vx:(R()-.5)*2,vy:(R()-.5)*2,z:2,vz:40,t:0,life:.6,col:'#cfe8ff'})}continue}
    if(m.t.guard){guardAI(m,dt);continue}
    /* monsters far from the player sleep until someone comes near: the wide field holds thousands */
    if(m.st!='chase'&&Math.abs(m.x-P.x)+Math.abs(m.y-P.y)>56)continue;
    m.cd-=dt;m.fl-=dt;if(m.hs>0){m.hs-=dt;if(m.st=='chase'&&!m.dead&&!(m.ak>0))continue}m.lunge=Math.max(0,m.lunge-dt*4);if(m.ak>0){const pk=m.ak;m.ak=Math.max(0,m.ak-dt/.5);if(m.am==2&&pk>.62&&m.ak<=.62)m.lunge=1;if(m.am==1&&pk>.4&&m.ak<=.4&&m.t.boss)shake=Math.max(shake||0,.18)}m.ph+=dt;
    if(m.lay==null)m.lay=DLAY;const dp=m.lay===PLAY?dist(m,P):999,dh=Math.hypot(m.x-m.hx,m.y-m.hy);
    if(m.fin)continue;/* 공유 서버: 유저를 쓰러뜨린 타격을 제자리에서 끝낸 다음 남은 파티원에게 돌아선다 (server/room.js) */
    if(m.st=='return'){const L=dh||1;if(!(m.ak>0))/* 마지막 타격이 끝난 뒤에 걷는다 */mobMv(m,(m.hx-m.x)/L*m.t.spd*1.4*dt,(m.hy-m.y)/L*m.t.spd*1.4*dt,'home');m.hp=Math.min(m.t.hp,m.hp+m.t.hp*.5*dt);if(!(m.ak>0)&&(dh<.4||m.wt<-25)){m.st='idle';m.wt=1.5;m.stuck=m.nr=0;m.path=null}m.wt-=dt;continue}
    if(started&&!P.dead&&m.aggro&&m.st!='chase')m.st='chase';
    if(m.st=='chase'){
      const hr=RG[id(Math.floor(m.hx),Math.floor(m.hy))];if(safe||hr&&RG[id(Math.floor(P.x),Math.floor(P.y))]!=hr){m.sw=(m.sw||0)+dt;if(m.sw>5){m.st='return';m.aggro=false;m.wt=0;m.sw=0;continue}}else m.sw=0;
      if(P.dead||dp>45){m.act=null;m.jz=0;m.st='return';m.aggro=false;m.wt=0;m.sw=0;continue}
      if(!safe&&(m.act||los(m.x,m.y,P.x,P.y))&&mobSkill(m,dp,dt)){if(m.shot)m.shot=Math.max(0,m.shot-dt);continue}
      const ex=P.x-m.x,ey=P.y-m.y;m.face=(ex-ey)>=0?1:-1;
      const rr=m.t.ranged||MELEE_STOP*meleeF(m,P);const cw=CW&&!m.t.boss?CW.go(m,dt,dp):dp>rr||!los(m.x,m.y,P.x,P.y)?1:0;if(cw===3){m.act=null;m.st='return';m.aggro=false;m.wt=0;m.sw=0;m.path=null;continue}if(cw){const bx=m.x,by=m.y;/* where a boss stood: with ?space= it does not walk through the others */if(cw===1&&(mobChase(m,dt,dp)||m.t.boss&&window.SPACE&&SPACE.on&&SPACE.heavy(m,bx,by,dt))){m.act=null;m.st='return';m.aggro=false;m.wt=0;m.sw=0;m.path=null;continue}}
      else if((m.stuck=0)||m.cd<=0&&!safe){m.cd=m.t.cd*(m.enr?.7:1);m.am=m.am==null?Math.floor(Math.random()*3):(m.am+1+Math.floor(Math.random()*2))%3;m.ak=1;m.lunge=m.am==0?1:m.am==1?.5:.2;if(m.t.ranged){m.shot=.4;eproj.push({x:m.x,y:m.y,m,t:0,k:m.t.fire?'fbolt':m.t.bolt?'bolt':'arrow'});SND.play(m.t.bolt?'zap':'bow',{mob:m})}else{if(window.MATK&&MATK.atk)SND.play('mobA',{mob:m});hurt(m);if(m.t.boss){shake=Math.max(shake||0,.14);for(let k=0;k<8;k++)parts.push({x:P.x,y:P.y,vx:Math.cos(k/8*6.28)*2,vy:Math.sin(k/8*6.28)*2,z:2,vz:26,t:0,life:.4,col:'#c8ac80'})}}}
      else if(!safe)m._wu=time;/* in reach, waiting for its next blow: drawing only (fieldfx/feel2.js) */
      if(m.shot)m.shot=Math.max(0,m.shot-dt);
    }else{
      m.wt-=dt;if(m.wt<=0){m.wt=2+R()*3;if(R()<.65){const a=R()*6.28,r=R()*2.5;m.tx=m.hx+Math.cos(a)*r;m.ty=m.hy+Math.sin(a)*r}}
      const ex=m.tx-m.x,ey=m.ty-m.y,L=Math.hypot(ex,ey);if(L>.1){const s=m.t.spd*.45*dt/L,ox=m.x;mobMv(m,ex*s,ey*s,'roam');m.face=(ex-ey)>=0?1:-1;if(m.x==ox&&Math.abs(ey*s)>0&&m.y==m.y){}}
    }
  }
  if(CW)CW.end(dt);
}
const stop=(o=>(x,y)=>{o[1].x=x;o[1].y=y;return MELEE_STOP*meleeF(o[0],o[1])})([{x:0,y:0},{x:0,y:0}]),arm=(o=>(x,y)=>{o[1].x=x;o[1].y=y;return BAL_RANGE.melee*meleeF(o[0],o[1])})([{x:0,y:0},{x:0,y:0}]);
return{MOBMISS,loop,stepEProj,hit,kill,mobBlow,mobMR,mobMv,move,dist,calm,meleeF,mrCut,mrResist,
  set:(o)=>{if(o.lay!=null)DLAY=o.lay;if(o.time!=null)time=o.time;if(o.mobs)mobs=o.mobs;if(o.safe!=null)safe=o.safe},get mobs(){return mobs},
  use(S,x){SPACE=window.SPACE=S;S.init(Object.assign({P,chase:mobChase,target:()=>null,HW,HH,arm,stop,free:(x,y)=>free(x,y,.3,true),los,move:(m,dx,dy)=>move(m,dx,dy,.3,true),iso,ZM:()=>1,layer:()=>DLAY,dir:a=>(mobSD(a)+HDIR)%8,speed:m=>m.t.spd*(m.enr?1.3:1)*(nightUD(m)?UDN.spd:1)*SK40.slow(m),bodyR:MOBR,height:m=>MARTH[m.type]||m.t.h*.8*1.12*(M3MUL[m.type]||1),hwalk:(dx,dy,r)=>{S.raw=1;try{move(P,dx,dy,r,false)}finally{S.raw=0}}},x))}}};
