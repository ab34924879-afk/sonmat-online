/* node tools/r26/turnback33.js 빌드폴더 주소
   무기를 든 직후 캐릭터가 방향을 바꿔 물러날 때 공격 그림 번호가 유한한 수인지 (GPT의 R32 재검수 조건).
   조이스틱 (1,.5) .35초, 반대 0~5프레임, 공격 준비가 끝난 오크를 1.178~1.199칸에 놓고 한 프레임 중립, 그 뒤 정지 또는 후퇴 .32초. 30·60Hz 192가지 */
const L=require('../r21/lib');const[,,dir,extra]=process.argv;
(async()=>{const S=await L.serve(dir),O=await L.open(S.port,'cls=knight&g=m&lv=30&enh=3&gfx=0&drsmin=1&tod=day'+extra,{seed:1});const r=await O.p.evaluate(()=>{window.requestAnimationFrame=()=>0;const G=QA.G,P=G.P,q=x=>window.__qa(x),joy=q('joy'),out={조건:0,든것:0,비정상:0,예:[]};QA.crowd(1,'orc');
 for(const hz of[30,60])for(let rev=0;rev<6;rev++)for(let di=0;di<8;di++)for(const back of[0,1]){window.__dt=1/hz;QA.clear();q('mobs.length=0;eproj.length=0');P.dead=false;P.mv=P.pend=null;G.hold(null);G.target=null;G.place(334,344);const step=(x,y)=>{joy.x=x;joy.y=y;P.hp=G.maxHp();q('update(window.__dt)')};
  for(let f=0;f<Math.round(.35*hz);f++)step(1,.5);for(let f=0;f<rev;f++)step(-1,-.5);const d=1.178+di*.003,m=G.mk('orc',P.x+d,P.y);m.st='chase';m.aggro=true;m.cd=0;m.skCd=99;const tr=[];let up=0,bad=0;
  for(let f=0;f<1+Math.round(.32*hz);f++){step(...(f&&back?[-1,-.5]:[0,0]));m.aggro=true;if(m.st!=='chase')m.st='chase';const k=FEEL2.frame(m,q('time'),q('mobH')(m),true);if(!Number.isFinite(k))bad=1;else if(k>=0)up=1;tr.push([+Math.hypot(m.x-P.x,m.y-P.y).toFixed(3),String(k)])}
  out.조건++;out.든것+=up;out.비정상+=bad;if(bad&&out.예.length<2)out.예.push([hz,rev,d,back,tr.slice(0,6)])}return out});
 console.log(dir,extra,JSON.stringify({...r,오류:O.err}));process.exit(0)})().catch(e=>{console.log('ERR',e.message);process.exit(1)});
