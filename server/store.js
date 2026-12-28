'use strict';
/* 시험 서버의 저장소 (SQLite 파일 하나). 정식 저장 데이터와는 완전히 따로다.
   한 틱에 바뀐 캐릭터는 한 묶음으로 적고, 다 적은 다음에 유저에게 알린다: 서버가 갑자기 꺼져도, 전기가 끊겨도 (synchronous=FULL) 유저가 본 것은 남아 있고 반만 적히는 일은 없다 */
const C=require('node:crypto'),TRAIT=require('./trait'),nameKey=require('./names').key,LINE=require('./lineage');
module.exports=class Store{
  constructor(file=':memory:'){const warn=process.emitWarning;process.emitWarning=()=>{};let S;try{S=require('node:sqlite').DatabaseSync}finally{process.emitWarning=warn}const d=this.db=new S(file);
    d.exec(`PRAGMA busy_timeout=3000;PRAGMA journal_mode=WAL;PRAGMA synchronous=FULL;CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY,v BLOB);CREATE TABLE IF NOT EXISTS accounts(uid TEXT PRIMARY KEY,salt BLOB,hash BLOB,sess INTEGER DEFAULT 0,made INTEGER);
      CREATE TABLE IF NOT EXISTS chars(uid TEXT,slot INTEGER,data TEXT,t INTEGER,PRIMARY KEY(uid,slot));CREATE TABLE IF NOT EXISTS ledger(id INTEGER PRIMARY KEY,t INTEGER,uid TEXT,slot INTEGER,kind TEXT,v TEXT);CREATE INDEX IF NOT EXISTS ledger_uid ON ledger(uid,slot);CREATE TABLE IF NOT EXISTS names(key TEXT PRIMARY KEY,uid TEXT,slot INTEGER);CREATE INDEX IF NOT EXISTS names_at ON names(uid,slot)`);
    /* n: 몇 번째 저장에서 바뀌었나 (이어 적기와 복원이 쓴다) */for(const t of['accounts','chars','ledger'])if(!d.prepare(`PRAGMA table_info(${t})`).all().some(c=>c.name==='n'))d.exec(`ALTER TABLE ${t} ADD COLUMN n INTEGER DEFAULT 0`);if(!d.prepare("SELECT 1 FROM meta WHERE k='seq'").get())d.exec("INSERT OR IGNORE INTO meta VALUES('seq',0)");if(!d.prepare("SELECT 1 FROM meta WHERE k='id'").get())d.prepare("INSERT OR IGNORE INTO meta VALUES('id',?)").run(C.randomBytes(8).toString('hex'));d.exec("CREATE INDEX IF NOT EXISTS ledger_fix ON ledger(id) WHERE kind='fix'")/* 복구 요청 번호를 찾을 때 */;this.tail=null;this.seat=null/* 열어 둔 계보 책 (lineage.js) */;this.path=this.file();this.inst=this.path?LINE.ino(this.path):'';this.tr=TRAIT.on||TRAIT.Shelf.has(d)?new TRAIT.Shelf(d):null;/* 무기 특성: 캐릭터와 다른 표 (trait.js). 이미 있는 특성 기록은 기능을 꺼도 빠뜨리지 않는다 */
    /* 견주는 모양이 바뀌면 이름표만 다시 만든다 */if(d.prepare('PRAGMA user_version').get().user_version<1)d.exec('DELETE FROM names;PRAGMA user_version=1');
    d.exec('CREATE INDEX IF NOT EXISTS names_at ON names(uid,slot)');/* 이름표가 생기기 전의 캐릭터: 이름은 그대로 두고 자리만 맡아 둔다. 이미 겹친 이름은 먼저 만든 쪽이 맡는다 */try{for(const c of d.prepare('SELECT uid,slot,data FROM chars c WHERE NOT EXISTS(SELECT 1 FROM names n WHERE n.uid=c.uid AND n.slot=c.slot) ORDER BY t').all())d.prepare('INSERT OR IGNORE INTO names VALUES(?,?,?)').run(nameKey(JSON.parse(c.data).nm),c.uid,c.slot)}catch(e){/* 잠긴 저장소를 읽으려고 열 때 */if(e.errcode!==1811)throw e}
    const q=s=>d.prepare(s);this.q={acc:q('SELECT * FROM accounts WHERE uid=?'),add:q('INSERT OR IGNORE INTO accounts(uid,salt,hash,made,n) VALUES(?,?,?,?,?)'),ses:q('UPDATE accounts SET sess=sess+1 WHERE uid=? RETURNING sess'),get:q('SELECT data FROM chars WHERE uid=? AND slot=?'),at:q('SELECT data,n FROM chars WHERE uid=? AND slot=?'),put:q('INSERT INTO chars(uid,slot,data,t,n) VALUES(?,?,?,?,?) ON CONFLICT(uid,slot) DO UPDATE SET data=excluded.data,t=excluded.t,n=excluded.n'),led:q('INSERT INTO ledger(t,uid,slot,kind,v,n) VALUES(?,?,?,?,?,?)'),up:q("UPDATE meta SET v=v+1 WHERE k='seq' RETURNING v")}}
  seq(v){if(v!=null)this.db.prepare("UPDATE meta SET v=? WHERE k='seq'").run(v);return Number(this.db.prepare("SELECT v FROM meta WHERE k='seq'").get().v)}
  /* 저장소 파일의 이름. 메모리에만 있으면 '' */file(){return(this.db.prepare('PRAGMA database_list').all().find(r=>r.name==='main')||{}).file||''}
  /* 보스가 잡힌 때(몇 번째 차례): 서버를 껐다 켜도 같은 차례에 다시 나와 보상을 또 주지 않게 */boss(k,kw){if(kw!=null)this.db.prepare('INSERT INTO meta VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').run('boss:'+k,kw);const r=this.db.prepare('SELECT v FROM meta WHERE k=?').get('boss:'+k);return r?Number(r.v):null}
  /* 작은 표에 적어 두는 글 하나. v: 넣기, null: 지우기, 없으면 읽기 */
  meta(k,v){if(v===null)this.db.prepare('DELETE FROM meta WHERE k=?').run(k);else if(v!==undefined)this.db.prepare('INSERT INTO meta VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').run(k,v);const r=this.db.prepare('SELECT v FROM meta WHERE k=?').get(k);return r?String(r.v):''}
  /* 되살린 저장소가 운영자의 확인을 기다리는 중이면 그 까닭 (backup.js). 기다리는 저장소로는 게임 서버를 켤 수 없다 */
  /* 되살리는 중의 임시 이름(.part)이면 표시가 아직 없어도 기다리는 것이다: 복사한 바로 다음에 꺼진 것 */held(){const h=this.meta('hold');return h?JSON.parse(h):/\.part$/.test(this.file())?{state:'실패',miss:['되살리다가 멈춤']}:null}
  /* 저장소의 표식: 이어 적은 파일이 이 저장소의 것인지 가린다. 복원하면 새로 받는다 */id(v){if(v)this.db.prepare("UPDATE meta SET v=? WHERE k='id'").run(v);return String(this.db.prepare("SELECT v FROM meta WHERE k='id'").get().v)}
  put(uid,slot,data,t,n){this.q.put.run(uid,slot,JSON.stringify(data),t,n);if(this.tr)this.tr.reg.run(TRAIT.cidOf(uid,slot,data),uid,slot,t,n);this.db.prepare('INSERT OR IGNORE INTO names VALUES(?,?,?)').run(nameKey(data.nm),uid,slot)}
  /* 한 묶음을 끝낸다. 이어 적기가 '함께 적기'(need)면 확정하기 전에 다른 디스크에 먼저 적고 내린다: 두 곳에 모두 적히거나 어느 쪽에도 적히지 않는다. 적지 못하면 오류이고, 부른 쪽이 되돌린다 (유저에게 됐다고 말할 것이 없다) */
  done(n,t,c,l,u,x){const T=this.tail,w=T&&T.need,free=LINE.hold(this)/* 지금도 맡은 저장소인지. 아니면 두 곳 어디에도 적지 않는다 */;try{if(w)T.first(n,t,c,l,u,x);try{this.db.exec('COMMIT')}catch(e){if(w)T.undo();throw e}}finally{free()}if(T&&!w)T.add(n,t,c,l,u,x)}
  /* 다른 곳에 적지 않는 거래를 확정한다 (장부 접기, 로그인 번호) */commit(){const free=LINE.hold(this);try{this.db.exec('COMMIT')}finally{free()}}
  key(){const r=this.db.prepare("SELECT v FROM meta WHERE k='key'").get();if(r)return Buffer.from(r.v);const k=C.randomBytes(32);this.db.prepare("INSERT INTO meta VALUES('key',?)").run(k);return k}
  account(uid){return this.q.acc.get(uid)||null}
  addAccount(uid,salt,hash){const t=Date.now(),d=this.db;let n,ok;d.exec('BEGIN IMMEDIATE');try{n=Number(this.q.up.get().v);ok=this.q.add.run(uid,salt,hash,t,n).changes>0;if(ok)this.done(n,t,[],[],[[uid,Buffer.from(salt).toString('base64'),Buffer.from(hash).toString('base64'),t]]);else d.exec('ROLLBACK')}catch(e){this.back();throw e}return ok}
  /* 되돌리기. 이미 되돌려졌으면 그대로 (처음 오류를 가리지 않는다) */back(){try{this.db.exec('ROLLBACK')}catch(e){}}
  newSession(uid){this.db.exec('BEGIN IMMEDIATE');try{const r=this.q.ses.get(uid);if(!r)throw new Error('없는 계정');this.commit();return r.sess}catch(e){this.back();throw e}}
  load(uid,slot){const r=this.q.get.get(uid,slot);return r?JSON.parse(r.data):null}
  /* 캐릭터와, 그것이 몇 번째 저장의 것인지 */
  row(uid,slot){const r=this.q.at.get(uid,slot);return r?{d:JSON.parse(r.data),n:r.n}:null}
  /* 캐릭터와 특성을 한 순간의 모습으로 함께 읽는다 */
  both(uid,slot){const d=this.db;if(!this.tr)return this.row(uid,slot);d.exec('BEGIN');try{const r=this.row(uid,slot);if(r)r.tb=this.tr.open(uid,slot,r.d);return r}finally{d.exec('COMMIT')}}
  at(uid,slot){const r=this.q.at.get(uid,slot);return r?r.n:null}
  /* list: [{uid,slot,data,log:[[종류,값]...],n,sess}] 모두 적히거나 하나도 적히지 않는다.
     n(내가 읽었거나 마지막에 적은 번호)과 sess(내가 맡은 로그인 번호)를 주면 저장소의 것과 같을 때만 적는다: 그 사이에 다른 서버가 적었거나 다른 곳에서 로그인했으면 옛 캐릭터로 덮어쓰지 않는다.
     돌려주는 것: n 이번 저장의 번호, stale 적지 않은 것의 자리 */
  save(list){const t=Date.now(),l=[],stale=[],x={d:[],l:[],r:[]};let n;this.db.exec('BEGIN IMMEDIATE');try{n=Number(this.q.up.get().v);for(const[i,c]of list.entries()){if(c.n!=null&&this.at(c.uid,c.slot)!==c.n||c.sess!=null&&(this.q.acc.get(c.uid)||{}).sess!==c.sess||c.tb&&!this.tr.fresh(c.tb)){stale.push(i);continue}if(this.tr&&c.n==null&&this.at(c.uid,c.slot)==null){const r=[TRAIT.cidOf(c.uid,c.slot,c.data),c.uid,c.slot,t];if(this.tr.reg.run(...r,n).changes)x.r.push(r)}this.q.put.run(c.uid,c.slot,JSON.stringify(c.data),t,n);for(const[k,v]of c.log||[])l.push(this.led(t,c.uid,c.slot,k,v,n));if(c.tb){const w=this.tr.write(c.uid,c.slot,c.tb,t,n);if(w){x.d.push(...w.d);x.l.push(...w.l)}}}this.done(n,t,list.filter((c,i)=>!stale.includes(i)).map(c=>[c.uid,c.slot,c.data]),l,undefined,x.d.length||x.r.length?x:undefined)}catch(e){this.back();throw e}return{n,stale}}
  led(t,uid,slot,k,v,n){const a=[t,uid,slot,String(k),JSON.stringify(v)];return[Number(this.q.led.run(...a,n).lastInsertRowid),...a]}
  /* 새 캐릭터: 이름, 캐릭터, 장부 첫 줄을 함께 적는다. 같은 이름이 있거나 그 칸이 차 있으면 하나도 적지 않는다. 이름의 주인은 저장소의 유일한 열쇠가 정하므로 한꺼번에 만들어도 하나만 된다.
     '' 됨, 'name' 이미 있는 이름, 'slot' 이미 캐릭터가 있는 칸 */
  create(uid,slot,data,log){const t=Date.now(),d=this.db,l=[];let n,x;d.exec('BEGIN IMMEDIATE');try{const no=this.q.get.get(uid,slot)?'slot':d.prepare('INSERT OR IGNORE INTO names VALUES(?,?,?)').run(nameKey(data.nm),uid,slot).changes?'':'name';if(!no){n=Number(this.q.up.get().v);if(this.tr)x={d:[],l:[],r:[this.tr.born(uid,slot,data,t,n)]};this.q.put.run(uid,slot,JSON.stringify(data),t,n);for(const[k,v]of log)l.push(this.led(t,uid,slot,k,v,n))}if(no)d.exec('ROLLBACK');else this.done(n,t,[[uid,slot,data]],l,undefined,x);return no}catch(e){this.back();throw e}}
  /* 캐릭터 지우기 (시험): 캐릭터, 이름, 재료, 특성을 한 묶음으로 지운다. 마지막 모습은 두 장부에 남는다. 그 칸은 다시 쓸 수 있다 */
  remove(uid,slot){const t=Date.now(),d=this.db;let n,l,x=null;d.exec('BEGIN IMMEDIATE');try{const r=this.row(uid,slot);if(!r){d.exec('ROLLBACK');return false}n=Number(this.q.up.get().v);l=this.led(t,uid,slot,'del',{data:r.d},n);if(this.tr)x=this.tr.close(uid,slot,r.d,t,n);d.prepare('DELETE FROM chars WHERE uid=? AND slot=?').run(uid,slot);d.prepare('DELETE FROM names WHERE uid=? AND slot=?').run(uid,slot);this.done(n,t,[],[l],undefined,Object.assign(x||{d:[],l:[]},{x:[[uid,slot]]}))}catch(e){this.back();throw e}return true}
  ledger(uid){return this.db.prepare('SELECT * FROM ledger WHERE uid=? ORDER BY id').all(uid)}
  close(){if(this.tail)this.tail.close();LINE.drop(this);this.db.close()}
};
