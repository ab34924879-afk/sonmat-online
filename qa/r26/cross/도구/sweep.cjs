const scene=require('./scene.cjs'),lite='&r21rest=0&r22gap=0&r22goon=0&r22jam=0&r22loose=0&r22rev=0&r26next=0';
function run(seed,flags,limit,width=.56,n=6,hz=30,gap=1.86){
 const {env,P,mobs,put,S,MT,D,A,step,kill,rand}=scene(seed,hz,1,flags);
 const a=seed%16*Math.PI/8,c=Math.cos(a),s=Math.sin(a);
 const free=(x,y)=>Math.abs((x-P.x)*s-(y-P.y)*c)<width;
 env.free=free;env.solid=(x,y)=>!free(x,y);
 const type=['orc','ogre','yeti','igolem','mgolem','gargo'][Math.floor(seed/96)%6];
 for(let j=0;j<n;j++){let x=1.9+j*gap,y=(rand()-.5)*Math.min(width,2);put(j%2&&seed%3===1?'orc':type,a+Math.atan2(y,x),Math.hypot(x,y))}
 let f=0,first=-1,next=-1,killed=[],hits=0;env.hurt=m=>{hits++;if(first<0)first=f;if(f>=300&&next<0)next=f};
 let minPair=99,minHero=99,start=mobs.map(m=>[m.x,m.y]),frameOne,quiet=0,longest=0,prev=null,span=0,wall=0;for(;f<limit*hz;f++){
 step();if(!f)frameOne=mobs.map(m=>[m.x,m.y]);for(const m of mobs){minHero=Math.min(minHero,S.heroBody(m)); for(const o of mobs)if(o.id<m.id)minPair=Math.min(minPair,S.sep(m,o)/S.need(m,o))} if(first>=0)break;
 let d=prev?Math.max(...mobs.map((m,i)=>D(m,prev[i]))):1;prev=mobs.map(m=>({x:m.x,y:m.y}));quiet=d<1e-8?quiet+1:0;longest=Math.max(quiet,longest);
 for(const m of mobs)if(!free(m.x,m.y))wall++
 }
 return {gap,minPair,minHero,start,frameOne,seed,flags,limit,hz,n,stillSeconds:longest/hz,type,width,first,next,killed,hits,span,wall,rev:S.stat.revive||0,loose:S.stat.loosen||0,end:mobs.filter(m=>!m.dead).map(m=>[m.id,m.type,D(m),m._sp.h,m._sp.tight,m.st,m.x,m.y,S.can(m),S.reach(m),S.heroBody(m)])}
}
const [,,a0,b0,F,lim='30',ns='1,6',hz='30']=process.argv;for(let i=+a0;i<+b0;i++)for(const n of ns.split(',')){const w=[.31,.56,.7,.84,1.2,99][Math.floor(i/16)%6];const r=run(i,F==='-'?'':F,+lim,w,+n,+hz);console.log(JSON.stringify({i,type:r.type,w,n:+n,deg:i%16*22.5,first:r.first,still:r.stillSeconds,minPair:+r.minPair.toFixed(3),minHero:+r.minHero.toFixed(3),wall:r.wall,end:r.first<0?r.end.map(e=>[e[1],+e[2].toFixed(2),e[3],+e[9].toFixed(2)]):0}))}