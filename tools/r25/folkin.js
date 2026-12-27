/* 다른 플레이어 몸에 들어간 일을 센다. 몬스터끼리의 통과(METERX)와 따로 잰다.
   들어감 = 몬스터 중심이 그 사람 중심 0.3칸 안. 그 앞 0.5초 동안 둘 사이를 좁힌 몫을 몬스터 걸음과 사람 걸음으로 나눈다.
   몬스터가들어감: 몬스터 몫이 절반 이상. 사람이밟음: 사람이 몬스터 위로 걸어왔다 (몬스터는 사람마다 따로라, 다른 사람은 내 화면의 몬스터를 모른다)
   지나감 = 들어간 쪽과 반대쪽으로 나왔다. 최소거리 = 사람이 가만히 있던 동안 몬스터 걸음으로 가장 가까워진 거리 */
window.FOLKIN=()=>{const W=new Map(),Z={},add=(k,n=1)=>Z[k]=+((Z[k]||0)+n).toFixed(3),hyp=Math.hypot;
 const f=(L,F,dt,where)=>{const w=typeof where==='function'?where:()=>where;for(const r of F){if(r.dx==null)continue;for(const m of L){if(m.dead||m.act||m.jz)continue;const u=m.x-r.dx,v=m.y-r.dy,d=hyp(u,v);let M=W.get(m);if(!M)W.set(m,M=new Map());let e=M.get(r);if(!e){M.set(r,{mx:m.x,my:m.y,rx:r.dx,ry:r.dy,a:0,b:0,s:0,t:0});continue}
  const l=d||1e-6,c=-((m.x-e.mx)*u+(m.y-e.my)*v)/l,h=((r.dx-e.rx)*u+(r.dy-e.ry)*v)/l,k=Math.exp(-dt/.25);e.a=e.a*k+Math.max(0,c);e.b=e.b*k+Math.max(0,h);e.s=hyp(r.dx-e.rx,r.dy-e.ry)>.001?0:e.s+dt;e.mx=m.x;e.my=m.y;e.rx=r.dx;e.ry=r.dy;if(d>1.5&&!e.in)continue;const p=w(r);
  if(e.s>.5&&c>0&&!(e.in&&e.w==='사람이밟음')){const q=p+'_몬스터최소거리';if(!(Z[q]<=d))Z[q]=+d.toFixed(3)}
  if(d<.3){if(!e.in){e.in=[u/l,v/l];e.p=p;e.w=e.a>=e.b?'몬스터가들어감':'사람이밟음';e.t=0;add(p+'_'+e.w)}e.t+=dt;if(e.t>.5)add(p+'_머문초',dt)}else if(e.in&&d>.45){if((u*e.in[0]+v*e.in[1])/l<0)add(e.p+'_'+(e.w==='사람이밟음'?'사람이지나감':'몬스터가지나감'));e.in=null}}}};f.Z=Z;return f};
