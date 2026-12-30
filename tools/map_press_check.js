/* 지도 손짓과 단추 눌림 표시 시험 (B-342, B-343): 가로 휠이 물약 단축키나 배율을 바꾸지 않는지, 큰 지도 위 Ctrl+휠이 게임 배율까지 바꾸지 않는지,
   누르다 창을 벗어나면 단추의 눌림 표시가 풀리는지, 지도를 누른 채 다른 지도로 바꿔도 엉뚱한 곳이 골라지지 않는지, 정상 휠과 두 손가락 확대는 그대로인지.
   쓰는 법: NODE_PATH=$(npm root -g) node tools/map_press_check.js [게임 폴더]
   로컬 파일만 쓰고 바깥 연결은 모두 막음 */
const{chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));let ng=0;const T=(n,ok,v)=>{if(!ok)ng++;console.log((ok?'통과 ':'실패 ')+n+' '+JSON.stringify(v===undefined?null:v))};
const TY={'.js':'text/javascript','.css':'text/css','.html':'text/html'},K="requestAnimationFrame(loop);\n$('nameIn').value";
const html=fs.readFileSync(root+'/index.html','utf8').replace(K,()=>"requestAnimationFrame(loop);window.__EV=c=>eval(c);\n$('nameIn').value");
(async()=>{const s=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(f==root+'/index.html'){r.writeHead(200,{'Content-Type':'text/html'});return r.end(html)}fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TY[path.extname(f)]||'application/octet-stream'});r.end(b)})});
 await new Promise(r=>s.listen(0,r));const port=s.address().port,b=await chromium.launch(),errs=[];
 const boot=async o=>{const c=await b.newContext({serviceWorkers:'block',...o}),p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(()=>{for(const[a,v]of[['af-acct','testacct'],['af-offline','1'],['af-slot','1'],['af-srv','1']])sessionStorage.setItem(a,v);localStorage.setItem('ashen-frontier-accounts',JSON.stringify({testacct:{}}))});
  await p.route(u=>u.hostname!='localhost',r=>r.abort());await p.goto(`http://localhost:${port}/index.html${o.hasTouch?'?phone':''}`,{waitUntil:'domcontentloaded',timeout:60000});await p.waitForFunction("typeof __EV!=='undefined'",null,{timeout:120000});await p.waitForTimeout(1000);
  const ev=x=>p.evaluate(x=>__EV(x),x);await ev(`started||begin();closeUI&&closeUI();1`);await p.waitForTimeout(500);return{p,ev,c}};
 /* 휠 하나를 요소에 보냄 */const wh=(sel,o)=>`(()=>{const e=${sel},r=e.getBoundingClientRect();e.dispatchEvent(new WheelEvent('wheel',Object.assign({bubbles:true,cancelable:true,clientX:r.left+r.width/2,clientY:r.top+r.height/2},${JSON.stringify(o)})));return 1})()`;
 const PC=async()=>{const{p,ev,c}=await boot({viewport:{width:1366,height:768}});
  await ev(`P.hot[10]='mp';P.hot[11]='anti';wsk='mp';1`);const ok=await ev(`[wOK('mp'),wOK('anti')]`);
  await ev(wh('cv',{deltaX:120,deltaY:0}));const w1=await ev('wsk');await p.waitForTimeout(150);T('PC 가로 휠: 휠 단추의 물약이 그대로',w1=='mp',{ok,w1});
  await ev(wh('cv',{deltaY:120}));const w2=await ev('wsk');T('PC 세로 휠: 휠 단추가 바뀜',w2!='mp',w2);
  const z0=await ev('UZ');await ev(wh('cv',{deltaX:120,deltaY:0,ctrlKey:true}));const z1=await ev('UZ');T('PC Ctrl+가로 휠: 게임 배율 그대로',z0==z1,[z0,z1]);
  await ev(wh('cv',{deltaY:120,ctrlKey:true}));const z2=await ev('UZ');T('PC Ctrl+세로 휠: 게임 배율이 줄어듦',z2<z1,[z1,z2]);
  const m0=await ev('MMZ');await ev(wh(`$('mm')`,{deltaX:120,deltaY:0}));const m1=await ev('MMZ');T('PC 미니맵 가로 휠: 배율 그대로',m0==m1,[m0,m1]);
  await ev(`MAP2.open();1`);await p.waitForTimeout(700);const u0=await ev('UZ'),a0=await ev('MAP2.state.Zm');await ev(wh(`document.querySelector('#map2Ov canvas')`,{deltaY:-120,ctrlKey:true}));const u1=await ev('UZ'),a1=await ev('MAP2.state.Zm');T('큰 지도 Ctrl+휠: 지도만 커지고 게임 배율 그대로',u0==u1&&a1>a0,{u0,u1,a0,a1});await c.close()};
 const PH=async()=>{const{p,ev,c}=await boot({viewport:{width:412,height:915},hasTouch:true,isMobile:true});
  /* 단추 눌림 표시: 게임 행동이 나가지 않게 전파는 감시자 뒤에서 막음 */
  const pr=await p.evaluate(async()=>{const o={};for(const sel of['#tCtl>button','#hot .hs','#dkTabs button']){const e=[...document.querySelectorAll(sel)].find(x=>x.getBoundingClientRect().width);if(!e)continue;const stop=x=>x.stopPropagation();e.parentElement.addEventListener('pointerdown',stop,true);
    const fire=(t,id)=>e.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:id,pointerType:'touch'}));fire('pointerdown',71);const on=e.classList.contains('pr');dispatchEvent(new Event('blur'));await new Promise(r=>setTimeout(r,200));const off=!e.classList.contains('pr');fire('pointerdown',72);const on2=e.classList.contains('pr');fire('pointercancel',72);await new Promise(r=>setTimeout(r,250));o[sel]=[on,off,on2,!e.classList.contains('pr')];e.classList.remove('pr');e.parentElement.removeEventListener('pointerdown',stop,true)}return o});
  T('폰 단추: 누르면 켜지고, 창을 벗어나면 꺼지고, 다시 눌러도 꺼짐',Object.keys(pr).length==3&&Object.values(pr).every(v=>v.every(Boolean)),pr);
  /* 공격 단추 두 손 (B-343): 한 손만 끝나면(떼기, 취소, 놓침) 남은 손의 누름이 이어지고, 마지막 손이 끝나거나 창을 벗어나면 풀림 */
  const F=(t,id)=>ev(`$('bAtk').dispatchEvent(new PointerEvent('${t}',{bubbles:true,cancelable:true,pointerId:${id},pointerType:'touch'}));btnHeld`),tw={};
  for(const t of['pointerup','pointercancel','lostpointercapture'])for(const[x,y]of[[91,92],[92,91]])tw[t+x]=[await F('pointerdown',91),await F('pointerdown',92),await F(t,x),await F(t,y),await F('pointerdown',93),await F(t,93)];
  T('공격 단추 두 손: 마지막 손까지 누름이 이어짐',Object.values(tw).every(v=>v.join()=='true,true,true,false,true,false'),tw);
  await F('pointerdown',94);await F('pointerdown',95);const bl=[await ev(`dispatchEvent(new Event('blur'));btnHeld`),await F('pointerdown',96),await F('pointerup',96)];T('공격 단추: 창을 벗어나면 풀리고, 남은 손이 다음 누름을 붙잡지 않음',bl.join()=='false,true,false',bl);
  await ev(`MAP2.open('world');1`);await p.waitForTimeout(900);
  const g=await p.evaluate(async()=>{const cv=document.querySelector('#map2Ov canvas'),r=cv.getBoundingClientRect(),W=ms=>new Promise(q=>setTimeout(q,ms)),f=(t,id,x,y)=>cv.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:id,pointerType:'touch',button:t=='pointermove'?-1:0,clientX:r.left+r.width*x,clientY:r.top+r.height*y})),S=()=>{const s=MAP2.state;return[s.view,s.pick||s.sel||null]},o={};
   /* 정상 탭 */f('pointerdown',81,.5,.5);f('pointerup',81,.5,.5);await W(60);o.tap=S();
   MAP2.go('world');await W(60);/* 누른 채 지역으로 바꾸고 뗌 */f('pointerdown',82,.5,.5);MAP2.go(MAP2.where());await W(60);MAP2.go('world');await W(60);const b0=S();f('pointerup',82,.5,.5);await W(60);o.swap=[b0,S()];
   /* 두 손가락으로 벌리기 */MAP2.go('world');await W(60);const z0=MAP2.state.Zm;f('pointerdown',83,.4,.5);f('pointerdown',84,.6,.5);f('pointermove',83,.25,.5);f('pointermove',84,.75,.5);const z1=MAP2.state.Zm;f('pointerup',83,.25,.5);f('pointerup',84,.75,.5);await W(60);o.pinch=[z0,z1,S()[1]];
   /* 손을 놓친 뒤 새 한 손가락은 끌기여야 하고 배율이 튀지 않아야 함 */MAP2.go('world');await W(60);f('pointerdown',85,.4,.5);dispatchEvent(new Event('blur'));const z2=MAP2.state.Zm;f('pointerdown',86,.6,.5);f('pointermove',86,.8,.5);const z3=MAP2.state.Zm;f('pointerup',86,.8,.5);o.lost=[z2,z3];return o});
  T('지도 탭: 지역이 골라짐',!!g.tap[1],g.tap);T('누른 채 지도를 바꾸고 떼면 고르지 않음',!g.swap[1][1],g.swap);T('두 손가락 벌리기: 커지고 고르지 않음',g.pinch[1]>g.pinch[0]*1.3&&!g.pinch[2],g.pinch);T('손을 놓친 뒤 한 손가락으로 끌어도 배율 그대로',g.lost[0]==g.lost[1],g.lost);await c.close()};
 await Promise.all([PC(),PH()]);T('페이지 오류 없음',!errs.length,errs.slice(0,2));await b.close();s.close();console.log(ng?`실패 ${ng}개`:'모두 통과');process.exit(ng?1:0)})().catch(e=>{console.error(e);process.exit(2)});
