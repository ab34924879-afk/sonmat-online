'use strict';
/* 시험 서버의 저장소 (SQLite 파일 하나). 정식 저장 데이터와는 완전히 따로다.
   한 틱에 바뀐 캐릭터는 한 묶음으로 적고, 다 적은 다음에 유저에게 알린다: 서버가 갑자기 꺼져도, 전기가 끊겨도 (synchronous=FULL) 유저가 본 것은 남아 있고 반만 적히는 일은 없다 */
const C=require('node:crypto'),nameKey=require('./names').key;
module.exports=class Store{
  constructor(file=':memory:'){const warn=process.emitWarning;process.emitWarning=()=>{};let S;try{S=require('node:sqlite').DatabaseSync}finally{process.emitWarning=warn}const d=this.db=new S(file);
    d.exec(`PRAGMA busy_timeout=3000;PRAGMA journal_mode=WAL;PRAGMA synchronous=FULL;CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY,v BLOB);CREATE TABLE IF NOT EXISTS accounts(uid TEXT PRIMARY KEY,salt BLOB,hash BLOB,sess INTEGER DEFAULT 0,made INTEGER);
      CREATE TABLE IF NOT EXISTS chars(uid TEXT,slot INTEGER,data TEXT,t INTEGER,PRIMARY KEY(uid,slot));CREATE TABLE IF NOT EXISTS ledger(id INTEGER PRIMARY KEY,t INTEGER,uid TEXT,slot INTEGER,kind TEXT,v TEXT);CREATE INDEX IF NOT EXISTS ledger_uid ON ledger(uid,slot);CREATE TABLE IF NOT EXISTS names(key TEXT PRIMARY KEY,uid TEXT,slot INTEGER);CREATE INDEX IF NOT EXISTS names_at ON names(uid,slot)`);
    /* n: 몇 번째 저장에서 바뀌었나 (이어 적기와 복원이 쓴다) */for(const t of['accounts','chars','ledger'])if(!d.prepare(`PRAGMA table_info(${t})`).all().some(c=>c.name==='n'))d.exec(`ALTER TABLE ${t} ADD COLUMN n INTEGER DEFAULT 0`);if(!d.prepare("SELECT 1 FROM meta WHERE k='seq'").get())d.exec("INSERT OR IGNORE INTO meta VALUES('seq',0)");if(!d.prepare("SELECT 1 FROM meta WHERE k='id'").get())d.prepare("INSERT OR IGNORE INTO meta VALUES('id',?)").run(C.randomBytes(8).toString('hex'));this.tail=null;
    /* 견주는 모양이 바뀌면 이름표만 다시 만든다 */if(d.prepare('PRAGMA user_version').get().user_version<1)d.exec('DELETE FROM names;PRAGMA user_version=1');
    /* 이름표가 생기기 전의 캐릭터: 이름은 그대로 두고 자리만 맡아 둔다. 이미 겹친 이름은 먼저 만든 쪽이 맡는다 */for(const c of d.prepare('SELECT uid,slot,data FROM chars c WHERE NOT EXISTS(SELECT 1 FROM names n WHERE n.uid=c.uid AND n.slot=c.slot) ORDER BY t').all())d.prepare('INSERT OR IGNORE INTO names VALUES(?,?,?)').run(nameKey(JSON.parse(c.data).nm),c.uid,c.slot);
    const q=s=>d.prepare(s);this.q={acc:q('SELECT * FROM accounts WHERE uid=?'),add:q('INSERT OR IGNORE INTO accounts(uid,salt,hash,made,n) VALUES(?,?,?,?,?)'),ses:q('UPDATE accounts SET sess=sess+1 WHERE uid=? RETURNING sess'),get:q('SELECT data FROM chars WHERE uid=? AND slot=?'),at:q('SELECT data,n FROM chars WHERE uid=? AND slot=?'),put:q('INSERT INTO chars(uid,slot,data,t,n) VALUES(?,?,?,?,?) ON CONFLICT(uid,slot) DO UPDATE SET data=excluded.data,t=excluded.t,n=excluded.n'),led:q('INSERT INTO ledger(t,uid,slot,kind,v,n) VALUES(?,?,?,?,?,?)'),up:q("UPDATE meta SET v=v+1 WHERE k='seq' RETURNING v")}}
  seq(v){if(v!=null)this.db.prepare("UPDATE meta SET v=? WHERE k='seq'").run(v);return Number(this.db.prepare("SELECT v FROM meta WHERE k='seq'").get().v)}
  /* 저장소의 표식: 이어 적은 파일이 이 저장소의 것인지 가린다. 복원하면 새로 받는다 */id(v){if(v)this.db.prepare("UPDATE meta SET v=? WHERE k='id'").run(v);return String(this.db.prepare("SELECT v FROM meta WHERE k='id'").get().v)}
  /* 보스가 잡힌 때(몇 번째 차례): 서버를 껐다 켜도 같은 차례에 다시 나와 보상을 또 주지 않게 */boss(k,kw){if(kw!=null)this.db.prepare('INSERT INTO meta VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').run('boss:'+k,kw);const r=this.db.prepare('SELECT v FROM meta WHERE k=?').get('boss:'+k);return r?Number(r.v):null}
  put(uid,slot,data,t,n){this.q.put.run(uid,slot,JSON.stringify(data),t,n);this.db.prepare('INSERT OR IGNORE INTO names VALUES(?,?,?)').run(nameKey(data.nm),uid,slot)}
  key(){const r=this.db.prepare("SELECT v FROM meta WHERE k='key'").get();if(r)return Buffer.from(r.v);const k=C.randomBytes(32);this.db.prepare("INSERT INTO meta VALUES('key',?)").run(k);return k}
  account(uid){return this.q.acc.get(uid)||null}
  addAccount(uid,salt,hash){const t=Date.now(),d=this.db;let n,ok;d.exec('BEGIN IMMEDIATE');try{n=Number(this.q.up.get().v);ok=this.q.add.run(uid,salt,hash,t,n).changes>0;d.exec(ok?'COMMIT':'ROLLBACK')}catch(e){d.exec('ROLLBACK');throw e}if(ok&&this.tail)this.tail.add(n,t,[],[],[[uid,Buffer.from(salt).toString('base64'),Buffer.from(hash).toString('base64'),t]]);return ok}
  newSession(uid){const r=this.q.ses.get(uid);if(!r)throw new Error('없는 계정');return r.sess}
  load(uid,slot){const r=this.q.get.get(uid,slot);return r?JSON.parse(r.data):null}
  /* 캐릭터와, 그것이 몇 번째 저장의 것인지 */
  row(uid,slot){const r=this.q.at.get(uid,slot);return r?{d:JSON.parse(r.data),n:r.n}:null}
  at(uid,slot){const r=this.q.at.get(uid,slot);return r?r.n:null}
  /* list: [{uid,slot,data,log:[[종류,값]...],n,sess}] 모두 적히거나 하나도 적히지 않는다.
     n(내가 읽었거나 마지막에 적은 번호)과 sess(내가 맡은 로그인 번호)를 주면 저장소의 것과 같을 때만 적는다: 그 사이에 다른 서버가 적었거나 다른 곳에서 로그인했으면 옛 캐릭터로 덮어쓰지 않는다.
     돌려주는 것: n 이번 저장의 번호, stale 적지 않은 것의 자리 */
  save(list){const t=Date.now(),l=[],stale=[];let n;this.db.exec('BEGIN IMMEDIATE');try{n=Number(this.q.up.get().v);for(const[i,c]of list.entries()){if(c.n!=null&&this.at(c.uid,c.slot)!==c.n||c.sess!=null&&(this.q.acc.get(c.uid)||{}).sess!==c.sess){stale.push(i);continue}this.q.put.run(c.uid,c.slot,JSON.stringify(c.data),t,n);for(const[k,v]of c.log||[])l.push(this.led(t,c.uid,c.slot,k,v,n))}this.db.exec('COMMIT')}catch(e){this.db.exec('ROLLBACK');throw e}if(this.tail)this.tail.add(n,t,list.filter((c,i)=>!stale.includes(i)).map(c=>[c.uid,c.slot,c.data]),l);return{n,stale}}
  led(t,uid,slot,k,v,n){const a=[t,uid,slot,String(k),JSON.stringify(v)];return[Number(this.q.led.run(...a,n).lastInsertRowid),...a]}
  /* 새 캐릭터: 이름, 캐릭터, 장부 첫 줄을 함께 적는다. 같은 이름이 있거나 그 칸이 차 있으면 하나도 적지 않는다. 이름의 주인은 저장소의 유일한 열쇠가 정하므로 한꺼번에 만들어도 하나만 된다.
     '' 됨, 'name' 이미 있는 이름, 'slot' 이미 캐릭터가 있는 칸 */
  create(uid,slot,data,log){const t=Date.now(),d=this.db,l=[];let n;d.exec('BEGIN IMMEDIATE');try{const no=this.q.get.get(uid,slot)?'slot':d.prepare('INSERT OR IGNORE INTO names VALUES(?,?,?)').run(nameKey(data.nm),uid,slot).changes?'':'name';if(!no){n=Number(this.q.up.get().v);this.q.put.run(uid,slot,JSON.stringify(data),t,n);for(const[k,v]of log)l.push(this.led(t,uid,slot,k,v,n))}d.exec(no?'ROLLBACK':'COMMIT');if(!no&&this.tail)this.tail.add(n,t,[[uid,slot,data]],l);return no}catch(e){d.exec('ROLLBACK');throw e}}
  ledger(uid){return this.db.prepare('SELECT * FROM ledger WHERE uid=? ORDER BY id').all(uid)}
  close(){if(this.tail)this.tail.close();this.db.close()}
};
