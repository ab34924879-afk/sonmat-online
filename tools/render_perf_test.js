// R7 standalone deterministic render-work regression.
// Usage: node tools/render_perf_test.js /path/to/R6 /path/to/R7
// Native Skia canvas; synthetic art, not a browser or actual game FPS.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),{createCanvas}=require('@napi-rs/canvas');
const [BASE,CAND]=[process.argv[2],process.argv[3]||path.join(__dirname,'..')].map(x=>path.resolve(x||'.'));
const read=(root,p)=>fs.readFileSync(path.join(root,p),'utf8'),rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),clone=o=>JSON.parse(JSON.stringify(o));
function fixture(root){const file=path.join(root,'index.html'),source=fs.existsSync(file)?fs.readFileSync(file,'utf8'):read(root,'index-render-fixture.js');
 if(!fs.existsSync(file))return source;
 return [['function drawLabels(){','/* b397:'],['function drawDropLabels(){','let DROPW='],['function graded(','/* overhead stack']].map(([a,b])=>{let x=source.indexOf(a),y=source.indexOf(b,x);assert(x>=0&&y>x);return source.slice(x,y)}).join('\n')}
function boot(root,off=false,counts=true){const metrics={canvases:0,drawImage:0,gradients:0,overlap:0,hypot:0};let seed=13;
 const mk=(w=1,h=1)=>{if(counts)metrics.canvases++;const c=createCanvas(w,h);const get=c.getContext.bind(c);let g;c.getContext=(...a)=>{if(!g){g=get(...a);if(counts)for(const [k,n] of [['drawImage','drawImage'],['createLinearGradient','gradients'],['createRadialGradient','gradients']]){const old=g[k].bind(g);g[k]=(...args)=>{metrics[n]++;return old(...args)}}}return g};return c};
 const c={location:{search:off?'?r7render=0':'?'},localStorage:{getItem:()=>null,setItem(){}},document:{createElement:()=>mk()},matchMedia:()=>({matches:true}),performance,metrics,console,random:()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)};c.window=c;vm.createContext(c);
 vm.runInContext('Math.random=random;if('+counts+'){const H=Math.hypot;Math.hypot=(...a)=>{metrics.hypot++;return H(...a)}}',c);
 if(root===CAND)vm.runInContext(read(root,'world/renderperf.js'),c);
 vm.runInContext(read(root,'art/drops/meta.js'),c);
 const W=c.DROPART.cell,atlas=mk(W*3,W*6),g=atlas.getContext('2d');
 // Synthetic colourful source sprites and transparent silhouette, no protected art.
 for(let i=0;i<6;i++)for(let j=0;j<3;j++){g.save();g.translate(j*W,i*W);g.fillStyle=j===1?'rgba(5,9,14,.55)':`rgb(${55+i*25},${180-i*15},${90+i*14})`;g.beginPath();g.ellipse(90,100,36+i*3,60-i*3,.25*i,0,Math.PI*2);g.fill();if(j!==1){g.fillStyle='#f4ca8e';g.fillRect(80,45,12,72);g.fillStyle='#31273e';g.fillRect(42,99,90,14)}g.restore()}
 c.Image=function(){Object.defineProperty(atlas,'src',{configurable:true,set(){atlas.onload?.()}});return atlas};
 let d=read(root,'fieldfx/drop2.js');if(counts)d=d.replace('const w=Math.min(q[2],b[2])','const w=(metrics.overlap++,Math.min(q[2],b[2]))');d=d.replace('window.DROP2={get on()', 'window.__place=(d,drops,IT,W)=>{IT0=IT;place(d,drops,W)};window.__spr=spr;window.DROP2={get on()');
 vm.runInContext(read(root,'fieldfx/gearmark.js'),c);vm.runInContext(d,c);vm.runInContext(read(root,'world/figclear.js'),c);
 c.mk=mk;c.ctx=mk(512,320).getContext('2d');return c
}
const item=it=>({slot:it==='sword'?'w':it==='helm'?'h':it==='shield'?'sh':'other',kind:'sword',hands:1}),W={iso:(x,y)=>[(x-y)*32,(x+y)*16],ok:(x,y)=>!(x>102&&x<102.3&&y>100&&y<101)};
function pairs(fn){const a=boot(BASE),b=boot(CAND),o=boot(CAND,true);const A=fn(a),B=fn(b),O=fn(o);assert.deepEqual(B.result,A.result);assert.deepEqual(O.result,A.result);return {base:A.counts,candidate:B.counts,off:O.counts}}
function placement(c){const R=rng(90217),result=[];for(let i=0;i<250;i++){const x=100+R()*10,y=100+R()*10,d={x,y,k:'item',it:['sword','helm','shield'][i%3],lay:i%3,gr:i%4===0,t:i%2?.2:1};
 const L=[d];for(let j=0;j<220;j++){const r=j<20?1.7:170;L.push({x:x+(R()-.5)*r,y:y+(R()-.5)*r,k:j%2?'item':'gold',it:['sword','helm','shield'][j%3],gr:j%8===0,lay:j%6?d.lay:d.lay+1})}
 c.__place(d,L,item,W);result.push(clone(d))}
 return{result,counts:clone(c.metrics)}}
