// 땅 조각을 언제, 얼마나 만들었는지 시간 순서로 적는다. ev = 페이지 안에서 식을 계산하는 함수(qaEv를 부르는 것).
//   const G=require('./ground_trace.js'); await G.start(ev);   // 순간이동 바로 앞
//   ... 순간이동, 기다리기, 걷기 ...                             // 걷기 바로 앞에 await G.mark(ev,'걷기')
//   console.log((await G.stop(ev)).join('\n'));
// 한 줄: 조각(열,행) | 시작하고 몇 ms부터 몇 ms까지 | 프레임 수 | 실제 일한 ms | 마지막 몫 [ms,칸] | tp = 다음 순간이동 자리. MAKE = 한 프레임에 통째로.
module.exports={
start:ev=>ev(`(()=>{const L=window.__gt=[],t0=performance.now(),now=()=>Math.round(performance.now()-t0);window.__gtM=n=>L.push([n,now(),now(),0,0,'',P.x.toFixed(1)+','+P.y.toFixed(1)]);
 if(!window.__gtW){window.__gtW=1;const b=gRun;gRun=function(J,...q){const t=performance.now(),r=b(J,...q);window.__gtR&&window.__gtR(J,q,performance.now()-t);return r};const c=gMake;gMake=function(...q){const t=performance.now(),r=c(...q);window.__gtK&&window.__gtK(q,performance.now()-t);return r}}
 window.__gtR=(J,q,d)=>{const k=J.cx+','+J.cy+(J.lay!==DLAY?' 다른 층':'')+(J.tp?' tp':''),l=L[L.length-1];if(l&&l[0]===k){l[2]=now();l[3]++;l[4]+=d;l[5]=q.map(v=>Math.round(v)).join('/')}else L.push([k,now(),now(),1,d,q.map(v=>Math.round(v)).join('/')])};
 window.__gtK=(q,d)=>L.push(['MAKE '+q[0]+','+q[1],now(),now(),1,d,'']);return 1})()`),
mark:(ev,name)=>ev(`window.__gtM(${JSON.stringify(name)});1`),
stop:async ev=>{const L=JSON.parse(await ev(`(()=>{const L=window.__gt;window.__gtR=window.__gtK=null;return JSON.stringify(L)})()`));return L.map(l=>l[0]+' | '+l[1]+'~'+l[2]+' | '+l[3]+' | '+Math.round(l[4])+' | '+l.slice(5).join(' '))}};
