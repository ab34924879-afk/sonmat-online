'use strict';
/* 계보 책: 한 게임의 저장소는 언제나 하나만 쓰인다. 지금 맡은 저장소가 어느 것인지를 저장소 바깥의 작은 파일(lineage.db, 기본은 첫 백업 옆) 한 곳에 적는다.
   저장소를 되살리면 새 표식(id)을 받지만 계보(line, 맨 처음 저장소의 표식)는 이어진다. 여는 일(backup.js accept)은 이 책의 쓰기 잠금 안에서 "지금 맡은 것이 내 원본일 때만" 한 번 바뀐다:
   같은 원본에서 되살린 것이 여럿이어도, 잠긴 파일을 복사해도, 동시에 열어도 하나만 열린다. 물러난 저장소는 책에서 맡은 것이 아니므로 다시 열리지 않는다.
   맡은 파일의 자리와 파일 번호(ino)도 적는다: 쓰던 파일을 그대로 복사해 두 곳에서 켜면 복사한 쪽은 켜지지 않는다.
   책이 없어지면 켜지도 열지도 않는다. 확인하고 새 책을 묶는다 (backup.js book).
   켤 때만이 아니라 저장할 때마다 본다(hold): 저장을 확정하는 동안 책을 읽는 잠금을 쥐고 있으므로, 책을 바꾸는 일(accept)과 옛 저장소의 저장이 엇갈려 끼어들지 못한다. 책이 없어지거나, 읽을 수 없거나, 다른 저장소가 맡았거나,
   쓰던 파일이 옮겨졌으면 그 저장은 되지 않고 답도 나가지 않는다.
   막지 못하는 것: 백업과 책을 함께 다른 컴퓨터로 옮겨 그쪽에서 따로 여는 것. 두 컴퓨터가 같은 책을 볼 수 없기 때문이다 */
const fs=require('node:fs'),P=require('node:path'),{DatabaseSync}=(()=>{const w=process.emitWarning;process.emitWarning=()=>{};try{return require('node:sqlite')}finally{process.emitWarning=w}})();
/* 파일 하나의 표시: 파일 번호와 만든 때. 복사하면 달라지고, 이름을 바꾸거나 내용을 덮어써도 그대로다. 디스크 번호(dev)는 기계를 다시 켜면 바뀔 수 있어 적지 않고, 두 파일이 모두 있을 때만 견준다 */
const inst=s=>s.ino+':'+s.birthtimeNs,ino=f=>inst(fs.statSync(f,{bigint:true})),line=st=>st.meta('line')||st.id(),like=(was,now)=>!!was&&(was===now||!was.includes(':')&&was===now.split(':')[0])/* 12차까지의 책에는 파일 번호만 있다 */;
/* f가 책에 적힌 바로 그 파일인가. 적힌 자리에 같은 파일이 있으면 자리까지 같아야 한다: 한 파일을 두 이름(하드 링크)으로 열면 서로의 저장을 보지 못한다. '' 이면 맞음 */
function same(c,f){let a,b=null;try{a=fs.statSync(f,{bigint:true})}catch(e){return'파일이 없음'}if(!like(c.ino,inst(a)))return'다른 파일';try{b=fs.statSync(c.file,{bigint:true})}catch(e){}return b&&like(c.ino,inst(b))&&(a.dev!==b.dev||fs.realpathSync(f)!==fs.realpathSync(c.file))?'다른 자리':''}
class Book{
  constructor(file,make=false){const born=!fs.existsSync(file);if(born&&!make)throw new Error('계보 책이 없어요: '+file);this.f=P.resolve(file);const d=this.db=new DatabaseSync(file);try{d.exec(`PRAGMA busy_timeout=5000;PRAGMA synchronous=EXTRA;CREATE TABLE IF NOT EXISTS cur(line TEXT PRIMARY KEY,id TEXT,gen INTEGER,claim TEXT,file TEXT,ino TEXT,t INTEGER);CREATE TABLE IF NOT EXISTS log(line TEXT,gen INTEGER,how TEXT,was TEXT,id TEXT,by TEXT,why TEXT,file TEXT,t INTEGER)`)}catch(e){d.close();throw e}if(born){const h=fs.openSync(P.dirname(this.f),'r');try{fs.fsyncSync(h)}catch(e){}finally{fs.closeSync(h)}}}
  get(l){return this.db.prepare('SELECT * FROM cur WHERE line=?').get(l)||null}
  log(l){return this.db.prepare('SELECT * FROM log WHERE line=? ORDER BY rowid').all(l)}
  /* 잠금 안에서 f를 한다. f가 돌려준 것에 why가 있으면 되돌린다 */
  tx(f){const d=this.db;d.exec('BEGIN IMMEDIATE');try{const r=f();d.exec(r&&r.why?'ROLLBACK':'COMMIT');return r}catch(e){try{d.exec('ROLLBACK')}catch(x){}throw e}}
  /* 맡은 저장소를 바꿔 적는다 (잠금 안에서) */
  set(l,{id,claim='',file,how,by='',why=''}){const c=this.get(l),g=c&&c.id===id?c.gen:(c?c.gen:0)+1,t=Date.now();this.db.prepare('INSERT INTO cur VALUES(?,?,?,?,?,?,?) ON CONFLICT(line) DO UPDATE SET id=excluded.id,gen=excluded.gen,claim=excluded.claim,file=excluded.file,ino=excluded.ino,t=excluded.t').run(l,id,g,claim,file?P.resolve(file):'',file?ino(file):'',t);this.db.prepare('INSERT INTO log VALUES(?,?,?,?,?,?,?,?,?)').run(l,g,how,c?c.id:'',id,by,why,file?P.resolve(file):'',t);return g}
  close(){this.db.close()}}
