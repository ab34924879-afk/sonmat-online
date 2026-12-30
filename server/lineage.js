'use strict';
/* 계보 책: 한 게임의 저장소는 언제나 하나만 쓰인다. 지금 맡은 저장소가 어느 것인지를 저장소 바깥의 작은 파일(lineage.db, 기본은 첫 백업 옆) 한 곳에 적는다.
   저장소를 되살리면 새 표식(id)을 받지만 계보(line, 맨 처음 저장소의 표식)는 이어진다. 여는 일(backup.js accept)은 이 책의 쓰기 잠금 안에서 "지금 맡은 것이 내 원본일 때만" 한 번 바뀐다:
   같은 원본에서 되살린 것이 여럿이어도, 잠긴 파일을 복사해도, 동시에 열어도 하나만 열린다. 물러난 저장소는 책에서 맡은 것이 아니므로 다시 열리지 않는다.
   맡은 파일의 자리와 파일 번호(ino)도 적는다: 쓰던 파일을 그대로 복사해 두 곳에서 켜면 복사한 쪽은 켜지지 않는다.
   책이 없어지면 켜지도 열지도 않는다. 확인하고 새 책을 묶는다 (backup.js book).
   켤 때만이 아니라 저장할 때마다 본다(hold): 저장을 확정하는 동안 책을 읽는 잠금을 쥐고 있으므로, 책을 바꾸는 일(accept)과 옛 저장소의 저장이 엇갈려 끼어들지 못한다. 책이 없어지거나, 읽을 수 없거나, 다른 저장소가 맡았거나,
   쓰던 파일이 옮겨졌으면 그 저장은 되지 않고 답도 나가지 않는다.
   막지 못하는 것: 백업과 책을 함께 다른 컴퓨터로 옮겨 그쪽에서 따로 여는 것. 두 컴퓨터가 같은 책을 볼 수 없기 때문이다 */
const fs=require('node:fs'),C=require('node:crypto'),P=require('node:path'),{DatabaseSync}=(()=>{const w=process.emitWarning;process.emitWarning=()=>{};try{return require('node:sqlite')}finally{process.emitWarning=w}})();
/* 파일 하나의 표시: 파일 번호와 만든 때. 복사하면 달라지고, 이름을 바꾸거나 내용을 덮어써도 그대로다. 디스크 번호(dev)는 기계를 다시 켜면 바뀔 수 있어 적지 않고, 두 파일이 모두 있을 때만 견준다 */
const inst=s=>s.ino+':'+s.birthtimeNs,ino=f=>inst(fs.statSync(f,{bigint:true})),line=st=>st.meta('line')||st.id(),like=(was,now)=>!!was&&(was===now||!was.includes(':')&&was===now.split(':')[0])/* 12차까지의 책에는 파일 번호만 있다 */;
/* f가 책에 적힌 바로 그 파일인가. 적힌 자리에 같은 파일이 있으면 자리까지 같아야 한다: 한 파일을 두 이름(하드 링크)으로 열면 서로의 저장을 보지 못한다. '' 이면 맞음 */
function same(c,f){let a,b=null;try{a=fs.statSync(f,{bigint:true})}catch(e){return'파일이 없음'}if(!like(c.ino,inst(a)))return'다른 파일';try{b=fs.statSync(c.file,{bigint:true})}catch(e){}return b&&like(c.ino,inst(b))&&(a.dev!==b.dev||fs.realpathSync(f)!==fs.realpathSync(c.file))?'다른 자리':''}
class Book{
  constructor(file,make=false){const born=!fs.existsSync(file);if(born&&!make)throw new Error('계보 책이 없어요: '+file);this.f=P.resolve(file);const d=this.db=new DatabaseSync(file);try{d.exec(`PRAGMA busy_timeout=5000;PRAGMA synchronous=EXTRA;CREATE TABLE IF NOT EXISTS cur(line TEXT PRIMARY KEY,id TEXT,gen INTEGER,claim TEXT,file TEXT,ino TEXT,t INTEGER);CREATE TABLE IF NOT EXISTS log(line TEXT,gen INTEGER,how TEXT,was TEXT,id TEXT,by TEXT,why TEXT,file TEXT,t INTEGER);CREATE TABLE IF NOT EXISTS tails(line TEXT PRIMARY KEY,id TEXT,file TEXT,t INTEGER)`)}catch(e){d.close();throw e}if(born){const h=fs.openSync(P.dirname(this.f),'r');try{fs.fsyncSync(h)}catch(e){}finally{fs.closeSync(h)}}}
  get(l){return this.db.prepare('SELECT * FROM cur WHERE line=?').get(l)||null}
  log(l){return this.db.prepare('SELECT * FROM log WHERE line=? ORDER BY rowid').all(l)}
  /* 맡은 저장소(id)가 지금 함께 적고 있는 이어 적은 파일. 모르면 '' */
  tail(l,id){const r=this.db.prepare('SELECT file FROM tails WHERE line=? AND id=?').get(l,id);return r?r.file:''}
  note(l,id,file){if(file)this.db.prepare('INSERT INTO tails VALUES(?,?,?,?) ON CONFLICT(line) DO UPDATE SET id=excluded.id,file=excluded.file,t=excluded.t').run(l,id,file,Date.now());else this.db.prepare('DELETE FROM tails WHERE line=?').run(l)}
  /* 잠금 안에서 f를 한다. f가 돌려준 것에 why가 있으면 되돌린다 */
  tx(f){const d=this.db;d.exec('BEGIN IMMEDIATE');try{const r=f();d.exec(r&&r.why?'ROLLBACK':'COMMIT');return r}catch(e){try{d.exec('ROLLBACK')}catch(x){}throw e}}
  /* 맡은 저장소를 바꿔 적는다 (잠금 안에서) */
  set(l,{id,claim='',file,how,by='',why=''}){const c=this.get(l),g=c&&c.id===id?c.gen:(c?c.gen:0)+1,t=Date.now();this.db.prepare('INSERT INTO cur VALUES(?,?,?,?,?,?,?) ON CONFLICT(line) DO UPDATE SET id=excluded.id,gen=excluded.gen,claim=excluded.claim,file=excluded.file,ino=excluded.ino,t=excluded.t').run(l,id,g,claim,file?P.resolve(file):'',file?ino(file):'',t);this.db.prepare('INSERT INTO log VALUES(?,?,?,?,?,?,?,?,?)').run(l,g,how,c?c.id:'',id,by,why,file?P.resolve(file):'',t);return g}
  close(){this.db.close()}}
