'use strict';
/* 운영자 명부 (시험판). 게임 저장소와 따로 된 파일 하나에 운영자(이름, 비밀번호의 지문, 맡은 일)와 확인된 서버 장애의 기록을 둔다.
   맡은 일: gm 복구를 청한다 / lead 장애를 기록하거나, 서버 오류 복구를 승인한다. 장애를 적은 사람, 복구를 청한 사람, 승인한 사람은 모두 달라야 한다 (recover.js)
   정식 운영자 계정과는 아무 관계가 없다. 정식에서 무엇으로 로그인할지는 따로 정한다 */
const fs=require('node:fs'),C=require('node:crypto'),IN=new WeakMap();
const hash=(pw,salt)=>C.scryptSync(String(pw),Buffer.from(salt,'hex'),32).toString('hex');
class Ops{
  constructor(file){this.f=file;this.d=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{ops:{},faults:[]}}
  write(){const t=this.f+'.tmp',h=fs.openSync(t,'w',0o600);try{fs.writeSync(h,JSON.stringify(this.d));fs.fsyncSync(h)}finally{fs.closeSync(h)}fs.renameSync(t,this.f)}
  add(name,pw,role){if(!/^[\w가-힣-]{2,24}$/.test(name)||String(pw).length<8||!['gm','lead'].includes(role))throw new Error('이름, 비밀번호(8자부터), 맡은 일(gm, lead)을 확인하세요');if(Object.prototype.hasOwnProperty.call(this.d.ops,name))throw new Error('이미 있는 운영자예요');const salt=C.randomBytes(16).toString('hex');this.d.ops[name]={salt,hash:hash(pw,salt),role};this.write()}
  /* 로그인. 돌려주는 증표는 이 프로그램 안에서만 통하고, 흉내 낸 것은 통하지 않는다 */
  login(name,pw){const o=Object.prototype.hasOwnProperty.call(this.d.ops,name)?this.d.ops[name]:null,h=hash(pw,o?o.salt:'00');if(!o||!C.timingSafeEqual(Buffer.from(h),Buffer.from(o.hash)))return null;const k=Object.freeze({name});IN.set(k,{name,role:o.role,ops:this});return k}
  /* 확인된 서버 장애: from부터 to까지. note에는 무엇으로 확인했는지.
     loss 이 장애로 잃은 것이 확인된 일들 [{cid 캐릭터의 영구 번호, id 무기 번호, of 잃은 장부 줄}], ev 증거의 이름(서버 기록의 자리, 오류 번호). 이 둘이 없는 기록은 메모일 뿐이고 복구의 증거가 되지 않는다 */
  fault(k,{from,to,cid='',note,loss=[],ev=''}){const w=IN.get(k);if(!w||w.role!=='lead'||w.ops!==this)return{why:'장애는 책임 운영자만 기록할 수 있어요'};if(!(Number.isSafeInteger(from)&&Number.isSafeInteger(to)&&from<=to&&to-from<=864e5))return{why:'장애 시각을 확인하세요 (하루까지)'};if(!note||String(note).length<5)return{why:'무엇으로 확인했는지 적어 주세요'};if(!Array.isArray(loss)||loss.length>1000||loss.some(l=>!l||typeof l.cid!=='string'||!l.cid||!Number.isSafeInteger(l.id)||!Number.isSafeInteger(l.of)))return{why:'잃은 일을 확인하세요: 캐릭터의 영구 번호, 무기 번호, 잃은 장부 줄'};if(loss.length&&String(ev).trim().length<5)return{why:'잃은 일을 잇는 증거의 이름(서버 기록의 자리, 오류 번호)을 적어 주세요'};/* 같은 저장 파일을 두 프로그램이 고칠 때 앞의 것을 지우지 않게 다시 읽는다 */if(fs.existsSync(this.f))this.d=JSON.parse(fs.readFileSync(this.f,'utf8'));const id='F'+(this.d.faults.length+1);this.d.faults.push({id,from,to,cid,note:String(note).slice(0,500),loss:loss.map(l=>({cid:l.cid,id:l.id,of:l.of})),ev:String(ev).trim().slice(0,200),by:w.name,t:Date.now()});this.write();return{ok:true,id}}
}
/* 장애 기록 한 줄의 지문: 되살린 장부 줄에 함께 남긴다 */const print=f=>C.createHash('sha256').update(JSON.stringify([f.id,f.from,f.to,f.cid,f.note,f.loss||[],f.ev||'',f.by,f.t])).digest('hex').slice(0,24);
const who=k=>k&&typeof k==='object'&&IN.get(k)||null;
module.exports={Ops,who,print};
