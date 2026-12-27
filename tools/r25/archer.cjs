/*
  Reproduction for ab34924879-afk/sonmat-online 69f8db9e72fec7c179d4f10472e7bdff2d3ec943
  node flow-b689.cjs /path/to/repo > flow-b689.jsonl
  Read-only. Run only with the trusted source revision. No browser, network, server or account.
  Model: two empty rooms connected by a 6-tile passage, world/space.js movement, world/flow24.js
  traffic control. Player fixed in the right room. No player damage, region switching, skill
  or rendering. Floor masks denote valid body-center coordinates. Sight for archer unobstructed.
*/
const path = require('node:path')
const {execFileSync} = require('node:child_process')
const fs = require('node:fs')
const root = path.resolve(process.argv[2] || '.')
if (!process.argv[3]) {
  for (const fps of (process.env.FPS||'20,30,60,0').split(',')) for (const hybrid of [0,3]) {
    for(const test of ['archer','ret2','ret3']) for(const flag of (test==='archer'?['on','off','remove30']:['on'])){
      const result=execFileSync(process.execPath,[__filename,root,test,fps,hybrid,flag],{encoding:'utf8'})
      process.stdout.write(result)
    }
  }
  process.exit(0)
}
const test=process.argv[3],fps=+process.argv[4], hybrid=+process.argv[5], flag=process.argv[6]
const archer=test==='archer'
global.window=global
global.CROWD={on:false}
global.location={search:'?space=e12&orca='+hybrid+(flag==='off'?'&r24flow=0':'')}
for(const f of ['mobsize','world/spacemeta','world/orca','world/flow24','world/space']) require(path.join(root,f+'.js'))
// b689 index.html 8755,8757. Use the same speed, attack interval and range, then apply MOBSIZE.
const mt = {orc:{h:40,hp:51,spd:1.9,cd:1.2},orca:{h:40,hp:69,spd:1.8,cd:1.8,ranged:5.5}}
const source=fs.readFileSync(path.join(root,'index.html'),'utf8')
for (const [type,data] of Object.entries(mt)) {
  const l = source.split('\n').find(s=>s.trim().startsWith(type+":{name:"))
  for(const [k,v] of Object.entries(data)) if(!l||!l.includes(k+':'+v))throw new Error('check '+type+' '+k)
}
// Include the b689 global speed rescaling at 9067 as well as individual monster data.
if (!source.includes('t.spd*=(1/.64)/(3.3*.85)')) throw new Error('check speed normalization')
for(const t of Object.values(mt)) t.spd*=(1/.64)/(3.3*.85)
MOBSIZE(mt)
// Original angle mapping and direction-dependent melee reach. Lines 7882, 9052, 9053, 9560, 16686, 17105.
const exact=(prefix)=>{const line=source.split('\n').find(s=>s.startsWith(prefix))
  if(!line)throw new Error('missing '+prefix)
  return line
}
const {mobSD,meleeF,BAL_RANGE,MELEE_STOP}=Function('HW','HH',[
  exact('const MELEE_STOP='),exact('const BAL_RANGE='),exact('const meleeF='),exact('function mobSD('),
  'return {mobSD,meleeF,BAL_RANGE,MELEE_STOP}'
].join('\n'))(32,16)
const reachFactor=(x,y)=>meleeF({x:0,y:0},{x,y})
const radius=archer?.95:.4
const free=(x,y)=>x>=1&&x<=26&&y>=1&&y<=15&&(x<=9||x>=15||Math.abs(y-8)<=radius)
const P={x:18,y:archer?9:11}
const G={P,HW:32,HH:16,free,solid:()=>false,los:()=>true,layer:()=>0,target:()=>null,
  speed:m=>m.t.spd,ZM:()=>1,chase:()=>0,seen:()=>true,dir:a=>mobSD(a),
  bodyR:MOBR,stop:(x,y)=>MELEE_STOP*reachFactor(x,y),arm:(x,y)=>BAL_RANGE.melee*reachFactor(x,y),move(m,u,v){if(free(m.x+u,m.y))m.x+=u;if(free(m.x,m.y+v))m.y+=v}}
const S=SPACE
S.init(G)
const mk=(x,hx,y=8,type='orc')=>({x,y,hx,hy:y,st:type==='orca'?'chase':'return',type,ph:0,
  ak:0,cd:0,t:mt[type],hp:mt[type].hp,dead:false,lay:0})
const L=archer?[mk(14.5,5,8.949,'orca'),mk(19.4,4)]:[mk(7,20),mk(17,4)]
if(test==='ret3')L.push(mk(25,15,14))
const [A,B]=L,JIT=!fps,RF=fps||33,DT=1/RF,limit=600,trace=[],exits=[null,null],home=[null,null]
let stalled=0,attacks=0,active=0,minSep=Infinity,firstHold=null,lastHold=null
const round=n=>+n.toFixed(4)
for(let i=0;i<RF*limit;i++){
  const t=i/RF,dt=JIT?[.012,.05,.033,.02,.036,.031][i%6]*(DT/(.182/6)):DT
  if(flag==='remove30' && i===30*RF) A.dead=true
  S.begin(L,dt)
  for(const [j,m] of L.entries()){
    if (m.dead)continue
    if(m.st==='chase'){
      m.cd-=dt
      m.ak=Math.max(0,m.ak-dt/.5)
      const res=S.go(m,dt,Math.hypot(m.x-P.x,m.y-P.y))
      if(res===0&&m.cd<=0){m.cd=m.t.cd*S.pace(m);m.ak=1;attacks++}
      if(res===3)throw new Error('unexpected change of state')
    }else{
      // b689 index.html 14041. Return speed and destination check.
      const dh=Math.hypot(m.x-m.hx,m.y-m.hy)
      const f=S.home(m,m.t.spd*1.4*dt)
      if(dh<.4||f>1&&(dh<2.5||dh<4&&S.taken(m))){
        m.dead=true
        if(j<2)home[j]=round((i+1)/RF)
      }
      if(j<2&&exits[j]===null&&(j===0?m.x>15:m.x<9))exits[j]=round((i+1)/RF)
    }
  }
  S.end(dt)
  const e=S.flow?.ent(B),k=e?.q.way.of(B)
  if(k===3){stalled++;firstHold??=round(t);lastHold=round(t)}
  if(e?.q.way.r)active++
  if(!A.dead&&!B.dead)minSep=Math.min(minSep,S.sep(A,B)/S.need(A,B))
  if(t%1===0&&[0,2,5,10,29,31,60,120,300,599].includes(t))trace.push({t,
    A:[round(A.x),round(A.y)],B:[round(B.x),round(B.y)],aSeat:A._sp.h,
    dir:e?.q.way.r,closing:e?.q.way.closing,jam:e?.q.jam,k})
  if(archer?home[1]!==null:!home.includes(null))break
}
console.log(JSON.stringify({test,fps,hybrid:S.hybrid,flag,mode:S.mode,limit,exits,home,
  attacks,active,stalled,firstHold,lastHold,minSep:round(minSep),trace}))
