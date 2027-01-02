// Actual QA game update, cooldowns and arrow spawning. No artificial attack
// flags. The narrow cases add two parallel boundaries to the field.
const L=require('../r21/lib'),assert=require('node:assert/strict');
(async()=>{
  const S=await L.serve('r25');
  const O=await L.open(S.port,'cls=knight&g=m&lv=30&enh=3&gfx=0&drsmin=1&tod=day&space=e12&r26size=1&r31flow=1&palmfollow=1&palmfill=1'+(process.env.X||''),{seed:1});
  const data=await O.p.evaluate(()=>{
    window.requestAnimationFrame=()=>0;
    const G=QA.G,P=G.P,q=window.__qa;
    const rows=[],arrows=q('eproj');
    QA.crowd(1,'orc');QA.clear();
    q('{const original=free;free=function(x,y,...opts){return (!window.__lane||window.__lane(x,y))&&original.call(this,x,y,...opts)}}');
    const rawUpdate=q('dt=>update(dt)');
    for(const hz of [30,60])for(const angle of [0,15,45,90,135,225,315])for(const width of [0,1.3,1.7])for(const gap of [1.1,1.65]){
      window.__lane=null;QA.clear();q('mobs.length=0;eproj.length=0;TELE.length=0');
      P.dead=false;P.mv=P.pend=null;P.buffs.length=0;P.dot=null;G.hold(null);G.target=null;
      G.place(334,344);SPACE.set('e12');rawUpdate(1/hz);
      const x=P.x,y=P.y,c=Math.cos(angle*Math.PI/180),s=Math.sin(angle*Math.PI/180);
      if(width)window.__lane=(a,b)=>Math.abs((b-y)*c-(a-x)*s)<width/2;
      const units=[];
      for(let i=0;i<3;i++){
        const d=5.19+gap*i,m=G.mk('wwarch',x+c*d,y+s*d);
        m.st='chase';m.aggro=true;m.cd=0;m.skCd=99;units.push(m);
      }
      const seen=new WeakSet(),r={hz,angle,width,gap,shots:[0,0,0],first:[null,null,null],invalid:0,out:0,range:SPACE.reach(units[0]),cd:units[0].t.cd};
      for(let i=0;i<hz*20;i++){
        P.hp=G.maxHp();G.target=null;
        for(const m of units){m.hp=m.t.hp;m.skCd=99;m.aggro=true}
        rawUpdate(1/hz);
        for(const a of arrows){
          const j=units.indexOf(a.m);if(j<0||seen.has(a))continue;
          seen.add(a);r.shots[j]++;r.first[j]??=i/hz;
          if(!SPACE.can(a.m))r.invalid++;
        }
        if(width)for(const m of units)if(!window.__lane(m.x,m.y))r.out++;
      }
      rows.push(r);
    }
    return rows;
  });
  const fails=data.filter(x=>x.invalid||x.out||x.shots.includes(0));
  console.log(JSON.stringify({cases:data.length,failures:fails.length,errs:O.err,rows:data}));
  await O.b.close();S.close();
  assert.equal(O.err.length,0);
  if(!process.env.X)assert.equal(fails.length,0);
})().catch(e=>{console.error(e);process.exit(1)});
