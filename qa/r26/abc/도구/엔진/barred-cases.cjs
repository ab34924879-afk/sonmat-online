/* 다른 플레이어, 죽은 몬스터, 이동 중인 몬스터, 사라지는 중: 막힘으로 세는지. A 와 B(=C) */
const scene=require(process.cwd()+'/out/scene.cjs');
for(const boss of['dlord','flord','orcl'])for(const kind of['산 앞줄','죽은 앞줄','다른 플레이어','옆으로 비켜 가는 앞줄','뒤에 있는 몬스터']){let r={A:0,B:0,n:0,못때림:0};for(let i=0;i<16;i++){const{S,P,mobs,put,step,kill,env}=scene(i+1,30,1),a=i*Math.PI/8;let hit=0;env.hurt=m=>{if(m===mobs[0])hit++};let R=[];env.NET.list=()=>R;put(boss,a,4);const b=mobs[0];b.bossUp=true;b.lastHit=b.upAt=1;b.skCd=99;put('orc',kind==='뒤에 있는 몬스터'?a+Math.PI:a,1.1);const o=mobs[1];for(let f=0;f<120;f++)step();
 if(kind==='죽은 앞줄')kill(o);if(kind==='다른 플레이어'){R=[{dx:o.x,dy:o.y,v:{h:100}}];kill(o)}
 if(kind==='옆으로 비켜 가는 앞줄'){const w=a+1.2;o.x=P.x+Math.cos(w)*1.3;o.y=P.y+Math.sin(w)*1.3}
 step();r.n++;r.A+=!!S.dbgx.barA(b);r.B+=!!S.barred(b);hit=0;for(let f=0;f<300;f++)step();r.못때림+=!hit}
 console.log(JSON.stringify({boss,kind,...r}))}
