/* 지도, 미니맵, 휠, 대화창 입력 시험 (B-345, GPT의 QA93~104): 지도 표식과 선택, 미니맵 두 손과 창 옮기기 중단,
   휠을 누른 채 등록을 바꿀 때, 대화 단추의 키와 가운데 누름, 한글 조합 중 Enter와 Esc.
   쓰는 법: NODE_PATH=$(npm root -g) node tools/input_batch_check.js [게임 폴더]
   로컬 파일만 쓰고 바깥 연결은 모두 막음 */
const{chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));let ng=0;const T=(n,ok,v)=>{if(!ok)ng++;console.log((ok?'통과 ':'실패 ')+n+' '+JSON.stringify(v===undefined?null:v))};
const TY={'.js':'text/javascript','.css':'text/css','.html':'text/html'},K="requestAnimationFrame(loop);\n$('nameIn').value";
const html=fs.readFileSync(root+'/index.html','utf8').replace(K,()=>"requestAnimationFrame(loop);window.__EV=c=>eval(c);\n$('nameIn').value");
(async()=>{const s=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(f==root+'/index.html'){r.writeHead(200,{'Content-Type':'text/html'});return r.end(html)}fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}if(f.endsWith('map2.js'))b=b.toString().replace('get state(){return{',()=>'get hits(){return hits},get TW(){return TW},get state(){return{');r.writeHead(200,{'Content-Type':TY[path.extname(f)]||'application/octet-stream'});r.end(b)})});
 await new Promise(r=>s.listen(0,r));const port=s.address().port,b=await chromium.launch(),errs=[];
 const boot=async o=>{const c=await b.newContext({serviceWorkers:'block',...o}),p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(()=>{for(const[a,v]of[['af-acct','testacct'],['af-offline','1'],['af-slot','1'],['af-srv','1']])sessionStorage.setItem(a,v);localStorage.setItem('ashen-frontier-accounts',JSON.stringify({testacct:{}}))});
  await p.route(u=>u.hostname!='localhost',r=>r.abort());await p.goto(`http://localhost:${port}/index.html${o.hasTouch?'?phone':''}`,{waitUntil:'domcontentloaded',timeout:60000});await p.waitForFunction("typeof __EV!=='undefined'",null,{timeout:120000});await p.waitForTimeout(1000);
  const ev=x=>p.evaluate(x=>__EV(x),x);await ev(`started||begin();closeUI&&closeUI();1`);await p.waitForTimeout(500);return{p,ev,c}};
 /* 휠 하나를 요소에 보냄 */const wh=(sel,o)=>`(()=>{const e=${sel},r=e.getBoundingClientRect();e.dispatchEvent(new WheelEvent('wheel',Object.assign({bubbles:true,cancelable:true,clientX:r.left+r.width/2,clientY:r.top+r.height/2},${JSON.stringify(o)})));return 1})()`;
 const PE=(sel,t,id,x,y,o)=>`${sel}.dispatchEvent(new PointerEvent('${t}',Object.assign({bubbles:true,cancelable:true,pointerId:${id},pointerType:'touch',clientX:${x},clientY:${y}},${JSON.stringify(o||{})})))`;
 const PH=async()=>{const{p,ev,c}=await boot({viewport:{width:412,height:915},hasTouch:true,isMobile:true});
  await ev(`MAP2.open('world');1`);await p.waitForTimeout(900);
  const g=await p.evaluate(async()=>{const cv=document.querySelector('#map2Ov canvas'),W=ms=>new Promise(q=>setTimeout(q,ms)),o={},r=cv.getBoundingClientRect(),
    tap=async(x,y)=>{for(const t of['pointerdown','pointerup'])cv.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:81,pointerType:'touch',button:0,clientX:r.left+x,clientY:r.top+y}));await W(60)},goTo=()=>document.querySelector('#map2Ov .mI [data-go]')?.dataset.go;
   const T=Object.keys(MAP2.TW),H=MAP2.hits.slice(0,T.length).map(h=>[h[0],h[1]+14]);
   for(let i=0;i<T.length;i++){if(H[i][0]<4||H[i][1]<4||H[i][0]>r.width-4||H[i][1]>r.height-4)continue;await tap(...H[i]);const q=goTo();if(q)o[T[i]]=q/* 닫힌 지역은 단추가 없음 */}
   /* 마을을 고른 뒤 다른 지도에 갔다 오면 예전 마을로 가는 단추가 남지 않아야 함 */await tap(...H[T.indexOf('t_dv')]);MAP2.go('dawn');await W(60);MAP2.go('world');await W(60);return{o,back:goTo()}});
  T('폰 세계 지도: 마을 그림을 누르면 그 마을',Object.keys(g.o).length>3&&Object.entries(g.o).every(([a,b])=>a==b),g.o);T('폰 세계 지도: 다녀오면 예전 마을이 남지 않음',!/^t_/.test(g.back||''),g.back);
  await ev(`closeUI();MMZ=1;1`);
  /* 미니맵: 세 손가락 가운데 하나를 떼도 배율이 튀지 않고, 끝 신호를 놓친 손이 남지 않음 */
  const m=await ev(`(()=>{const e=$('mm').parentElement&&$('mm'),r=e.getBoundingClientRect(),X=r.left+r.width/2,Y=r.top+r.height/2;return[X,Y]})()`),mm=`$('mm')`,[X,Y]=m;
  await ev(PE(mm,'pointerdown',1,X-10,Y));await ev(PE(mm,'pointerdown',2,X+10,Y));await ev(PE(mm,'pointerdown',3,X+40,Y));const a0=await ev('MMZ');await ev(PE(mm,'pointerup',2,X+10,Y));await ev(PE(mm,'pointermove',3,X+40,Y));const a1=await ev('MMZ');
  T('미니맵: 한 손을 떼어도 배율 그대로',a0==a1,[a0,a1]);await ev(PE(mm,'pointerup',1,X,Y));await ev(PE(mm,'pointerup',3,X,Y));await ev('MMZ=1');
  await ev(PE(mm,'pointerdown',4,X-10,Y));await ev(`dispatchEvent(new Event('blur'))`);await ev(PE(mm,'pointerdown',5,X+10,Y));await ev(PE(mm,'pointermove',5,X+40,Y));const b1=await ev('MMZ');T('미니맵: 창을 벗어난 손이 다음 한 손과 겹치지 않음',b1==1,b1);await ev(PE(mm,'pointerup',5,X,Y));
  await ev(PE(mm,'pointerdown',6,X-10,Y));await ev(PE(mm,'pointerdown',7,X+10,Y));await ev(PE(mm,'pointermove',7,X+30,Y));const b2=await ev('MMZ');T('미니맵: 정상 두 손 확대',b2>1,b2);await ev(PE(mm,'pointerup',6,X,Y));await ev(PE(mm,'pointerup',7,X,Y));await c.close()};
 const LS=async()=>{const{p,ev,c}=await boot({viewport:{width:915,height:412},hasTouch:true,isMobile:true});
  const big=await ev(`document.body.classList.add('mmTight','mmBig');mapPlace();ui3On()&&[$('mapwrap').offsetLeft,$('mapwrap').offsetTop]`);await p.waitForTimeout(500);await ev('mapPlace();1');const L=()=>ev(`localStorage.getItem('sonmat-mmpos')`),Q=()=>ev(`[$('mapwrap').offsetLeft,$('mapwrap').offsetTop].join()`),w=`$('mapwrap')`,h=await Q(),r={};
  for(const how of['cancel','blur','up']){await ev(PE(w,'pointerdown',11,400,200));await ev(PE(w,'pointermove',11,330,260));const mid=await Q();if(how=='cancel')await ev(PE(w,'pointercancel',11,330,260));if(how=='blur')await ev(`dispatchEvent(new Event('blur'))`);await ev(PE(w,'pointerup',11,330,260));const q=await Q();await ev('mapPlace();1');r[how]=[mid!=h,q==await Q()&&q!=mid,await L()]}
  T('미니맵 창 옮기기: 끊기면 제자리로 돌아가고 저장하지 않음',big&&['cancel','blur'].every(k=>r[k][0]&&r[k][1]&&!r[k][2]),{h,...r});T('미니맵 창 옮기기: 정상으로 놓으면 저장',!r.up[1]&&!!r.up[2],r.up);await c.close()};
 const PC=async()=>{const{p,ev,c}=await boot({viewport:{width:1366,height:768}});
  await ev(`window.__n={mp:0,atk:0,say:0,begin:0};CONS.mp.use=()=>{__n.mp++};{const a=doAttack;doAttack=(...x)=>{__n.atk++}}NET.say=()=>{__n.say++};P.hot[10]='mp';wsk='mp';1`);const N=()=>ev(`({...__n,wsk})`);
  /* 휠을 누른 채 굴려서 등록이 바뀌면 새 것이 바로 나가지 않음 */await p.mouse.move(683,300);await p.mouse.down({button:'middle'});await p.waitForTimeout(60);const h0=await ev('midHeld');await p.mouse.wheel(0,120);await p.waitForTimeout(150);const h1=[await ev('wsk'),await ev('midHeld')];await p.mouse.up({button:'middle'});
  T('휠을 누른 채 등록을 바꾸면 누름이 끝남',h0===true&&h1[0]!='mp'&&h1[1]===false,[h0,h1]);
  /* 대화 단추의 키, 대화창 가운데 누름 */await ev(`wsk='mp';1`);const btn=p.locator('#dkChat button').first(),k={};
  for(const key of['Enter','NumpadEnter','Space']){const n=await N();await ev(`$('chatIn').value='안녕';1`);await btn.focus();await p.keyboard.press(key);await p.waitForTimeout(80);const q=await N();k[key]=[q.say-n.say,q.atk-n.atk]}
  T('대화 단추: Enter, 숫자판 Enter, Space 가 한 번 보내고 공격하지 않음',Object.values(k).every(v=>v[0]==1&&v[1]==0),k);
  const n1=await N();for(const s of['#chatIn','#dkChat button']){await p.locator(s).first().click({button:'middle'});await p.waitForTimeout(60)}const n2=await N();T('대화창 가운데 누름: 물약을 쓰지 않음',n1.mp==n2.mp,[n1.mp,n2.mp]);
  await p.mouse.move(683,300);await p.mouse.down({button:'middle'});await p.waitForTimeout(80);await p.mouse.up({button:'middle'});const n3=await N();T('필드 가운데 누름: 물약 한 번',n3.mp==n2.mp+1,[n2.mp,n3.mp]);
  /* 한글 조합 */const cd=await c.newCDPSession(p);await p.locator('#chatIn').click();await ev(`$('chatIn').value='구야';$('chatIn').setSelectionRange(2,2);1`);await cd.send('Input.imeSetComposition',{text:'님',selectionStart:1,selectionEnd:1});await p.keyboard.press('Escape');const e1=await ev(`[$('chatIn').value,document.activeElement.id]`);
  await cd.send('Input.insertText',{text:'님'});await p.keyboard.press('Escape');const e2=await ev(`$('chatIn').value`);T('대화 한글 조합 중 Esc: 문장이 남고, 조합 뒤 Esc 는 지움',e1[0].startsWith('구야')&&e1[1]=='chatIn'&&e2=='',[e1,e2]);
  const nm=await ev(`(()=>{const b=begin,s=started;let n=0;begin=()=>{n++};$('login').hidden=true;started=false;const i=$('nameIn'),f=o=>i.dispatchEvent(new KeyboardEvent('keydown',Object.assign({code:'Enter',key:'Enter',bubbles:true,cancelable:true},o)));f({isComposing:true});const a=n;f({keyCode:229});const q=n;f({});const z=n;begin=b;started=s;return[a,q,z]})()`);T('이름 한글 조합 중 Enter: 시작하지 않고, 조합 뒤에는 시작',nm[0]==0&&nm[1]==0&&nm[2]>=1,nm);await c.close()};
 await Promise.all([PC(),PH(),LS()]);T('페이지 오류 없음',!errs.length,errs.slice(0,2));await b.close();s.close();console.log(ng?`실패 ${ng}개`:'모두 통과');process.exit(ng?1:0)})().catch(e=>{console.error(e);process.exit(2)});
