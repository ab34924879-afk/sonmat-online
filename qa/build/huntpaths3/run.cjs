const fs=require('fs'),vm=require('vm'),read=f=>fs.readFileSync(f,'utf8'),ver=process.argv[2],html=read(ver==='r3'?'qa/build/huntpaths3/game.txt':'qa/build/huntpaths2/game.txt'),lv=+(process.argv[3]||35)
let seed=+(process.argv[4]||123);const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const nop=()=>{},fake=new Proxy(function(){return fake},{get(t,k){if(k===Symbol.toPrimitive)return ()=>0;if(k===Symbol.iterator)return function*(){};if(k==='then')return;return fake}})
let els={},el=id=>els[id]??=new Proxy({style:{getPropertyValue:()=>"",setProperty:nop,removeProperty:nop},id,dataset:{},classList:fake,value:'',textContent:'',width:800,height:500,querySelector:el,querySelectorAll:q=>q=='button'?[fake,fake]:[],getContext:t=>t=='2d'?fake:null},{get:(o,k)=>k in o?o[k]:fake})
let storage={getItem:()=>null,setItem:nop,removeItem:nop},ctx={URL,URLSearchParams,performance,console,Math:Object.assign(Object.create(Math),{random:rand}),devicePixelRatio:1,innerWidth:800,innerHeight:500,localStorage:storage,sessionStorage:{...storage,getItem:k=>({'af-acct':'local','af-slot':'0'})[k]??null},navigator:{userAgent:'Chrome'},location:new URL('http://localhost/qa/play.html?srv=local&gfx=2&lv='+lv),Image:class{},Audio:class{},addEventListener:nop,removeEventListener:nop,matchMedia:()=>({matches:false,addEventListener:nop}),document:{documentElement:el('root'),body:el('body'),head:el('head'),getElementById:el,querySelector:el,querySelectorAll:q=>q=='button'?[fake,fake]:[],createElement:id=>el(id+rand()),addEventListener:nop,fonts:{ready:{then:nop}}},requestAnimationFrame:nop,setTimeout:nop,setInterval:nop,clearInterval:nop,clearTimeout:nop,BOOT:fake,QA_ERR:[],SONMAT_TEST:true,QA_BUILD:{id:'huntpaths'+ver[1]},QA_SRV:'local',QANET:{local:true,blocked:[]},getComputedStyle:()=>fake,fetch:async()=>({ok:false,text:async()=>''})}
ctx.CanvasRenderingContext2D=class{};ctx.HTMLCanvasElement=class{};ctx.screen={width:800,height:500}
ctx.SAFE=fake;ctx.TUT={ev:nop};ctx.__INT={on:false};ctx.MOBFX=fake;ctx.SPR=fake;ctx.HERO=fake;ctx.history=fake
ctx.ui3On=()=>false;ctx.ResizeObserver=class{observe(){}};ctx.MutationObserver=ctx.ResizeObserver
ctx.window=ctx.self=global;for(let [k,v] of Object.entries(ctx))Object.defineProperty(global,k,{value:v,writable:true,configurable:true});ctx=global
const run=(s,f)=>vm.runInThisContext(s,{filename:f,timeout:120000})
for(let f of ['fieldfx/flora','world/sbridge','world/lanes','world/newtown','world/solbig','world/homes','world/huntboard','world/props','world/firenest','world/stairs','world/daynight','mobmove','mobsize','guard/guards','shop/inworld'])run(read((ver=='r3'&&f=='world/huntboard'?'qa/build/huntpaths3/':'./')+f+'.js'),f)
let scripts=Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g),m=>m[1])
let core=scripts.find(s=>s.length>1200000)
run(core.replace("buildMini();buildMiniDun();addEventListener", "addEventListener").replace("addEventListener('pagehide',()=>{try{if(started)sessionStorage","started=true;window.__qa=s=>eval(s);addEventListener('pagehide',()=>{try{if(started)sessionStorage"),'game')
let panel=read('qa/panel.js').split('\n')
run(panel.slice(3,39).join('\n')+'\n'+panel[73]+';window.QA={G,clear}})()','panel')
let test=scripts.find(s=>s.includes('COMMONGEAR LIVE QA'))
let next=null;global.setTimeout=(fn,ms)=>{if(ms===100&&String(fn).includes("caseIndex"))next=fn};
if(ver=="r2")test=test.replace("mpot:20,anti:20","mpot:200,anti:200").replace("mode==='late'?100:100","600").replace("DAYNIGHT.set(1800)","DAYNIGHT.set(caseIndex%2?5400:1800)").replace(/  plan=.*;/,"  plan=['gate','hall','mgolem'].flatMap(t=>C.flatMap(c=>[0,1].map(n=>[c,3,lvOverride,t,'R6','full',S,'base',dist])));");global.lvOverride=lv;
if(process.env.FIELD){
 test=test.replace(/function spawn\(r\)[\s\S]*?function finish/, `function spawn(r){
 const live=G.mobs.filter(m=>m.huntPath==='gate'&&!m.dead&&!m.pk&&I.los(P.x,P.y,m.x,m.y))
 live.sort((a,b)=>Number(b.aggro)-Number(a.aggro)||G.dist(P,a)-G.dist(P,b))
 if(!live.length){P.mv={x:arena.x,y:arena.y};r.maxWait+=.05;return}
 const m=live[0];r.m=m;r.spawnAt=r.t;r.phase='fight';G.target=m;G.hold(m)
 if(!r.firstMob)r.firstMob={type:m.type,hp:m.hp,maxHP:m.t.hp,lv:m.t.lv,def:m.t.def,xp:m.t.xp,night:!!DAYNIGHT.night}
 }
 function finish`).replaceAll('G.place(arena.x,arena.y)','G.place(arena.x,arena.y,2)').replace('arena=G.arena(7)','arena=H.getArea("gate")').replace('if(G.mobs.some(m=>!m.qa','r.peak=Math.max(r.peak||0,G.mobs.filter(m=>m.huntPath&&!m.dead&&m.aggro).length);if(G.mobs.some(m=>!m.huntPath&&!m.qa').replace('gear:r.grade','peak:r.peak,wait:r.maxWait,gear:r.grade').replace('G.place(P.x,P.y,0)','G.place(P.x,P.y,2)').replace('Q.clear();G.place(arena.x','Q.clear();resetField();G.place(arena.x')
 let pop=QA.G.mobs.filter(m=>m.huntPath),snap=pop.map(m=>({...m}))
 global.resetField=()=>pop.forEach((m,i)=>{for(let k of Object.keys(m))delete m[k];Object.assign(m,snap[i])})
 test=test.replace('G.place(P.x,P.y,2)','G.place(P.x,P.y,0)').replace('resetField();G.place(arena.x','__qa("setLayer(0)");resetField();G.place(arena.x')
}
run(test.replace(/const boot=setInterval.*?250\);/,'install();').replace(/const stepBatch=.*\n/,'const stepBatch=()=>{};\n'),'test')

