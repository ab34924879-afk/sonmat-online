const fs=require('fs'),vm=require('vm'),read=f=>fs.readFileSync(f,'utf8'),ver='r2',lv=39
let seed=+(process.argv[3]||123);const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const nop=()=>{},fake=new Proxy(function(){return fake},{get(t,k){if(k===Symbol.toPrimitive)return ()=>0;if(k===Symbol.iterator)return function*(){};if(k==='then')return;return fake}})
let els={},el=id=>els[id]??=new Proxy({style:{getPropertyValue:()=>"",setProperty:nop,removeProperty:nop},id,dataset:{},classList:fake,value:'',textContent:'',width:800,height:500,querySelector:el,querySelectorAll:q=>q=='button'?[fake,fake]:[],getContext:t=>t=='2d'?fake:null},{get:(o,k)=>k in o?o[k]:fake})
let storage={getItem:()=>null,setItem:nop,removeItem:nop},ctx={URL,URLSearchParams,performance,console,Math:Object.assign(Object.create(Math),{random:rand}),devicePixelRatio:1,innerWidth:800,innerHeight:500,localStorage:storage,sessionStorage:{...storage,getItem:k=>({'af-acct':'local','af-slot':'0'})[k]??null},navigator:{userAgent:'Android Chrome'},location:new URL('http://localhost/qa/play.html?srv=local&gfx=2&lv='+lv),Image:class{},Audio:class{},addEventListener:nop,removeEventListener:nop,matchMedia:()=>({matches:false,addEventListener:nop}),document:{documentElement:el('root'),body:el('body'),head:el('head'),getElementById:el,querySelector:el,querySelectorAll:q=>q=='button'?[fake,fake]:[],createElement:id=>el(id+rand()),addEventListener:nop,fonts:{ready:{then:nop}}},requestAnimationFrame:nop,setTimeout:nop,setInterval:nop,clearInterval:nop,clearTimeout:nop,BOOT:fake,QA_ERR:[],SONMAT_TEST:true,QA_BUILD:{id:'huntpaths'+ver[1]},QA_SRV:'local',QANET:{local:true,blocked:[]},getComputedStyle:()=>fake,fetch:async()=>({ok:false,text:async()=>''})}
ctx.CanvasRenderingContext2D=class{};ctx.HTMLCanvasElement=class{};ctx.screen={width:800,height:500}
ctx.SAFE=fake;ctx.TUT={ev:nop};ctx.__INT={on:false};ctx.MOBFX=fake;ctx.SPR=fake;ctx.HERO=fake;ctx.history=fake
ctx.ui3On=()=>false;ctx.ResizeObserver=class{observe(){}};ctx.MutationObserver=ctx.ResizeObserver
ctx.window=ctx.self=global;for(let [k,v] of Object.entries(ctx))Object.defineProperty(global,k,{value:v,writable:true,configurable:true});ctx=global
const run=(s,f)=>vm.runInThisContext(s,{filename:f,timeout:120000})
for(let f of ['fieldfx/flora','world/sbridge','world/lanes','world/newtown','world/solbig','world/homes','world/huntboard','world/props','world/firenest','world/stairs','world/daynight','mobmove','mobsize','guard/guards','shop/inworld'])run(read(('./')+f+'.js'),f)
let core;
const baseline=process.argv.includes('--r5')
const raw=read(baseline?"crypt-r5-stairs-r2.html":"crypt-r11-stairs-r2.html")
core=Array.from(raw.matchAll(/<script>([\s\S]*?)<\/script>/g),m=>m[1]).find(s=>s.length>1200000).replace('const R=rng(20261213);','let cgRand=rng(20261213);const R=()=>cgRand();')
global.DOMMatrix=global.Path2D=fake;
global.Image=class{set src(v){this.width=v.includes("rock.webp")?477:768;this.height=this.width===477?80:v.includes("masonry")?512:768;(global.queue??=[]).push(this.onload?.bind(this))}};
run(read(baseline?'art/crypt659r5/crypt.js':'art/crypt659r11/crypt.js'),'crypt.js');global.queue.shift()();if(!baseline){global.queue.shift()();global.queue.shift()();}
if(process.argv.includes('--old-key'))core=core.replace('kd=k<0?k+524288:k','kd=k');
global.SHARPON=true;global.starts=[];core=core.replace("function gStart(cx,cy,y=P.y){","$&starts.push(gKey(cx,cy,y));").replace("{const w=CLP&&CLARITY.ground","return;{const w=CLP&&CLARITY.ground");
run(core.replace("buildMini();buildMiniDun();addEventListener", "addEventListener").replace("addEventListener('pagehide',()=>{try{if(started)sessionStorage","started=true;window.__qa=s=>eval(s);addEventListener('pagehide',()=>{try{if(started)sessionStorage"),'game')
__qa("setLayer(1);P.x=167.5;P.y=551.5;P.vx=P.vy=0;GINIT=1;GS=1.2")
const assert=require('node:assert/strict')
assert(raw.includes('crypt659r11/crypt.js?v=65911'))
const digest=value=>require('node:crypto').createHash('sha256').update(JSON.stringify(value)).digest('hex')
console.log("terrain",digest(__qa('[[...T],[...O],[...DUN],HW,HH,OX,N]')))
const spawn=__qa('mobs.map(m=>[m.type,m.x,m.y,m.hx,m.hy,m.lay])')
console.log("spawn",spawn.length,digest(spawn))
const base=global.STAIRS
const capture=__qa(`()=>{
 const stairs=DPORT.slice(1,4),samples=[]
 for(const p of stairs)for(let i=-50;i<=50;i++)for(let j=-50;j<=50;j++){
  const a=p.x+i/25,b=p.y+j/25
  samples.push([solid(a,b),free(a,b,.22,false),USTAIR.hit(a,b,.22),USTAIR.z(a,b),
   USTAIR.at(p.x,p.y,.1)?USTAIR.in(a,b,p):Math.hypot(a-p.x,b-p.y)<.7,los(p.x,p.y,a,b)])
 }
 return {stairs:stairs.map(({x,y,tx,ty,fl,lay})=>({x,y,tx,ty,fl,lay})),samples}
}`)
const before=capture()
global.Image=class{set src(v){this.url=v;this.naturalWidth=576;this.naturalHeight=636;this.onload()}}
run(read('art/crypt659r5/stairs.js'),'stairs1.js')
assert.notEqual(global.STAIRS,base)
assert.equal(global.STAIRS.UP,base.UP)
const after=capture()
assert.deepEqual(after,before);console.log("collision",digest(after))
console.log('Matching stair samples',before.samples.length,JSON.stringify(before.stairs))
let forwarded=0
base.draw=()=>++forwarded
global.STAIRS.draw(fake,31,1,0,0,0,[],{plain:true})
for(const t of [2,3,4])for(const o of [31,32])global.STAIRS.draw(fake,o,t,0,0,0,[],{})
assert.equal(forwarded,7)
console.log('Surface and 6 other-theme calls forwarded')
const calls=[],canvas={drawImage(im,...args){calls.push([im.url,...args])}}
const layer=[]
assert(STAIRS.downLayers(layer,0,0,0))
assert.deepEqual(layer.map(x=>x.d),[-4,-1.78,.12])
for(const item of layer)item.f(canvas)
STAIRS.draw(canvas,32,1,0,0,0,[],{})
STAIRS.rail(canvas,1,0,0,0)
assert.deepEqual(calls,[31,'left','right',32,'rail'].map(id=>['art/crypt659r5/'+id+'.webp?v=2',-96,-159,192,212]))
console.log('Five stair layers and depth order OK')
