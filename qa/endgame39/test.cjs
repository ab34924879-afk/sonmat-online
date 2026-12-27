const assert=require('node:assert/strict')
const {jobs,create,credit,craft,equip,damage,awards,stages,regions}=require('./rules.js')
const event={id:'a',level:39,type:'sgolem',region:3,owner:true,valid:true,roll:.0005}
for(const job of Object.keys(jobs)){
 const s=create(job,500000)
 for(const invalid of [{level:38},{type:'other'},{region:0},{summon:true},{duel:true},{owner:false},{valid:false},{roll:1},{id:''}])
  assert(!credit(s,{...event,...invalid}))
 assert(credit(s,event));assert(!credit(s,event));assert.equal(s.materials[3],4)
 assert(!craft(s,0,'forge',true))
 for(let i=2;i<=2499;i++)assert(credit(s,{...event,id:'s'+i}))
 assert.equal(s.patterns.length,0)
 credit(s,{...event,id:'s2500'});assert.deepEqual(s.patterns,['sgolem'])
 credit(s,{...event,id:'s2501',roll:0});assert.equal(s.patterns.length,1)
 for(const [region,r] of regions.entries()){
  for(const [type] of r.slice(5))for(let n=0;n<8000;n++)
   credit(s,{...event,type,region,id:type+n,roll:0})
  credit(s,{...event,type:r[3],region,id:r[3]})
 }
 assert.equal(s.patterns.length,8);assert.equal(s.bosses.length,4)
 assert.equal(awards(s).length,10)
 const hit={type:'igolem',level:39,direct:true,weapon:jobs[job][2]+'+3',damage:100}
 assert.equal(damage(s,hit),100)
 s.gold=49999
 assert(!craft(s,0,'forge',true));assert.equal(s.gold,49999)
 s.gold=500000
 assert(!craft(s,0,'forge',false));assert(!craft(s,0,'both',true))
 assert(craft(s,0,'forge',true));assert(!craft(s,0,'forge',true));assert.equal(s.gold,450000)
 assert.equal(damage(s,hit),105);assert(!equip(s,'tomb',true))
 for(const bad of [{type:'gskel'},{type:'tgolem'},{weapon:'other'},{level:38},{guard:true},{boss:true},{duel:true},{summon:true},{direct:false}])assert.equal(damage(s,{...hit,...bad}),100)
 assert(craft(s,1,'',true));assert(!equip(s,'tomb',false));assert(equip(s,'tomb',true))
 assert.equal(damage(s,hit),100);assert.equal(damage(s,{...hit,type:'gwraith'}),105)
 assert(craft(s,2,'',true));assert.equal(s.gold,0);assert.equal(awards(s).length,11)
 assert(!craft(s,3,'',true));credit(s,{...event,id:'later'});assert.deepEqual(s.materials,[0,0,0,0])
 const solo=create(job,500000)
 for(const [region,r] of regions.entries())for(let n=0;n<8000;n++)
  credit(solo,{...event,region,type:r[5][0],id:region+'-'+n,roll:.99})
 for(let i=0;i<3;i++)assert(craft(solo,i,'tomb',true))
 assert.equal(solo.bosses.length,0);assert.equal(solo.stage,3)
 console.log(job,'ok')
}
