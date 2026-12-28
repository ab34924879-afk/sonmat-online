// 옮기기 연습 도구: 내려받은 묶음(복사본 파일) → 새 게임 서버 저장 파일. 운영 Firebase에 닿는 코드가 없다
// 쓰기: SERVER=게임 서버의 server 폴더 node move.js 묶음.json 새파일.db 결과.json
// 묶음: {saves, growth, mastery, masteryOld} (dump.js) 또는 저장본 목록만. 결과: 떼어 둔 물건(apart), 그대로 둔 캐릭터(held), HP를 채운 목록(fill), 잇지 못한 숙련(mst)
// 원칙: 버리거나 고쳐서 맞추지 않는다. 모르는 물건은 따로 떼어 두고, 나머지에 모르는 것이 있으면 그 캐릭터 전체를 원본 그대로 둔다
const fs=require('fs'),path=require('path'),SV=path.resolve(process.env.SERVER||path.join(__dirname,'../../server')),Char=require(SV+'/char.js'),migrate=require(SV+'/migrate.js'),Store=require(SV+'/store.js'),HP=require('./hpfill'),MS=require('./mastery'),xpu=require('./xpunit'),GX=require(SV+'/gen/char.js').XPN,{sum}=require('./dump');
const known=k=>typeof k==='string'&&/^\w+(\+[1-9])?$/.test(k)&&!!Char.IT(k),tok=k=>typeof k==='string'&&/^(gold|cons):/.test(k);
const slotsOf=raw=>{let o=null;try{o=JSON.parse(raw)}catch(e){return null}if(!o||typeof o!=='object')return null;return Array.isArray(o.slots)?o.slots.slice(0,3):o.lv?[o]:null},box=b=>Array.isArray(b)?{saves:b,growth:[],mastery:[],masteryOld:[]}:{saves:b.saves,growth:b.growth||[],mastery:b.mastery||[],masteryOld:b.masteryOld||[]};
// 게임 서버의 migrate.js가 모르지만 게임이 실제로 적는 칸: 남은 재사용 시간, 물약 안내, 졸업 선물 대기, 보스 표식. 값을 그대로 들고 간다
const CARRY=['cd','potTip','gradP','bmk'];
// 모르는 물건만 떼어 낸다
function split(s0){const s=JSON.parse(JSON.stringify(s0)),q=[],inv=s.inv;if(inv&&Array.isArray(inv.bag))inv.bag=inv.bag.filter(k=>known(k)||!q.push({where:'가방',k}));for(const z in inv&&inv.eq||{})if(inv.eq[z]&&!known(inv.eq[z])){q.push({where:'낀 것 '+z,k:inv.eq[z]});inv.eq[z]=null}
 if(Array.isArray(s.store))s.store=s.store.filter(k=>{if(tok(k)){if(!k.startsWith('cons:')||Char.BAGLESS.has(k.split(':')[1]))return true}else if(known(k))return true;q.push({where:'창고',k});return false});return{s,q}}
