'use strict';
const assert = require('node:assert/strict');
const { FlowTraffic } = require('../../world/flow');
const make = () => new FlowTraffic({clearance:.1, leaseSeconds:2, maxWaitSeconds:4});
const ask = (f,id,direction,now,extra={}) => f.request({ id, corridorId:'c', direction, corridorWidth:1.2, bodyWidth:.5, now, ...extra });
const enter = (f,id,token,now) => assert.equal(f.enter({corridorId:'c',id,token,now}),true);
const leave = (f,id,token,now) => assert.equal(f.release({corridorId:'c',id,token,now}),true);
const poll = (f,id,now) => f.poll({corridorId:'c',id,now});
let passed=0;
function test(name, fn){fn();passed++;console.log('PASS',name);}

test('opposite waiting closes admission at the threshold, then gets the next empty passage',()=>{
  const f=make(), a=ask(f,'a',1,0);enter(f,'a',a.token,0);
  ask(f,'b',-1,.5);
  const c=ask(f,'c',1,4.49);assert.equal(c.status,'granted');enter(f,'c',c.token,4.49);
  assert.equal(ask(f,'d',1,4.5).status,'queued');
  assert.equal(f.snapshot('c').draining,true);
  leave(f,'a',a.token,4.6);assert.equal(poll(f,'b',4.6).status,'queued');
  leave(f,'c',c.token,4.7);assert.equal(poll(f,'b',4.7).direction,-1);
  assert.equal(poll(f,'d',4.7).status,'queued');
});
test('both directions get a handoff even when the previous cohort has older waiting requests',()=>{
  const f=make(), a=ask(f,'a',1,0);enter(f,'a',a.token,0);
  ask(f,'oldSame',1,.1,{deferGrant:true});ask(f,'opposite',-1,.2,{deferGrant:true});
  leave(f,'a',a.token,.3);
  const b=poll(f,'opposite',.3);assert.equal(b.status,'granted');assert.equal(poll(f,'oldSame',.3).status,'queued');
  leave(f,'opposite',b.token,.4);assert.equal(poll(f,'oldSame',.4).status,'granted');
});
test('entering or renewing a real body is never blocked by wait age',()=>{
  const f=make(), a=ask(f,'a',1,0);enter(f,'a',a.token,0);
  ask(f,'b',-1,.1);assert.equal(poll(f,'b',99).status,'queued');
  assert.equal(f.renew({corridorId:'c',id:'a',token:a.token,now:99}),true);
  assert.equal(f.snapshot('c').occupants[0].entered,true);leave(f,'a',a.token,100);
  assert.equal(poll(f,'b',100).status,'granted');
});
test('an outside reservation cannot indefinitely renew while the opposite waits',()=>{
  const f=make(), a=ask(f,'a',1,0);ask(f,'b',-1,.1);
  for(const now of [1,2,3,4])assert.equal(f.renew({corridorId:'c',id:'a',token:a.token,now}),true);
  assert.equal(f.renew({corridorId:'c',id:'a',token:a.token,now:4.1}),false);
  assert.equal(poll(f,'b',5.99).status,'queued');assert.equal(poll(f,'b',6).status,'granted');
});
test('canceling last opposing waiter reopens admission without evicting occupants',()=>{
  const f=make(), a=ask(f,'a',1,0);enter(f,'a',a.token,0);
  ask(f,'b',-1,.1);assert.equal(ask(f,'c',1,4.1).status,'queued');
  assert.equal(f.cancel({corridorId:'c',id:'b'}),true);
  assert.equal(poll(f,'c',4.2).status,'granted');assert.equal(f.snapshot('c').draining,false);
});
test('a queued body that becomes too wide cannot later reserve the corridor',()=>{
  const f=make(), a=ask(f,'a',1,0);enter(f,'a',a.token,0);
  ask(f,'b',-1,.1);assert.equal(ask(f,'b',-1,.2,{bodyWidth:2}).status,'too_wide');
  leave(f,'a',a.token,.3);assert.equal(poll(f,'b',.3).status,'unknown');
});
test('a reserved body that becomes too wide loses only its unentered reservation',()=>{
  const f=make(), a=ask(f,'a',1,0);ask(f,'b',-1,.1);
  assert.equal(ask(f,'a',1,.2,{bodyWidth:2}).status,'too_wide');
  assert.equal(f.enter({corridorId:'c',id:'a',token:a.token,now:.2}),false);
  assert.equal(poll(f,'b',.2).status,'granted');
  const g=make(), x=ask(g,'x',1,0);enter(g,'x',x.token,0);
  assert.equal(ask(g,'x',1,.2,{bodyWidth:2}).status,'occupied');
  assert.equal(g.snapshot('c').occupants[0].entered,true);
});
test('an issued token cannot silently change crossing direction',()=>{
  const f=make(), a=ask(f,'a',1,0);enter(f,'a',a.token,0);
  const reversal=ask(f,'a',-1,.1);assert.equal(reversal.status,'occupied');assert.equal(reversal.direction,1);
  assert.equal(f.snapshot('c').direction,1);
});
test('immediate dispatch grants the entire eligible batch, not only requester',()=>{
  const f=make();ask(f,'far',1,0,{distanceToEntrance:9,deferGrant:true});
  ask(f,'middle',1,0,{distanceToEntrance:4,deferGrant:true});
  assert.equal(ask(f,'near',1,0,{distanceToEntrance:1}).status,'granted');
  assert.deepEqual(f.snapshot('c').occupants.map(x=>x.id),['near','middle','far']);
});
test('invalid and backwards times are rejected without clearing actual occupants',()=>{
  const f=make(), a=ask(f,'a',1,2);enter(f,'a',a.token,2);
  assert.throws(()=>f.release({corridorId:'c',id:'a',token:a.token,now:1}),/backwards/);
  assert.throws(()=>f.renew({corridorId:'c',id:'a',token:a.token,now:NaN}),/invalid time/);
  assert.throws(()=>f.flush(1),/backwards/);
  assert.equal(f.snapshot('c').occupants.length,1);
  assert.throws(()=>new FlowTraffic({maxWaitSeconds:Infinity}),/invalid/);
});
test('an expired pre-entry token cannot be used, including after a handoff',()=>{
  const f=make(), a=ask(f,'a',1,0);ask(f,'b',-1,.1);
  assert.equal(poll(f,'b',2).status,'granted');
  assert.equal(f.release({corridorId:'c',id:'a',token:a.token,now:2}),false);
  assert.equal(f.enter({corridorId:'c',id:'a',token:a.token,now:2}),false);
});
console.log(`${passed}/11 R24 fairness tests passed`);
