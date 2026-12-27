// 저장을 잠근 뒤에도 옛 판의 게임이 켜져 있으면: 실제 게임 화면 + 가상 Firebase
// 쓰기: GAME=옛 판 폴더 node oldclient.js   (test/migrate/rules.js 처럼 가상 서버를 먼저 켠다)
const L=require('../jobsrv/lib'),R=require('./rules'),path=require('path');const H=R.H,Q='?gfx=0&snd=0';
(async()=>{await R.setFs(path.join(__dirname,'../../firebase/firestore.rules'));await L.up();const a=await L.account(H),c=await L.ctx(),p=await L.enter(c,a,Q),ev=s=>p.evaluate(s=>window.__ev(s),s),gold=async()=>{const g=await a.get();return[g.s.gold,g.ut]};
 console.log('판',await p.evaluate(()=>(document.documentElement.innerHTML.match(/빌드 ?(\d+)/)||[])[1]));
 await ev('P.gold+=77;save();CLOUD.push(false,true)');await L.sleep(2000);console.log('잠그기 전: 화면에서 77 얻음 → 서버 금화',(await gold())[0]);
 await R.setFs(path.join(__dirname,'firestore.lock.rules'));const at=await gold();c.net.log.length=0;
 await p.evaluate(()=>{window.__m=[];new MutationObserver(m=>{for(const x of m)for(const n of x.addedNodes){const t=(n.textContent||'').trim();if(/저장|서버|다른 기기|로그인/.test(t)&&t.length<120)__m.push(t)}}).observe(document.body,{childList:true,subtree:true,characterData:true})});
 await ev('P.gold+=1000;save()');await L.sleep(11000);const quiet=await p.evaluate(()=>window.__m.splice(0));
 await p.evaluate(()=>document.getElementById('escSave').click());await L.sleep(1500);const said=await p.evaluate(()=>window.__m.splice(0)),now=await gold();
 console.log('잠근 뒤: 화면 금화',await ev('P.gold'),'서버 금화',now[0],'서버 기록이 그대로',now[1]===at[1],'저장 시도',JSON.stringify(c.net.log.map(x=>x[0])));console.log(' 자동 저장이 거절됐을 때 유저에게 보인 말',JSON.stringify(quiet));console.log(' 저장 단추를 눌렀을 때',JSON.stringify(said));
 await p.evaluate(()=>sessionStorage.setItem('af-slot','0'));await p.reload();await L.ready(p);await L.sleep(3000);console.log('다시 열면: 화면 금화',await ev('P.gold'),'서버 금화',(await gold())[0],'서버 기록이 그대로',(await gold())[1]===at[1]);
 await R.setFs(path.join(__dirname,'../../firebase/firestore.rules'));await L.down();process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
