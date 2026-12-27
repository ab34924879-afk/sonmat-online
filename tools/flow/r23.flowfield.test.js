'use strict';
const assert=require('node:assert/strict');
const {buildFlowField}=require('../../world/flowfield');
let passed=0;function test(n,f){f();passed++;console.log('PASS',n)}
const grid=(w,h)=>new Uint8Array(w*h).fill(1);
test('routes around a blocked wall without diagonal corner cutting',()=>{const w=7,h=5,a=grid(w,h);for(let y=1;y<4;y++)a[y*w+3]=0;const f=buildFlowField({width:w,height:h,walkable:a,goals:[2*w+5]});const p=f.pathFrom(2*w+1);assert.ok(p.length>5);for(const i of p)assert.notEqual(a[i],0);});
test('congestion penalty selects a less crowded alternate route',()=>{const w=7,h=5,a=grid(w,h),cg=new Float64Array(w*h);for(let x=1;x<6;x++)cg[2*w+x]=8;const f=buildFlowField({width:w,height:h,walkable:a,goals:[2*w+5],congestion:cg});const p=f.pathFrom(2*w+1);assert.ok(p.some(i=>(i/w|0)!==2));});
test('unreachable cells remain unreachable',()=>{const w=5,h=5,a=grid(w,h);for(let y=0;y<5;y++)a[y*w+2]=0;const f=buildFlowField({width:w,height:h,walkable:a,goals:[2*w+4]});assert.equal(f.reachable(2*w),false);});
test('multiple goals seed one shared field',()=>{const w=5,h=3,a=grid(w,h);const f=buildFlowField({width:w,height:h,walkable:a,goals:[w,2*w+1]});assert.equal(f.dist[w],0);assert.equal(f.dist[2*w+1],0);});
test('deterministic next steps for identical inputs',()=>{const w=6,h=6,a=grid(w,h);const x=buildFlowField({width:w,height:h,walkable:a,goals:[17]});const y=buildFlowField({width:w,height:h,walkable:a,goals:[17]});assert.deepEqual([...x.next],[...y.next]);});
test('rejects invalid negative congestion',()=>{const w=3,h=3,a=grid(w,h),cg=new Float64Array(w*h);cg[1]=-1;assert.throws(()=>buildFlowField({width:w,height:h,walkable:a,goals:[4],congestion:cg}),/congestion/);});
console.log(`${passed}/6 flow-field tests passed`);
