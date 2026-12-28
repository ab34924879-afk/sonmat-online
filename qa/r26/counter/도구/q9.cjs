const scene=require('./scene.cjs');
function run(seed,kind,mode,hz=30,seconds=24,trace=false){
 const wall=kind=='wall',lane=kind=='lane',boss=kind.startsWith('boss'),door=kind=='door';
 const free=(x,y)=>wall?!(x>345.4&&x<346.35&&Math.abs(y-334)<2.4):lane?Math.abs(y-334)<1.28:door?Math.abs(x-344)>2.2||Math.abs(y-334)<1.02:true;
 const {env,P,mobs:L,put,S,MT,D,A,step,kill,dist,rangeP,rand}=scene(seed,hz,1,mode==="S26"?(process.env.FX||""):"&r28order=1&r28lane="+mode.slice(1)+(process.env.FX||"")+(process.env.FX||""),free);
 let n=lane?22:32,types=['zombie','ogre','zombie','ogre','wwarch'];
 let phase=rand()*6.28;
 if(boss){put(kind=='boss2'?'dlord':'orcl',phase,4.6);L[0].bossUp=true;L[0].lastHit=L[0].upAt=Date.now()}
 for(let i=L.length;i<n;i++){
 let type=types[i%types.length],x,y;
 for(let k=0;k<1000;k++){
   let a=phase+i*2.4+(rand()-.5)*(.4+k*.08),r=3.05+Math.sqrt(i)*.89+.006*k;
   x=Math.cos(a)*r;y=Math.sin(a)*r;
   if(lane||door){x=(i%2?-1:1)*(2.4+Math.floor(i/2)*(lane?1:.68)+rand()*.9+.004*k);y=(rand()-.5)*(lane?2.36:6)}
   if(free(344+x,334+y)&&L.every(m=>Math.hypot(m.x-344-x,m.y-334-y)>.96))break;
   if(k==999)throw Error('layout');
 }
 put(type,Math.atan2(y,x),Math.hypot(x,y))
 }
 const start=L.map(m=>[m.type,m.x,m.y]);let shifts=[],attempts=[],status=[],snapshot=()=>L.map(m=>[m.id,m.type,+m.x.toFixed(4),+m.y.toFixed(4),m._sp.h,m._sp.k,m._sp.g?.slice(0,2),m._sp.o28t,m._sp.nar,m.cd,m.dead]);let f=0,orders=[],heirs=[],u=0,w=0,v=null,old=null,first=null,local=null,bHits=[],hits=0,wallbad=0,blind=0,min=10,slip=0,walk=0,push=[],nearwall=0,pre=0,preheir=0,bmove=0,prev=[],all=[],gap=[],held=0;
 env.hurt=m=>{if(f>14*hz)attempts.push([f,m.id,m.type,+m.x.toFixed(4),+m.y.toFixed(4),!!old?.includes(m),v?D(m,v):null]);if(!env.los(m.x,m.y,P.x,P.y))blind++;if(m.t.boss){bHits.push(f);return}if(old&&!old.includes(m)&&!m.t.ranged){let t=f-14*hz;first??=t;if(D(m,v)<.7)local??=t}hits++};
 for(f=1;f<=seconds*hz;f++){
  if(f===14*hz+1){old=L.filter(m=>!m.t.boss&&!m.t.ranged&&m._sp.h===1).sort((a,b)=>D(a)-D(b));status=snapshot();v=old[0];if(v)kill(v);else old=null;pre=u;preheir=w}
  const was=L.map(m=>({x:m.x,y:m.y,bk:m._sp?.bk||0,ak:m.ak,g:m._sp?.g,k:m._sp?.k,h:m._sp?.h}));
  step();env.eproj.length=0;
  let event=(S.stat.p2order||0)>u;u=S.stat.p2order||0;if(event)orders.push(f);
  if((S.stat.p2heir||0)>w){w++;heirs.push(f)}
  if(event||heirs.at(-1)==f){
   shifts.push({f,event,moved:L.filter(m=>Math.abs(m._sp.o28t-f/hz)<1e-6).map(m=>m.id),newWait:L.filter((m,i)=>was[i].h===2&&m._sp.g&&m._sp.k===2&&was[i].g!==m._sp.g).map(m=>[m.id,m.type,m._sp.g.slice(0,2),was[m.id].x,was[m.id].y]),front:L.filter(m=>!m.dead&&!m.t.ranged&&m._sp.h===1).map(m=>m.id)})}
  for(let i=0;i<L.length;i++){
   let m=L[i],s=m._sp;if(m.dead)continue;let d=D(m,was[i]);
   if(!free(m.x,m.y))wallbad++;
   if(was[i].ak>.3+2/hz&&d>.005&&!m.t.boss)slip++;
   if(f>10*hz&&f<=14*hz&&!m.t.ranged&&!m.t.boss)walk+=d;
   if(m.t.boss)bmove+=d;
   if(event&&s.bk>was[i].bk&&s.bk>f/hz){let forward=free(m.x+s.bx*.45,m.y+s.by*.45);push.push([f,i,m.type,forward,m.x,m.y,s.bx,s.by]);if(!forward)nearwall++}
   if(f>1)for(let j=0;j<i;j++){let o=L[j];if(!o.dead&&Math.abs(m.x-o.x)<3&&Math.abs(m.y-o.y)<3)min=Math.min(min,S.sep(m,o)/S.need(m,o))}
  }
  if(trace&&(event||f%3===0))all.push([f,...L.map(m=>[m.x,m.y,m._sp.h,m._sp.bk,m._sp.g?.slice(),m.ak])])
 }
 return {shifts,attempts,status,seed,kind,mode,hz,seconds,v:v?[v.id,v.type,v.x,v.y]:null,first,local,bHits,bEnd:boss?D(L[0]):null,hits,orders,heirs,pre,preheir,push,nearwall,wallbad,blind,min,slip,walk,bmove,tries:S.stat.p2push||0,again:S.stat.p2again||0,lost:S.stat.p2lost||0,...(trace?{start,all}:{})}
}
if(require.main===module)for(let kind of process.argv[2].split(','))for(let seed=+process.argv[3];seed<=+process.argv[4];seed++)for(let m of process.argv[5].split(','))console.log(JSON.stringify(run(seed,kind,m,+process.argv[6]||30,+process.argv[7]||24,!!process.argv[8])));
module.exports=run;
