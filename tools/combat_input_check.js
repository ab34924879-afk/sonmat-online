/* 전투 입력 시험 (B-334): 단축칸 물약, 버프 누르고 있기, 스킬 예약 이동, 독, 물약 한 번에 한 병, 스킬이 나갔을 때만 자동 공격.
   쓰는 법: NODE_PATH=$(npm root -g) node tools/combat_input_check.js [게임 폴더] [walk|skill|potion|gear|touch]
   로컬 파일만 쓰고 바깥 연결은 모두 막음. 몬스터 자리와 시간 일부는 시험용으로 정해 둠 */
const{chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..')),only=process.argv[3],W=ms=>new Promise(r=>setTimeout(r,ms)),J=JSON.stringify;
let ng=0;const T=(n,ok,v)=>{if(!ok)ng++;console.log((ok?'통과 ':'실패 ')+n+' '+J(v===undefined?null:v))};
const TY={'.js':'text/javascript','.css':'text/css','.html':'text/html'};
const K="requestAnimationFrame(loop);\n$('nameIn').value",html=fs.readFileSync(root+'/index.html','utf8').replace(K,()=>"requestAnimationFrame(loop);window.__EV=c=>eval(c);\n$('nameIn').value");
const page=async(b,port,name,ctx,fn)=>{if(only&&only!=name)return;const c=await b.newContext({serviceWorkers:'block',...ctx}),p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
  try{await p.addInitScript(()=>{for(const[a,v]of[['af-acct','testacct'],['af-offline','1'],['af-slot','1'],['af-srv','1']])sessionStorage.setItem(a,v);localStorage.setItem('ashen-frontier-accounts',JSON.stringify({testacct:{}}))});
    await p.route(u=>u.hostname!='localhost',r=>r.abort());await p.goto(`http://localhost:${port}/index.html`,{waitUntil:'domcontentloaded',timeout:60000});await p.waitForFunction("typeof __EV!=='undefined'",null,{timeout:60000,polling:200});
    const ev=x=>p.evaluate(x=>__EV(x),x);await W(1000);await ev(`started||begin();closeUI&&closeUI();P.lv=20;1`);await fn(p,ev);T(name+': 페이지 오류 없음',!errs.length,errs.slice(0,2))}
  catch(e){T(name+': 시험이 멈춤',false,e.message.slice(0,200))}finally{await c.close()}};
/* 몬스터 하나를 정한 자리에 붙잡아 두고 고름. 화면 위쪽(W)으로 d칸 */
const place=(ev,cls,d)=>ev(`(()=>{const m=window.__M||(window.__M=mobs.find(m=>!m.dead&&!m.t.guard&&!m.t.boss));P.cls='${cls}';keys.clear();joy.x=joy.y=0;atkStop();P.x=__S[0];P.y=__S[1];P.vx=P.vy=0;P.mv=null;P.pend=null;P.skQ=null;mobHold=null;P.skCd=0;P.atkCd=0;P.shotT=P.swingT=0;P.buffs=[];P.mp=maxMp();clearInterval(window.__I);
  const X=P.x-${d}*.7071,Y=P.y-${d}*.7071;for(const o of mobs)if(o!==m&&Math.hypot(o.x-P.x,o.y-P.y)<16)o.dead=true,o.hp=0;window.__I=setInterval(()=>{m.dead=false;m.x=X;m.y=Y;m.hp=99999;P.hp=maxHp()},16);m.x=X;m.y=Y;target=m;if(P.cls=='elf'&&wKind()!='bow')INV.eq.w=Object.keys(ITEMS).find(k=>{INV.eq.w=k;return wKind()=='bow'});P.tsk[0]='sk:main';P.hot[1]='sk:main'})();1`);
const spot=ev=>ev(`(()=>{const ox=P.x,oy=P.y;for(let r=5;r<200;r+=3)for(let a=0;a<6.28;a+=.4){const x=ox+Math.cos(a)*r,y=oy+Math.sin(a)*r;let ok=1;for(let k=-7;k<=2&&ok;k+=.5)for(let j=-1;j<=1;j++)if(!los(x,y,x+k+j,y+k-j)){ok=0;break}if(ok&&!town(x,y)){window.__S=[x,y];return 1}}return 0})()`);
const cast=async(ev,ms)=>{const t=Date.now();while(Date.now()-t<ms){if(await ev('P.skCd>0'))return true;await W(40)}return false};
(async()=>{
 const s=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TY[path.extname(f)]||'application/octet-stream'});r.end(f==path.join(root,'index.html')?html:b)})});
 await new Promise(r=>s.listen(0,r));const port=s.address().port,b=await chromium.launch();
 /* 걷기와 길게 누르기는 화면이 느려지면 결과가 달라져서 따로, 나머지 둘은 함께 */
 await (page(b,port,'walk',{},async(p,ev)=>{await spot(ev);
  await place(ev,'knight',4.5);await p.keyboard.down('KeyW');await W(250);await p.keyboard.press('KeyQ');let r=await cast(ev,7000);await p.keyboard.up('KeyW');T('걸어서 다가가며 스킬을 한 번 누르면 닿았을 때 나감',r,r);
  await place(ev,'knight',4.5);await p.keyboard.press('KeyQ');await W(150);await ev('joy.y=-1;1');r=await cast(ev,7000);await ev('joy.y=0;1');T('스킬을 누른 뒤 이동 패드로 다가가도 나감',r,r);
  await place(ev,'knight',4);await p.keyboard.press('KeyQ');await W(100);await p.keyboard.down('KeyS');await W(700);await p.keyboard.up('KeyS');r=await cast(ev,3300);T('스킬을 누른 뒤 물러나면 예약이 사라짐',!r&&await ev('!P.skQ&&!P.mv'),r);
  await place(ev,'knight',4.5);await p.keyboard.press('KeyQ');await W(400);const a=await ev('setTarget(null),[P.x,P.y]');await W(1200);r=await ev(`+Math.hypot(P.x-${a[0]},P.y-${a[1]}).toFixed(2)`);T('다가가는 중 대상을 풀면 멈춤',r<.8,r)}));
 await Promise.all([page(b,port,'skill',{},async(p,ev)=>{await spot(ev);
  for(const[cls,d]of[['knight',1],['elf',3]]){await place(ev,cls,d);await ev('P.mp=0;useHot(1);1');T(cls+': MP가 모자라면 자동 공격을 시작하지 않음',!await ev('!!mobHold'));
   await place(ev,cls,d);await ev('P.skCd=.8;useHot(1);1');T(cls+': 대기 중이면 자동 공격을 시작하지 않음',!await ev('!!mobHold'));
   await place(ev,cls,d);await ev(`P.skCd=.3;useHot(1);1`);await W(150);const e0=await ev('!!mobHold');await W(700);T(cls+': 대기가 0.3초 남았으면 곧 나가고 그때 자동 공격',!e0&&await ev('P.skCd>1&&!!mobHold'),e0);
   await place(ev,cls,d);await ev('useHot(1);1');T(cls+': 나가면 자동 공격으로 이어짐',await ev('P.skCd>0&&!!mobHold'));
   await place(ev,cls,d);await ev('mobHold=target;P.mp=0;useHot(1);1');T(cls+': 하던 자동 공격은 스킬이 실패해도 이어짐',await ev('mobHold===__M'))}
  await place(ev,'mage',3);await ev('P.mp=maxMp();useHot(1);1');T('별술사: 스킬이 나가도 거리를 지킴',await ev('!mobHold'));
  await place(ev,'elf',3);await ev(`P.learn=['sk:gale'];P.hot[2]='sk:gale';P.tsk[0]='sk:gale';P.lv=39;P.mp=maxMp();window.__n=0;{const a=addBuff;addBuff=(k,...x)=>{if(k=='gale')__n++;return a(k,...x)}}1`);await p.keyboard.down('KeyQ');await W(900);await p.keyboard.up('KeyQ');T('버프를 누르고 있어도 한 번만 씀',await ev('__n')==1,await ev('__n'));T('버프만 쓰면 자동 공격을 시작하지 않음',await ev('!mobHold'))}),
 page(b,port,'potion',{},async(p,ev)=>{await spot(ev);await place(ev,'knight',6);await ev('clearInterval(__I);target=null;1');const mid=async ms=>{await p.mouse.move(640,250);await p.mouse.down({button:'middle'});await W(ms);await p.mouse.up({button:'middle'});await W(80)};
  await ev(`P.cls='knight';target=null;wsk='sk:thunder';1`);await mid(300);T('배우지 않은 스킬이 휠에 남아 있으면 기본 스킬로 바뀜',await ev('wsk')=='sk:main',await ev('wsk'));
  await ev(`P.buffs=[];P.mpot=10;wsk='mp';P.mp=1;1`);await mid(2000);T('마나 물약은 길게 눌러도 한 병',await ev('P.mpot')==9,await ev('P.mpot'));
  await ev(`P.buffs=[];P.mpot=10;P.mp=maxMp();1`);for(let i=0;i<7;i++)await mid(60);T('마나 물약은 따로 누르면 여섯 병까지',await ev('P.mpot')==4,await ev('P.mpot'));
  for(const[k,n]of[['hp0','pot0'],['hp2','pot2'],['hp3','pot3'],['anti','anti']]){await ev(`P.hp=1;P.${n}=9;wsk='${k}';P.dot={t:9,acc:0,dps:1};1`);await mid(120);const v=await ev('P.'+n);T('휠 물약 '+k+' 이(가) 써짐',v<9,v)}
  for(const[f,n,k,sec,max]of[['drinkSpd','spot','speed',300,1800],['drinkSpd0','spot0','speed',180,1080],['drinkBoost','bpot','boost',300,1200],['drinkMp','mpot','mana',300,1800]]){
   const r=await ev(`(()=>{const o=[];for(const e of[.01,0]){P.buffs=[];P.${n}=5;${f}();P.buffs.find(b=>b.kind=='${k}').t=${max-sec}+e;${f}();o.push(P.${n})}return o})()`);T(f+': 한 병이 다 들어갈 때만 마심',J(r)=='[4,3]',r)}
  await ev(`P.buffs=[];P.spot=5;wsk='sk:main';P.hot[0]='spd';hotSig='';renderHot();document.querySelector('#hot .hs[data-hs="0"]').click();1`);T('PC에서 속도 물약 칸을 누르면 마심',await ev('P.spot==4&&wsk=="sk:main"'),await ev('[P.spot,wsk]'));
  await ev(`showUI('invOv');renderInv();document.querySelector('#invOv [data-c="spd"]').click();1`);T('가방에서 속도 물약을 골라도 휠 스킬은 그대로',await ev('wsk')=='sk:main',await ev('wsk'));await ev('closeUI();1');
  const d=await ev(`(()=>{const o=[];for(const n of[60,144,240]){P.dead=false;P.hp=maxHp();P.dot={t:4,acc:0,dps:1};let c=0;for(let i=0;i<n*4+2;i++){P.last=0;const h=P.hp;update(1/n);if(P.hp<h)c++}o.push(c)}return o})()`).catch(e=>String(e).slice(0,120));T('독은 화면 속도와 관계없이 네 번',J(d)=='[4,4,4]',d);
  const t=await ev(`(()=>{const o=[],l=log;log=x=>o.push(x);try{P.buffs=[];P.spot=5;drinkSpd();P.buffs[0].t=59.75;drinkSpd()}finally{log=l}return o})()`);T('남은 시간이 60초로 나오지 않음',!/60초/.test(t.join())&&/6분 00초/.test(t.join()),t[1])})]);
 await page(b,port,'gear',{},async(p,ev)=>{await spot(ev);
  const bare=async(cls,d)=>{await place(ev,cls,d);await ev(`INV.bag=INV.bag.filter(k=>IT(k)?.slot!='w');INV.eq.w=null;P.noWpnT=null;window.__f=[];{const f0=window.__f0||(window.__f0=float);float=(x,y,t,...a)=>{__f.push(t);return f0(x,y,t,...a)}}1`)};
  for(const cls of['squire','knight','elf'])for(const d of[1,4]){await bare(cls,d);await ev('useHot(1);1');const r=await ev(`({cd:P.skCd,mp:P.mp==maxMp(),q:!!P.skQ,hold:!!mobHold,say:__f.filter(t=>/무기를 들어야/.test(t)).length})`);T(cls+' 맨손, '+d+'칸: 일격필살이 나가지 않고 안내함',!r.cd&&r.mp&&!r.q&&!r.hold&&r.say==1,r)}
  await place(ev,'knight',4);await ev(`INV.eq.w='w_practice';INV.bag=[];useHot(1);1`);const q0=await ev('!!P.skQ');await W(200);await ev(`unequip('w');window.__mp=P.mp;1`);const c0=await cast(ev,5000);T('다가가는 중에 무기를 벗으면 나가지 않음',q0&&!c0&&await ev('P.mp>=__mp&&!mobHold&&!P.skQ'),[q0,c0])
  await bare('knight',1);await ev('doAttack();1');T('맨손 기본 공격은 그대로',await ev('P.atkCd>0'));
  await place(ev,'knight',1);await ev(`INV.eq.w='w_practice';useHot(1);1`);T('무기를 들면 일격필살이 나감',await ev('P.skCd>0'));
  await place(ev,'mage',3);await ev(`INV.eq.w=null;useHot(1);1`);T('별술사 화염구는 맨손에서도 전처럼 나감',await ev('P.skCd>0'));
  const ring=(eq,bag)=>ev(`(()=>{Object.assign(INV.eq,${J(eq)});INV.bag=${J(bag)};P.hot[3]='r_power';useHot(3);return JSON.stringify([INV.eq.r1,INV.eq.r2,INV.bag])})()`);
  let r=await ring({r1:'r_power',r2:null},['r_power']);T('똑같은 반지를 단축키로 빈 손에 하나 더 낌',r==J(['r_power','r_power',[]]),r);
  r=await ring({r1:null,r2:'r_power'},['r_power']);T('첫째 칸이 비어 있어도 낌',r==J(['r_power','r_power',[]]),r);
  r=await ring({r1:'r_power',r2:null},[]);T('반지가 하나뿐이면 그대로',r==J(['r_power',null,[]]),r);
  r=await ring({r1:'r_power',r2:'r_life'},['r_power']);T('빈 손이 없으면 다른 반지를 빼지 않음',r==J(['r_power','r_life',['r_power']]),r);
  r=await ring({r1:'r_power',r2:null},['r_power+3']);T('강화 수치가 다른 반지는 대신 끼지 않음',r==J(['r_power',null,['r_power+3']]),r);
  r=await ev(`(()=>{INV.eq.w='w_practice';INV.bag=['w_practice'];P.hot[3]='w_practice';useHot(3);return JSON.stringify([INV.eq.w,INV.bag])})()`);T('반지가 아닌 장비는 전과 같음',r==J(['w_practice',['w_practice']]),r)});
 await page(b,port,'touch',devices['Pixel 7 landscape'],async(p,ev)=>{await ev(`P.hot.fill('hp');hotSig='';renderHot();P.pot=50;window.__I=setInterval(()=>{P.hp=1},20);1`);
  const q=await p.evaluate(()=>{for(const e of document.querySelectorAll('#hot .hs')){const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;if(r.width&&document.elementFromPoint(x,y)?.closest('.hs')==e)return{x,y}}});
  if(!q)return T('폰: 단축칸이 보임',false);await p.mouse.move(q.x,q.y);await p.mouse.down();await W(1500);await ev(`addEventListener('pointerup',()=>{window.__a=P.pot},true);1`);await p.mouse.up();const a=await ev('__a');await W(250);T('폰: 물약을 길게 누르다 놓을 때 한 병 더 쓰지 않음',a<50&&a==await ev('P.pot'),[a,await ev('P.pot')])});
 await b.close();s.close();console.log(ng?`실패 ${ng}개`:'모두 통과');process.exit(ng?1:0)})();
