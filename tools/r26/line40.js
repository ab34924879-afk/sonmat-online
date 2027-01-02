// node tools/r26/line40.js .   (X=&r40=0 for comparison)
const {boot,Q}=require('./boot37.js');
const assert=require('node:assert/strict');
const totals={cases:0,miss:0,bad:0,outside:0,late:0,movedDuringShot:0,latestFirst:0,reflows:0,examples:[]};
for(const hz of [30,60])for(const deg of [0,15,30,45,60,75,90,135,180,225,270,315])
for(const width of [1.3,1.7,2.4])for(const gap of [1.1,1.65])for(const name of ['wwarch','garch','bandit','orca']){
  const e=boot(Q),rad=deg*Math.PI/180,u=Math.cos(rad),v=Math.sin(rad);
  e.st.lane=[rad,width/2,0];
  const line=[0,1,2].map(i=>{
    const d=5.19+i*gap;
    const m=e.mob(name,u*d,v*d,{ranged:5.5,spd:2});
    m.cd=0;return m;
  });
  let fail=false;
  e.run(line,20,{fps:hz,each:(m,t)=>{
    if(!e.g.free(m.x,m.y))totals.outside++;
    if(m.hits&&m.first==null)m.first=t;
    if(m.ak>.3&&m.ak<1&&m.went>.001)totals.movedDuringShot++;
  }});
  for(const m of line){
    if(!m.hits){totals.miss++;fail=true}
    else{
      totals.latestFirst=Math.max(totals.latestFirst,m.first);
      if(m.first>10)totals.late++;
    }
    totals.bad+=m.bad||0;
  }
  if(fail&&totals.examples.length<15)totals.examples.push({hz,deg,width,gap,name,hits:line.map(m=>m.hits||0)});
  totals.cases++;
  totals.reflows+=e.S.stat.advance40||0;
}
console.log(JSON.stringify(totals));
assert.equal(totals.outside+totals.bad+totals.movedDuringShot,0);
if(!Q.includes('r40=0'))assert.equal(totals.miss+totals.late,0);
