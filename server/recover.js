'use strict';
/* 운영자 복구: 잃은 무기 하나를 원래 번호, 강화 수치, 특성 그대로 되돌린다. 무기, 특성, 돌려받는 금화, 두 장부가 한 묶음으로 바뀐다.
   정책 (시험판 후보. 운영자가 따로 확정하기 전에는 정식이 아니다):
     · 잃은 일(장부의 한 줄) 하나에 한 번. 되살린 무기를 또 팔면 그것은 새 일이고, 새 일로 다시 심사한다
     · kind 'sell' 실수로 판 것: 운영자가 확인하고, 그때 받은 금화를 모두 돌려받는다
     · kind 'bug'  서버 오류로 잃은 것: 책임 운영자가 적은 장애 기록(proof)이 바로 그 잃은 일(캐릭터, 무기, 장부 줄)을 증거의 이름과 함께 가리켜야 한다. 시각만 겹치는 것은 증거가 아니다.
       장애를 적은 사람, 청한 사람, 승인한 책임 운영자(lead)가 모두 달라야 한다
     · 정상으로 실패한 강화는 누가 승인해도 되살리지 않는다. 장부에 남은 "나온 수와 확률"이 정상 실패이면 거절한다: 같은 때에 서버 장애가 있었어도 그렇다. 수가 남지 않은 옛 줄도 가릴 수 없으므로 거절한다.
       성공했어야 하는데 부서졌다고 적힌 것(나온 수 < 확률)만 서버 오류로 볼 수 있다. 무기가 아닌 장비도 되살리지 않는다
   요청에는 무엇을 되살리는지가 빠짐없이 있어야 한다: req 요청 번호, cid 캐릭터의 영구 번호, uid, slot, id 무기 번호, of 잃은 장부 줄, kind, why.
     하나라도 지금의 장부와 다르면 하지 않는다: 지우고 다시 만든 캐릭터나, 다시 판 뒤의 옛 요청이 다른 것을 되살리지 않는다.
     같은 요청 번호가 다시 오면 처음 결과를 그대로 답한다. 까닭과 청한 사람까지 하나라도 다르면, 또는 모르는 칸이 있으면 거절한다.
   두 곳에 함께 적는 저장소(tail.js)에서는 복구도 두 곳에 모두 적은 다음에만 됐다고 답한다. 두 번째 기록에 적을 수 없으면 아무것도 바꾸지 않고 거절한다. 게임 서버가 켜져 있어도, 꺼져 있어도 같다.
   무엇이 있었는지는 장부에서만 읽는다: 운영자가 장비 이름이나 특성을 적어 넣을 수 없다. 판 무기는 그때 실제로 받은 금화를 도로 뺀다. 값을 하나씩 적기 전의 옛 줄에서 여러 개를 함께 팔아 그때 값을 알 수 없으면 되살리지 않는다.
   유저가 접속해 있어도 된다: 저장 번호가 바뀌어 서버가 들고 있던 옛 캐릭터는 적히지 않고, 다시 들어오면 되살린 것을 읽는다.
   node server/recover.js find 게임.db 계정 칸                          잃은 무기의 목록 (읽기만)
   OPS_PW=.. [OPS_PW2=..] node server/recover.js do 게임.db 운영자명부.json 요청.json 운영자 [책임운영자]     한 일과 거절한 일이 모두 게임.db.recover.log 에 남는다
     이어 적는 파일의 자리는 저장소에 적혀 있다. 옮겼으면 --tail 파일. 이어 적기를 한 번도 쓰지 않은 시험 저장소는 --single 을 붙여야 한다.
     --admit 파일.js: 서버를 켤 때와 같은 검사(저장소 => 까닭)를 복구 앞에서도 지나게 한다 (캐릭터 이전의 잠금) */
