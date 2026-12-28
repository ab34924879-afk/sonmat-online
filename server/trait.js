'use strict';
/* 무기 특성의 저장 (B-197 시험). 캐릭터 저장과는 다른 표 세 개에 적는다. 캐릭터의 칸은 하나도 더하거나 바꾸지 않는다.
   tmat  재료 보유량. 캐릭터마다 한 줄
   trait 특성 기록. 무기 번호마다 한 줄
   tled  재료와 특성의 장부. 지우거나 고치지 않는다
   tcid  한 번이라도 쓴 캐릭터 번호의 명부. 캐릭터를 지워도 남는다. 몇 번째 저장에서 올렸는지(n)도 적어 이어 적기와 복원이 함께 나른다
   cid: 캐릭터 한 명의 번호. 계정과 칸에 캐릭터가 태어날 때 받은 씨앗(seed)을 섞어 만든다. 칸을 다시 써도 새 캐릭터는 다른 번호라 앞 캐릭터의 재료와 특성이 이어지지 않는다.
   TRAIT=1 로 켠 서버에서만 표를 만든다. 이미 표가 있는 저장소는 끈 채로 열어도 늘 함께 다룬다: 새기기, 재료 얻기, 특성 피해만 쉬고, 판매, 복구, 삭제, 백업, 감사는 특성 기록을 빠뜨리지 않는다 */
const C=require('node:crypto'),TR=require('../data/trait'),on=process.env.TRAIT==='1',K=['b','u','g','h'],J=x=>JSON.parse(JSON.stringify(x));
const cidOf=(uid,slot,d)=>C.createHash('sha256').update(`${uid}|${slot}|${d.seed}`).digest('hex').slice(0,24);
/* 새기기 비용의 판. 거래할 때의 판 번호를 장부에 함께 적고, 감사는 지금 비용이 아니라 그때의 판으로 본다.
   비용을 바꿀 때는 새 번호로 한 줄을 더한다. 이미 있는 줄은 고치지 않는다. 판 번호가 없는 옛 줄은 1이다 */
