/* 게임 서버 시험판의 심장부 (B-105). 실제 게임은 이 파일을 읽지 않는다.
   사냥터 한 곳의 몬스터를 서버가 혼자 움직이고, 모두에게 같은 위치·HP·죽음·보상을 알려 준다.
   Node(server.js)와 브라우저(시험 페이지) 양쪽에서 똑같이 돈다. 연결 방식은 모르고 send(메시지)만 부른다.
   계산식은 게임 index.html과 같다: 이동 mobChase, 기술 mobSkill, 맞는 피해 mobBlow, 주는 피해 hit, 드롭 kill. */
(function(root,make){if(typeof module=='object'&&module.exports)module.exports=make();else root.MMOCORE=make()})(this,function(){
'use strict';
const R2=Math.SQRT2,AOI=26,EVR=30,SLACK=1.2,OWN_S=15,DROP_S=60,GONE_S=60,TICK=.05;
/* 게임 화면이 쓰는 기술 이름과 배수. n: 한 번 쓸 때 한 마리가 맞는 최대 횟수, all: 여러 마리가 맞음 */
const HITS={
  atk:{m:1,w:1},
  chop:{m:1.25,cd:3,r:2.2,c:['squire','knight','elf']},
  multi:{m:.9,cd:3,n:3,w:1,bow:1,c:['squire','knight','elf']},
  fire:{m:1,d:'bolt',cd:.96,r:7.6,c:['mage']},
  dash:{m:1.6,cd:5,r:1.6,c:['knight']},
  whirl:{m:.9,cd:7,r:2.6,all:1,c:['knight'],L:'sk:whirl'},
  whirl2:{m:.7,cd:7,r:2.6,all:1,c:['knight'],L:'sk:whirl'},
  rain:{m:.6,cd:6,n:3,w:1,wr:3.1,bow:1,all:1,c:['elf'],L:'sk:rain'},
  farrow:{m:.6,d:'farrow',cd:4,n:3,r:7.6,c:['mage'],L:'sk:farrow'},
  thunder:{m:.7,d:'thunder',cd:6,n:3,r:9.8,all:1,c:['mage'],L:'sk:thunder'},
  brain:{m:.42,d:'brain',cd:12,n:8,r:11,all:1,c:['mage'],L:'sk:brain'}
};
const ACUT={elf:1/3,mage:.2},BUFL={dawn:'sk:dawn',star:'sk:star',edge:'sk:edge',sight:'sk:sight',gale:'sk:gale'};
const POTG={0:['pot0',10,15],1:['pot',12,18],2:['pot2',40,50],3:['pot3',70,80]},CON={squire:14,knight:18,elf:13,mage:12},RGLV=[30,25,20,16,14,12,11,10,9,3];
const WALK=1.5625,SPD=1.33,SPD_SEC=300,LEAVE=30;
const hyp=Math.hypot;

function create(reg,stat,opt){
  opt=opt||{};const rnd=opt.rnd||Math.random,bossResp=opt.bossResp||40;
  const {x0,y0,w:GW,h:GH}=reg.box,grid=Uint8Array.from(reg.grid,c=>parseInt(c,16)),HW=reg.HW,HH=reg.HH;
  let T=0,seq=1,nextTmp=1e5,nextDrop=1,nextN=1;
  const mobs=[],byId=new Map(),pl=new Map(),drops=new Map();
  const store=opt.store||{load:()=>null,save:()=>{}},stats={ticks:0,hits:0,rejects:{},kills:0,drops:0,out:0};

  /* ---------- 지형 ---------- */
  const cell=(x,y)=>{const i=Math.floor(x)-x0,j=Math.floor(y)-y0;return i<0||j<0||i>=GW||j>=GH?7:grid[j*GW+i]};
  const solid=(x,y)=>{const c=cell(x,y);return c&8?hyp(x-Math.floor(x)-.5,y-Math.floor(y)-.5)<.2:!!(c&1)};
  const town=(x,y)=>!!(cell(x,y)&4),wall=(x,y)=>!!(cell(x,y)&2);
  const free=(x,y,r)=>{for(const[a,b]of[[-r,-r],[r,-r],[-r,r],[r,r]])if(solid(x+a,y+b)||town(x+a,y+b))return false;return true};
  const move=(m,dx,dy)=>{if(free(m.x+dx,m.y,.3))m.x+=dx;if(free(m.x,m.y+dy,.3))m.y+=dy};
  const los=(ax,ay,bx,by)=>{const n=Math.ceil(hyp(bx-ax,by-ay)/.18);for(let k=1;k<n;k++){const u=k/n;if(wall(ax+(bx-ax)*u,ay+(by-ay)*u))return false}return true};
  const meleeF=(a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,L=hyp(dx,dy);if(L<1e-6)return 1;return Math.min(reg.FMAX,HW*R2*L/hyp(HW*(dx-dy),HH*1.05*(dx+dy)))};
  const pass=(i,j)=>!solid(i+.5,j+.5)&&!town(i+.5,j+.5);
  /* 막히면 짧은 길찾기 (게임의 gridPath) */
  function path(sx,sy,tx,ty,lim){const si=Math.floor(sx),sj=Math.floor(sy),ti=Math.floor(tx),tj=Math.floor(ty);if(Math.abs(ti-si)>lim||Math.abs(tj-sj)>lim)return null;
    const W=lim*2+1,ox=si-lim,oy=sj-lim,prev=new Int32Array(W*W).fill(-1),qx=[si],qy=[sj];prev[(sj-oy)*W+si-ox]=-2;
    for(let h=0;h<qx.length;h++){const i=qx[h],j=qy[h];
      if(i==ti&&j==tj){const pts=[];let k=(j-oy)*W+i-ox;while(prev[k]!=-2){pts.push([k%W+ox+.5,(k/W|0)+oy+.5]);k=prev[k]}return pts.reverse()}
      for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const ni=i+a,nj=j+b,li=ni-ox,lj=nj-oy;if(li<0||lj<0||li>=W||lj>=W)continue;const k=lj*W+li;if(prev[k]!=-1)continue;
        if(!(ni==ti&&nj==tj)&&!pass(ni,nj))continue;if(a&&b&&(!pass(i+a,j)||!pass(i,j+b)))continue;prev[k]=(j-oy)*W+i-ox;qx.push(ni);qy.push(nj)}}
    return null}
  function unstick(m,P){let best=null,bd=1e9;const ci=Math.floor(m.x),cj=Math.floor(m.y);
    for(let r=1;r<=3&&!best;r++)for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){if(Math.max(Math.abs(a),Math.abs(b))!=r)continue;const x=ci+a+.5,y=cj+b+.5;if(!free(x,y,.3))continue;const d=hyp(x-P.x,y-P.y)+hyp(a,b)*.6;if(d<bd){bd=d;best={x,y}}}
    if(best){m.x=best.x;m.y=best.y}m.stuck=0;m.path=null;m.slide=null}

  /* ---------- 보내기 ---------- */
  const put=(p,o)=>{if(p.send){stats.out++;p.send(o)}};
  const say=(x,y,ev)=>{for(const p of pl.values())if(p.send&&hyp(p.x-x,p.y-y)<EVR)p.ev.push(ev)};
  const no=(p,why)=>{stats.rejects[why]=(stats.rejects[why]||0)+1;return why};

  /* ---------- 몬스터 ---------- */
  function add(id,type,hx,hy,x){const t=reg.types[type],m=Object.assign({id,type,t,hx,hy,x:hx,y:hy,hp:t.hp,st:0,wt:0,tx:hx,ty:hy,cd:0,hs:0,dead:false,resp:0,sk:null,act:null,th:new Map(),tg:null,enr:false,stuck:0,path:null,slide:null,sw:0,rev:seq++,sig:''},x);mobs.push(m);byId.set(id,m);return m}
  for(const[i,type,hx,hy]of reg.mobs)add(i,type,hx,hy);
  const pd=(p,m)=>hyp(p.x-m.x,p.y-m.y)-m.t.r;
  const alive=p=>p&&p.send&&!p.dead&&!town(p.x,p.y);
  /* 가장 많이 때린 사람을 쫓는다. 다른 사람이 1.2배를 넘겨야 바꿔서 왔다 갔다 하지 않는다 */
  function pickTarget(m){let b=null,bv=0;for(const[u,v]of m.th){const p=pl.get(u);if(!alive(p)||hyp(p.x-m.x,p.y-m.y)>45)continue;const s=v*(u===m.tg?1.2:1);if(s>bv){bv=s;b=p}}m.tg=b?b.u:null;return b}
  function goHome(m){m.st=2;m.wt=0;m.act=null;m.tg=null;m.sw=0;m.path=null}
  function blow(m,p,k,mag,x){if(!alive(p)||m.dead&&!x)return;const t=m.t,S=p.S,lv=Math.max(1,t.lv),w=Math.min(1.45,Math.max(.7,t.atk/(4.6*lv+2)))*(t.boss?1.8:1),str=Math.min(30,11+lv/5)*w;
    const raw=(Math.floor(rnd()*lv)+str/2+1)*k,cut=mag?0:Math.floor(rnd()*(Math.floor((10+S.defP())*(ACUT[p.cls]||.5))+1));let d=Math.max(1,Math.round(raw-cut));if(mag)d=Math.max(1,Math.round(d*(1-S.mrCut(S.mrP()))));
    p.hp=Math.max(0,p.hp-d);p.hurtT=T;p.my.push(Object.assign({e:'blow',i:m.id,d,hp:Math.ceil(p.hp)},x));if(p.hp<=0){p.dead=true;p.dirty=1}}
  const inR=(x,y,r)=>[...pl.values()].filter(p=>alive(p)&&hyp(p.x-x,p.y-y)<r);
  /* 날아가는 것: 겨냥한 화살은 거리만큼 뒤에 맞고, 부채꼴 화살은 길 위의 누구든 맞는다 */
  const shots=[];
  function stepShots(dt){for(let i=shots.length-1;i>=0;i--){const q=shots[i];q.t+=dt;let end=q.t>(q.fx!=null?1.1:2)||q.m.dead;
      if(!end&&q.fx!=null){q.x+=q.fx*9*dt;q.y+=q.fy*9*dt;const p=inR(q.x,q.y,.45)[0];if(p){blow(q.m,p,q.k,q.mag);end=true}else if(solid(q.x,q.y)||wall(q.x,q.y))end=true}
      else if(!end){const p=pl.get(q.u);if(!alive(p))end=true;else{const ex=p.x-q.x,ey=p.y-q.y,L=hyp(ex,ey),s=10*dt;if(L<=s+.2){blow(q.m,p,1,q.mag);end=true}else{q.x+=ex/L*s;q.y+=ey/L*s;if(wall(q.x,q.y))end=true}}}
      if(end)shots.splice(i,1)}}
  const skRange=(k,d)=>k=='charge'?d>2&&d<6.5:k=='leap'?d>1.8&&d<6.5:k=='slam'?d<1.7:k=='mark'||k=='volley'?d<7.5:k=='nova'?d<3:k=='summon';
  function skill(m,P,dp,dt){const t=m.t;
    if(t.boss&&!m.enr&&m.hp<t.hp*.4){m.enr=true;say(m.x,m.y,['enr',m.id])}
    let a=m.act;
    if(!a){m.sk=(m.sk==null?2+rnd()*3:m.sk)-dt;if(m.sk>0||!t.sk.length)return false;
      const ok=t.sk.filter(k=>skRange(k,dp)&&(k!='summon'||mobs.filter(x=>x.owner===m&&!x.dead).length<3));if(!ok.length)return false;
      const k=ok[Math.floor(rnd()*ok.length)];m.sk=(t.boss?3.2:5.5)*(m.enr?.65:1)+rnd()*3;
      a=m.act={k,t:0,sx:m.x,sy:m.y,tx:P.x,ty:P.y,hit:null,air:0,r:0,wind:{charge:.6,leap:.35,slam:.85,mark:1.05,volley:.45,nova:1.3,summon:.9}[k]};
      if(k=='charge'){const dx=P.x-m.x,dy=P.y-m.y,L=hyp(dx,dy)||1;a.dx=dx/L;a.dy=dy/L;const len=Math.min(7,L+1.2);a.tx=m.x+a.dx*len;a.ty=m.y+a.dy*len;a.hit=new Set()}
      else if(k=='leap'){a.air=.55;a.r=t.boss?2:1.5}else if(k=='slam')a.r=t.boss?2.4:1.8;else if(k=='mark')a.r=1.3;else if(k=='nova')a.r=3.4;
      say(m.x,m.y,['cast',m.id,k,q2(m.x),q2(m.y),q2(a.tx),q2(a.ty),a.wind,a.air,a.r]);return true}
    a.t+=dt;const done=()=>{m.act=null;return true},hitAll=(x,y,r,k,mag,kn,ex)=>{for(const p of inR(x,y,r))blow(m,p,k,mag,Object.assign({kn},ex))};
    if(a.k=='charge'){if(a.t<a.wind)return true;const s=10*dt,L=hyp(a.tx-m.x,a.ty-m.y);if(L<.2||a.t>a.wind+.9)return done();const ox=m.x,oy=m.y;move(m,a.dx*Math.min(s,L),a.dy*Math.min(s,L));
      for(const p of inR(m.x,m.y,.95+t.r))if(!a.hit.has(p.u)){a.hit.add(p.u);blow(m,p,1.4,0,{kn:1.1})}return m.x==ox&&m.y==oy?done():true}
    if(a.k=='leap'){if(a.t<a.wind)return true;const u=Math.min(1,(a.t-a.wind)/a.air);m.x=a.sx+(a.tx-a.sx)*u;m.y=a.sy+(a.ty-a.sy)*u;if(u<1)return true;
      if(solid(m.x,m.y)||town(m.x,m.y)){m.x=a.sx;m.y=a.sy}hitAll(a.tx,a.ty,a.r,1.5,0,.8);say(m.x,m.y,['boom',m.id,q2(a.tx),q2(a.ty),a.r,'leap']);return done()}
    if(a.t<a.wind)return true;
    if(a.k=='slam'||a.k=='nova'){const nv=a.k=='nova';hitAll(m.x,m.y,a.r+t.r,nv?1.8:1.3,nv?1:0,nv?1.4:.6);say(m.x,m.y,['boom',m.id,q2(m.x),q2(m.y),a.r,a.k]);return done()}
    if(a.k=='mark'){hitAll(a.tx,a.ty,a.r,1.5,1,0,{curse:1});say(a.tx,a.ty,['boom',m.id,q2(a.tx),q2(a.ty),a.r,'mark']);return done()}
    if(a.k=='volley'){const b=Math.atan2(P.y-m.y,P.x-m.x);for(const da of[-.28,0,.28]){const fx=Math.cos(b+da),fy=Math.sin(b+da);shots.push({m,x:m.x,y:m.y,fx,fy,t:0,k:.8,mag:t.bolt||t.fire?1:0});say(m.x,m.y,['shot',m.id,0,q2(fx),q2(fy)])}return done()}
    if(a.k=='summon'){for(let k=0;k<2;k++){const an=rnd()*6.283,x=m.x+Math.cos(an)*1.6,y=m.y+Math.sin(an)*1.6;if(!free(x,y,.3))continue;const c=add(nextTmp++,t.minion,x,y,{owner:m,st:1,cd:1});for(const[u,v]of m.th)c.th.set(u,v*.01);say(x,y,['mini',c.id,t.minion,q2(x),q2(y),m.id])}say(m.x,m.y,['call',m.id]);return done()}
    return done()}
  function chase(m,P,dt){const sp=m.t.spd*(m.enr?1.3:1)*dt,ox=m.x,oy=m.y;
    if(m.slide&&m.slide.t>0){m.slide.t-=dt;move(m,m.slide.dx*sp,m.slide.dy*sp);if(hyp(m.x-ox,m.y-oy)>sp*.35)return;m.slide=null}
    let tx=P.x,ty=P.y;if(m.path&&m.path.length){m.pt-=dt;if(hyp(m.path[0][0]-m.x,m.path[0][1]-m.y)<.25)m.path.shift();if(m.path.length){tx=m.path[0][0];ty=m.path[0][1]}if(m.pt<=0)m.path=null}
    const ex=tx-m.x,ey=ty-m.y,L=hyp(ex,ey)||1;move(m,ex/L*sp,ey/L*sp);
    if(hyp(m.x-ox,m.y-oy)<sp*.35){m.stuck+=dt;if(!m.path||!m.path.length){m.path=path(m.x,m.y,P.x,P.y,14);m.pt=.5}
      if(m.stuck>.6&&!m.slide){const a0=Math.atan2(ey,ex);for(const da of[1.2,-1.2,.6,-.6,1.9,-1.9,2.6,-2.6]){const dx=Math.cos(a0+da),dy=Math.sin(a0+da);if(free(m.x+dx*.4,m.y+dy*.4,.3)){m.slide={dx,dy,t:.45};break}}}
      if(m.stuck>2.2)unstick(m,P)}else m.stuck=Math.max(0,m.stuck-dt*2)}
  function stepMob(m,dt){
    if(m.dead){if(m.owner)return;m.resp-=dt;if(m.resp<=0&&!inR(m.hx,m.hy,4).length){Object.assign(m,{dead:false,x:m.hx,y:m.hy,hp:m.t.hp,st:0,wt:1,cd:0,hs:0,act:null,sk:null,enr:false,tg:null,path:null});m.th.clear();say(m.x,m.y,['born',m.id,q2(m.x),q2(m.y)])}return}
    const near=m.st==1||[...pl.values()].some(p=>p.send&&Math.abs(p.x-m.x)+Math.abs(p.y-m.y)<56);if(!near)return;
    m.cd-=dt;if(m.hs>0){m.hs-=dt;if(m.st==1)return}
    if(m.st==2){const dx=m.hx-m.x,dy=m.hy-m.y,L=hyp(dx,dy)||1;move(m,dx/L*m.t.spd*1.4*dt,dy/L*m.t.spd*1.4*dt);m.hp=Math.min(m.t.hp,m.hp+m.t.hp*.5*dt);m.wt-=dt;
      if(L<.4||m.wt<-25){if(m.wt<-25){m.x=m.hx;m.y=m.hy}m.st=0;m.wt=1.5;m.stuck=0;m.hp=m.t.hp;m.enr=false;m.th.clear()}return}
    if(m.st==1){const P=pickTarget(m);
      if(!P){/* 때린 사람이 모두 마을로 갔으면 8초, 연결이 끊겼으면 다시 들어올 8초를 기다린다. 쓰러졌으면 바로 돌아간다 */
        const wait=[...m.th.keys()].some(u=>{const p=pl.get(u);return p&&(p.send||T-p.off<8)&&!p.dead&&hyp(p.x-m.x,p.y-m.y)<45});m.sw+=dt;if(!wait||m.sw>8){if(m.owner)die(m,null);else goHome(m)}return}
      m.sw=0;const dp=pd(P,m);if((m.act||los(m.x,m.y,P.x,P.y))&&skill(m,P,dp,dt))return;
      const rr=m.t.ranged||.5*meleeF(m,P);if(dp>rr||!los(m.x,m.y,P.x,P.y))chase(m,P,dt);
      else{m.stuck=0;if(m.cd<=0){m.cd=m.t.cd*(m.enr?.7:1);say(m.x,m.y,['atk',m.id]);if(m.t.ranged){shots.push({m,x:m.x,y:m.y,u:P.u,t:0,mag:m.t.bolt||m.t.fire?1:0});say(m.x,m.y,['shot',m.id,P.n])}else blow(m,P,1,0)}}
      return}
    m.wt-=dt;if(m.wt<=0){m.wt=2+rnd()*3;if(rnd()<.65){const a=rnd()*6.28,r=rnd()*2.5;m.tx=m.hx+Math.cos(a)*r;m.ty=m.hy+Math.sin(a)*r}}
    const ex=m.tx-m.x,ey=m.ty-m.y,L=hyp(ex,ey);if(L>.1){const s=m.t.spd*.45*dt/L;move(m,ex*s,ey*s)}}

  /* ---------- 처치와 보상: 몬스터 하나에 딱 한 번 ---------- */
  const q2=v=>Math.round(v*100)/100;
  function die(m,by){if(m.dead)return;m.dead=true;m.hp=0;m.act=null;m.st=0;m.tg=null;m.resp=m.t.boss?bossResp:m.t.resp;say(m.x,m.y,['die',m.id,by?by.n:0]);if(!by){m.th.clear();return}
    stats.kills++;
    /* 경험치: 준 피해만큼 나눈다. 접속 중인 사람만, 버림한 나머지는 가장 많이 때린 사람에게 */
    const L=[...m.th].map(([u,v])=>[pl.get(u),v]).filter(e=>e[0]&&e[0].send).sort((a,b)=>b[1]-a[1]),sum=L.reduce((s,e)=>s+e[1],0)||1;let rest=m.t.xp;
    const give=L.map(([p,v])=>{const g=Math.floor(m.t.xp*v/sum);rest-=g;return[p,g,v/sum]});if(give.length)give[0][1]+=rest;
    for(const[p,g,s]of give){gain(p,g);p.my.push({e:'xp',i:m.id,n:g,s:Math.round(s*100),of:give.length,lv:p.ch.lv,xp:p.ch.xp,hpA:p.ch.hpA,hp:Math.ceil(p.hp)})}
    if(give.length)loot(m,give[0][0]);m.th.clear()}
  function gain(p,n){const c=p.ch;c.xp+=n;p.dirty=1;let up=0;while(c.lv<reg.maxLv&&c.xp>=reg.xpn[c.lv]){c.xp-=reg.xpn[c.lv];c.lv++;up=1;c.hpA.push(Math.floor({knight:10,elf:9,mage:6}[c.cls]||8)+Math.floor(rnd()*4))}
    if(c.lv>=reg.maxLv)c.xp=0;if(up){build(p);p.hp=p.S.maxHp()}}
  function loot(m,own){const t=m.t,put=(o,s)=>{const d=Object.assign({id:nextDrop++,x:q2(m.x+(rnd()-.5)*s),y:q2(m.y+(rnd()-.5)*s),n:1,own:own.n,ou:own.u,at:T,from:m.id},o);drops.set(d.id,d);stats.drops++;say(d.x,d.y,['drop',view(d)])};
    put({k:'gold',n:t.gold[0]+Math.floor(rnd()*(t.gold[1]-t.gold[0]+1))},.5);
    if(rnd()<t.pot)put({k:'pot',g:t.lv<=15?1:t.lv<=25?2:rnd()<.5?2:3,n:t.boss?5:1},.6);
    if(rnd()<t.pot*.8)put({k:'mpot',n:t.boss?4:1},.8);if(rnd()<t.pot*.22)put({k:'spot',n:t.boss?2:1},.8);if(rnd()<.03)put({k:'anti',n:t.boss?3:1},.8);
    if(t.loot){let got=0;for(const[k,c]of t.loot)if(rnd()<c){got++;put({k:'item',it:k},1.4)}if(!got)put({k:'item',it:'wsafe'},.8)}}
  const view=d=>({id:d.id,x:d.x,y:d.y,k:d.k,n:d.n,g:d.g,it:d.it,own:d.own,left:q2(Math.max(0,OWN_S-(T-d.at)))});
  function take(p,id){const d=drops.get(id);if(!d||p.dead)return no(p,'dropgone');if(hyp(p.x-d.x,p.y-d.y)>1.6)return no(p,'dropfar');if(d.ou!==p.u&&T-d.at<OWN_S)return no(p,'dropown');if(d.k=='item'&&!reg.cons.includes(d.it)&&p.ch.bag.length>=30)return no(p,'bag');
    drops.delete(id);const c=p.ch,f={gold:'gold',pot:POTG[d.g]&&POTG[d.g][0],mpot:'mpot',spot:'spot',anti:'anti'}[d.k];if(d.k=='item'){if(reg.cons.includes(d.it))c[d.it]=(c[d.it]||0)+d.n;else c.bag.push(d.it)}else c[f]=(c[f]||0)+d.n;p.dirty=1;p.my.push({e:'got',d:view(d)});say(d.x,d.y,['take',id,p.n])}

  /* ---------- 공격: 화면은 "무엇을 무슨 기술로"만 보내고 결과는 서버가 정한다 ---------- */
  function hurtMob(m,p,d){const real=Math.min(m.hp,d);m.hp-=d;m.th.set(p.u,(m.th.get(p.u)||0)+real);if(m.st!=1&&!m.dead){m.st=1;m.path=null}}
  /* 재사용 시간: 연결이 몰려 와도 평균 간격을 지키면 통과 (결투 서버의 pace와 같은 방식) */
  function pace(p,k,h,cd,m){const w=p.cd[k];if(w&&T-w.t<5){const c=w.by.get(m.id)||0;if(c<(h.n||1)&&(h.all||w.by.has(m.id)||!w.by.size)&&(h.n>1||h.all)&&T-w.t<(h.all||h.n>1?2.5:0)){w.by.set(m.id,c+1);return true}}
    if(w&&T<w.x-.35)return false;p.cd[k]={t:T,by:new Map([[m.id,1]]),x:Math.max(T,w?w.x:0)+cd*.95};return true}
  function hit(p,id,k){const m=byId.get(id),h=Object.prototype.hasOwnProperty.call(HITS,k)?HITS[k]:null;if(p.dead)return no(p,'dead');if(!m||m.dead)return no(p,'gone');
    const S=p.S,bow=S.wKind()=='bow';p.atkT=T;if(!h||h.c&&!h.c.includes(p.cls)||h.L&&!p.learn.includes(h.L)||h.bow&&!bow)return no(p,'skill');
    const reach=(h.w?(bow?S.rangeP():Math.max(1.35,.78*meleeF(p,m)))+(h.wr||0):h.r)+SLACK;if(pd(p,m)>reach)return no(p,'far');if(!los(p.x,p.y,m.x,m.y))return no(p,'wall');
    if(!pace(p,k,h,h.cd||S.atkCdP(),m))return no(p,'fast');
    stats.hits++;const t=m.t,magic=h.d&&p.cls=='mage';if(!magic&&rnd()>S.hitChance({t})){m.th.set(p.u,m.th.get(p.u)||.001);if(m.st!=1)m.st=1;say(m.x,m.y,['hit',id,p.n,0,2,k,Math.ceil(m.hp)]);return null}
    const dc=h.d?S.SPDICE[h.d]:S.wDice(),crit=rnd()<S.CL().crit;let d=Math.round((dc[0]+Math.floor(rnd()*(dc[1]-dc[0]+1))+(h.d?S.spellBonus():S.atkBonus()))*h.m*(h.d?1-S.mrCut(t.mr):1))-(h.d?0:Math.round(t.def/5));if(crit)d=Math.round(d*1.5);d=Math.max(1,d);
    const e=S.enhK(p.eq.w),pk=S.procKind(),pr=pk&&rnd()<S.procChance(e)?pk:0,bonus=pr?Math.max(1,Math.round(d*(.5+(e-6)*.08))):0,extra=[];
    if(pr=='bolt')extra.push(...mobs.filter(x=>x!==m&&!x.dead&&hyp(x.x-m.x,x.y-m.y)<3).sort((a,b)=>hyp(a.x-m.x,a.y-m.y)-hyp(b.x-m.x,b.y-m.y)).slice(0,2).map(x=>[x,.6]));
    if(pr=='fire')extra.push(...mobs.filter(x=>x!==m&&!x.dead&&hyp(x.x-m.x,x.y-m.y)<=1.7).map(x=>[x,.5]));
    hurtMob(m,p,d+bonus);if(!t.boss)m.hs=.12;
    say(m.x,m.y,['hit',id,p.n,d,crit?1:0,k,Math.max(0,Math.ceil(m.hp)),pr]);if(m.hp<=0)die(m,p);
    for(const[x,f]of extra){hurtMob(x,p,Math.round(bonus*f));if(x.hp<=0)die(x,p)}return null}

  /* ---------- 접속 ---------- */
  /* 캐릭터의 레벨, 경험치, 장비, 금화, 물약, HP는 서버 것만 쓴다. 화면이 보내는 것은 "가진 장비 중 무엇을 입었나"와 "무슨 버프를 켰나"뿐이고 확인한 뒤 받는다 */
  function build(p){const c=p.ch,spd=p.spdT>T?SPD:1;p.cls=c.cls;p.learn=c.learn;p.eq=c.eq;p.S=stat({lv:c.lv,cls:c.cls,clsLv:c.clsLv,hpA:c.hpA,learn:c.learn,spdMul:spd,buffs:p.bf.map(kind=>({kind,t:1}))},{eq:c.eq},()=>false);p.spdOn=spd>1;p.rate=WALK*spd*(p.bf.includes('gale')?1.25:1)*1.2}
  function wear(p,eq){if(!eq||typeof eq!='object')return no(p,'gear');const c=p.ch,own=[...Object.values(c.eq),...c.bag],IT=p.S.ITEMS,n={};for(const k of Object.keys(eq)){const v=eq[k];if(!v)continue;const i=own.indexOf(v),it=typeof v=='string'&&Object.prototype.hasOwnProperty.call(IT,v.split('+')[0])&&IT[v.split('+')[0]];
      if(i<0||!it||it.slot!==k.replace(/\d$/,'')||it.cls&&it.cls!==c.cls||it.cls2&&!it.cls2.includes(c.cls))return no(p,'gear');own.splice(i,1);n[k]=v}
    c.eq=n;c.bag=own;p.dirty=1;build(p);p.hp=Math.min(p.hp,p.S.maxHp());return null}
  function setMe(p,o){if(!o||typeof o!='object')return;p.bf=(Array.isArray(o.bf)?o.bf:[]).filter(k=>Object.prototype.hasOwnProperty.call(BUFL,k)&&p.ch.learn.includes(BUFL[k]));const why=o.eq?wear(p,o.eq):null;if(why){put(p,{t:'no',why});put(p,{t:'ch',ch:pub(p)})}build(p)}
  const pub=p=>Object.assign({},p.ch,{hp:Math.ceil(p.hp),mx:p.S.maxHp()});
  function drink(p,g){const G=Object.prototype.hasOwnProperty.call(POTG,g)?POTG[g]:null,c=p.ch;if(!G||p.dead||!(c[G[0]]>0)||T-(p.potT||-9)<.15)return no(p,'potion');const mx=p.S.maxHp();if(p.hp>=mx)return no(p,'full');
    p.potT=T;c[G[0]]--;p.hp=Math.min(mx,p.hp+G[1]+Math.floor(rnd()*(G[2]-G[1]+1)));p.dirty=1;p.my.push({e:'hp',hp:Math.ceil(p.hp),f:G[0],left:c[G[0]]});return null}
  function haste(p){const c=p.ch;if(p.dead||!(c.spot>0))return no(p,'potion');c.spot--;p.spdT=Math.min(T+1800,Math.max(T,p.spdT||0)+SPD_SEC);p.dirty=1;build(p);p.my.push({e:'spd',t:p.spdT-T,left:c.spot});return null}
  function revive(p){if(!p.dead)return no(p,'alive');const c=p.ch;if(c.lv>=10)c.xp-=Math.floor(c.xp*.1);p.dead=false;p.hp=Math.max(1,Math.ceil(p.S.maxHp()/3));p.dirty=1;[p.x,p.y]=reg.start;p.bud=5;p.my.push({e:'back',x:p.x,y:p.y,hp:p.hp,xp:c.xp})}
  /* 자연 회복 (게임 regenTick과 같은 박자) */
  function regen(p,dt){if(p.dead)return;const c=p.ch,S=p.S,mx=S.maxHp();if(p.spdOn&&p.spdT<=T)build(p);if(p.hp>=mx)return;const fight=T-(p.atkT||-9)<1.2||T-(p.hurtT||-9)<1.2,con=CON[c.cls]||14;p.rg=(p.rg||0)+(fight?1:T-(p.mvT||-9)<.3?2:4)*dt;
    const max=(c.lv>=30&&c.cls=='knight'?2:RGLV[Math.min(10,c.lv)-1])*4;if(p.rg>=max){p.rg=0;const mb=c.lv>11&&con>=14?Math.min(14,con-12):1;p.hp=Math.min(mx,p.hp+Math.round(Math.floor(rnd()*mb)+1+Math.max(1,con-10)));p.my.push({e:'hp',hp:Math.ceil(p.hp)})}}
  const num=v=>typeof v=='number'&&isFinite(v);
  /* 걸어서 갈 수 있는 만큼만 받아 준다. 넘치면 서버가 아는 자리로 되돌린다 (이동속도, 순간이동 조작 막기). 짧은 몰림과 돌진은 여유분으로 통과 */
  function setPos(p,x,y){const dt=T-p.pt;p.pt=T;p.bud=Math.min(5,p.bud+dt*p.rate);const d=hyp(x-p.x,y-p.y);if(d>.02)p.mvT=T;
    if(d<=p.bud+.1&&!(solid(x,y)&&!solid(p.x,p.y))){p.bud-=d;p.x=x;p.y=y;return}
    no(p,'speed');if(T-(p.backT||-9)>.4){p.backT=T;put(p,{t:'back',x:q2(p.x),y:q2(p.y)})}}
  /* 내 모습과 위치: 아는 항목만, 알맞은 형식과 길이일 때만 받아서 다른 사람에게 전한다 */
  const VS={n:24,c:24,g:4,a:8,j:32,m:120},VN=['h','l','x','y','fx','fy','ak','t','mt'];
  function seen(p,v){if(!v||typeof v!='object')return;const o={};for(const k in VS)if(typeof v[k]=='string')o[k]=v[k].slice(0,VS[k]);for(const k of VN)if(num(v[k]))o[k]=v[k];
/* 이름, 직업, 레벨, 장비, HP는 서버가 아는 것으로 바꿔서 전한다 */o.n=p.nm;o.c=p.cls;const e=JSON.stringify(p.ch.eq);if(v.eq||e!==p.eqS){p.eqS=e;o.eq=p.ch.eq}else delete o.eq;if(p.v&&p.v.n===o.n&&!v.n){delete o.n;delete o.c}
    if(num(o.x)&&num(o.y)){setPos(p,o.x,o.y);o.x=q2(p.x);o.y=q2(p.y)}o.h=Math.round(p.hp/p.S.maxHp()*100);o.l=p.ch.lv;p.v=Object.assign(p.v||{},o);p.vn=Object.assign(p.vn||{},o)}
  function join(u,send,info){let p=pl.get(u);if(p&&p.send){const o=p.send;p.send=null;try{o({t:'bye',why:'again'})}catch(e){}}
    if(!p){const ch=store.load(u);if(!ch)return null;p={u,n:nextN++,ch,hp:0,dead:false,x:0,y:0,v:null,bf:[],cd:{}};[p.x,p.y]=reg.start;if(ch.at)[p.x,p.y]=ch.at;pl.set(u,p);build(p);p.hp=ch.hp>0?Math.min(ch.hp,p.S.maxHp()):p.S.maxHp()}
    Object.assign(p,{send,nm:p.ch.nm,pt:T,bud:5,q:0,ev:[],my:[],seen:new Map(),see:new Set(),off:0,vn:null});setMe(p,{bf:info&&info.bf});p.v=Object.assign(p.v||{fx:0,fy:1,g:'m',a:'',ak:0,t:0},{n:p.nm,c:p.cls,g:p.ch.g||'m',l:p.ch.lv,eq:p.ch.eq,x:q2(p.x),y:q2(p.y)});
    put(p,{t:'hi',n:p.n,ver:reg.ver,now:q2(T),ch:pub(p),x:q2(p.x),y:q2(p.y),dead:p.dead,names:[...pl.values()].filter(q=>q.send).map(q=>[q.n,q.u,q.nm]),
      mobs:mobs.map(m=>[m.id,m.owner?m.type:0,q2(m.x),q2(m.y),Math.ceil(m.hp),m.dead?3:m.st,m.owner?m.owner.id:0]),drops:[...drops.values()].map(view)});
    for(const q of pl.values())if(q!==p)put(q,{t:'name',n:p.n,u,nm:p.nm});
    const ACT={hit:o=>hit(p,o.i,o.k),take:o=>take(p,o.d),drink:o=>drink(p,o.g),haste:()=>haste(p),revive:()=>revive(p)};
    return{u,
      msg(o){if(p.send!==send||!o||typeof o!='object')return;
        if(o.t=='pos')return seen(p,o.v);if(o.t=='me')return setMe(p,o.me);if(o.t=='ping')return put(p,{t:'pong',c:o.c,now:q2(T)});
        const f=typeof o.t=='string'&&Object.prototype.hasOwnProperty.call(ACT,o.t)?ACT[o.t]:null;if(!f)return no(p,'what');
        /* 요청 번호가 앞으로만 간다: 같은 요청을 다시 보내거나 순서가 뒤바뀐 요청은 버린다 */
        let why=null;if(!Number.isSafeInteger(o.q)||o.q<=p.q)why=no(p,'order');else{p.q=o.q;why=f(o)}if(why)put(p,{t:'no',why,i:o.i,d:o.d})},
      leave(){if(p.send===send){p.send=null;p.off=T;p.dirty=1;for(const q of pl.values()){if(q.see)q.see.delete(p);put(q,{t:'out',u})}}}}}

  /* ---------- 한 박자(0.05초) ---------- */
  function tick(){T+=TICK;stats.ticks++;for(const m of mobs.slice())stepMob(m,TICK);stepShots(TICK);for(const p of pl.values())if(p.send)regen(p,TICK);
    for(let i=mobs.length-1;i>=0;i--){const m=mobs[i];if(m.owner&&(m.dead||m.owner.dead)){if(!m.dead)die(m,null);if((m.gone=(m.gone||0)+TICK)>3){mobs.splice(i,1);byId.delete(m.id)}}}
    for(const[id,d]of drops)if(T-d.at>DROP_S){drops.delete(id);say(d.x,d.y,['take',id,0])}
    for(const[u,p]of pl)if(!p.send&&T-p.off>GONE_S)pl.delete(u);
    /* 보상은 저장한 다음에 알려 준다. 알려 준 뒤 서버가 죽어도 사라지지 않고, 저장 전에 죽으면 아무도 받지 않은 것이 된다 */
    const D=[];for(const p of pl.values())if(p.dirty){p.dirty=0;p.ch.hp=Math.ceil(p.hp);p.ch.at=[q2(p.x),q2(p.y)];D.push([p.u,p.ch])}if(D.length)store.save(D);
    const snap=stats.ticks%2==0;
    if(snap)for(const m of mobs){/* 가만히 돌아다니는 몬스터는 0.4초에 한 번이면 충분하다 (화면이 이어서 그린다) */if(m.st==0&&m.sig&&!m.dead&&m.was===0&&(stats.ticks/2+m.id)%4)continue;m.was=m.dead?3:m.st;const tg=m.tg&&pl.get(m.tg),s=[q2(m.x),q2(m.y),Math.max(0,Math.ceil(m.hp)),m.dead?3:m.st,tg?tg.n:0,m.enr?1:0],g=s.join();if(g!==m.sig){m.sig=g;m.row=[m.id,...s];m.rev=seq++}}
    const mv=snap?[...pl.values()].filter(q=>q.vn):[];
    for(const p of pl.values()){if(!p.send)continue;const o={t:'s',now:q2(T)};let any=p.ev.length||p.my.length;
      if(snap){const L=[];for(const m of mobs){if(!m.row||p.seen.get(m.id)===m.rev)continue;const d=hyp(m.x-p.x,m.y-p.y);if(d>(p.seen.has(m.id)?LEAVE:AOI)){if(!m.t.boss||stats.ticks%20)continue/* 보스는 멀어도 1초에 한 번 */}p.seen.set(m.id,m.rev);L.push(m.row)}if(L.length){o.m=L;any=1}
/* 다른 모험가: 26칸 안에 들면 전체 모습을 한 번, 그다음은 바뀐 것만, 30칸 밖으로 나가면 지운다 */
        const O=[];for(const q of pl.values()){if(q===p||!q.v)continue;const has=p.see.has(q),d=q.send?hyp(q.x-p.x,q.y-p.y):99;if(has&&d>LEAVE){p.see.delete(q);O.push([q.u,null])}else if(!has&&d<AOI){p.see.add(q);O.push([q.u,q.v])}else if(has&&q.vn)O.push([q.u,q.vn])}if(O.length){o.p=O;any=1}}
      if(p.ev.length){o.e=p.ev;p.ev=[]}if(p.my.length){o.my=p.my;p.my=[]}if(any||stats.ticks%20==0)put(p,o)}
    for(const q of mv)q.vn=null}
  return{join,tick,stats,mobs,byId,pl,drops,TICK,region:reg,get T(){return T},HITS,_:{free,solid,los,setPos,die}}}
return{create,HITS,TICK};
});
