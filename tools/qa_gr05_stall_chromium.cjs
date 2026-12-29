/* Local/offline module probe. Run from the fixture root: node qa/stall-gr05-probe.cjs.
   src/ = original modules, work/ = candidate; art/ and tex/ from pinned commit.
   No gameplay, server, account, or real-device FPS claims. */
const {chromium}=require('playwright'),fs=require('fs'),http=require('http'),path=require('path'),crypto=require('crypto');
const assert=require('assert/strict');
const root=process.cwd();
const server=http.createServer((req,res)=>{
  let name=new URL(req.url,'http://localhost').pathname;
  if(name==='/h')return res.end('<!doctype html><title>local QA</title>');
  let full=path.resolve(root,'.'+name);
  if(!full.startsWith(root+'/')||!fs.existsSync(full)){res.statusCode=404;return res.end()}
  res.setHeader('Content-Type',name.endsWith('.js')?'application/javascript':name.endsWith('.jpg')?'image/jpeg':name.endsWith('.webp')?'image/webp':'application/octet-stream');res.end(fs.readFileSync(full))
});
const summary=a=>{const b=a.slice().sort((x,y)=>x-y);return {n:b.length,median:+b[Math.floor(b.length*.5)].toFixed(2),p95:+b[Math.min(b.length-1,Math.ceil(b.length*.95)-1)].toFixed(2),max:+b.at(-1).toFixed(2)}};
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-gpu']});
 try{
 const pages=[],errors=[];
 for(const [dir,query] of [['src',''],['work','?stallground=1&stalldrop=1'],['work','?stallground=0&stalldrop=0']]){
  const p=await browser.newPage();p.on('pageerror',e=>errors.push(String(e)));await p.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());await p.goto(base+'/h'+query);
  await p.addScriptTag({url:base+'/'+dir+'/world/clarity.js'});
  await p.addScriptTag({url:base+'/art/drops/meta3.js'});
  await p.evaluate(()=>{window.CLARITY.hard=true;window.DAYNIGHT={k:0};window.calls=[];window.requestIdleCallback=f=>{calls.push(f);return calls.length};window.reads=0;const og=CanvasRenderingContext2D.prototype.getImageData;CanvasRenderingContext2D.prototype.getImageData=function(...a){reads++;return og.apply(this,a)};window.W={iso:(x,y)=>[x,y],ok:()=>true,base:x=>x,item:()=>null,at:()=>null,svg:()=>null};});
  await p.addScriptTag({url:base+'/'+dir+'/fieldfx/drop3.js'});await p.waitForFunction(()=>DROP3.info({k:'gold',n:1},W).im.ok===1);pages.push(p)
 }
 const tex=async(p,name,n,fine)=>p.evaluate(async({name,n,fine})=>{
   CLARITY.TH.fine=fine;const im=new Image();im.src='/tex/gd_'+name+'.jpg';await im.decode();
   const c=document.createElement('canvas');c.width=c.height=im.width;c.getContext('2d').drawImage(im,0,0);
   const t=performance.now(),out=CLARITY.tex(c,n/1.5,null),ms=performance.now()-t;
   const bytes=out.getContext('2d').getImageData(0,0,out.width,out.height).data;
   const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(x=>x.toString(16).padStart(2,'0')).join('');
   return {ms,hash,n:out.width}
 },{name,n,fine});
 let ground=0,baseTimes=[],newTimes=[];
 for(let rep=0;rep<3;rep++)for(const name of ['grass','dirt','sand','snow'])for(const n of [64,160,320,512])for(const fine of [0,.15]){
   let a,b;if(rep%2===0){a=await tex(pages[0],name,n,fine);b=await tex(pages[1],name,n,fine)}else{b=await tex(pages[1],name,n,fine);a=await tex(pages[0],name,n,fine)}
   assert.equal(a.hash,b.hash,name+' '+n+' '+fine);ground++;baseTimes.push(a.ms);newTimes.push(b.ms)
   if(rep===0){let c=await tex(pages[2],name,n,fine);assert.equal(c.hash,a.hash,'off ground parity')}
 }
 const drop=(p,id,k,nk)=>p.evaluate(async({id,k,nk})=>{
   const dd={gold1:{k:'gold',n:1},gold2:{k:'gold',n:50},gold3:{k:'gold',n:500},hp0:{k:'pot',g:0},hp1:{k:'pot',g:1},hp2:{k:'pot',g:2},hp3:{k:'pot',g:3},mp:{k:'mpot'},anti:{k:'anti'},spd:{k:'spot'},spd0:{k:'spot0'}}[id];
   const d={...dd,x:0,y:0,t:1,p3:{sx:0,sy:0,ph:0,sp:1,done:true}},cv=document.createElement('canvas');cv.width=cv.height=160;
   DAYNIGHT.k=nk;const ctx=cv.getContext('2d');ctx.setTransform(k,0,0,k,80,80);let pre=reads,t=performance.now();if(!DROP3.draw(ctx,d,0,0,[d],W))throw Error('not drawn');const ms=performance.now()-t,coldReads=reads-pre;
   const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',ctx.getImageData(0,0,160,160).data))).map(x=>x.toString(16).padStart(2,'0')).join('');
   return {hash,ms,coldReads}
 },{id,k,nk});
 const p=pages[1], idle=await p.evaluate(async()=>{
   const old=performance.now;let now=1000;Object.defineProperty(performance,'now',{configurable:true,value:()=>now});
   const tryWarm=(k,ok,remain=20)=>{DROP3.warm(k,ok);const n=calls.length;let b=reads;while(calls.length)calls.shift()({timeRemaining:()=>remain});now+=130;return {queued:n,reads:reads-b}};
   let result={busy:tryWarm(2,false),short:tryWarm(2,true,2)};
   DROP3.warm(2,true);DROP3.warm(2,false);let b=reads;while(calls.length)calls.shift()({timeRemaining:()=>20});result.cancel=reads-b;now+=130;
   DROP3.warm(2,true);DROP3.warm(2.5,true);b=reads;while(calls.length)calls.shift()({timeRemaining:()=>20});result.resize=reads-b;now+=130;
   result.warm=[];for(let i=0;i<11;i++)result.warm.push(tryWarm(2,true));result.complete=tryWarm(2,true);
   Object.defineProperty(performance,'now',{configurable:true,value:old.bind(performance)});return result
 });
 assert.equal(idle.busy.queued,0);assert.equal(idle.short.reads,0);assert.equal(idle.cancel,0);assert.equal(idle.resize,0);
 assert(idle.warm.every(x=>x.queued===1&&x.reads===1));assert.equal(idle.complete.queued,0);
 const ids=['gold1','gold2','gold3','hp0','hp1','hp2','hp3','mp','anti','spd','spd0'];
 let parity=0,warmReads=0,coldReads=0,cold=[],warm=[];
 // warmed from clean candidate state above, test first visible drop at real scale and day.
 for(const id of ids){const a=await drop(pages[0],id,2,0),b=await drop(pages[1],id,2,0);assert.equal(a.hash,b.hash,id);coldReads+=a.coldReads;warmReads+=b.coldReads;cold.push(a.ms);warm.push(b.ms);parity++}
 assert.equal(warmReads,0);assert.equal(coldReads,11);
 for(const k of [1,1.7,2.8,3.2])for(const nk of [0,.25,.5,.75,1])for(const id of ids){
   let a=await drop(pages[0],id,k,nk),b=await drop(pages[1],id,k,nk),c=await drop(pages[2],id,k,nk);assert.equal(a.hash,b.hash,id+' '+k+' '+nk);assert.equal(a.hash,c.hash,'off drop parity');parity++
 }
 // 220 cache keys were reached, 160 cap crossed; previously displayed hot key survives another insertion.
 const a=await drop(pages[1],'gold1',3.2,1),b=await drop(pages[1],'gold1',3.211,1),c=await drop(pages[1],'gold1',3.2,1);assert.equal(c.coldReads,0);assert.equal(c.hash,a.hash);
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({groundPixelExact:ground,groundOffExact:32,groundBaselineMs:summary(baseTimes),groundCandidateMs:summary(newTimes),dropPixelExact:parity,dropOffExact:220,firstCommonDrops:{coldReads,warmReads,baselineMs:summary(cold),candidateMs:summary(warm)},idle,cacheHotAfterInsertion:c.coldReads===0,errors},null,2));
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