const Char=require('./char'),T=require('./gen/char'),TRAIT=require('./trait'),store$=require('./store'),{who,Ops,print}=require('./ops'),{Tail}=require('./tail'),LINE=require('./lineage');
const POLICY={v:2,kinds:['sell','bug']},FIELDS=['cid','uid','slot','id','of','kind','proof','why'],KEYS=['req',...FIELDS],sig=(q,by)=>JSON.stringify([...FIELDS.map(k=>q[k]??''),by]);
/* 부서졌다고 적힌 강화가 정상 실패인가. true 정상, false 성공했어야 하는 것, null 알 수 없음 (옛 줄) */
const fair=v=>Array.isArray(v.x)&&v.x.length===2&&v.x.every(n=>typeof n==='number'&&n>=0&&n<=1)?v.x[0]>=v.x[1]:null;
module.exports=recover;
/* 지금 캐릭터가 잃은 일들: [{of, id, k, t, how:'sell'|'boom', g 그때 받은 금화(모르면 null), back 이미 되살림, open 되살릴 수 있는 마지막 일}] */
recover.losses=(st,uid,slot)=>{let L=[];for(const l of st.ledger(uid)){if(l.slot!==slot)continue;const v=JSON.parse(l.v);if(l.kind==='del')L=[];else if(l.kind==='sell')for(const[id,k]of v.L)L.push({of:l.id,id,k,t:l.t,how:'sell',g:recover.paid(v,id)});else if(l.kind==='enh'&&v.r==='boom')L.push({of:l.id,id:v.id,k:v.from,t:l.t,how:'boom',g:0,fair:fair(v)});else if(l.kind==='fix'){const q=v.of?L.find(x=>x.of===v.of&&x.id===v.id):L.filter(x=>x.id===v.id).pop();if(q)q.back=true}}for(const x of L)x.open=!x.back&&L.filter(y=>y.id===x.id).pop()===x;return L};
function recover(st,q,gm,lead){q=q||{};const A=who(gm),B=who(lead),no=w=>({why:w}),str=(v,n)=>typeof v==='string'&&v.length>0&&v.length<=n;if(!A)return no('로그인한 운영자만 할 수 있어요');
  if(!str(q.req,64)||!/^[\w-]{6,64}$/.test(q.req)||!str(q.cid,64)||!str(q.uid,128)||![0,1,2].includes(q.slot)||!Number.isSafeInteger(q.id)||!Number.isSafeInteger(q.of)||!str(q.why,500))return no('요청에 빠진 것이 있어요: 요청 번호, 캐릭터 번호, 계정, 칸, 무기 번호, 잃은 장부 줄, 까닭');if(!POLICY.kinds.includes(q.kind))return no('실수로 판 것(sell)과 서버 오류(bug)만 되살릴 수 있어요');
  const extra=Object.keys(q).filter(k=>!KEYS.includes(k));if(extra.length)return no('요청에 모르는 칸이 있어요: '+extra.slice(0,5).join(', '));if(q.proof!=null&&q.kind!=='bug')return no('실수로 판 것에는 장애 기록을 적지 않아요');
  if(st.held())return no('열리지 않은 저장소예요 (backup.js accept)');{const w=LINE.active(st)||recover.admit&&recover.admit(st)/* 켜기 전에 물어보는 곳 (서버의 admit 과 같은 것) */;if(w)return no(String(w))}if(st.meta('tail')&&!(st.tail&&st.tail.need))return no('두 곳에 함께 적는 저장소예요. 이어 적는 파일 없이는 되살리지 않아요');
  const db=st.db,t=Date.now(),n0=w=>{db.exec('ROLLBACK');return no(w)};db.exec('BEGIN IMMEDIATE');try{
    const old=db.prepare("SELECT id,v FROM ledger WHERE kind='fix' AND json_extract(v,'$.req')=?").get(q.req);if(old){const v=JSON.parse(old.v);db.exec('ROLLBACK');return v.sig===sig(q,A.name)?{ok:true,again:true,w:v.k,g:-v.g,tr:v.tr||null,of:v.of,앞서:v.pre||0}:no('같은 요청 번호로 다른 내용이 왔어요')}
    const R=st.row(q.uid,q.slot);if(!R)return n0('없는 캐릭터예요');if(TRAIT.cidOf(q.uid,q.slot,R.d)!==q.cid)return n0('그 칸의 캐릭터가 요청한 캐릭터가 아니에요. 지우고 다시 만든 캐릭터일 수 있어요');
    const L=recover.losses(st,q.uid,q.slot),x=L.find(x=>x.of===q.of&&x.id===q.id);if(!x)return n0('그 장부 줄에서 이 무기를 잃은 기록이 없어요');if(x.back)return n0('이미 되살린 일이에요');if(!x.open)return n0('그 뒤에 다시 잃은 무기예요. 마지막으로 잃은 일로 다시 요청하세요');
    const it=Char.IT(x.k);if(!it||it.slot!=='w')return n0('무기만 되살릴 수 있어요');const c=new Char(q.uid,q.slot,R.d),d=c.d;if(c.find(q.id)||d.sid.includes(q.id))return n0('아직 있는 무기예요');
    let by2='',F=null;if(x.how==='boom'&&x.fair!==false)return n0(x.fair?'정상으로 실패한 강화예요. 서버 장애가 함께 있었어도 되살리지 않아요':'나온 수가 남지 않은 옛 강화 기록이라 서버 오류였는지 가릴 수 없어요. 되살리지 않아요');if(q.kind==='sell'){if(x.how!=='sell')return n0('강화에 실패해 사라진 무기는 되살리지 않아요. 서버 오류였다면 장애 기록과 책임 운영자의 승인이 필요해요')}
    else{if(!B||B.role!=='lead'||B.name===A.name||B.ops!==A.ops)return n0('서버 오류의 복구는 청한 사람이 아닌 책임 운영자가 함께 승인해야 해요');F=A.ops.d.faults.find(f=>f.id===q.proof);if(!F)return n0('장애 기록이 없어요');if(F.by===A.name)return n0('장애를 기록한 사람이 스스로 청할 수 없어요');if(F.by===B.name)return n0('장애를 기록한 사람이 스스로 승인할 수 없어요. 다른 책임 운영자의 승인이 필요해요');if(x.t<F.from||x.t>F.to||F.cid&&F.cid!==q.cid)return n0('그 장애와 상관없는 때나 캐릭터의 일이에요');if(!F.ev||!(F.loss||[]).some(l=>l.cid===q.cid&&l.id===q.id&&l.of===q.of))return n0('그 장애 기록이 이 잃은 일을 가리키지 않아요. 시각이 겹치는 것만으로는 증거가 되지 않아요');if(F.t<x.t)return n0('잃기 전에 적은 장애 기록이에요');by2=B.name}
    if(x.g==null)return n0(`여러 개를 함께 판 옛 기록이라 그때 받은 값을 알 수 없어요 (장부 ${x.of})`);if(d.bag.length>=T.BAG_MAX)return n0('가방에 빈칸이 없어요');if(d.gold<x.g)return n0(`판 값 ${x.g} 금화가 모자라요`);
    /* 그 일로 함께 사라진 특성: 거래 번호로, 번호가 없던 옛 줄은 같은 저장으로 짝을 찾는다 */const row=db.prepare('SELECT v,n FROM ledger WHERE id=?').get(x.of),tx=JSON.parse(row.v).n;let G=null,b=null,w=null;if(st.tr){b=st.tr.open(q.uid,q.slot,d);G=db.prepare("SELECT v,n FROM tled WHERE cid=? AND kind='gone' ORDER BY id DESC").all(b.cid).map(r=>({n:r.n,v:JSON.parse(r.v)})).find(r=>r.v.id===q.id&&(r.v.n?r.v.n===tx:r.n===row.n));G=G&&G.v}
    c.put(x.k,q.id);d.gold-=x.g;const n=Number(st.q.up.get().v),tag={of:x.of,req:q.req,by:A.name,...(by2?{by2,proof:q.proof,ev:{by:F.by,ev:F.ev,from:F.from,to:F.to,t:F.t,note:F.note,h:print(F)}}:{}),why:q.why},l=[st.led(t,q.uid,q.slot,'fix',{id:q.id,k:x.k,g:-x.g,...tag,cid:q.cid,kind:q.kind,pol:POLICY.v,tr:G?G.c:undefined,pre:L.filter(x=>x.back).length,sig:sig(q,A.name)},n)];
    if(G){b.s.tr[q.id]={c:G.c,k:G.k};b.add('fix',{id:q.id,w:x.k,c:G.c,k:G.k,...tag});w=st.tr.write(q.uid,q.slot,b,t,n)}
    st.q.put.run(q.uid,q.slot,JSON.stringify(d),t,n);if(recover.stop)recover.stop();/* 시험용 */st.done(n,t,[[q.uid,q.slot,d]],l,undefined,w||undefined);
    /* 앞서: 이 캐릭터가 지금까지 되살린 횟수. 되풀이하는지 심사하는 사람이 본다 */return{ok:true,w:x.k,g:x.g,tr:G?G.c:null,of:x.of,앞서:L.filter(x=>x.back).length}}catch(e){st.back();throw e}}
