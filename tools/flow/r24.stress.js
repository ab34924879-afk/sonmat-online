'use strict';
// Abstract direction-reservation simulation only. The caller is assumed to
// enter every grant instantly and leave after its assigned traversal duration.
// It measures reservation fairness, not physical overlap, combat, or FPS.
const assert=require('node:assert/strict');
const {FlowTraffic}=require('../../world/flow');
const baselinePath=process.argv[2];
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
function run(Traffic, events){
  const f=new Traffic({clearance:.1,leaseSeconds:2,maxWaitSeconds:4});
  const byId=new Map(events.map(e=>[e.id,e])), entered=new Map(), finished=new Set(), waits=[];
  const eventsByTick=new Map();
  for(const e of events){if(!eventsByTick.has(e.tick))eventsByTick.set(e.tick,[]);eventsByTick.get(e.tick).push(e);}
  const lastArrival=Math.max(...events.map(e=>e.tick));
  let mixedTicks=0, peakOccupants=0;
  for(let tick=0;tick<=lastArrival+1000;tick++){
    const now=tick/4;
    for(const [id,o] of entered) if(o.exitTick<=tick){
      assert.equal(f.release({corridorId:'c',id,token:o.token,now}),true);
      entered.delete(id);finished.add(id);
    }
    for(const e of eventsByTick.get(tick)||[]){
      f.request({id:e.id,corridorId:'c',direction:e.dir,corridorWidth:1.2,bodyWidth:e.width,distanceToEntrance:e.distance,now,deferGrant:true});
    }
    f.flush(now);
    const s=f.snapshot('c',now);
    if(s){
      const directions=new Set(s.occupants.map(o=>o.direction));
      if(directions.size>1)mixedTicks++;
      peakOccupants=Math.max(peakOccupants,s.occupants.length);
      assert.equal(new Set(s.occupants.map(o=>o.id)).size,s.occupants.length);
      assert.ok(s.occupants.every(o=>!s.queue.some(q=>q.id===o.id)));
      for(const o of s.occupants) if(!entered.has(o.id)){
        const e=byId.get(o.id);assert.equal(o.direction,e.dir);
        assert.equal(f.enter({corridorId:'c',id:o.id,token:o.token,now}),true);
        entered.set(o.id,{token:o.token,exitTick:tick+e.travel});
        waits.push({id:o.id,dir:e.dir,wait:(tick-e.tick)/4});
      }
    }
    if(finished.size===events.length)return {completed:finished.size,mixedTicks,peakOccupants,maxWait:Math.max(...waits.map(w=>w.wait)),oppositeMaxWait:Math.max(0,...waits.filter(w=>w.dir===-1).map(w=>w.wait)),ticks:tick};
  }
  throw Error('simulation did not finish');
}
function finite(seed,n){const rand=rng(seed),a=[];for(let i=0;i<n;i++)a.push({id:'m'+i,dir:i<n/2?1:-1,tick:Math.floor(rand()*32),travel:4+Math.floor(rand()*5),width:[.35,.5,.9][Math.floor(rand()*3)],distance:rand()*4});return a;}
function sustained(){const a=[];for(let tick=0;tick<240;tick++)a.push({id:'plus'+tick,tick,dir:1,travel:7,width:.5,distance:0});for(const tick of [2,42,82,122,162,202])a.push({id:'minus'+tick,tick,dir:-1,travel:6,width:.8,distance:0});return a;}
function balanced(){const a=[];for(let tick=0;tick<240;tick++){for(const dir of [1,-1])a.push({id:dir+':'+tick,tick,dir,travel:7,width:.5,distance:0});}return a;}
let trials=0,completed=0,maxWait=0,mixedTicks=0;for(const n of [10,20,40])for(let seed=1;seed<=100;seed++){
  const r=run(FlowTraffic,finite(seed,n));assert.equal(r.completed,n);assert.equal(r.mixedTicks,0);assert.ok(r.maxWait<=6);trials++;completed+=r.completed;maxWait=Math.max(maxWait,r.maxWait);mixedTicks+=r.mixedTicks;
}
const r=run(FlowTraffic,sustained()),b=run(FlowTraffic,balanced());
for(const x of [r,b]){assert.equal(x.mixedTicks,0);assert.ok(x.maxWait<=6);}
const result={finite:{trials,completed,maxWait,mixedTicks},sustainedR24:r,balancedR24:b};
if(baselinePath){const {FlowTraffic:Old}=require(baselinePath);result.sustainedR23=run(Old,sustained());result.balancedR23=run(Old,balanced());assert.ok(result.sustainedR23.oppositeMaxWait>r.oppositeMaxWait);}
console.log(JSON.stringify(result,null,2));
