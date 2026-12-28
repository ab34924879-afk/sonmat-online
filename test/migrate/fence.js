// 저장소의 문: 새 게임 서버의 저장 파일을 데이터베이스 안에서 잠근다. 서버가 켜져 있거나 다시 켜져도 캐릭터, 장부, 계정에 한 글자도 적지 못한다
// ready(옮긴 직후, 닫힘) → open(접속 허용) → closed(복귀를 시작함, 다시 열 수 없음). 기존 게임과 새 서버의 문은 동시에 열지 않는다
// 쓰기: node fence.js 상태|ready|open|closed 파일.db
const TB=['chars','ledger','accounts','names'],OPS=['INSERT','UPDATE','DELETE'];
const raw=f=>{const d=new(require('node:sqlite').DatabaseSync)(f);d.exec('PRAGMA busy_timeout=5000;PRAGMA synchronous=FULL');return d};
const state=d=>{const r=d.prepare("SELECT v FROM meta WHERE k='gate'").get();return r?String(r.v):'none'},shut=d=>TB.reduce((n,t)=>n+OPS.filter(o=>d.prepare("SELECT 1 FROM sqlite_master WHERE type='trigger' AND name=?").get(`gate_${t}_${o}`)).length,0)===TB.length*OPS.length;
const lock=d=>{for(const t of TB)for(const o of OPS)d.exec(`CREATE TRIGGER IF NOT EXISTS gate_${t}_${o} BEFORE ${o} ON ${t} BEGIN SELECT RAISE(ABORT,'닫힌 저장소예요'); END`)},unlock=d=>{for(const t of TB)for(const o of OPS)d.exec(`DROP TRIGGER IF EXISTS gate_${t}_${o}`)};
function set(f,to){const d=raw(f);try{d.exec('BEGIN IMMEDIATE');try{const at=state(d),ok={ready:['none'],open:['ready'],closed:['open','ready','closed']}[to];if(!ok||!ok.includes(at))throw new Error(`${at}에서 ${to}(으)로 바꿀 수 없음`);if(to==='open')unlock(d);else lock(d);d.prepare("INSERT INTO meta VALUES('gate',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").run(to);d.exec('COMMIT')}catch(e){d.exec('ROLLBACK');throw e}}finally{d.close()}return to}
const look=f=>{const d=raw(f);try{return{state:state(d),shut:shut(d)}}finally{d.close()}};
module.exports={set,look};
if(require.main===module){const[,,op,f]=process.argv;try{if(!f||!require('fs').existsSync(f))throw new Error('쓰기: node fence.js 상태|ready|open|closed 파일.db');if(op!=='상태')set(f,op);const r=look(f);console.log(`${r.state}, ${r.shut?'잠김':'열림'}`)}catch(e){console.error(e.message);process.exit(1)}}
