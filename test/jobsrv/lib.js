// 진짜 Firebase로는 한 요청도 나가지 않는다: 가상 서버로 돌리거나 끊는다
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const ROOT=process.env.GAME?path.resolve(process.env.GAME)+'/':path.join(__dirname,'../../'),PJ='demo-sonmat',MT={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',webp:'image/webp',jpg:'image/jpeg',png:'image/png',woff2:'font/woff2'};
let base,srv,br;exports.blocked=new Set();
exports.up=async()=>{srv=http.createServer((q,r)=>{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p==='/')p='/index.html';const f=path.join(ROOT,p);fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}
  if(p==='/index.html'){let s=b.toString();const a="addEventListener('pagehide',()=>{try{if(started)sessionStorage.setItem('af-ldz'";if(s.split(a).length!==2)throw'hook';s=s.replace(a,'window.__ev=s=>eval(s);\n'+a);b=Buffer.from(s)}
  r.writeHead(200,{'content-type':MT[p.split('.').pop()]||'application/octet-stream','cache-control':'max-age=600'});r.end(b)})});await new Promise(r=>srv.listen(0,'127.0.0.1',r));base='http://127.0.0.1:'+srv.address().port;br=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--mute-audio','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1']})};
exports.down=async()=>{await br.close();srv.close()};
const sleep=exports.sleep=ms=>new Promise(r=>setTimeout(r,ms));
const FS=`http://127.0.0.1:8080/v1/projects/${PJ}/databases/(default)/documents/`,AU='http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:';
const save=exports.save=async(url,auth,body)=>{const u=new URL(url),q=u.searchParams,name=decodeURIComponent(u.pathname.split('/v1/')[1]),cd={};if(q.get('currentDocument.updateTime'))cd.updateTime=q.get('currentDocument.updateTime');if(q.get('currentDocument.exists'))cd.exists=q.get('currentDocument.exists')==='true';
  const r=await fetch('http://127.0.0.1:8080/v1/'+name.split('/documents/')[0]+'/documents:commit',{method:'POST',headers:{authorization:auth,'content-type':'application/json'},body:JSON.stringify({writes:[Object.assign({update:{name,fields:JSON.parse(body).fields}},Object.keys(cd).length?{currentDocument:cd}:{})]})});
  const j=await r.json().catch(()=>null);if(!r.ok)return{status:r.status,ok:false,text:JSON.stringify(Array.isArray(j)?j[0]:j)};return{status:200,ok:true,text:JSON.stringify({name,updateTime:j.writeResults[0].updateTime||j.commitTime})}};
const J=async(u,o)=>{const r=await fetch(u,o);return{st:r.status,j:await r.json().catch(()=>null)}};
let n=0;const run=Date.now().toString(36).slice(-5)+(process.pid%1296).toString(36);
exports.hero=o=>Object.assign({lv:10,xp:30,gold:500,hp:90,mp:20,nm:'시험이',cls:'squire',gender:'m',clsLv:0,inv:{bag:[],eq:{w:'w_iron',a:'a_practice',sh:'sh_wood'}},wv:4,pos:{x:415,y:255}},o);
exports.account=async(h)=>{const id='j'+run+(n++),pw='test1234';const r=await J(AU+'signUp?key=x',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:id+'@sonmat-online.game',password:'sm#'+pw,returnSecureToken:true})});if(!r.j.idToken)throw new Error(JSON.stringify(r));
  const s=[h||exports.hero(),null,null],a={id,pw,uid:r.j.localId,tok:r.j.idToken};a.put=(raw,q='')=>save(FS+'saves/'+a.uid+q,'Bearer '+a.tok,JSON.stringify({fields:{data:{stringValue:raw},id:{stringValue:id},t:{integerValue:String(Date.now())}}})).then(r=>({st:r.status,j:JSON.parse(r.text)}));
  a.get=async()=>{const x=await J(FS+'saves/'+a.uid,{headers:{authorization:'Bearer '+a.tok}});const o=JSON.parse(x.j.fields.data.stringValue);return{o,s:o.slots[0],ut:x.j.updateTime,raw:x.j.fields.data.stringValue}};
  const w=await a.put(JSON.stringify(Object.assign({},s[0],{v:2,slots:s})));if(w.st!==200)throw new Error(JSON.stringify(w));return a};
