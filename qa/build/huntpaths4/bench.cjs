const fs=require('fs'),vm=require('vm'),read=f=>fs.readFileSync(f,'utf8'),ver=process.argv[2],html=read('qa/build/huntpaths'+ver[1]+'/game.txt'),lv=+(process.argv[3]||35)
let seed=+(process.argv[4]||123);const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const nop=()=>{},fake=new Proxy(function(){return fake},{get(t,k){if(k===Symbol.toPrimitive)return ()=>0;if(k===Symbol.iterator)return function*(){};if(k==='then')return;return fake}})
let els={},el=id=>els[id]??=new Proxy({style:{getPropertyValue:()=>"",setProperty:nop,removeProperty:nop},id,dataset:{},classList:fake,value:'',textContent:'',width:800,height:500,querySelector:el,querySelectorAll:q=>q=='button'?[fake,fake]:[],getContext:t=>t=='2d'?fake:null},{get:(o,k)=>k in o?o[k]:fake})
let storage={getItem:()=>null,setItem:nop,removeItem:nop},ctx={URL,URLSearchParams,performance,console,Math:Object.assign(Object.create(Math),{random:rand}),devicePixelRatio:1,innerWidth:800,innerHeight:500,localStorage:storage,sessionStorage:{...storage,getItem:k=>({'af-acct':'local','af-slot':'0'})[k]??null},navigator:{userAgent:'Chrome'},location:new URL('http://localhost/qa/play.html?srv=local&gfx=2&lv='+lv),Image:class{},Audio:class{},addEventListener:nop,removeEventListener:nop,matchMedia:()=>({matches:false,addEventListener:nop}),document:{documentElement:el('root'),body:el('body'),head:el('head'),getElementById:el,querySelector:el,querySelectorAll:q=>q=='button'?[fake,fake]:[],createElement:id=>el(id+rand()),addEventListener:nop,fonts:{ready:{then:nop}}},requestAnimationFrame:nop,setTimeout:nop,setInterval:nop,clearInterval:nop,clearTimeout:nop,BOOT:fake,QA_ERR:[],SONMAT_TEST:true,QA_BUILD:{id:'huntpaths'+ver[1]},QA_SRV:'local',QANET:{local:true,blocked:[]},getComputedStyle:()=>fake,fetch:async()=>({ok:false,text:async()=>''})}
ctx.CanvasRenderingContext2D=class{};ctx.HTMLCanvasElement=class{};ctx.screen={width:800,height:500}
ctx.SAFE=fake;ctx.TUT={ev:nop};ctx.__INT={on:false};ctx.MOBFX=fake;ctx.SPR=fake;ctx.HERO=fake;ctx.history=fake
ctx.ui3On=()=>false;ctx.ResizeObserver=class{observe(){}};ctx.MutationObserver=ctx.ResizeObserver
ctx.window=ctx.self=global;for(let [k,v] of Object.entries(ctx))Object.defineProperty(global,k,{value:v,writable:true,configurable:true});ctx=global
const run=(s,f)=>vm.runInThisContext(s,{filename:f,timeout:120000})
for(let f of ['fieldfx/flora','world/sbridge','world/lanes','world/newtown','world/solbig','world/homes','world/huntboard','world/props','world/firenest','world/stairs','world/daynight','mobmove','mobsize','guard/guards','shop/inworld'])run(read((f=='world/huntboard'?'qa/build/huntpaths'+ver[1]+'/':'./')+f+'.js'),f)
let scripts=Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g),m=>m[1])
let core=scripts.find(s=>s.length>1200000)
if(process.env.BASELINE653){
 const raw=read(process.env.BASELINE653)
 const gitHash=require('crypto').createHash('sha1').update('blob '+Buffer.byteLength(raw)+'\0').update(raw).digest('hex')
 if(process.env.CAP39){if(gitHash!=='cf8d73053637bbf2a079a976fbfd185bbe20251a')throw Error('wrong launch trial');QA_BUILD.id='huntlaunch39'}else if(gitHash!=='d1470fa3ebf692adb193159d21079238f343b511')throw Error('wrong 653 input')
 core=Array.from(raw.matchAll(/<script>([\s\S]*?)<\/script>/g),m=>m[1]).find(s=>s.length>1200000).replace('const R=rng(20261213);','let cgRand=rng(20261213);const R=()=>cgRand();')
}
run(core.replace("buildMini();buildMiniDun();addEventListener", "addEventListener").replace("addEventListener('pagehide',()=>{try{if(started)sessionStorage","started=true;window.__qa=s=>eval(s);addEventListener('pagehide',()=>{try{if(started)sessionStorage"),'game')
let panel=read('qa/panel.js').split('\n')
run(panel.slice(3,39).join('\n')+'\n'+panel[73]+';window.QA={G,clear}})()','panel')
let test=scripts.find(s=>s.includes('COMMONGEAR LIVE QA'))
if(process.env.CAP39)test=test.replaceAll('huntpaths4','huntlaunch39');
if(process.env.BASELINE653)test=test.replace('const layout=H.install();','const layout={base:653};').replace('atkCdP,staffSP,spW,baseAtk,commonBoltDice,spellBonus,mpTickMax,mageRecoveryStep,','spW:()=>null,')
let next=null;global.setTimeout=(fn,ms)=>{if(ms===100&&String(fn).includes("caseIndex"))next=fn};