const use=(file,make,f)=>{const b=new Book(file,make);try{return f(b)}finally{b.close()}};
/* 이 저장소가 지금 맡은 저장소인가. '' 이면 그렇다. 백업한 적이 없어 책이 없는 새 저장소와 메모리 저장소도 그렇다 */
function active(st){const f=st.file(),b=st.meta('book');if(!f||!b)return'';if(!fs.existsSync(b))return NONE(b);
  try{return use(b,false,B=>why(st,B.get(line(st)),f))||elder(st)||behind(st)}catch(e){return`계보 책을 읽을 수 없어요: ${b} (${e.message})`}}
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
function drop(st){const k=st.seat;st.seat=null;if(k){try{k.d.close()}catch(e){}for(const q of k.mk||[])if(q)try{fs.closeSync(q.fd)}catch(e){}}}
/* 확정 기준: 맡은 저장소가 어디까지 저장했는지(번호 b와 두 번째 기록의 그 줄의 지문 h)를 계보 책 옆의 작은 파일(책이름.계보.mark)에 적는다. 저장을 확정하기 바로 앞에 적고 디스크까지 내린 다음에야 유저에게 됐다고 한다.
   그래서 됐다고 한 마지막 저장의 번호는 저장소와 두 번째 기록 말고도 여기에 남는다. 되살리기, 확인, 열기가 이것과 견준다: 옛 백업과 옛 기록이 저희끼리 맞아도 그 뒤에 저장이 더 있었으면 마지막이라고 하지 않는다.
   확정하지 못하고 꺼지면 기준이 저장소보다 한 번 앞설 수 있다 (뒤처지는 일은 없다). 내용은 담지 않으므로 이것만으로 잃은 거래를 되찾지는 못한다. 책, 기준, 두 번째 기록을 한꺼번에 옛것으로 되돌리면 알 수 없다 */
