/* Offline native Canvas module probe; requires @napi-rs/canvas. No browser/GPU/FPS claims.
   Fixture root: src/ and work/ modules, art/drops/{meta3.js,drops3.webp}, tex/gd_*.jpg.
   All files from pinned commit except work/ candidate. */
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),{createCanvas,Image,loadImage}=require('@napi-rs/canvas'),{performance}=require('perf_hooks'),{createHash}=require('crypto');
const hash=b=>createHash('sha256').update(b).digest('hex'),summary=a=>{const b=a.slice().sort((a,b)=>a-b);return {n:b.length,median:+b[Math.floor(b.length*.5)].toFixed(3),p95:+b[Math.min(b.length-1,Math.ceil(b.length*.95)-1)].toFixed(3),max:+b.at(-1).toFixed(3)}};
function make(dir,on){
 let reads=0,now=1000,calls=[],errors=[];
 const canvas=()=>{let c=createCanvas(1,1);const f=c.getContext.bind(c);let g=null;c.getContext=(...args)=>{if(!g){g=f(...args);const read=g.getImageData.bind(g);g.getImageData=(...args)=>{reads++;return read(...args)}}return g};return c};
 const ctx={document:{createElement:canvas,hidden:false},location:{search:on?'?stallground=1&stalldrop=1':''},localStorage:{getItem:()=>null,setItem(){}},Image:class extends Image{set src(s){try{super.src=fs.readFileSync(s.split('?')[0]);this.onload?.()}catch(e){errors.push(String(e));this.onerror?.()}}},performance:{now:()=>now},requestIdleCallback:f=>calls.push(f),navigator:{scheduling:{isInputPending:()=>false}},DAYNIGHT:{k:0},console};
 ctx.window=ctx;vm.createContext(ctx);for(const f of [dir+'/world/clarity.js','art/drops/meta3.js',dir+'/fieldfx/drop3.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx,{filename:f});ctx.CLARITY.hard=true;
 return {ctx,canvas,calls,errors,reads:()=>reads,next:()=>now+=130};
}
(async()=>{
 let a=make('src',false),b=make('work',true),off=make('work',false);
 const imgs={};for(const name of ['grass','dirt','sand','snow'])imgs[name]=await loadImage('tex/gd_'+name+'.jpg');
 function ground(x,name,n,fine){const im=imgs[name],s=x.canvas();s.width=s.height=im.width;s.getContext('2d').drawImage(im,0,0);x.ctx.CLARITY.TH.fine=fine;let t=performance.now(),o=x.ctx.CLARITY.tex(s,n/1.5,null),ms=performance.now()-t;return {hash:hash(o.getContext('2d').getImageData(0,0,o.width,o.height).data),ms}}
 let exact=0,at=[],bt=[];
 for(let rep=0;rep<4;rep++)for(const name of Object.keys(imgs))for(const n of [64,160,320,512])for(const fine of [0,.15]){
   let x,y;if(rep%2){y=ground(b,name,n,fine);x=ground(a,name,n,fine)}else{x=ground(a,name,n,fine);y=ground(b,name,n,fine)}
   assert.equal(x.hash,y.hash,name+' '+n+' '+fine);exact++;if(rep>0){at.push(x.ms);bt.push(y.ms)}if(rep===0)assert.equal(ground(off,name,n,fine).hash,x.hash)
 }
 const ids=['gold1','gold2','gold3','hp0','hp1','hp2','hp3','mp','anti','spd','spd0'];
 function drop(x,id,k,nk){let d={...{gold1:{k:'gold',n:1},gold2:{k:'gold',n:50},gold3:{k:'gold',n:500},hp0:{k:'pot',g:0},hp1:{k:'pot',g:1},hp2:{k:'pot',g:2},hp3:{k:'pot',g:3},mp:{k:'mpot'},anti:{k:'anti'},spd:{k:'spot'},spd0:{k:'spot0'}}[id],x:0,y:0,t:1,p3:{sx:0,sy:0,ph:0,sp:1,done:true}};
  const s=x.canvas();s.width=s.height=160;let g=s.getContext('2d');g.setTransform(k,0,0,k,80,80);x.ctx.DAYNIGHT.k=nk;const before=x.reads(),t=performance.now();assert(x.ctx.DROP3.draw(g,d,0,0,[d],{iso:(x,y)=>[x,y],ok:()=>true}));const ms=performance.now()-t,r=x.reads()-before;return {hash:hash(g.getImageData(0,0,160,160).data),ms,r}}
 function flush(one,remain=20){let n=one.calls.length,pre=one.reads(),t=performance.now();while(one.calls.length)one.calls.shift()({timeRemaining:()=>remain});return {n,read:one.reads()-pre,ms:+(performance.now()-t).toFixed(3)}}
 function warm(k,ok,remain=20){b.ctx.DROP3.warm(k,ok);let r=flush(b,remain);b.next();return r}
 assert(!off.ctx.DROP3.warm);
 const busy=warm(2,false),short=warm(2,true,2);assert.equal(busy.n,0);assert.equal(short.read,0);
 b.ctx.DROP3.warm(2,true);b.ctx.DROP3.warm(2,false);const cancel=flush(b);assert.equal(cancel.read,0);b.next();
 b.ctx.DROP3.warm(2,true);b.ctx.DROP3.warm(2.5,true);const resize=flush(b);assert.equal(resize.read,0);b.next();
 b.ctx.DROP3.warm(2,true);b.ctx.document.hidden=true;const hidden=flush(b);assert.equal(hidden.read,0);b.ctx.document.hidden=false;b.next();
 b.ctx.DROP3.warm(2,true);b.ctx.navigator.scheduling.isInputPending=()=>true;const input=flush(b);assert.equal(input.read,0);b.ctx.navigator.scheduling.isInputPending=()=>false;b.next();
 let jobs=[];for(let i=0;i<11;i++){let r=warm(2,true);assert.equal(r.n,1);assert.equal(r.read,1);jobs.push(r)}
 assert.equal(warm(2,true).n,0);
 let count=0,ct=[],wt=[],coldReads=0,warmReads=0;
 for(const id of ids){let x=drop(a,id,2,0),y=drop(b,id,2,0);assert.equal(x.hash,y.hash,id);coldReads+=x.r;warmReads+=y.r;ct.push(x.ms);wt.push(y.ms);count++}
 assert.equal(coldReads,11);assert.equal(warmReads,0);
 for(const k of [1,1.7,2.8,3.2])for(const nk of [0,.25,.5,.75,1])for(const id of ids){let x=drop(a,id,k,nk),y=drop(b,id,k,nk),z=drop(off,id,k,nk);assert.equal(x.hash,y.hash,id+' '+k+' '+nk);assert.equal(x.hash,z.hash);count++}
 const hot=drop(b,'gold1',3.2,1);drop(b,'gold1',3.211,1);const after=drop(b,'gold1',3.2,1);assert.equal(after.r,0);assert.equal(hot.hash,after.hash);assert.deepEqual([...a.errors,...b.errors,...off.errors],[]);
 console.log(JSON.stringify({environment:'Node @napi-rs/canvas software; not Chromium or GPU',groundPixelExact:exact,groundOffExact:32,groundBaselineMs:summary(at),groundCandidateMs:summary(bt),dropPixelExact:count,dropOffExact:220,firstCommonDrops:{coldReads,warmReads,baselineMs:summary(ct),candidateMs:summary(wt)},idle:{busy,short,cancel,resize,hidden,input,jobs,warmWorkMs:summary(jobs.map(j=>j.ms))},cacheHotAfterInsertion:true,errors:[]},null,2))
})().catch(e=>{console.error(e);process.exit(1)});
