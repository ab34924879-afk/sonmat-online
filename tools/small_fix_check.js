/* B-082(지역 이름·대사), B-097(저장 실패 알림), B-270(선택창 자리) 확인. 서버와 실제 저장 데이터는 쓰지 않음 (바깥 접속은 모두 막음)
   실행: NODE_PATH=$(npm root -g) node tools/small_fix_check.js [게임 폴더] [zone|save|slot] */
const{chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),root=path.resolve(process.argv[2]||path.join(__dirname,'..')),only=process.argv[3];
const k="requestAnimationFrame(loop);\n$('nameIn').value",raw=fs.readFileSync(root+'/index.html','utf8'),html=raw.replace(k,()=>"requestAnimationFrame(loop);window.__EV=c=>eval(c);\n$('nameIn').value");if(html==raw)throw Error('시험용 연결 자리를 찾지 못함');
const TY={'.js':'text/javascript','.css':'text/css','.html':'text/html'},KEY='ashen-frontier-proto-v1:testacct';
const s=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TY[path.extname(f)]||'application/octet-stream'});r.end(f==path.join(root,'index.html')?html:b)})});
let bad=0;const ok=(t,v,x='')=>{if(!v)bad++;console.log(v?'통과':'실패',t,x===''?'':JSON.stringify(x))};
async function open(b,port,{ctx={},slot='0',box,boot}={}){const p=await(await b.newContext({serviceWorkers:'block',...ctx})).newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  await p.addInitScript(([slot,box,K])=>{for(const[a,v]of[['af-acct','testacct'],['af-offline','1'],['af-srv','yeomyeong']])sessionStorage.setItem(a,v);if(slot!=null)sessionStorage.setItem('af-slot',slot);localStorage.setItem('ashen-frontier-accounts',JSON.stringify({testacct:{}}));if(box&&!localStorage.getItem(K))localStorage.setItem(K,JSON.stringify(box))},[slot,box,KEY]);
  if(boot)await p.addInitScript(boot);
  await p.route(u=>!u.href.startsWith('http://localhost:'+port),r=>r.abort());await p.goto(`http://localhost:${port}/index.html`,{waitUntil:'domcontentloaded',timeout:90000});await p.waitForFunction("typeof __EV!=='undefined'",null,{timeout:90000,polling:200});
  p.ev=x=>p.evaluate(x=>__EV(x),x);return p}
const T={
async zone(b,port){const p=await open(b,port),W='거미 숲 안쪽 늑대인간 땅';
  const r=await p.ev(`(()=>{const c={};for(const m of mobs)if(!m.lay&&/^ww(olf|arch|spear|axe)$/.test(m.type)){const z=zoneOf(m.hx,m.hy);c[z]=(c[z]||0)+1}
    const say=NPCS.find(n=>n.name=='경비대장 무열').say.join(' '),gi=mobs.filter(m=>['gskel','gsham','ggrd','gking'].includes(m.type)).map(m=>m.lay);
    return{c,say,gi:[...new Set(gi)],FCY}})()`);
  ok('웨어울프가 모두 늑대인간 땅에 있음',Object.keys(r.c).length==1&&r.c[W]>200,r.c);ok('대사의 배 간격이 실제와 같음',r.say.includes(r.FCY/60+'분을 기다'),r.FCY/60);ok('거인족은 용기의 탑(층 묶음 2)에만 있고 대사도 같음',r.gi.join()=='2'&&/용기의 탑 1층/.test(r.say)&&!/거인족 무덤/.test(r.say),r.gi);
  await p.ev("$('nameIn').value='시험용';begin()");await p.ev("HUNTBOARD.open(NPCS.find(n=>n.kind=='hunt'&&n.name=='여명의 마을'))");
  const t=await p.evaluate(()=>[...document.querySelectorAll('#huntOv .hbR')].map(e=>e.textContent).filter(x=>/^거미 숲/.test(x)));ok('게시판에 거미 숲과 늑대인간 땅이 따로 나옴',t.length==2&&t.some(x=>x.includes(W)&&/웨어울프/.test(x)&&!/맹독 거미/.test(x))&&t.some(x=>!x.includes(W)&&/맹독 거미/.test(x)&&!/웨어울프/.test(x)),t);
  ok('페이지 오류 없음',!p.errs.length,p.errs.slice(0,2))},
async save(b,port){const p=await open(b,port,{ctx:devices['Pixel 7'],boot:()=>{const o=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(window.__FULL&&k.startsWith('ashen-frontier-proto-v1:'))throw new DOMException('full','QuotaExceededError');return o.call(this,k,v)}}});
  await p.ev("$('nameIn').value='시험용';begin()");await p.waitForTimeout(500);const M='저장하지 못했어요',n=x=>p.evaluate(x=>(document.querySelector('#log').textContent.match(new RegExp(x,'g'))||[]).length,x),tx=()=>p.evaluate(()=>{const e=document.querySelector('#toast');return e.classList.contains('on')?e.textContent:''}),gold=()=>p.evaluate(K=>JSON.parse(localStorage.getItem(K)).slots[0].gold,KEY);
  await p.ev('P.gold=100;save()');ok('평소에는 알림 없이 저장',await gold()==100&&!await n(M));
  await p.evaluate(()=>{window.__FULL=1});await p.ev("P.gold=200;save()");ok('가득 차면 바로 알림',(await tx()).includes(M),await tx());
  const box=await p.evaluate(()=>{const r=document.querySelector('#toast').getBoundingClientRect();return[r.left,r.right,innerWidth].map(Math.round)});ok('폰 화면 안에 들어옴',box[0]>=0&&box[1]<=box[2],box);
  await p.ev('for(let i=0;i<20;i++)save()');await p.waitForTimeout(400);ok('이어서 실패해도 한 번만 알림',await n(M)==1,await n(M));ok('예전 기록은 그대로 남음',await gold()==100);
  await p.evaluate(()=>{window.__N=Date.now;Date.now=()=>__N()+301000});await p.ev('save()');await p.waitForTimeout(400);ok('5분 뒤에도 안 되면 다시 알림',await n(M)==2,await n(M));
  await p.evaluate(()=>{Date.now=__N;window.__FULL=0});await p.ev('save()');await p.waitForTimeout(400);ok('다시 저장되면 알리고 최신 기록이 남음',await gold()==200&&await n('다시 저장되고 있어요')==1);
  await p.ev('save()');await p.waitForTimeout(300);ok('그 뒤로는 조용함',await n('다시 저장되고 있어요')==1);ok('페이지 오류 없음',!p.errs.length,p.errs.slice(0,2))},
