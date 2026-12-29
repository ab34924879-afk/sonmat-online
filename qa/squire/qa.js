/* 견습 패키지 검수판의 도구 (qa/play.html?build=squire 에서만 읽는다. 정식 게임에는 들어가지 않는다)
   tools/qa_squire.sh 가 이 파일을 qa/build/squire/ 에 담고, 게임 파일의 맨 앞에서 부르게 한다. qa/server.js(가짜 서버)와 qa/start.js 다음, 게임보다 먼저 돈다
   하는 일
     1. 견습 시험 스위치를 켠다
     2. 정식에 아직 없는 그림과 글꼴을 이 시험판 폴더에서 읽게 한다
     3. 숙련 서버를 흉내 낸다: 셈은 서버에 올릴 규칙(functions/mastery.js) 그대로. 답을 잃거나 늦거나 꺼진 상황, 삭제 알림이 늦는 상황을 만들 수 있다
     4. 검수 도구 창에 견습 칸을 붙인다: 무기, 레벨, 숙련 기록, 삭제와 복구, 다른 기기 전직, 동작 보기와 느리게 보기
   아무것도 밖으로 보내지 않는다. 기록은 이 브라우저 안에만 남는다 */
(()=>{'use strict';if(!window.QA_BUILD||window.QA_SRV!='local')return;
const LS=localStorage,SS=sessionStorage,DIR='qa/build/squire/',B=window.QA_BUILD,URLK='http://127.0.0.1/qa-mastery',now=()=>Date.now();
/* ---------- 1. 스위치 ---------- */
const q=new URLSearchParams(location.search),old=location.search,fresh=SS.getItem('qa-sq')!==old&&q.get('login')!='1'&&q.get('keep')!='1';
for(const[k,v]of Object.entries({sqpack:'1',sqmst:'1',jobfx:'3',jobsrv:'1',msturl:URLK}))if(!q.has(k))q.set(k,v);
try{history.replaceState(null,'',location.pathname+'?'+q)/* 주소의 바탕이 정식 게임 폴더라, 물음표만 적으면 다시 열 때 정식 게임이 열린다 */}catch(e){}SS.setItem('qa-sq',location.search);if(q.get('login')!='1')SS.setItem('qa-boot',location.search);
/* ---------- 2. 시험판 폴더의 그림 ---------- */
const HAS=new Set([...(B.extra||[]),'functions/mastery.js']),base=()=>new URL('.',document.baseURI).href;
const map=u=>{try{const a=new URL(u,document.baseURI),b=base();if(!a.href.startsWith(b))return u;const p=a.href.slice(b.length).split('?')[0];return HAS.has(p)?DIR+p+a.search:u}catch(e){return u}};
for(const C of[HTMLImageElement,HTMLScriptElement]){const d=Object.getOwnPropertyDescriptor(C.prototype,'src');Object.defineProperty(C.prototype,'src',{...d,set(v){d.set.call(this,map(String(v)))}})}
/* ---------- 3. 숙련 서버 ---------- */
const load=(k,d)=>{try{return JSON.parse(LS.getItem(k))||d}catch(e){return d}},put=(k,v)=>LS.setItem(k,JSON.stringify(v)),MK='qa-mst',D=()=>load(MK,{r:{},q:{},upd:0,jobs:[]});
const mode={lose:0,off:false,slow:0,hold:!!load('qa-mst-hold',0)},sent=load('qa-mst-sent',[]),wait=ms=>new Promise(r=>setTimeout(r,ms));
const raw=()=>{const d=load('qa-db',{});return d.saves&&d.saves.qauser?d.saves.qauser.raw:Object.values(d.saves||{})[0]?.raw||null};
/* 요청 하나. functions/masterycall.js 의 run 과 같은 차례: 저장, 기록, 접속 기록을 읽어 규칙에 넣고 바뀐 것만 적는다 */
function serve(m){const C=window.MASTERYCORE,d=D(),k=m.cn+'/'+m.sid,x=C.handle(raw(),d.upd,d.r[m.cn]||null,d.q[k]||null,m,now());if(x.doc)d.r[m.cn]=x.doc;if(x.run)d.q[k]=x.run;if(x.doc||x.run)put(MK,d);return x.out}
/* 저장이 바뀐 것을 서버가 안다: 사라진 번호와 나타난 번호를 할 일로 적고 처리한다. hold 면 처리하지 않고 쌓아 둔다(늦은 알림) */
function saw(before,after){const C=window.MASTERYCORE,d=D();d.upd=now();if(C){const f=C.diff(before,after);for(const c of f.gone)d.jobs.push({cn:c,what:'gone',at:d.upd});for(const c of f.back)d.jobs.push({cn:c,what:'back',at:d.upd})}put(MK,d);if(!mode.hold)settle(false)}
function settle(rev){const C=window.MASTERYCORE,d=D();if(!C)return 0;const L=rev?d.jobs.slice().reverse():d.jobs;for(const j of L){const n=d.r[j.cn]&&C.note(d.r[j.cn],j.what,j.at);if(n)d.r[j.cn]=n}d.jobs=[];put(MK,d);return L.length}
const F=window.fetch;window.fetch=async(i,o={})=>{const u=typeof i=='string'?i:i.url||String(i);
  if(u.startsWith(URLK)){const m=JSON.parse(o.body);if(m.op=='add'){sent.push({at:now(),m});if(sent.length>60)sent.shift();put('qa-mst-sent',sent)}
    if(mode.off)throw new TypeError('Failed to fetch');if(mode.slow)await wait(mode.slow);const r=serve(m);if(mode.lose&&m.op=='add'){mode.lose--;show();throw new TypeError('Failed to fetch')}show();return new Response(JSON.stringify(r),{status:200,headers:{'Content-Type':'application/json'}})}
  const w=/firestore\.googleapis\.com/.test(u)&&/\/saves\//.test(u)&&String(o.method).toUpperCase()=='PATCH',b=w?raw():0,r=await F(typeof i=='string'?map(i):i,o);if(w&&r.ok)saw(b,raw());return r};
/* 저장을 밖에서 바꾼다(운영자 복구, 다른 기기). 게임의 조건 검사가 "다른 곳에서 바뀜"을 알 수 있게 저장 시각도 바꾼다 */
function write(s){const d=load('qa-db',{}),b=raw(),id=d.saves.qauser?'qauser':Object.keys(d.saves)[0];d.clk=(d.clk||0)+1;d.saves[id].raw=s;d.saves[id].ut=new Date(1.7e12+d.clk*1000).toISOString();put('qa-db',d);saw(b,s);return d.saves[id].ut}
/* ---------- 시작 캐릭터 ---------- */
const WP=[['sol_dagger','단검'],['sol_sword','한손검'],['sol_two','양손검'],['b_bow','활'],['sol_staff','지팡이']];
if(fresh){const o=JSON.parse(LS.getItem('ashen-frontier-proto-v1:qa')||'null');if(o&&window.QA_CHAR){const lv=Math.max(1,Math.min(10,+(q.get('lv')||9)||9)),c=window.QA_CHAR('squire',Math.min(9,lv),0,q.get('g'));
    Object.assign(c,{lv,cn:Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join(''),nm:'검수견습',gold:3000,pos:{x:108,y:122},pot0:30,pot:0,pot2:0,mpot:10,enh:5,aenh:5,wsafe:0,asafe:0,learn:[],hpA:[8,9,7,8,9,8,8,8,9].slice(0,lv-1),clsLv:0});c.inv={bag:['sol_dagger','sol_two','b_bow','sol_staff'],eq:{w:'sol_sword',a:'a_leather',sh:'sh_wood'}};
    const s=JSON.stringify(Object.assign({},c,{v:2,slots:[c,null,null]}));LS.setItem('ashen-frontier-proto-v1:qa',s);const d=load('qa-db',{});d.saves.qauser.raw=s;put('qa-db',d);SS.setItem('af-slot','0');for(const k of[MK,'qa-mst-sent','qa-mst-hold','qa-sq-keep'])LS.removeItem(k);sent.length=0;mode.hold=false;for(let i=LS.length;i--;){const k=LS.key(i);if(/^af-mst/.test(k))LS.removeItem(k)}}}
/* ---------- 4. 시간: 느리게 보기와 한 장면씩 ---------- */
const T={rate:1,stop:false,real:performance.now.bind(performance),t:performance.now(),at:performance.now(),q:[],one:false};
const tick=()=>{const r=T.real();if(!T.stop)T.t+=(r-T.at)*T.rate;T.at=r;return T.t};performance.now=tick;
const RAF=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>{if(T.stop){T.q.push(f);return 0}return RAF(()=>{if(T.stop)T.q.push(f);else f(tick())})};
const setT=(rate,stop)=>{tick();T.rate=rate;T.stop=stop;if(!stop)for(const f of T.q.splice(0))requestAnimationFrame(f)},step=()=>{if(!T.stop)setT(T.rate,true);T.t+=1000/60;for(const f of T.q.splice(0))f(T.t)};
/* ---------- 게임 안쪽 ---------- */
const run=(f,...a)=>window.__qa('('+f+')(...'+JSON.stringify(a)+')'),live=()=>{try{return window.__qa('started&&P.lv>0&&!P.dead')}catch(e){return false}},$=i=>document.getElementById(i);
const D8=['오른쪽 아래','아래','왼쪽 아래','왼쪽','왼쪽 위','위','오른쪽 위','오른쪽'];/* 화면에서 바라보는 방향. 자리의 축이 45도 돌아 있다 */
const wear=k=>run(k=>{const w=INV.eq.w;if(w===k)return;const i=INV.bag.indexOf(k);if(i>=0)INV.bag.splice(i,1);if(w)INV.bag.push(w);INV.eq.w=k;if(ITEMS[k].hands==2&&INV.eq.sh){INV.bag.push(INV.eq.sh);INV.eq.sh=null}else if(ITEMS[k].hands!=2&&!INV.eq.sh){const j=INV.bag.indexOf('sh_wood');if(j>=0){INV.bag.splice(j,1);INV.eq.sh='sh_wood'}}P.atkCd=0;save()},k);
/* 동작 하나를 실제 게임의 공격, 스킬, 피격, 쓰러짐으로 일으킨다 */
let act='',dir=0,again=0;
const pose=(a,d)=>run((a,a0)=>{P.dead=false;P.hp=Math.max(P.hp,maxHp());P.mp=maxMp();P.mv=null;P.pend=null;P.last=9;P.skCd=0;P.atkCd=0;P.swingT=P.shotT=P.chopT=0;P.sqDraw=0;P.moving=false;$('deadOv').hidden=true;mobHold=null;const r=a0*Math.PI/4;P.fx=Math.cos(r);P.fy=Math.sin(r);P.hd=a0;
  /* 다른 몬스터가 가리지 않게 상대 하나만 남기고, 끝내기에서 모두 되돌린다 */let S=window.__sq;if(!S){const m=mobs.find(m=>!m.t.boss&&!m.dead&&!m.pk);if(!m)return;S=window.__sq={x:P.x,y:P.y,all:mobs.slice(),m,o:[m.x,m.y,m.hp]};mobs.length=0;mobs.push(m)}P.x=S.x;P.y=S.y;const m=S.m;const far=wKind()=='bow'||wKind()=='staff'&&a=='skill';
  if(a=='attack'||a=='skill'||a=='hit'){const L=a=='hit'||!far?1.15:3.4;m.x=P.x+P.fx*L;m.y=P.y+P.fy*L;const g=rangeP(m)*.88,l=dist(P,m);if(!(far&&a!='hit')&&l>g){m.x=P.x+(m.x-P.x)*g/l;m.y=P.y+(m.y-P.y)*g/l}m.dead=false;m.hp=m.maxHp||m.t.hp;m.aggro=0;m.atkT=9e9;m.st='idle';m.wt=9e9;target=m;faceTo(m)}else{target=null;m.x=P.x+30;m.y=P.y+30}
  if(a=='walk')P.mv={x:P.x+P.fx*4,y:P.y+P.fy*4};if(a=='attack'){P.lastAtk=time;P.combo=(P.combo||0)+1&1;doAttack()}if(a=='skill')doSpin();if(a=='hit')hurt(m,1,0,1);if(a=='die'){P.hp=1;hurt({x:P.x+1,y:P.y,t:{atk:[500,500],lv:9,name:'검수'},lv:9},50,0,1);if(!P.dead){P.hp=0;P.dead=true}}},a,d);
const loopT={idle:2000,walk:1300,attack:1200,skill:1600,hit:900,die:2600};
let round=false;const stop=()=>{act='';clearInterval(again);try{run(()=>{P.dead=false;P.hp=maxHp();P.mv=null;$('deadOv').hidden=true;const S=window.__sq;if(S){[S.m.x,S.m.y,S.m.hp]=S.o;S.m.dead=false;S.m.wt=1;S.m.atkT=0;mobs.length=0;mobs.push(...S.all);target=null;P.x=S.x;P.y=S.y;delete window.__sq}})}catch(e){}};
const play=a=>{act=a;let at=-1e9;clearInterval(again);again=setInterval(()=>{if(T.stop||tick()-at<loopT[a])return;if(at>0&&round)dir=(dir+1)%8;at=tick();try{pose(a,dir)}catch(e){window.QA_ERR.push('동작 보기: '+e.message)}show()},50)};
/* ---------- 화면 ---------- */
const btn=(a,t)=>`<button type="button" data-s="${a}">${t}</button>`;let told='';
function show(){const o=$('sqInfo');if(!o)return;const d=D(),L=[];let g=null;try{g=run(()=>({nm:P.nm,lv:P.lv,cls:P.cls,cn:P.cn,w:INV.eq.w,gold:P.gold,xp:P.xp,ui:window.MASTERY&&MASTERY.count(),v:window.MASTERY&&MASTERY.v}))}catch(e){}
  if(g){L.push(`캐릭터 ${g.nm} · ${g.lv}레벨 · ${g.cls} · 고유 번호 ${String(g.cn).slice(0,8)}`);L.push(`화면의 숙련   ${(g.ui||[]).join(' / ')}  (단검 / 한손검 / 양손검 / 활 / 지팡이)`)}
  for(const c in d.r){const r=d.r[c],gone=r.gone>r.back;L.push(`서버의 숙련   ${r.k.join(' / ')}  ${r.nm} · 번호 ${c.slice(0,8)}${g&&g.cn===c?' (지금 캐릭터)':''}${gone?' · 지움 표시':''}`)}
  L.push(`밀린 삭제·복구 알림 ${d.jobs.length}개${mode.hold?' (알림을 늦추는 중)':''} · 보낸 처치 요청 ${sent.length}개`);
  L.push(`숙련 서버: ${mode.off?'꺼짐':mode.lose?'다음 답 '+mode.lose+'번 잃음':mode.slow?mode.slow/1000+'초 늦음':'정상'}`);if(act)L.push(`동작 ${act} · 방향 ${D8[dir]} · 속도 ${T.stop?'멈춤':T.rate+'배'}`);
  if(told)L.push('방금: '+told);if(no3d)L.push('이 브라우저에는 WebGL이 없어 3D를 빼고 동작 그림으로 그립니다 (캐릭터 동작 그림은 휴대폰과 같은 그림)');L.push(`화면 오류 ${window.QA_ERR.length}개 ${window.QA_ERR.slice(-2).join(' | ')}`);o.textContent=L.join('\n')}
const say=t=>{told=t;show()},go=()=>{SS.setItem('qa-sq-open','1');setTimeout(()=>location.reload(),350)};
const DO={
  w:i=>{wear(WP[i][0]);say(WP[i][1]+'을(를) 들었습니다')},
  lv:v=>{run(v=>{const T0=[8,9,7,8,9,8,8,8,9];P.lv=v;P.xp=0;P.hpA=T0.slice(0,v-1);P.hp=maxHp();P.mp=maxMp();save()},+v);say(v+'레벨이 되었습니다');go()},
  g:v=>{run(v=>{P.gender=v;save()},v);say(v=='m'?'남자':'여자');go()},
  k:n=>{run(n=>{for(let i=0;i<n;i++)MASTERY.kill({t:{xp:1}});MASTERY.flush()},+n);say(`지금 든 무기로 ${n}번 처치한 것으로 세고 서버에 보냈습니다`)},
  set:v=>{const d=D(),cn=run(()=>P.cn),r=d.r[cn];if(!r)return say('아직 서버에 기록이 없습니다. 먼저 "처치 10번"을 눌러 주세요');r.k=v.split(',').map(Number);r.rev++;put(MK,d);say('서버 기록을 바꿨습니다');go()},
  mode:v=>{mode.off=v=='off';mode.lose=v=='lose'?1:0;mode.slow=v=='slow'?5000:0;say({ok:'숙련 서버가 정상입니다',off:'숙련 서버를 껐습니다',lose:'다음 처치 요청은 서버가 받되 답을 잃습니다',slow:'답이 5초씩 늦습니다'}[v])},
  re:v=>{const L=v=='rev'?sent.slice().reverse():sent.slice(),b=JSON.stringify(Object.values(D().r).map(r=>r.k));for(const x of L)serve(x.m);const a=JSON.stringify(Object.values(D().r).map(r=>r.k));say(`지난 요청 ${L.length}개를 ${v=='rev'?'거꾸로 ':''}다시 보냈습니다. 서버 기록이 ${a===b?'그대로입니다':'달라졌습니다: '+b+' 에서 '+a}`)},
  keep:()=>{run(()=>save());setTimeout(()=>{LS.setItem('qa-sq-keep',raw());say('지금 저장을 보관했습니다 (운영자 백업)')},900)},
  del:()=>{const s=raw();LS.setItem('qa-sq-keep',s);const o=JSON.parse(s);o.slots[SS.getItem('af-slot')||0]=null;const n=o.slots.find(Boolean);const x=JSON.stringify(n?Object.assign({},n,{v:2,slots:o.slots}):{v:2,slots:o.slots}),ut=write(x);swap(x,ut);SS.removeItem('af-slot');say('캐릭터를 지웠습니다. 보관한 저장으로 되살릴 수 있습니다');go()},
  back:()=>{const s=LS.getItem('qa-sq-keep');if(!s)return say('보관한 저장이 없습니다');const ut=write(s);swap(s,ut);SS.setItem('af-slot','0');say('보관한 저장으로 되살렸습니다 (운영자 복구)');go()},
  hold:()=>{mode.hold=!mode.hold;put('qa-mst-hold',mode.hold?1:0);say(mode.hold?'이제부터 삭제와 복구 알림이 서버에 늦게 닿습니다':'삭제와 복구 알림이 바로 닿습니다')},
  job:v=>say(`밀린 알림 ${settle(v=='rev')}개를 ${v=='rev'?'거꾸로 ':''}처리했습니다`),
  other:c=>{const o=JSON.parse(raw()),i=+(SS.getItem('af-slot')||0),s=o.slots[i];if(!s||s.cls!='squire')return say('견습일 때만 할 수 있습니다');s.lv=Math.max(10,s.lv);s.cls=c;s.clsLv=s.lv;s.inv.eq.w=null;s.inv.bag=[...s.inv.bag,{elf:'bw_hunt',mage:'st_oak',knight:'w_knight'}[c]];write(JSON.stringify(Object.assign({},s,{v:2,slots:o.slots})));say('다른 기기에서 전직한 저장을 서버에 넣었습니다. 이 화면이 곧 알아채야 합니다')},
  act:a=>{if(T.stop)setT(T.rate,false);play(a);say('동작을 되풀이합니다')},dir:v=>{dir=(dir+ +v+8)%8;if(act)play(act);show()},round:()=>{round=!round;say(round?'방향을 차례로 돌립니다':'방향을 고정합니다')},end:()=>{setT(1,false);stop();say('동작 보기를 끝냈습니다')},
  rate:v=>{setT(+v,false);show()},step:()=>{/* 처음 누르면 동작을 첫 장면부터 다시 시작해 멈추고, 그다음부터 60분의 1초씩 넘긴다 */if(!T.stop&&act){setT(T.rate,true);pose(act,dir)}step();show()},step4:()=>{for(let i=0;i<4;i++)DO.step()}};
/* 이 기기의 저장도 서버와 같게 맞춘다: 게임이 옛 기기 저장을 다시 올리지 않게 */
function swap(s,ut){window.__qa('save=()=>{};CLOUD.push=()=>Promise.resolve()');LS.setItem('ashen-frontier-proto-v1:'+(SS.getItem('af-acct')||'qa'),s);LS.setItem('af-cbase:'+(SS.getItem('af-acct')||'qa'),ut);LS.removeItem('af-cdirty:'+(SS.getItem('af-acct')||'qa'))}
/* 3D(WebGL)가 없는 브라우저: 정식 게임은 이때 캐릭터를 예전의 간단한 그림으로 그린다. 검수에서는 실제 동작 그림(sprite/hero-sprites.js)을 봐야 하므로, 그 그림만 쓰게 3D의 빈자리를 채운다. 3D 그림은 만들지 않는다 */
let no3d=false;function flat(){if(window.HERO3D&&!HERO3D.broken)return;no3d=true;const FU=[.06,.2,.33,.375,.415,.5,.66,.85],UB=FU.map((x,i)=>i?(FU[i-1]+x)/2:0);window.HERO3D={flat:1,F:312,TOON:0,FOOT:[156,260],ANIMS:{idle:6,walk:10,sA:8,sB:8,sC:8,sE:8,sD:8,shot:8,cB:8,cC:8,cD:8,hit:2,die:5},mk(u){let k=0;while(k<7&&u>=UB[k+1])k++;return k},frame:()=>null,prewarm(){},rush(){},pump(){},busy:()=>false,has:()=>true};window.__qa('mob3dOn=false')}
function panel(){const P=$('qaP'),b=$('qaBtn');if(!P||!b)return setTimeout(panel,200);flat();b.textContent=`견습 검수판 · 정식 ${B.baseBuild} · ${B.commit.slice(0,7)}`;b.style.fontSize='11px';b.style.padding='5px 8px';if(innerWidth>1000){b.style.left='22%';b.style.transform='none'}const css=document.createElement('style');/* 가운데의 캐릭터가 보이도록 창을 옆이나 아래로 */css.textContent='#qaP{left:auto;right:6px;transform:none;width:min(400px,96vw)}@media(max-width:820px){#qaP{top:auto;bottom:4px;max-height:44vh}}@media(max-width:940px) and (orientation:landscape){#qaP{top:36px;bottom:auto;width:44vw;max-height:calc(100vh - 44px)}}';document.head.append(css);document.title=`팔마리온 견습 검수판 (정식 ${B.baseBuild}, ${B.commit.slice(0,7)})`;
  const e=document.createElement('div');e.id='sqP';e.innerHTML=`<b>견습 패키지 검수판</b><br>정식 빌드 ${B.baseBuild} 바탕 · 시험판 커밋 ${B.commit.slice(0,10)} · 가짜 서버 (밖으로 아무것도 보내지 않음)<pre id="sqInfo" style="white-space:pre-wrap;font:12px/1.5 sans-serif;margin:6px 0"></pre>
<h4>무기와 캐릭터</h4>${WP.map((w,i)=>btn('w:'+i,w[1])).join('')}<br>${btn('g:m','남자')}${btn('g:f','여자')}${btn('lv:1','1레벨')}${btn('lv:9','9레벨')}${btn('lv:10','10레벨')}
<h4>동작 보기 (실제 게임 동작)</h4>${[['idle','대기'],['walk','이동'],['attack','공격'],['skill','스킬'],['hit','피격'],['die','쓰러짐']].map(a=>btn('act:'+a[0],a[1])).join('')}<br>${btn('dir:-1','방향 왼쪽')}${btn('dir:1','방향 오른쪽')}${btn('round:','여덟 방향 돌리기')}<br>${btn('rate:1','보통 속도')}${btn('rate:.25','4배 느리게')}${btn('step:','한 장면씩')}${btn('step4:','네 장면씩')}${btn('end:','끝내기')}
<h4>숙련 기록</h4>${btn('k:1','처치 1번')}${btn('k:10','처치 10번')}${btn('set:300,300,300,290,300','서버 기록을 300·300·300·290·300')}${btn('set:300,300,300,300,300','모두 300')}${btn('set:0,0,0,0,0','모두 0')}<br>${btn('mode:lose','다음 답 잃기')}${btn('mode:slow','답 5초 늦게')}${btn('mode:off','숙련 서버 끄기')}${btn('mode:ok','정상으로')}<br>${btn('re:','지난 요청 모두 다시 보내기')}${btn('re:rev','거꾸로 다시 보내기')}
<h4>삭제와 복구</h4>${btn('keep:','지금 저장 보관')}${btn('del:','캐릭터 지우기')}${btn('back:','보관한 저장으로 복구')}<br>${btn('hold:','삭제 알림 늦추기 켜기·끄기')}${btn('job:','밀린 알림 처리')}${btn('job:rev','거꾸로 처리')}
<h4>다른 기기에서 전직</h4>${btn('other:knight','여명기사')}${btn('other:elf','숲그림자')}${btn('other:mage','별술사')}<hr>`;
  P.prepend(e);e.onclick=v=>{const x=v.target.closest('[data-s]');if(!x)return;const[a,...r]=x.dataset.s.split(':');if(!live()&&!/^(back|job|re|hold|mode|end|rate|step|act|dir|round)$/.test(a))return say('게임에 들어간 뒤 눌러 주세요');try{DO[a](r.join(':'))}catch(z){say('하지 못했습니다: '+z.message)}};
  if(SS.getItem('qa-sq-open')){SS.removeItem('qa-sq-open');P.hidden=false;b.setAttribute('aria-expanded','true')}setInterval(show,700);show()}
addEventListener('DOMContentLoaded',panel);if(document.readyState!='loading')panel();
window.QASQ={DO,serve,settle,D,raw,mode,sent,T,step};
})();
