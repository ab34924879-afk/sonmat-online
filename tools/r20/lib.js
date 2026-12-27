const{chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
/* 빌드 이름 -> 폴더. 환경 변수로 준다: R20_BASE(통합본 a5a01c4), R20_R19, R20_MAIN(정식판) */
const ROOT={i652:process.env.R20_BASE,w19:process.env.R20_R19,m652:process.env.R20_MAIN,w20:path.resolve(__dirname,'../..')},MIME={html:'text/html; charset=utf-8',js:'text/javascript',css:'text/css',webp:'image/webp',png:'image/png',jpg:'image/jpeg',json:'application/json',txt:'text/plain',svg:'image/svg+xml',woff2:'font/woff2'};
exports.serve=k=>new Promise(r=>{const s=http.createServer((q,a)=>{const f=path.join(ROOT[k],decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,b)=>{if(e){a.writeHead(404);return a.end()}a.writeHead(200,{'content-type':MIME[f.split('.').pop()]||'application/octet-stream','cache-control':'max-age=600'});a.end(b)})});s.listen(0,()=>r({port:s.address().port,close:()=>s.close()}))});
exports.open=async(port,q,o={})=>{const b=await chromium.launch({args:['--enable-precise-memory-info',...(o.args||[])]});const c=await b.newContext({viewport:o.vp||{width:1363,height:936},deviceScaleFactor:o.dsf||1});
 if(o.seed!=null)await c.addInitScript(s=>{let a=s>>>0;Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}},o.seed);
 await c.route(u=>!/^(localhost|127\.)/.test(u.hostname)&&/^http/.test(u.protocol),r=>r.abort());
 const p=await c.newPage(),err=[];p.on('pageerror',e=>err.push(e.message));if(o.throttle){const s=await c.newCDPSession(p);p._cdp=s}
 await p.goto(`http://localhost:${port}/qa/play.html?${q}`,{waitUntil:'load',timeout:120000});await p.waitForFunction(()=>document.body&&document.body.dataset.qa=='ready',null,{timeout:120000,polling:300});return{b,p,err}};
