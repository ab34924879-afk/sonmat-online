// Tests the exact R12 render helpers extracted from index.html. This is an isolated
// scheduler/layout test; not a GPU benchmark or whole-game screenshot comparison.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const file=process.argv[2]||path.join(__dirname,'..','index.html');
const bounds={gProtect12:'\nconst GCH',gFit:'\n/* going full screen',gDone:'\n/* b620',gFirst:'\n/* a chunk needed',gStep12:'\nfunction gRun',buildMini:'\n/* b379',buildMiniDun:'\n/* tower minimap',setW12:'\nfunction hud'};
const source=fs.readFileSync(file,'utf8');
const helpers=file.endsWith('.json')?JSON.parse(source):Object.fromEntries(Object.entries(bounds).map(([name,end])=>{const i=source.indexOf('function '+name+'('),j=source.indexOf(end,i);assert(i>=0&&j>i,name);return [name,source.slice(i,j)]}));
const key=(x,y,l=0)=>(l*512+x)*512+y;
let assertions=0;
const ok=(condition,label)=>{assert(condition,label);assertions++};
const eq=(a,b,label)=>{assert.deepEqual(a,b,label);assertions++};
const canvas=(w,h,tag)=>{let x=w,y=h,writes=0;return {tag,get width(){return x},set width(v){x=v;writes++},get height(){return y},set height(v){y=v;writes++},get writes(){return writes}}};
let c,clock,steps,builds,swaps,styleWrites,dims,els;
function setup(on=true){clock=0;steps=[];builds=[];swaps=[];styleWrites=0;dims=2;els=new Map();
  c={R12GFX:on,R13WATER:false,G12VIS:new Set(),GCH:1024,GCK:new Map(),GPRE:null,GJOB:null,GPARK:null,DLAY:0,GW:16384,GH:16384,
     GSOFT:{dt:1/60,vx:300,vy:0},GLIM:()=>2,GSF:1.2,GS:1.2,CLARITY:{ground:true},GINIT:1,MOBILE:true,
     ZM:1.7,MZ:1,MDPR:1,DPR:1,UZ:1,MGS:.8,W:900,H:400,gJump:0,
     performance:{now:()=>clock},devicePixelRatio:1,loopAt:0,
     gKey:(x,y)=>key(x,y,c.DLAY),gUnpark(){if(c.GPARK){c.GPARK.c.width=c.GPARK.c.height=0;c.GPARK=null}},
     gStart:(x,y)=>job(x,y),gStep:(ms,cuts)=>steps.push([ms,cuts]),
     mm:canvas(300,160,'minimap'),mmBase:canvas(300,160,'base'),MK:2,mmK:()=>dims,MAP2:{mini:()=>true},
     swapTiles:l=>swaps.push(l),buildMini0:k=>builds.push(['surface',k]),
     buildMiniDun0:()=>builds.push('dungeon'),buildMiniTow:()=>builds.push('tower'),buildMiniSdn:()=>builds.push('sdn'),buildMiniFcv:()=>builds.push('fcv'),
     $:id=>{if(!els.has(id)){let w='';els.set(id,{style:{get width(){return w},set width(v){w=v;styleWrites++}}})}return els.get(id)},r12LegacyReady:false};
  c.window=c;vm.createContext(c);vm.runInContext(Object.values(helpers).join('\n'),c);
}
const job=(x,y,s=1.7,lay=0)=>({k:key(x,y,lay),cx:x,cy:y,lay,art:4,c:canvas(Math.ceil(1024*s)+2,Math.ceil(1024*s)+2,'complete'),D:{cl:'region'},s});
const old=(x,y,s=1.2,lay=0)=>{const j=job(x,y,s,lay);return {c:j.c,s,cl:j.D.cl,x:Math.round(x*1024*s),y:Math.round(y*1024*s),art:j.art}};
setup();const a=old(0,0),b=old(1,0),off=old(9,0);c.GCK.set(key(0,0),a);c.GCK.set(key(1,0),b);c.GCK.set(key(9,0),off);
c.gProtect12(0,2,0,0);eq(c.G12VIS.size,3,'visible set');
const t=c.gDone(job(2,0));ok(c.GCK.get(key(2,0))===t,'returned completed chunk remains cached');ok(c.GCK.has(key(0,0))&&c.GCK.has(key(1,0)),'protect all visible chunks even above nominal limit');eq(off.c.width,0,'evict off-screen first');eq(a.c.writes,0,'visible image untouched');
const ahead=c.gDone(job(3,0));ok(c.GCK.get(key(3,0))===ahead,'newly completed ahead chunk retained even when all others visible');eq(c.GCK.size,4,'at most one extra completed chunk');c.gDone(job(4,0));ok(!c.GCK.has(key(3,0))&&c.GCK.has(key(4,0)),'extra ahead chunk cannot grow unbounded');eq(c.GCK.size,4,'extra ahead bound');
c.GPRE={keys:new Set([key(4,4,2)])};c.GCK.set(key(4,4,2),old(4,4,1.2,2));
for(let x=5;x<13;x++)c.GCK.set(key(x,0),old(x,0));
c.gDone(job(1,0));eq(c.GCK.size,5,'bounded nominal plus warp room');ok(c.GCK.has(key(4,4,2)),'destination protected');ok(c.GCK.has(key(0,0))&&c.GCK.has(key(2,0)),'visible union retained');eq(b.c.width,0,'replaced buffer released');
setup();const original=old(0,0);c.GCK.set(key(0,0),original);const active=job(1,0,1.2),parked=job(2,0,1.2);c.GJOB=active;c.GPARK=parked;c.gFit.k=1.7;c.gFit.c=20;c.gFit();eq(c.GSF,1.7,'unmodified target resolution');ok(c.GCK.get(key(0,0))===original,'old completed art retained');eq(original.c.writes,0,'no canvas reset');eq(c.gJump,0,'no forced mass repaint');eq(active.c.width,0,'cancel stale active');eq(parked.c.width,0,'cancel stale parked');eq(c.GJOB,null,'active cleared');eq(c.GPARK,null,'parked cleared');const replacement=job(0,0);c.gProtect12(0,0,0,0);const good=c.gDone(replacement);eq(good.s,1.7,'new target resolution');ok(good.c===replacement.c,'atomic replacement preserves finished pixels');eq(original.c.width,0,'old only released after replacement');
setup(false);const prev=old(0,0);c.GCK.set(key(0,0),prev);c.gFit.k=1.7;c.gFit.c=20;c.gFit();eq(c.GCK.size,0,'rollback uses previous invalidation');eq(c.gJump,1,'rollback jumps');
setup();c.GCK.set(key(0,0),old(0,0));c.GJOB=job(4,0);c.GPARK=job(1,0);c.gFirst(300,100,950,800);eq(c.GJOB.k,key(1,0),'turn prioritizes parked oncoming chunk');eq(c.GPARK.k,key(4,0),'active job not wasted');
setup(false);c.GCK.set(key(0,0),old(0,0));c.GJOB=job(4,0);c.GPARK=job(1,0);c.gFirst(300,100,950,800);eq(c.GJOB.k,key(4,0),'rollback keeps old scheduler');
setup();c.GJOB=job(0,0);c.GCK.set(key(0,0),old(0,0));clock=15;c.gStep12(7,2);eq(steps.length,0,'busy frame defers touchup');clock=136;c.gStep12(7,2);eq(steps,[[2,1]],'bounded guaranteed progress');clock=140;c.loopAt=138;c.gStep12(7,2);eq(steps.at(-1),[7,2],'spare budget used');clock=150;c.loopAt=145;c.gStep12(12,4);ok(steps.at(-1)[0]>0&&steps.at(-1)[0]<12,'spare cap');clock=200;c.gStep12(10,4,true);eq(steps.at(-1),[10,4],'airship critical bypass');c.GCK.clear();c.gStep12(10,4);eq(steps.at(-1),[10,4],'missing chunk bypass');
setup();c.buildMini();eq(c.mm.writes+c.mmBase.writes,0,'unchanged map dimensions do not reset canvases');dims=3;c.buildMini();eq([c.mm.width,c.mm.height,c.mmBase.width,c.mmBase.height],[450,240,450,240],'same target dimensions');eq(c.mm.writes+c.mmBase.writes,4,'only dimension changes');c.buildMiniDun();eq(builds,[],'MAP2 active: no unused maps');eq(swaps,[],'no unused layer swaps');c.MAP2=null;c.DLAY=3;c.buildMini();c.buildMiniDun();eq(builds,[['surface',undefined],['surface',9],'dungeon','tower','sdn','fcv'],'legacy map built on fallback');eq(swaps,[3,3,3,1,1,3],'legacy layer swaps restored');
c.setW12('hp','50%');c.setW12('hp','50%');c.setW12('hp','49%');eq(styleWrites,2,'idempotent width writes');eq(c.$('hp').style.width,'49%','same visible HUD value');
setup(false);c.buildMini();eq(c.mm.writes+c.mmBase.writes,4,'rollback canvas resets');c.buildMiniDun();eq(builds,['dungeon','tower','sdn','fcv'],'rollback rebuilds legacy minimaps');c.setW12('hp','50%');c.setW12('hp','50%');eq(styleWrites,2,'rollback style writes');
// R13 water masks are generated uniquely for a completed ground chunk. Eviction
// releases only dead chunk buffers, and current/replacement pixels remain owned.
setup();c.R13WATER=true;
const waterOld=old(0,0);waterOld.wl=canvas(615,615,'old river');
const waterOff=old(6,0);waterOff.wl=canvas(615,615,'off river');
const waterLive=old(1,0);waterLive.wl=canvas(615,615,'visible river');
c.GCK.set(key(0,0),waterOld);c.GCK.set(key(6,0),waterOff);c.GCK.set(key(1,0),waterLive);
c.gProtect12(0,1,0,0);const next=job(0,0);next.wl=canvas(871,871,'new river');
const nextT=c.gDone(next);eq([waterOld.c.width,waterOld.wl.width,waterOff.c.width,waterOff.wl.width],[0,0,0,0],'all discarded canvases released');
eq([waterLive.c.writes,waterLive.wl.writes,nextT.c.writes,nextT.wl.writes],[0,0,0,0],'visible and replacement buffers intact');
const shared=old(5,0);shared.wl=next.wl;c.gDispose13(shared,nextT);eq(next.wl.writes,0,'shared replacement water guard');
setup(false);c.R13WATER=true;const stale=old(0,0);stale.wl=canvas(615,615,'old river');c.GCK.set(key(0,0),stale);c.gFit.k=1.7;c.gFit.c=20;c.gFit();eq(stale.wl.width,0,'full invalidation releases river too');
setup();c.R13WATER=false;const rollback=old(0,0);rollback.wl=canvas(615,615,'rollback');c.gDispose13(rollback);eq(rollback.wl.width,615,'rollback preserves R12 water ownership');
console.log('PASS '+assertions+' render scheduler / cache / minimap / HUD / water-ownership assertions (isolated exact helpers; no device GPU claims)');
