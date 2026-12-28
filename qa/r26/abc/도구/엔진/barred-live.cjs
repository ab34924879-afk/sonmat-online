/* 우두머리 하나와 앞줄 12마리의 실제 전투에서 A 와 B(=C)의 판정이 갈린 순간이 얼마나 되고, 때리는지 아닌지까지 바뀌는가 */
const scene=require(process.cwd()+'/out/scene.cjs');const[,,boss,n]=process.argv;const Z={boss,판:0,단계:0,갈림:0,'A만막힘':0,'B만막힘':0,때림이바뀜:0,우두머리공격:0};
for(let i=0;i<+n;i++){const{S,P,put,mobs,step,rand,env}=scene(i+1,[30,60][i&1],1);env.hurt=m=>{if(m===mobs[0])Z.우두머리공격++};put(boss,rand()*6.28,4);const b=mobs[0];b.bossUp=true;b.lastHit=b.upAt=1;b.skCd=99;for(let k=0;k<12;k++)put(['orc','zombie','ogre','skel'][k&3],rand()*6.28,2+k*.25);Z.판++;const hz=[30,60][i&1];
 for(let f=0;f<20*hz;f++){if(f%(4*hz)===0&&f){const w=rand()*6.28;P.x+=Math.cos(w)*.6;P.y+=Math.sin(w)*.6}step();const A=!!S.dbgx.barA(b),B=!!S.barred(b);Z.단계++;if(A!==B){Z.갈림++;A?Z.A만막힘++:Z.B만막힘++;const keep=S.barred,h=!!S.bossHit(b);S.barred=S.dbgx.barA;const g=!!S.bossHit(b);S.barred=keep;if(g!==h)Z.때림이바뀜++}}}
console.log(JSON.stringify(Z));
