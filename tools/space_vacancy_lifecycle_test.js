/* Isolated regression tests for occupancy lifecycle in the actual space engine.
   Usage: node tools/space_lifecycle_test.js [engine root] */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
function boot(){
  const c={CROWD:{on:false,width:()=>30,pick:()=>null},location:{search:'?space=e12'},performance,Math,Map,console};c.window=c;vm.createContext(c);
  for(const n of ['world/spacemeta.js','world/space.js']){let source=fs.readFileSync(path.join(root,n),'utf8');if(n.endsWith('/space.js'))source=source.replace('S.dbg={now:', 'S.dbg={deathRecords:()=>DEATH.slice(),now:');vm.runInContext(source,c,{filename:n})}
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
function drop(e,m,L){m._sp.h=1;m.dead=true;e.begin(L);e.end()}
test('front death records once, ranged and airborne deaths excluded',()=>{const e=boot(),L=[e.mob('orc',1,0),e.mob('orca',3,0,{ranged:4}),e.mob('scorp',1,2)];e.begin(L);e.end();drop(e,L[0],L);assert.equal(e.S.dbg.deathRecords().length,1);drop(e,L[1],L);assert.equal(e.S.dbg.deathRecords().length,1);L[2]._sp.air=true;drop(e,L[2],L);assert.equal(e.S.dbg.deathRecords().length,1);e.begin(L);e.end();assert.equal(e.S.dbg.deathRecords().length,1)});
test('death records expire after 4 game seconds',()=>{const e=boot(),m=e.mob('orc',1,0);e.begin([m]);e.end();drop(e,m,[m]);assert.equal(e.S.dbg.deathRecords().length,1);for(let i=0;i<250;i++){e.begin([m]);e.end()}assert.equal(e.S.dbg.deathRecords().length,0)});
test('floor switch discards old records, including old-floor deaths during switch',()=>{const e=boot(),a=e.mob('orc',1,0),b=e.mob('orc',-1,0);e.begin([a,b]);e.end();drop(e,a,[a,b]);assert.equal(e.S.dbg.deathRecords().length,1);b._sp.h=1;b.dead=true;e.state.layer=1;e.begin([a,b]);e.end();assert.equal(e.S.dbg.deathRecords().length,0)});
test('hero leaving the vacancy and engine reset invalidate records',()=>{const e=boot(),m=e.mob('orc',1,0);e.begin([m]);e.end();drop(e,m,[m]);e.P.x+=.4;e.begin([m]);e.end();assert.equal(e.S.dbg.deathRecords().length,0);m.dead=false;e.begin([m]);e.end();drop(e,m,[m]);assert.equal(e.S.dbg.deathRecords().length,1);e.S.set('e12');assert.equal(e.S.dbg.deathRecords().length,0)});
console.log(JSON.stringify({pass,fail}));process.exitCode=fail?1:0;