// 기기 한 대. net: 서버 저장 요청을 다루는 법
const ARGS=['--use-gl=angle','--use-angle=swiftshader','--mute-audio','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1'];
// 강제 종료 시험용: 기기 저장이 디스크에 남는 브라우저. kill()은 브라우저를 kill -9 한다
exports.device=async dir=>{const c=await chromium.launchPersistentContext(dir,{viewport:{width:640,height:360},serviceWorkers:'block',args:ARGS});await wire(c);c.kill=()=>{require('child_process').execSync(`pkill -9 -f -- "[-]-user-data-dir=${dir}" || true`)};return c};
exports.ctx=async(vp)=>{const c=await br.newContext({viewport:vp||{width:640,height:360},serviceWorkers:'block'});return wire(c)};
const wire=async c=>{c.net={off:false,err:0,cutAfter:false,holdAnswer:0,delay:0,dropAnswer:0,hang:0,log:[]};
  await c.route('**/*',async rt=>{const q=rt.request(),u=q.url();if(u.startsWith(base)||/^(data|blob):/.test(u))return rt.continue();
    let t=null;if(u.startsWith('https://firestore.googleapis.com/'))t=u.replace('https://firestore.googleapis.com','http://127.0.0.1:8080').replace('/projects/sonmat-online/',`/projects/${PJ}/`);else if(/^https:\/\/(identitytoolkit|securetoken)\.googleapis\.com\//.test(u))t=u.replace('https://','http://127.0.0.1:9099/');
    if(!t){exports.blocked.add(new URL(u).host);return rt.abort()}
    try{if(c.net.off)return await rt.abort('internetdisconnected');if(c.net.err==='before')return await rt.fulfill({status:503,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'{"error":{"code":503,"status":"UNAVAILABLE"}}'});const pa=q.method()==='PATCH';if(pa&&c.net.hang>0){c.net.hang--;c.net.late=async()=>{const r=await exports.save(t,q.headers().authorization,q.postData());return r.status};return}
      if(c.net.delay)await sleep(c.net.delay);const h={};for(const k of['authorization','content-type'])if(q.headers()[k])h[k]=q.headers()[k];
      const r=pa?await exports.save(t,h.authorization,q.postData()):await fetch(t,{method:q.method(),headers:h,body:q.postData()||undefined}),b=pa?r.text:await r.text();if(pa){let s={};try{s=JSON.parse(JSON.parse(q.postData()).fields.data.stringValue).slots[0]}catch(e){}c.net.log.push([r.status,s.cls])}
      if(pa&&r.ok&&c.net.cutAfter){c.net.cutAfter=false;c.net.off=true}if(pa&&r.ok&&c.net.err==='after'){c.net.err='before';return await rt.fulfill({status:503,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'{"error":{"code":503,"status":"UNAVAILABLE"}}'})}if(pa&&r.ok&&c.net.holdAnswer){c.net.held=true;await sleep(c.net.holdAnswer)}if(pa&&r.ok&&c.net.dropAnswer>0){c.net.dropAnswer--;return await rt.abort('connectionreset')}
      await rt.fulfill({status:r.status,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:b})}catch(e){rt.abort().catch(()=>{})}});return c};
exports.Q='?gfx=0&jobfx=3&snd=0';
exports.enter=async(c,a,q=exports.Q)=>{const p=await c.newPage();p.setDefaultTimeout(60000);p.errs=[];p.on('pageerror',e=>p.errs.push(String(e).slice(0,200)));p.navs=0;
  await p.addInitScript(()=>{const f=()=>{const w=window;w.__fx=w.__fx||[]};f()});
  await p.goto(base+'/'+q);await sleep(500);await p.evaluate(([i,w])=>{document.getElementById('lgId').value=i;document.getElementById('lgPw').value=w;document.getElementById('loginF').requestSubmit()},[a.id,a.pw]);
  await p.waitForFunction(()=>!document.getElementById('agP').hidden||sessionStorage.getItem('af-acct'));await p.evaluate(()=>{if(document.getElementById('agP').hidden)return;const b=document.getElementById('agAll');b.checked=true;b.onchange();document.getElementById('agGo').click()});
  await p.waitForFunction(()=>sessionStorage.getItem('af-cloud')&&sessionStorage.getItem('af-acct'),null,{timeout:30000}).catch(async e=>{throw new Error('login '+await p.evaluate(()=>document.body.innerText.slice(0,300)))});await sleep(1500);
  await p.evaluate(()=>sessionStorage.setItem('af-slot','0'));await p.goto(base+'/'+q);await exports.ready(p);p.on('framenavigated',f=>{if(f===p.mainFrame())p.navs++});return p};
exports.ready=p=>p.waitForFunction(()=>{try{return window.__ev&&window.__ev('started&&P.lv>0')}catch(e){return false}},null,{timeout:60000});
exports.st=p=>p.evaluate(()=>{try{return window.__ev(`({cls:P.cls,lv:P.lv,w:INV.eq.w,bag:INV.bag.slice(),hp:P.hp,started})`)}catch(e){return null}});
exports.watch=p=>p.evaluate(()=>{window.__ev(`(()=>{window.__said=[];const o=log;const j=JOBFX.start;JOBFX.start=function(a,b){__said.push('effect:'+b.cls);return j.apply(this,arguments)}})()`);new MutationObserver(m=>{for(const x of m)for(const n of x.addedNodes){const t=(n.textContent||'').trim();if(/전직|다른 기기|서버/.test(t)&&t.length<120)__said.push(t)}}).observe(document.body,{childList:true,subtree:true,characterData:true})});
// 실제 버튼으로: 전직 가능 → 직업 → 전직 → 전직하기
exports.toAsk=async(p,cls)=>{await p.evaluate(()=>window.__ev('try{mobs.length=0}catch(e){}'));const r=await p.evaluate(async c=>{const $=q=>document.querySelector(q),w=ms=>new Promise(r=>setTimeout(r,ms));for(let k=0;k<200;k++){try{if($('#jw')&&!$('#jw').hidden){const g=$('#jw .go');if(g&&g.dataset.a==='yes'&&!g.disabled)return'ok';if(g&&g.dataset.a==='ask'){if(!$(`#jw [data-a=${c}]`).classList.contains('on'))$(`#jw [data-a=${c}]`).click();const h=$('#jw .go');if(!h.disabled)h.click()}}else if($('#jwBtn')&&!$('#jwBtn').hidden)$('#jwBtn').click()}catch(e){}await w(100)}return'no '+JOBWIN.why()+' '+$('#jw')?.innerText},cls);if(r!=='ok')throw new Error(r)};
exports.yes=p=>p.evaluate(()=>document.querySelector('#jw [data-a=yes]').click());
exports.cnt=(s,k)=>[...(s.inv?s.inv.bag:s.bag),...(s.inv?Object.values(s.inv.eq):[s.w])].filter(x=>x&&x.split('+')[0]===k).length;
