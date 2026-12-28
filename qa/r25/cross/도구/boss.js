/* node boss.js 출력.jsonl 빌드폴더 엔진 종류들 : 우두머리 한 마리를 여덟 방향 3칸에서 다가오게 하고 20초 동안 기본 공격 수와 멈춘 거리를 잰다. 기술은 막지 않음. 캐릭터는 가만히, HP 채움.
   멈춘거리칸: 마지막 10초의 중심 거리 중앙값. 사거리칸: 그 방향에서 엔진이 인정하는 가장 먼 거리(SPACE.reachAt 이 없으면 비움). 몸간격px/필요px: 캐릭터와 몸 사이(SPACE.heroSep/heroNeed) */
const L=require('/tmp/w24/tools/r21/lib'),fs=require('fs');const[,,OUT,dir,eng,types]=process.argv;
(async()=>{const S=await L.serve(dir);const O=await L.open(S.port,`cls=knight&g=m&lv=30&enh=3&gfx=0&drsmin=1${eng!='-'?'&space='+eng:''}`,{seed:1});
for(const type of types.split(','))for(let a=0;a<8;a++){const r=await O.p.evaluate(([type,a])=>{window.requestAnimationFrame=()=>0;let s=a+1;Math.random=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
 const G=QA.G,P=G.P,q=x=>window.__qa(x),dt=1/30;window.__dt=dt;if(!window.WQ){window.WQ=1;window.__qa('('+(()=>{const h=hurt;hurt=function(m,k,g){if(window.LOGH)window.LOGH(m,m&&m.act?m.act.k:'기본');return h.apply(this,arguments)}}).toString()+')()')}
 QA.clear();q('mobs.length=0;eproj.length=0;TELE.length=0');P.dead=false;P.dot=null;for(let i=0;i<10;i++)q('update(window.__dt)');if(!window.PL){QA.crowd(1,'orc');window.PL=[P.x,P.y];QA.clear();q('mobs.length=0')}G.place(...window.PL);
 const b=a*Math.PI/4,m=G.mk(type,P.x+Math.cos(b)*3,P.y+Math.sin(b)*3);m.bossUp=true;m.lastHit=m.upAt=Date.now();const H={};window.LOGH=(o,k)=>{if(o===m)H[k]=(H[k]||0)+1};const D=[],SP=window.SPACE&&SPACE.on;let sep=null;
 for(let f=0;f<600;f++){P.hp=G.maxHp();m.hp=m.t.hp;G.target=null;G.hold(null);q('update(window.__dt)');if(f>300)D.push(Math.hypot(m.x-P.x,m.y-P.y))}
 window.LOGH=null;D.sort((x,y)=>x-y);return{맞힘:H,멈춘거리칸:+D[D.length>>1].toFixed(2),방향각:+(Math.atan2(m.y-P.y,m.x-P.x)*180/Math.PI).toFixed(0),자리h:m._sp&&m._sp.h,몸간격px:SP?+SPACE.heroSep(m).toFixed(1):null,필요px:SP?+SPACE.heroNeed(m).toFixed(1):null,그자리에서때릴수있나:SP?SPACE.fits(m,m.x,m.y):null,밀린칸:+Math.hypot(P.x-window.PL[0],P.y-window.PL[1]).toFixed(1)}},[type,a]);
 fs.appendFileSync(OUT,JSON.stringify({빌드:L.commit(dir),엔진:eng,종류:type,처음방향:a*45,...r})+'\n');console.log(eng,type,a*45,JSON.stringify(r))}
await O.b.close();S.close()})().catch(e=>{console.log(e);process.exit(1)});
