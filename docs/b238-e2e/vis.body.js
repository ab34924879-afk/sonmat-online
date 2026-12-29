const F='http://127.0.0.1:8080/v1/projects/sonmat-heal/databases/(default)/documents/',OW={Authorization:'Bearer owner','Content-Type':'application/json'},RT='http://127.0.0.1:8107/rtdb/';
const W0=`http://127.0.0.1:${PORT}/index.html?intro3=0&gfx=0&drsmin=1`,slot=(nm,cls,o={})=>({nm,cls,clsLv:10,lv:28,xp:0,hp:60,mp:300,gold:5,pot:0,pot0:0,learn:['sk:heal','sk:heal2','sk:star','sk:ml1','j2:ml'],hpA:Array(27).fill(7),hpF:28,gender:'m',inv:{bag:[],eq:{w:cls=='mage'?'st_star+3':cls=='elf'?null:'w_knight+3'}},wv:4,hotV2:1,hld:{},pos:{x:140,y:142},...o});
const save=(u,id,s)=>fetch(F+'saves/'+u,{method:'PATCH',headers:OW,body:JSON.stringify({fields:{data:{stringValue:JSON.stringify({v:2,slots:[s,null,null]})},id:{stringValue:id},t:{integerValue:String(Date.now())}}})}).then(async r=>{if(!r.ok)throw Error(await r.text())});
const acc=async(p,id,s)=>{const x=await p.evaluate(async([id,w])=>{const m=__qa('CLOUD.mail')(id),r=await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:m,password:__qa('CLOUD.pwx')(w),returnSecureToken:true})});return r.json()},[id,'heal-test-1']);if(!x.localId)throw Error(JSON.stringify(x));await save(x.localId,id,s);return x.localId};
const sv=async u=>{const j=await fetch(F+'saves/'+u,{headers:OW,cache:'no-store'}).then(r=>r.json()),s=JSON.parse(j.fields.data.stringValue).slots[0];return{hp:s.hp,mp:s.mp,hld:Object.keys(s.hld||{}),lv:s.lv}};
const boxOf=u=>fetch(RT+`heal/yeomyeong/${u}.json`,{headers:{Authorization:'Bearer owner'}}).then(r=>r.json()),box=async u=>Object.keys((await boxOf(u)||{}).m||{}).length;
const calls=async c=>JSON.parse(await fetch(`http://127.0.0.1:${PORT}/_calls?u=${ua}&c=${c?1:''}`).then(r=>r.text())).length,lose=n=>fetch(`http://127.0.0.1:${PORT}/_lose?n=${n}&u=${ua}`);
const T0=Date.now().toString(36).slice(-5),ID={a:'hlr'+T0,b:'tkr'+T0};
/* 화면을 작게 해서 느린 컴퓨터에서도 게임이 제 속도로 돌게 함. 몬스터와 자연 회복은 끔 */
const quiet=p=>q(p,"(()=>{regenTick=()=>{};mobs.length=0;hurt=typeof hurt=='function'?(()=>{}):hurt})()").catch(e=>say('quiet',String(e).slice(0,200)));
const go1=async(p,id)=>{await p.goto(W0);await enter(p,id,0);await p.setViewportSize({width:480,height:270});await quiet(p)};
const A=await tab('회복자'),B=await tab('받는이');await A.goto(W0);await B.goto(W0);for(const p of[A,B])await until(()=>p.evaluate(()=>!!window.__qa),20000,'게임 불러옴');const ua=await acc(A,ID.a,slot('치유자','mage')),ub=await acc(B,ID.b,slot('기사님','knight'));
await go1(A,ID.a);await go1(B,ID.b);await put(A,140,142);await put(B,141,142);await sees(A,ub);await sees(B,ua);

const hang=(n,silent)=>fetch(`http://127.0.0.1:${PORT}/_hang?u=${ub}&n=${n}&silent=${silent}`);
/* 상대가 움직이는 동안 내 화면에 상대의 새 위치가 오지 않는 가장 긴 시간 */
await q(A,"window.__mv=setInterval(()=>{P.x+=Math.sin(Date.now()/300)*.08},60)");
const gap=async ms=>{await q(B,`(()=>{window.__g={m:0,l:Date.now(),t:0,inv:0};window.__gi=setInterval(()=>{const r=NET.list().find(r=>r.uid=='${ua}'),n=Date.now();if(r&&r.v.t!==__g.t){__g.t=r.v.t;__g.l=n}__g.m=Math.max(__g.m,n-__g.l);if(!r)__g.inv+=50},50)})()`);await sleep(ms);return JSON.parse(await q(B,'clearInterval(__gi),JSON.stringify(__g)'))};
for(const[nm,n,si]of[['새 연결이 답 없이 멈춤',1,0],['연결은 살아 있는데 조용해짐',0,1]]){await sleep(2000);const g=gap(48000);await sleep(300);await hang(n,si);const r=await g;ok(nm,r.m<20000,`상대 위치가 멈춘 가장 긴 시간 ${(r.m/1000).toFixed(1)}초, 화면에서 사라진 시간 ${(r.inv/1000).toFixed(1)}초`)}