function plan(B){const{saves,growth,mastery,masteryOld}=box(B),key=sum(B),seeds=new Map(growth.map(g=>[g.uid,g.seed])),move=[],apart=[],held=[],skip=[],fill=[],mst=[],heroes=new Map();for(const d of saves){if(String(d.id).startsWith('rc.')){const S=slotsOf(d.data);(S&&S.some(x=>x&&x.lv)?held:skip).push({uid:d.uid,id:d.id,why:['비밀번호 복구 문서'],raw:d.data});continue}
  const S=slotsOf(d.data);if(!S){held.push({uid:d.uid,id:d.id,why:['읽을 수 없는 저장본'],raw:d.data});continue}const hs={};heroes.set(d.uid,hs);
  S.forEach((s0,slot)=>{if(!s0)return;const hold=why=>held.push({uid:d.uid,id:d.id,slot,why,raw:JSON.stringify(s0)});hs[slot]={nm:s0.nm,lv:s0.lv,moved:false};if(!s0.lv)return hold(['레벨이 없음']);
   if(HP.operator(d.id,s0))return hold(['운영자 캐릭터: HP를 옛 식으로 셈하므로 따로 확인']);
   const{s,q}=split(s0),{seed,from}=HP.seedOf(key,d.uid,slot,seeds.get(d.uid)),need=HP.look(s0);let row=null;
   if(need.need){row={uid:d.uid,id:d.id,slot,nm:s0.nm,cls:s0.cls,lv:s0.lv,missing:true,was:s0.hpA===undefined?'기록 없음':'빈 기록',hpA:null,added:null,base:null,rule:HP.RULE,from,result:''};fill.push(row);if(need.why.length){row.result='채우지 않고 격리: '+need.why.join(', ');return hold(need.why)}s.hpA=HP.roll(s,slot,seed);row.hpA=s.hpA;row.added=s.hpA.reduce((a,b)=>a+b,0);row.base=20+row.added}
   s.xp=xpu(GX,s.lv,s.xp);const own={};for(const k of CARRY)if(s[k]!==undefined){own[k]=s[k];delete s[k]}let r;try{r=migrate(s,seed)}catch(e){r={d:null,why:['오류 '+e.message]}}
   if(!r.d){if(row)row.result='채우지 않고 격리: '+r.why.join(', '),row.hpA=row.added=row.base=null;return hold(r.why)}if(row)row.result='채워서 옮김';if(Object.keys(own).length)r.d.old={...r.d.old,...own};hs[slot].moved=true;move.push({uid:d.uid,slot,data:r.d});for(const x of q)apart.push({uid:d.uid,id:d.id,slot,nm:s.nm,...x})})}
 const at=new Map(move.map(m=>[m.uid+'/'+m.slot,m])),seen=new Set(),bx=new Map();for(const b of masteryOld)bx.set(b.uid,[...(bx.get(b.uid)||[]),b]);for(const uid of bx.keys())if(!mastery.some(m=>m.uid===uid))mst.push({uid,slot:null,id:'',why:'별도 보관 기록만 있고 숙련 문서가 없음'});for(const{uid,doc}of mastery){const r=MS.link(doc,heroes.get(uid)||{},seen,bx.get(uid));for(const[slot,id]of r.L)at.get(uid+'/'+slot).data.mid=id;for(const x of r.odd)mst.push({uid,...x})}
 return{key,move,apart,held,skip,fill,mst,mastery,masteryOld}}
module.exports={GX,CARRY,plan,box,slotsOf,known,tok,SV,Char,Store};
if(require.main===module){const[,,src,dst,out]=process.argv;if(!out){console.error('쓰기: node move.js 묶음.json 새파일.db 결과.json');process.exit(2)}if(fs.existsSync(dst)){console.error('이미 있는 파일에는 옮기지 않음: '+dst);process.exit(3)}
 const part=dst+'.part';for(const x of['','-wal','-shm'])fs.rmSync(part+x,{force:true});const P=plan(JSON.parse(fs.readFileSync(src,'utf8'))),st=new Store(part),d=st.db,acc=d.prepare('INSERT OR IGNORE INTO accounts(uid,salt,hash,made) VALUES(?,?,?,?)');
 // 캐릭터와 장부 첫 줄을 모두 한 묶음으로. 중간에 꺼지면 .part만 남고 새 파일은 생기지 않는다
 for(const u of new Set(P.move.map(m=>m.uid)))acc.run(u,Buffer.alloc(0),Buffer.alloc(0),Date.now());st.save(P.move.map(m=>({...m,log:[['new',Char.assets(m.data)]]})));
 MS.make(d);d.exec('BEGIN');const im=d.prepare('INSERT INTO mastery(uid,data) VALUES(?,?)');for(const m of P.mastery)im.run(m.uid,JSON.stringify(m.doc));const io=d.prepare('INSERT INTO mastery_old(uid,id,data) VALUES(?,?,?)');for(const b of P.masteryOld)io.run(b.uid,b.id,JSON.stringify(b.doc));d.exec('COMMIT');st.close();new Store(part).close();/* 다시 열면 이름표가 만들어진다 */
 fs.writeFileSync(out,JSON.stringify({key:P.key,apart:P.apart,held:P.held,skip:P.skip,fill:P.fill,mst:P.mst}));const c=new(require('node:sqlite').DatabaseSync)(part);c.exec('PRAGMA wal_checkpoint(TRUNCATE)');c.close();for(const x of['-wal','-shm'])fs.rmSync(part+x,{force:true});fs.renameSync(part,dst);
 console.log(`옮김 ${P.move.length}명 (그중 HP를 채운 캐릭터 ${P.fill.filter(f=>f.hpA).length}명), 떼어 둔 물건 ${P.apart.length}개, 그대로 둔 것 ${P.held.length}건, 복구 문서 ${P.skip.length}건, 숙련 문서 ${P.mastery.length}건과 별도 보관 ${P.masteryOld.length}건 (확인할 기록 ${P.mst.length}건)`)}
