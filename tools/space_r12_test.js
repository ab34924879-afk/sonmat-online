// R12: direct comparison against the exact R11 fallback, including duplicate
// roster recovery, disjoint same-size floods, terrain epochs and LRU bound.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
const c={CROWD:{on:false,width:()=>30},location:{search:'?space=e12&r12raster=1&r12flood=1'},console};c.window=c;vm.createContext(c);
vm.runInContext(fs.readFileSync(path.join(root,'world/spacemeta.js'),'utf8'),c);
const src=fs.readFileSync(path.join(root,'world/space.js'),'utf8').trimEnd();
vm.runInContext(src.slice(0,-5)+`
S.r12QA=()=>{
 let checks=0;const eq=(a,b,l)=>{if(a!==b)throw Error(l+': '+a+' <> '+b);checks++};
 const P={x:100.2,y:100.7};let wall=false;
 const g={P,HW:32,HH:16,free:(x,y)=>!wall||!(x>101.2&&x<102.2&&y>98&&y<103),height:()=>50,dir:()=>0,stop:()=>.7,bodyR:()=>.2};
 S.init(g);ALL.length=FOLK.length=0;TER.clear();EDG.clear();
 const mk=(x,y)=>{const m={type:'orc',x,y,t:{},hx:x,hy:y};const q=st(m);q.in=1;q.on=1;q.h=2;vec(m,.3,.7);q.px=VX;q.py=VY;return m};
 const a=mk(97,99),b=mk(103,102),d=mk(97.1,99.1);ALL.push(a,b,d);
 // Independent full reconstruct; no body footprint caches.
 function rasterRef(c,X,Y){const A=new Uint8Array(GN*GN);
 for(const L of [ALL,FOLK])for(const o of L){if(o._sp.air||!stands(o))continue;const q=o._sp,n=(SZ[c]+foot(o))*.5*K.wf*.96,R=Math.ceil((n+shp(o).c)/TD()/CS)+1,ci=Math.floor(o.x/CS)-X,cj=Math.floor(o.y/CS)-Y;
 for(let j=Math.max(0,cj-R);j<=Math.min(GN-1,cj+R);j++)for(let i=Math.max(0,ci-R);i<=Math.min(GN-1,ci+R);i++)if(sep((i+X+.5)*CS,(j+Y+.5)*CS,0,0,o.x,o.y,q.px,q.py)<n){const t=j*GN+i;A[t]=A[t]?2:1}}
 const ci=Math.floor(P.x/CS)-X,cj=Math.floor(P.y/CS)-Y;for(let j=cj-3;j<=cj+3;j++)for(let i=ci-3;i<=ci+3;i++)if(gap((i+X+.5)*CS,(j+Y+.5)*CS,P.x,P.y)<(SZ[c]+K.hero)*.5*.92)A[j*GN+i]=2;return A}
 function verifyRaster(){ver++;for(let i=0;i<4;i++){const r=raster(i),want=rasterRef(i,r.x,r.y);for(let j=0;j<want.length;j++)eq(r.a[j],want[j],'raster cell '+i+'/'+j)}}
 verifyRaster();verifyRaster();FOLK.push(a);verifyRaster();verifyRaster();FOLK.length=0;verifyRaster();a.x+=.19;d._sp.air=true;verifyRaster();d._sp.air=false;ALL.pop();verifyRaster();P.x+=.1;verifyRaster();P.x+=.73;verifyRaster();
 function snap(m){ver++;const f=FLD[cls(m)];f.ver=-1;const old=fids,un=UN;eq(flood(m),true,'flood');eq(f.id,old+1,'fresh logical id');return {t:Array.from(f.t),q:Array.from(f.q.slice(0,f.n)),n:f.n,work:UN-un}}
 function same(v,w){eq(v.n,w.n,'flood n');eq(v.work,w.work,'same logical work');for(let j=0;j<v.t.length;j++)eq(v.t[j],w.t[j],'flood reach');for(let j=0;j<v.q.length;j++)eq(v.q[j],w.q[j],'flood order')}
 FM12.clear();const A=snap(a),B=snap(b),h=S.stat.r12FloodHit||0;
 same(A,snap(a));same(B,snap(b));eq(S.stat.r12FloodHit,h+2,'cross-body LRU hit');
 wall=true;TER.clear();EDG.clear();const h2=S.stat.r12FloodHit;const C=snap(a);eq(S.stat.r12FloodHit,h2,'terrain epoch invalidates');same(C,snap(a));
 for(let i=0;i<80;i++)snap(mk(96+i*.015,96+i*.01));eq(FM12.size,48,'fixed upper bound');
 S.set('e12');eq(FM12.size,0,'reset clears flood LRU');
 return {checks,lruBound:48};
};`+'})();',c);
console.log(JSON.stringify({status:'PASS',...c.SPACE.r12QA()}));
