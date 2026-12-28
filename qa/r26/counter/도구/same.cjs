/* 스위치를 끄면 앞 판과 똑같은가: 움직임 전부를 해시로 대조. ENGINE=파일 node out/same.cjs 크기(0|1) 덧붙일주소 */
const scene=require('./scene.cjs'),c=require('crypto');const size=+process.argv[2],fl=process.argv[3]||'',h=c.createHash('sha1');
for(let seed=1;seed<=12;seed++)for(const hz of[30,60]){const narrow=seed%3===0,wall=seed%3===1,free=(x,y)=>narrow?Math.abs(y-334)<1.1:wall?!(x>345.4&&x<346.35&&Math.abs(y-334)<2.4):true;const{P,mobs,S,put,step,env,kill,rand}=scene(seed,hz,size,fl,free);let n=0;env.dk1Path=()=>false;env.gridPath=()=>[];env.hurt=m=>{n++;h.update(m.id+',')};const T=['dlord','zombie','ogre','orc','wwarch','igolem'];for(let i=0;i<24;i++)for(let k=0;k<400;k++){const a=rand()*6.28,d=1.6+rand()*6,x=P.x+Math.cos(a)*d,y=P.y+Math.sin(a)*d;if(free(x,y)&&mobs.every(m=>Math.hypot(m.x-x,m.y-y)>1)){put(T[i%6],a,d);break}}
 for(const m of mobs)if(m.t.boss){m.bossUp=true;m.lastHit=m.upAt=Date.now()}
 for(let f=0;f<20*hz;f++){if(f===10*hz){const v=mobs.filter(m=>m._sp&&m._sp.h===1&&!m.t.boss)[0];if(v)kill(v)}step();env.eproj.length=0;for(const m of mobs)h.update(m.x+','+m.y+';')}}
console.log(process.env.ENGINE,size,fl,h.digest('hex'));