function pixels(c){const result=[],types=['sword','shield','helm','hpot','mpot','ore'];c.DAYNIGHT={k:0};const g=c.ctx;for(const k of [.8,1.3,2.4])for(const nk of [0,.25,1])for(const s2 of types)for(const rar of [0,1,2,3,4]){
  c.DAYNIGHT.k=nk;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,512,320);g.fillStyle='#253347';g.fillRect(0,0,512,320);g.setTransform(k,0,0,k,10,8);
  const d={k:'item',s2,rar,x:2,y:2,lay:0,t:rar%2?.28:1.2,p2:{sx:3,sy:-5,sp:1,ph:1.2,done:rar%2?0:1}};
  assert(c.DROP2.draw(g,d,75,75,10.3,item,[d],W));
  result.push(require('node:crypto').createHash('sha256').update(g.getImageData(0,0,512,320).data).digest('hex'))}
 return{result,counts:clone(c.metrics)}}
function cold(c){const g=c.ctx,old=clone(c.metrics);c.DAYNIGHT={k:0};for(let i=0;i<6;i++){const d={k:'item',s2:['sword','shield','helm','hpot','mpot','ore'][i],rar:0,t:1,p2:{done:1,sp:1,sx:0,sy:0,ph:0}};assert(c.DROP2.draw(g,d,90+i*40,60,0,item,[d],W))}
 return{result:[...g.getImageData(0,0,512,320).data],counts:Object.fromEntries(Object.entries(c.metrics).map(([k,v])=>[k,v-old[k]]))}}
function light(c){let R=rng(421),result=[];for(let t=0;t<180;t++){const L=Array.from({length:25+t%96},(_,i)=>[R()*(t%2?200:1800),R()*(t%2?120:1000),10+R()*160,i%11===0?'140,200,225':i%13===0?'110,255,70':'255,180,90',R()]);c.FIGS.dim(L,L.length-(t%4),R());result.push(clone(L))}
 // actual shadow pixels, changing camplight reach, orientation, zone, night
 const art=c.mk(44,44),ag=art.getContext('2d');ag.fillStyle='#b38339';ag.fillRect(12,5,20,34);const g=c.ctx;g.canvas.id='cv';const o={};for(let t=0;t<50;t++){g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,512,320);g.fillStyle='#547148';g.fillRect(0,0,512,320);g.setTransform(1,0,0,1,180,150);const L=Array.from({length:80},(_,i)=>[R()*2000-500,R()*1000-200,80+R()*120,'255,180,90',.7]);c.FIGS.tick(1);c.FIGS.fires(L,80,0,0);c.FIGS.cast(g,art,0,0,44,44,-22,-44,44,44,t%2===0,1,t/50,o,180,150,['sol','orc','snow','desert'][Math.floor(t/13)],1/30);result.push(require('node:crypto').createHash('sha256').update(g.getImageData(0,0,512,320).data).digest('hex'))}
 return{result,counts:clone(c.metrics)}}
