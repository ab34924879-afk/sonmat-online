/* node poison.js 출력.jsonl 빌드폴더 엔진 : 독과 회피 사격. 게임의 독침(eproj 'sting')과 물어뜯는 독(mobSkill 'poison')을 그대로 씀. 저절로 도는 HP 회복은 걸음마다 전후 HP 로 갈라 셈 */
const L=require('/tmp/w24/tools/r21/lib'),fs=require('fs');const[,,OUT,dir,eng]=process.argv;
(async()=>{const S=await L.serve(dir);const O=await L.open(S.port,`cls=elf&g=m&lv=30&enh=3&gfx=0&drsmin=1${eng!='-'?'&space='+eng:''}`,{seed:1});
const R=await O.p.evaluate(()=>{window.requestAnimationFrame=()=>0;let s=5;Math.random=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};const G=QA.G,P=G.P,q=x=>window.__qa(x),dt=1/30;window.__dt=dt;QA.crowd(1,'orc');const X=[P.x,P.y];
 window.__qa('('+(()=>{const h=hurt;hurt=function(m,k,g){const b=P.hp,r=h.apply(this,arguments);window.HH&&window.HH(m,b-P.hp);return r}}).toString()+')()');
 const base=()=>{QA.clear();q('mobs.length=0;eproj.length=0;TELE.length=0');P.dead=false;P.dot=null;P.psnF=0;G.place(...X);P.hp=G.maxHp();P.buffs.length=0;for(let i=0;i<5;i++)q('update(window.__dt)')};
 const still=(type,d)=>{const m=G.mk(type,P.x+d,P.y);m.st='idle';m.aggro=false;m.cd=99;m.skCd=99;return m};
 const fire=m=>{window.__m=m;q("eproj.push({x:P.x+.3,y:P.y,m:window.__m,t:0,k:'sting',fx:-1,fy:0,vx:0,vy:0})")};
 /* 한 걸음 돌리고 독이 준 피해를 센다: 직격은 hurt 로 갈라냄 */
 const run=(sec,ev)=>{let dotN=0,dotHP=0,dir=0,n=0,on=0;window.HH=(m,d)=>{dir+=d;n++};for(let f=0;f<Math.round(sec/dt);f++){ev&&ev(f);P.hp=G.maxHp();const d0=P.dot?P.dot.dps:0,d1=dir;P.psnF=0;q('update(window.__dt)');if(P.dot)on++;if(P.psnF===1||P.psnF>.9){dotN++;dotHP+=d0}}window.HH=null;return{맞은수:n,직접피해:Math.round(dir),독틱수:dotN,독피해:dotHP,중독이었던초:+(on*dt).toFixed(1)}};
 const out=[];
 base();{const m=still('scorp',9);out.push({시험:'독침 한 번',...run(8,f=>{if(f===0)fire(m)})})}
 for(const gap of[.5,.8,.97,1.2,1.5,2,2.5,3.5]){base();const m=still('scorp',9),g=Math.round(gap/dt);out.push({시험:'독침을 '+(g*dt).toFixed(2)+'초마다 20초',...run(24,f=>{if(f%g===0&&f*dt<20)fire(m)})})}
 base();{const a=still('bscorp',9),b=still('scorp',9);const r1=run(6,f=>{if(f===0)fire(a)});base();const a2=still('bscorp',9),b2=still('scorp',9);const r2=run(6,f=>{if(f===0)fire(a2);if(f===33)fire(b2)});out.push({시험:'센 독(청동 태엽 전갈) 하나만',...r1},{시험:'센 독 1.1초 뒤 약한 독(붉은 집게 전갈)',...r2})}
 /* 회피 사격 */
 const why=()=>q("(()=>{const r={};try{r.own=1}catch(e){}return r})()");
 for(const kind of['sting','poison'])for(const ev of[0,1]){base();const type=kind==='sting'?'scorp':'spider';P.mp=G.maxMp();P.cds={};let used=null;if(ev){if(!P.learn.includes('sk:evade'))P.learn.push('sk:evade');const k=P.mp;try{G.SKL['sk:evade']().use()}catch(e){used='오류 '+e.message}used=used||(P.cds['sk:evade']>0?'씀':'안 써짐')}
  const hp0=P.hp=G.maxHp();let after=null;if(kind==='sting'){const m=still('scorp',4);window.__m=m;fire(m)}else{const m=G.mk('spider',P.x+.8,P.y);m.cd=99;m.skCd=99;m.act={k:'poison',t:0,wind:.35,sx:m.x,sy:m.y,tx:P.x,ty:P.y,hit:false};window.__m=m}
  let first=null,psn=false,dirHP=0,calls=0,dt0=0;window.HH=(m,d)=>{calls++;dirHP+=d};for(let f=0;f<20;f++){q('update(window.__dt)');if(P.dot&&!psn){psn=true;first=+(f*dt).toFixed(2);dt0=P.dot.dps}}const p=psn;let ticks=0,hp=0;for(let f=0;f<150;f++){const d0=P.dot?P.dot.dps:0;P.psnF=0;q('update(window.__dt)');if(P.psnF>.9){ticks++;hp+=d0}}window.HH=null;out.push({시험:(kind==='sting'?'독침':'거미의 물어뜯는 독')+(ev?' · 회피 사격 쓴 뒤':' · 그냥 맞음'),회피사격:used,공격판정호출:calls,직접피해:Math.round(dirHP),중독됨:p,독틱수:ticks,독피해:hp})}
 return out});
for(const r of R){fs.appendFileSync(OUT,JSON.stringify({빌드:L.commit(dir),엔진:eng,...r})+'\n');console.log(eng,JSON.stringify(r))}console.log(O.err.length);
await O.b.close();S.close()})().catch(e=>{console.log(e);process.exit(1)});