const RULE=1,RULES={1:{first:{mat:100,gold:50000},change:{mat:50,gold:20000},back:{mat:0,gold:5000}}};
/* 한 캐릭터의 특성 (서버가 들고 있는 것). n: 마지막으로 적힌 번호, log: 아직 적지 않은 장부 줄 */
class Box{
  constructor(cid,s,n){this.cid=cid;this.s=s||TR.fresh();this.n=n||0;this.log=[]}
  add(kind,v){this.log.push([kind,v])}
  material(m,R=Math.random){const k=!on||m.tmp?'':TR.kindOf(m.t);if(!k||R()>=TR.chance(m.t)||this.s.mat[k]>=1e6)return'';this.s.mat[k]++;this.add('mat',{k,n:1});return k}
  hit(id,dmg,t){return!on?dmg:TR.deal(this.s,id,dmg,t)}
  has(id){return Object.prototype.hasOwnProperty.call(this.s.tr,id)}
  /* n: 거래 번호. 캐릭터 장부의 같은 거래와 짝이 된다 */
  engrave(id,k,gold,n){if(!on)return{why:'지금은 특성을 새길 수 없어요'};const from=this.has(id)?this.s.tr[id].c:'',r=TR.engrave(this.s,id,k,gold);if(r.why)return r;this.add('trait',{n,id,k,from,how:r.how,m:r.mat,g:-r.gold,r:RULE});return Object.assign(r,{from})}
  /* 무기가 사라졌다: 기록을 지우고, 되살릴 수 있게 무엇이 새겨져 있었는지 장부에 남긴다. n: 잃은 거래의 번호 (캐릭터 장부의 같은 줄과 짝이 된다) */
  gone(id,w,why,n){if(!this.has(id))return;const t=this.s.tr[id];delete this.s.tr[id];this.add('gone',{n,id,w,why,c:t.c,k:t.k})}
  view(){return{mat:this.s.mat,tr:this.s.tr}}
}
/* 저장소에 붙는 부분. 모두 store.js 의 한 묶음(BEGIN IMMEDIATE) 안에서 부른다 */
class Shelf{
  /* 특성 표가 이미 있는 저장소인가 */static has(db){return!!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='trait'").get()}
  constructor(db){this.db=db;db.exec(`CREATE TABLE IF NOT EXISTS tmat(cid TEXT PRIMARY KEY,uid TEXT,slot INTEGER,b INTEGER,u INTEGER,g INTEGER,h INTEGER,n INTEGER);CREATE TABLE IF NOT EXISTS trait(cid TEXT,id INTEGER,cur TEXT,known TEXT,PRIMARY KEY(cid,id));
    CREATE TABLE IF NOT EXISTS tled(id INTEGER PRIMARY KEY,t INTEGER,cid TEXT,uid TEXT,slot INTEGER,kind TEXT,v TEXT,n INTEGER);CREATE INDEX IF NOT EXISTS tled_cid ON tled(cid);CREATE INDEX IF NOT EXISTS tled_sum ON tled(n) WHERE kind='sum';
    CREATE TABLE IF NOT EXISTS tcid(cid TEXT PRIMARY KEY,uid TEXT,slot INTEGER,t INTEGER,n INTEGER);CREATE INDEX IF NOT EXISTS ledger_del ON ledger(n) WHERE kind='del'`);
    if(!db.prepare('PRAGMA table_info(tcid)').all().some(c=>c.name==='n')){db.exec('ALTER TABLE tcid ADD COLUMN n INTEGER');if(db.prepare("SELECT 1 FROM sqlite_master WHERE name='meta'").get())db.exec("UPDATE tcid SET n=(SELECT v FROM meta WHERE k='seq')")/* 옛 줄은 지금 저장의 것으로: 밀려 있던 이어 적기가 한 번 나른다 */}db.exec('CREATE INDEX IF NOT EXISTS tcid_n ON tcid(n)');
    this.reg=db.prepare('INSERT OR IGNORE INTO tcid(cid,uid,slot,t,n) VALUES(?,?,?,?,?)');/* 잠긴 저장소(방아쇠가 막음)를 읽으려고 열 때는 채우지 못해도 연다. 빠진 번호는 registry()가 그대로 말한다 */try{this.filled=this.fill()}catch(e){if(e.errcode!==1811)throw e;try{db.exec('ROLLBACK')}catch(x){}this.filled=0}
    const q=s=>db.prepare(s);this.q={mat:q('SELECT * FROM tmat WHERE cid=?'),tr:q('SELECT id,cur,known FROM trait WHERE cid=? ORDER BY id'),pm:q('INSERT INTO tmat VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(cid) DO UPDATE SET b=excluded.b,u=excluded.u,g=excluded.g,h=excluded.h,n=excluded.n'),pt:q('INSERT INTO trait VALUES(?,?,?,?) ON CONFLICT(cid,id) DO UPDATE SET cur=excluded.cur,known=excluded.known'),dt:q('DELETE FROM trait WHERE cid=? AND id=?'),da:q('DELETE FROM trait WHERE cid=?'),dm:q('DELETE FROM tmat WHERE cid=?'),led:q('INSERT INTO tled(t,cid,uid,slot,kind,v,n) VALUES(?,?,?,?,?,?,?)')}}
  /* 새 캐릭터의 번호를 명부에 올린다. 지운 캐릭터까지 통틀어 이미 쓴 번호면 씨앗을 다시 뽑는다. 씨앗은 레벨 1에서만 새로 뽑는다 */
  born(uid,slot,d,t,n=null){while(!this.reg.run(cidOf(uid,slot,d),uid,slot,t,n).changes)d.seed=C.randomBytes(8).toString('hex');return[cidOf(uid,slot,d),uid,slot,t]}
  /* 명부에 없는 캐릭터를 채운다: 지금 있는 캐릭터와, 지울 때 장부에 남긴 마지막 모습(씨앗이 들어 있다)에서 번호를 다시 셈한다.
     명부가 생기기 전의 저장소와 특성을 끄고 켠 저장소를 위한 것이다. 이미 본 데까지(meta 의 tcid)는 다시 보지 않는다. 돌려주는 것: 채운 개수. 명부에서 빼는 일은 없다 */
  fill(){const db=this.db,one=s=>db.prepare(s).get();let c=0;if(!one("SELECT 1 FROM sqlite_master WHERE name='meta'"))return 0;const seq=()=>Number(one("SELECT v FROM meta WHERE k='seq'").v),at=()=>{const m=one("SELECT v FROM meta WHERE k='tcid'");return m?Number(m.v):-1};if(at()===seq())return 0;
    db.exec('BEGIN IMMEDIATE');try{const from=at(),to=seq();for(const r of db.prepare('SELECT uid,slot,data,t,n FROM chars WHERE n>?').iterate(from))c+=Number(this.reg.run(cidOf(r.uid,r.slot,JSON.parse(r.data)),r.uid,r.slot,r.t,r.n).changes);for(const r of db.prepare("SELECT * FROM ledger WHERE kind='del' AND n>?").iterate(from))c+=this.dead(r);
      db.prepare("INSERT INTO meta VALUES('tcid',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").run(to);db.exec('COMMIT');return c}catch(e){db.exec('ROLLBACK');throw e}}
  dead(r){const v=JSON.parse(r.v);return v.data&&v.data.seed?Number(this.reg.run(cidOf(r.uid,r.slot,v.data),r.uid,r.slot,r.t,r.n).changes):0}
  /* 명부의 감사: 살아 있는 캐릭터만이 아니라 지금까지 있었던 모든 캐릭터를 장부에서 다시 셈해, 빠진 번호와 두 번 쓴 번호를 찾는다 */
  registry(){const db=this.db,has=db.prepare('SELECT 1 FROM tcid WHERE cid=?'),seen=new Set(),o={명부:0,캐릭터:0,빠짐:0,두번씀:0,왜:[]},see=(cid,w)=>{o.캐릭터++;if(!has.get(cid)){o.빠짐++;if(o.왜.length<5)o.왜.push(w+' 명부에 없음')}if(seen.has(cid)){o.두번씀++;if(o.왜.length<5)o.왜.push(w+' 두 번 쓴 번호')}seen.add(cid)};
    for(const r of db.prepare('SELECT uid,slot,data FROM chars').iterate())see(cidOf(r.uid,r.slot,JSON.parse(r.data)),`${r.uid}/${r.slot}`);for(const r of db.prepare("SELECT id,uid,slot,v FROM ledger WHERE kind='del'").iterate()){const v=JSON.parse(r.v);if(v.data&&v.data.seed)see(cidOf(r.uid,r.slot,v.data),`장부 ${r.id}에서 지운 캐릭터`)}
    /* 특성 장부에만 남은 번호와, 새 캐릭터를 만든 횟수로도 따로 맞춰 본다 */const g=db.prepare('SELECT count(DISTINCT cid) n FROM tled WHERE cid NOT IN(SELECT cid FROM tcid)').get().n,born=db.prepare("SELECT count(*) n FROM ledger WHERE kind='new'").get().n;o.명부=db.prepare('SELECT count(*) n FROM tcid').get().n;if(g){o.빠짐+=g;o.왜.push(`특성 장부의 번호 ${g}개가 명부에 없음`)}if(born>o.명부){o.빠짐=Math.max(o.빠짐,born-o.명부);o.왜.push(`만든 캐릭터 ${born}명, 명부 ${o.명부}명`)}o.ok=!o.빠짐&&!o.두번씀;return o}
  /* 저장된 모양 그대로 */
  read(cid){const m=this.q.mat.get(cid),tr={};for(const r of this.q.tr.all(cid))tr[r.id]={c:r.cur,k:JSON.parse(r.known)};return{n:m?m.n:0,s:TR.clean({mat:m||{},tr})}}
  open(uid,slot,d){const cid=cidOf(uid,slot,d),r=this.read(cid);return new Box(cid,r.s,r.n)}
  /* 읽은 뒤에 다른 곳에서 바뀌지 않았나 */
  fresh(b){const m=this.q.mat.get(b.cid);return(m?m.n:0)===b.n}
  /* 바뀐 무기의 줄만 고친다. 돌려주는 것: 이어 적기에 넣을 것 */
  write(uid,slot,b,t,n){if(!b.log.length)return null;const l=[],s=b.s;this.q.pm.run(b.cid,uid,slot,...K.map(k=>s.mat[k]),n);for(const id of new Set(b.log.map(([,v])=>v.id).filter(Boolean)))if(b.has(id))this.q.pt.run(b.cid,id,s.tr[id].c,JSON.stringify(s.tr[id].k));else this.q.dt.run(b.cid,id);
    for(const[k,v]of b.log)l.push(this.line(t,b.cid,uid,slot,k,v,n));return{d:[[b.cid,uid,slot,J(s)]],l}}
  line(t,cid,uid,slot,kind,v,n){const a=[t,cid,uid,slot,kind,JSON.stringify(v)];return[Number(this.q.led.run(...a,n).lastInsertRowid),...a]}
  /* 캐릭터를 지운다: 재료와 특성은 지우고, 마지막 모습은 장부에 남긴다 */
  close(uid,slot,d,t,n){const cid=cidOf(uid,slot,d),r=this.read(cid);if(!r.n)return null;const x=this.line(t,cid,uid,slot,'close',{mat:r.s.mat,tr:r.s.tr},n);this.q.da.run(cid);this.q.dm.run(cid);return{d:[[cid,uid,slot,null]],l:[x]}}
  /* 이어 적은 것을 얹기: 문서 하나를 통째로 바꾼다 */
  replay(x,n){for(const r of x.r||[])this.reg.run(...r,n);/* 명부를 나르지 않던 옛 줄에서도 번호를 잃지 않게 한다 */for(const l of x.l)this.reg.run(l[2],l[3],l[4],l[1],n);
    for(const l of x.l)if(l[5]==='sum'){const v=JSON.parse(l[6]);this.db.prepare("DELETE FROM tled WHERE cid=? AND kind='mat' AND id BETWEEN ? AND ?").run(l[2],v.a,v.z)}for(const[cid,uid,slot,s]of x.d){this.q.da.run(cid);this.q.dm.run(cid);if(s){this.q.pm.run(cid,uid,slot,...K.map(k=>s.mat[k]),n);for(const id in s.tr)this.q.pt.run(cid,+id,s.tr[id].c,JSON.stringify(s.tr[id].k))}}for(const l of x.l)this.db.prepare('INSERT OR IGNORE INTO tled(id,t,cid,uid,slot,kind,v,n) VALUES(?,?,?,?,?,?,?,?)').run(...l,n)}
  /* 어느 저장(from) 뒤에 바뀐 것 모두를 조금씩(size줄) 나눠 준다. 번호는 저장 순서대로 커지므로 끝에서부터 어디까지인지 먼저 찾는다. 접은 줄(sum)만 옛 번호를 쓰므로 따로 찾는다. 명부는 그 사이에 만들고 지운 캐릭터까지 모두 담는다 */
  *late(from,size=2000){const db=this.db,who=new Map();let low=null;for(const r of db.prepare('SELECT id,kind,n FROM tled ORDER BY id DESC').iterate()){if(r.n<=from)break;low=r.id}
    let b=[];const row=r=>[r.id,r.t,r.cid,r.uid,r.slot,r.kind,r.v],see=r=>{if(!who.has(r.cid))who.set(r.cid,[r.uid,r.slot])};
    for(const r of db.prepare('SELECT cid,uid,slot,t FROM tcid WHERE n>? OR n IS NULL/* 언제 올렸는지 모르면 늘 나른다 */ ORDER BY n').iterate(from)){b.push([r.cid,r.uid,r.slot,r.t]);if(b.length>=size){yield{d:[],l:[],r:b};b=[]}}if(b.length)yield{d:[],l:[],r:b};b=[];
    for(const[q,a]of[[Shelf.SUMS,[from]],...(low==null?[]:[["SELECT * FROM tled WHERE id>=? AND kind!='sum' AND n>? ORDER BY id",[low,from]]])]){for(const r of db.prepare(q).iterate(...a)){see(r);b.push(row(r));if(b.length>=size){yield{d:[],l:b};b=[]}}if(b.length)yield{d:[],l:b};b=[]}
    for(const[cid,[uid,slot]]of who){const q=this.read(cid);b.push([cid,uid,slot,q.n?J(q.s):null]);if(b.length>=size){yield{d:b,l:[]};b=[]}}if(b.length)yield{d:b,l:[]}}
  /* 접은 줄 찾기. +id: 번호 순서로 장부를 처음부터 다 읽지 않고, 접은 줄만의 차례표(tled_sum)로 찾게 한다. 장부가 수백만 줄이면 저장마다 1초가 걸리느냐의 차이다 */
  static SUMS="SELECT * FROM tled WHERE kind='sum' AND n>? ORDER BY +id";
  /* 통째로 (작을 때와 시험용) */
  since(from){const o={d:[],l:[],r:[]};for(const x of this.late(from))for(const k in o)o[k].push(...(x[k]||[]));o.l.sort((a,b)=>a[0]-b[0]);return o}
  /* 잃은 일과 되살린 일의 짝: 무기를 잃을 때 특성도 사라졌으면, 그 일을 되살린 줄은 두 장부에 모두 있어야 하고 특성도 같아야 한다.
     무기만 되살아나고 특성이 빠졌거나, 특성만 되살아난 것을 찾는다. 거래 번호가 없던 옛 줄은 같은 저장(n)인 것으로 짝을 찾는다 */
  pair(rows,cid,no){let loss=[],fix=[];for(const r of rows){const v=JSON.parse(r.v);if(r.kind==='del'){loss=[];fix=[]}else if(r.kind==='sell')for(const[i]of v.L)loss.push({r,i,tx:v.n});else if(r.kind==='enh'&&v.r==='boom')loss.push({r,i:v.id,tx:v.n});else if(r.kind==='fix')fix.push({r,v,l:v.of?loss.find(x=>x.r.id===v.of&&x.i===v.id):loss.filter(x=>x.i===v.id).pop()})}
    const T=this.db.prepare("SELECT id,kind,v,n FROM tled WHERE cid=? AND kind IN('gone','fix') ORDER BY id").all(cid).map(r=>({r,v:JSON.parse(r.v)})),gone=T.filter(x=>x.r.kind==='gone'),back=new Set(T.filter(x=>x.r.kind==='fix'));
    for(const g of gone){const l=loss.find(x=>!x.g&&x.i===g.v.id&&(g.v.n?x.tx===g.v.n:x.r.n===g.r.n));if(l)l.g=g;else no(`특성 장부 ${g.r.id}: 무기를 잃은 기록이 없는데 특성이 사라짐`)}
    for(const f of fix){const b=[...back].find(x=>x.v.id===f.v.id&&(x.v.of?x.v.of===f.v.of:x.r.n===f.r.n)),g=f.l&&f.l.g;if(b)back.delete(b);if(g&&!b)no(`장부 ${f.r.id}: 무기 ${f.v.id}는 되살렸는데 새겨져 있던 특성(${g.v.c})이 빠짐`);else if(!g&&b)no(`장부 ${f.r.id}: 잃을 때 없던 특성을 되살림`);else if(g&&JSON.stringify([g.v.c,g.v.k])!==JSON.stringify([b.v.c,b.v.k]))no(`장부 ${f.r.id}: 잃은 특성과 되살린 특성이 다름`)}
    for(const b of back)no(`특성 장부 ${b.r.id}: 무기를 되살린 기록이 없는데 특성이 되살아남`)}
  /* 장부를 처음부터 다시 셈해 지금 기록과 견준다. d: 지금 캐릭터, gold: 캐릭터 장부의 줄들(같은 거래의 짝을 본다) */
  audit(uid,slot,d,gold){const cid=cidOf(uid,slot,d),bad=[],no=s=>bad.length<50&&bad.push('특성: '+s),S=TR.fresh(),now=this.read(cid).s,P=new Map();let tr=[];for(const r of gold)if(r.kind==='del')tr=[];else if(r.kind==='trait')tr.push(JSON.parse(r.v));
    for(const r of this.db.prepare('SELECT * FROM tled WHERE cid=? ORDER BY id').all(cid)){const v=JSON.parse(r.v),t=S.tr[v.id];if(r.kind==='mat')S.mat[v.k]+=v.n;else if(r.kind==='sum'){for(const k of K)S.mat[k]+=v[k]}else if(r.kind==='trait'){const how=!t?'first':t.k.includes(v.k)?'back':'change',R=RULES[v.r||1],c=R&&R[how];if(!R)no(`장부 ${r.id}: 모르는 비용 판 ${v.r}`);else if((t?t.c:'')!==v.from||v.how!==how||v.m!==c.mat||v.g!==-c.gold)no(`장부 ${r.id}의 비용이나 앞의 특성이 다름`);S.mat[v.k]-=v.m;if(S.mat[v.k]<0)no('재료가 0보다 적어짐');const q=S.tr[v.id]=t||{c:'',k:[]};q.c=v.k;if(!q.k.includes(v.k))q.k.push(v.k);P.set(v.n,v)}
      else if(r.kind==='gone'){if(!t||t.c!==v.c)no(`장부 ${r.id}: 없던 특성이 사라짐`);delete S.tr[v.id]}else if(r.kind==='fix'){if(t)no(`장부 ${r.id}: 있는 특성을 되살림`);S.tr[v.id]={c:v.c,k:v.k}}else no(`장부 ${r.id}: 지운 캐릭터의 기록이 이어짐`)}
    const f=s=>JSON.stringify([K.map(k=>s.mat[k]),Object.keys(s.tr).sort((a,b)=>a-b).map(i=>[i,s.tr[i].c,s.tr[i].k])]);if(f(S)!==f(now))no(`지금 ${f(now)}, 장부로는 ${f(S)}`);
    if(tr.length!==P.size)no(`금화를 낸 거래 ${tr.length}번, 새긴 거래 ${P.size}번`);for(const v of tr){const q=P.get(v.n);if(!q||q.g!==v.g||q.id!==v.id||q.k!==v.k)no('짝이 없는 거래 '+v.n)}
    this.pair(gold,cid,no);const ids=new Map();d.bag.forEach((k,i)=>ids.set(d.bid[i],k));d.store.forEach((k,i)=>ids.set(d.sid[i],k));for(const s in d.eid)ids.set(d.eid[s],d.eq[s]);for(const i in now.tr)if(!ids.has(+i))no(`없는 무기 ${i}에 특성이 남음`);return bad}
}
module.exports={on,RULE,RULES,TR,Box,Shelf,cidOf};
