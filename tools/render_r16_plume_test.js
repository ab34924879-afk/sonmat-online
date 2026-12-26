'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert/strict'),{createCanvas,loadImage}=require('@napi-rs/canvas');
const base=process.argv[2],next=process.argv[3];
const a=fs.readFileSync(base?path.join(base,'fieldfx/fx2.js'):'fx2-old.js','utf8'),b=fs.readFileSync(next?path.join(next,'fieldfx/fx2.js'):'fx2-new.js','utf8');
function load(s,im,on){const start=s.indexOf('  const H={'),end=s.indexOf('  const bit=',start),X={h:1};
 return new Function('im3','document','R16PL','X','ok3',s.slice(start,end)+'\nreturn {plume,puff,X,H,warm:typeof queuePlume16!=="undefined"?queuePlume16:null};')(im,{createElement:()=>createCanvas(1,1)},on,X,true);
}
const data=(c,x=0,y=0,w=c.width,h=c.height)=>Buffer.from(c.getContext('2d').getImageData(x,y,w,h).data);
function eq(a,b,label){if(a.equals(b))return;let count=0,max=0;for(let i=0;i<a.length;i++){if(a[i]!==b[i]){count++;max=Math.max(max,Math.abs(a[i]-b[i]))}}throw Error(label+' diff '+count+' max '+max)}
(async()=>{const im=await loadImage(base?path.join(base,'art/field/fx3.webp'):'fx3.webp'),A=load(a,im,false),B=load(b,im,true);let checks=0,first=0,full=0,cold=0;
for(const n of Object.keys(A.H).filter(n=>/^[pr][0-6]$/.test(n))){
 const x=A.plume(n);const f=5;let y=B.plume(n,f);first+=y.ok.reduce((a,v)=>a+v,0);full+=12;
 // requested cell and immediate filter neighbours must be exact before any warmup.
 for(let j=f-1;j<=f+1;j++){eq(data(x.e,j*x.W,0,x.W,x.h),data(y.e,j*y.W,0,y.W,y.h),n+' initial '+j);checks++}
 for(let j of [5,2,11,0,9,6,3,7,1,4,8,10]){
  for(let z of [.5,.93,1.7])for(let fl of [-1,1]){const C=createCanvas(260,280),D=createCanvas(260,280);for(const [M,V] of [[A,C],[B,D]]){const g=V.getContext('2d');g.translate(13.4,9.1);g.rotate(.07);M.puff(g,n,105.15,210.3,z*72,.73,(j+.2)/12,fl,1,.87,.1,.91)}eq(data(C),data(D),n+' rendered '+j+'/'+z+'/'+fl);checks++}
 }
 eq(data(x.e),data(y.e),n+' full');checks++;
}
const C=load(b,im,true),names=['p0','p1','p2','p4','p5','r0','r1','r2','r5'];for(const n of names)C.warm(n);
for(let j=0;j<14;j++)C.X.tickPlume16(true);assert.equal(C.X.plumeInfo16().warm,0);C.X.tickPlume16(true);assert.equal(C.X.plumeInfo16().warm,1);
for(let j=0;j<400;j++)C.X.tickPlume16(false);const warm=C.X.plumeInfo16();assert.deepEqual(warm,{cold:0,warm:108,pending:0,rows:9});
for(const n of names){eq(data(A.plume(n).e),data(C.plume(n,5).e),n+' warm');checks++}
assert.equal(checks,1073);
console.log(JSON.stringify({checks,first,oldFirst:full,warm,info:B.X.plumeInfo16()}))
})().catch(e=>{console.error(e);process.exitCode=1});
