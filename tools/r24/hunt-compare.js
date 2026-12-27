/* node hunt-compare.js 일감목록.json 몇번째 전체 : 난이도 시험. 화면을 멈추고 실제 게임 계산(update)만 1/30초 간격으로 돌림.
   일감 = [빌드, 엔진, 방식, 직업, 성별, 레벨, 몬스터, 마릿수, 초, 시드]
   방식: still 가만히(HP 채움) · keys 네 방향 키(HP 채움) · fight 실제 HP·MP·물약으로 사냥(가까운 것부터, HP 45% 아래에서 물약, 0.5초에 한 병), 죽으면 끝 · escape 8초 둘러싸인 뒤 한 방향으로 10초 · field 실제 사냥터에서 fight */
const L=require('../r21/lib'),fs=require('fs');const all=JSON.parse(fs.readFileSync(process.argv[2])),I=+process.argv[3],N=+process.argv[4],OUT=process.argv[2].replace('.json','')+'_out_'+I+'.jsonl';
const done=new Set(fs.existsSync(OUT)?fs.readFileSync(OUT,'utf8').trim().split('\n').filter(Boolean).map(l=>JSON.stringify(JSON.parse(l).일감)):[]);
const jobs=all.filter((j,i)=>i%N===I&&!done.has(JSON.stringify(j)));
(async()=>{const S={};let O=null,ok='',used=0;for(const J of jobs){const[k,sp0,mode,cls,g,lv,type,n,sec,seed]=J,[sp,add]=(sp0+'').split('+'),key=[k,sp0,cls,g,lv].join();
 if(key!==ok||used>40||mode==='field'){if(O)await O.b.close();S[k]=S[k]||await L.serve(k);O=await L.open(S[k].port,`cls=${cls}&g=${g}&lv=${lv}&enh=3&gfx=0&drsmin=1${sp?'&space='+sp:''}`,{seed:1});ok=mode==='field'?'':key;used=0;
  await O.p.evaluate(()=>{window.requestAnimationFrame=()=>0;window.__qa('('+(()=>{const h=hurt,sp=stepEProj;let pr=0;window.R2={};stepEProj=function(){pr=1;try{return sp.apply(this,arguments)}finally{pr=0}};hurt=function(m,k,mag){const D=window.R2;const b=P.hp;const r=h.apply(this,arguments),d=Math.max(0,b-P.hp),c=pr?'원거리':m&&m.act?'기술':'근접';if(D.kind){D.call[c]=(D.call[c]||0)+1;if(d>0){D.hit[c]=(D.hit[c]||0)+1;D.kind[c]=(D.kind[c]||0)+d;D.who.add(m);D.sec.add(m)}}return r}}).toString()+')()')});if(add)await O.p.evaluate(a=>{const z=SPACE.pace;let F=-1,W=0;SPACE.pace=m=>{if(m.t.boss||m.t.ranged)return 1;const t=window.__qa('time');if(t!==F){F=t;W=0;for(const o of window.__qa('mobs'))if(!o.dead&&o._sp&&o._sp.h===2&&!o.t.ranged)W++}return W?1/(1+Math.min(1,W/4)*a/100):1}},+add);if(sp&&!await O.p.evaluate(()=>!!(window.SPACE&&SPACE.on)))throw Error('엔진 꺼짐');await O.p.waitForTimeout(300)}
 used++;
 const r=await O.p.evaluate(([mode,cls,lv,type,n,sec,seed])=>{let s=seed>>>0;Math.random=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const q=x=>window.__qa(x),G=QA.G,A=G.A,P=G.P,dt=1/30;QA.clear();q('drops.length=0;eproj.length=0;TELE.length=0');P.dead=false;P.dot=null;P.lv=lv;P.xp=0;P.hp=G.maxHp();P.mp=G.maxMp();P.pot=P.pot0=P.pot2=P.mpot=9999;P.buffs.length=0;G.INV.bag.length=Math.min(5,G.INV.bag.length);
  const field=mode==='field',real=mode==='fight'||field;let made,F=null;if(field){if(!G.hunt(QA.HUNT.find(h=>h.id==type)))return{오류:'사냥터 없음'};const L=G.mobs.filter(m=>!m.dead&&!m.pk&&!m.t.guard&&!m.t.boss&&Math.hypot(m.x-P.x,m.y-P.y)<14);made=L.length}else made=QA.crowd(n,type,{keep:real});
  const D=window.R2={kind:{},call:{},hit:{},who:new Set(),sec:new Set()};let dot=0,t=0,pots=0,death=null,k0=A.kills,per=[],pt=0,xp=0,gold=P.gold,px=P.x,py=P.y,walk=0,out=null,kills=0,low=1,sk=0,ttk=[],tt=0,tg=null;const lvl=P.lv;
  const mk=(c,d)=>dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c,key:c.slice(3).toLowerCase(),bubbles:true}));const K=['KeyW','KeyD','KeyS','KeyA'];let held='';const hold=c=>{if(c===held)return;if(held)mk(held,0);held=c;if(c)mk(c,1)};
  const x0=P.x,y0=P.y;let ex,ey,dead0=new Set();if(real)q('drinkMp()');
  for(let f=0;f<sec/dt;f++){t=f*dt;
   if(!real){if(P.hp<G.maxHp()*.55)P.hp=G.maxHp();P.mp=G.maxMp()}
   if(mode==='keys')hold(t%4<2.5?K[Math.floor(t/4)%4]:'');
   if(mode==='escape'){if(f===Math.round(8/dt)){ex=P.x;ey=P.y;for(const o of['kind','call','hit'])D[o]={};dot=0;D.who.clear();hold('KeyW')}if(t>=8){const d=G.mobs.filter(m=>m.qa&&!m.dead);if(out==null&&Math.hypot(P.x-ex,P.y-ey)>5)out=+(t-8).toFixed(1)}}
   if(real){pt-=dt;if(P.hp<G.maxHp()*.45&&pt<=0){pt=.5;const a=P.hp;q(P.lv<16?'drink(1)':'drink(2)');pots++}if(f%900===0&&f)q('drinkMp()');
    let m=G.target;if(!m||m.dead||m!==tg){if(tg&&tg.dead&&!dead0.has(tg)){dead0.add(tg);ttk.push(t-tt)}const L=G.mobs.filter(m=>!m.dead&&!m.pk&&(field?!m.t.guard&&!m.t.boss&&m.t.lv:m.qa)&&(m.lay==null||m.lay===G.DLAY));let b=null,bd=field?13:99;for(const o of L){const d=Math.hypot(o.x-P.x,o.y-P.y);if(d<bd){bd=d;b=o}}if(b){G.hold(b);tg=b;tt=t}else tg=null}else G.hold(m);
    if((sk-=dt)<=0&&tg&&Math.hypot(tg.x-P.x,tg.y-P.y)<6){sk=1.5;const S=G.skills();if(S.length){const v=S[Math.floor(Math.random()*S.length)];try{G.SKL[v]().use()}catch(e){}}}}
   if(P.dot&&!P.dead&&P.dot.acc+dt>=1)dot+=Math.min(P.hp-1,P.dot.dps);
   window.__dt=dt;const X=P.x,Y=P.y,xb=P.xp,lb=P.lv;q('update(window.__dt)');if(P.lv!==lb||P.xp>xb){if(P.lv===lb)xp+=P.xp-xb;P.lv=lvl;P.xp=0}walk+=Math.hypot(P.x-X,P.y-Y);low=Math.min(low,P.hp/G.maxHp());
   if(f%30===29){per.push(D.sec.size);D.sec.clear()}
   if(P.dead){death=+t.toFixed(1);if(!real){P.dead=false;P.hp=G.maxHp()}else break}}
  hold('');const T=real&&death!=null?death:sec;const sum=o=>Object.values(o).reduce((a,b)=>a+b,0);let R={실제수:made,초:T,직접피해:sum(D.kind),종류별피해:D.kind,시도:D.call,맞음:D.hit,독피해:dot,때린마리:D.who.size,초당때린마리평균:+(per.reduce((a,b)=>a+b,0)/Math.max(1,per.length)).toFixed(2),초당최대:Math.max(0,...per),걸은거리:+walk.toFixed(1),순변위:+Math.hypot(P.x-x0,P.y-y0).toFixed(2)};
  if(mode==='escape')R.벗어난초=out;if(real)Object.assign(R,{처치:field?dead0.size:A.kills-k0,물약:pots,죽은때:death,경험치:xp,금화:P.gold-gold,땅금화:q('drops.filter(d=>d.k=="gold").reduce((a,d)=>a+d.n,0)'),땅물건:q('drops.length'),처치간격중앙:ttk.sort((a,b)=>a-b)[ttk.length>>1]??null,최저체력:+low.toFixed(2)});const od=q("$('deadOv')");P.dead=false;P.hp=G.maxHp();return R},[mode,cls,lv,type,n,sec,seed]);
 r.오류수=O.err.length;fs.appendFileSync(OUT,JSON.stringify({일감:J,...r})+'\n')}
 if(O)await O.b.close();for(const k in S)S[k].close();console.log('끝',I,jobs.length)})().catch(e=>{console.log('ERR',e);process.exit(1)});
