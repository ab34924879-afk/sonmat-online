'use strict';
/* 시험에서 함께 쓰는 것: 시험용 운영자(gm)와 책임 운영자(lead), 그리고 지금 장부의 마지막 잃은 일로 바른 복구 요청을 만드는 rec */
const fs=require('fs'),os=require('os'),path=require('path'),{Ops}=require('./ops'),recover=require('./recover'),{cidOf}=require('./trait');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sonmat-ops-')),O=new Ops(path.join(dir,'ops.json'));process.on('exit',()=>fs.rmSync(dir,{recursive:true,force:true}));
O.add('gm','password-gm','gm');O.add('gm2','password-gm2','gm');O.add('lead','password-lead','lead');O.add('lead2','password-lead2','lead');const gm=O.login('gm','password-gm'),gm2=O.login('gm2','password-gm2'),lead=O.login('lead','password-lead'),lead2=O.login('lead2','password-lead2');let N=0;
const ask=(st,uid,slot,id,o={})=>{const R=st.row(uid,slot),x=recover.losses(st,uid,slot).filter(x=>x.id===id).pop();return Object.assign({req:'req-'+process.pid+'-'+(++N),cid:R?cidOf(uid,slot,R.d):'없음',uid,slot,id,of:x?x.of:-1,kind:'sell',why:'시험'},o)};
/* 서버 오류의 흉내: 나온 수는 성공인데 부서졌다고 적힌 줄. 아직 저장하지 않은 캐릭터의 마지막 강화 줄을 바꾼다 (진짜 게임에서는 나지 않아야 하는 일) */
const wrongBoom=c=>{const l=c.log.filter(([k,v])=>k==='enh'&&v.r==='boom').pop();if(!l)throw new Error('부서진 강화가 없음');l[1].x=[0,l[1].x[1]];return c};
/* 서버 오류로 잃은 것: 그 시각을 덮는 장애 기록을 만들고 두 사람이 승인한다 */
const bug=(st,uid,slot,id,o={})=>{const q=ask(st,uid,slot,id),x=recover.losses(st,uid,slot).find(x=>x.of===q.of&&x.id===id),f=O.fault(lead2,{from:x.t-1000,to:x.t+1000,note:'시험용 장애 기록',ev:'시험 기록 '+q.of,loss:[{cid:q.cid,id,of:q.of}]});return recover(st,Object.assign(q,{kind:'bug',proof:f.id},o),gm,lead)};
/* 도는 저장소를 뜬 사본을, 이 저장소와 상관없는 새 저장소로 만든다 (원본의 계보 책과 이어 적기에서 떼어 낸다) */
const fork=(st,to)=>{const B=require('./backup'),S=require('./store');B.save(st,to);const s=new S(to);for(const k of['book','spot','elders','gens','line','tail','tail0','tailfile'])s.meta(k,null);s.close()};
/* 파일째 복사한 저장소를 계보 책에서 떼어, 갈라진 저장소를 흉내 내는 데 쓴다. 떼지 않은 복사본에는 아무것도 적을 수 없다 (lineage.js) */
const loose=f=>{const S=require('./store'),s=new S(f);s.meta('book',null);s.meta('spot',null);s.meta('elders',null);s.close();return f};
module.exports={fork,loose,wrongBoom,O,gm,gm2,lead,lead2,ask,bug,rec:(st,{uid,slot,id,why='시험'})=>recover(st,ask(st,uid,slot,id,{why}),gm)};
