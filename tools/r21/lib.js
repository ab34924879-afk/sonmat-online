const{chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
/* 빌드 이름 -> 폴더. r21: 이 저장소, 나머지는 환경 변수 (R21_R20: R20 시험판, R21_MAIN: 정식판 659).
   R25 부터: 이름 대신 폴더를 그대로 적어도 되고, R25_폴더 환경 변수로 이름을 정할 수 있다. 예: R25_m689=/tmp/wm689. 어느 커밋을 쟀는지는 commit(이름) 이 돌려주며, R25 시험 기록에는 늘 함께 적힌다 */
const ROOT={r22:path.resolve(__dirname,'../..'),r25:path.resolve(__dirname,'../..'),r21:process.env.R21_R21||'/tmp/w21',r20:process.env.R21_R20||'/tmp/w20',main:process.env.R21_MAIN||'/tmp/wmain',b24:'/tmp/b24',m689:'/tmp/wm689',w22:'/tmp/w22'};for(const k in process.env)if(k.startsWith('R25_'))ROOT[k.slice(4)]=process.env[k];
const dir=k=>k.includes('/')?path.resolve(k):ROOT[k];exports.dir=dir;exports.commit=k=>{try{const g=a=>require('child_process').execFileSync('git',['-C',dir(k),...a],{encoding:'utf8'}).trim();return g(['rev-parse','--short','HEAD'])+(g(['status','--porcelain','--untracked-files=no'])?'+고침':'')}catch(e){return null}};
const MIME={html:'text/html; charset=utf-8',js:'text/javascript',css:'text/css',webp:'image/webp',png:'image/png',jpg:'image/jpeg',json:'application/json',txt:'text/plain',svg:'image/svg+xml',woff2:'font/woff2'};
exports.rng=s=>{let a=s>>>0;Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
exports.serve=k=>new Promise(r=>{const s=http.createServer((q,a)=>{
  const name=decodeURIComponent(q.url.split('?')[0]).slice(1);
  if(name.includes('..')||!/^[-a-zA-Z0-9_./]+$/.test(name)){a.writeHead(403);return a.end()}
  const f=path.join(dir(k),name),alt=process.env.QA_ASSETS43;
  fs.readFile(!alt||fs.existsSync(f)?f:path.join(alt,name),(e,b)=>{if(e){a.writeHead(404);return a.end()}a.writeHead(200,{'content-type':MIME[f.split('.').pop()]||'application/octet-stream','cache-control':'max-age=600'});a.end(b)})
});s.listen(0,'127.0.0.1',()=>r({port:s.address().port,close:()=>s.close()}))});
/* 바깥 서버로 나가는 요청은 모두 막는다: 정식 서버와 저장 자료에 닿지 않는다 */
exports.open=async(port,q,o={})=>{const b=await chromium.launch({args:o.args||[]});const c=await b.newContext({viewport:o.vp||{width:1363,height:936},deviceScaleFactor:o.dsf||1});
 if(o.seed!=null)await c.addInitScript(exports.rng,o.seed);
 await c.route(u=>!/^(localhost|127\.)/.test(u.hostname)&&/^http/.test(u.protocol),r=>r.abort());
 if(o.html)await c.route(u=>/\/index\.html$/.test(u.pathname),async r=>{const a=await r.fetch();await r.fulfill({response:a,body:o.html(await a.text())})});
 const p=await c.newPage(),err=[];p.on('pageerror',e=>err.push(e.message));
 await p.goto(`http://localhost:${port}/qa/play.html?${q}`,{waitUntil:'load',timeout:120000});await p.waitForFunction(()=>document.body&&document.body.dataset.qa=='ready',null,{timeout:120000,polling:300});return{b,p,err}};
