/* 검수 전용 도구: 성능 측정, 집단 전투 시험장, 이동, 캐릭터 바꾸기, 기능 자동 검수.
   정식 게임(index.html)에는 들어가지 않고 qa/play.html 에서만 붙습니다.
   바깥에서 쓰는 이름: window.QA (아래 끝의 목록). 결과는 화면의 #qaOut 글과 QA.report() 에도 같은 JSON으로 남습니다. */
(()=>{if(!window.__qa){document.title='QA 실패';return}
const LOCAL=QA_SRV!='test',qs=new URLSearchParams(location.search),sleep=ms=>new Promise(r=>setTimeout(r,ms));
/* ---------- 게임 안쪽 (게임 코드의 변수와 함수를 그대로 씀) ---------- */
const G=window.__qa('('+function(){
  const A={js:0,dr:0,n:0,gt:0,added:[],auto:false,god:false,keep:0,type:'',kills:0,taken:0,on:false};
  const u0=update,d0=drawZ,k0=kill,h0=hurt;
  update=function(dt){const t=performance.now();A.gt+=dt;try{if(A.on)tick(dt);if(A.each)A.each(dt);return u0(dt)}finally{const e=performance.now();A.js+=e-t;A.n++;if(A.span)A.span('u',t,e)}};
  drawZ=function(){const t=performance.now();try{return d0()}finally{const e=performance.now();A.dr+=e-t;if(A.span)A.span('d',t,e)}};
  kill=function(m){if(A.on)A.kills++;return k0.apply(this,arguments)};
  hurt=function(m,k,g){const b=P.hp;const r=h0.apply(this,arguments);A.taken+=Math.max(0,b-P.hp);return r};
  const mk=(type,x,y)=>{const m={type,t:MT[type],x,y,hx:x,hy:y,hp:MT[type].hp,st:'chase',wt:1,tx:x,ty:y,cd:.5+Math.random(),fl:0,dead:false,die:0,resp:1e9,face:1,ph:Math.random()*6,aggro:true,lunge:0,lay:DLAY,qa:1};mobs.push(m);A.added.push(m);return m};
  const ring=(type,n)=>{let made=0;for(let r=2.2;made<n&&r<11;r+=1.15){const c=Math.floor(r*4.2);for(let i=0;i<c&&made<n;i++){const a=i/c*6.283+r,x=P.x+Math.cos(a)*r,y=P.y+Math.sin(a)*r;if(!free(x,y,.4,true)||A.added.some(m=>!m.dead&&Math.hypot(m.x-x,m.y-y)<.95))continue;mk(type,x,y);made++}}return made};
  const skills=()=>P.hot.slice(0,28).filter(v=>v&&SKL[v]&&v!='sk:atk'&&!/heal|gale|sight|edge|dawn/.test(v)&&(v=='sk:main'||knows(v)));
  let st=0;
  function tick(dt){for(const m of A.added)if(!m.dead){m.aggro=true;if(m.st=='idle'||m.st=='return')m.st='chase'}
    if(A.god&&!P.dead&&P.hp<maxHp()*.55)P.hp=maxHp();
    if(A.keep){const live=A.added.filter(m=>!m.dead).length;if(live<A.keep)ring(A.type,A.keep-live)}
    if(A.added.length>400){A.added=A.added.filter(m=>!m.dead)}
    for(let i=mobs.length-1;i>=0;i--)if(mobs[i].qa&&mobs[i].dead&&mobs[i].die<=0)mobs.splice(i,1);
    if(A.auto&&started&&!P.dead&&!P.warp&&!uiOpen){if(!mobHold||mobHold.dead){const L=A.added.filter(m=>!m.dead).sort((a,b)=>dist(P,a)-dist(P,b));if(L[0]){target=L[0];mobHold=L[0]}}
      if((st-=dt)<=0){st=1;if(A.god)P.mp=maxMp();const S=skills();if(S.length&&target){const v=S[Math.floor(Math.random()*S.length)];CURSK=v;try{SKL[v]().use()}finally{CURSK=null}}}}}
  /* 넓게 트이고 원래 몬스터가 없는 자리 */
  const arena=(r=7)=>{const near=mobs.filter(m=>!m.pk&&!m.dead&&!m.qa);let best=null;for(let k=0;k<2500;k++){const x=250+Math.random()*110,y=250+Math.random()*110,q=id(x|0,y|0);if(SEA[q]||ISL[q]||town(x,y)||!free(x,y,.4,true))continue;let ok=1;for(let a=0;a<6.28&&ok;a+=.35)for(const R of[2,4,r])if(!free(x+Math.cos(a)*R,y+Math.sin(a)*R,.4,true)){ok=0;break}if(!ok)continue;let d=99;for(const m of near){const e=Math.hypot(m.hx-x,m.hy-y);if(e<d)d=e}if(!best||d>best.d)best={x,y,d};if(d>13)break}return best};
  const place=(x,y,l=0)=>{if(uiOpen)closeUI();if(window.__INT.on)exitShop();P.warp=null;setLayer(l);const f=freeNear(x,y);P.x=f.x;P.y=f.y;P.vx=P.vy=0;P.mv=null;P.pend=null;target=null;mobHold=null;camFX=null;return zoneOf(P.x,P.y)};
  const lay=m=>m.lay||0,ux=m=>m.pk?m.hx-PKD:m.hx;
  return{A,mk,ring,arena,place,skills,free,
    get P(){return P},get INV(){return INV},maxHp,maxMp,mobs,MT,NPCS,CONS,SKL,ITEMS,QTY:QB,nameK,baseK,enhK,save,revive,equipFromBag,unequip,openShop0,openInv,closeUI,openEq,startPick,doPick,maxE,capped,zoneOf,setLayer,CLOUD,NET,DPORT,
    get DLAY(){return DLAY},get dt(){return frameDt},get uiOpen(){return uiOpen},get started(){return started},get target(){return target},set target(m){target=m},get lq(){return LQ},get cvs(){return cv},get swapped(){return DRS},
    capN:t=>ENH_CAP[t],stopPick(){EN.pick=null},
    /* 가짜 서버에서만: f를 운영자 캐릭터로 돌리고 이름과 계정 목록을 되돌림 */
    asOp(f){if(window.QA_SRV!='local')throw new Error('가짜 서버에서만 쓸 수 있음');const nm=P.nm,n=GM_IDS.length;try{P.nm='대충이';if(!GM_IDS.includes(ACCT))GM_IDS.push(ACCT);if(!opChar())throw new Error('운영자로 바뀌지 않음');return f()}finally{P.nm=nm;GM_IDS.length=n}},
    readBox,get SLOT(){return SLOT},hurt:m=>hurt(m),dist,range:m=>rangeP(m),atkTxt,defP,get drops(){return drops},hold(m){target=m;mobHold=m},stop(){mobHold=null;target=null;keys.clear();P.mv=null},key:c=>keys.has(c),
    /* 사냥터: 그 지역에서 가장 많이 모인 몬스터 곁으로 */
    hunt(z){const L=mobs.filter(m=>!m.dead&&!m.t.guard&&!m.qa&&lay(m)==(z.lay||0)&&z.mob.includes(m.type)&&(z.lay||zoneOf(m.pk?ux(m):m.hx,m.hy).startsWith(z.zone)));if(!L.length)return null;let b=L[0],bn=-1;for(let i=0;i<L.length;i+=Math.max(1,L.length>>6)){const a=L[i];let n=0;for(const c of L)if(Math.hypot(ux(a)-ux(c),a.hy-c.hy)<9)n++;if(n>bn&&n<16){bn=n;b=a}}return place(ux(b)+3,b.hy+3,z.lay||0)},
    gate(p){const f=DGATE.at(p.x,p.y,.1)?DGATE:USTAIR.at(p.x,p.y,.1)?USTAIR:null;for(let r=0;r<5;r+=.25)for(let a=0;a<6.28;a+=.3){const x=p.x+Math.cos(a)*r,y=p.y+Math.sin(a)*r;if(f?f.in(x,y,p):r<.7)if(free(x,y,.26,false))return{x,y}}return null},
    near:r=>mobs.filter(m=>!m.pk&&!m.dead&&Math.hypot(m.x-P.x,m.y-P.y)<r).length,
    bank(k,out){return out?P.store:P.bank},shown:()=>[...document.querySelectorAll('#invOv .cell:not(.empty)')].length}
}.toString()+')')();
const A=G.A,$=id=>document.getElementById(id);
const HUNT=[
 {id:'moss',n:'이끼 들판',lv:'1~3',zone:'이끼 들판',mob:['slime','bslime','goblin'],how:'솔빛 마을을 벗어나면 바로 나와요.'},
 {id:'thorn',n:'가시덤불 숲',lv:'3~5',zone:'가시덤불 숲',mob:['thornw','miner','boar'],how:'솔빛 마을에서 화면 아래쪽으로 걸어요.'},
 {id:'spider1',n:'솔빛 거미 숲',lv:'4~7',zone:'솔빛 거미 숲',mob:['spider','thornw'],how:'솔빛 마을에서 화면 왼쪽 위로 걸어요.'},
 {id:'field',n:'솔빛 들녘',lv:'5~8',zone:'솔빛 들녘',mob:['gwolf'],how:'솔빛 마을에서 화면 오른쪽 위로 걸어요.'},
 {id:'orcpost',n:'오크 정찰 야영지',lv:'8~10',zone:'오크 정찰 야영지',mob:['orc','dwarf','orca'],how:'솔빛 마을에서 화면 오른쪽 아래, 항구 쪽으로 걸어요.'},
 {id:'mine',n:'솔빛 던전',lv:'9~15',lay:3,mob:['dwarf','zombie','skel','vspider'],how:'솔빛 마을에서 화면 왼쪽 위로 가면 나오는 던전 입구로 들어가요.'},
 {id:'dawn',n:'여명의 들',lv:'8~11',zone:'여명의 들',mob:['orc','orca','dwolf'],how:'솔빛 항구에서 여객선(30금화)을 타고 내려요.'},
 {id:'orcfield',n:'오크 벌판',lv:'8~14',zone:'오크 벌판',mob:['orc','orcw','orca'],how:'여명의 마을에서 화면 오른쪽 아래 큰길을 따라가요.'},
 {id:'wolf',n:'늑대 고원',lv:'7~11',zone:'늑대 고원',mob:['gwolf','dwolf'],how:'여명의 마을에서 화면 오른쪽 위로 멀리 걸어요.'},
 {id:'were',n:'거미 숲 (웨어울프)',lv:'9~15',zone:'거미 숲 안쪽 늑대인간 땅',mob:['wwolf'],how:'여명의 마을에서 화면 왼쪽 위로 멀리 걸어요.'},
 {id:'dark',n:'어둠의 지하던전',lv:'13~23',lay:1,mob:['zombie','skel','wraith','skull'],how:'여명의 마을에서 화면 왼쪽으로 멀리 가면 나오는 지하던전 입구로 들어가요.'},
 {id:'rough',n:'거친 땅',lv:'19~26',zone:'거친 땅',mob:['bogm','tstag','fraid'],how:'여명의 마을에서 화면 왼쪽 아래로 멀리 걸어요.'},
 {id:'desert',n:'불모의 사막',lv:'21~25',zone:'불모의 사막',mob:['lizard','scorp','mummy'],how:'여명의 마을에서 화면 아래쪽으로 멀리, 붉은모래 마을 둘레예요.'},
 {id:'fire',n:'화염의 섬',lv:'19~27',zone:'화염의 섬',mob:['lslime','salam','ogolem'],how:'바람항에서 배(배표 1장)를 타요. 배는 10분마다 와요.'},
 {id:'tower',n:'용기의 탑',lv:'27~34',lay:2,mob:['gskel','sgolem','rgolem'],how:'여명의 마을에서 화면 오른쪽 아래로 멀리, 용기의 평원에 있는 탑으로 들어가요.'},
 {id:'ice',n:'얼어붙은 숲',lv:'40~45',zone:'얼어붙은 숲',mob:['fwolf','yeti'],how:'여명 비행장에서 비행선(탑승권 1장)을 타요. 시험 캐릭터 레벨보다 높은 곳이에요.'}];
const TOWNS=[['솔빛 마을',139.5,141.5],['여명의 마을',300,306],['바람항',530.5,264],['솔빛 항구',227.5,152.5]];
/* ---------- 성능 측정 ---------- */
const PF={run:false};
function pfStart(){Object.assign(PF,{run:true,fr:[],long:[],b0:BK.ms,bn:BK.n,t0:performance.now(),last:0,js0:A.js,dr0:A.dr,n0:A.n,mem0:mem(),err0:QA_ERR.length,lat0:QANET.lat.length,hid:document.hidden,mb:[],q0:qual()});}
const qual=()=>['높음','보통','낮음'][G.lq]+' '+G.cvs.width+'x'+G.cvs.height;
const mem=()=>performance.memory?+(performance.memory.usedJSHeapSize/1048576).toFixed(1):null;
/* 긴 프레임이 언제, 무엇을 하다 나왔는지 (빌드 696 끊김 조사). 3D 굽기 = HERO3D.pump 에 든 시간. 게임 동작은 그대로이고 시간만 잼.
   Chrome Performance 의 Timings 줄에는 8ms 넘은 작업만 '검수:...' 이름으로 남음 */
const BK={ms:0,n:0};{const H=window.HERO3D,p0=H&&H.pump;if(p0)H.pump=function(){const t=performance.now();try{return p0.apply(this,arguments)}finally{const e=performance.now(),d=e-t;if(A.span)A.span('b',t,e);if(d>.3){BK.ms+=d;BK.n++}if(d>8)mark('검수:3D 굽기',t)}}}
function mark(n,t){try{performance.measure(n,{start:t,end:performance.now()})}catch(e){}}
/* 프레임 기록 (첫 전투 끊김 2차). 모든 시각은 performance.now() 한 시계의 값.
   프레임 하나 = 같은 rAF 시각을 받은 콜백 전부. {n 번호, ts rAF 시각, i 첫 콜백이 실제로 시작한 때, o 마지막 콜백이 끝난 때, u/d/b 계산/그리기/굽기의 [시작, 끝, 겹쳐 든 시간]}
   n번 프레임의 길이 = 다음 rAF 시각 - ts. 그래서 긴 프레임의 원인은 바로 그 n번 줄에 있고, 앞뒤 줄은 확인용.
   ?rec=0 이면 이 기록을 끄고 rAF 간격만 잼(기록이 결과를 바꾸는지 비교용). ?rec=2 면 처음 쓰는 그림과 그리기 방식의 때도 남김(조금 더 무거움) */
const REC=(v=>v==='0'?0:v==='2'?2:1)(qs.get('rec')),FL={cur:null,prev:null,n:0,lt:[],first:[]};
const D1=x=>Math.round(x*10)/10;
if(REC){const raf0=window.requestAnimationFrame.bind(window);
  A.span=(k,s,e)=>{const c=FL.cur;if(!c)return;/* 다른 구간 안에서 돈 것(예: 그리기 안의 굽기)은 바깥 구간에 따로 적어 두 번 세지 않게 함 */let in0=0;for(const q of c.sp)if(q[1]>=s&&q[2]<=e&&!q[4]){in0+=q[2]-q[1];q[4]=k}c.sp.push([k,s,e,in0,''])};
  const row=c=>c&&{번호:c.n,rAF:D1(c.ts-PF.t0),시작:D1(c.i-PF.t0),끝:D1(c.o-PF.t0),구간:c.sp.filter(q=>q[2]-q[1]>=.3).map(q=>[{u:'계산',d:'그리기',b:'굽기'}[q[0]],D1(q[1]-PF.t0),D1(q[2]-PF.t0),D1(q[3]),q[4]?{u:'계산 안',d:'그리기 안',b:'굽기 안'}[q[4]]:'']),콜백수:c.k};
  const next=c=>{/* c 프레임이 막 시작됨: 바로 앞 프레임의 길이가 이제 정해짐 */const p=FL.prev;
    if(!PF.run||!p||p.ts<PF.t0)return;const len=c.ts-p.ts;if(len>=30&&PF.long.length<120&&!document.hidden){const s=k=>D1(p.sp.filter(q=>q[0]==k).reduce((a,q)=>a+q[2]-q[1]-q[3],0));
      const L={길이:D1(len),초:+((p.ts-PF.t0)/1000).toFixed(2),계산:s('u'),그리기:s('d'),굽기:s('b'),콜백전체:D1(p.o-p.i),콜백시작늦음:D1(p.i-p.ts),콜백뒤다음시각까지:D1(c.ts-p.o),다음콜백시작까지:D1(c.i-p.o),_p:FL.pp,_c:p,_n:c};PF.long.push(L)}};
  window.requestAnimationFrame=f=>raf0(t=>{const a=performance.now();let c=FL.cur;if(!c||c.ts!==t){FL.pp=FL.prev;FL.prev=c;c=FL.cur={n:FL.n++,ts:t,i:a,o:a,k:0,sp:[]};next(c)}try{return f(t)}finally{c.o=performance.now();c.k++}});
  FL.rows=()=>PF.long.map(L=>{const{_p,_c,_n,...o}=L,a=PF.t0,s=_c.ts,e=_n.ts,ov=l=>l.filter(x=>x[0]<e&&x[0]+x[1]>s).map(x=>[D1(x[0]-a),...x.slice(1).map(v=>typeof v=='number'?D1(v):v)]);return{...o,주스레드긴작업_시작_ms:ov(FL.lt),긴애니메이션프레임:ov(FL.lf),직전에처음쓴것:FL.first.filter(x=>x[0]>s-60&&x[0]<e).map(x=>[D1(x[0]-a),x[1]]),앞:row(_p),이번:row(_c),다음:row(_n)}});
  FL.lf=[];const ob=(type,f)=>{try{new PerformanceObserver(l=>{for(const e of l.getEntries())f(e)}).observe({type,buffered:false})}catch(e){}},put=(L,x)=>{L.push(x);if(L.length>400)L.splice(0,200)};
  ob('longtask',e=>put(FL.lt,[e.startTime,e.duration]));
  /* [시작, 길이, 화면 갱신 시작, 스타일 시작, 가장 긴 스크립트 ms, 그 이름] */
  ob('long-animation-frame',e=>{const q=[...e.scripts].sort((a,b)=>b.duration-a.duration)[0];put(FL.lf,[e.startTime,e.duration,'그리기 시작 +'+D1(e.renderStart-e.startTime),'스타일 +'+D1(e.styleAndLayoutStart-e.startTime),q?q.duration:0,q?(q.invoker||'')+' '+(q.sourceURL||'').split('/').pop().split('?')[0]+':'+q.sourceCharPosition:''])})}
if(REC==2){const C=CanvasRenderingContext2D.prototype,S=new Set(),hit=n=>{if(!S.has(n)){S.add(n);FL.first.push([performance.now(),n]);try{performance.mark('검수:처음 '+n)}catch(e){}}},DP=(o,k)=>Object.getOwnPropertyDescriptor(o,k),F=DP(C,'filter'),O=DP(C,'globalCompositeOperation');
  if(F&&F.set)Object.defineProperty(C,'filter',{configurable:true,get:F.get,set(v){if(v!='none')hit('필터 '+v);F.set.call(this,v)}});
  if(O&&O.set)Object.defineProperty(C,'globalCompositeOperation',{configurable:true,get:O.get,set(v){if(this.canvas.id=='cv'&&v!='source-over')hit('섞기 '+v);O.set.call(this,v)}});
  const di=C.drawImage;C.drawImage=function(im,...a){if(im instanceof HTMLImageElement)hit('그림 '+im.src.split('/').pop().split('?')[0]);return di.call(this,im,...a)}}
/* rAF 간격: 예전 측정과 같은 방법과 같은 이름으로 그대로 둠 */
let live=[];(function f(t){if(PF.run&&PF.last){const d=t-PF.last;if(document.hidden)PF.hid=true;else PF.fr.push(d)}PF.last=t;live.push(t);while(live.length&&t-live[0]>1000)live.shift();requestAnimationFrame(f)})(performance.now());
setInterval(()=>{if(PF.run)PF.mb.push(G.near(12))},500);
let gpu='';try{const c=document.createElement('canvas'),g=c.getContext('webgl'),x=g&&g.getExtension('WEBGL_debug_renderer_info');gpu=g?String(x?g.getParameter(x.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER)):'WebGL 없음';g&&g.getExtension('WEBGL_lose_context')?.loseContext()}catch(e){gpu='확인 불가'}
const ENG=()=>window.SPACE&&SPACE.on?'켜짐 ('+SPACE.mode+')':'꺼짐 (정식 게임과 같음)';
const SOFT=/swiftshader|llvmpipe|software|basic render/i.test(gpu);
function pfStop(name){PF.run=false;const a=PF.fr.slice(2).sort((x,y)=>x-y),s=a.reduce((x,y)=>x+y,0),k=p=>a.length?+a[Math.min(a.length-1,Math.floor(a.length*p))].toFixed(1):null,n1=Math.max(1,Math.ceil(a.length*.01)),lo=a.slice(-n1).reduce((x,y)=>x+y,0)/n1,n=Math.max(1,A.n-PF.n0);
  const r={시험:name||'직접 측정',초:+((performance.now()-PF.t0)/1000).toFixed(1),프레임수:a.length,평균FPS:a.length?+(1000*a.length/s).toFixed(1):null,하위1퍼센트FPS:a.length?+(1000/lo).toFixed(1):null,프레임중앙값ms:k(.5),프레임p95ms:k(.95),프레임p99ms:k(.99),최장프레임ms:a.length?+a[a.length-1].toFixed(1):null,끊김50ms이상:a.filter(x=>x>=50).length,끊김100ms이상:a.filter(x=>x>=100).length,
    게임계산ms:+((A.js-PF.js0)/n).toFixed(2),그리기ms:+((A.dr-PF.dr0)/n).toFixed(2),메모리MB:mem(),메모리변화MB:mem()==null?null:+(mem()-PF.mem0).toFixed(1),주변몬스터평균:PF.mb.length?+(PF.mb.reduce((x,y)=>x+y,0)/PF.mb.length).toFixed(1):G.near(12),화질처음:PF.q0,화질끝:qual(),통신:QANET.stats(),새오류:QA_ERR.slice(PF.err0),굽기3D:{횟수:BK.n-PF.bn,합계ms:+(BK.ms-PF.b0).toFixed(1)},프레임기록:REC==2?'자세히 (rec=2)':REC?'켜짐':'꺼짐 (rec=0)',긴프레임:REC?FL.rows():null};
  if(PF.q0!=qual())r.화질주의='재는 동안 게임이 화질을 스스로 바꿨어요. 마릿수끼리 비교하려면 주소에 gfx=0&drsmin=1 을 붙여 화질을 고정해 주세요.';
  const slow=r.평균FPS!=null&&r.평균FPS<20;r.성능판정=gpu=='WebGL 없음'||gpu=='확인 불가'||SOFT||slow||PF.hid?'성능 측정 불가 ('+[gpu=='WebGL 없음'?'WebGL 없음':SOFT?'소프트웨어 그리기':'',slow?'20 FPS 아래라 게임이 실제 시간의 '+Math.round((r.평균FPS||0)*5)+'%로 흐름':'',PF.hid?'화면 가려짐':''].filter(Boolean).join(', ')+')':'측정함';if(PF.hid)r.주의='측정 중 화면이 가려졌어요. 다시 재 주세요.';if(SOFT)r.참고='이 브라우저는 그래픽 장치 없이 소프트웨어로 그려요. FPS를 실제 PC나 휴대폰의 값으로 보면 안 돼요.';return r}
/* 접속부터 조작할 수 있을 때까지: 게임이 시작되고 불러오는 화면이 사라진 첫 프레임 (페이지를 연 때부터의 ms) */
const LOAD={시작ms:null,조작가능ms:null};(function w(){const o=$('ldOv'),t=Math.round(performance.now());if(LOAD.시작ms==null&&G.started)LOAD.시작ms=t;if(G.started&&(!o||o.hidden||o.classList.contains('out')))LOAD.조작가능ms=t;else requestAnimationFrame(w)})();
/* 첫 공격이 화면에 닿은 때: 시험장에 놓인 몬스터 가운데 하나의 체력이 처음 줄어든 프레임 */
async function firstHit(t0){for(let i=0;i<600;i++){if(A.added.some(m=>m.hp<m.t.hp))return Math.round(performance.now()-t0);await new Promise(r=>requestAnimationFrame(r))}return null}
/* ---------- 집단 전투 ---------- */
function clear(){A.on=A.auto=A.god=false;A.keep=0;for(let i=G.mobs.length-1;i>=0;i--)if(G.mobs[i].qa)G.mobs.splice(i,1);A.added=[];G.stop()}
function crowd(n,type,o={}){clear();n=Math.max(1,Math.min(40,n|0));type=G.MT[type]?type:'orcw';if(!o.here){const p=G.arena();if(!p)return null;G.place(p.x,p.y)}
  A.type=type;A.kills=A.taken=0;A.god=!!o.god;A.auto=!!o.auto;A.keep=o.keep?n:0;const made=G.ring(type,n);A.on=true;return made}
/* 몸 겹침 계측: 자리깨진몬스터(좌표가 숫자가 아닌 몬스터 수, 뜻 그대로 둠)와는 다른 지표 */
function meter(sel){if(!window.METER||!window.SPACEMETA)return null;const M=METER(SPACEMETA,m=>SPACEMETA[m.type]&&(sel?sel(m):m.qa));M.every=false;/* 실기기 속도를 재는 판에서는 0.1초마다만 */let a=0;A.each=dt=>{a+=dt;const f=a>=.1;if(f)a=0;M.tick(dt,f)};return M}
function meterEnd(M){A.each=null;return M?M.end():'이 빌드에는 몸 크기 표가 없어 재지 못함'}
/* 들판 몬스터가 제자리에서 걸어서 쫓아오게 함 (소환 없음) */
function chaseField(id,r=14){clear();const z=G.hunt(HUNT.find(h=>h.id==id));if(!z)return 0;const L=G.mobs.filter(m=>!m.dead&&!m.pk&&!m.t.guard&&!m.t.boss&&Math.hypot(m.x-G.P.x,m.y-G.P.y)<r);for(const m of L){m.aggro=true;m.st='chase'}A.field=new Set(L);return L.length}
async function crowdTest(n,type,sec=20){const c0=performance.now(),made=crowd(n,type,{god:true,auto:true,keep:true});if(!made)return{시험:'집단 전투 '+n,오류:'시험장을 찾지 못함'};let hit=null;firstHit(c0).then(v=>hit=v);await sleep(4000);const k0=A.kills,t0=A.taken,M=meter();pfStart();await sleep(sec*1000);const r=pfStop(`집단 전투 ${n}마리`);r.겹침=meterEnd(M);
  const bad=G.mobs.filter(m=>m.qa&&!(isFinite(m.x)&&isFinite(m.y))).length;r.접속={...LOAD,배치ms:Math.round(c0)};r.배치뒤첫타격ms=hit;r.요청=n;r.처음놓은수=made;r.끝날때살아있는수=A.added.filter(m=>!m.dead).length;r.몬스터=G.MT[A.type].name;r.처치=A.kills-k0;r.받은피해=Math.round(A.taken-t0);r.자리깨진몬스터=bad;clear();return r}
/* ---------- 진짜 키 입력 ---------- */
const kev=(t,c)=>{const e=new KeyboardEvent(t,{code:c,key:c.replace(/^Key|^Digit/,''),bubbles:true,cancelable:true});(document.body||window).dispatchEvent(e)};
const press=async(c,ms=80)=>{kev('keydown',c);await sleep(ms);kev('keyup',c)};
/* 제한 시간은 예전과 같은 실제 초로 판정(결과)하고, 화면이 느려 게임이 천천히 흐른 만큼 더 기다려 본 판정(보정결과)을 따로 남김.
   게임은 한 프레임에 0.05초까지만 진행하므로 20 FPS 아래에서는 실제보다 느리게 흐름 */
let LATE=[],TRACE=[];const until=async(f,ms=8000)=>{const t=performance.now(),g=A.gt,n=A.n;for(;;){let v;try{v=f()}catch(e){}const w=performance.now()-t,gs=(A.gt-g)*1000;if(v){if(w>ms+100)LATE.push({제한초:ms/1000,걸린초:+(w/1000).toFixed(1),게임초:+(gs/1000).toFixed(2),프레임:A.n-n});return v}if(w>ms&&gs>ms||w>Math.max(ms,300000))return null;await sleep(60)}};
const trace=(말,o)=>TRACE.push(Object.assign({말,게임초:+A.gt.toFixed(2),프레임:A.n,좌표:[+G.P.x.toFixed(2),+G.P.y.toFixed(2)],지역:G.zoneOf(G.P.x,G.P.y),층:G.DLAY,이동중:G.P.warp?(G.P.warp.moved?'도착해서 나타나는 중 ':'떠나는 중 ')+G.P.warp.t.toFixed(2):''},o));
const slotRaw=raw=>{const b=JSON.parse(raw);return b.slots[G.SLOT]};
const uid=()=>G.CLOUD.S&&G.CLOUD.S.uid,srvSlot=()=>{const r=QANET.serverRaw(uid());return r&&slotRaw(r)},myRaw=()=>localStorage.getItem('ashen-frontier-proto-v1:'+(sessionStorage.getItem('af-acct')||''));
const inv=s=>JSON.stringify([s.gold,s.inv,s.store,s.enh,s.aenh,s.wsafe,s.asafe,s.pot0,s.pot,s.lv]);
const ok=(c,t)=>{if(!c)throw new Error(t)};
const town=()=>{clear();G.place(139.5,141.5)};
const lure=async()=>{clear();const p=G.arena(4);ok(p,'시험장을 찾지 못함');G.place(p.x,p.y);const m=G.mk('goblin',G.P.x+1.1,G.P.y);A.on=true;await sleep(300);return m};
/* ---------- 강화 (무기 w, 방어구 a) ---------- */
const ESC={w:['enh','wsafe'],a:['aenh','asafe']},enhUse=(t,i)=>{G.openInv();G.startPick(t,0);G.doPick({b:i})};
/* 상한에 닿은 장비: 5번 시도해도 장비, 주문서, 안전 주문서가 그대로 */
function enhStop(t,k){const[sc,sf]=ESC[t],bag=[...G.INV.bag],n0=G.P[sc],s0=G.P[sf];try{G.INV.bag=[k];G.P[sc]=5;G.P[sf]=2;for(let i=0;i<5;i++)enhUse(t,0);ok(G.INV.bag.length==1&&G.INV.bag[0]==k,k+' 장비가 바뀜: '+G.INV.bag);ok(G.P[sc]==5&&G.P[sf]==2,k+' 에 주문서가 쓰임: '+G.P[sc]+', 안전 '+G.P[sf])}finally{G.INV.bag=bag;G.P[sc]=n0;G.P[sf]=s0;G.stopPick()}}
/* 실패할 수 있는 단계: 매번 주문서 1장, 결과는 다음 단계이거나 소멸(안전 주문서를 쓰면 그대로). 저장된 가방도 화면과 같은지 봄 */
function enhOdds(t,k,up,N,safe){const[sc,sf]=ESC[t],bag=[...G.INV.bag],n0=G.P[sc],s0=G.P[sf];let win=0,boom=0,keep=0;try{for(let i=0;i<N;i++){G.INV.bag=[k];G.P[sc]=5;G.P[sf]=safe?5:0;enhUse(t,0);ok(G.P[sc]==4,'주문서가 1장 줄지 않음');const r=G.INV.bag[0];if(!G.INV.bag.length)boom++;else if(r==up)win++;else{ok(safe&&r==k,'결과가 '+r);keep++}ok(JSON.stringify(slotRaw(myRaw()).inv.bag)==JSON.stringify(G.INV.bag),'저장과 가방이 다름')}}finally{G.INV.bag=bag;G.P[sc]=n0;G.P[sf]=s0;G.stopPick()}
  ok(win&&(safe?keep&&!boom:boom),'성공 '+win+', 그대로 '+keep+', 소멸 '+boom);return{win,boom,keep}}
/* ---------- 기능 자동 검수 ---------- */
const T=[
 ['접속과 빌드',async()=>{ok(G.started,'게임이 시작되지 않음');const v=(await(await fetch('version.txt?x='+Date.now(),{cache:'no-store'})).text()).trim();ok(String(window.SONMAT_BUILD)==v,'화면 빌드 '+window.SONMAT_BUILD+', 서버 빌드 '+v);return'빌드 '+v}],
 ['키보드 이동',async()=>{town();const a={x:G.P.x,y:G.P.y};const D=()=>Math.hypot(G.P.x-a.x,G.P.y-a.y);trace('D 누르기 전');kev('keydown','KeyD');trace('D 누른 뒤',{키받음:G.key('KeyD')});await until(()=>D()>1.5,8000);kev('keyup','KeyD');const d=D();trace('D 뗀 뒤',{이동칸:+d.toFixed(2)});ok(d>1.5,'8초 동안 '+d.toFixed(2)+'칸');await sleep(400);const e=D();await sleep(600);ok(Math.abs(D()-e)<.3,'키를 뗀 뒤에도 계속 움직임');return d.toFixed(1)+'칸 이동'}],
 ['기본 공격과 처치',async()=>{const m=await lure(),k=A.kills,x=G.P.xp,l=G.P.lv;const dead=await until(()=>{if(G.target!==m)G.target=m;kev('keydown','Space');kev('keyup','Space');return m.dead},25000);ok(dead,'25초 안에 처치하지 못함');ok(A.kills==k+1,'처치 수 '+(A.kills-k));ok(G.P.xp>x||G.P.lv>l,'경험치가 오르지 않음');return m.t.name+' 처치, 경험치 오름'}],
 ['스킬 (Q)',async()=>{const m=await lure();m.hp=1e6;G.P.mp=G.maxMp();G.target=m;const mp=G.P.mp,h=m.hp;await press('KeyQ');ok(await until(()=>m.hp<h,4000),'피해가 들어가지 않음');ok(G.P.mp<mp,'마나가 줄지 않음');return'마나 사용, 피해 '+Math.round(h-m.hp)}],
 ['물약 (1)',async()=>{town();G.P.hp=Math.floor(G.maxHp()*.4);const h=G.P.hp,n=G.CONS.hp0.get();await press('Digit1');await sleep(200);ok(G.CONS.hp0.get()==n-1,'물약 수 '+n+' → '+G.CONS.hp0.get());ok(G.P.hp>h,'체력이 오르지 않음');return'체력 '+h+' → '+Math.round(G.P.hp)}],
 ['장비 벗기와 입기',async()=>{town();const w=G.INV.eq.w,a=G.atkTxt(),n=G.INV.bag.length;G.unequip('w');ok(!G.INV.eq.w&&G.INV.bag.length==n+1,'벗은 장비가 가방에 없음');const b=G.atkTxt();G.equipFromBag(G.INV.bag.lastIndexOf(w));ok(G.INV.eq.w==w&&G.INV.bag.length==n&&G.atkTxt()==a,'다시 입은 뒤 값이 다름');ok(a!=b,'공격력이 바뀌지 않음');return'공격력 '+a+' → '+b+' → '+a}],
 ['상점 사기',async()=>{town();G.openShop0(G.NPCS.find(n=>n.kind=='potion'));await sleep(250);ok(!$('shopOv').hidden,'상점 창이 열리지 않음');const c=G.CONS.hp0,g=G.P.gold,n=c.get();const q=x=>{const b=document.querySelector('#shopL '+x);ok(b,'상점 단추가 없음 '+x);b.click()};q('[data-sn="c:hp0"][data-sd="1"]');q('[data-sn="c:hp0"][data-sd="1"]');q('[data-buyn="c:hp0"]');await sleep(200);const d=c.get()-n;ok(d==3,'산 개수 '+d);ok(g-G.P.gold==c.price*3,'쓴 금화 '+(g-G.P.gold));G.closeUI();return'3개, 금화 '+(c.price*3)}],
 ['상점 팔기',async()=>{town();G.INV.bag.push('w_dagger');G.save();G.openShop0(G.NPCS.find(n=>n.kind=='potion'));$('tabSell').click();await sleep(150);const g=G.P.gold,n=G.INV.bag.length;for(let i=0;i<2;i++){const b=document.querySelector('#shopL [data-sell="w_dagger"]');ok(b,'팔기 단추가 없음');b.click();await sleep(150)}if(!$('qtyBox').hidden)$('qtyOk').click();ok(G.INV.bag.length==n-1&&G.P.gold>g,'가방 '+n+' → '+G.INV.bag.length+', 금화 '+(G.P.gold-g));G.closeUI();return'금화 +'+(G.P.gold-g)}],
 ['창고 맡기고 꺼내기',async()=>{town();const s0=JSON.stringify([[...G.INV.bag].sort(),G.P.gold]),it=G.INV.bag[0];G.openShop0(G.NPCS.find(n=>n.kind=='store'));await sleep(200);const pick=async()=>{const b=[...document.querySelectorAll('#shopL [data-pk^="g:"]')][0];ok(b,'장비 칸이 없음');b.click();document.querySelector('#shopL [data-pk="gold"]').click();await sleep(100);$('bankV').value='1000';$('bankV').dispatchEvent(new Event('input'));$('bankOk').click();await sleep(100);$('bankGo').click();await sleep(150)};
    const g=G.P.gold;await pick();ok(G.P.store.includes(it)&&G.P.bank==1000&&G.P.gold==g-1000,'맡긴 뒤 창고 '+G.P.store+', 금화 '+G.P.bank);$('tabSell').click();await sleep(100);await pick();ok(!G.P.store.length&&!G.P.bank,'꺼낸 뒤 창고에 남음');ok(JSON.stringify([[...G.INV.bag].sort(),G.P.gold])==s0,'맡기기 전과 다름');G.closeUI();return G.nameK(it)+'와 금화 1000 왕복, 남거나 사라진 것 없음'}],
 ['강화 +0에서 +3',async()=>{town();G.INV.bag.push('w_iron');G.P.enh=Math.max(G.P.enh,10);const n=G.P.enh;for(let e=0;e<3;e++){const i=G.INV.bag.lastIndexOf(e?'w_iron+'+e:'w_iron');ok(i>=0,'+'+e+' 장비가 없음');G.openInv();G.startPick('w',0);G.doPick({b:i})}ok(G.INV.bag.includes('w_iron+3'),'+3이 되지 않음');ok(n-G.P.enh==3,'주문서 '+(n-G.P.enh)+'장 사용');G.closeUI();return'3번 모두 성공, 주문서 3장'}],
 /* 상한은 게임의 maxE로 읽음(숫자를 여기 적어 두지 않음). 상한에 닿은 장비는 시도 자체를 막아 장비와 주문서가 그대로여야 함 */
 ['강화 상한에서 막힘',async()=>{town();const M={w:G.maxE('w_iron'),a:G.maxE('a_mail')};for(const[t,b]of[['w','w_iron'],['a','a_mail']])for(const e of[M[t],M[t]+2])enhStop(t,b+'+'+e);G.closeUI();G.save();return`무기 +${M.w}, 방어구 +${M.a}과 그보다 2 높은 장비에 5번씩 써도 장비와 주문서가 그대로`}],
 /* 실패와 소멸은 상한이 +6보다 높아야 볼 수 있음. 가짜 서버에서 잠깐 운영자 캐릭터로 바꿔 확인하고 되돌림 */
 ['운영자 강화 실패와 상한',async()=>{town();const nm=G.P.nm;const r=G.asOp(()=>{const M={w:G.maxE('w_iron'),a:G.maxE('a_mail')};ok(M.w>6&&M.a>6,'운영자 상한이 아님: +'+M.w+', +'+M.a);const o=[];for(const[t,b]of[['w','w_iron'],['a','a_mail']]){o.push(enhOdds(t,b+'+5',b+'+6',40));for(const e of[M[t],M[t]+2])enhStop(t,b+'+'+e)}return{M,o,safe:enhOdds('w','w_iron+5','w_iron+6',40,1)}});G.closeUI();G.save();ok(G.P.nm===nm&&G.maxE('w_iron')==G.capN('w'),'일반 캐릭터로 돌아오지 않음');
    return`+5에서 40번씩: 무기 성공 ${r.o[0].win}, 소멸 ${r.o[0].boom} · 방어구 성공 ${r.o[1].win}, 소멸 ${r.o[1].boom} · 안전 주문서를 쓰면 성공 ${r.safe.win}, 그대로 ${r.safe.keep}, 소멸 0. 상한 무기 +${r.M.w}, 방어구 +${r.M.a}은 그대로`},1],
 ['던전 출입',async()=>{const d=G.DPORT.find(p=>p.fl==0&&p.lay==3);town();G.place(d.x+3,d.y+3);await sleep(1500);const g=G.gate(d);ok(g,'입구를 찾지 못함');trace('입구에 섬');G.P.x=g.x;G.P.y=g.y;if(await until(()=>G.P.warp,12000))trace('이동 시작');const in3=await until(()=>G.DLAY==3&&!G.P.warp,12000);trace(in3?'던전 도착':'던전 도착 못 함');ok(in3,'던전에 들어가지지 않음');const z=G.zoneOf(G.P.x,G.P.y);await sleep(500);ok(G.free(G.P.x,G.P.y,.2,false),'벽 속에 있음');G.place(139.5,141.5);return z}],
 ['마을귀환 (4)',async()=>{const p=G.arena(4);clear();G.place(p.x,p.y);await sleep(300);const n=G.P.ret;trace('4 누르기 전',{주문서:n});await press('Digit4');trace('4 누른 뒤',{주문서:G.P.ret});if(await until(()=>/여명의 마을|바람항/.test(G.zoneOf(G.P.x,G.P.y)),8000))trace('마을 좌표에 닿음');const bk=await until(()=>/여명의 마을|바람항/.test(G.zoneOf(G.P.x,G.P.y))&&!G.P.warp,8000);trace(bk?'귀환 끝':'귀환 못 끝냄');ok(bk,'마을로 돌아가지 않음: '+G.zoneOf(G.P.x,G.P.y));ok(G.P.ret==n-1,'주문서 수');return G.zoneOf(G.P.x,G.P.y)}],
 ['쓰러짐과 부활',async()=>{const m=await lure();G.P.xp=100;G.P.hp=1;A.god=false;for(let i=0;i<30&&!G.P.dead;i++){G.hurt(m);await sleep(50)}ok(G.P.dead,'쓰러지지 않음');ok(await until(()=>!$('deadOv').hidden,4000),'부활 창이 뜨지 않음');$('revBtn').click();await sleep(400);ok(!G.P.dead&&G.P.hp>0,'부활하지 않음');const x=G.P.xp;clear();return G.zoneOf(G.P.x,G.P.y)+'에서 부활, 경험치 100 → '+x}],
 ['서버 저장',async()=>{town();G.P.gold+=7;G.save();const r=await G.CLOUD.push(false,true);ok(r,'저장 요청 실패');if(LOCAL)ok(inv(srvSlot())==inv(slotRaw(myRaw())),'서버 기록과 화면이 다름');return'기기와 서버 기록이 같음'}],
 ['통신이 끊긴 뒤 다시 저장',async()=>{QANET.setFault('offline');G.P.gold+=11;G.save();await sleep(100);const r=await G.CLOUD.push(false,true);ok(!r,'끊겼는데 성공으로 나옴');ok(G.CLOUD.pending,'보낼 기록이 남아 있지 않음');QANET.setFault('');ok(await until(()=>!G.CLOUD.pending,26000),'26초 안에 다시 보내지 않음');if(LOCAL)ok(srvSlot().gold==G.P.gold,'서버 금화가 다름');return'끊긴 동안의 변화가 다시 연결된 뒤 저장됨'},1],
 ['답만 사라진 저장',async()=>{QANET.setFault('lose');G.P.gold+=13;G.save();await G.CLOUD.push(false,true);QANET.setFault('');G.P.gold+=1;G.save();const r=await G.CLOUD.push(false,true);ok(r,'다음 저장이 실패');ok(srvSlot().gold==G.P.gold,'서버 금화가 다름');return'이중 차감이나 되돌아감 없음'},1],
 ['파티 신청과 탈퇴',async()=>{town();G.NET.quit();for(let i=0;i<3;i++)QANET.addBot('qabot'+i,{n:'시험동료'+(i+1),c:['elf','mage','knight'][i],l:15,x:G.P.x+1.5+i*.8,y:G.P.y+1-i*.8,h:[100,60,25][i]});ok(await until(()=>G.NET.list().length>=3,8000),'동료가 보이지 않음');for(const r of G.NET.list().filter(r=>/^qabot/.test(r.uid))){G.NET.invite(r);await sleep(1100)}ok(await until(()=>G.NET.party().length==3,8000),'파티원 '+G.NET.party().length+'명');trace('파티 3명',{파티원:G.NET.party().length,창보임:!$('ptyBox').hidden});ok(await until(()=>!$('ptyBox').hidden,3000),'파티 창이 보이지 않음');trace('파티 창 보임');G.NET.quit();await sleep(400);ok(!G.NET.party().length,'탈퇴 뒤에도 남음');for(let i=0;i<3;i++)QANET.delBot('qabot'+i);return'3명과 파티, 파티 창 표시, 탈퇴'},1]];
const KEY='qa-auto',load=()=>{try{return JSON.parse(sessionStorage.getItem(KEY)||'null')}catch(e){return null}},put=o=>o?sessionStorage.setItem(KEY,JSON.stringify(o)):sessionStorage.removeItem(KEY);
let last=null,busy=false;
const env=()=>({빌드:String(window.SONMAT_BUILD),시각:new Date().toISOString(),방식:LOCAL?'가짜 서버':'시험 서버(sonmat-test)',직업:G.P.cls,레벨:G.P.lv,화면:innerWidth+'x'+innerHeight+' ×'+devicePixelRatio,그래픽:gpu,WebGL:gpu=='WebGL 없음'?'없음 (3D 대신 2D 그림으로 대체)':gpu=='확인 불가'?'확인 불가':'있음',소프트웨어그리기:SOFT||gpu=='WebGL 없음',몬스터공간엔진:ENG(),브라우저:navigator.userAgent});
function show(o){if(window.QA_MORE)QA_MORE(o);last=o;$('qaOut').textContent=JSON.stringify(o,null,1);$('qaRes').hidden=false}
function verdict(o){o.환경=env();const b=(o.기능||[]).filter(x=>x.결과=='실패').length,n=(o.기능||[]).length,c=(o.기능||[]).filter(x=>x.보정결과=='실패').length;o.요약=(n?`기능 ${n-b}/${n} 통과`+(c!=b?` (느린 화면을 감안하면 ${n-c}/${n})`:''):'')+(o.성능&&o.성능.length?`${n?', ':''}성능 ${o.성능.length}회 측정`:'')+`, 오류 ${o.오류.length}개, 정식 서버 접속 시도 ${o.정식서버차단.length}번`;document.title='QA 끝 · '+o.요약;document.body.dataset.qa='done';sessionStorage.removeItem('qa-once:'+location.search);show(o);say(o.요약)}
/* ?order=40,20,10,5 : 마릿수 순서를 바꿔 '첫 전투'와 '마릿수'의 영향을 나눠 봄. 없으면 예전과 같은 5,10,20,40 */
const ORDER=(o=>o.length?o:[5,10,20,40])((qs.get('order')||'').split(',').map(Number).filter(n=>n>=1&&n<=40).slice(0,8));
/* what: all | func | crowd. 재접속 시험은 화면을 정말로 새로 불러온 뒤 이어서 함 */
async function auto(what='all',o={}){if(busy)return;busy=true;document.title='QA 진행 중';document.body.dataset.qa='run';const S=o.resume||{what,sec:o.sec||20,type:o.type||'',res:{환경:env(),기능:[],성능:[],오류:[],정식서버차단:[]},step:'func'};const R=S.res;
  try{if(S.step=='func'){if(what!='crowd')for(const[n,f,loc]of T){if(loc&&!LOCAL)continue;say('시험 중: '+n);const e0=QA_ERR.length,t=performance.now();LATE=[];TRACE=[];const g0=A.gt,n0=A.n;let r;try{r={시험:n,결과:'통과',내용:await f()}}catch(e){r={시험:n,결과:'실패',내용:String(e&&e.message||e)}}r.보정결과=r.결과;if(LATE.length){r.늦음=LATE;if(r.결과=='통과'){r.결과='실패';r.원인='기능은 끝까지 됨. 화면이 느려 정해진 실제 초를 넘김'}}if(TRACE.length)r.과정=TRACE;QANET.setFault('');clear();if(G.uiOpen)G.closeUI();if(QA_ERR.length>e0){r.오류=QA_ERR.slice(e0);r.결과=r.보정결과='실패'}r.게임초=+(A.gt-g0).toFixed(1);r.FPS=+((A.n-n0)*1000/(performance.now()-t)).toFixed(1);r.초=+((performance.now()-t)/1000).toFixed(1);R.기능.push(r);show(R)}
      if(what!='crowd'){town();G.save();await G.CLOUD.push(false,true);S.step='back';S.want=inv(slotRaw(myRaw()));R.오류.push(...QA_ERR);R.정식서버차단.push(...QANET.blocked);put(S);say('재접속 시험: 화면을 다시 불러와요');await sleep(300);location.reload();return}S.step='crowd'}
    if(S.step=='back'){await sleep(1500);const now=inv(slotRaw(myRaw())),mem=JSON.stringify([G.P.gold,G.P.lv]),w=JSON.parse(S.want),good=now==S.want&&mem==JSON.stringify([w[0],w[9]]);R.기능.push({시험:'재접속',결과:good?'통과':'실패',보정결과:good?'통과':'실패',내용:good?'화면을 새로 불러온 뒤 금화, 장비, 창고, 주문서, 레벨이 같음':'전 '+S.want+' / 뒤 '+now});S.step='crowd';put(null);show(R)}
    if(S.what!='func')for(const n of ORDER){say(`집단 전투 ${n}마리 (${S.sec}초)`);R.성능.push(await crowdTest(n,S.type||typeSel(),S.sec));show(R)}
  }catch(e){R.오류.push('검수 도구 오류: '+(e&&e.stack||e))}
  R.오류.push(...QA_ERR);R.정식서버차단.push(...QANET.blocked);clear();if(G.started)G.place(139.5,141.5);busy=false;verdict(R)}
/* ---------- 화면 ---------- */
const css=document.createElement('style');css.textContent=`#qaBtn{position:fixed;left:50%;top:4px;transform:translateX(-50%);z-index:100000;background:#7a1f17;color:#fff;border:1px solid #e8b070;border-radius:8px;font:700 14px/1 sans-serif;padding:9px 14px;min-height:34px;cursor:pointer}
#qaP{position:fixed;left:50%;top:44px;transform:translateX(-50%);z-index:100000;width:min(560px,96vw);max-height:calc(100vh - 56px);overflow:auto;background:rgba(18,16,14,.96);color:#eee;border:1px solid #a07a3a;border-radius:10px;padding:10px 12px;font:14px/1.45 sans-serif;box-sizing:border-box;-webkit-user-select:text;user-select:text}
#qaP[hidden],#qaRes[hidden]{display:none}#qaP h4{margin:10px 0 5px;color:#f0cf86;font-size:14px}#qaP button{background:#3a2c1a;color:#ffe9c0;border:1px solid #8a6a38;border-radius:7px;padding:8px 10px;margin:0 4px 5px 0;font:600 13px/1.1 sans-serif;min-height:34px;cursor:pointer}#qaP button.go{background:#7a1f17;color:#fff}#qaP select,#qaP input{background:#0c0a08;color:#fff;border:1px solid #8a6a38;border-radius:6px;padding:6px;font:13px sans-serif;margin:0 6px 5px 0;min-height:34px;box-sizing:border-box}#qaP input[type=number]{width:64px}#qaOut{white-space:pre-wrap;word-break:break-all;background:#000;padding:8px;border-radius:6px;font:12px/1.4 monospace;max-height:260px;overflow:auto;margin:4px 0}#qaSt{color:#bfe8a0;min-height:20px}#qaLive{font:12px/1.4 monospace;color:#d8ffd0;white-space:pre-wrap}#qaHow{color:#cbb98f;font-size:13px}`;document.head.appendChild(css);
const names={knight:'기사',elf:'요정',mage:'법사',squire:'견습'};
const types=[['orcw','오크 전사 Lv 11'],['goblin','풀숲 고블린 Lv 2'],['gwolf','회색 늑대 Lv 7'],['skel','스켈레톤 Lv 15'],['scorp','집게 전갈 (옆으로 넓음)'],['orca','오크 궁수 Lv 10'],['lizard','모래비늘 도마뱀전사 Lv 21'],['ogolem','흑요석 골렘 Lv 27 (큰 몬스터)']].filter(x=>G.MT[x[0]]);
const el=document.createElement('div');el.innerHTML=`<button id="qaBtn" type="button" aria-expanded="false" aria-controls="qaP">검수 도구</button><div id="qaP" role="region" aria-label="검수 도구" hidden>
<div id="qaSt" role="status">준비됨</div><div id="qaLive"></div>
<h4>한 번에 자동 검수</h4><button class="go" data-a="all">전부 (약 3분)</button><button data-a="func">기능만 (약 1분)</button><button data-a="crowd">집단 전투만 (약 2분)</button>
<h4>성능 측정</h4><button data-a="pf0">측정 시작</button><button data-a="pf1">측정 끝내고 결과 보기</button>
<h4>집단 전투</h4><select id="qaType" aria-label="몬스터 종류">${types.map(t=>`<option value="${t[0]}">${t[1]}</option>`).join('')}</select><label><input type="checkbox" id="qaGod" checked> 체력 자동 회복</label> <label><input type="checkbox" id="qaAuto"> 시험용 자동 조작</label><br>${[5,10,20,40].map(n=>`<button data-c="${n}">${n}마리</button>`).join('')}<button data-a="clear">몬스터 치우기</button><br><button data-a="chase">고른 사냥터 몬스터가 걸어서 쫓아오게</button><button data-a="mt0">겹침 재기 시작</button><button data-a="mt1">겹침 재기 끝</button><button data-a="eng">새 공간 엔진 켜기/끄기 (다시 시작)</button>
<h4>캐릭터</h4>${LOCAL?`<select id="qaCls" aria-label="직업">${Object.entries(names).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select><select id="qaG" aria-label="성별"><option value="m">남</option><option value="f">여</option></select>레벨 <input id="qaLv" type="number" min="1" max="39" aria-label="레벨"> 강화 +<input id="qaEnh" type="number" min="0" max="9" aria-label="강화"><button data-a="char">이 캐릭터로 다시 시작</button>`:'<span>시험 서버에서는 게임 메뉴의 캐릭터 선택으로 바꿔요.</span>'}
<h4>이동</h4><select id="qaHunt" aria-label="사냥터">${HUNT.map(h=>`<option value="${h.id}">${h.n} · Lv ${h.lv}</option>`).join('')}</select><button data-a="hunt">사냥터로</button><br>${TOWNS.map((t,i)=>`<button data-t="${i}">${t[0]}</button>`).join('')}<div id="qaHow"></div>
<h4>기능</h4><button data-n="store">창고 열기</button><button data-n="potion">물약 상점</button><button data-n="weapon">무기 상점</button><button data-n="skill">스킬 상인</button><button data-a="kit">강화 재료 넣기</button><button data-a="reload">재접속</button>${LOCAL?'<button data-a="bots">시험 동료 3명 부르기</button>':''}
<h4>통신 장애 흉내</h4><button data-f="offline">끊김</button><button data-f="hang">응답 없음</button><button data-f="lose">답만 사라짐</button><button data-d="300">300ms 늦춤</button><button data-f="">정상으로</button>
<div id="qaRes" hidden><h4>결과</h4><button data-a="copy">결과 복사</button><button data-a="down">파일로 받기</button><pre id="qaOut" tabindex="0"></pre></div></div>`;
document.body.appendChild(el);
for(const t of['pointerdown','pointerup','mousedown','mouseup','click','touchstart','wheel','keydown','keyup','contextmenu'])el.addEventListener(t,e=>{if(t=='wheel'||e.target.closest('#qaP,#qaBtn'))e.stopPropagation()},{passive:true});
let MT_=null;const say=t=>{$('qaSt').textContent=t},typeSel=()=>$('qaType').value,how=()=>{const h=HUNT.find(h=>h.id==$('qaHunt').value);$('qaHow').textContent='걸어가는 길: '+h.how};
$('qaHunt').onchange=how;how();if(LOCAL){$('qaCls').value=qs.get('cls')||'knight';$('qaLv').value=qs.get('lv')||15;$('qaEnh').value=qs.get('enh')||3;$('qaG').value=qs.get('g')||'m'}
$('qaBtn').onclick=()=>{const p=$('qaP');p.hidden=!p.hidden;$('qaBtn').setAttribute('aria-expanded',String(!p.hidden))};
setInterval(()=>{if($('qaP').hidden)return;const s=QANET.stats();$('qaLive').textContent=`FPS ${live.length} · 메모리 ${mem()??'확인 불가'}MB · 주변 몬스터 ${G.near(12)} · 빌드 ${window.SONMAT_BUILD} · 공간 엔진 ${ENG()}${live.length<20?' · 게임이 느리게 흐름':''}\n통신: ${s.방식}, 요청 ${s.요청}, 실패 ${s.실패}${s.지연중앙값ms!=null?`, 지연 ${s.지연중앙값ms}ms (p95 ${s.지연p95ms})`:''}${QANET.fault||QANET.delay?' · 장애 흉내 켜짐':''}\n위치: ${G.started?G.zoneOf(G.P.x,G.P.y):'접속 전'}${PF.run?' · 측정 중 '+Math.round((performance.now()-PF.t0)/1000)+'초':''}`},500);
const fold=()=>{if(innerHeight<600||innerWidth<900){$('qaP').hidden=true;$('qaBtn').setAttribute('aria-expanded','false')}};
$('qaP').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(!G.started){say('먼저 게임에 들어가 주세요');return}if(busy&&d.a!='copy'&&d.a!='down'){say('자동 검수가 도는 중이에요');return}
  if(d.c){const n=crowd(+d.c,typeSel(),{god:$('qaGod').checked,auto:$('qaAuto').checked,keep:false});say(n?`${n}마리를 불렀어요`:'자리를 찾지 못했어요');fold()}
  else if(d.t){const t=TOWNS[d.t];clear();say(G.place(t[1],t[2]));fold()}
  else if(d.n){clear();const n=G.NPCS.find(n=>n.kind==d.n);G.place(n.x+1.2,n.y+1.2);G.openShop0(n);say(n.name);$('qaP').hidden=true}
  else if('f'in d){QANET.delay=0;QANET.setFault(d.f);say(d.f?'장애 흉내: '+b.textContent:'통신 정상')}
  else if(d.d){QANET.setFault('');QANET.delay=+d.d;say('통신을 '+d.d+'ms 늦춰요')}
  else if(['all','func','crowd'].includes(d.a))auto(d.a);
  else if(d.a=='pf0'){pfStart();say('측정 중이에요. 게임을 하다가 끝내기를 눌러 주세요');fold()}
  else if(d.a=='pf1'){if(!PF.run){say('먼저 측정을 시작해 주세요');return}show(Object.assign({환경:env()},pfStop()));say('측정 끝')}
  else if(d.a=='chase'){const n=chaseField($('qaHunt').value);say(n?`${n}마리가 제자리에서 걸어와요`:'그 사냥터에 몬스터가 없어요');fold()}
  else if(d.a=='mt0'){MT_=meter(A.field&&!A.added.length?m=>A.field.has(m):null);say(MT_?'겹침을 재는 중이에요':'이 빌드에서는 잴 수 없어요');fold()}
  else if(d.a=='mt1'){if(!MT_){say('먼저 재기를 시작해 주세요');return}show({환경:env(),겹침:meterEnd(MT_)});MT_=null;say('겹침 재기 끝')}
  else if(d.a=='eng'){const q=new URLSearchParams(location.search);q.delete('auto');if(q.has('space')){q.delete('space');q.delete('build')}else{q.set('space','e12');q.set('build','space')}location.search='?'+q}
  else if(d.a=='clear'){clear();say('치웠어요')}
  else if(d.a=='hunt'){clear();const h=HUNT.find(h=>h.id==$('qaHunt').value),z=G.hunt(h);say(z?`${h.n}: ${z}`:'그 사냥터에 몬스터가 없어요');fold()}
  else if(d.a=='char'){const q=new URLSearchParams(location.search);q.delete('auto');q.set('cls',$('qaCls').value);q.set('lv',$('qaLv').value);q.set('enh',$('qaEnh').value);q.set('g',$('qaG').value);q.set('r',Date.now());location.search='?'+q}
  else if(d.a=='kit'){G.P.enh+=50;G.P.aenh+=50;G.P.wsafe+=10;G.P.asafe+=10;G.P.gold+=100000;G.save();say('무기·방어구 강화 주문서 50장씩, 안전 주문서 10장씩, 금화 10만을 넣었어요')}
  else if(d.a=='reload'){G.save();await G.CLOUD.push(false,true);location.reload()}
  else if(d.a=='bots'){for(let i=0;i<3;i++)QANET.addBot('qabot'+i,{n:'시험동료'+(i+1),c:['elf','mage','knight'][i],l:15,x:G.P.x+1.5+i*.8,y:G.P.y+1-i*.8,h:[100,60,25][i]});say('곁에 나타나요. 동료를 눌러 파티 신청을 해 보세요');fold()}
  else if(d.a=='copy'){const t=JSON.stringify(last,null,1);try{await navigator.clipboard.writeText(t);say('복사했어요')}catch(x){const r=document.createRange();r.selectNodeContents($('qaOut'));getSelection().removeAllRanges();getSelection().addRange(r);say('결과를 골라 두었어요. Ctrl+C로 복사해 주세요')}}
  else if(d.a=='down'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(last,null,1)],{type:'application/json'}));a.download='sonmat-qa-b'+window.SONMAT_BUILD+'.json';a.click()}});