const data=()=>JSON.parse(el('#cgResult').textContent)
let board=HUNTBOARD.area('tower2'),layout=data().layout
console.log(layout,board)
const audit=__qa(`(()=>{const group=()=>mobs.filter(m=>m.huntPath),xy=()=>JSON.stringify(group().map(m=>[m.hx,m.hy,m.x,m.y])),before=xy();for(let i=0;i<5;i++){setLayer(2);setLayer(0)}setLayer(2);DAYNIGHT.set(5400);const night=group().map(m=>nightUD(m)),other=mobs.filter(m=>m.lay===2&&!m.pk&&!m.huntPath&&zoneOf(m.hx,m.hy).includes(' / ')).map(m=>m.type);setLayer(0);return {stable:xy()===before,night,other,skills:MSK.gtroll}})()`)
console.log(audit)
el('#cgStart').onclick()
if(!process.env.FULL){let {mobs,P}=QA.G;for(let i=mobs.length-1;i>=0;i--){const m=mobs[i];if(!m.qa&&!m.t.guard&&!m.dead&&m.st==="idle"&&(m.pk||Math.hypot(m.x-P.x,m.y-P.y)>135))mobs.splice(i,1)}}
let update=__qa('update'),n=0
for(let i=0;i<400000;i++){
 update(.05)
 if((next||i%200===0)&&data().results.length>n){
 let d=data(),a=d.results.at(-1);n++;console.log(n,a.class,a.enh,a.nightAtStart,a.result,a.kills,a.gameSeconds,a.netGold,a.gear.mp)
 fs.writeFileSync((process.argv[5]||'repeat')+'.json',JSON.stringify({board,audit,layout,results:d.results},null,1))
 if(!next)break
 let cb=next;next=null;cb()
 }}
