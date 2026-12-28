const scene=require('./scene.cjs');
function run(hz,kind,i=4,flags=''){
 const {env,P,mobs,put,S,D,A,step,kill,dist,rangeP}=scene(1,hz,1,flags);
 const a=i*Math.PI/8;put('dlord',a,4);let b=mobs[0];b.bossUp=true;b.lastHit=b.upAt=Date.now();b.skCd=99;put('orc',a,1.1);
 let f=0,R=[],after=[],prev=null;
 env.NET.list=()=>R;
 env.hurt=m=>{if(f>3*hz&&m===b){let q=S.barred(b);after.push({f,d:D(m),bt:m._sp.bt,margin:rangeP(m)-dist(P,m),id:q?.id??null,blocked:q?.type??null,xy:q?[q.x,q.y]:null,alive:mobs.filter(z=>!z.dead).length,xyBoss:[m.x,m.y]})}};
 for(f=1;f<=15*hz;f++){
  step();if(f===3*hz){let o=mobs[1];prev={x:o.x,y:o.y,d:D(o),bt:b._sp.bt,dist:D(b)};if(kind!='live')kill(o);
   if(kind==='folk'||kind==='late')R.push({dx:o.x,dy:o.y,v:{h:100}});
  }if(kind==='late'&&f===7*hz)R=[]
 }
 return {kind,hz,i,prev,after}
}
if(require.main===module)for(let hz of [30,60])for(let i of [1,4,5,7,15])for(let k of ['live','dead','folk','late']) console.log(JSON.stringify(run(hz,k,i)))
