const scene=require('./scene.cjs');
function run(type,hz,deg,w,offset,limit=30,flags='',kind='straight'){
 const c=Math.cos(deg*Math.PI/180),s=Math.sin(deg*Math.PI/180);
 const free=(x,y)=>{let v=-(x-344)*s+(y-334)*c+offset,t=(x-344)*c+(y-334)*s;return Math.abs(v)<w || kind==='posts'&&Math.abs(t-.5)>.18};
 const {env,P,mobs,put,S,MT,D,A,step,kill,dist,rangeP}=scene(3,hz,1,flags,free);
 put(type,deg*Math.PI/180,3.5);let b=mobs[0],first=null,nar=null,hits=0,f=0,min=99,blocked=0,ex=0;
 env.hurt=m=>{if(!first)first=f;hits++};
 for(f=1;f<=limit*hz;f++){
  step();if(!free(b.x,b.y))ex++;if(b._sp.nar&&!nar)nar=f;
  min=Math.min(min,S.heroBody(b));if(!env.los(b.x,b.y,P.x,P.y))blocked++;
  if(hits>=1)break
 }
 const dx=b.x-P.x,dy=b.y-P.y;
 return {type,hz,deg,w,offset,kind,flags,limit,first,nar,ex,blocked,min,d:D(b),angle:A(b)*180/Math.PI,reach:S.reach(b),h:b._sp.h,x:(dx-dy)*32,y:(dx+dy)*16}
}
module.exports=run;
if(require.main===module)for(let k of process.argv[2].split(','))for(let w of [.36,.56,.7,.92,1.1])for(let d of [30,37.5,45,52.5,60])for(let o of [-.8,-.4,0,.4,.8]) console.log(JSON.stringify(run(k,30,d,w,o*w)))