window.QA={G,meter,meterEnd,chaseField,auto,crowd,crowdTest,clear,perf:{start:pfStart,stop:pfStop},hunt:i=>G.hunt(HUNT.find(h=>h.id==i)),HUNT,press,report:()=>last,show,env};
/* 자동 시작: ?auto=all|func|crowd  ?sec=20 (집단 전투 한 번의 길이, 5~60)  ?mob=orcw */
(async()=>{if(!await until(()=>G.started,60000)){if(qs.get('auto')){document.title='QA 실패 · 게임이 시작되지 않음'}return}
  document.body.dataset.qa='ready';const S=load();if(S){$('qaP').hidden=false;auto(S.what,{resume:S});return}
  /* 한 번 끝난 뒤 같은 주소를 같은 창에서 다시 열면 다시 시작함. 예전에는 표시가 남아, 두 번째부터 아무 말 없이 마을에 서 있기만 했음.
     재는 도중에 화면이 새로 불러와졌으면 저절로 다시 돌지 않고 제목으로 알림 (한 번 더 새로고침하면 시작) */
  const a=qs.get('auto'),once='qa-once:'+location.search;if(!['all','func','crowd'].includes(a))return;
  if(sessionStorage.getItem(once)){sessionStorage.removeItem(once);document.title='QA 중단됨 · 재는 도중에 화면이 새로 열렸어요. 새로고침하면 처음부터 다시 재요';$('qaP').hidden=false;say('재는 도중에 화면이 새로 열렸어요. 새로고침하면 다시 시작해요');return}
  {sessionStorage.setItem(once,'1');$('qaP').hidden=false;await sleep(3000);auto(a,{sec:Math.max(5,Math.min(60,+qs.get('sec')||20)),type:qs.get('mob')})}})();
})();
