const fs=require('fs'),vm=require('vm'),read=f=>fs.readFileSync(f,'utf8'),ver='r2',html=read('qa/build/huntpaths2/game.txt'),lv=39
let seed=+(process.argv[3]||123);const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const nop=()=>{},fake=new Proxy(function(){return fake},{get(t,k){if(k===Symbol.toPrimitive)return ()=>0;if(k===Symbol.iterator)return function*(){};if(k==='then')return;return fake}})
let els={},el=id=>els[id]??=new Proxy({style:{getPropertyValue:()=>"",setProperty:nop,removeProperty:nop},id,dataset:{},classList:fake,value:'',textContent:'',width:800,height:500,querySelector:el,querySelectorAll:q=>q=='button'?[fake,fake]:[],getContext:t=>t=='2d'?fake:null},{get:(o,k)=>k in o?o[k]:fake})
let storage={getItem:()=>null,setItem:nop,removeItem:nop},ctx={URL,URLSearchParams,performance,console,Math:Object.assign(Object.create(Math),{random:rand}),devicePixelRatio:1,innerWidth:800,innerHeight:500,localStorage:storage,sessionStorage:{...storage,getItem:k=>({'af-acct':'local','af-slot':'0'})[k]??null},navigator:{userAgent:'Chrome'},location:new URL('http://localhost/qa/play.html?srv=local&gfx=2&lv='+lv),Image:class{},Audio:class{},addEventListener:nop,removeEventListener:nop,matchMedia:()=>({matches:false,addEventListener:nop}),document:{documentElement:el('root'),body:el('body'),head:el('head'),getElementById:el,querySelector:el,querySelectorAll:q=>q=='button'?[fake,fake]:[],createElement:id=>el(id+rand()),addEventListener:nop,fonts:{ready:{then:nop}}},requestAnimationFrame:nop,setTimeout:nop,setInterval:nop,clearInterval:nop,clearTimeout:nop,BOOT:fake,QA_ERR:[],SONMAT_TEST:true,QA_BUILD:{id:'huntpaths'+ver[1]},QA_SRV:'local',QANET:{local:true,blocked:[]},getComputedStyle:()=>fake,fetch:async()=>({ok:false,text:async()=>''})}
ctx.CanvasRenderingContext2D=class{};ctx.HTMLCanvasElement=class{};ctx.screen={width:800,height:500}
ctx.SAFE=fake;ctx.TUT={ev:nop};ctx.__INT={on:false};ctx.MOBFX=fake;ctx.SPR=fake;ctx.HERO=fake;ctx.history=fake
ctx.ui3On=()=>false;ctx.ResizeObserver=class{observe(){}};ctx.MutationObserver=ctx.ResizeObserver
ctx.window=ctx.self=global;for(let [k,v] of Object.entries(ctx))Object.defineProperty(global,k,{value:v,writable:true,configurable:true});ctx=global
const run=(s,f)=>vm.runInThisContext(s,{filename:f,timeout:120000})
for(let f of ['fieldfx/flora','world/sbridge','world/lanes','world/newtown','world/solbig','world/homes','world/huntboard','world/props','world/firenest','world/stairs','world/daynight','mobmove','mobsize','guard/guards','shop/inworld'])run(read(('./')+f+'.js'),f)
let scripts=Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g),m=>m[1])
let core=scripts.find(s=>s.length>1200000)