function labels(root,off){const c=boot(root,off),g=c.ctx;let src=fixture(root);src=src.replace('const ov=(a,b)=>','const ov=(a,b)=>(metrics.overlap++,').replace('a[3]>b[1];','a[3]>b[1]);');src=src.replaceAll('Math.abs(q.x-X)<(q.w+L.w)/2+2','(metrics.overlap++,Math.abs(q.x-X)<(q.w+L.w)/2+2)');const pre=`
 const R7P=window.R7RENDER,PNB=[],LBR=[],DLR=[],LV=[],MVIS=[],drops=[];let calls=[],target=null,hover=null;const P={x:250,y:150,nm:'hero',_nk:0,dead:false};let frameDt=.016,ZM=1,LOOTLB=true,W=512,H=320;
 const iso=(x,y)=>[x,y],isoP=()=>[P.x,P.y],pHpTop=y=>y-60,pnFz=()=>10,pnLift=()=>12,heroHeadH=()=>54,mobHeadH=m=>m.h,hv=m=>m.show,hovN=hv,npBarTop=(y,h)=>y-h-5,npNameY=(y,h,f)=>y-h-f-7,ui3On=()=>true,drawLabel=(m,dy,nn)=>calls.push([m.i,dy,nn]),layOf=d=>d.lay||0;
 const plateEdge=L=>'#b8a68b',plateText=(g,L,x,y)=>{g.fillStyle=L.c;g.fillText(L.t,x,y)},dropLabel=d=>d.lab||(d.lab={t:d.txt,c:'#ffe9a8',r:0,w:0,f:0});let LFONT='',LFOK=false;
 const GOFF=mk(1,1),GTMP=mk(1,1),GRIM=mk(12,12),R7GR=new Map();let GPAT=null;
 const Z=GRIM.getContext('2d');Z.fillStyle='rgba(20,10,30,.15)';Z.fillRect(2,1,3,4);let LQ=0,MOBILE=false;
 `;
 const post=`
 window.testLabels=(M,D)=>{MVIS.length=drops.length=PNB.length=0;calls=[];MVIS.push(...M);drops.push(...D);target=M[0];hover=M[1];PNB.push([45,10,95,22]);drawLabels();drawDropLabels();return {calls,dy:M.map(m=>m._lpy??null),boxes:LBR,drop:DLR}};
 window.testGrade=(w,h,x,y)=>graded(x,y,w,h,w/2,h*.8,()=>{ctx.fillStyle='#cfac72';ctx.fillRect(-20,-40,40,40);ctx.fillStyle='#81642b';ctx.fillRect(-12,-28,40,14)},true);
 `;
 // ctx must be mutable binding: graded switches between main and its own canvas.
 vm.runInContext(pre+src+post,c);const R=rng(51),result=[];
 for(let i=0;i<18;i++){let n=[20,40,100,250,400][i%5];const M=Array.from({length:n},(_,j)=>({i:j,x:R()*(i%2?500:110)+60,y:R()*280,h:25+R()*45,t:{lv:3,name:'몬스터'+j,hp:100},hp:50,show:j%6===0})),D=Array.from({length:n},(_,j)=>({x:R()*(i%2?512:160),y:R()*320,txt:'금화 '+j+' × '+Math.floor(R()*500),lay:0}));
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,512,320);result.push(clone(c.testLabels(M,D)));result.push(require('node:crypto').createHash('sha256').update(g.getImageData(0,0,512,320).data).digest('hex'))}
 for(let i=0;i<80;i++){g.setTransform([.8,1.5,2][i%3],0,0,[.8,1.5,2][i%3],0,0);c.testGrade([120,180][i%2],[100,156][i%2],100+(i%10),100);result.push(require('node:crypto').createHash('sha256').update(g.getImageData(0,0,512,320).data).digest('hex'))}
 return{result,counts:clone(c.metrics)}
}
function indexTest(){const c=boot(CAND),R=rng(678);let checked=0;for(let i=0;i<150;i++){const I=c.R7RENDER.index(),L=[];for(let j=0;j<220;j++){const x=R()*10000-5000,w=R()*500;const v={x,w,j};I.add(v,x-w/2,x+w/2);L.push(v);const q=R()*10000-5000,k=R()*300,got=[];I.visit(q-k/2-2,q+k/2+2,p=>{if(Math.abs(p.x-q)<(p.w+k)/2+2)got.push(p.j);return false});const exp=L.filter(p=>Math.abs(p.x-q)<(p.w+k)/2+2).map(p=>p.j);assert.deepEqual(got.sort((a,b)=>a-b),exp);checked++}}return checked}
function probeTest(){let now=0;const c={location:{search:'?r7diag=1'},performance:{now:()=>now}};c.window=c;vm.createContext(c);vm.runInContext(read(CAND,'world/renderperf.js'),c);const p=c.SONMAT_R7_PERF;
 for(let i=0;i<3700;i++){now=i*16.667;p.begin(now,{q:i%2,w:800,h:500,mobs:40,drops:100,scale:2});now+=2;p.mark('update');now+=3;p.mark('draw');p.extra('terrainCold',4);p.end()}
 const r=p.report();assert.equal(r.samples,3600);assert.equal(r.stages.update.n,3600);assert.equal(r.extra.terrainCold.p99,4);assert.equal(r.quality['0@800x500'],1800);p.reset();assert.equal(p.report().samples,0);return{samples:r.samples,stages:Object.keys(r.stages),quality:r.quality}}
