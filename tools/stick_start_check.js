/* 이동 패드 출발 시험 (B-341): 화면이 1초에 30, 60, 90, 120번 그려질 때 약하게 밀어도 같은 때에 출발하고, 놓으면 멈추고, 끝까지 밀었을 때 빠르기가 같은지.
   쓰는 법: NODE_PATH=$(npm root -g) node tools/stick_start_check.js [게임 폴더]
   로컬 파일만 쓰고 바깥 연결은 모두 막음. 화면 갱신은 멈추고 update(dt)를 정한 간격으로 직접 부름 */
const{chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));let ng=0;const T=(n,ok,v)=>{if(!ok)ng++;console.log((ok?'통과 ':'실패 ')+n+' '+JSON.stringify(v===undefined?null:v))};
const TY={'.js':'text/javascript','.css':'text/css','.html':'text/html'},K="requestAnimationFrame(loop);\n$('nameIn').value";
const html=fs.readFileSync(root+'/index.html','utf8').replace(K,()=>"requestAnimationFrame(loop);window.__EV=c=>eval(c);\n$('nameIn').value");
(async()=>{const s=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(f==root+'/index.html'){r.writeHead(200,{'Content-Type':'text/html'});return r.end(html)}fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TY[path.extname(f)]||'application/octet-stream'});r.end(b)})});
 await new Promise(r=>s.listen(0,r));const port=s.address().port,b=await chromium.launch(),c=await b.newContext({serviceWorkers:'block'}),p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{for(const[a,v]of[['af-acct','testacct'],['af-offline','1'],['af-slot','1'],['af-srv','1']])sessionStorage.setItem(a,v);localStorage.setItem('ashen-frontier-accounts',JSON.stringify({testacct:{}}))});
 await p.route(u=>u.hostname!='localhost',r=>r.abort());await p.goto(`http://localhost:${port}/index.html`,{waitUntil:'domcontentloaded',timeout:60000});await p.waitForFunction("typeof __EV!=='undefined'",null,{timeout:120000});
 const ev=x=>p.evaluate(x=>__EV(x),x);await p.waitForTimeout(1000);await ev(`started||begin();closeUI&&closeUI();P.lv=20;loopBody=()=>{requestAnimationFrame(loop)};1`);await p.waitForTimeout(300);
 await ev(`(()=>{const ox=P.x,oy=P.y;for(let r=5;r<200;r+=3)for(let a=0;a<6.28;a+=.4){const x=ox+Math.cos(a)*r,y=oy+Math.sin(a)*r;let ok=1;for(let k=-1;k<=9&&ok;k+=.5)for(let j=-1;j<=1;j++)if(!free(x+k+j,y-k+j,.3,false)){ok=0;break}if(ok){window.__S=[x,y];return 1}}throw Error('빈 길이 없음')})()`);
 /* 오른쪽으로 tilt만큼 sec초 밀고 놓음. 출발한 때(ms), 1초 뒤 빠르기, 놓고 1초 뒤 움직임 */
 const run=(hz,tilt)=>ev(`(()=>{for(const o of mobs){o.dead=true;o.hp=0;o.resp=99}keys.clear();P.mv=P.pend=null;target=null;P.x=__S[0];P.y=__S[1];P.vx=P.vy=0;P.moving=false;joy.y=0;joy.x=${tilt};const dt=1/${hz};let at=null,x,y;
   for(let i=1;i<=${hz};i++){x=P.x;y=P.y;update(dt);if(at===null&&Math.hypot(P.x-__S[0],P.y-__S[1])>0)at=i*dt*1000}const v=Math.hypot(P.x-x,P.y-y)/dt,d=Math.hypot(P.x-__S[0],P.y-__S[1]);joy.x=0;for(let i=0;i<${hz};i++)update(dt);x=P.x;y=P.y;update(dt);return{at:at&&Math.round(at),v:+v.toFixed(3),d:+d.toFixed(3),rest:Math.hypot(P.x-x,P.y-y),vx:Math.hypot(P.vx,P.vy)}})()`);
 for(const t of[.18,.25,.35,.5,1]){const r={};for(const hz of[30,60,90,120])r[hz]=await run(hz,t);const L=Object.values(r),at=L.map(q=>q.at),v=L.map(q=>q.v),d=L.map(q=>q.d);
  T(`${t*100}% 밀기: 출발이 모두 40ms 안`,at.every(a=>a&&a<=40),at);T(`${t*100}% 밀기: 빠르기와 거리가 같음`,Math.max(...v)-Math.min(...v)<=Math.max(...v)*.02&&Math.max(...d)-Math.min(...d)<=Math.max(...d)*.05,{v,d});T(`${t*100}% 밀기: 놓으면 완전히 멈춤`,L.every(q=>q.rest==0&&q.vx==0))}
 {const r=await run(120,0);T('밀지 않으면 움직이지 않음',r.at===null&&r.d==0,r)}
 T('페이지 오류 없음',!errs.length,errs.slice(0,2));await b.close();s.close();console.log(ng?`실패 ${ng}개`:'모두 통과');process.exit(ng?1:0)})();
