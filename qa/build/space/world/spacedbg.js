/* 손맛 온라인 · 공간 점유 확인 도구 (world/spacedbg.js). 주소에 ?spacedbg=1 을 붙일 때만 그린다. 게임 규칙은 건드리지 않는다.
   초록 = 몸이 실제로 차지한 자리, 노랑 점선 = 팔과 무기까지의 그림 폭(여기가 겹치는 것은 정상 가림), 빨강 = 자리가 서로 파고든 것(잘못)
   파랑 = 캐릭터의 자리, 흰 선 = 맡아 둔 자리. 글자: 공 공격 자리, 대 대기, 끼 자리를 못 얻어 다시 찾는 중, 걸 걷는 중
   SPACE.check.csv() 로 1초마다의 기록을 받는다. 지금 게임과 지난 안에서도 같은 잣대로 잰다. */
(function(){'use strict';
const S=window.SPACE;if(!S)return;const hyp=Math.hypot;
let G=null;const init=S.init;S.init=g=>{G=g;init(g)};
const Z=()=>({f:0,sec:0,pair:0,rest:0,turned:0,pass:0,step:0,far:0,blow:0,slide:0,tele:0,hero:0,strike:0,wait:0,walk:0,flip:0});
const K=S.check={R:Z(),rows:[],bad:[],reset(){K.R=Z();K.rows=[];K.bad=[];was=new WeakMap();t0=t=0}};
let was=new WeakMap(),t=0,t0=0,hx=0,hy=0,hm=-9,last=null;
const note=(k,a,b)=>{if(K.bad.length<300)K.bad.push([+t.toFixed(2),k,a.type,b?b.type:'',+(a.x-G.P.x).toFixed(2),+(a.y-G.P.y).toFixed(2)])};
const RED=new Set(),air=m=>!!(m.act&&m.act.k==='leap'&&m.act.t>=m.act.wind||m._sp&&m._sp.fall);/* in the air it takes no ground */
/* once per frame after the game has moved. reach(m): may it strike from where it is */
K.tick=(mobs,dt,reach)=>{t+=dt;const R=K.R,P=G.P,L=[];R.f++;R.sec+=dt;RED.clear();if(hyp(P.x-hx,P.y-hy)>1e-4)hm=t;hx=P.x;hy=P.y;
  for(const m of mobs){if(m.dead||m.pk||hyp(m.x-P.x,m.y-P.y)>9)continue;let w=was.get(m);if(w&&w.n!==R.f-1)w=null;/* it was out of sight last frame: nothing to compare with */const q={m,n:R.f,x:m.x,y:m.y,ak:m.ak||0,mv:0,h:null,pr:w?w.pr:null,ok:true,fc:!!(m.act||m._sp&&m._sp.fc||m.t.boss)};L.push(q);
    if(w){const dx=m.x-w.x,dy=m.y-w.y,l=hyp(dx,dy);q.mv=l;q.ox=w.x;q.oy=w.y;const can=reach(m);if(can)R.strike++;else if(l<1e-4)R.wait++;else R.walk++;
      if(q.ak>w.ak+.5&&!m.act){R.blow++;if(!w.can&&!can){R.far++;note('사거리 밖 공격',m)}}
      if(l>1e-4&&!q.fc&&!w.fc){const d=Math.atan2(dy,dx);if(w.h!=null&&Math.abs(Math.atan2(Math.sin(d-w.h),Math.cos(d-w.h)))>1.5)R.flip++;q.h=d;
        if(l>.2+G.speed(m)*dt*2){R.tele++;note('순간이동',m)}else{R.step++;if(q.ak>.28&&w.ak>.28)R.slide++}}else q.h=w.h;q.can=can}
    if(hyp(m.x-P.x,m.y-P.y)<.3)R.hero++;q.st=w&&q.mv<1e-4?w.st+dt:0;was.set(m,q)}
  for(let i=0;i<L.length;i++)for(let j=0;j<i;j++){const a=L[i],b=L[j];if(Math.abs(a.x-b.x)+Math.abs(a.y-b.y)>5)continue;if(air(a.m)||air(b.m))continue;const n=S.need(a.m,b.m),g=S.sepAny(a.m,b.m);if(g>=n*S.K.wf-.1)continue;/* the body itself: 90% of the ground it keeps. The last tenth is comfort: full when it settles, not needed while walking */R.pair++;
    if(a.st>=.5&&b.st>=.5&&!a.fc&&!b.fc/* both have stood for half a second */){RED.add(a.m);RED.add(b.m);if(t-hm<1)R.turned++;else{R.rest++;note('정착 침범'+(a.m._sp?a.m._sp.h+''+b.m._sp.h+(a.m.act?'기':'')+(b.m.act?'기':''):'')+(g/n).toFixed(2),a.m,b.m)}}
    else for(const[p,q]of[[a,b],[b,a]])if(p.mv>1e-4&&!p.m.t.boss&&p.mv<.3&&!(p.m.act&&p.m.act.k==='leap')){const x=p.m.x,y=p.m.y;p.m.x=p.ox;p.m.y=p.oy;const g0=S.sepAny(p.m,q.m);p.m.x=x;p.m.y=y;if(g<g0-1e-6){R.pass++;RED.add(p.m);note('몸통 통과'+(p.m._sp?p.m._sp.h+''+q.m._sp.h+(q.m.act?'기':'')+(p.m.st):'')+(g/n).toFixed(2),p.m,q.m)}}}
  if(t-t0>=1){t0=t;const st=S.stat;K.rows.push([t.toFixed(1),S.on?S.mode:window.CROWD&&CROWD.on?'crowd':'main',L.length,L.filter(q=>q.can).length,L.filter(q=>!q.can&&q.mv<1e-4).length,L.filter(q=>q.mv>=1e-4).length,R.rest,R.turned,R.pass,R.far,R.tele,R.slide,R.hero,st.plan,st.way,st.expire,st.yield,JSON.stringify(st.forced).replace(/,/g,' ')])}};
K.csv=()=>'초,방식,마릿수,때릴 수 있음,대기,걷는 중,정착 침범(누적),캐릭터 이동 직후 침범,몸통 통과,사거리 밖 공격,순간이동,때리며 미끄러짐,캐릭터 몸 안,자리 찾기,길 찾기,시간 초과,양보,강제 이동\n'+K.rows.map(r=>r.join(',')).join('\n');
if(!/[?&]spacedbg=1\b/.test(location.search))return;
const cap=(c,X,Y,r,vx,vy)=>{/* a body's ground on screen: depth was stretched by yk for measuring, here it goes back */const a=Math.atan2(vy,vx);c.save();c.translate(X,Y);c.scale(1,1/S.K.yk);c.beginPath();c.arc(vx,vy,r,a-Math.PI/2,a+Math.PI/2);c.arc(-vx,-vy,r,a+Math.PI/2,a+Math.PI*1.5);c.closePath();c.restore()};
S.draw=(c,mobs)=>{const P=G.P;c.save();c.lineWidth=1;const[hX,hY]=G.iso(P.x,P.y);cap(c,hX,hY,S.K.hero/2,0,0);c.strokeStyle='#6cf';c.stroke();
  for(const m of mobs){if(m.dead||m.pk||hyp(m.x-P.x,m.y-P.y)>9)continue;const s=m._sp,[X,Y]=G.iso(m.x,m.y),r=S.shape(m).r,red=RED.has(m);cap(c,X,Y,r,s?s.px:0,s?s.py:0);c.fillStyle=red?'rgba(255,40,30,.4)':'rgba(60,230,120,.22)';c.fill();c.strokeStyle=red?'#f43':'#4e8';c.stroke();
    const w=S.wide(m)/2;c.setLineDash([3,3]);c.strokeStyle='rgba(255,205,70,.8)';cap(c,X,Y,w,0,0);c.stroke();c.setLineDash([]);
    if(s&&s.on){if(s.g&&!s.h){const[A,B]=G.iso(s.g[0],s.g[1]);c.strokeStyle='rgba(255,255,255,.75)';c.beginPath();c.moveTo(X,Y);c.lineTo(A,B);c.stroke();cap(c,A,B,r,s.g[2],s.g[3]);c.stroke()}
      c.font='bold 9px sans-serif';c.textAlign='center';c.lineWidth=2.5;c.strokeStyle='#000';c.fillStyle='#fff';const k=s.h===1||s.h===3?'공':s.h===2?s.tight?'끼':'대':'걸';c.strokeText(k,X,Y+3);c.fillText(k,X,Y+3);c.lineWidth=1}}
  c.restore()};
S.frame=(mobs,dt)=>K.tick(mobs,dt,m=>S.on?S.can(m):true);
})();
