/* 백업에서 되살린 데이터베이스의 저장 기록을 지금 데이터베이스로 한 계정씩 옮긴다. 절차는 firebase/RESTORE.md.
   견주기:   node firebase/restore_save.mjs --from restore-1228 --check
   미리 보기: node firebase/restore_save.mjs --from restore-1228 --id 아이디 [--slot 1|2|3]
   실제 적용: 위 명령 끝에 --apply
   --apply가 없으면 아무것도 쓰지 않는다. 적용하면 지금 기록을 먼저 파일로 남긴다. 계정이 지금 없으면(탈퇴) 되살리지 않는다. */
import fs from 'node:fs';import path from 'node:path';import{createRequire}from'node:module';
const req=createRequire(process.env.ADMIN_FROM||path.join(import.meta.dirname,'..','functions','index.js'));
const{initializeApp}=req('firebase-admin/app'),{getFirestore}=req('firebase-admin/firestore');
const A=process.argv.slice(2),opt=n=>{const i=A.indexOf('--'+n);return i<0?null:A[i+1]},has=n=>A.includes('--'+n);
const from=opt('from'),id=opt('id'),slot=opt('slot')&&+opt('slot'),stop=m=>{console.error(m);process.exit(1)};
if(!from||from=='(default)')stop('--from 에 백업에서 되살린 데이터베이스 이름을 적으세요');
if(!id&&!has('check'))stop('--id 아이디 또는 --check 가 필요합니다');
if(has('slot')&&![1,2,3].includes(slot))stop('--slot 은 1, 2, 3 가운데 하나');
const app=initializeApp({projectId:process.env.GCLOUD_PROJECT||'sonmat-online'}),live=getFirestore(app),old=getFirestore(app,from);
const box=raw=>{try{const o=JSON.parse(raw);return Array.isArray(o.slots)?o:o.lv?{slots:[o,null,null]}:null}catch(e){return null}};
const say=raw=>{const o=box(raw);return o?[0,1,2].map(k=>{const s=o.slots[k];return s&&s.lv?`${k+1}번 ${s.nm} 레벨 ${s.lv} 경험치 ${s.xp} 금화 ${s.gold} 가방 ${(s.inv&&s.inv.bag||[]).length}`:`${k+1}번 비어 있음`}).join(' / '):'읽을 수 없는 기록'};
if(has('check')){const get=async db=>new Map((await db.collection('saves').get()).docs.map(d=>[d.id,d.data()])),[L,O]=[await get(live),await get(old)];
  let bad=0;for(const v of O.values())if(!String(v.id||'').startsWith('rc.')&&!box(v.data))bad++;
  console.log(`지금 ${L.size}개, 백업 ${O.size}개, 백업에만 있음 ${[...O.keys()].filter(k=>!L.has(k)).length}개, 지금에만 있음 ${[...L.keys()].filter(k=>!O.has(k)).length}개, 백업에서 읽을 수 없는 기록 ${bad}개`);process.exit(0)}
const find=async db=>{const q=await db.collection('saves').where('id','==',id).get();if(q.size>1)stop('같은 아이디의 기록이 둘 이상입니다');return q.docs[0]||null};
const[l,o]=[await find(live),await find(old)];
if(!o)stop('백업에 이 아이디의 기록이 없습니다');if(!l)stop('지금 데이터베이스에 이 계정이 없습니다. 탈퇴한 계정은 되살리지 않습니다');if(l.id!==o.id)stop('계정 번호가 다릅니다. 탈퇴 뒤 같은 아이디로 새로 가입한 계정이라 멈춥니다');
let data=o.data().data;const b=box(data);if(!b)stop('백업의 기록을 읽을 수 없습니다');
if(slot){const n=JSON.parse(l.data().data);if(!Array.isArray(n.slots))stop('지금 기록이 예전 형식이라 한 칸만 옮길 수 없습니다');if(!b.slots[slot-1])stop('백업의 그 칸은 비어 있습니다');n.slots[slot-1]=b.slots[slot-1];data=JSON.stringify(n)}
console.log('지금   ',say(l.data().data));console.log('백업   ',say(o.data().data));console.log('적용 뒤',say(data));
if(!has('apply')){console.log('미리 보기입니다. 아무것도 쓰지 않았습니다');process.exit(0)}
const f=path.resolve(opt('out')||'.',`before-restore-${l.id}-${Date.now()}.json`);fs.writeFileSync(f,JSON.stringify(l.data()));
/* rv: 서버 검사가 건너뛴다. 그 사이 게임이 저장했으면 여기서 실패하고 아무것도 바뀌지 않는다 */
await live.doc('saves/'+l.id).set({data,id:l.data().id,t:Date.now(),rv:true,...(l.data().b?{b:l.data().b}:{})},{lastUpdateTime:l.updateTime}).catch(e=>stop('그 사이 새 저장이 들어와 멈췄습니다. 이용자가 게임을 끈 뒤 다시 하세요: '+e.message));
console.log('적용했습니다. 바꾸기 전 기록:',f);process.exit(0);
