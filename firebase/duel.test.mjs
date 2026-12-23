// 결투장 심판 함수 시험 (B-062). 가상 서버에서 두 계정이 실제로 신청하고 싸우고, 조작한 요청이 막히는지 본다.
// 실행: npx firebase emulators:exec --only firestore,auth,functions,database --project sonmat-online "node firebase/duel.test.mjs"
const AU='http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts',FS='http://127.0.0.1:8080/v1/projects/sonmat-online/databases/(default)/documents',
  DB='http://127.0.0.1:9000',NS='ns=sonmat-online-default-rtdb',FN='http://127.0.0.1:5001/sonmat-online/asia-southeast1/duel';
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),J={'Content-Type':'application/json'};
let pass=0,fail=0;const ok=(n,c,x)=>{c?pass++:fail++;console.log(c?'ok  ':'FAIL',n,c?'':JSON.stringify(x))};
async function user(id,cls,w){const j=await(await fetch(AU+':signUp?key=x',{method:'POST',headers:J,body:JSON.stringify({email:id+'@sonmat-online.game',password:'sm#pass1',returnSecureToken:true})})).json();
  const u={id,uid:j.localId,tok:j.idToken,x:316.6,y:324.3},H={...J,Authorization:'Bearer '+u.tok};
  const slot={nm:id,cls,clsLv:10,lv:28,xp:0,hp:300,mp:100,gold:100,learn:['sk:whirl','sk:dawn','sk:fire','sk:heal'],hpA:Array(27).fill(12),hpF:28,inv:{bag:[],eq:{w:w+'+5',a:null}},wv:4};
  u.save=async o=>{const r=await fetch(`${FS}/saves/${u.uid}?updateMask.fieldPaths=data&updateMask.fieldPaths=id&updateMask.fieldPaths=t`,{method:'PATCH',headers:H,body:JSON.stringify({fields:{data:{stringValue:JSON.stringify({v:2,slots:[{...slot,...o},null,null]})},id:{stringValue:id},t:{integerValue:String(Date.now())}}})});if(!r.ok)throw new Error(await r.text())};
  u.db=async(m,p,b)=>{const r=await fetch(`${DB}/${p}.json?${NS}&auth=${u.tok}`,{method:m,headers:J,body:b===undefined?undefined:JSON.stringify(b)});return{st:r.status,v:await r.json().catch(()=>null)}};
  u.at=(x,y)=>{u.x=x;u.y=y;return u.db('PUT','pres/yeomyeong/L0/'+u.uid,{n:id,pa:'',h:100,c:cls,j:'',g:'m',l:28,eq:{},x,y,fx:1,fy:0,a:'',ak:0,t:Date.now()})};
  u.go=async(a,m={})=>{const r=await fetch(FN,{method:'POST',headers:H,body:JSON.stringify({data:{a,srv:'yeomyeong',...m}})});const t=await r.json().catch(()=>({}));return t.result||{ok:false,why:'http'+r.status}};
  await u.save();return u}
