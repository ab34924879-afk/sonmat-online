'use strict';
// Fixed numeric tuples only. No device, account or connection fields.
const tuple=(x,n)=>Array.isArray(x)&&x.length===n;
const nat=x=>Number.isSafeInteger(x)&&x>=0;
function judge(data){
  const issues=new Set();
  const unknown=()=>({status:'INCOMPLETE',issues:['shape-or-missing']});
  if(!tuple(data,3))return unknown();
  const [phases,reportMs,reportRewards]=data;
  if(!tuple(phases,3)||!nat(reportMs)||!nat(reportRewards))return unknown();
  let last=-1, count=-1;
  const prior=[];
  for(const [i,row] of phases.entries()){
    if(!tuple(row,5))return unknown();
    const [phase,ms,bad,rewards,players]=row;
    if(phase!==i||!nat(ms)||ms<=last||!nat(bad)||!nat(rewards)||!tuple(players,2))return unknown();
    if(bad!==0)issues.add('ledger-discrepancy');
    if(i&&count!==rewards)issues.add('reward-window');
    last=ms; count=rewards;
    const seen=new Set();
    for(const p of players){
      if(!tuple(p,6)||!p.every(nat))return unknown();
      const [slot,gold,xp,dbGold,dbXp,confirmed]=p;
      if(slot>1||seen.has(slot)||confirmed>1)return unknown();
      seen.add(slot);
      if(!confirmed)issues.add('commit-unconfirmed');
      if(gold!==dbGold||xp!==dbXp)issues.add('live-vs-store');
      if(i&&(prior[slot][0]!==gold||prior[slot][1]!==xp))issues.add('balance-change');
      prior[slot]=[gold,xp];
    }
  }
  if(reportMs<last||reportRewards!==count)issues.add('report-window');
  const status=issues.has('ledger-discrepancy')?'FAIL':
    ['reward-window','report-window','commit-unconfirmed'].some(k=>issues.has(k))?'INCOMPLETE':
    issues.size?'FAIL':'PASS';
  return {status,issues:[...issues]};
}
module.exports=judge;
if(require.main===module){
  let out;
  try{
    const s=require('node:fs').readFileSync(0,'utf8');
    if(s.length>4096||/[^0-9,\[\]\s]/.test(s))throw Error();
    out=judge(JSON.parse(s));
  }catch{out={status:'INCOMPLETE',issues:['invalid-input']};}
  console.log(JSON.stringify(out));
  process.exitCode={PASS:0,FAIL:1,INCOMPLETE:2}[out.status];
}