const types=['sgolem','bscorp','rgolem','cgolem','mgolem','igolem']
const list=process.env.TARGETS?process.env.TARGETS.split(','):types
if(!list.every(t=>types.includes(t))) throw Error('unknown target')
global.centerStep=!!process.env.CENTER;const night=process.env.NIGHT==='1'
global.series=list.flatMap(t=>['elf','mage'].flatMap(c=>[0,3].map(e=>[c,e,lv,t,'R6','full',Number(process.env.SEED||20261228),'base',5.4,night])))
test=test.replace(/  plan=.*;/,'  plan=series;')
if(process.env.MOVE){
 // Model a player clicking a clear retreat point. No teleports, attack or speed changes.
 test=test.replace("else if(r.t-r.spawnAt>125)",`else if(r.t-r.spawnAt>170)`).replace("else if(r.cls==='mage'){if(P.mp>=3",`
    else if(retreat(r,m)){}
    else if(r.cls==='mage'){if(P.mp>=3`).replace('function tick(dt)',`
 function retreat(r,m){
  const d=G.dist(P,m)
  if(r.walk&&r.t<r.walk.until&&G.dist(P,r.walk)>.25&&d<5.6){G.stop();P.mv={x:r.walk.x,y:r.walk.y};return true}
  r.walk=null
  if(d>1.9||r.t<(r.check||0))return false
  r.check=r.t+3.5
  const a=Math.atan2(P.y-m.y,P.x-m.x)
  let best=null
  for(const turn of [0,.7,-.7,1.35,-1.35,...(window.centerStep?[1.85,-1.85]:[])]){
   const x=P.x+4.6*Math.cos(a+turn),y=P.y+4.6*Math.sin(a+turn)
   if(Math.hypot(x-m.hx,y-m.hy)>9||!G.free(x,y,.45,false)||!I.los(P.x,P.y,x,y)||!I.los(m.x,m.y,x,y))continue
   if(G.mobs.some(z=>z!==m&&!z.pk&&!z.dead&&!z.t.guard&&Math.hypot(x-z.x,y-z.y)<(z.t.aggro||5)+.8))continue
   if(!window.centerStep){best={x,y,until:r.t+2.4};break}const score=Math.hypot(x-arena.x,y-arena.y)+Math.abs(turn)*1.1; if(!best||score<best.score)best={x,y,score,until:r.t+2.4}
  }
  if(!best)return false
  r.walk=best;r.steps=(r.steps||0)+1;G.stop();P.mv={x:best.x,y:best.y};return true
 }
 function tick(dt)`).replace('gear:r.grade','retreats:r.steps||0,gear:r.grade')
}
if(process.env.SITE){
 const spots=process.env.BASELINE653?{sgolem:[622.5,606.5],igolem:[627.5,417.5]}:ver==='r4'?{sgolem:[630.5,532.5],igolem:[642.5,550.5]}:{sgolem:[641.5,644.5],mgolem:[645.5,390.5],igolem:[641.5,472.5]}
 const type=process.env.SITE
 if(!spots[type])throw Error('site')
 global.site={x:spots[type][0],y:spots[type][1]}
 global.series=series.filter(s=>s[3]===type)
 // Restore residents on each condition boundary. Never reposition a live target during combat.
 let residents,initial
 global.resetSite=()=>{__qa('setLayer(0)');if(!residents){residents=QA.G.mobs.filter(m=>m.lay===2);initial=residents.map(m=>({...m}))}residents.forEach((m,i)=>{for(const k of Object.keys(m))delete m[k];Object.assign(m,initial[i])})}
 test=test.replace(/function spawn\(r\)[\s\S]*?function finish/,`function spawn(r){
 const live=G.mobs.filter(m=>m.type===r.type&&!m.dead&&!m.pk&&Math.hypot(m.hx-arena.x,m.hy-arena.y)<15&&G.dist(P,m)<13.5&&I.los(P.x,P.y,m.x,m.y))
 live.sort((a,b)=>G.dist(P,a)-G.dist(P,b))
 if(!live.length){P.mv={x:arena.x,y:arena.y};r.maxWait+=.05;return}
 const m=live[0];r.m=m;r.spawnAt=r.t;r.phase='fight';G.target=m;G.hold(m)
 if(!r.firstMob)r.firstMob={type:m.type,hp:m.hp,maxHP:m.t.hp,lv:m.t.lv,def:m.t.def,xp:m.t.xp,night:!!DAYNIGHT.night}
 }
 function finish`).replaceAll('G.place(arena.x,arena.y)','G.place(arena.x,arena.y,2)').replace('arena=G.arena(7)','arena=site').replace('if(G.mobs.some(m=>!m.qa','if(G.mobs.some(m=>m!==r.m&&!m.qa').replace('gear:r.grade','site,wait:r.maxWait,gear:r.grade').replace('Q.clear();G.place(arena.x','Q.clear();resetSite();G.place(arena.x')
}
run(test.replace(/const boot=setInterval.*?250\);/,'install();').replace(/const stepBatch=.*\n/,'const stepBatch=()=>{};\n'),'test')

