// GAME=패치를 붙인 게임 서버 폴더 node server-screen.js
// 게임 서버가 캐릭터를 가질 때 실제 게임 화면의 전직 (패치를 붙인 게임 서버 브랜치)
const L=require('./lib'),fs=require('fs');const H=JSON.parse(fs.readFileSync(__dirname+'/hero.json'));
const G=require('path').resolve(process.env.GAME||'.');(async()=>{const S=await require(G+'/server/server.js')({port:8790,test:true,store:new (require(G+'/server/store.js'))()});const U='http://127.0.0.1:8790',post=(p,b)=>fetch(U+p,{method:'POST',body:JSON.stringify(b)}).then(r=>r.json());
await L.up();const a=await L.account(H),id='scr'+process.pid;console.log(JSON.stringify(await post('/account',{id,pw:'test12345',char:{nm:'화면시험',lv:10,cls:'squire',eq:{w:'w_iron',sh:'sh_wood'},bag:[]}})));
const dev=async()=>{const t=await post('/login',{id,pw:'test12345'});const c=await L.ctx();const tok=t.tok||t.token||t.t;await c.addInitScript(()=>{window.__ws=1});const p=await L.enter(c,a,'?gfx=0&snd=0&srv=ws://127.0.0.1:8790&srvtok='+tok);const er=[];p.on('pageerror',e=>er.push(e.message));p.er=er;return p};
const ev=(p,s)=>p.evaluate(s=>window.__ev(s),s),st=p=>ev(p,"JSON.stringify({own:!!SHARED.own,cls:P.cls,w:INV.eq.w,sh:INV.eq.sh,bag:INV.bag,lv:P.lv})");
const p=await dev();await p.waitForFunction(()=>window.__ev('!!SHARED.own'),null,{timeout:30000});
await p.evaluate(()=>{window.__t=[];new MutationObserver(()=>{const t=[...document.querySelectorAll('[id*=toast],[class*=toast]')].map(x=>x.textContent).join('|');if(t&&__t[__t.length-1]!==t)__t.push(t)}).observe(document.body,{childList:true,subtree:true,characterData:true})});
const T=()=>p.evaluate(()=>window.__t.splice(0));console.log('접속',await st(p));
await ev(p,"P.cls='mage';P.lv=39;P.gold=9e8");await L.sleep(1500);console.log('화면에서 직업을 별술사로 고친 뒤',await st(p));
await L.sleep(5000);await ev(p,"pickCls('elf')");await L.sleep(1500);console.log('전직',await st(p),JSON.stringify(await T()));
await ev(p,"pickCls('mage')");await ev(p,"SHARED.trade({op:'job',c:'mage'}).then(r=>window.__r=JSON.stringify(r))");await L.sleep(1500);console.log('다시',await st(p),await p.evaluate(()=>window.__r));
await p.reload();await L.ready(p);await p.waitForFunction(()=>window.__ev('!!SHARED.own'),null,{timeout:30000});console.log('새로고침 뒤',await st(p));console.log('화면 오류',p.er.length,p.er.slice(0,3));
await L.down();process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
