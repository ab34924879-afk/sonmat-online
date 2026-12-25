/* 자동으로 만든 파일. 고치지 마세요: node tools/build_server_rules.mjs (게임의 보스 시간표 그대로) */
'use strict';
module.exports=MT=>{
function hash(i,j){let h=Math.imul(i|0,374761393)+Math.imul(j|0,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296}

const B8=8*3600e3,BRND=B8/5,BIDLE=30*60e3,bNow=()=>Date.now()+9*3600e3,bWin=t=>Math.floor(t/B8);
const BTY=Object.keys(MT).filter(k=>MT[k].boss).sort();
const bMix=(L,k)=>L.map((v,i)=>[hash(k,i+1),v]).sort((a,b)=>a[0]-b[0]).map(e=>e[1]);
let bPlR=null,bPl=null;
function bPlan(r){if(bPlR===r)return bPl;const o=bMix(BTY,Math.floor(r/5)*7+3),h=o.length>>1,L=BRND/o.length,q={};
  [...bMix(o.slice(0,h),r*7+1),...bMix(o.slice(h),r*7+2)].forEach((t,i)=>{q[t]=r*BRND+(i+hash(r,i+101)*.5)*L});bPlR=r;return bPl=q}
const bLast=(type,now)=>{const r=Math.floor(now/BRND),a=bPlan(r)[type];return a<=now?a:bPlan(r-1)[type]};
return{bNow,bWin,bLast,BIDLE}};
