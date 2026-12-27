'use strict';
const assert = require('node:assert/strict');
const { detectCorridors } = require('../../world/corridors');
const W=61,H=51,idx=(x,y)=>y*W+x;
function grid(){return new Uint8Array(W*H)}
function rect(a,x0,y0,x1,y1){for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)a[idx(x,y)]=1}
let passed=0;function test(n,f){f();passed++;console.log('PASS',n)}
test('finds a straight narrow connection between two rooms',()=>{const a=grid();rect(a,2,6,10,14);rect(a,20,6,28,14);rect(a,10,9,20,11);const r=detectCorridors({width:W,height:H,cells:a,mapVersion:'straight',minBodyRadius:1,wideRadius:3});assert.ok(r.candidates.some(c=>c.classification==='corridor_candidate'&&c.portals.length===2));});
test('does not call a dead-end narrow branch a through corridor',()=>{const a=grid();rect(a,3,5,13,15);rect(a,13,9,22,11);const r=detectCorridors({width:W,height:H,cells:a,minBodyRadius:1,wideRadius:3});assert.equal(r.candidates.length,0);});
test('rejects passage too narrow for the configured body radius',()=>{const a=grid();rect(a,2,6,10,14);rect(a,20,6,28,14);rect(a,10,10,20,10);const r=detectCorridors({width:W,height:H,cells:a,minBodyRadius:2,wideRadius:4});assert.equal(r.passable[idx(15,10)],0);});
test('marks a three-room bottleneck junction as a multi-portal candidate',()=>{const a=grid();rect(a,2,20,10,30);rect(a,50,20,58,30);rect(a,26,2,34,10);rect(a,10,25,50,25);rect(a,30,10,30,25);const r=detectCorridors({width:W,height:H,cells:a,minBodyRadius:1,wideRadius:3});assert.ok(r.candidates.some(c=>c.classification==='junction_candidate'&&c.portals.length>=3));});
test('stable id for identical map version and geometry',()=>{const a=grid();rect(a,2,6,10,14);rect(a,20,6,28,14);rect(a,10,9,20,11);const x=detectCorridors({width:W,height:H,cells:a,mapVersion:'same',minBodyRadius:1,wideRadius:3});const y=detectCorridors({width:W,height:H,cells:a,mapVersion:'same',minBodyRadius:1,wideRadius:3});assert.deepEqual(x.candidates.map(c=>c.id),y.candidates.map(c=>c.id));});
test('map version changes the candidate identity',()=>{const a=grid();rect(a,2,6,10,14);rect(a,20,6,28,14);rect(a,10,9,20,11);const x=detectCorridors({width:W,height:H,cells:a,mapVersion:'a',minBodyRadius:1,wideRadius:3});const y=detectCorridors({width:W,height:H,cells:a,mapVersion:'b',minBodyRadius:1,wideRadius:3});assert.notDeepEqual(x.candidates.map(c=>c.id),y.candidates.map(c=>c.id));});
test('three-cell-wide T has a separate wide junction and three corridor branches',()=>{const a=grid();rect(a,2,20,10,30);rect(a,50,20,58,30);rect(a,26,2,34,10);rect(a,10,24,50,26);rect(a,29,10,31,25);const r=detectCorridors({width:W,height:H,cells:a,minBodyRadius:1,wideRadius:3});assert.equal(r.regionCount,4);assert.equal(r.candidates.length,3);assert.ok(r.candidates.every(c=>c.classification==='corridor_candidate'&&c.portals.length===2&&!c.autoControlAllowed));});
console.log(`${passed}/7 detector tests passed`);
