// 실제 게임 화면이 저장한 기록을 그대로 옮겨 본다. 쓰기: SERVER=... GAME=게임 폴더 node realsave.js
const L=require('../jobsrv/lib'),{plan,SV}=require('./move'),migrate=require(SV+'/migrate.js');
(async()=>{await L.up();const a=await L.account(L.hero({lv:10,cls:'squire'})),c=await L.ctx(),p=await L.enter(c,a,'?gfx=0&snd=0'),ev=s=>p.evaluate(s=>window.__ev(s),s);
 for(const[n,s]of[['보통',''],['스킬을 쓴 직후',"P.cds.s1=5;"],['창고에 금화를 맡김',"P.gold-=100;P.bank=(P.bank||0)+100;"]]){await ev(s+'save();CLOUD.push(false,true)');await L.sleep(1500);const g=await a.get(),r=migrate(JSON.parse(JSON.stringify(g.s))),q=plan([{uid:'x',id:a.id,data:g.raw}],require('./hpreg').make());console.log(n,'| 서버의 migrate.js:',r.d?'옮김':'옮기지 않음 '+r.why,'| 연습 도구:',q.move.length?'옮김':'옮기지 않음 '+q.held[0].why)}
 await L.down();process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
