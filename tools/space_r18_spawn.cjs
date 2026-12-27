// Exercise the optimized ground check against the previous path in the same engine.
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const test=fs.readFileSync('tools/space_test.js','utf8').split('const ring=')[0];
const boot=new Function('require','__dirname',test+'\nreturn boot')(require,__dirname);
let checks=0;
for(let seed=0;seed<32;seed++){
 const scenes=[false,true].map(stable=>{
  const e=boot('?space=e12');e.g.terrainStable=stable;
  if(seed%2)e.wall.push([99.7,100.1,101,104]);
  let state=seed;
  const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const mobs=Array.from({length:12+seed},(_,i)=>e.mob(['gwolf','scorp','orc','ogre','orca'][(i+seed)%5],2+rand()*4,rand()*6-3));
  e.S.begin(mobs,1/60);
  const a=mobs.map(m=>[m.x,m.y,m._sp.px,m._sp.py]);
  e.S.end(1/60);return a;
 });
 assert.deepEqual(scenes[1],scenes[0],'spawn '+seed);checks+=scenes[0].length;
}
console.log('identical positions and facing',checks);
