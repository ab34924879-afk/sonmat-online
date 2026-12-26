// Compare the large-world prefilter on/off, including the exact active order and
// lifecycle state, not just positions. Offline; not a full-game benchmark.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.join(__dirname,'..'),src=fs.readFileSync(path.join(root,'world/space.js'),'utf8'),fixture=fs.readFileSync(path.join(__dirname,'space_vacancy_test.js'),'utf8');
const body=fixture.indexOf(' const P={',fixture.indexOf('function boot(){')),end=fixture.indexOf('function rng(',body);
const setup='function boot(){\n'+fixture.slice(body,end).replace('const S=c.SPACE;','const S=window.SPACE;').replace('layer:()=>0','layer:()=>window.layer14').replace('const g={P,HW:32','const g={reachStable:true,terrainStable:true,P,HW:32');
function run(on){
 const c={layer14:0,CROWD:{on:false,width:()=>30,pick:()=>null},location:{search:'?space=e12&r14scan='+(on?1:0)},performance,console};c.window=c;vm.createContext(c);
 vm.runInContext(fs.readFileSync(path.join(root,'world/spacemeta.js'),'utf8'),c);
 vm.runInContext(src.trimEnd().slice(0,-5)+'S.rosterQA=()=>[ALL.map(m=>m.ph),MV.map(m=>m.ph),RQ.map(m=>m.ph),TURN.map(m=>m.ph),AIR.map(m=>m.ph)];})();',c);
 vm.runInContext(setup+`
 const {S,P,mob}=boot(),L=[],types=['orc','scorp','gwolf','ogre','orca'];
 for(let i=0;i<2400;i++){const m=mob(types[i%5],70+i%80,70+Math.floor(i/80));m.lay=i%4===0?1:0;if(i%13===0)m.dead=true;L.push(m)}
 const pool=[];for(let i=0;i<40;i++){const a=i*2.3999,r=4+i*.11;const m=mob(types[i%5],Math.cos(a)*r,Math.sin(a)*r,i%5===4?{ranged:4}:{});m.lay=0;L.push(m);pool.push(m)}
 const out=[];const snap=()=>JSON.stringify([S.rosterQA(),pool.map(m=>[m.ph,m.x,m.y,m.dead,m.pk,m.lay,m._sp?.id,m._sp?.gen,m._sp?.in,m._sp?.on,m._sp?.g,m._sp?.h,m._sp?.life,m._sp?.born,m._sp?.ask,m._sp?.air,m._sp?.rx,m._sp?.ry,m.hits||0])]);
 for(let f=0;f<720;f++){
   if(f===120){pool[1].dead=true;pool[2].pk=true;pool[3].lay=1;L.splice(L.indexOf(pool[4]),1)}
   if(f===210){pool[1].dead=false;pool[2].pk=false;pool[3].lay=0;L.push(pool[4]);let m=mob('orc',4,1);pool.push(m);L.push(m)}
   if(f===300){P.x+=50;P.y+=50;window.layer14=1}
   if(f===360){P.x-=50;P.y-=50;window.layer14=0}
   if(f===510){P.x+=2;P.y-=1}
   let d=1/30;S.begin(L,d);for(const m of pool){if(!L.includes(m)||m.dead||m.pk||m.lay!==window.layer14||Math.abs(m.x-P.x)+Math.abs(m.y-P.y)>30)continue;m.ak=Math.max(0,m.ak-d*2);m.cd-=d;const k=S.go(m,d);if(k===0&&m.cd<=0){m.cd=1.3;m.ak=1;m.hits=(m.hits||0)+1}}S.end(d);out.push(snap());
 }
 window.result=out;
 `,c);return Array.from(c.result);
}
const a=run(false),b=run(true);assert.deepEqual(b,a);console.log(JSON.stringify({status:'PASS',frames:a.length,dormant:2400,initialActive:40,events:['death','respawn','pk','layer','removed','reinserted','summon','warp','hero movement']}));
