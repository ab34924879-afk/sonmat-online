// Exercise the real slot-ownership guard. No network or browser storage.
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.argv[2]||'index.html','utf8'),a=html.indexOf('const TAB=(()=>{'),z=html.indexOf('/* cloud save:',a);
assert(a>0&&z>a);
for(const slot of [0,1,2])for(const op of ['expire','expireNoOwner','replace','cancel','otherSlot','clearDevice','takeover']){
  const box={slots:[null,null,null]},other=(slot+1)%3,items=new Map(),events={};
  const localStorage={setItem:(k,v)=>items.set(k,v),getItem:k=>items.get(k)??null};
  const tab=vm.runInNewContext(html.slice(a,z)+';TAB',{ACCT:'qa',SLOT:slot,SKEY:'box',localStorage,readBox:()=>box,addEventListener:(k,f)=>events[k]=f});
  assert(!tab.stale());
  const hero={lv:1,nm:'first',gold:100};
  box.slots[slot]=hero;tab.wrote(hero);localStorage.setItem('box',JSON.stringify(box));
  assert(!tab.stale());
  let stops=0;tab.onlost=()=>stops++;
  if(op==='expire'||op==='expireNoOwner'||op==='clearDevice')box.slots[slot]=null;
  if(op==='replace')box.slots[slot]={lv:1,nm:'second',gold:300};
  if(op==='otherSlot')box.slots[other]={lv:5,nm:'third',gold:150};
  if(op==='takeover')items.set('af-tab:qa:'+slot,'new-tab');
  if(op==='expireNoOwner')items.delete('af-tab:qa:'+slot);
  if(op==='clearDevice')items.clear();else localStorage.setItem('box',JSON.stringify(box));
  const stop=['expire','expireNoOwner','replace','takeover'].includes(op);
  events.storage();assert.equal(tab.stale(),stop,slot+' '+op);assert.equal(stops,+stop);
  if(stop){box.slots[slot]=hero;assert(tab.stale());assert.equal(stops,1)}
}
console.log('21/21');
