/* node tools/r26/line34.js 빌드폴더 주소
   궁수 둘이 일렬로 섰을 때 뒤 궁수도 쏘는가 (GPT의 R33 재검수 조건). 평지, 앞 5.19칸, 뒤는 사거리 밖 0.6 또는 1.4칸, 두 축, 30·60Hz, 10초. 쏜 수와 뒤가 처음 쏜 때 */
const L=require('../r21/lib');const[,,dir,extra]=process.argv;
(async()=>{const S=await L.serve(dir),O=await L.open(S.port,'cls=knight&g=m&lv=30&enh=3&gfx=0&drsmin=1&tod=day'+extra,{seed:1});const r=await O.p.evaluate(()=>{window.requestAnimationFrame=()=>0;const G=QA.G,P=G.P,q=x=>window.__qa(x),out=[];QA.crowd(1,'orc');
 for(const hz of[30,60])for(const ax of[0,1])for(const gap of[.6,1.4]){window.__dt=1/hz;QA.clear();q('mobs.length=0;eproj.length=0');P.dead=false;P.mv=P.pend=null;G.hold(null);G.target=null;G.place(334,344);SPACE.set('e12');q('update(window.__dt)');const hx=P.x,hy=P.y,mk=d=>{const m=G.mk('wwarch',hx+(ax?0:d),hy+(ax?d:0));m.st='chase';m.aggro=true;m.cd=0;m.skCd=99;return m};
  const a=mk(5.19);q('update(window.__dt)');const R=SPACE.reach(a),b=mk(R+gap),n=[0,0];let t=null;for(let f=0;f<10*hz;f++){P.hp=G.maxHp();G.target=null;const k=[a.ak,b.ak];for(const m of[a,b]){m.hp=m.t.hp;m.aggro=true;m.skCd=99;if(m.st!=='chase')m.st='chase'}q('update(window.__dt)');P.x=hx;P.y=hy;if(a.ak>k[0]+.1)n[0]++;if(b.ak>k[1]+.1){n[1]++;t??=+(f/hz).toFixed(2)}}
  out.push([hz,ax?'Y':'X',gap,'앞',n[0],'뒤',n[1],'처음',t])}return out});
 for(const x of r)console.log(x.join(' '));console.log('오류',O.err.length);process.exit(0)})().catch(e=>{console.log('ERR',e.message);process.exit(1)});
