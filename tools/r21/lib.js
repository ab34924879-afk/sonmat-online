const{chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
/* 빌드 이름 -> 폴더. r21: 이 저장소, 나머지는 환경 변수 (R21_R20: R20 시험판, R21_MAIN: 정식판 659) */
const ROOT={r22:path.resolve(__dirname,'../..'),r21:process.env.R21_R21||'/tmp/w21',r20:process.env.R21_R20||'/tmp/w20',main:process.env.R21_MAIN||'/tmp/wmain'},MIME={html:'text/html; charset=utf-8',js:'text/javascript',css:'text/css',webp:'image/webp',png:'image/png',jpg:'image/jpeg',json:'application/json',txt:'text/plain',svg:'image/svg+xml',woff2:'font/woff2'};
exports.rng=s=>{let a=s>>>0;Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
exports.serve=k=>new Promise(r=>{const s=http.createServer((q,a)=>{const f=path.join(ROOT[k],decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,b)=>{if(e){a.writeHead(404);return a.end()}a.writeHead(200,{'content-type':MIME[f.split('.').pop()]||'application/octet-stream','cache-control':'max-age=600'});a.end(b)})});s.listen(0,()=>r({port:s.address().port,close:()=>s.close()}))});
/* 바깥 서버로 나가는 요청은 모두 막는다: 정식 서버와 저장 자료에 닿지 않는다 */
exports.open=async(port,q,o={})=>{const b=await chromium.launch({args:o.args||[]});const c=await b.newContext({viewport:o.vp||{width:1363,height:936},deviceScaleFactor:o.dsf||1});
 if(o.seed!=null)await c.addInitScript(exports.rng,o.seed);
 await c.route(u=>!/^(localhost|127\.)/.test(u.hostname)&&/^http/.test(u.protocol),r=>r.abort());
 const p=await c.newPage(),err=[];p.on('pageerror',e=>err.push(e.message));
 await p.goto(`http://localhost:${port}/qa/play.html?${q}`,{waitUntil:'load',timeout:120000});await p.waitForFunction(()=>document.body&&document.body.dataset.qa=='ready',null,{timeout:120000,polling:300});return{b,p,err}};
