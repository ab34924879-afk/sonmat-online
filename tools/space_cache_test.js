// Compare optimized raster/flood and the conservative room filter against
// unoptimized formulas. The engine is used in an isolated synthetic world.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
const c={CROWD:{on:false,width:()=>30},location:{search:'?space=e12'},console};c.window=c;vm.createContext(c);
vm.runInContext(fs.readFileSync(path.join(root,'world/spacemeta.js'),'utf8'),c);
const src=fs.readFileSync(path.join(root,'world/space.js'),'utf8'),end='})();';assert(src.trimEnd().endsWith(end));
vm.runInContext(src.trimEnd().slice(0,-end.length)+`
S.cacheQA=()=>{
 let seed=18067;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 let maps=0,cells=0,floods=0,roomTests=0;
 // Original R5 raster geometry, with no caches.
 const refRaster=(c,X,Y)=>{
   const A=new Uint8Array(GN*GN),P=G.P;
   for(const L of[ALL,FOLK])for(const o of L){if(o._sp.air||!stands(o))continue;
     const q=o._sp,n=(SZ[c]+foot(o))*.5*K.wf*.96,R=Math.ceil((n+shp(o).c)/TD()/CS)+1,ci=Math.floor(o.x/CS)-X,cj=Math.floor(o.y/CS)-Y;
     for(let j=Math.max(0,cj-R);j<=Math.min(GN-1,cj+R);j++)for(let i=Math.max(0,ci-R);i<=Math.min(GN-1,ci+R);i++)
       if(sep((i+X+.5)*CS,(j+Y+.5)*CS,0,0,o.x,o.y,q.px,q.py)<n){const t=j*GN+i;A[t]=A[t]?2:1}
   }
   const ci=Math.floor(P.x/CS)-X,cj=Math.floor(P.y/CS)-Y;
   for(let j=cj-3;j<=cj+3;j++)for(let i=ci-3;i<=ci+3;i++)if(gap((i+X+.5)*CS,(j+Y+.5)*CS,P.x,P.y)<(SZ[c]+K.hero)*.5*.92)A[j*GN+i]=2;
   return A
 };
 // Original R5 flood walkability/order, using the same checked raster.
 const refFlood=(m,r)=>{
   const P=G.P,A=r.a,T=new Uint8Array(GN*GN),Q=new Int16Array(GN*GN),sx=Math.floor(m.x/CS)-r.x,sy=Math.floor(m.y/CS)-r.y;
   tallway(m);if(sx<0||sy<0||sx>=GN||sy>=GN)return null;
   let h=0,n=0;T[sy*GN+sx]=1;Q[n++]=sy*GN+sx;
   const L=Math.max(cdist(m),most(m)+1,5)+1.6;
   while(h<n){const t=Q[h++],i=t%GN,j=(t/GN)|0;for(let q=0;q<24;q+=3){const p=i+D8[q],w=j+D8[q+1];if(p<0||w<0||p>=GN||w>=GN)continue;const u=w*GN+p;if(T[u]||abs(p-sx)+abs(w-sy)>1&&barred(m,r,u)||!ground(p+r.x,w+r.y)||nearhero(m,p+r.x,w+r.y))continue;if(p!==i&&w!==j&&(!ground(p+r.x,j+r.y)||!ground(i+r.x,w+r.y))||!gate(i+r.x,j+r.y,p-i,w-j))continue;const a=(p+r.x+.5)*CS-P.x,b=(w+r.y+.5)*CS-P.y;if(a*a+b*b>L*L)continue;T[u]=1;Q[n++]=u}}
   return {T,Q,n}
 };
 for(let scene=0;scene<8;scene++){
   const P={x:scene%2?100.2:-2.6,y:scene%3?100.7:-3.8},p0={...P};let wall=scene%3;
   const g={P,HW:32,HH:16,free:(x,y)=>wall===0||!(x>p0.x+1&&x<p0.x+2.2&&y>p0.y-4&&y<p0.y+1.1),height:()=>50,dir:()=>0,stop:()=>.7,bodyR:()=>.2};
   S.init(g);ALL.length=FOLK.length=0;TER.clear();EDG.clear();FQ.clear();MO.clear();
   const make=(type,x,y)=>{const m={type,x,y,t:{},hx:x,hy:y};const q=st(m);q.in=1;q.on=1;q.h=2;vec(m,rand()-.5,rand()-.5);q.px=VX;q.py=VY;return m};
   for(let i=0;i<40;i++)ALL.push(make(['orc','scorp','gwolf','ogre','orca'][i%5],P.x+12*(rand()-.5),P.y+12*(rand()-.5)));
   for(let i=0;i<3;i++)FOLK.push(make('_folk',P.x+4*(rand()-.5),P.y+4*(rand()-.5)));
   for(let step=0;step<12;step++){
     if(step===2){ALL[1].x+=.23;ALL[3].y-=.41}
     if(step===3){const m=ALL[1];vec(m,.2,-.9);m._sp.px=VX;m._sp.py=VY}
     if(step===4){ALL[5]._sp.air=true;ALL[6]._sp.h=0}
     if(step===5){ALL[5]._sp.air=false;ALL[6]._sp.h=2}
     if(step===6){P.x+=.7;P.y-=.6}
     if(step===7){K.wf=.93;K.yk=1.19;g.HW=33;g.HH=17}
     if(step===8){K.wf=.9;K.yk=1.15;g.HW=32;g.HH=16}
     if(step===9){ALL.splice(1,8);FOLK.pop();wall=(wall+1)%3;TER.clear();EDG.clear()}
     if(step===10){ALL.push(make('scorp',P.x+2,P.y+2));FOLK[0].x+=.16}
     ver++; // Includes the reservation-only rebuild case at steps 0/1/11.
     for(let cls=0;cls<4;cls++){
       const r=raster(cls),a=refRaster(cls,r.x,r.y);
       for(let i=0;i<a.length;i++)if(a[i]!==r.a[i])throw Error('raster mismatch '+scene+'/'+step+'/'+cls+'/'+i);
       cells+=a.length;maps++;
       const n=[...ALL,...FOLK].filter(o=>!o._sp.air&&stands(o)).length;
       if(r.body.size!==n)throw Error('stale raster body cache '+r.body.size+'/'+n);
     }
     for(const m of[ALL[0],ALL[1],ALL[2]]){
       const c=cls(m),r=raster(c),a=refFlood(m,r);FLD[c].ver=-1;
       const ok=flood(m);if(ok!==!!a)throw Error('flood success mismatch');if(!a)continue;
       const f=FLD[c];if(f.n!==a.n)throw Error('flood size mismatch');
       for(let i=0;i<a.T.length;i++)if(f.t[i]!==a.T[i])throw Error('flood reach mismatch');
       for(let i=0;i<a.n;i++)if(f.q[i]!==a.Q[i])throw Error('flood order mismatch');
       floods++;
     }
   }
 }
 for(let i=0;i<100000;i++){
   const a=(rand()-.5)*300,e=(rand()-.5)*300,px=(rand()-.5)*60,py=(rand()-.5)*60,qx=(rand()-.5)*60,qy=(rand()-.5)*60,n=5+rand()*50;
   const old=a*a+e*e<n*n||sd2(a,e,px,py,qx,qy)<n*n;
   const candidate=a*a+e*e<n*n||abs(a)<=n+abs(qx)+abs(px)+1e-8&&abs(e)<=n+abs(qy)+abs(py)+1e-8&&sd2(a,e,px,py,qx,qy)<n*n;
   if(old!==candidate)throw Error('room broad phase mismatch');
   roomTests++;
 }
 return {maps,cells,floods,roomTests};
};`+end,c);
const r=c.SPACE.cacheQA();console.log(JSON.stringify({status:'PASS',...r}));
