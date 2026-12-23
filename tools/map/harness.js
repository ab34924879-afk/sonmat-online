// 시험용 실행 도우미: 게임을 오프라인 시험 계정으로 띄우고 바깥 접속은 모두 막음
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const root=process.env.ROOT||path.join(__dirname,'../..');
const mt={'.html':'text/html','.js':'text/javascript','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.css':'text/css','.woff2':'font/woff2','.json':'application/json'};
exports.rep=(t,a,b)=>{const n=t.split(a).length-1;if(n!=1)throw Error('patch x'+n+' '+a.slice(0,70));return t.replace(a,()=>b)};
exports.serve=(patch=t=>t)=>new Promise(res=>{const s=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p=='/')p='/index.html';const f=path.join(root,p);
 if(!fs.existsSync(f)||!fs.statSync(f).isFile()){r.writeHead(404);return r.end()}let b=fs.readFileSync(f);
 if(p=='/index.html'){let t=b.toString();t=exports.rep(t,"requestAnimationFrame(loop);\n$('nameIn').value","window.__EV=c=>eval(c);requestAnimationFrame(loop);\n$('nameIn').value");b=patch(t)}
 r.writeHead(200,{'content-type':mt[path.extname(f)]||'application/octet-stream'});r.end(b)}).listen(0,()=>res(s))});
exports.open=async(br,srv,{ctx={viewport:{width:1366,height:768}},q='',save={},init}={})=>{const port=srv.address().port,c=await br.newContext(ctx),pg=await c.newPage();pg.errs=[];pg.on('pageerror',e=>pg.errs.push(e.message.slice(0,300)));
 await pg.route(u=>u.hostname!='127.0.0.1',r=>r.abort());
 await pg.addInitScript(sv=>{try{sessionStorage.setItem('af-acct','testacct');sessionStorage.setItem('af-slot','0');sessionStorage.setItem('af-offline','1');if(!localStorage.getItem('ashen-frontier-accounts'))localStorage.setItem('ashen-frontier-accounts',JSON.stringify({testacct:{h:'x'}}));for(const k in sv)localStorage.setItem(k,sv[k])}catch(e){}},save);if(init)await pg.addInitScript(init);
 await pg.goto(`http://127.0.0.1:${port}/index.html${q}`,{waitUntil:'load',timeout:120000});await pg.waitForFunction("typeof __EV!=='undefined'",null,{timeout:90000});pg.ev=s=>pg.evaluate(s=>__EV(s),s);return pg};
exports.launch=()=>chromium.launch();
