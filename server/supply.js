'use strict';
/* 우두머리를 한 구간(8시간)에 몇 번 내면 증표와 전용 장비가 얼마나 풀리는지 셈한다 (계산, 정식 값 아님). node supply.js
   한 지역에 매일 오는 유저 U명, 한 사람이 하루 한 번 2시간. 나누는 규칙은 서버의 pickMark 그대로. 전용 장비는 마리당 10%. */
const RW=require('./reward'),NEED=5,WIN=480,GEAR=.1,PARTY=4,DAYS=120,RUNS=40;
/* 저녁에 몰리는 접속: 절반은 19~23시에 시작 */const begin=()=>Math.random()<.5?1140+Math.random()*240:Math.random()*1440;
function run(U,per,gap){const M=Array.from({length:U},()=>({o:0,g:0,n:0,w:-1,done:0})),out={kills:0,empty:0,marks:0};let last=-1e9;
  const S=[];for(let d=0;d<DAYS;d++)for(let u=0;u<U;u++){const b=d*1440+begin();S.push([b,b+120,u])}S.sort((a,b)=>a[0]-b[0]);let si=0,on=[];let w=-1,seen=new Set(),n=0;
  for(let t=0;t<DAYS*1440;t+=5){const k=Math.floor(t/WIN);if(k!==w){w=k;seen=new Set();n=0}while(si<S.length&&S[si][0]<=t)on.push(S[si++]);on=on.filter(s=>s[1]>t);for(const s of on)seen.add(s[2]);
    /* 그 구간에 실제로 싸운 유저 수로 횟수를 정한다. 아무도 없으면 나오지 않고 기다린다 */const max=per?Math.max(1,Math.ceil(seen.size/per)):1;if(!on.length||n>=max||t-last<gap)continue;n++;last=t;out.kills++;
    /* 가장 많이 싸운 한 무리: 그때 있던 유저 가운데 아무 네 명 */const P=on.map(s=>s[2]);for(let i=P.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[P[i],P[j]]=[P[j],P[i]]}
    const C=P.slice(0,PARTY).map(u=>M[u]).filter(m=>m.w!==w),i=RW.pickMark(C,'turn');if(i<0){out.empty++;continue}const m=C[i];m.w=w;m.n++;out.marks++;if(m.n===NEED)m.done=t/1440}
  out.done=M.map(m=>m.done||Infinity).sort((a,b)=>a-b);return out}
const q=(A,p)=>{const v=A[Math.min(A.length-1,Math.floor(A.length*p))];return v===Infinity?'120일 넘음':v.toFixed(0)+'일'};
if(require.main===module){console.log('| 하루에 오는 유저 | 규칙 | 하루 등장 | 받을 사람이 없던 비율 | 증표 5개까지: 중간 / 열에 하나 느린 | 서버 전체 전용 장비(10%) 하루 | 유저 한 명이 30일에 보는 장비 |\n|---|---|---|---|---|---|---|');
  for(const U of[4,20,40,100,200])for(const[nm,per]of[['지금 (구간에 한 번)',0],['20명마다 한 번',20],['8명마다 한 번',8],['4명마다 한 번',4]]){let k=0,e=0,D=[];for(let r=0;r<RUNS;r++){const x=run(U,per,20);k+=x.kills;e+=x.empty;D.push(...x.done)}D.sort((a,b)=>a-b);const kd=k/RUNS/DAYS;console.log(`| ${U}명 | ${nm} | ${kd.toFixed(1)} | ${(100*e/k).toFixed(0)}% | ${q(D,.5)} / ${q(D,.9)} | ${(kd*GEAR).toFixed(2)} | ${(kd*GEAR*30/U).toFixed(2)} |`)}}
module.exports={run};
