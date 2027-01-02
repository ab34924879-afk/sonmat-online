/* 다른 지역 파티원 시험 (B-086): 다른 지역에서 파티를 나가면 30초 안에 목록에서 빠지고, 남아 있으면 레벨과 체력이 갱신되는지.
   쓰는 법: NODE_PATH=$(npm root -g) node tools/party_far_check.js. 이 컴퓨터 안의 가짜 서버만 쓰고 바깥 연결은 막음 */
const{chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),root=path.join(__dirname,'..');
let ng=0;const T=(n,ok,v)=>{if(!ok)ng++;console.log((ok?'통과 ':'실패 ')+n+' '+JSON.stringify(v??null))},wait=ms=>new Promise(r=>setTimeout(r,ms));
const TY={'.js':'text/javascript','.css':'text/css','.html':'text/html'},K="requestAnimationFrame(loop);\n$('nameIn').value";
let html=fs.readFileSync(root+'/index.html','utf8').replace(K,()=>"requestAnimationFrame(loop);window.__EV=c=>eval(c);\n$('nameIn').value");
const R=[{},{},{},{},{}],es=new Map();let asks=0,fail=false;
const tell=(l,u,v)=>{for(const[r,k]of es)if(k===l)r.write(`event: put\ndata: ${JSON.stringify({path:'/'+u,data:v})}\n\n`)};
const put=(l,u,v)=>{if(v)R[l][u]=v;else delete R[l][u];tell(l,u,v)};
const man=(pa,l,h,t=Date.now())=>({n:'친구',pa,h,c:'knight',j:'',g:'m',l,eq:{},x:100,y:100,fx:0,fy:1,a:'',ak:0,t});
(async()=>{const s=http.createServer((q,r)=>{const U=new URL(q.url,'http://x'),f=path.join(root,decodeURIComponent(U.pathname).replace(/\/$/,'/index.html'));
  if(U.pathname.startsWith('/rtdb/')){const m=/^\/rtdb\/pres\/[^/]+\/L(\d)(?:\/([^/.]+))?\.json/.exec(U.pathname);if(!m){r.writeHead(200);return r.end('null')}const l=+m[1],u=m[2];
    if(!u){r.writeHead(200,{'Content-Type':'text/event-stream'});es.set(r,l);r.write(`event: put\ndata: ${JSON.stringify({path:'/',data:R[l]})}\n\n`);q.on('close',()=>es.delete(r));return}
    if(q.method=='GET'){asks++;if(fail){r.writeHead(500);return r.end()}r.writeHead(200);return r.end(JSON.stringify(R[l][u]||null))}
    let b='';q.on('data',d=>b+=d);q.on('end',()=>{if(q.method=='DELETE')put(l,u,null);else put(l,u,q.method=='PATCH'?Object.assign(R[l][u]||{},JSON.parse(b)):JSON.parse(b));r.writeHead(200);r.end('{}')});return}
  if(f==root+'/index.html'){r.writeHead(200,{'Content-Type':'text/html'});return r.end(html)}
  fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TY[path.extname(f)]||'application/octet-stream'});r.end(b)})});
 await new Promise(r=>s.listen(0,r));const port=s.address().port;html=html.replace(/const RTDB='[^']+'/,`const RTDB='http://localhost:${port}/rtdb'`);
 const b=await chromium.launch(),errs=[],c=await b.newContext({serviceWorkers:'block',viewport:{width:900,height:500}}),p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{for(const[a,v]of[['af-acct','me'],['af-slot','1'],['af-srv','1'],['af-party','u_me'],['af-cloud',JSON.stringify({id:'me',uid:'u_me',tok:'T',rt:'R',exp:Date.now()+36e5})]])sessionStorage.setItem(a,v);localStorage.setItem('ashen-frontier-accounts',JSON.stringify({me:{}}))});
 await p.route(u=>u.hostname!='localhost',r=>r.abort());await p.goto(`http://localhost:${port}/index.html`,{waitUntil:'domcontentloaded'});await p.waitForFunction("typeof __EV!=='undefined'",null,{timeout:60000});
 const ev=x=>p.evaluate(x=>__EV(x),x),L=async()=>JSON.parse(await ev('JSON.stringify(NET.party())')),until=async(f,ms)=>{const t=Date.now();while(Date.now()-t<ms){if(f(await L()))return+((Date.now()-t)/1000).toFixed(1);await wait(300)}return null};
 await wait(800);await ev('started||begin();closeUI&&closeUI();1');for(let i=0;i<40&&!es.size;i++)await wait(200);await wait(500);
 put(0,'u_f',man('u_me',12,80));T('같은 지역에서 목록에 나옴',await until(a=>a[0]&&a[0].here,5000)!=null);
 const old=man('u_me',12,80,Date.now()-1);old.pa='';
 put(0,'u_f',null);put(3,'u_f',man('u_me',13,40));let t=await until(a=>a[0]&&!a[0].here&&a[0].l==13&&a[0].h==40,26000);T('다른 지역으로 가도 레벨과 체력이 갱신됨',t!=null,t);
 /* 끊긴 연결이 남긴 옛 기록과 서버 오류는 나간 것으로 보지 않음 */put(3,'u_f',null);put(2,'u_f',old);const n=asks;await wait(21500);T('옛 기록은 나간 것으로 보지 않음',(await L()).length==1&&asks>n,asks-n);
 fail=true;const n2=asks;await wait(20500);T('서버가 답하지 않아도 그대로',(await L()).length==1&&asks>n2);fail=false;
 put(4,'u_f',man('',13,40));t=await until(a=>!a.length,26000);T('다른 지역에서 나가면 목록에서 빠짐',t!=null,t);
 const n3=asks;await wait(21000);T('떨어진 파티원이 없으면 묻지 않음',asks==n3,asks-n3);
 T('페이지 오류 없음',!errs.length,errs.slice(0,3));console.log(ng?ng+'가지 실패':'모두 통과');await b.close();s.closeAllConnections();s.close();process.exit(ng?1:0)})();
