const scene=require('./scene.cjs');
const hz=30,seed=922;
for(let mode of ['s','e12','e13','e14']){
 const {env,put,step,mobs:L,rand,S}=scene(seed,hz,1,'&r28order=1');
 S.set(mode);
 const a=rand()*6.28;put('dlord',a,4.6);L[0].bossUp=true;L[0].lastHit=L[0].upAt=Date.now();
 for(let i=1;i<32;i++){
  for(let k=0;k<1000;k++){
   const b=a+i*2.4+(rand()-.5)*(.4+k*.08),r=3.05+Math.sqrt(i)*.89+.006*k;
   if(L.every(m=>Math.hypot(m.x-344-Math.cos(b)*r,m.y-334-Math.sin(b)*r)>.96)){put(['zombie','ogre','zombie','ogre','wwarch'][i%5],b,r);break}
  }
 }
 env.hurt=()=>{};for(let i=0;i<420;i++){step();env.eproj.length=0}
 console.log(JSON.stringify({seed,mode:S.mode,order:S.stat.p2order||0,heir:S.stat.p2heir||0}))
}
