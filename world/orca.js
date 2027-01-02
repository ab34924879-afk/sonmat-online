/*
 * world/orca.js: ORCA (Optimal Reciprocal Collision Avoidance) for the monsters' steps.
 *
 * SPDX-FileCopyrightText: 2008 University of North Carolina at Chapel Hill
 * SPDX-License-Identifier: Apache-2.0
 *
 * The linear programs (lp1, lp2, lp3) and the half planes between two bodies (body) are a JavaScript
 * translation of src/Agent.cc of the RVO2 Library (https://github.com/snape/RVO2, Jur van den Berg,
 * Stephen J. Guy, Jamie Snape, Ming C. Lin, Dinesh Manocha), Apache License 2.0, third_party/RVO2-LICENSE.txt.
 * CHANGED for this game (2026-12-27): flat arrays instead of vectors, a share of the avoiding per neighbour
 * (1/2 for one who walks, all of it for one who stands), long bodies by the nearest points of their middle lines,
 * walls as half planes felt out on the game's own ground test instead of polygons, no k-d tree
 * (the engine's squares of the ground are used), no worker threads.
 *
 * It knows nothing of the game: positions and speeds are in the engine's body space, where every body is round.
 */
window.ORCA=(()=>{const EPS=1e-5,MAX=48,PX=new Float64Array(MAX),PY=new Float64Array(MAX),DX=new Float64Array(MAX),DY=new Float64Array(MAX),QX=new Float64Array(MAX),QY=new Float64Array(MAX),EX=new Float64Array(MAX),EY=new Float64Array(MAX);let n=0,nw=0;const O={x:0,y:0,n:0,failed:0};let rx=0,ry=0;
const lp1=(px,py,dx,dy,k,r,ox,oy,dir)=>{const dot=px[k]*dx[k]+py[k]*dy[k],q=dot*dot+r*r-px[k]*px[k]-py[k]*py[k];if(q<0)return false;const s=Math.sqrt(q);let a=-dot-s,b=-dot+s;
 for(let i=0;i<k;i++){const den=dx[k]*dy[i]-dy[k]*dx[i],num=dx[i]*(py[k]-py[i])-dy[i]*(px[k]-px[i]);if(Math.abs(den)<=EPS){if(num<0)return false;continue}const t=num/den;if(den>=0){if(t<b)b=t}else if(t>a)a=t;if(a>b)return false}
 let t;if(dir)t=ox*dx[k]+oy*dy[k]>0?b:a;else{t=dx[k]*(ox-px[k])+dy[k]*(oy-py[k]);t=t<a?a:t>b?b:t}rx=px[k]+t*dx[k];ry=py[k]+t*dy[k];return true};
const lp2=(px,py,dx,dy,c,r,ox,oy,dir)=>{if(dir){rx=ox*r;ry=oy*r}else{const l=Math.hypot(ox,oy);if(l>r){rx=ox/l*r;ry=oy/l*r}else{rx=ox;ry=oy}}
 for(let i=0;i<c;i++)if(dx[i]*(py[i]-ry)-dy[i]*(px[i]-rx)>0){const x=rx,y=ry;if(!lp1(px,py,dx,dy,i,r,ox,oy,dir)){rx=x;ry=y;return i}}return c};
const lp3=(from,r)=>{let dist=0;for(let i=from;i<n;i++)if(DX[i]*(PY[i]-ry)-DY[i]*(PX[i]-rx)>dist){let c=0;for(;c<nw;c++){QX[c]=PX[c];QY[c]=PY[c];EX[c]=DX[c];EY[c]=DY[c]}
  for(let j=nw;j<i;j++){const den=DX[i]*DY[j]-DY[i]*DX[j];let x,y;if(Math.abs(den)<=EPS){if(DX[i]*DX[j]+DY[i]*DY[j]>0)continue;x=.5*(PX[i]+PX[j]);y=.5*(PY[i]+PY[j])}else{const t=(DX[j]*(PY[i]-PY[j])-DY[j]*(PX[i]-PX[j]))/den;x=PX[i]+t*DX[i];y=PY[i]+t*DY[i]}const u=DX[j]-DX[i],v=DY[j]-DY[i],l=Math.hypot(u,v)||1;QX[c]=x;QY[c]=y;EX[c]=u/l;EY[c]=v/l;c++}
  const x=rx,y=ry;if(lp2(QX,QY,EX,EY,c,r,-DY[i],DX[i],true)<c){rx=x;ry=y}dist=DX[i]*(PY[i]-ry)-DY[i]*(PX[i]-rx)}};
O.start=()=>{n=nw=0};
/* walls first, bodies after them: a wall is never traded for a body. (ux,uy): unit course into the wall, room: how much way is left before it, t: seconds to look ahead */
O.wall=(ux,uy,room,t)=>{if(n>=MAX)return;PX[n]=ux*room/t;PY[n]=uy*room/t;DX[n]=-uy;DY[n]=ux;n++;nw=n};
/* another body: (x,y) from this one's middle to it, (vx,vy) this one's speed, (wx,wy) the other's, r: the least distance the two may have, t: seconds to look ahead, dt: the step, k: this one's share of the avoiding */
O.body=(x,y,vx,vy,wx,wy,r,t,dt,k)=>{if(n>=MAX)return;const rvx=vx-wx,rvy=vy-wy,d2=x*x+y*y,r2=r*r;let ux,uy,dx,dy;
 if(d2>r2){const a=rvx-x/t,b=rvy-y/t,w2=a*a+b*b,dot=a*x+b*y;if(dot<0&&dot*dot>r2*w2){const w=Math.sqrt(w2),p=a/w,q=b/w;dx=q;dy=-p;ux=(r/t-w)*p;uy=(r/t-w)*q}
  else{const l=Math.sqrt(d2-r2);if(x*b-y*a>0){dx=(x*l-y*r)/d2;dy=(x*r+y*l)/d2}else{dx=-(x*l+y*r)/d2;dy=-(-x*r+y*l)/d2}const s=rvx*dx+rvy*dy;ux=s*dx-rvx;uy=s*dy-rvy}}
 else{const a=rvx-x/dt,b=rvy-y/dt,w=Math.hypot(a,b)||1e-9,p=a/w,q=b/w;dx=q;dy=-p;ux=(r/dt-w)*p;uy=(r/dt-w)*q}
 PX[n]=vx+k*ux;PY[n]=vy+k*uy;DX[n]=dx;DY[n]=dy;n++};
/* the speed nearest to the wanted one (px,py) that nobody has to fear: O.x, O.y */
O.solve=(px,py,max)=>{O.n=n;const f=lp2(PX,PY,DX,DY,n,max,px,py,false);O.failed=f<n?1:0;if(f<n)lp3(f,max);O.x=rx;O.y=ry;return O};
return O})();
