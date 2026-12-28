const fs=require('fs'),vm=require('vm'),read=f=>fs.readFileSync(f,'utf8'),ver='r2',lv=39
let seed=+(process.argv[3]||123);const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const nop=()=>{},fake=new Proxy(function(){return fake},{get(t,k){if(k===Symbol.toPrimitive)return ()=>0;if(k===Symbol.iterator)return function*(){};if(k==='then')return;return fake}})
let els={},el=id=>els[id]??=new Proxy({style:{getPropertyValue:()=>"",setProperty:nop,removeProperty:nop},id,dataset:{},classList:fake,value:'',textContent:'',width:800,height:500,querySelector:el,querySelectorAll:q=>q=='button'?[fake,fake]:[],getContext:t=>t=='2d'?fake:null},{get:(o,k)=>k in o?o[k]:fake})
let storage={getItem:()=>null,setItem:nop,removeItem:nop},ctx={URL,URLSearchParams,performance,console,Math:Object.assign(Object.create(Math),{random:rand}),devicePixelRatio:1,innerWidth:800,innerHeight:500,localStorage:storage,sessionStorage:{...storage,getItem:k=>({'af-acct':'local','af-slot':'0'})[k]??null},navigator:{userAgent:'Android Chrome'},location:new URL('http://localhost/qa/play.html?b1='+Number(process.argv.includes('--b1'))+'&srv=local&gfx=2&lv='+lv),Image:class{},Audio:class{},addEventListener:nop,removeEventListener:nop,matchMedia:()=>({matches:false,addEventListener:nop}),document:{documentElement:el('root'),body:el('body'),head:el('head'),getElementById:el,querySelector:el,querySelectorAll:q=>q=='button'?[fake,fake]:[],createElement:id=>el(id+rand()),addEventListener:nop,fonts:{ready:{then:nop}}},requestAnimationFrame:nop,setTimeout:nop,setInterval:nop,clearInterval:nop,clearTimeout:nop,BOOT:fake,QA_ERR:[],SONMAT_TEST:true,QA_BUILD:{id:'huntpaths'+ver[1]},QA_SRV:'local',QANET:{local:true,blocked:[]},getComputedStyle:()=>fake,fetch:async()=>({ok:false,text:async()=>''})}
ctx.CanvasRenderingContext2D=class{};ctx.HTMLCanvasElement=class{};ctx.screen={width:800,height:500}
ctx.SAFE=fake;ctx.TUT={ev:nop};ctx.__INT={on:false};ctx.MOBFX=fake;ctx.SPR=fake;ctx.HERO=fake;ctx.history=fake
ctx.ui3On=()=>false;ctx.ResizeObserver=class{observe(){}};ctx.MutationObserver=ctx.ResizeObserver
ctx.window=ctx.self=global;for(let [k,v] of Object.entries(ctx))Object.defineProperty(global,k,{value:v,writable:true,configurable:true});ctx=global
const run=(s,f)=>vm.runInThisContext(s,{filename:f,timeout:120000})
for(let f of ['fieldfx/flora','world/sbridge','world/lanes','world/newtown','world/solbig','world/homes','world/huntboard','world/props','world/firenest','world/stairs','world/daynight','mobmove','mobsize','guard/guards','shop/inworld'])run(read(('./')+f+'.js'),f)
let core;
const raw=read("crypt-r11-stairs-r2.html")
core=Array.from(raw.matchAll(/<script>([\s\S]*?)<\/script>/g),m=>m[1]).find(s=>s.length>1200000).replace('const R=rng(20261213);','let cgRand=rng(20261213);const R=()=>cgRand();')
global.DOMMatrix=global.Path2D=fake;
global.Image=class{set src(v){this.width=v.includes("rock.webp")?477:768;this.height=this.width===477?80:v.includes("masonry")?512:768;(global.queue??=[]).push(this.onload?.bind(this))}};
run(read('art/crypt659r11/crypt.js'),'crypt.js');global.queue.shift()();global.queue.shift()();global.queue.shift()();
if(process.argv.includes('--old-key'))core=core.replace('kd=k<0?k+524288:k','kd=k');
global.SHARPON=true;global.starts=[];core=core.replace("function gStart(cx,cy,y=P.y){","$&starts.push(gKey(cx,cy,y));").replace("{const w=CLP&&CLARITY.ground","return;{const w=CLP&&CLARITY.ground");
run(core.replace("buildMini();buildMiniDun();addEventListener", "addEventListener").replace("addEventListener('pagehide',()=>{try{if(started)sessionStorage","started=true;window.__qa=s=>eval(s);addEventListener('pagehide',()=>{try{if(started)sessionStorage"),'game')
__qa("setLayer(1);P.x=Crypt659.first?165.5:167.5;P.y=Crypt659.first?506.5:551.5;P.vx=P.vy=0;GINIT=1;GS=1.2")
if(process.argv.includes('--export'))fs.writeFileSync('terrain.json',JSON.stringify(__qa('({T:[...T],O:[...O],DUN:[...DUN],HW,HH,OX,N,CAVE,RUIN,start:176*WSC})')))
for(const [w,h] of [[360,800],[412,915],[844,390]]){
 starts.length=0
 __qa('W='+w+';H='+h+';GCK.clear();GPRE=GJOB=null;gJump=1;camFX=null')
 for(let i=1;i<=6000;i++){__qa('drawZ')();if([500,3000,5500,6000].includes(i))console.log(w,i,starts.length,new Set(starts).size,__qa('[ZM,GS,GLIM(),GPRE?.keys.size]'))}

 if(!process.argv.includes('--old-key')&&(starts.length!==new Set(starts).size||!starts.some(x=>Crypt659.first?x>=262144:x<0)||__qa('!!GJOB')))throw Error('cache failed')
}