function bench(){const results=[];for(const root of [BASE,CAND,CAND,BASE]){const c=boot(root,false,false),R=rng(421),lights=Array.from({length:180},(_,t)=>Array.from({length:25+t%96},(_,i)=>[R()*(t%2?200:1800),R()*(t%2?120:1000),10+R()*160,i%11===0?'140,200,225':i%13===0?'110,255,70':'255,180,90',R()]));const nks=lights.map(()=>R());
 let at=performance.now(),u=process.threadCpuUsage();if(process.env.R7_LIGHTBENCH!=='1')placement(c);let placementWall=performance.now()-at,v=process.threadCpuUsage(u),placementCpu=(v.user+v.system)/1000;
 at=performance.now();u=process.threadCpuUsage();for(let j=0;j<5;j++)lights.forEach((L,t)=>c.FIGS.dim(clone(L),L.length-(t%4),nks[t]));let lightWall=performance.now()-at;v=process.threadCpuUsage(u);
 results.push({version:root===BASE?'R6':'R7',placementWall,placementCpu,lightWall,lightCpu:(v.user+v.system)/1000})}
 return results}
if(process.env.R7_BENCH==='1'||process.env.R7_LIGHTBENCH==='1'){console.log(JSON.stringify({status:'PASS',probe:probeTest(),bench:bench()}));process.exit(0)}
const out={placement:pairs(placement),dropPixels:pairs(pixels),ordinaryCold:pairs(cold),lighting:pairs(light),labelIndexQueries:indexTest(),probe:probeTest()};
const a=labels(BASE,false),b=labels(CAND,false),o=labels(CAND,true);assert.deepEqual(b.result,a.result);assert.deepEqual(o.result,a.result);out.labels={base:a.counts,candidate:b.counts,off:o.counts,comparisons:a.result.length};
console.log(JSON.stringify({status:'PASS',...out}));
