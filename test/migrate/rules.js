// 규칙 시험: 가상 Firestore와 Realtime Database에 규칙 파일을 넣고 고친 게임처럼 직접 두드린다
// 쓰기: node rules.js [firestore 규칙] [realtime 규칙]   (운영에서 복사한 규칙을 넣으면 그 규칙으로 시험)
const fs=require('fs'),path=require('path'),PJ='demo-sonmat',FSB=`http://127.0.0.1:8080/v1/projects/${PJ}/databases/(default)/documents/`,DB='http://127.0.0.1:9000/',NS='?ns=demo-sonmat-default-rtdb',AU='http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:';
const R=f=>fs.readFileSync(f,'utf8'),here=f=>path.join(__dirname,f),F1=process.argv[2]||here('../../firebase/firestore.rules'),F2=process.argv[3]||here('../../firebase/database.rules.json');
const J=async(u,o={})=>{const r=await fetch(u,o);return{st:r.status,j:await r.json().catch(()=>null)}};
const setFs=async f=>{const r=await J(`http://127.0.0.1:8080/emulator/v1/projects/${PJ}:securityRules`,{method:'PUT',body:JSON.stringify({rules:{files:[{name:'firestore.rules',content:R(f)}]}})});if(r.st!==200||r.j&&r.j.issues)throw new Error('규칙을 넣지 못함 '+JSON.stringify(r))};
const setDb=async f=>{const r=await J(DB+'.settings/rules.json'+NS,{method:'PUT',headers:{authorization:'Bearer owner'},body:R(f)});if(r.st!==200)throw new Error('규칙을 넣지 못함 '+JSON.stringify(r))};
let n=0;const run=Date.now().toString(36);
const user=async id=>{const r=await J(AU+'signUp?key=x',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:id+'@sonmat-online.game',password:'sm#test1234',returnSecureToken:true})});if(r.j.idToken)return{id,uid:r.j.localId,tok:r.j.idToken};const q=await J(AU+'signInWithPassword?key=x',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:id+'@sonmat-online.game',password:'sm#test1234',returnSecureToken:true})});if(!q.j.idToken)throw new Error(JSON.stringify(q));return{id,uid:q.j.localId,tok:q.j.idToken}};
const H=JSON.parse(R(here('../jobsrv/hero.json'))),box=h=>JSON.stringify({v:2,slots:[h,null,null]}),K={...H,cls:'knight',clsLv:10};
const put=(uid,by,id,h,x={})=>J(FSB+'saves/'+uid,{method:'PATCH',headers:{'content-type':'application/json',...(by?{authorization:'Bearer '+(by.tok||by)}:{})},body:JSON.stringify({fields:{data:{stringValue:typeof h==='string'?h:box(h)},id:{stringValue:id},t:{integerValue:'1'},...x}})}).then(r=>r.st);
const read=(uid,by)=>J(FSB+'saves/'+uid,{headers:by?{authorization:'Bearer '+by.tok}:{}}).then(r=>r.st),data=async uid=>JSON.parse((await J(FSB+'saves/'+uid,{headers:{authorization:'Bearer owner'}})).j.fields.data.stringValue).slots[0];
module.exports={setFs,setDb,user,put,read,data,J,FSB,PJ,box,H};
if(require.main===module)(async()=>{await setFs(F1);await setDb(F2);const a=await user('ra'+run),b=await user('rb'+run),gm=await user('peaceofage'),rc=await user('rc.ra'+run+'.abc');
 const row=(n,st,want)=>console.log((st===200?'받아짐':'거절 '+st).padEnd(8),want===undefined?'':(st===200)===want?'  ':'!!',n);
 const fsRows=async lock=>{const ok=!lock;for(const u of[a,b])if((await put(u.uid,'owner',u.id,K))!==200)throw new Error('준비');
  row('남의 캐릭터 읽기',await read(a.uid,b),false);row('로그인 없이 읽기',await read(a.uid),false);row('남의 캐릭터에 저장',await put(a.uid,b,b.id,K),false);row('남의 아이디를 적어 남의 캐릭터에 저장',await put(a.uid,b,a.id,K),false);row('로그인 없이 저장',await put(a.uid,null,a.id,K),false);
  row('내 캐릭터 정상 저장',await put(a.uid,a,a.id,{...K,gold:501}),ok);
  for(const[n,h]of[['직업을 견습으로',{...K,cls:'squire'}],['직업을 별술사로',{...K,cls:'mage'}],['레벨 39로',{...K,lv:39}],['금화 9억으로',{...K,gold:9e8}]])row('내 캐릭터 '+n,await put(a.uid,a,a.id,h),ok);
  const nu=await user('rn'+run+(lock?'l':''));row('새 계정의 첫 저장',await put(nu.uid,nu,nu.id,K),ok);row('rc.로 시작한다고 속여 내 캐릭터 저장',await put(a.uid,a,'rc.x',K),false);
  row('GM 도구로 고치기',await put(a.uid,gm,a.id,K,{gm:{booleanValue:true}}),ok);row('비밀번호 복구 문서 저장',await put(rc.uid,rc,rc.id,'{"sealed":1}'),true);row('내 캐릭터 읽기',await read(a.uid,a),true);
  row('내 캐릭터 지우기',(await J(FSB+'saves/'+a.uid,{method:'DELETE',headers:{authorization:'Bearer '+a.tok}})).st,false);
  // 한 묶음 저장과 변환으로 돌아가는 길
  const nm=`projects/${PJ}/databases/(default)/documents/saves/${a.uid}`,cm=w=>J(FSB.replace(/documents\/$/,'documents:commit'),{method:'POST',headers:{authorization:'Bearer '+a.tok,'content-type':'application/json'},body:JSON.stringify({writes:w})}).then(r=>r.st),fld={data:{stringValue:box(K)},id:{stringValue:a.id},t:{integerValue:'2'}};
  row('묶음 저장 길로 저장',await cm([{update:{name:nm,fields:fld}}]),ok);row('한 칸만 바꾸는 길로 data 저장',await cm([{update:{name:nm,fields:{data:fld.data}},updateMask:{fieldPaths:['data']}}]),ok);row('지우기 묶음',await cm([{delete:nm}]),false)};
 console.log('\n[Firestore] '+path.basename(F1));await fsRows(/lock/.test(F1));
 if(!process.argv[2]){console.log('\n[Firestore] 이전용 잠금 규칙 초안');await setFs(here('firestore.lock.rules'));await fsRows(true);await setFs(F1)}
 console.log('\n[Realtime Database] '+path.basename(F2));const w=(p,by,v,m='PUT')=>J(DB+p+'.json'+NS+(by?'&auth='+by.tok:''),{method:m,body:JSON.stringify(v)}).then(r=>r.st),g=(p,by)=>J(DB+p+'.json'+NS+(by?'&auth='+by.tok:'')).then(r=>r.st),P='pres/yeomyeong/L0/',me={n:'가람',c:'knight',l:10,h:100,x:1,y:1,t:1};
 row('캐릭터 저장 길 saves/ 에 쓰기',await w('saves/'+a.uid,a,box(K)),false);row('아무 길에나 쓰기',await w('chars/'+a.uid,a,{lv:39}),false);row('전체 읽기',await g('',a),false);row('로그인 없이 접속 정보 읽기',await g(P.slice(0,-1)),false);
 row('남의 접속 정보 고치기',await w(P+a.uid,b,me),false);row('내 접속 정보 쓰기',await w(P+a.uid,a,me),true);row('내 접속 정보에 거짓 레벨 99와 거짓 직업',await w(P+a.uid,a,{...me,l:99,c:'mage'}));row('내 접속 정보에 가방이나 금화 묶음 끼우기',await w(P+a.uid,a,{...me,inv:{bag:['w_iron']}}),false);
 row('남의 접속자 수 표시 고치기',await w('online/yeomyeong/'+a.uid,b,1),false);row('결투 판 고치기',await w('duel/yeomyeong/now',a,{id:'x'}),false);process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
