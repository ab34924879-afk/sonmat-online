/* node tools/r26/tele.js 출력.jsonl 빌드폴더 우두머리들 시드들 [초=60] : 우두머리 기술 예고(바닥 표시) 동안 뒤에서 기다리는 몬스터가 움직이는가. 실제 게임, 기술 켬, 기사는 가만히, HP 는 단계마다 채움.
   예고 중 = act.t < act.wind. 평소 = 우두머리가 기술을 쓰지 않을 때. 걸음 = 앞줄이 아닌 근접 몬스터 한 마리가 1초에 걸은 칸 */
const L=require('../r21/lib'),fs=require('fs');const[,,OUT,dir,bosses,seeds,sec=60]=process.argv;
(async()=>{const S=await L.serve(dir);const O=await L.open(S.port,'cls=knight&g=m&lv=30&enh=3&gfx=0&drsmin=1&space=e12',{seed:1});
await O.p.evaluate(()=>{window.requestAnimationFrame=()=>0;const q=x=>window.__qa(x);QA.crowd(1,'orc');q('('+(()=>{const h=hurt;hurt=function(m){const b=P.hp,r=h.apply(this,arguments);if(window.HH)window.HH(m,b-P.hp);return r}}).toString()+')()')});
for(const boss of bosses.split(','))for(const seed of seeds.split(',')){const r=await O.p.evaluate(([boss,seed,sec])=>{let s=seed*7919;Math.random=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
 const G=QA.G,P=G.P,q=x=>window.__qa(x),hz=30;window.__dt=1/hz;QA.clear();q('mobs.length=0;eproj.length=0;TELE.length=0');P.dead=false;P.dot=null;G.hold(null);G.target=null;G.place(344,334);q('update(window.__dt)');SPACE.reset&&SPACE.reset();const M=[];
 const put=(t,a,d)=>{const m=G.mk(t,P.x+Math.cos(a)*d,P.y+Math.sin(a)*d);m.st='chase';m.aggro=true;M.push(m);return m};const a0=Math.random()*6.28,b=put(boss,a0,4);b.bossUp=true;b.lastHit=b.upAt=Date.now();for(let i=1;i<32;i++)put(['zombie','ogre'][i%2],a0+i*2.4,3+Math.sqrt(i)*.9);
 let hits=0,hp=0;window.HH=(m,d)=>{hits++;if(d>0)hp++};const R={예고:[0,0,0],평소:[0,0,0]},kinds={};let casts=0,was=false;
 for(let f=0;f<(sec+8)*hz;f++){P.hp=G.maxHp();P.dead=false;b.lastHit=Date.now();for(const m of M)if(!m.dead){m.hp=m.t.hp;if(m!==b)m.skCd=99}const old=M.map(m=>[m.x,m.y]),o0=SPACE.stat.p2order||0;
  if(f>8*hz&&f%(4*hz)===0){const v=M.filter(m=>!m.dead&&m.type==='zombie'&&m._sp.h===1).sort((x,y)=>Math.hypot(x.x-P.x,x.y-P.y)-Math.hypot(y.x-P.x,y.y-P.y))[0];if(v){window.__m=v;q('kill(window.__m)');v.resp=1e9;put('zombie',a0+f,7)}}
  q('update(window.__dt)');if(f<8*hz)continue;const w=!!(b.act&&b.act.t<(b.act.wind||0));if(w&&!was){casts++;kinds[b.act.k]=(kinds[b.act.k]||0)+1}was=w;if(b.act&&!w)continue;const k=R[w?'예고':'평소'];k[2]+=(SPACE.stat.p2order||0)-o0;
  old.forEach((p,i)=>{const m=M[i];if(m===b||m.dead||!m._sp||m._sp.h===1||Math.hypot(m.x-P.x,m.y-P.y)>5)return;k[0]+=Math.hypot(m.x-p[0],m.y-p[1]);k[1]++})}
 window.HH=null;return{예고횟수:casts,기술:kinds,예고중걸음:+(R.예고[0]/R.예고[1]*hz).toFixed(3),평소걸음:+(R.평소[0]/R.평소[1]*hz).toFixed(3),예고중지시:R.예고[2],평소지시:R.평소[2],공격시도:hits,HP감소:hp}},[boss,+seed,+sec]);
 fs.appendFileSync(OUT,JSON.stringify({빌드:dir,boss,seed:+seed,...r})+'\n');console.log(dir.split('/').pop(),boss,seed,JSON.stringify(r))}
console.log('오류',O.err.length,O.err[0]||'');await O.b.close();S.close();process.exit(0)})().catch(e=>{console.log(e);process.exit(1)});