/* 자리는 둘 이상일 수 있다: 저장소의 meta marks 에 폴더를 더 적으면(also) 그곳에도 같은 것을 적는다. 다른 디스크를 가리키게 한다. 차례로 적으므로 도중에 꺼지면 하나 차이가 날 수 있고, 한쪽만 옛것으로 되돌아갔으면 나머지가 더 크다: 언제나 큰 쪽을 믿는다 */
const SIZE=192,sum=(d,b,h)=>C.createHash('sha256').update(d+'|'+b+'|'+h).digest('hex').slice(0,16),spots=(st,b=st.meta('book'),l=line(st))=>[b+'.'+l+'.mark',...list(st,'marks').map(d=>P.join(d,l+'.mark'))];
function peek(f){try{const o=JSON.parse(fs.readFileSync(f,'utf8'));return o&&o.v===1&&typeof o.d==='string'&&Number.isSafeInteger(o.b)&&typeof o.h==='string'&&sum(o.d,o.b,o.h)===o.k?o:null}catch(e){return null}}
/* 이 저장소(st)의 책에 적힌, 저장소 of 의 기준. 없거나 상했으면 null, 같은 번호에 지문이 서로 다르면 {odd:까닭}. all: 다른 저장소의 것도 */
function read(st,of,b){let m=null;for(const f of spots(st,b)){const o=peek(f);if(!o||o.d!==of)continue;if(m&&m.b===o.b&&m.h!==o.h)return{d:of,b:o.b,h:'',odd:`확정 기준 두 곳의 지문이 서로 다름 (${o.b}번)`};if(!m||o.b>m.b)m=o}return m}
const BEHIND=(m,n)=>`저장소가 확정 기준보다 뒤처져 있어요 (저장소 ${n}번, 기준 ${m.b}번): 옛 파일로 바뀌었거나 저장을 잃었어요. 백업과 이어 적은 파일로 되살려 주세요`;
/* 저장소의 쓰기 잠금 안에서, 맡은 자리(hold)를 쥔 채로 부른다. 적지 못하면 오류이고 저장도 되지 않는다. 기준이 이미 더 앞서 있으면 이 저장소가 옛것이므로 역시 오류다 (back 은 방금 적은 것을 되돌릴 때). save: 새 저장을 확정할 때. 같은 번호가 지문과 함께 이미 적혀 있으면 그 번호의 다른 저장이 됐다고 한 것이므로 역시 거절한다: 한 번 뒤처진 옛 파일을 이어 적는 파일 없이 켠 것이다.
   돌려주는 것: 앞의 기준 */
function mark(st,n,h,{back=false,save=false}={}){const k=st.seat,b=st.meta('book');if(!k||!b||!st.path)return null;const d=st.id(),L=k.mk||(k.mk=[]),o={v:1,d,b:n,h:h||''},B=Buffer.from(JSON.stringify({...o,k:sum(d,n,o.h)}).padEnd(SIZE-1)+'\n');let was=null;
  try{for(const[i,f]of spots(st,b,k.line).entries()){let q=L[i],at=null;try{at=fs.statSync(f).ino}catch(e){}if(!q||q.f!==f||q.ino!==at){if(q)try{fs.closeSync(q.fd)}catch(e){}L[i]=null;const fd=fs.openSync(f,fs.constants.O_RDWR|fs.constants.O_CREAT);q=L[i]={f,fd,ino:fs.fstatSync(fd).ino};if(at==null){const w=fs.openSync(P.dirname(f),'r');try{fs.fsyncSync(w)}catch(e){}finally{fs.closeSync(w)}}}
      /* 다른 프로그램(운영자 복구)도 적으므로 적기 전마다 다시 읽는다 */const m=peek(f);if(m&&m.d===d){if(!back&&(m.b>n||save&&m.b===n&&m.h))throw Object.assign(new Error(BEHIND(m,n)),{old:true});if(!was||m.b>was.b)was=m}}
    for(const q of L){fs.writeSync(q.fd,B,0,B.length,0);fs.fdatasyncSync(q.fd)}return was}
  catch(e){throw Object.assign(new Error((e.old?'':'어디까지 저장했는지(확정 기준)를 적지 못해 저장하지 않음: ')+e.message),{code:e.code,tail:true})}}
