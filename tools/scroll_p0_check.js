/* 강화 주문서 필수 점검 (B-275 시험판): 바닥 주문서 유실, 처치 한 번에 두 번 뽑기, 강화 실패 정책, 장신구 주문서 구매, 우두머리 기록 지우기.
   서버와 저장 데이터는 쓰지 않음. 실행: NODE_PATH=$(npm root -g) node tools/scroll_p0_check.js [게임 폴더] */
const{chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
const k="requestAnimationFrame(loop);\n$('nameIn').value",html=fs.readFileSync(root+'/index.html','utf8').replace(k,()=>"requestAnimationFrame(loop);window.__EV=c=>eval(c);\n$('nameIn').value");
const TY={'.js':'text/javascript','.css':'text/css','.html':'text/html'};
const s=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TY[path.extname(f)]||'application/octet-stream'});r.end(f==root+'/index.html'?html:b)})}).listen(0,async()=>{
  const port=s.address().port,b=await chromium.launch(),out=[];let bad=0;const ok=(t,v,x='')=>{if(!v)bad++;console.log(v?'ok':'NG',t,x)};
  const open=async(qs='?scroll=1')=>{const c=await b.newContext({serviceWorkers:'block',viewport:{width:1200,height:700}}),p=await c.newPage();
    await p.addInitScript(()=>{for(const[a,v]of[['af-acct','testacct'],['af-offline','1'],['af-slot','1'],['af-srv','1']])sessionStorage.setItem(a,v);if(!localStorage.getItem('ashen-frontier-accounts'))localStorage.setItem('ashen-frontier-accounts',JSON.stringify({testacct:{}}))});
    await p.route(u=>!u.href.startsWith('http://localhost:'+port),r=>r.abort());const go=async()=>{await p.goto(`http://localhost:${port}/index.html${qs}`,{waitUntil:'domcontentloaded',timeout:60000});await p.waitForFunction("typeof __EV!=='undefined'",null,{timeout:60000,polling:200})};
    await go();return{c,p,go,ev:x=>p.evaluate(x=>__EV(x),x)}};
  const A=await open();await A.ev("$('nameIn').value='새싹';begin()");await A.p.waitForTimeout(3000);await A.p.evaluate(()=>document.querySelector('#tutCard .tX')?.click());
  const total="P.enh+drops.filter(d=>d.it=='enh').length",fell="SCROLLDROP.pick=()=>'enh';P.enh=0;P.aenh=0;P.sdrop=[];drops.length=0;SCROLLDROP.book.run(o=>o.clear());window.__m=mobs.find(m=>!m.dead&&m.type=='slime'&&!(m.lay>0));P.x=__m.x+3;P.y=__m.y+3;kill(__m);SCROLLDROP.pick=window.__PK",one=async()=>{await A.ev("window.__PK=window.__PK||SCROLLDROP.pick;"+fell)};
  /* 1. 유실 */
  await one();await A.ev('for(const d of drops)d.t=300');await A.p.waitForTimeout(500);ok('60초가 지나도 남음',await A.ev(total)==1);
  /* 느린 기계에서는 게임 시간이 실제보다 늦게 가므로, 곁에 놓일 때까지 기다린 뒤 게임 시간으로 1초 더 지나도 그대로 바닥에 있는지 본다 */const near=async()=>{await A.p.waitForFunction(q=>__EV(q),NEAR,{timeout:15000,polling:50}).catch(()=>{});const t=await A.ev('time');await A.p.waitForFunction(t=>__EV('time')>t+1,t,{timeout:30000,polling:50}).catch(()=>{});return A.ev(NEAR)};
  const NEAR="(()=>{const d=drops.filter(d=>d.it=='enh');return d.length==1&&P.enh==0&&d[0].lay==DLAY&&Math.hypot(d[0].x-P.x,d[0].y-P.y)<4})()",WALK="(()=>{const d=drops.find(d=>d.it=='enh');if(d){P.x=d.x;P.y=d.y}})()",take=async()=>{await A.ev(WALK);await A.p.waitForTimeout(700);return await A.ev('P.enh')==1&&await A.ev(total)==1};
  await one();await A.p.waitForTimeout(300);await A.ev('P.x+=60;P.y+=20');ok('멀리 가면 곁에 옮겨짐 (저절로 가방에 들어가지 않음)',await near());ok('곁에 온 것을 직접 주움',await take());
  await one();await A.p.waitForTimeout(300);await A.ev('setLayer(1)');ok('다른 층으로 가면 그 층의 곁에 옮겨짐',await near());await A.ev('setLayer(0)');await A.p.waitForTimeout(700);ok('돌아와서 직접 주움',await take());
  await one();await A.p.waitForTimeout(300);await A.go();await A.ev('if(!started)begin()');await A.p.waitForTimeout(2500);ok('줍기 전에 새로고침하면 다시 바닥에 있음',await A.ev(NEAR),'합계 '+await A.ev(total));ok('다시 접속한 뒤 직접 주움',await take());
  await A.go();await A.ev('if(!started)begin()');await A.p.waitForTimeout(1500);ok('다시 새로고침해도 한 장',await A.ev(total)==1,'합계 '+await A.ev(total));
  /* 2. 같은 처치 */
  await A.ev("if(!started)begin()");await A.p.waitForTimeout(500);
  const two=await A.ev("(()=>{const pk=SCROLLDROP.pick;let n=0;SCROLLDROP.pick=()=>{n++;return null};const m=mobs.find(m=>!m.dead&&m.type=='slime'&&!(m.lay>0));kill(m);kill(m);SCROLLDROP.pick=pk;return n})()");ok('같은 처치를 두 번 처리해도 한 번만 뽑음',two==1,two+'번');
  /* 3. 실패 정책: 시험으로 성공률을 100/50/25로 낮췄을 때 */
  const pol=await A.ev("(()=>{const r=ENH_RATE.slice(),c={up:0,keep:0,gone:0};ENH_RATE[1]=.5;ENH_RATE[2]=.25;for(let n=0;n<400;n++){const e=1+n%2,i=INV.bag.push('w_iron+'+e)-1;P.enh=1;EN.ref={b:i};EN.scroll=true;EN.safe=false;enhance(0);const k=INV.bag[i];if(!k||!k.startsWith('w_iron'))c.gone++;else{c[k=='w_iron+'+e?'keep':'up']++;INV.bag.splice(i,1)}EN.ref=null}for(let i=0;i<15;i++)ENH_RATE[i]=r[i];return c})()");
  ok('+3까지는 실패해도 장비가 남음 (100/50/25로 시험)',!pol.gone&&pol.keep>100,JSON.stringify(pol));
  const now=await A.ev("(()=>{let c=0;for(let n=0;n<300;n++){const e=n%3,i=INV.bag.push('w_iron'+(e?'+'+e:''))-1;P.enh=1;EN.ref={b:i};EN.scroll=true;EN.safe=false;enhance(0);if(INV.bag[i]=='w_iron+'+(e+1))c++;INV.bag.splice(i,1);EN.ref=null}return c})()");ok('지금 규칙은 +3까지 100% 성공',now==300,now+'/300');
  /* 4. 장신구 주문서 직접 구매 */
  const buy=await A.ev("(()=>{P.gold=1e6;P.jenh=P.bjenh=P.jsafe=0;shopTab='buy';renderShop('potion');for(const k of['jenh','bjenh','jsafe'])buyN('c',k,1);return[P.jenh,P.bjenh,P.jsafe]})()");ok('장신구 주문서는 직접 구매도 막힘',!buy.some(Boolean),JSON.stringify(buy));
  /* 5. 우두머리 기록 */
  const bossT="(()=>{const m=mobs.find(m=>m.type=='tgolem');return!!((BST.tgolem||{}).kw===bWin(bNow()))})()";await A.ev("bossKilled(mobs.find(m=>m.type=='tgolem'))");const k1=await A.ev(bossT);await A.p.evaluate(()=>localStorage.removeItem('af-boss-v1'));await A.go();const k2=await A.ev(bossT);
  const B=await open();const k3=await B.ev(bossT);console.log('기록(고칠 수 없음, 서버가 필요):','잡은 기록 '+k1+', 기록을 지운 뒤 '+k2+', 다른 기기 '+k3);
  /* 6. 스위치 */
  const D=await open('');console.log('주소에 스위치가 없을 때 드롭 켜짐:',await D.ev('SCROLLDROP.on'));ok('스위치가 없으면 꺼져 있음',!(await D.ev('SCROLLDROP.on')));
  await D.ev("$('nameIn').value='새싹';begin()");await D.p.waitForTimeout(2500);const off=await D.ev("(()=>{P.gold=1e6;P.enh=P.aenh=0;shopTab='buy';renderShop('potion');buyN('c','enh',2);buyN('c','aenh',1);return[P.enh,P.aenh,P.sdrop===undefined,document.querySelector('#shopL').textContent.includes('무기 강화 주문서')]})()");ok('꺼져 있으면 상점과 드롭이 정식 그대로',JSON.stringify(off)=='[2,1,true,true]',JSON.stringify(off));
  await b.close();s.close();process.exit(bad?1:0)});
