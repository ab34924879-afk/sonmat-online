/* 저장 기록 복구 연습 (가상 서버에서만). 실행:
   npx firebase emulators:exec --only firestore --project demo-sonmat "node firebase/restore.drill.mjs" */
import{spawnSync}from'node:child_process';import path from'node:path';import fs from'node:fs';import os from'node:os';import{createRequire}from'node:module';
if(!process.env.FIRESTORE_EMULATOR_HOST)throw Error('가상 서버에서만 돌립니다');
const P=process.env.GCLOUD_PROJECT||'demo-sonmat';process.env.GCLOUD_PROJECT=P;const here=import.meta.dirname,req=createRequire(process.env.ADMIN_FROM||path.join(here,'..','functions','index.js'));
const{initializeApp}=req('firebase-admin/app'),{getFirestore}=req('firebase-admin/firestore');const app=initializeApp({projectId:P}),live=getFirestore(app),old=getFirestore(app,'restore-drill');
let n=0,ok=0;const T=(t,v,d)=>{n++;if(v)ok++;console.log(v?'ok  ':'NG  ',t,v?'':d)};
const out=fs.mkdtempSync(path.join(os.tmpdir(),'drill-')),run=(...a)=>{const r=spawnSync(process.execPath,[path.join(here,'restore_save.mjs'),'--from','restore-drill','--out',out,...a],{encoding:'utf8',env:process.env});return{c:r.status,t:r.stdout+r.stderr}};
const ch=(nm,lv,gold,bag)=>({nm,cls:'knight',lv,xp:100,gold,inv:{bag,eq:{w:'w_iron+3'}}}),box=(...s)=>JSON.stringify({v:2,slots:[s[0]||null,s[1]||null,s[2]||null]}),get=async(u,db=live)=>(await db.doc('saves/'+u).get()).data();
/* 어제의 백업: 200계정 */
const good=box(ch('리온',30,50000,['a_plate+3','h_leather']),ch('새봄',12,900,[]));
{const w=old.batch();for(let i=0;i<198;i++)w.set(old.doc('saves/f'+i),{data:box(ch('용사'+i,1+i%39,i*10,[])),id:'f'+i,t:1});w.set(old.doc('saves/uA'),{data:good,id:'alice',t:1});w.set(old.doc('saves/uGone'),{data:good,id:'gone',t:1});await w.commit()}
/* 오늘: alice의 1번 캐릭터가 망가졌고 2번은 그 뒤 더 자랐다. gone은 탈퇴 */
const hurt=box(ch('리온',1,0,[]),ch('새봄',14,1500,['p_cloth']));
{const w=live.batch();for(let i=0;i<198;i++)w.set(live.doc('saves/f'+i),{data:box(ch('용사'+i,1+i%39,i*10+5,[])),id:'f'+i,t:2});w.set(live.doc('saves/uA'),{data:hurt,id:'alice',t:2});await w.commit()}
let r=run('--check');T('개수 견주기',r.c===0&&r.t.includes('지금 199개, 백업 200개, 백업에만 있음 1개, 지금에만 있음 0개, 백업에서 읽을 수 없는 기록 0개'),r.t);
r=run('--id','alice','--slot','1');T('미리 보기는 아무것도 쓰지 않음',r.c===0&&(await get('uA')).data===hurt,r.t);
const rest=`http://${process.env.FIRESTORE_EMULATOR_HOST}/v1/projects/${P}/databases/(default)/documents/saves/uA`,H={Authorization:'Bearer owner','Content-Type':'application/json'},seen=(await(await fetch(rest,{headers:H})).json()).updateTime;
r=run('--id','alice','--slot','1','--apply');let d=await get('uA'),s=JSON.parse(d.data).slots;
T('1번만 어제로 돌아가고 2번은 오늘 그대로',r.c===0&&s[0].lv===30&&s[0].gold===50000&&s[0].inv.bag.length===2&&s[1].lv===14&&s[1].gold===1500,r.t);
T('바꾸기 전 기록이 파일로 남음',fs.readdirSync(out).some(f=>JSON.parse(fs.readFileSync(path.join(out,f))).data===hurt));
/* 켜 둔 게임이 옛 기록을 덮어쓰려 할 때 (게임과 같은 조건부 저장) */
const late=await fetch(rest+'?currentDocument.updateTime='+encodeURIComponent(seen),{method:'PATCH',headers:H,body:JSON.stringify({fields:{data:{stringValue:hurt},id:{stringValue:'alice'},t:{integerValue:'3'}}})});
T('켜 둔 게임의 옛 기록이 복구를 덮어쓰지 못함',!late.ok&&JSON.parse((await get('uA')).data).slots[0].lv===30,late.status);
r=run('--id','alice','--apply');T('계정 전체 복구',r.c===0&&(await get('uA')).data===good,r.t);
r=run('--id','gone','--apply');T('탈퇴한 계정은 되살리지 않음',r.c!==0&&!(await get('uGone')),r.t);
await live.doc('saves/uNew').set({data:hurt,id:'gone',t:4});r=run('--id','gone','--apply');T('같은 아이디로 새로 가입한 계정은 건드리지 않음',r.c!==0&&(await get('uNew')).data===hurt,r.t);
r=run('--id','nobody','--apply');T('백업에 없는 아이디는 멈춤',r.c!==0,r.t);
T('다른 계정 198개는 그대로',(await Promise.all([...Array(198).keys()].map(i=>get('f'+i)))).every((v,i)=>JSON.parse(v.data).slots[0].gold===i*10+5));
fs.rmSync(out,{recursive:true});console.log(ok+'/'+n);process.exit(ok==n?0:1);