/* 켤 때: 저장소가 기준보다 뒤처졌는가. 하나까지는 확정하기 직전에 꺼진 것일 수 있다: 그 줄이 두 번째 기록에 있으면 이어 적기를 붙일 때 얹힌다 (tail.js). 얹은 뒤에도 뒤처져 있으면 그때 거절한다 */
function behind(st,n=1){const m=st.path&&st.meta('book')?read(st,st.id()):null,q=st.seq();return m&&m.b>q+(m.h?n:1)?BEHIND(m,q):''}
/* 기준을 적을 폴더를 하나 더 */
function also(st,dir){const L=list(st,'marks'),p=P.resolve(dir);if(!fs.existsSync(p))throw new Error('폴더가 없어요: '+p);if(!L.includes(p)){st.meta('marks',JSON.stringify([...L,p]));found(st,true)}}
/* 기준이 없거나 이 저장소의 것이 아니면 지금의 번호로 적는다: 책을 처음 묶었을 때, 예전 판에서 올라왔을 때 */
function found(st,force=false){const b=st.meta('book');if(!b||!force&&read(st,st.id()))return;const d=st.db;d.exec('BEGIN IMMEDIATE');let free=null;try{free=hold(st);if(force||!read(st,st.id()))mark(st,st.seq(),st.meta('tail'));d.exec('COMMIT')}catch(e){try{d.exec('ROLLBACK')}catch(x){}throw e}finally{if(free)free()}}
/* 새 책 쪽지: 책을 잃고 새 책을 묶을 때 옛 책이 있던 자리 옆에 어느 책으로 갔는지 남긴다(옛책이름.계보.next). 옛 책이 자리에 없는 동안, 같은 옛 책을 가리키는 다른 복사본이 또 다른 새 책을 묶어 저장소가 둘이 되는 것을 막는다. 모르면 '' */
const slip=(p,l)=>p+'.'+l+'.next',next=(p,l)=>{try{return String(JSON.parse(fs.readFileSync(slip(p,l),'utf8')).p||'')}catch(e){return''}};
function leave(p,l,to){const f=slip(p,l),t=f+'.tmp';if(!fs.existsSync(P.dirname(p)))return;const h=fs.openSync(t,'w');try{fs.writeSync(h,JSON.stringify({p:to}));fs.fsyncSync(h)}finally{fs.closeSync(h)}fs.renameSync(t,f);const w=fs.openSync(P.dirname(p),'r');try{fs.fsyncSync(w)}catch(e){}finally{fs.closeSync(w)}}
/* 백업할 때: 처음이면 백업 옆에 책을 만들어 묶는다 */
function keep(st,dir){const f=st.file();if(!f)return'';if(st.meta('book')){const w=active(st);if(!w){spot(st,f);found(st)}return w}const p=P.resolve(dir,'lineage.db'),l=line(st),r=use(p,true,B=>B.tx(()=>{const c=B.get(l);if(c)return c.id===st.id()&&!same(c,f)?{}:{why:'이 책에는 다른 저장소가 맡은 것으로 적혀 있어요: '+c.file};B.set(l,{id:st.id(),file:f,how:'처음'});B.note(l,st.id(),st.meta('tailfile'));return{}}));if(r.why)return r.why;st.meta('line',l);st.meta('book',p);spot(st,f);found(st);return''}
/* 이 저장소가 지금 어느 파일에 함께 적는지를 책에 적는다. 이어 적는 파일을 새로 바꾼 뒤 저장소를 잃어도, 되살린 것을 여는 순간에 진짜 끝이 있는 파일을 찾을 수 있다. 새 파일에 첫 저장을 하기 전에 부른다 */
function tell(st,file){const b=st.meta('book'),l=line(st);if(!b||!st.file())return;use(b,false,B=>{const c=B.get(l);if(!c||c.id!==st.id()||B.tail(l,c.id)===(file||''))return;B.tx(()=>{const c=B.get(l);if(c&&c.id===st.id())B.note(l,c.id,file);return{}})})}
/* 맡은 파일의 자리와 표시를 저장소 안에도 적어 둔다 (백업에도 함께 담긴다). 책까지 잃은 뒤에도 원본이 그 자리에 살아 있는지 알 수 있다 */
function spot(st,f){const v=JSON.stringify({f:fs.realpathSync(f),ino:ino(f)});if(st.meta('spot')!==v)st.meta('spot',v)}
/* 이 저장소(st, 파일은 f)가 복사했거나 되살린 것이고 원본이 적어 둔 자리에 그대로 있으면 그 자리. 아니면 '' */
function origin(st,f){let q=null;try{q=JSON.parse(st.meta('spot')||'null')}catch(e){}if(!q||!q.f||!fs.existsSync(q.f)||!like(q.ino,ino(q.f))||like(q.ino,ino(f)))return'';return q.f}
module.exports={Book,use,line,ino,same,active,hold,drop,mark,read,behind,also,found,keep,tell,spot,origin,elder,list,slip,next,leave,GONE};
