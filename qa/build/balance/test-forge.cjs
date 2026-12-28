const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(process.argv[2]||'qa/build/balance/game.txt','utf8'),start=src.indexOf('const CRAFT_FORGE='),end=src.indexOf('const RESPF=',start);
let checks=0;const check=(v,msg)=>{assert(v,msg);checks++};
function world(enabled=true,blocked=false){
 const N=40,O=new Uint8Array(N*N),T=new Uint8Array(N*N),id=(x,y)=>x+y*N;
 const b={i:10,j:10,door:{x:11.5,y:13.5}},NPCS=[{x:11.5,y:13.5,kind:'weapon',inside:b},{x:17.5,y:13.5,kind:'armor'}];
 T.fill(1);
 for(let y=10;y<=12;y++)for(let x=10;x<=12;x++)O[id(x,y)]=10;
 if(blocked)O.fill(10);
 const P={x:0,y:0};const ctx={CRAFT_QA:enabled,DWB:{smith:b},DLAY:0,started:true,P,NPCS,O,T,STONE:2,id,dist:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),town:(x,y)=>x>4&&y>4&&x<35&&y<35,free:(x,y)=>!O[id(x|0,y|0)],bldDoor:b=>b.door,Image:class{},document:{hidden:false},URLSearchParams,location:{search:'?forge=1'},setLayer(l){ctx.DLAY=l},window:{SHOPW:{isIn:()=>false}}};ctx.SHOPW=ctx.window.SHOPW;ctx.window.__INT={on:false};vm.createContext(ctx);
 const api=vm.runInContext(src.slice(start,end)+';({F:CRAFT_FORGE,init:craftForgeInit,preview:craftForgePreview,safe:craftSafe})',ctx);
 return{ctx,api,P,O,id,NPCS};
}
for(const mode of [false,true]){
 const w=world(mode);w.api.init();const f=w.api.F;
 check(!!f.npc===mode,'QA gate');
 if(!mode){check(w.NPCS.length===2,'no added NPC');check(!w.api.safe({x:0,y:0}),'no remote craft');continue}
 check(w.NPCS.length===3,'one artisan');w.api.init();check(w.NPCS.length===3,'idempotent');
 check(w.O[w.id(f.fire.x|0,f.fire.y|0)]===10,'solid furnace');
 check(w.O[w.id(f.anvil.x|0,f.anvil.y|0)]===16,'solid anvil');
 check(w.ctx.free(f.approach.x,f.approach.y),'approach free');
 w.api.preview();check(w.P.x===f.approach.x&&w.P.y===f.approach.y,'preview spawn');
 check(w.api.safe(f.npc),'nearby works');
 check(!w.api.safe({...f.npc}),'reject forged actor');check(!w.api.safe(w.NPCS[0]),'weapon shop does not craft');check(!w.api.safe(null),'bag cannot craft');
 for(const k of ['dead','voy','raft','warp']){w.P[k]=true;check(!w.api.safe(f.npc),k+' rejected');w.P[k]=false}
 w.ctx.DLAY=1;check(!w.api.safe(f.npc),'wrong floor');w.ctx.DLAY=0;
 w.ctx.window.__INT.on=true;check(!w.api.safe(f.npc),'interior');w.ctx.window.__INT.on=false;
 w.ctx.window.DUEL=w.ctx.DUEL={busy:()=>true};check(!w.api.safe(f.npc),'duel');w.ctx.window.DUEL=null;
 w.ctx.SHOPW.isIn=()=>true;check(!w.api.safe(f.npc),'shop interior');w.ctx.SHOPW.isIn=()=>false;
 w.P.x=f.npc.x+1.8;w.P.y=f.npc.y;check(!w.api.safe(f.npc),'max range');w.P.x=f.npc.x+1.79;check(w.api.safe(f.npc),'within range');
 w.P.x=0;check(!w.api.safe(f.npc),'distant');w.api.preview();check(w.P.x===0,'preview only once');
}
const blocked=world(true,true);blocked.api.init();check(!blocked.api.F.npc&&blocked.NPCS.length===2,'no obstructed fallback');
check(src.includes("if(n.kind==='craft'){craftPanelOpen(n);return}"),'NPC interaction');
check(src.includes("cb.onclick=()=>craftPanelOpen();"),'bag materials only');
check(src.includes("if(craftMode!=='forge'||!craftPanel.open||!craftSafe(craftActor))"),'recheck on craft');
check(src.includes("craftMode!=='forge'")&&src.includes("row.className='cbMat'"),'materials no craft buttons');
console.log(JSON.stringify({status:'PASS',checks,note:'Mock map tests and integration hooks, actual game map/visual to be browser checked.'}));
