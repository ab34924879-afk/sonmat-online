const scene=require('./scene.cjs');
for(const type of ['dlord','orcl','flord','kscorp'])for(let i=0;i<16;i++)for(const hz of [30,60])for(let size of [1,0]){
 const a=i*Math.PI/8,{env,P,mobs,put,S,MT,D,A,step,kill,dist,rangeP}=scene(1,hz,size);
 put(type,a,4);const b=mobs[0];b.bossUp=true;b.lastHit=b.upAt=Date.now();b.skCd=99;
 put('orc',a,1.1);let f=0,removed=0,hits=[],snap=()=>({f,d:D(b),bt:b._sp.bt,margin:rangeP(b)-dist(P,b),contact:S.contact(b),alive:mobs.filter(o=>!o.dead).length,bossHit:S.bossHit(b),x:b.x,y:b.y});
 env.hurt=m=>{if(m===b)hits.push(snap())};
 for(;f<15*hz;f++){step();if(f===3*hz-1){removed=snap();kill(mobs[1])}}
 console.log(JSON.stringify({type,i,hz,size,removed,hits}));
}
