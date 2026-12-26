/* Isolated regression tests for occupancy lifecycle in the actual space engine.
   Usage: node tools/space_lifecycle_test.js [engine root] */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
function boot(){
  const c={CROWD:{on:false,width:()=>30,pick:()=>null},location:{search:'?space=e12'},performance,Math,Map,console};c.window=c;vm.createContext(c);
  for(const n of ['world/spacemeta.js','world/space.js'])vm.runInContext(fs.readFileSync(path.join(root,n),'utf8'),c,{filename:n});
  const P={x:100,y:100},walls=[],state={layer:0};let seq=0;
  const free=(x,y)=>!walls.some(b=>x>b[0]&&x<b[1]&&y>b[2]&&y<b[3]);
  const move=(m,dx,dy)=>{if(free(m.x+dx,m.y))m.x+=dx;if(free(m.x,m.y+dy))m.y+=dy};
  const g={P,HW:32,HH:16,free,move,los:(a,b,x,y)=>{for(let i=1;i<=20;i++)if(!free(a+(x-a)*i/20,b+(y-b)*i/20))return false;return true},hwalk:(x,y)=>move(P,x,y),iso:(x,y)=>[(x-y)*32,(x+y)*16],ZM:()=>1,layer:()=>state.layer,dir:a=>(Math.round(a/(Math.PI/4))+16)%8,speed:m=>m.t.spd,stop:(x,y)=>.5*(1+.9*Math.abs(Math.sin(2*Math.atan2(y,x)))),bodyR:()=>.2,swing:()=>1.1,height:()=>50,target:()=>null,chase:(m,dt)=>{const dx=P.x-m.x,dy=P.y-m.y,l=Math.hypot(dx,dy)||1;move(m,dx/l*m.t.spd*dt,dy/l*m.t.spd*dt)}};
  const S=c.SPACE;S.init(g);S.K.cpu=1e9;
  const mob=(type,x,y,t={})=>({type,x:P.x+x,y:P.y+y,hx:P.x+x,hy:P.y+y,ph:seq++,t:{spd:1.4,...t},st:'idle',cd:1,ak:0,face:1,lay:state.layer});
  const begin=(L,dt=1/60)=>S.begin(L,dt),end=(dt=1/60)=>S.end(dt);
  return {S,P,walls,state,g,mob,begin,end};
}
function minSep(e,L){let m=Infinity;for(let i=0;i<L.length;i++)for(let j=0;j<i;j++)m=Math.min(m,e.S.sepAny(L[i],L[j])/e.S.need(L[i],L[j]));return m}
let pass=0,fail=0;
function test(n,f){try{const msg=f();pass++;console.log('PASS',n,msg||'')}catch(e){fail++;console.log('FAIL',n,e.message)}}
function respawn(e,m,x,y){Object.assign(m,{dead:false,x,y,st:'idle'});e.S.put(m,'spawn')}
test('same-frame respawns: 20 orcs, every body reserves ground before draw',()=>{const e=boot(),L=Array.from({length:20},(_,i)=>e.mob('orc',5+i*.1,i*.2));e.begin(L);e.end();L.forEach(m=>m.dead=true);e.begin(L);for(const m of L)respawn(e,m,105,100);e.end();const min=minSep(e,L);assert(min>=.895,'minimum separation ratio '+min.toFixed(3));assert(L.every(m=>m._sp.in),'not registered');return 'minimum ratio '+min.toFixed(3)});
test('brand-new respawns: 40 mixed bodies on shared home, all distinct before end',()=>{const e=boot(),L=Array.from({length:40},(_,i)=>e.mob(['orc','scorp','gwolf','ogre'][i%4],7,0));L.forEach(m=>m.dead=true);e.begin(L);for(const m of L)respawn(e,m,107,100);e.end();const min=minSep(e,L.filter(m=>!m.dead));assert(L.every(m=>m._sp&&m._sp.in),'not registered');assert(min>=.895,'minimum separation ratio '+min.toFixed(3));return 'minimum ratio '+min.toFixed(3)});
test('respawn is seen by same-frame ordinary movement',()=>{const e=boot(),a=e.mob('orc',4,0),b=e.mob('orc',6,0);e.begin([a,b]);e.end();b.dead=true;e.begin([a,b]);respawn(e,b,105,100);e.S.move(a,2,0,'charge');const min=minSep(e,[a,b]);assert(a.x<b.x&&min>=.895,'mover crossed or overlapped respawn: '+min.toFixed(3));return 'minimum ratio '+min.toFixed(3)});
test('other-floor respawn does not enter current-floor occupancy',()=>{const e=boot(),a=e.mob('orc',4,0),b=e.mob('orc',4,0);b.lay=1;b.dead=true;e.begin([a,b]);respawn(e,b,104,100);e.end();assert(!b._sp?.in,'wrong layer entered');assert.equal(b.x,104);assert.equal(b.y,100)});
test('interrupted leap lands before same-frame ordinary movement',()=>{const e=boot(),a=e.mob('orc',4,0),b=e.mob('orc',5,0);e.begin([a,b]);e.end();b._sp.air=true;b._sp.fall=[105,100,0];b.jz=3;e.begin([a,b]);assert.equal(b._sp.fall,null,'did not land');assert.equal(b.jz,0);e.S.move(a,2,0,'charge');const min=minSep(e,[a,b]);assert(a.x<b.x&&min>=.895,'mover crossed or overlapped landed body: '+min.toFixed(3));return 'minimum ratio '+min.toFixed(3)});
test('normal leap is solid to the hero before the next begin',()=>{const e=boot(),b=e.mob('ogolem',6,0);e.begin([b]);e.end();const act=b.act={k:'leap',t:.35,wind:.35,air:.55,sx:b.x,sy:b.y,tx:105,ty:100};e.S.land(b,act);act.t=.9;e.begin([b]);e.S.land(b,act);assert(act.down,'did not land');b.x=act.lx;b.y=act.ly;b.act=null;b.jz=0;e.end();assert(!e.S.room(b.x,b.y),'hero can enter landed body before next begin');assert(!b._sp.air,'still classified as airborne')});
test('no available ground: wait, retry, and never add a phantom body',()=>{const e=boot(),a=e.mob('orc',5,0),b=e.mob('orc',5,0);b.dead=true;e.begin([a,b]);e.walls.push([99,112,94,106]);respawn(e,b,105,100);assert(b.dead,'spawned without ground');assert(!b._sp.in,'blocked spawn registered');assert(b.resp>=.25,'no retry delay');e.walls.length=0;e.begin([a,b]);respawn(e,b,105,100);assert(!b.dead&&b._sp.in,'retry failed');assert(minSep(e,[a,b])>=.895,'overlap after retry');assert.equal(e.S.all.filter(o=>o===b).length,1,'duplicate after retry')});
test('registered spawn is not duplicated and is removed on the next death',()=>{const e=boot(),L=[e.mob('orc',6,0)];e.begin(L);respawn(e,L[0],106,100);respawn(e,L[0],106,100);assert.equal(e.S.all.filter(o=>o===L[0]).length,1);L[0].dead=true;e.begin(L);assert(!L[0]._sp.in);assert.equal(e.S.all.length,0);assert(e.S.room(106,100),'phantom body')});
console.log(JSON.stringify({pass,fail}));process.exitCode=fail?1:0;