const data=()=>JSON.parse(el('#cgResult').textContent)
let board=HUNTBOARD.area('tower2'),layout=data().layout
console.log(layout,board);if(!process.env.BASELINE653&&ver==='r4'&&QA.G.mobs.filter(m=>m.huntPath==='iron').length!==2)throw Error('layout failure '+el('#cgResult').textContent.slice(0,640));

const audit=__qa(`(()=>{setLayer(2);const out=mobs.filter(m=>!m.pk&&!m.t.boss&&!m.t.guard&&towF(m.hx,m.hy)===2).map(m=>[m.type,m.hx,m.hy,UNDEAD.has(m.type)]);setLayer(0);return out})()`)
console.log(audit.length)
el('#cgStart').onclick()
// Synthetic single-target arena only. Field trials retain all residents of layer 2.
if(!process.env.FULL){const {mobs}=QA.G;for(let i=mobs.length-1;i>=0;i--)if(!mobs[i].qa&&(!process.env.SITE||mobs[i].lay!==2))mobs.splice(i,1)}
let update=__qa('update'),n=0
for(let i=0;i<500000;i++){
 update(.05)
 if((next||i%200===0)&&data().results.length>n){
 let d=data(),a=d.results.at(-1);n++;console.log(n,a.mob,a.class,a.enh,a.nightAtStart,a.result,a.kills,a.gameSeconds,a.netGold,a.gear.mp)
 fs.writeFileSync((process.argv[5]||'repeat')+'.json',JSON.stringify({board,audit,layout,results:d.results},null,1))
 if(!next)break
 let cb=next;next=null;cb()
 }}
