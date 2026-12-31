// 8차 사전 검토 2번과 3번: 증거가 사라졌거나 완료 표시만 남았을 때 숙련을 두 번 세거나 끝났다고 하지 않는지. 가상 Firestore + 실제 숙련 2판 함수
// 쓰기: SERVER=... ADMIN=... FN2=2판이 든 functions 폴더 [OLD=1: 고치기 전 도구의 결과를 볼 때 이름만 표시] node r8/twice.js
process.env.FIRESTORE_EMULATOR_HOST='127.0.0.1:8080';
const fs=require('fs'),path=require('path'),{spawnSync}=require('child_process'),K=require('../r5/kit'),{T,J,hero,SV}=K,R=require('../rules'),{dump}=require('../dump'),FENCE=require('../fence'),MS=require('../mastery'),Store=require(SV+'/store.js');
const NM=path.resolve(process.env.ADMIN)+'/firebase-admin/lib/',FN=path.resolve(process.env.FN2),X=require(FN+'/masterycall'),M=require(FN+'/mastery');require(NM+'app').initializeApp({projectId:R.PJ});const db=require(NM+'firestore').getFirestore(),OW={authorization:'Bearer owner','content-type':'application/json'},dir=K.tmp('r8two-'),all=()=>dump(R.FSB,OW);
const cli=(f,a)=>{const p=spawnSync(process.execPath,['--no-warnings',path.join(__dirname,'..',f),...a],{env:process.env,encoding:'utf8'});let o={};try{o=JSON.parse(p.stdout)}catch(e){}return{status:p.status,o,err:p.stderr.trim()}};let no=0;
/* 기준 10. 같은 접속이 양쪽에서 똑같이 13까지 감. now: 기존 쪽을 고치는 일(되돌리기 전), after: 되돌린 뒤 고치는 일. 돌려주는 것: 마지막 실행의 결과와 단검 처치 수 */
async function play({both=[13,0,0,0,0],news=[13,0,0,0,0],now,after}={}){const n=no++,F=f=>path.join(dir,n+f),u='t'+n,h=hero({nm:'손님'+n,lv:25,cls:'knight',cn:M.mint()}),sid='phone'+(5e6+n),c=db.doc(`mastery/${u}/chars/${h.cn}`),run=c.collection('runs').doc(sid),add=x=>({op:'add',slot:0,cn:h.cn,sid,ep:0,c:x}),must=r=>{if(!r.ok||r.left)throw new Error(J(r))};
 await R.J(`http://127.0.0.1:8080/emulator/v1/projects/${R.PJ}/databases/(default)/documents`,{method:'DELETE'});await db.doc('saves/'+u).set({data:J({...h,v:2,slots:[h,null,null]}),id:u,t:1,b:2});must(await X.run(db,u,add([10,0,0,0,0])));
 const s=await all();fs.writeFileSync(F('s'),J(s));cli('hpreg.js',['new',F('reg')]);const m=cli('move.js',[F('s'),F('n.db'),F('q'),F('reg')]);if(m.status!==0)throw new Error(m.err);FENCE.set(F('n.db'),'open',F('book'));const st=new Store(F('n.db'));if(news)must(require('./host')(st,M)(u,add(news)));st.close();FENCE.set(F('n.db'),'closed',F('book'));
 if(both)must(await X.run(db,u,add(both)));if(now)await now({c,run,u,h});const go=()=>cli('back.js',[F('s'),F('n.db'),F('reg'),F('book')]);let r=go();const first=r;if(after){if(r.o.상태!=='완료')throw new Error('처음부터 완료가 아님 '+J(r));await after({c,run,u,h});r=go()}const d=(await c.get()).data();return{first:first.o.상태,상태:r.o.상태||r.err,k:d?d.k[0]:null,왜:(r.o.숙련&&r.o.숙련.남은것||[]).map(x=>x.why),again:r.o.숙련&&r.o.숙련.이미됨}}
const held=(r,k)=>r.상태==='미완료'&&r.왜.length===1&&r.k===k;
(async()=>{let r=await play();T('기준 10, 같은 접속이 양쪽에서 13까지: 되돌린 뒤 13',r.상태==='완료'&&r.k===13,r);
 r=await play({both:[17,0,0,0,0]});T('기존 쪽이 더 나아감(17): 되돌린 뒤 17',r.상태==='완료'&&r.k===17,r);
 r=await play({now:async x=>{await x.run.delete()}});T('양쪽이 13인데 기존 쪽 접속 기록만 사라짐: 16으로 더하지 않고 멈춤',held(r,13),r);
 r=await play({now:async x=>{await x.run.set({ep:1,c:[10,0,0,0,0],at:1})}});T('접속 기록만 옛것(10)으로 되돌아감: 멈춤',held(r,13),r);
 r=await play({now:async x=>{await x.run.set({ep:1,c:[7,0,0,0,0],at:1})}});T('접속 기록이 기준보다 줄어듦: 멈춤',held(r,13),r);
 r=await play({both:null,now:async x=>{await x.c.update({k:[13,0,0,0,0]})}});T('기존 쪽의 처치만 늘고 접속 기록이 없음: 멈춤',held(r,13),r);
 r=await play({both:null,now:async x=>{await x.run.delete()}});T('기존 쪽은 그대로인데 접속 기록이 사라짐: 같은 기기가 다시 보내면 두 번 세이므로 멈춤',held(r,10),r);
 r=await play({now:async x=>{await x.c.collection('runs').doc('phoneother1').set({ep:1,c:[5,0,0,0,0],at:1})}});T('처치에 들어가지 않은 다른 접속 기록이 있음: 멈춤',held(r,13),r);
 r=await play({after:async()=>{}});T('되돌린 뒤 한 번 더: 이미 됨이고 완료',r.상태==='완료'&&r.again===1&&r.k===13,r);
 r=await play({after:async x=>{const q=await X.run(db,x.u,{op:'add',slot:0,cn:x.h.cn,sid:'phonelater1',ep:0,c:[4,0,0,0,0]});if(!q.ok)throw new Error(J(q))}});T('되돌린 뒤 이어서 사냥한 것은 정상: 완료',r.상태==='완료'&&r.k===17,r);
 for(const[n,f,k]of[['숙련 문서가 지워짐',x=>x.c.delete(),null],['차수가 바뀜',x=>x.c.update({ep:2}),13],['처치가 줄어듦',x=>x.c.update({k:[11,0,0,0,0]}),11],['처치가 기록 없이 늘어남',x=>x.c.update({k:[19,0,0,0,0]}),19],['접속 기록이 지워짐',x=>x.run.delete(),13],['이름이 다름',x=>x.c.update({nm:'남'}),13]]){r=await play({after:f});T('완료 표시는 있는데 '+n+': 완료라고 하지 않고, 고쳐 쓰지도 않음',held(r,k),r)}
 {const p={add:[3,0,0,0,0],was:{ep:1,nm:'가',k:[10,0,0,0,0]},now:{ep:1,nm:'가',k:[13,0,0,0,0]},r0:[],runs:[]};T('완료 표시의 내용이 이번 것과 다름: 끝났다고 보지 않음',!!MS.done2&&!!MS.done2(p,{ep:1,c:[2,0,0,0,0]},{ep:1,nm:'가',k:[12,0,0,0,0]},new Map()))}
 fs.rmSync(dir,{recursive:true,force:true});K.done()})().catch(e=>{console.error(e);process.exit(1)});