const use=(file,make,f)=>{const b=new Book(file,make);try{return f(b)}finally{b.close()}};
/* 이 저장소가 지금 맡은 저장소인가. '' 이면 그렇다. 백업한 적이 없어 책이 없는 새 저장소와 메모리 저장소도 그렇다 */
function active(st){const f=st.file(),b=st.meta('book');if(!f||!b)return'';if(!fs.existsSync(b))return NONE(b);
  try{return use(b,false,B=>why(st,B.get(line(st)),f))||elder(st)}catch(e){return`계보 책을 읽을 수 없어요: ${b} (${e.message})`}}
const NONE=b=>`계보 책이 없어요: ${b}. 이 저장소가 지금 쓰는 하나뿐인 것인지 확인한 뒤 새 책을 묶어 주세요 (backup.js book)`;
function why(st,c,f){if(!c)return'계보 책에 이 저장소가 없어요. 확인한 뒤 책을 묶어 주세요 (backup.js book)';if(c.id!==st.id())return`이 저장소는 물러났어요. 지금 맡은 저장소: ${c.id} (${c.file})`;return same(c,f)?`맡은 파일을 복사했거나 옮긴 것이에요. 맡은 파일: ${c.file}. 정말로 옮긴 것이면 책을 다시 묶어 주세요 (backup.js book)`:''}
/* 잃었던 옛 책. 책을 잃은 동안 새 책을 묶었으면 옛 책의 자리를 저장소에 적어 둔다(elders). 그 책이 돌아오면 새 책과 말이 다를 수 있다.
   옛 책이 이 저장소나 이 저장소의 앞 세대(gens)를 맡은 것으로 적고 있으면 옛 책에 "옮김"이라고 적어 더 쓰이지 않게 하고(fix), 다른 저장소를 적고 있으면 어느 쪽이 맞는지 알 수 없으므로 까닭을 돌려준다: 저장하지 않는다. '' 이면 괜찮음 */