// Use only QA controls from R2. World, actors, gear and combat come from build 657.
// No login, persistence, remote resources or deployment. Run from repo root.
const raw=read(process.env.GAME657||'index.html')
const sha=require('crypto').createHash('sha1').update('blob '+Buffer.byteLength(raw)+'\0').update(raw).digest('hex')
if(sha!=='a183d7d0361c9bb56fa7e9441211b66c5372ecfd')throw Error('Expected build 657 original')
core=Array.from(raw.matchAll(/<script>([\s\S]*?)<\/script>/g),m=>m[1]).find(s=>s.length>1200000).replace('const R=rng(20261213);','let cgRand=rng(20261213);const R=()=>cgRand();')
// Hypothetical capstone only: final damage of a direct hit on the two allowed tower families.
// The control and candidate use identical seeds. No editing the source on disk.
const focus=process.env.FOCUS==='1'
if(focus){
 const marker="m.hp-=dmg;if(window.TUT)try{TUT.ev('hit',m)}"
 if(core.split(marker).length!==2)throw Error('hit anchor')
 core=core.replace(marker,`if(P.lv===39 && !m.t.boss && !m.t.guard && !m.duel &&
  ['sgolem','igolem','gskel','gwraith'].includes(m.type) &&
  INV.eq.w===({knight:'w_knight',elf:'bw_elven',mage:'st_star'})[P.cls]+'+3')
  dmg=Math.floor(dmg*105/100);
 `+marker)
}
run(core.replace("buildMini();buildMiniDun();addEventListener", "addEventListener").replace("addEventListener('pagehide',()=>{try{if(started)sessionStorage","started=true;window.__qa=s=>eval(s);addEventListener('pagehide',()=>{try{if(started)sessionStorage"),'game')
let panel=read('qa/panel.js').split('\n')
run(panel.slice(3,39).join('\n')+'\n'+panel[73]+';window.QA={G,clear}})()','panel')
let test=scripts.find(s=>s.includes('COMMONGEAR LIVE QA'))

const mobs=['sworm','bandit','ogolem','salam','gskel','gwraith','sgolem','igolem']
const mob=process.argv[2]
if(!mobs.includes(mob))throw Error('Choose '+mobs)
const firstSeed=Number(process.argv[3]||123)
global.series=[false,true].flatMap((night,i)=>['knight','elf','mage'].map(c=>[c,3,39,mob,'657','full',20261228+firstSeed+i,'base',5.4,night]))
let next=null;global.setTimeout=(fn,ms)=>{if(ms===100&&String(fn).includes("caseIndex"))next=fn}
test=test.replace('const layout=H.install();','const layout={base:657};')
 .replace('atkCdP,staffSP,spW,baseAtk,commonBoltDice,spellBonus,mpTickMax,mageRecoveryStep,','spW:()=>null,')
 .replace('mpot:20,anti:20','mpot:200,anti:200')
 .replace("mode==='late'?100:100",'600')
 .replace('distance=5.4){window.CG_TRIAL','distance=5.4,night=false){window.CG_TRIAL')
 .replace('DAYNIGHT.set(1800)','DAYNIGHT.set(night?5400:1800)')
 .replace(/  plan=.*;/,'  plan=series;')
run(test.replace(/const boot=setInterval.*?250\);/,'install();').replace(/const stepBatch=.*\n/,'const stepBatch=()=>{};\n'),'test')

const data=()=>JSON.parse(el('#cgResult').textContent)

el('#cgStart').onclick()
// Isolated arena: remove ambient residents only after the original map and arena exist.
const G=QA.G
for(let i=G.mobs.length-1;i>=0;i--)if(!G.mobs[i].qa)G.mobs.splice(i,1)
const update=__qa('update')
for(let i=0;i<110000;i++){
 update(.05)
 if(next){const cb=next;next=null;cb()}
 if(i%100===0&&data().results.length===series.length)break
}
const runs=data().results
if(runs.length!==series.length||runs.some(x=>x.result!=='완료'||x.gameSeconds<600||x.enh!==3||x.lv!==39||x.nightAtStart!==x.firstMob.night))throw Error(JSON.stringify(runs.map(x=>[x.class,x.result,x.gameSeconds])))
const dest=process.argv[4]||'.'
fs.writeFileSync(dest+'/'+(focus?'focus-':'')+mob+'-'+firstSeed+'.json',JSON.stringify({sha,focus,runs},null,1))
console.log(mob,runs.map(x=>[x.class,x.kills,x.netGold]))