const tag=Date.now().toString(36),A=await user('dka'+tag,'knight','w_knight'),B=await user('dkb'+tag,'knight','w_knight'),C=await user('dkc'+tag,'knight','w_knight');
const now=async()=>(await A.db('GET','duel/yeomyeong/now')).v,both=()=>Promise.all([A.at(A.x,A.y),B.at(B.x,B.y)]);
let r;
r=await fetch(FN,{method:'POST',headers:J,body:'{"data":{"a":"ask","srv":"yeomyeong"}}'});ok('로그인하지 않으면 거절',r.status==401,r.status);
await A.at(300,300);await B.at(317,324);r=await A.go('ask',{to:B.uid,slot:0});ok('결투장 밖에서 신청하면 거절',r.why=='place',r);
await A.at(316.2,324.6);r=await A.go('ask',{to:A.uid,slot:0});ok('자기에게 신청하면 거절',r.why=='bad',r);
r=await A.go('ask',{to:B.uid,slot:0});ok('결투장 안에서 신청',r.ok,r);
r=await B.db('GET','duel/yeomyeong/ask/'+B.uid);ok('받은 사람이 신청을 읽음',r.v&&r.v.u==A.uid&&r.v.l==28,r);
r=await C.db('GET','duel/yeomyeong/ask/'+B.uid);ok('다른 사람은 못 읽음',r.st==401,r);
await C.at(316,324);r=await C.go('ask',{to:B.uid,slot:0});ok('답하는 중에는 다른 신청을 막음',r.why=='asked',r);
r=await C.go('yes',{from:A.uid,slot:0});ok('남의 신청을 대신 수락하면 거절',r.why=='gone',r);
r=await B.go('no');ok('거절',r.ok,r);r=await A.db('GET','duel/yeomyeong/ask/'+A.uid);ok('신청한 사람에게 거절이 감',r.v&&r.v.no==1,r);
await A.go('ask',{to:B.uid,slot:0});r=await B.go('yes',{from:A.uid,slot:0});ok('수락하면 결투가 생김',r.ok&&r.id,r);const id=r.id;
let d=await now();ok('두 사람 HP가 가득 찬 채 시작',d.st=='fight'&&d.a.hp==d.a.mx&&d.b.hp==d.b.mx&&d.a.mx>200,d);
for(const u of[A,C])for(const[p,v]of[['now/b/hp',1],['now',null],['now/res',{w:'a'}]]){r=await u.db('PUT','duel/yeomyeong/'+p,v);ok(`${u===A?'결투자':'구경꾼'}가 ${p}를 직접 고치면 거절`,r.st==401,r)}
r=await A.db('GET','duelp/'+id);ok('능력치 재료는 못 읽음',r.st==401,r);r=await A.db('PUT','duelx/'+A.uid,null);ok('제한 기록은 못 지움',r.st==401,r);
r=await A.go('hit',{id,k:'atk'});ok('카운트다운 중 공격은 거절',r.why=='wait',r);
r=await C.go('hit',{id,k:'atk'});ok('구경꾼의 공격은 거절',r.why=='bad',r);
await sleep(Math.max(0,d.t0-Date.now())+150);await both();
r=await A.go('hit',{id,k:'atk',d:9999,dmg:9999});d=await now();ok('공격이 들어가고 피해는 서버가 정함',r.ok&&d.b.hp>=d.b.mx-80,[r,d.b]);
r=await A.go('hit',{id,k:'atk'});ok('쉬지 않고 때리면 거절',r.why=='fast',r);
r=await A.go('hit',{id,k:'fire'});ok('다른 직업 기술은 거절',r.why=='skill',r);r=await A.go('hit',{id,k:'nuke'});ok('없는 기술은 거절',!r.ok,r);
await sleep(1100);await B.at(319.6,321.3);await A.at(313.6,327.3);r=await A.go('hit',{id,k:'atk'});ok('멀리서 때리면 거절',r.why=='far',r);
await A.at(316.2,324.6);await B.at(317,324);
let n=0,hits=0;for(;n<90;n++){const q=await Promise.all([A.go('hit',{id,k:'atk'}),B.go('hit',{id,k:'atk'})]);hits+=q.filter(x=>x.ok).length;d=await now();if(d.st=='done')break;await both();await sleep(960)}
ok('HP가 0이 되면 끝남',d.st=='done'&&d.res.why=='hp'&&d[d.res.w=='a'?'b':'a'].hp==0,d.res);console.log('     때린 횟수',hits,'걸린 시간',((d.res.t-d.t0)/1000).toFixed(1)+'초');
r=await A.go('hit',{id,k:'atk'});ok('끝난 뒤 공격은 거절',!r.ok,r);r=await A.db('GET','duelp/'+id);ok('끝나도 재료는 못 읽음',r.st==401,r);
async function start(){await both();const q=await A.go('ask',{to:B.uid,slot:0});if(!q.ok)return q;const y=await B.go('yes',{from:A.uid,slot:0});if(y.ok){const d=await now();await sleep(Math.max(0,d.t0-Date.now())+100);await both()}return y}
r=await start();ok('바로 다시 결투',r.ok,r);await B.at(325.1,332.9);await sleep(200);await A.at(A.x,A.y);await A.go('check',{id:r.id});await sleep(1200);await B.at(325.1,332.9);await A.go('check',{id:r.id});d=await now();
ok('밖으로 나가면 짐',d.st=='done'&&d.res.why=='out'&&d.res.w=='a',d);
B.x=317;B.y=324;
for(let i=1;i<=3;i++){r=await start();ok(`끊김 시험 ${i}번째 시작`,r.ok,r);if(!r.ok)break;await A.db('DELETE','pres/yeomyeong/L0/'+A.uid);const t=Date.now();while(Date.now()-t<16000){await B.at(317,324);await B.go('check',{id:r.id});d=await now();if(d.st=='done')break;await sleep(900)}ok('돌아오지 않으면 무효',d.st=='done'&&d.res.why=='cut'&&!d.res.w,d.res)}
await sleep(500);await both();r=await A.go('ask',{to:B.uid,slot:0});ok('하루 3번 끊기면 10분 신청 제한',r.why=='ban'&&r.until-Date.now()>5e5,r);
r=await B.go('ask',{to:A.uid,slot:0});ok('상대방은 제한되지 않음',r.ok,r);
// 두 사람이 모두 떠난 판은 다음 신청이 정리한다
await A.at(316.2,324.6);r=await A.go('yes',{from:B.uid,slot:0});ok('제한돼도 받은 결투는 할 수 있음',r.ok,r);await C.at(316,324);await fetch(`${DB}/pres/yeomyeong/L0.json?${NS}`,{method:'PATCH',headers:{...J,Authorization:'Bearer owner'},body:JSON.stringify({[A.uid]:null,[B.uid]:null})});
const D2=await user('dkd'+tag,'elf','w_elf');await D2.at(317,324);r=await C.go('ask',{to:D2.uid,slot:0});ok('진행 중에는 다른 사람이 신청할 수 없음',r.why=='busy',r);
for(let i=0;i<12;i++){await sleep(2000);await C.at(316,324);await D2.at(317,324);r=await C.go('ask',{to:D2.uid,slot:0});if(r.ok)break}ok('떠난 판이 비켜 주고 신청됨',r.ok,r);
console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);
