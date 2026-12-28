// 고친 게임이 규칙을 직접 두드렸을 때: 가상 Firebase + 저장소의 실제 규칙 파일. 화면은 쓰지 않는다
const L=require('./lib'),fs=require('fs');const H=JSON.parse(fs.readFileSync(__dirname+'/hero.json'));
const PJ='demo-sonmat',FS=`http://127.0.0.1:${process.env.FSP||8080}/v1/projects/${PJ}/databases/(default)/documents/`,AU=`http://127.0.0.1:${process.env.AUP||9099}/identitytoolkit.googleapis.com/v1/accounts:`,TK=`http://127.0.0.1:${process.env.AUP||9099}/securetoken.googleapis.com/v1/token?key=x`;
const J=async(u,o)=>{const r=await fetch(u,o);return{st:r.status,j:await r.json().catch(()=>null)}},post=(u,b)=>J(u,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)});
const K=JSON.parse(JSON.stringify(H));K.cls='knight';K.clsLv=10;
const box=h=>JSON.stringify({...h,v:2,slots:[h,null,null]}),mod=f=>{const h=JSON.parse(JSON.stringify(K));f(h);return h},cas=g=>'?currentDocument.updateTime='+encodeURIComponent(g.ut);
const row=(n,st,why)=>console.log((st===200?'받아짐(못 막음)':'거절('+st+')').padEnd(14),n,why||'');
(async()=>{const a=await L.account(K);const back=()=>a.put(box(K));
 const tries={'견습으로 되돌리기':h=>{h.cls='squire';h.clsLv=0},'별술사로 바꾸기':h=>{h.cls='mage'},'전직 무기 한 자루 더':h=>{h.inv.bag.push('bw_hunt','st_oak')},'레벨 39':h=>{h.lv=39},'금화 9억':h=>{h.gold=9e8}};
 for(const[n,f]of Object.entries(tries)){await back();const g=await a.get(),r=await a.put(box(mod(f)),cas(g)),now=await a.get();row(n+' (정상 저장 조건으로)',r.st,JSON.stringify([now.s.cls,now.s.lv,now.s.gold,now.s.inv.bag.length]))}
 await back();const old=await a.get();await a.put(box(mod(h=>{h.gold=777})));let r=await a.put(box(mod(h=>{h.cls='squire'})),cas(old));row('다른 기기가 저장한 뒤, 옛 기록을 보고 저장 (조건 붙임)',r.st,(await a.get()).s.cls);
 r=await a.put(box(mod(h=>{h.cls='squire'})));row('같은 저장을 조건 없이 보냄',r.st,(await a.get()).s.cls);
 // 오래된 로그인: 다른 곳에서 새로 로그인한 뒤 옛 표로
 await back();const li=()=>post(AU+'signInWithPassword?key=x',{email:a.id+'@sonmat-online.game',password:'sm#'+a.pw,returnSecureToken:true});const one=await li(),two=await li();if(!one.j.refreshToken||!two.j.idToken)throw new Error(JSON.stringify(one));
 a.tok=one.j.idToken;r=await a.put(box(mod(h=>{h.cls='elf'})));row('새 로그인 뒤 옛 로그인 표로 저장',r.st);
 const rf=await J(TK,{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token='+one.j.refreshToken});row('새 로그인 뒤 옛 로그인을 다시 연장',rf.st);a.tok=two.j.idToken;await back();
 // 규칙이 막아야 하는 것
 const b=await L.account(H),w=(uid,tok,fields)=>J(FS+'saves/'+uid,{method:'PATCH',headers:{'content-type':'application/json',...(tok?{authorization:'Bearer '+tok}:{})},body:JSON.stringify({fields})}),F=(id,x)=>({data:{stringValue:box(H)},id:{stringValue:id},t:{integerValue:'1'},...x});
 row('남의 캐릭터에 저장',(await w(a.uid,b.tok,F(a.id))).st);row('로그인 없이 저장',(await w(a.uid,'',F(a.id))).st);row('남의 아이디로 표시해 저장',(await w(b.uid,b.tok,F(a.id))).st);row('운영자 표시(gm)를 붙여 저장',(await w(b.uid,b.tok,F(b.id,{gm:{booleanValue:true}}))).st);
 const T=a.tok.split('.');T[1]=Buffer.from(JSON.stringify({...JSON.parse(Buffer.from(T[1],'base64url')),exp:1})).toString('base64url');{const x=(await w(a.uid,T.join('.'),F(a.id))).st;console.log('판단 불가('+x+')'.padEnd(6),'기한이 지난 로그인 표로 저장: 가상 서버는 표의 서명과 기한을 보지 않음')}
 row('남의 캐릭터 읽기',(await J(FS+'saves/'+a.uid,{headers:{authorization:'Bearer '+b.tok}})).st);row('내 캐릭터 지우기',(await J(FS+'saves/'+a.uid,{method:'DELETE',headers:{authorization:'Bearer '+a.tok}})).st)
})().catch(e=>{console.error(e);process.exit(1)});
