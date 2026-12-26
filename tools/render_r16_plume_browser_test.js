'use strict';
// Usage: node tools/render_r16_plume_test.js BASE_CHECKOUT R16_CHECKOUT
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const base=process.argv[2],next=process.argv[3];
const a=fs.readFileSync(base?path.join(base,'fieldfx/fx2.js'):'fx2-old.js','utf8'),b=fs.readFileSync(next?path.join(next,'fieldfx/fx2.js'):'fx2-new.js','utf8'),atlas=fs.readFileSync(base?path.join(base,'art/field/fx3.webp'):'fx3.webp').toString('base64');
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});try{const page=await browser.newPage();const r=await page.evaluate(async({a,b,atlas})=>{
 const im=new Image();im.src='data:image/webp;base64,'+atlas;await im.decode();
 const canvas=(w=1,h=1)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
 function load(s,on){const start=s.indexOf('  const H={'),end=s.indexOf('  const bit=',start),X={h:1};return new Function('im3','document','R16PL','X','ok3',s.slice(start,end)+'\nreturn {plume,puff,X,H,warm:typeof queuePlume16!=="undefined"?queuePlume16:null};')(im,document,on,X,true)}
 const data=(c,x=0,y=0,w=c.width,h=c.height)=>c.getContext('2d').getImageData(x,y,w,h).data;
 function eq(a,b,label){let count=0,max=0;for(let i=0;i<a.length;i++)if(a[i]!==b[i]){count++;max=Math.max(max,Math.abs(a[i]-b[i]))}if(count)throw Error(label+' diff '+count+' max '+max)}
 const A=load(a,false),B=load(b,true);let checks=0,first=0,full=0;
 for(const n of Object.keys(A.H).filter(n=>/^[pr][0-6]$/.test(n))){const x=A.plume(n),f=5,y=B.plume(n,f);first+=y.ok.reduce((a,v)=>a+v,0);full+=12;
 for(let j=f-1;j<=f+1;j++){eq(data(x.e,j*x.W,0,x.W,x.h),data(y.e,j*y.W,0,y.W,y.h),n+' initial '+j);checks++}
 for(let j of [5,2,11,0,9,6,3,7,1,4,8,10])for(let z of [.5,.93,1.7])for(let fl of [-1,1]){const C=canvas(260,280),D=canvas(260,280);for(const [M,V] of [[A,C],[B,D]]){const g=V.getContext('2d');g.translate(13.4,9.1);g.rotate(.07);M.puff(g,n,105.15,210.3,z*72,.73,(j+.2)/12,fl,1,.87,.1,.91)}eq(data(C),data(D),n+' rendered '+j+'/'+z+'/'+fl);checks++}
 eq(data(x.e),data(y.e),n+' full');checks++}
 const C=load(b,true),names=['p0','p1','p2','p4','p5','r0','r1','r2','r5'];for(const n of names)C.warm(n);for(let j=0;j<14;j++)C.X.tickPlume16(true);if(C.X.plumeInfo16().warm!==0)throw Error('slow warm early');C.X.tickPlume16(true);if(C.X.plumeInfo16().warm!==1)throw Error('slow warm missing');for(let j=0;j<400;j++)C.X.tickPlume16(false);const warm=C.X.plumeInfo16();if(warm.warm!==108||warm.cold!==0||warm.pending!==0)throw Error('warm counter '+JSON.stringify(warm));for(const n of names){eq(data(A.plume(n).e),data(C.plume(n,5).e),n+' warm');checks++}
 return {checks,first,oldFirst:full,warm,info:B.X.plumeInfo16()};
 },{a,b,atlas});assert.equal(r.checks,1073);console.log(JSON.stringify(r));}finally{await browser.close()}})().catch(e=>{console.error(String(e));process.exitCode=1});
