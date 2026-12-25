'use strict';
/* 전체 백업과 복원 (시험 서버의 저장소 파일). 백업은 서버가 도는 동안에도 한 순간의 모습을 통째로 뜬다.
   node server/backup.js save 게임.db 백업.db      백업을 뜨고, 뜬 것을 다시 열어 확인한다
   node server/backup.js check 파일.db             파일이 깨지지 않았는지, 장부와 캐릭터가 맞는지, 모두 얼마인지
   node server/backup.js restore 백업.db 새파일.db  새 파일로만 푼다. 있는 파일은 덮어쓰지 않는다
   node server/backup.js restore 백업.db 새파일.db 이어적은파일   백업 뒤의 일까지 차례로 얹는다 (tail.js)
   이어 적은 파일이 없으면 백업 뒤의 일은 없던 일이 된다. 모든 캐릭터가 같은 순간으로 함께 돌아가므로 물건이 복제되지는 않는다. 옛 로그인은 모두 끝난다 */
const fs=require('node:fs'),C=require('node:crypto'),Store=require('./store'),Char=require('./char'),audit=require('./audit'),{replay}=require('./tail');
const sha=f=>C.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
/* 모두 더한 것: 캐릭터 수, 금화, 장비, 창고, 강화 수치, 소모품, 경험치 */
function totals(s){const t={캐릭터:0,금화:0,맡긴금화:0,장비:0,창고장비:0,강화합:0,소모품:0,맡긴소모품:0,레벨합:0,경험치:0,장부:s.db.prepare('SELECT count(*) n FROM ledger').get().n},sum=o=>Object.values(o||{}).reduce((a,n)=>a+n,0),plus=k=>+((/\+(\d+)$/.exec(k)||[])[1]||0);
  for(const c of s.db.prepare('SELECT data FROM chars').all()){const d=JSON.parse(c.data),on=Object.values(d.eq).filter(Boolean);t.캐릭터++;t.금화+=d.gold;t.맡긴금화+=d.bank||0;t.장비+=on.length+d.bag.length;t.창고장비+=d.store.length;for(const k of[...on,...d.bag,...d.store])t.강화합+=plus(k);t.소모품+=sum(d.cons);t.맡긴소모품+=sum(d.sc);t.레벨합+=d.lv;t.경험치+=d.xp}return t}
function check(f){const s=new Store(f);try{const w=s.db.prepare('PRAGMA integrity_check').all().map(r=>Object.values(r)[0]),L=audit.all(s).filter(x=>x.bad.length);return{ok:w.join()==='ok'&&!L.length,file:w.join(),bad:L,totals:totals(s)}}finally{s.close()}}
const none=f=>{for(const x of[f,f+'-wal',f+'-shm'])if(fs.existsSync(x))throw new Error('이미 있는 파일이에요: '+x)};
/* store: 도는 서버의 Store 또는 파일 이름 */
function save(store,to){none(to);const own=typeof store==='string'?new Store(store):null,s=own||store;try{s.db.prepare('VACUUM INTO ?').run(to)}finally{if(own)own.close()}const h=fs.openSync(to,'r+');fs.fsyncSync(h);fs.closeSync(h);const r=check(to);r.sha=sha(to);fs.writeFileSync(to+'.sha256',r.sha+'\n');return r}
function restore(from,to,tail){none(to);const want=fs.existsSync(from+'.sha256')?fs.readFileSync(from+'.sha256','utf8').trim():null;if(want&&sha(from)!==want)throw new Error('백업 파일이 뜬 때와 달라요. 풀지 않았습니다');fs.copyFileSync(from,to);const s=new Store(to);/* 열쇠를 새로 만들게 한다: 백업 뒤에 한 로그인까지 모두 끝난다 (번호만 올리면 그 뒤의 로그인 번호와 다시 만날 수 있다) */s.db.exec("DELETE FROM meta WHERE k='key'");let r=null;try{if(tail)r=replay(s,tail);s.id(C.randomBytes(8).toString('hex'))/* 이제 다른 저장소다: 옛 이어 적기가 붙지 않게 */}finally{s.close()}return Object.assign(check(to),r&&{tail:r})}
module.exports={save,restore,check,totals};
if(require.main===module){const[,,op,a,b,c]=process.argv;try{const r=op==='save'?save(a,b):op==='restore'?restore(a,b,c):op==='check'&&fs.existsSync(a||'')?check(a):null;if(!r){console.error('쓰기: node server/backup.js save 게임.db 백업.db | check 파일.db | restore 백업.db 새파일.db [이어적은파일]');process.exit(2)}console.log(r.ok?'이상 없음':'이상 있음',JSON.stringify(r.totals));if(r.tail)console.log(`이어 적은 줄 ${r.tail.n}개를 얹음. 되살린 마지막 순간: ${r.tail.t?new Date(r.tail.t).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'}):'백업한 때'}`,r.tail.why?'멈춘 까닭: '+r.tail.why:'');if(!r.ok)console.log(r.file,JSON.stringify(r.bad.slice(0,5)));process.exit(r.ok?0:1)}catch(e){console.error(e.message);process.exit(1)}}
