const fs=require('fs'),scene=require('./scene.cjs');
for(let file of [17,97,177])for(const r of fs.readFileSync('out/edge'+file+'.jsonl','utf8').trim().split('\n').map(JSON.parse)){
 for(let {id,best,count} of r.spots){if(count||!best)continue;
 let {S,mobs,P,step,put}=scene(1,30,1);
 for(let [i,k,x,y]of r.end)put(k,Math.atan2(y-P.y,x-P.x),Math.hypot(x-P.x,y-P.y));
 step();for(let [i,k,x,y,dead,h,big1]of r.end)Object.assign(mobs[i],{x,y,dead}),Object.assign(mobs[i]._sp,{h,big1});
 const o=mobs[id],m={...o,_sp:{...o._sp}};
 function check(a,d){
  const t=a*Math.PI/180,u=Math.cos(t),v=Math.sin(t);
  m.x=P.x+u;m.y=P.y+v;d??=S.reach(m)*.985*.999;
  m.x=P.x+u*d;m.y=P.y+v*d;
  const q=Math.min(...mobs.filter(z=>!z.dead&&z!==o).map(z=>S.sep(m,z)/S.need(m,z)));
  const hero=S.heroBody(m),ok=q>=1&&hero>=1&&S.fits(m,m.x,m.y)&&S.can(m);
  return {a,d,q,hero,ok}
 }
 const original=check(best.deg,best.d);const grid=[];
 for(let i=0;i<16;i++)for(let f of [.03,.5,.97])grid.push(check((i+f)*.39269908*180/Math.PI));
 const near=[];for(let i=-120;i<=120;i++){const a=best.deg+i*.01;let z=check(a);if(z.ok)near.push(a)}
 console.log(JSON.stringify({seed:r.seed,id,original,gridOK:grid.filter(z=>z.ok),near,nearest:grid.sort((a,b)=>Math.abs(a.a-best.deg)-Math.abs(b.a-best.deg))[0]}))
 }
}
