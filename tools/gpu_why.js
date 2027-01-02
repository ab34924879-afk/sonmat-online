// stall_why.js가 (idle)이라고만 할 때 쓴다. 브라우저의 모든 일꾼(그래픽 카드 쪽, 그림 풀기, 화면 합치기)이 그 시간에 한 일을 이름으로 적는다.
//   const G=require('./gpu_why.js'); const s=await G.start(page);   // 멈추는 자리 2~3초 앞
//   ... 걷는다 ...
//   console.log(JSON.stringify(await s.stop({over:80}),null,1));     // 바로 뒤. 기록이 커서 5초 안쪽으로 쓴다
// 결과: [{at, ms, work:[[일꾼, 이름, 그 안에서 쓴 ms, 몇 번, 덧붙임], ...]}]
module.exports.start=async page=>{const b=page.context().browser(),cd=b&&b.newBrowserCDPSession?await b.newBrowserCDPSession().catch(()=>null)||await page.context().newCDPSession(page):await page.context().newCDPSession(page),E=[];
  cd.on('Tracing.dataCollected',d=>{for(const e of d.value)E.push(e)});
  await cd.send('Tracing.start',{transferMode:'ReportEvents',traceConfig:{recordMode:'recordAsMuchAsPossible',includedCategories:['toplevel','gpu','cc','viz','blink','blink.user_timing','devtools.timeline','disabled-by-default-devtools.timeline','skia','media','loading']}});
  await page.evaluate(()=>{let last=performance.now();window.__gwOn=1;const f=()=>{const n=performance.now();if(n-last>40)performance.measure('멈춤',{start:last,end:n});last=n;if(window.__gwOn)requestAnimationFrame(f)};requestAnimationFrame(f)});
  return{stop:async({over=80,top=25}={})=>{await page.evaluate(()=>{window.__gwOn=0});const done=new Promise(r=>cd.once('Tracing.tracingComplete',r));await cd.send('Tracing.end');await done;await cd.detach().catch(()=>{});
    const th={},pr={};for(const e of E){if(e.name=='thread_name')th[e.pid+'/'+e.tid]=e.args.name;if(e.name=='process_name')pr[e.pid]=e.args.name}
    /* the long frames: measures written by the page itself, on the trace's own clock */const B={},F=[];for(const e of E)if(e.name=='멈춤'){const k=e.pid+'/'+(e.id||e.id2&&(e.id2.local||e.id2.global));if(e.ph=='b'||e.ph=='S')B[k]=e.ts;else if((e.ph=='e'||e.ph=='F')&&B[k]!=null)F.push([B[k],e.ts])}
    const t0=Math.min(...E.filter(e=>e.ts>0).map(e=>e.ts).slice(0,50000));
    return F.filter(f=>(f[1]-f[0])/1000>over).map(([a,z])=>{const m=new Map();for(const e of E){if(e.ph!='X'||!e.dur)continue;const d=Math.min(z,e.ts+e.dur)-Math.max(a,e.ts);if(d<1000)continue;const k=(pr[e.pid]||e.pid)+' '+(th[e.pid+'/'+e.tid]||e.tid)+'|'+e.name,o=m.get(k)||[0,0,0,''];o[0]+=d;o[1]++;if(d>o[2]&&e.args){o[2]=d;const s=JSON.stringify(e.args.data||e.args);o[3]=s.replace(/https?:\/\/[^/"]+/g,'').slice(0,160)}m.set(k,o)}
      return{at:Math.round((a-t0)/1000),ms:Math.round((z-a)/1000),work:(W=>{/* the page's own thread is known from stall_why.js: eight lines are enough */const P=v=>v[0].includes('CrRendererMain');return[...W.filter(v=>!P(v)).slice(0,top),...W.filter(P).slice(0,8)]})([...m].sort((p,q)=>q[1][0]-p[1][0])).map(([k,o])=>[...k.split('|'),+(o[0]/1000).toFixed(1),o[1],o[3]])}})}}};
