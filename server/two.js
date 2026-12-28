'use strict';
/* 저장소가 둘일 때의 새기기 (B-197 시험, 게임 서버는 쓰지 않는다). 금화는 A, 재료와 특성은 B에 있고 한 거래로 묶을 수 없다고 할 때도
   반만 되는 일이 없게 하는 순서다. 지금 설계는 한 저장소의 한 거래라서 이것이 필요 없다. 정말로 나눠야 할 때를 위한 것이다.
   1 B: 재료를 빼고 "잡아 둠"을 적는다   2 A: 금화를 빼고 "냈음"을 적는다   3 B: 특성을 새기고 "잡아 둠"을 지운다
   어디서 꺼져도 다시 켤 때 settle 이 끝까지 가거나 되돌린다. 기준은 A의 표 하나(paid)뿐이다: 냈으면 새기고, 안 냈으면 먼저 "취소"를 적어 늦게 온 결제를 막은 뒤 재료를 돌려준다 */
const{DatabaseSync}=require('node:sqlite');
class Two{constructor(a,b,stop=()=>{}){this.a=new DatabaseSync(a);this.b=new DatabaseSync(b);this.stop=stop;for(const d of[this.a,this.b])d.exec('PRAGMA journal_mode=WAL;PRAGMA synchronous=FULL;PRAGMA busy_timeout=3000');this.a.exec('CREATE TABLE IF NOT EXISTS gold(cid TEXT PRIMARY KEY,v INTEGER CHECK(v>=0));CREATE TABLE IF NOT EXISTS paid(n TEXT PRIMARY KEY,g INTEGER)');this.b.exec('CREATE TABLE IF NOT EXISTS mat(cid TEXT PRIMARY KEY,v INTEGER CHECK(v>=0));CREATE TABLE IF NOT EXISTS hold(n TEXT PRIMARY KEY,cid TEXT,id INTEGER,k TEXT,m INTEGER,g INTEGER);CREATE TABLE IF NOT EXISTS trait(n TEXT PRIMARY KEY,cid TEXT,id INTEGER,k TEXT)')}
  tx(d,f){d.exec('BEGIN IMMEDIATE');try{const r=f();d.exec('COMMIT');return r}catch(e){d.exec('ROLLBACK');throw e}}
  engrave(n,cid,id,k,m,g){const{a,b}=this;if(b.prepare('SELECT 1 FROM trait WHERE n=?').get(n))return'again';if(a.prepare('SELECT 1 FROM paid WHERE n=?').get(n)&&!b.prepare('SELECT 1 FROM hold WHERE n=?').get(n))return'no';this.stop(0);
    if(!this.tx(b,()=>b.prepare('SELECT 1 FROM hold WHERE n=?').get(n)?1:b.prepare('UPDATE mat SET v=v-? WHERE cid=? AND v>=?').run(m,cid,m).changes&&b.prepare('INSERT INTO hold VALUES(?,?,?,?,?,?)').run(n,cid,id,k,m,g).changes))return'mat';this.stop(1);this.pay(n,cid,g);this.stop(2);return this.end(n)}
  pay(n,cid,g){return this.tx(this.a,()=>{if(this.a.prepare('SELECT 1 FROM paid WHERE n=?').get(n))return 0;return this.a.prepare('UPDATE gold SET v=v-? WHERE cid=? AND v>=?').run(g,cid,g).changes&&this.a.prepare('INSERT INTO paid VALUES(?,?)').run(n,g).changes})}
  end(n){const{a,b}=this,h=b.prepare('SELECT * FROM hold WHERE n=?').get(n);if(!h)return'none';/* 안 냈으면 취소를 먼저 적는다 */a.prepare('INSERT OR IGNORE INTO paid VALUES(?,-1)').run(n);this.stop(3);const ok=a.prepare('SELECT g FROM paid WHERE n=?').get(n).g>=0;this.tx(b,()=>{if(!b.prepare('DELETE FROM hold WHERE n=?').run(n).changes)return;if(ok)b.prepare('INSERT INTO trait VALUES(?,?,?,?)').run(n,h.cid,h.id,h.k);else b.prepare('UPDATE mat SET v=v+? WHERE cid=?').run(h.m,h.cid)});this.stop(4);return ok?'ok':'gold'}
  settle(){return this.b.prepare('SELECT n FROM hold').all().map(r=>this.end(r.n))}
  close(){this.a.close();this.b.close()}}
module.exports=Two;
