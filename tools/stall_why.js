// 멈춘 프레임마다 그 시간에 무엇을 하고 있었는지 이름으로 알려 준다. 실제 폰과 PC(GPU)에서 쓰려고 만듦.
//   const W=require('./stall_why.js');
//   const s=await W.start(page);          // 걷기나 누르기 바로 앞
//   ... 걷거나 누른다 ...
//   console.log(JSON.stringify(await s.stop({over:60,top:10})))   // 바로 뒤
// 결과 한 줄: {at: 시작하고 몇 ms, ms: 프레임 길이, pos: 제자리 [x,y] 또는 null, busy: 자바스크립트 밖에서 쓴 시간, fn: [[함수:파일:줄, ms], ...]}
// (program) = 브라우저 안쪽 일, (garbage collector) = 메모리 비우기, (idle) = 쉬는 중(이때 프레임이 길면 그래픽 카드를 기다린 것).
// gDrain 아래의 drawImage = 미뤄 둔 그리기를 그래픽 카드가 한꺼번에 한 시간.
// 프로파일러가 켜져 있으면 조금 느려지므로 속도 비교에는 쓰지 않고 원인 찾기에만 쓴다.
module.exports.start=async(page,{interval=1000,pos=null}={})=>{const cd=await page.context().newCDPSession(page);
  await page.evaluate(pos=>{const L=window.__sw=[];let last=performance.now();window.__swOn=1;const f=()=>{const n=performance.now();let p=null;try{p=pos?window[pos]?.():null}catch(e){}L.push([n,n-last,p]);last=n;if(window.__swOn)requestAnimationFrame(f)};requestAnimationFrame(f)},pos);
  await cd.send('Profiler.enable');await cd.send('Profiler.setSamplingInterval',{interval});await cd.send('Profiler.start');
  return{stop:async({over=60,top=10}={})=>{const t1=await page.evaluate(()=>performance.now()),{profile:P}=await cd.send('Profiler.stop');const F=await page.evaluate(()=>{window.__swOn=0;return window.__sw});await cd.detach();
    const N=new Map(P.nodes.map(n=>[n.id,n])),par=new Map();for(const n of P.nodes)for(const c of n.children||[])par.set(c,n.id);
    /* the profile's clock (microseconds) against the page's: both are read at the stop */const off=P.endTime/1000-t1;let t=P.startTime;const S=P.samples.map((id,k)=>{t+=P.timeDeltas[k];return[t/1000-off,id,P.timeDeltas[k]/1000]});
    const nm=q=>{const f=N.get(q).callFrame;return(f.functionName||'이름 없음')+(f.url?':'+f.url.split('/').pop().split('?')[0]+':'+(f.lineNumber+1):'')};
    return F.filter(f=>f[1]>over).map(([n,d,p])=>{const m={};let busy=0;for(const[a,id,dl]of S){if(a<=n-d||a>n)continue;const seen=new Set();if(/^\(/.test(N.get(id).callFrame.functionName))busy+=dl;for(let q=id;q;q=par.get(q)){const k=nm(q);if(k[0]=='('&&k.startsWith('(root)')||seen.has(k))continue;seen.add(k);m[k]=(m[k]||0)+dl}}
      return{at:Math.round(n-d-F[0][0]),ms:Math.round(d),pos:p,busy:Math.round(busy),fn:Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,top).map(([k,v])=>[k,Math.round(v)])}})}}};
