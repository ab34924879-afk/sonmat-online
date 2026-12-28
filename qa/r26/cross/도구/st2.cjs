const scene=require('./scene.cjs'),lite='&r21rest=0&r22gap=0&r22goon=0&r22jam=0&r22loose=0&r22rev=0&r26next=0';
function run(seed,flags,limit){
 const hz=30,{env,P,mobs,put,S,MT,D,A,step,kill,rand}=scene(seed,hz,1,flags);
 const a=seed%16*Math.PI/8,c=Math.cos(a),s=Math.sin(a),width=[.31,.56,.84,1.2,2,99][Math.floor(seed/16)%6],n=6;
 const free=(x,y)=>Math.abs((x-P.x)*s-(y-P.y)*c)<width;
 env.free=free;env.solid=(x,y)=>!free(x,y);
 const type=['orc','ogre','yeti','igolem','mgolem','gargo'][Math.floor(seed/96)%6];
 for(let j=0;j<n;j++){let x=1.9+j*1.86,y=(rand()-.5)*Math.min(width,2);put(j%2&&seed%3===1?'orc':type,a+Math.atan2(y,x),Math.hypot(x,y))}
 let f=0,first=-1,next=-1,killed=[],hits=0;env.hurt=m=>{hits++;if(first<0)first=f;if(f>=300&&next<0)next=f};
 let last,span=0,wall=0;for(;f<limit*hz;f++){
 if(f===300)for(let m of mobs)if(m._sp.h===1){kill(m);killed.push(m.id)}
 step();if(next>=0)break;
 if(f===hz*(limit-5))last=mobs.map(m=>[m.x,m.y]);if(last)for(const m of mobs)if(!m.dead)span=Math.max(span,Math.hypot(m.x-last[m.id][0],m.y-last[m.id][1]));
 for(const m of mobs)if(!free(m.x,m.y))wall++
 }
 return {seed,flags,limit,type,width,first,next,killed,hits,span,wall,rev:S.stat.revive||0,loose:S.stat.loosen||0,end:mobs.filter(m=>!m.dead).map(m=>[m.id,m.type,D(m),m._sp.h,m._sp.tight,m.st,m.x,m.y])}
}
for(let i=+process.argv[2];i<+process.argv[3];i++)console.log(JSON.stringify(run(i,process.argv[4]==='lite'?lite:'',25)));