const list=(st,k)=>{try{const v=JSON.parse(st.meta(k)||'[]');return Array.isArray(v)?v:[]}catch(e){return[]}},GONE='옮김:';
function elder(st,{fix=true,L=list(st,'elders'),more=[]}={}){const me=[st.id(),...more,...list(st,'gens')],l=line(st);for(const p of L){if(!fs.existsSync(p))continue;let w='';try{w=use(p,false,B=>{const c=B.get(l);if(!c||c.id.startsWith(GONE))return'';if(!me.includes(c.id))return`잃었던 계보 책이 돌아왔는데 다른 저장소가 맡은 것으로 적혀 있어요: ${p}, ${c.id} (${c.file}). 어느 저장소가 맞는지 확인한 뒤 아닌 쪽의 책과 저장소를 떼어 두세요`;if(fix)B.tx(()=>{B.set(l,{id:GONE+st.meta('book'),how:'책을 옮김',why:'잃었던 책이 돌아옴'});return{}});return''})}catch(e){/* 읽을 수 없는 책은 아무도 쓸 수 없다 */if(/lock|busy/i.test(e.message))w='옛 계보 책을 확인하지 못함: '+e.message}if(w)return w}return''}
/* 저장을 확정하는 동안 맡은 자리를 쥔다. 저장소의 쓰기 잠금 안에서, 확정하기 앞에 부른다. 돌려주는 것: 놓는 일. 맡은 저장소가 아니면 오류(lost:true, tail:true): 부른 쪽이 저장을 되돌리고 아무에게도 됐다고 하지 않는다.
   책은 한 번 열어 두고, 책과 저장소의 파일이 그 자리에 그대로 있는지는 매번 본다. 책을 바꾸는 쪽은 읽는 잠금이 풀릴 때까지 기다린다 */
const FREE=()=>{};
function hold(st){const b=st.meta('book'),f=st.path;if(!b||!f)return FREE;const no=w=>Object.assign(new Error('저장소를 맡은 자리가 확인되지 않아 저장하지 않음: '+w),{lost:true,tail:true});let k=st.seat;
  try{let q;try{q=ino(b)}catch(e){throw no(NONE(b))}if(k&&(k.p!==b||k.no!==q)){drop(st);k=null}if(!k){const d=new DatabaseSync(b);try{d.exec('PRAGMA busy_timeout=2000');k={p:b,no:q,d,get:d.prepare('SELECT * FROM cur WHERE line=?'),line:line(st),old:list(st,'elders')}}catch(e){d.close();throw e}st.seat=k}
    if(ino(b)!==k.no)throw no('계보 책이 바뀌는 중이에요');k.d.exec('BEGIN');const w=st.inst&&ino(f)!==st.inst?'쓰던 저장소 파일이 옮겨졌거나 바뀌었어요: '+f:why(st,k.get.get(k.line),f);let v=w;if(!v&&k.old.length&&k.old.some(p=>fs.existsSync(p))&&!(v=elder(st,{L:k.old})))k.old=k.old.filter(p=>!fs.existsSync(p));if(v){k.d.exec('ROLLBACK');throw no(v)}return()=>{try{k.d.exec('COMMIT')}catch(e){drop(st)}}
  }catch(e){if(e.lost)throw e;drop(st);throw no(e.message)}}
function drop(st){const k=st.seat;st.seat=null;if(k)try{k.d.close()}catch(e){}}
/* 백업할 때: 처음이면 백업 옆에 책을 만들어 묶는다 */
function keep(st,dir){const f=st.file();if(!f)return'';if(st.meta('book')){const w=active(st);if(!w)spot(st,f);return w}const p=P.resolve(dir,'lineage.db'),l=line(st),r=use(p,true,B=>B.tx(()=>{const c=B.get(l);if(c)return c.id===st.id()&&!same(c,f)?{}:{why:'이 책에는 다른 저장소가 맡은 것으로 적혀 있어요: '+c.file};B.set(l,{id:st.id(),file:f,how:'처음'});return{}}));if(r.why)return r.why;st.meta('line',l);st.meta('book',p);spot(st,f);return''}
/* 맡은 파일의 자리와 표시를 저장소 안에도 적어 둔다 (백업에도 함께 담긴다). 책까지 잃은 뒤에도 원본이 그 자리에 살아 있는지 알 수 있다 */
function spot(st,f){const v=JSON.stringify({f:fs.realpathSync(f),ino:ino(f)});if(st.meta('spot')!==v)st.meta('spot',v)}
/* 이 저장소(st, 파일은 f)가 복사했거나 되살린 것이고 원본이 적어 둔 자리에 그대로 있으면 그 자리. 아니면 '' */
function origin(st,f){let q=null;try{q=JSON.parse(st.meta('spot')||'null')}catch(e){}if(!q||!q.f||!fs.existsSync(q.f)||!like(q.ino,ino(q.f))||like(q.ino,ino(f)))return'';return q.f}
module.exports={Book,use,line,ino,same,active,hold,drop,keep,spot,origin,elder,list,GONE};
