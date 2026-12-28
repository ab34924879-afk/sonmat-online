'use strict';
/* 감사: 장부를 처음부터 다시 셈해서 지금 캐릭터가 가진 것과 같은지 본다. 읽기만 하고 아무것도 고치지 않는다.
   다르면 어디가 다른지 알려 줄 뿐이다: 고치는 것은 운영자가 확인한 뒤 되돌리는 거래를 새로 하는 일이다.
   장비 번호는 캐릭터 안에서 하나뿐이고 다시 쓰이지 않는다. 캐릭터 밖에서의 이름은 "계정/칸/번호"다.
   쓰기: node server/audit.js 파일.db */
const Char=require('./char');
const add=(o,k,n)=>{o[k]=(o[k]||0)+n;if(!o[k])delete o[k]},CK=o=>o.k==='anti'?'anti':o.k==='mpot'?'mp':o.k==='spot'?'spd':o.k==='spot0'?'spd0':(g=>g===1?'hp':g===0?'hp0':'hp'+g)(o.g??1);
/* rows: [{id,kind,v}] 적힌 순서대로. d: 지금 캐릭터. 돌려주는 것: 어긋난 것의 목록 (없으면 []) */
module.exports=function audit(rows,d){const bad=[],no=(id,s)=>{if(bad.length<50)bad.push(`${id?'장부 '+id+': ':''}${s}`)};let S=null,seq=null;const seen=new Set();
  const make=(id,i,k)=>{if(!i||seen.has(i))no(id,`장비 번호 ${i}를 다시 씀`);seen.add(i);S.it[i]=k},gone=(id,i,k)=>{if(!(i in S.it))no(id,`없는 장비 ${i}가 나감`);else if(S.it[i]!==k)no(id,`장비 ${i}가 ${S.it[i]}인데 ${k}로 나감`);delete S.it[i]};
  for(const r of rows){const v=typeof r.v==='string'?JSON.parse(r.v):r.v,id=r.id;if(r.kind==='new'){if(S)no(id,'시작 기록이 둘');S=JSON.parse(JSON.stringify(v));for(const i in S.it)seen.add(+i);S.mk=S.mk||{};S.mw={};for(const o of[S.cons,S.sc,S.mk])for(const k in o)if(!o[k])delete o[k];continue}if(!S)return['시작 기록이 없음'];
    if(v&&v.n&&v.g0!=null){if(v.g0!==S.gold)no(id,`거래 앞의 금화 ${v.g0}, 셈한 금화 ${S.gold}`);if(seq!=null&&v.s!==seq+1)no(id,`순번 ${seq} 다음에 ${v.s}`);seq=v.s}
    switch(r.kind){case'pick':if(v.k==='gold')S.gold+=v.n;else if(v.k==='item'){if(Char.BAGLESS.has(v.it))add(S.cons,v.it,1);else make(id,v.q,v.it)}else add(S.cons,CK(v),v.n);break;
      case'use':add(S.cons,v.k,-1);break;case'cls':if(v.w)make(id,v.id,v.w);break;
      case'buy':S.gold+=v.g;if(v.I){if(v.I.length!==v.q)no(id,'산 개수와 번호의 개수가 다름');for(const i of v.I)make(id,i,v.k)}else add(S.cons,v.k,v.q);break;
      case'mark':if(S.mw[v.k]===v.w)no(id,`증표 ${v.k}를 같은 구간에 두 번 받음`);S.mw[v.k]=v.w;add(S.mk,v.k,1);break;case'swap':add(S.mk,v.b,-v.u);make(id,v.id,v.k);break;
      case'sell':S.gold+=v.g;for(const[i,k]of v.L)gone(id,i,k);break;
      case'board':case'unboard':{const n=r.kind==='board'?-v.n:v.n;if(v.k==='gold')S.gold+=n;else add(S.cons,v.k,n);break}
      case'grad':if(S.grad)no(id,'졸업 선물을 두 번 받음');S.grad=1;S.gold+=v.gold;for(const k in v.cons)add(S.cons,k,v.cons[k]);break;case'spd0':add(S.cons,'spd0',-v.n);break;
      case'in':case'out':{const s=r.kind==='in'?1:-1;S.gold+=v.g;S.bank-=v.g;for(const k in v.c){add(S.cons,k,-s*v.c[k]);add(S.sc,k,s*v.c[k])}break}
      case'enh':for(const k of v.u)add(S.cons,k,-1);if(S.it[v.id]!==v.from)no(id,`강화 앞의 장비 ${v.from}, 셈한 것 ${S.it[v.id]}`);if(v.k)S.it[v.id]=v.k;else delete S.it[v.id];break}
    if(v&&v.g1!=null&&v.g1!==S.gold)no(id,`거래 뒤의 금화 ${v.g1}, 셈한 금화 ${S.gold}`);if(S.gold<0||S.bank<0||[S.cons,S.sc,S.mk].some(o=>Object.values(o).some(n=>n<0)))no(id,'0보다 적어짐')}
  if(!S)return['시작 기록이 없음'];const all=[...d.bid,...d.sid,...Object.values(d.eid)],A=Char.assets(d);if(new Set(all).size!==all.length)no(0,'같은 장비 번호가 두 곳에 있음');if(d.bag.length!==d.bid.length||d.store.length!==d.sid.length)no(0,'물건과 번호의 개수가 다름');
  for(const k of['gold','bank'])if(A[k]!==S[k])no(0,`${k==='gold'?'금화':'맡긴 금화'} ${A[k]}, 장부로는 ${S[k]}`);for(const w of['cons','sc','mk','it'])for(const k of new Set([...Object.keys(A[w]),...Object.keys(S[w])]))if((A[w][k]||0)!==(S[w][k]||0))no(0,`${{cons:'소모품',sc:'맡긴 소모품',mk:'증표',it:'장비'}[w]} ${k}: ${A[w][k]||'없음'}, 장부로는 ${S[w][k]||'없음'}`);
  return bad};
module.exports.all=store=>{const L=[];for(const c of store.db.prepare('SELECT uid,slot,data FROM chars').all())L.push({uid:c.uid,slot:c.slot,bad:module.exports(store.db.prepare('SELECT id,kind,v FROM ledger WHERE uid=? AND slot=? ORDER BY id').all(c.uid,c.slot),new Char(c.uid,c.slot,JSON.parse(c.data)).d)});return L};
if(require.main===module){const f=process.argv[2];if(!f||!require('node:fs').existsSync(f)){console.error('쓰기: node server/audit.js 파일.db');process.exit(2)}const s=new(require('./store'))(f),L=module.exports.all(s),B=L.filter(x=>x.bad.length);console.log(`캐릭터 ${L.length}명, 어긋난 캐릭터 ${B.length}명`);for(const b of B)console.log(b.uid+'/'+b.slot,b.bad.join('\n  '));s.close();process.exit(B.length?1:0)}