async slot(b,port){const h=n=>({lv:5,xp:0,nm:n,cls:'squire',gender:'m',gold:1,inv:{bag:[],eq:{}},wv:4});
  for(const[nm,ctx]of[['PC',{viewport:{width:1366,height:768}}],['폰',devices['Pixel 7']]]){const p=await open(b,port,{ctx,slot:null,box:{v:2,slots:[h('왼쪽'),h('오른쪽'),null]}});await p.waitForSelector('.csSlot',{timeout:20000});
    const on=()=>p.evaluate(()=>[...document.querySelectorAll('.csSlot')].findIndex(c=>c.classList.contains('on'))),name=()=>p.evaluate(()=>document.querySelector('.csInfo h3').textContent),del=()=>p.evaluate(()=>document.querySelector('.csDel').click()),at=i=>p.evaluate(([K,i])=>localStorage.getItem(K+':delAt'+i),[KEY,i]);
    ok(nm+': 처음에는 첫 캐릭터',await on()==0);await p.evaluate(()=>document.querySelectorAll('.csSlot')[1].click());await del();ok(nm+': 한 번 누르면 묻기만 함',!await at(1));await del();
    ok(nm+': 예약해도 오른쪽 캐릭터에 머묾',await on()==1&&await name()=='오른쪽'&&!!await at(1)&&!await at(0),[await on(),await name()]);ok(nm+': 바로 삭제 취소가 보임',/^삭제 취소/.test(await p.evaluate(()=>document.querySelector('.csDel').textContent)));
    await del();ok(nm+': 취소해도 머물고 예약이 풀림',await on()==1&&!await at(1),[await on(),await at(1)]);
    /* 시간이 다 되어 지워지면 예전처럼 남은 캐릭터를 고름 */await del();await del();await p.evaluate(()=>{const n=Date.now;Date.now=()=>n()+61000});await p.waitForTimeout(700);
    const sl=await p.evaluate(K=>JSON.parse(localStorage.getItem(K)).slots.map(x=>x&&x.nm),KEY);ok(nm+': 지워진 뒤 왼쪽 캐릭터를 고르고 왼쪽은 그대로',sl[0]=='왼쪽'&&!sl[1]&&await on()==0,sl);ok(nm+': 페이지 오류 없음',!p.errs.length,p.errs.slice(0,2))}}};
s.listen(0,async()=>{const b=await chromium.launch();await Promise.all(Object.keys(T).filter(n=>!only||n==only).map(n=>T[n](b,s.address().port).catch(e=>ok(n+' 시험이 끝까지 가지 못함',false,e.message.slice(0,300)))));await b.close();s.close();console.log(bad?`실패 ${bad}`:'모두 통과');process.exit(bad?1:0)});
