/* 위치를 덜 자주 보내기 시험 (B-105): 둘레에 아무도 없으면 초당 1번, 누가 화면 가까이 오면 예전처럼 초당 11번쯤 보내는지.
   쓰는 법: NODE_PATH=$(npm root -g) node tools/net_near_check.js [게임 폴더] [rate|come]. 이 컴퓨터 안의 가짜 서버만 쓰고 바깥 연결은 막음 */
const{chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
const ONLY=process.argv[3]||'';let ng=0;const T=(n,ok,v)=>{if(!ok)ng++;console.log((ok?'통과 ':'실패 ')+n+' '+JSON.stringify(v))},wait=ms=>new Promise(r=>setTimeout(r,ms));
const TY={'.js':'text/javascript','.css':'text/css','.html':'text/html'},K="requestAnimationFrame(loop);\n$('nameIn').value";
let html=fs.readFileSync(root+'/index.html','utf8').replace(K,()=>"requestAnimationFrame(loop);window.__EV=c=>eval(c);\n$('nameIn').value");
const room={},streams=new Map(),sent={};let bytes=0;
const tell=(ev,p,data)=>{const s=`event: ${ev}\ndata: ${JSON.stringify({path:p,data})}\n\n`;for(const[,r]of streams){r.write(s);bytes+=s.length}};
const put=(u,v)=>{room[u]=v;tell('put','/'+u,v)},patch=(u,v)=>{room[u]=Object.assign(room[u]||{},v);tell('patch','/'+u,v)};
(async()=>{const s=http.createServer((q,r)=>{const U=new URL(q.url,'http://x'),f=path.join(root,decodeURIComponent(U.pathname).replace(/\/$/,'/index.html'));
  if(U.pathname.startsWith('/rtdb/')){const m=/^\/rtdb\/pres\/[^/]+\/L0(?:\/([^/.]+))?\.json/.exec(U.pathname);if(!m){r.writeHead(200);return r.end('null')}
    if(!m[1]){r.writeHead(200,{'Content-Type':'text/event-stream'});const k={};streams.set(k,r);r.write(`event: put\ndata: ${JSON.stringify({path:'/',data:room})}\n\n`);q.on('close',()=>streams.delete(k));return}
    let b='';q.on('data',d=>b+=d);q.on('end',()=>{const u=m[1];if(q.method=='DELETE'){delete room[u];tell('put','/'+u,null)}else{const v=JSON.parse(b);if(q.method=='PATCH'){(sent[u]=sent[u]||[]).push({at:Date.now(),x:v.x,y:v.y});patch(u,v)}else put(u,v)}r.writeHead(200);r.end('{}')});return}
  if(f==root+'/index.html'){r.writeHead(200,{'Content-Type':'text/html'});return r.end(html)}
  fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TY[path.extname(f)]||'application/octet-stream'});r.end(b)})});
 await new Promise(r=>s.listen(0,r));const port=s.address().port;html=html.replace(/const RTDB='[^']+'/,`const RTDB='http://localhost:${port}/rtdb'`);
 const b=await chromium.launch(),errs=[];
 const open=async(id,qs='')=>{const c=await b.newContext({serviceWorkers:'block',viewport:{width:1280,height:720}}),p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(id=>{for(const[a,v]of[['af-acct',id],['af-slot','1'],['af-srv','1'],['af-cloud',JSON.stringify({id,uid:'u_'+id,tok:'T',rt:'R',exp:Date.now()+36e5})]])sessionStorage.setItem(a,v);localStorage.setItem('ashen-frontier-accounts',JSON.stringify({[id]:{}}))},id);
  await p.route(u=>u.hostname!='localhost',r=>r.abort());await p.goto(`http://localhost:${port}/index.html${qs}`,{waitUntil:'domcontentloaded'});await p.waitForFunction("typeof __EV!=='undefined'",null,{timeout:120000});
  const ev=x=>p.evaluate(x=>__EV(x),x);await wait(800);await ev(`started||begin();closeUI&&closeUI();1`);return{p,ev,u:'u_'+id}};
 const bot=(u,x,y)=>put(u,{n:u,pa:'',h:100,c:'knight',j:'',g:'m',l:9,eq:{},x,y,fx:0,fy:1,a:'',ak:0,t:Date.now()});
 /* 주인공을 걷는 속도로 좌우로 오가게 하고 그동안 보낸 횟수를 셈 */
 const walk=async(g,ms)=>{const n0=(sent[g.u]||[]).length;await g.p.evaluate(ms=>new Promise(d=>{const t0=performance.now(),x0=__EV('P.x'),f=()=>{const t=performance.now()-t0;if(t>ms){__EV('P.x='+x0);return d()}__EV('P.x='+(x0+Math.abs((t/1000*2)%4-2)));setTimeout(f,30)};f()}),ms);return((sent[g.u]||[]).length-n0)/(ms/1000)};
 const beat=setInterval(()=>{for(const u in room)if(u.startsWith('bot'))patch(u,{t:Date.now()})},3000);
 if(ONLY!='come'){const A=await open('walker');await wait(6000);const[x,y]=JSON.parse(await A.ev('JSON.stringify([P.x,P.y])'));T('온라인 연결',streams.size==1&&!!room[A.u],streams.size);
 const alone=await walk(A,6000);T('혼자일 때 초당 1번 안팎',alone<=1.6,+alone.toFixed(2));
 bot('bot1',x+120,y-60);await wait(500);const far=await walk(A,6000);T('멀리 있는 사람만 있을 때도 같음',far<=1.6,+far.toFixed(2));
 bot('bot1',x+4,y+4);await wait(500);const near=await walk(A,6000);T('가까이 있으면 예전처럼 자주',near>=4,+near.toFixed(2));
 bot('bot1',x+120,y-60);await wait(600);await walk(A,2000);
 /* 떨어져 있어도 대화는 바로 감 */const n1=Date.now();await A.ev(`NET.say('안녕');1`);await wait(300);T('멀어도 대화는 바로 감',room[A.u].m=='안녕',Date.now()-n1);
 /* 갑자기 옆으로 순간이동해 온 사람: 0.35초 안에 자주 보내기로 바뀜 */bot('bot1',x+3,y);const t1=Date.now();await walk(A,2000);const L=sent[A.u].filter(q=>q.at>t1).map(q=>q.at-t1);T('옆에 나타나면 곧 자주 보냄',L.filter(q=>q<1000).length>=3,L.slice(0,6));
 delete room.bot1;tell('put','/bot1',null);
 const O=await open('old','?netnear=0');await wait(6000);const old=await walk(O,6000);T('끄면 예전 방식(?netnear=0)',old>=4,+old.toFixed(2));await O.p.close();
 console.log(`한 사람이 초당 보낸 횟수: 예전 ${old.toFixed(1)}, 지금 혼자 ${alone.toFixed(1)}, 멀리 사람 ${far.toFixed(1)}, 가까이 ${near.toFixed(1)}`);await A.p.close()}
 /* 받는 쪽: 멀리서 1초에 1번 보내다가 가까워지면 자주 보내는 사람이 걸어올 때, 화면 안에서 예전 방식보다 더 튀지 않는지.
    걸어오는 사람은 가짜 서버가 두 방식(늘 자주, 가까울 때만 자주)으로 흉내 내고, 게임 화면 하나가 받아 그림. 빠르기는 한 장면의 이동을 걸린 시간으로 나눈 값 */
 if(ONLY!='rate'){const A=await open('viewer');await wait(1500);const[x,y]=JSON.parse(await A.ev('JSON.stringify([P.x,P.y])')),R={},SP=3.2;
 for(const way of['예전','새','예전2','새2']){const u='w'+way.length+(way[0]=='새'?'n':'o'),old=way[0]=='예';bot(u,x+36,y-36);await wait(300);
  const look=A.p.evaluate(u=>new Promise(d=>{let px=null,n=0,hop=0,V=[],t0=performance.now();const f=()=>{const r=__EV('NET.list()').find(r=>r.uid==u),P=__EV('P'),now=performance.now();if(r&&r.dx!=null){const sx=(r.dx-P.x-r.dy+P.y)*32;if(px&&Math.abs(sx)<800){const v=Math.hypot(r.dx-px.x,r.dy-px.y);V.push(v/Math.max(.016,(now-px.t)/1000));if(v>1)hop++;n++}px={x:r.dx,y:r.dy,t:now}}if(now-t0>11500){V.sort((a,b)=>a-b);return d({가운데빠르기:+V[V.length>>1].toFixed(1),위5퍼센트:+V[V.length*.95|0].toFixed(1),한칸넘는튐:hop,장면:n})}requestAnimationFrame(f)};f()}),u);
  let last=0,n=0;const t0=Date.now();for(;;){const now=Date.now(),k=36-(now-t0)/1000*SP;if(k<3)break;const nr=k*2*32<1400;if(now-last>=(old||nr?95:1000)){last=now;n++;patch(u,{x:+(x+k).toFixed(2),y:+(y-k).toFixed(2),fx:-.7,fy:.7,t:now})}await wait(20)}
  R[way]=Object.assign(await look,{보냄:n});delete room[u];tell('put','/'+u,null);await wait(200)}
 const a=R['예전'],c=R['예전2'],e=R['새'],f=R['새2'];T('다가오는 사람이 화면 안에서 예전보다 더 튀지 않음',e.장면>60&&Math.max(e.한칸넘는튐,f.한칸넘는튐)<=Math.max(a.한칸넘는튐,c.한칸넘는튐)&&Math.max(e.위5퍼센트,f.위5퍼센트)<=Math.max(a.위5퍼센트,c.위5퍼센트)*1.25,R);await A.p.close()}
 clearInterval(beat);T('페이지 오류 없음',!errs.length,errs.slice(0,3));console.log(ng?ng+'가지 실패':'모두 통과');await b.close();s.closeAllConnections&&s.closeAllConnections();s.close();process.exit(ng?1:0)})();
