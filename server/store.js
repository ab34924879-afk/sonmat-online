'use strict';
/* 시험 서버의 저장소 (SQLite 파일 하나). 정식 저장 데이터와는 완전히 따로다.
   한 틱에 바뀐 캐릭터는 한 묶음으로 적고, 다 적은 다음에 유저에게 알린다: 서버가 갑자기 꺼져도 유저가 본 것은 남아 있고 반만 적히는 일은 없다 */
const C=require('node:crypto');
module.exports=class Store{
  constructor(file=':memory:'){const warn=process.emitWarning;process.emitWarning=()=>{};let S;try{S=require('node:sqlite').DatabaseSync}finally{process.emitWarning=warn}const d=this.db=new S(file);
    d.exec(`PRAGMA journal_mode=WAL;PRAGMA synchronous=NORMAL;CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY,v BLOB);CREATE TABLE IF NOT EXISTS accounts(uid TEXT PRIMARY KEY,salt BLOB,hash BLOB,sess INTEGER DEFAULT 0,made INTEGER);
      CREATE TABLE IF NOT EXISTS chars(uid TEXT,slot INTEGER,data TEXT,t INTEGER,PRIMARY KEY(uid,slot));CREATE TABLE IF NOT EXISTS ledger(id INTEGER PRIMARY KEY,t INTEGER,uid TEXT,slot INTEGER,kind TEXT,v TEXT);CREATE INDEX IF NOT EXISTS ledger_uid ON ledger(uid,slot)`);
    const q=s=>d.prepare(s);this.q={acc:q('SELECT * FROM accounts WHERE uid=?'),add:q('INSERT OR IGNORE INTO accounts(uid,salt,hash,made) VALUES(?,?,?,?)'),ses:q('UPDATE accounts SET sess=sess+1 WHERE uid=? RETURNING sess'),get:q('SELECT data FROM chars WHERE uid=? AND slot=?'),put:q('INSERT INTO chars VALUES(?,?,?,?) ON CONFLICT(uid,slot) DO UPDATE SET data=excluded.data,t=excluded.t'),led:q('INSERT INTO ledger(t,uid,slot,kind,v) VALUES(?,?,?,?,?)')}}
  key(){const r=this.db.prepare("SELECT v FROM meta WHERE k='key'").get();if(r)return Buffer.from(r.v);const k=C.randomBytes(32);this.db.prepare("INSERT INTO meta VALUES('key',?)").run(k);return k}
  account(uid){return this.q.acc.get(uid)||null}
  addAccount(uid,salt,hash){return this.q.add.run(uid,salt,hash,Date.now()).changes>0}
  newSession(uid){const r=this.q.ses.get(uid);if(!r)throw new Error('없는 계정');return r.sess}
  load(uid,slot){const r=this.q.get.get(uid,slot);return r?JSON.parse(r.data):null}
  /* list: [{uid,slot,data,log:[[종류,값]...]}] 모두 적히거나 하나도 적히지 않는다 */
  save(list){const t=Date.now();this.db.exec('BEGIN IMMEDIATE');try{for(const c of list){this.q.put.run(c.uid,c.slot,JSON.stringify(c.data),t);for(const[k,v]of c.log||[])this.q.led.run(t,c.uid,c.slot,String(k),JSON.stringify(v))}this.db.exec('COMMIT')}catch(e){this.db.exec('ROLLBACK');throw e}}
  ledger(uid){return this.db.prepare('SELECT * FROM ledger WHERE uid=? ORDER BY id').all(uid)}
  close(){this.db.close()}
};
