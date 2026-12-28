/* node tools/r26/refill.js 출력.jsonl 빌드폴더 종류 마릿수 시드들 [초=150] [덧붙일주소] : 앞줄 하나가 죽은 뒤 자리가 어떻게 차는가.
   ChatGPT 2차 검수의 기준대로 센다. 한 단계마다 사망·앞줄 진입·이탈·공격 호출·HP 감소를 (단계, 개체 번호, 좌표)로 먼저 적고, 판이 끝난 뒤에 잇는다.
   15초 동안 둘러싸게 한 뒤 8초마다 앞줄 하나를 죽인다. 캐릭터는 가만히, HP 채움. 처치 속도와 상관없이 자리가 차는 시간만 재는 시험이다.
   갈래: 같은자리(죽을 때 앞줄이 아니던 개체가 사망점 0.7칸 안에 섬) · 다른자리(0.7칸 밖에 섬) · 되돌아옴(죽을 때 앞줄이던 개체가 잠깐 나갔다 옴) · 못참(다음 처치까지 앞줄 수가 그대로) */
const L=require('../r21/lib'),fs=require('fs');const[,,OUT,dir,type,n,seeds,sec=150,extra='']=process.argv;
(async()=>{const S=await L.serve(dir);const O=await L.open(S.port,`cls=knight&g=m&lv=30&enh=3&gfx=0&drsmin=1&space=e12${extra}`,{seed:1});const all=[];
for(const seed of seeds.split(',')){const r=await O.p.evaluate(([type,n,seed,sec])=>{window.requestAnimationFrame=()=>0;let s=seed>>>0;Math.random=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
 const G=QA.G,P=G.P,q=x=>window.__qa(x),dt=1/30;window.__dt=dt;if(!window.WQ){window.WQ=1;q('('+(()=>{const h=hurt;hurt=function(m){const b=P.hp,r=h.apply(this,arguments);if(window.HH)window.HH(m,b-P.hp);return r}}).toString()+')()')}
 QA.clear();q('mobs.length=0;eproj.length=0;TELE.length=0');P.dead=false;QA.crowd(n,type);const M=G.mobs.filter(m=>m.qa),id=new Map(M.map((m,i)=>[m,i])),LOG=[];let f=0;const at=m=>[+(m.x-P.x).toFixed(3),+(m.y-P.y).toFixed(3)];window.HH=(m,d)=>{if(id.has(m))LOG.push([f,d>0?'피해':'공격',id.get(m),...at(m)])};
 const was=new Set();let hist={};
 for(f=0;f<sec*30;f++){P.hp=G.maxHp();P.mp=G.maxMp();G.target=null;G.hold(null);if(f>=450&&f%240===0){const F=M.filter(m=>was.has(id.get(m)));if(F.length){const m=F[(f/240)%F.length|0];LOG.push([f,'사망',id.get(m),...at(m),[...was]]);window.__m=m;q('kill(window.__m)');was.delete(id.get(m))}}
  q('update(window.__dt)');for(const m of M){if(m.dead){m.resp=1e9;continue}const i=id.get(m),h=!!(m._sp&&m._sp.h===1);if(h&&!was.has(i)){was.add(i);LOG.push([f,'진입',i,...at(m)])}else if(!h&&was.has(i)){was.delete(i);LOG.push([f,'이탈',i,...at(m)])}}
  if(f>450){const c=was.size;hist[c]=(hist[c]||0)+1}}window.HH=null;return{LOG,hist}},[type,+n,+seed,+sec]);
 const D=r.LOG.filter(e=>e[1]==='사망');D.forEach((d,i)=>{const end=D[i+1]?D[i+1][0]:+sec*30,W=r.LOG.filter(e=>e[0]>=d[0]&&e[0]<end),front=new Set(d[5]),had=front.size;let c=had-1,rec=null;const hyp=e=>Math.hypot(e[3]-d[3],e[4]-d[4]);
  for(const e of W){if(e[1]==='진입')c++;if(e[1]==='이탈')c--;if(rec==null&&c>=had&&e[1]==='진입')rec=(e[0]-d[0])/30}
  const N=W.filter(e=>e[1]==='진입'&&!front.has(e[2])),near=N.find(e=>hyp(e)<.7),far=N[0],hit=(k,i)=>{const e=W.find(e=>(k==='공격'?e[1]!=='진입'&&e[1]!=='이탈'&&e[1]!=='사망':e[1]===k)&&e[2]===i);return e?(e[0]-d[0])/30:null},w=near||far;
  all.push({종류:type,수:+n,시드:+seed,단계:d[0],죽은개체:d[2],자리:[d[3],d[4]],앞줄:had,앞줄회복초:rec,갈래:near?'같은자리':far?'다른자리':W.some(e=>e[1]==='진입')?'되돌아옴':'못참',새개체:w?w[2]:null,새자리:w?[w[3],w[4]]:null,진입초:w?(w[0]-d[0])/30:null,첫공격초:w?hit('공격',w[2]):null,첫피해초:w?hit('피해',w[2]):null})});
 fs.appendFileSync(OUT,JSON.stringify({빌드:L.commit(dir),덧:extra,종류:type,수:+n,시드:+seed,앞줄수별단계:r.hist,기록:r.LOG,이음:all.filter(a=>a.시드===+seed)})+'\n')}
const md=a=>{a=a.filter(x=>x!=null).sort((x,y)=>x-y);return a.length?+a[a.length>>1].toFixed(2):null},c={};for(const a of all)c[a.갈래]=(c[a.갈래]||0)+1;
console.log(L.commit(dir),extra,type,n,'처치',all.length,JSON.stringify(c),'앞줄회복 중앙',md(all.map(a=>a.앞줄회복초??8)),'새 개체 진입',md(all.map(a=>a.진입초??8)),'첫 공격',md(all.map(a=>a.첫공격초??8)),'첫 피해',md(all.map(a=>a.첫피해초??8)),'5초 안 첫 공격',all.filter(a=>a.첫공격초!=null&&a.첫공격초<=5).length);await O.b.close();S.close()})().catch(e=>{console.log(e);process.exit(1)});
