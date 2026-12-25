'use strict';
/* 이어 적기: 백업과 백업 사이의 일을 잃지 않게, 저장할 때마다 같은 내용을 다른 파일에 한 줄씩 더 적는다 (다른 디스크를 가리키게 한다).
   복원은 마지막 백업 위에 이 줄들을 차례로 얹는다. 줄마다 어디서 어디까지인지와 앞줄까지의 지문이 있어, 빠지거나 바뀐 줄부터는 얹지 않고 어디서 멈췄는지 말한다.
   줄마다 저장소의 표식(d)이 있어 다른 저장소의 파일이나 복원하기 전의 파일은 붙지도 얹히지도 않는다.
   줄: {d:표식, a:이전 번호, b:이 줄의 번호, t, c:[[uid,slot,캐릭터]...], l:[장부 줄...], u:[계정...], h:지문} */
const fs=require('node:fs'),C=require('node:crypto');
const mark=(h,s)=>C.createHash('sha256').update(h).update(s).digest('hex').slice(0,24),b64=x=>x&&Buffer.from(x).toString('base64');
/* 성한 줄까지만 읽는다. bad: 멈춘 까닭 */
function read(file){const L=[];let h='',bytes=0,bad='';if(!fs.existsSync(file))return{L,h,bytes,bad};const raw=fs.readFileSync(file);let i=0;
  while(i<raw.length){const e=raw.indexOf(10,i);if(e<0){bad='쓰다 만 마지막 줄';break}const s=raw.toString('utf8',i,e),k=s.lastIndexOf('\t');if(k<0||mark(h,s.slice(0,k))!==s.slice(k+1)){bad=`${L.length+1}번째 줄이 처음과 달라요`;break}const o=JSON.parse(s.slice(0,k));if(L.length&&o.d!==L[0].d){bad=`${L.length+1}번째 줄은 다른 저장소의 것이에요`;break}if(L.length&&o.a!==L[L.length-1].b){bad=`${L.length+1}번째 줄 앞이 빠졌어요`;break}L.push(o);h=s.slice(k+1);i=bytes=e+1}
  return{L,h,bytes,bad}}
class Tail{
  /* sync: 줄마다 디스크까지 내려간 것을 확인한다 (전기가 끊겨도 남는다) */
  constructor(store,file,{sync=true}={}){this.s=store;this.sync=sync;this.err=0;this.n=0;this.d=store.id();const r=read(file);if(r.L.length&&r.L[0].d!==this.d)throw new Error('다른 저장소에서 이어 적던 파일이에요. 새 파일 이름을 쓰세요');if(r.bad&&!/^쓰다/.test(r.bad))throw new Error('이어 적던 파일이 이상해요: '+r.bad);this.fd=fs.openSync(file,'a');if(r.bad)fs.ftruncateSync(this.fd,r.bytes);/* 강제 종료로 반만 적힌 줄은 저장소에서 다시 가져온다 */
    this.h=r.h;this.at=r.L.length?r.L[r.L.length-1].b:-1;this.t=r.L.length?r.L[r.L.length-1].t:0;this.size=r.bytes;if(this.at>store.seq())throw new Error('이어 적던 파일이 저장소보다 앞서 있어요. 다른 저장소의 파일이 아닌지 보세요');if(this.at!==store.seq())this.catch()}
  put(o){const s=JSON.stringify(Object.assign({d:this.d},o)),h=mark(this.h,s),b=Buffer.from(s+'\t'+h+'\n');try{let k=0;while(k<b.length)k+=fs.writeSync(this.fd,b,k);if(this.sync)fs.fdatasyncSync(this.fd)}catch(e){try{fs.ftruncateSync(this.fd,this.size)}catch(x){}throw e}this.h=h;this.size+=b.length;this.at=o.b;this.t=o.t;this.n++}
  /* 저장소에는 있는데 여기 없는 것을 한 줄로 */
  catch(){const d=this.s.db,q=(s,...a)=>d.prepare(s).all(...a),from=this.at;this.put({a:from,b:this.s.seq(),t:Date.now(),c:q('SELECT uid,slot,data,t FROM chars WHERE n>?',from).map(r=>[r.uid,r.slot,JSON.parse(r.data),r.t]),l:q('SELECT * FROM ledger WHERE n>?',from).map(r=>[r.id,r.t,r.uid,r.slot,r.kind,r.v]),u:q('SELECT * FROM accounts WHERE n>?',from).map(r=>[r.uid,b64(r.salt),b64(r.hash),r.made])})}
  /* 저장이 확정된 바로 뒤에 부른다. 여기 적지 못해도 게임의 저장은 이미 된 것이다: 다음 번에 밀린 것까지 적는다 */
  add(b,t,c,l,u){try{if(this.at!==b-1)this.catch();else this.put({a:b-1,b,t,c,l,u})}catch(e){if(!this.err++)console.error('이어 적기',e.message)}}
  close(){fs.closeSync(this.fd)}
}
/* 복원한 저장소에 얹기. 돌려주는 것: 얹은 줄 수, 어디까지인지, 멈춘 까닭 */
function replay(store,file){const r=read(file),d=store.db,now=store.seq();let at=now,n=0,why=r.bad,T=0;if(r.L.length&&r.L[0].d!==store.id())return{n:0,at,t:0,why:'이 백업의 저장소에서 이어 적은 파일이 아니에요'};d.exec('BEGIN IMMEDIATE');try{for(const o of r.L){if(o.b<=at)continue;if(o.a>at){why='백업과 이어 적은 파일 사이가 비어 있어요';break}
      for(const[uid,s,h,made]of o.u||[])d.prepare('INSERT OR IGNORE INTO accounts(uid,salt,hash,made,n) VALUES(?,?,?,?,?)').run(uid,Buffer.from(s||'','base64'),Buffer.from(h||'','base64'),made,o.b);for(const[uid,slot,data,t]of o.c)store.put(uid,slot,data,t??o.t,o.b);for(const l of o.l)d.prepare('INSERT OR IGNORE INTO ledger(id,t,uid,slot,kind,v,n) VALUES(?,?,?,?,?,?,?)').run(...l,o.b);at=o.b;T=o.t;n++}
    store.seq(at);d.exec('COMMIT')}catch(e){d.exec('ROLLBACK');throw e}return{n,at,t:T,why}}
module.exports={Tail,read,replay};