/* 그때 실제로 받은 금화. 하나만 판 옛 줄은 합계가 곧 그 값이고, 여럿을 판 옛 줄은 모르면 null */
recover.paid=(v,id)=>{const q=v.L.find(q=>q[0]===id);return Number.isInteger(q[2])?q[2]:v.L.length===1?v.g:null};recover.POLICY=POLICY;recover.fair=fair;
/* 이 저장소가 두 곳에 함께 적는 저장소면 그 파일에 끼어든다. 돌려주는 것: 까닭 ('' 됨) */
recover.join=(st,{tail='',single=false}={})=>{if(st.tail)return'';if(!st.meta('tail'))return single?'':tail?'이 저장소는 아직 그 파일에 이어 적은 적이 없어요. 게임 서버를 --tail 로 한 번 켜 주세요':'이어 적기 없이 쓰던 저장소예요. 두 곳에 적을 수 없어 되살리지 않아요 (시험 저장소면 --single)';try{st.tail=new Tail(st,tail||st.meta('tailfile'),{join:true});return''}catch(e){return'두 번째 기록에 적을 수 없어 되살리지 않아요: '+e.message}};
if(require.main===module){const fs=require('node:fs'),V=process.argv.slice(2),si=V.indexOf('--single'),single=si>=0&&!!V.splice(si,1),ti=V.indexOf('--tail'),tail=ti>=0?V.splice(ti,2)[1]||'없는 파일':'',ai=V.indexOf('--admit'),admit=ai>=0?V.splice(ai,2)[1]||'없는 파일':'',[op,f,a,b,gm,lead]=V;if(!['find','do'].includes(op)||!fs.existsSync(f||'')||!b){console.error('쓰기: node server/recover.js find 게임.db 계정 칸 | do 게임.db 운영자명부.json 요청.json 운영자 [책임운영자] [--tail 이어적는파일 | --single] [--admit 검사.js]');process.exit(2)}const s=new store$(f);let r;
  if(op==='find'){const R=s.row(a,+b);r=R?{ok:true,cid:TRAIT.cidOf(a,+b,R.d),잃은일:recover.losses(s,a,+b)}:{why:'없는 캐릭터예요'}}
  else{let q={};const log=o=>fs.appendFileSync(f+'.recover.log',JSON.stringify(Object.assign({t:new Date().toISOString(),by:gm||'',by2:lead||''},o))+'\n');try{const O=new Ops(a);q=JSON.parse(fs.readFileSync(b,'utf8'));if(admit)recover.admit=require(require('node:path').resolve(admit));const w=recover.join(s,{tail,single});r=w?{why:w}:recover(s,q,O.login(gm||'',process.env.OPS_PW||''),lead?O.login(lead,process.env.OPS_PW2||''):null)}catch(e){r={why:'되살리지 않음. 오류: '+e.message}}log({q,r})}
  s.close();console.log(JSON.stringify(r));process.exit(r.ok?0:1)}
