/* 손맛 온라인 검수 도구 · 걷기 기록 (qa/play.html?walkrec=1, 손으로 걸으며 전후 견주기는 walkrec=2)
   실제 폰에서 걸을 때 왜 끊기는지 잽니다. 단추를 한 번 누르면 캐릭터가 정해진 길을 스스로 걷고(마지막 12초만 사람이 직접), 끝나면 결과를 화면 한 장에 보여 줍니다.
   결과는 화면에만 있고 어디로도 보내지 않습니다. 게임 파일은 바꾸지 않습니다. */
(()=>{if(!window.__qa||!window.QA)return;
const E=s=>window.__qa(s),now=()=>performance.now(),sleep=ms=>new Promise(r=>setTimeout(r,ms)),P=()=>QA.G.P;
const css=document.createElement('style');css.textContent=`#wr{position:fixed;inset:0;z-index:99999;background:#14110d;color:#f1e9d8;font:13px/1.35 system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center;padding:10px;box-sizing:border-box}
#qaBtn,#qaP{display:none!important}#wr[hidden]{display:none}#wr p{margin:0;max-width:560px;font-size:16px}#wr button{font:700 17px system-ui,sans-serif;color:#14110d;background:#e8c987;border:0;border-radius:8px;padding:12px 26px}
#wr.out{justify-content:flex-start;align-items:stretch;gap:5px;text-align:left;padding:8px 14px;overflow:auto}#wr.out table{border-collapse:collapse;width:100%;font-size:12px}#wr.out td,#wr.out th{border-bottom:1px solid #4a4030;padding:2px 5px;text-align:right;white-space:nowrap}#wr.out td:first-child,#wr.out th:first-child{text-align:left}
#wr.out .s{font-size:11px;line-height:1.32}#wr.out button{font-size:12px;padding:5px 12px;margin-right:8px}#wrT{position:fixed;left:50%;top:60px;transform:translateX(-50%);z-index:99998;background:#14110de0;color:#ffe2a4;font:700 15px system-ui,sans-serif;padding:6px 14px;border-radius:6px;pointer-events:none}#wrT[hidden]{display:none}`;document.head.append(css);
const box=document.createElement('div');box.id='wr';box.innerHTML='<p>폰이 약 1분 20초 동안 스스로 걸으며 끊기는 순간을 기록해요.<br>마지막 12초만 직접 걸어 주세요. 끝나면 결과 화면을 사진으로 찍어 올려 주세요.</p><button>기록 시작</button>';
const tip=document.createElement('div');tip.id='wrT';tip.hidden=true;document.body.append(box,tip);const say=t=>{tip.hidden=!t;if(t&&tip.textContent!=t)tip.textContent=t};

/* 한 프레임 동안 한 일. 프레임이 바뀔 때 비움 */
const F=[];let seg=null,cur=null,last=0,cam=null;const zero=()=>({js:0,g:0,gn:0,whole:0,res:0,img:0,start:0,done:0,fig:0,pt:{}});let W=zero();
function hook(){window.__wr=(k,v)=>{W[k]+=v};window.__wrT=tick;window.__wrP=(k,v)=>{W.pt[k]=(W.pt[k]||0)+v};
  E(`(()=>{const T=()=>performance.now(),R=window.__wr;
    {const f=loopBody;loopBody=function(n){window.__wrT(n);const t=T();try{return f(n)}finally{R('js',T()-t)}}}
    {const f=gRun;gRun=function(...a){const t=T();try{return f(...a)}finally{R('g',T()-t);R('gn',1)}}}
    {const f=gMake;gMake=function(...a){const t=T();try{return f(...a)}finally{R('whole',T()-t)}}}
    {const f=gStart;gStart=function(...a){R('start',1);return f(...a)}}
    {const f=gDone;gDone=function(...a){R('done',1);return f(...a)}}
    {const f=resize;resize=function(...a){R('res',1);return f(...a)}}
    if(window.FIGS){const f=FIGS.tick;FIGS.tick=function(...a){const t=T();try{return f(...a)}finally{R('fig',T()-t)}}}
    /* 큰 일을 이름별로 잼 (안에서 부르는 일의 시간도 들어 있음) */
    const N=window.__wrP,wrap=(n,f)=>function(...a){const t=T();try{return f.apply(this,a)}finally{N(n,T()-t)}};
    update=wrap('움직임 계산',update);drawZ=wrap('화면 그리기',drawZ);drawMini=wrap('작은 지도',drawMini);hud=wrap('막대와 숫자',hud);save=wrap('저장',save);
    for(const[o,k,n]of[[window.SND,'play','소리'],[NET,'tick','통신'],[window.HERO3D,'pump','3D 굽기'],[window.CLARITY,'step','건물 다듬기']])if(o&&typeof o[k]=='function')o[k]=wrap(n,o[k]);
    window.__wrS=()=>[camX,camY,DRS,DPR,LQ,cv.width,cv.height,GSF,GCK.size,P.x,P.y]})()`);
  try{new PerformanceObserver(l=>{for(const e of l.getEntries())if(/\.(webp|png|jpg)/.test(e.name))W.img++}).observe({type:'resource'})}catch(e){}
  try{new PerformanceObserver(l=>{for(const e of l.getEntries()){const q=[...e.scripts].sort((a,b)=>b.duration-a.duration)[0];LO.push([e.startTime,e.duration,q?Math.round(q.duration)+' '+(q.sourceFunctionName||q.invoker||'')+' '+(q.sourceURL||'').split('/').pop().split('?')[0]:'스크립트 없음',e.blockingDuration])}}).observe({type:'long-animation-frame'})}catch(e){}
  }
/* walkrec=2: 손으로만 걸으며 고치기 전과 후를 견줌 (build=evenwalk 전용). 어느 쪽이 먼저인지는 결과에서만 알려 줌 */
const HAND=/[?&]walkrec=2\b/.test(location.search);let ORDER='';
async function spot(far){const p=P(),b=E(`(()=>{const F=${JSON.stringify(far||null)};let b=null;for(let t=0;t<4000;t++){const x=P.x+(Math.random()-.5)*130,y=P.y+(Math.random()-.5)*130;if(F&&Math.hypot(x-F[0],y-F[1])<45||!free(x,y,.3,false)||!zoneOf(x,y).startsWith(zoneOf(P.x,P.y).slice(0,3)))continue;let n=1e9;for(let k=0;k<8;k++){const a=k*Math.PI/4;let d=0;while(d<18&&free(x+Math.cos(a)*d,y+Math.sin(a)*d,.3,false))d+=.5;n=Math.min(n,d)}if(!b||n>b.n)b={x,y,n};if(n>=18)break}return b})()`);if(!b)return far;p.x=b.x;p.y=b.y;ROUTE=(ROUTE=='없음'?'':ROUTE+', ')+Math.round(b.n);return[b.x,b.y]}
async function hand(){box.hidden=true;try{navigator.wakeLock?.request('screen').catch(()=>{})}catch(e){}hook();const alive=setInterval(()=>{P().hp=E('maxHp()')},250);
  if(E('typeof PACE')=='undefined')throw Error('이 주소에는 고친 판이 없어요');
  QA.hunt('thorn');say('준비 중');await sleep(1500);const first=Math.random()<.5?'전':'후';ORDER=first=='전'?'가=고치기 전, 나=고친 뒤':'가=고친 뒤, 나=고치기 전';let at=null;
  for(const n of['가','나']){const on=(n=='가')==(first=='후');E(`PACE=${on}`);at=await spot(at);for(let i=6;i;i--){say(n+': 곧 직접 걸어요 '+i);await sleep(1000)}
    seg='손 '+n;for(let i=Math.round(20/FAST);i;i--){say(n+': 조이스틱으로 계속 걸어 주세요 '+i);await sleep(1000)}seg=null;await sleep(300)}
  clearInterval(alive);say('');await ask();show()}
async function ask(){box.className='';box.hidden=false;box.innerHTML='<p>방금 가와 나 중에 어느 쪽이 더 부드럽게 걸었나요?</p><div style="display:flex;gap:14px"><button>가</button><button>나</button><button>비슷함</button></div>';EYE=await new Promise(r=>{for(const b of box.querySelectorAll('button'))b.onclick=()=>r(b.textContent)});box.hidden=true}
const LO=[];let ROUTE='없음',EYE='';const FAST=/[?&]wrfast=1/.test(location.search)?4:1; /* wrfast: 도구를 시험할 때만 짧게 */
/* 게임이 실제로 그린 화면만 셈. w는 바로 앞 화면을 만들며 한 일이라, 그 뒤의 간격이 길어진 까닭임 */
function tick(t){if(!window.__wrS)return;const w=W,s=window.__wrS();W=zero();if(last&&seg&&!document.hidden){const d=t-last;F.push({seg,t,d,late:now()-t,w,v:cam?Math.hypot(s[0]-cam[0],s[1]-cam[1]):0,drs:s[2]})}last=t;cam=s}

const key=(t,c)=>document.body.dispatchEvent(new KeyboardEvent(t,{code:c,bubbles:true}));
async function walk(c,ms){key('keydown',c);await sleep(ms);key('keyup',c)}
const q=(a,p)=>a.length?a[Math.min(a.length-1,Math.floor(a.length*p))]:0,n1=x=>(Math.round(x*10)/10).toString();
async function run(){box.hidden=true;/* 손대지 않는 동안 폰 화면이 꺼지지 않게 */try{navigator.wakeLock?.request('screen').catch(()=>{})}catch(e){}hook();const alive=setInterval(()=>{const p=P();p.hp=E('maxHp()');},250);
  QA.hunt('thorn');say('준비 중');await sleep(1500);
  /* 막히지 않고 곧게 걸을 수 있는 가장 긴 길을 찾아 그 앞에 세움. 오른쪽으로 걷는 세계 방향과 빠르기는 실제로 조금 걸어 보고 앎 */
  {const p=P();let a=[p.x,p.y],t=now(),D=null;for(const c of['KeyD','KeyA']){key('keydown',c);await sleep(150);a=[p.x,p.y];t=now();await sleep(350);const x=p.x-a[0],y=p.y-a[1],l=Math.hypot(x,y);key('keyup',c);if(l>.3){const g=c=='KeyD'?1:-1;D=[x/l*g,y/l*g,l/(now()-t)*1000];break}}
    if(D){const need=D[2]*21,k=JSON.stringify([D[0],D[1],need]);const b=E(`(()=>{const[u,v,N]=${k};let b=null;for(let i=-70;i<=70;i+=1.5)for(let j=-70;j<=70;j+=1.5){const x=P.x+i,y=P.y+j;if(!free(x,y,.3,false))continue;let n=0;while(n<N&&free(x+u*n,y+v*n,.3,false)&&free(x+u*n-v*.5,y+v*n+u*.5,.3,false))n+=.5;const d=Math.hypot(i,j);if(!b||n>b.n||n==b.n&&d<b.d)b={x,y,n,d}}return b})()`);if(b){p.x=b.x;p.y=b.y;ROUTE=Math.round(b.n)+'/'+Math.round(need)}}}
  for(let i=5;i;i--){say('준비 중 '+i);await sleep(1000)}
  const go=async(n,c,ms,t)=>{say(t);seg=n;await walk(c,ms/FAST);seg=null;await sleep(400)};
  await go('새 땅','KeyD',18000,'1/5 처음 가는 길');
  await go('아는 땅','KeyA',10000,'2/5 왔던 길');
  const d0=window.__wrS()[2],keep=setInterval(()=>E('if(DRS!=.6){DRS=.6;resize()}'),500);E('DRS=.6;resize()');say('3/5 해상도를 낮춤');await sleep(3000);
  await go('낮은 해상도','KeyD',10000,'3/5 해상도를 낮추고 같은 길');clearInterval(keep);E('DRS='+d0+';resize()');
  /* 화면을 점 단위에 딱 맞춰 옮기는 지금 방식(가)과 맞추지 않는 방식(나)을 눈으로 견줌. 맞추지 않으면 걸을 때 땅이 조금 흐려질 수 있음 */
  await sleep(2500);await go('가','KeyA',8000,'4/5 가: 잘 봐 주세요');
  E('window.__wrC=CLARITY.cam;CLARITY.cam=x=>x');await go('나','KeyD',8000,'4/5 나: 가와 견줘 주세요');E('CLARITY.cam=window.__wrC');
  say('');await ask();
  for(let i=3;i;i--){say('이제 직접 걸어 주세요 '+i);await sleep(1000)}
  seg='직접';for(let i=12/FAST;i;i--){say('5/5 직접 걸어 주세요 '+i);await sleep(1000)}seg=null;
  clearInterval(alive);say('');show()}

function stat(n){const L=F.filter(f=>f.seg==n),d=L.map(f=>f.d).sort((a,b)=>a-b);if(!d.length)return null;const T=d.reduce((a,b)=>a+b,0);
  /* 움직임 고르기: 걷는 동안 프레임마다 화면이 움직인 속도(px/초)가 가운데값에서 25% 넘게 벗어난 비율. 멈춰 선 프레임(벽에 막힘)도 벗어난 것 */
  const v=L.map(f=>f.v/f.d).filter(x=>x>0).sort((a,b)=>a-b),m=q(v,.5),odd=L.filter(f=>m&&Math.abs(f.v/f.d-m)>m*.25).length;
  return{n,even:L.filter(f=>Math.abs(f.d-q(d,.5))<3).length/L.length*100,still:L.slice(20).filter(f=>f.v<.05).length/Math.max(1,L.length-20)*100,fps:L.length*1000/T,mid:q(d,.5),hit:L.filter(f=>f.bad).length/(T/1000)*10,big:L.filter(f=>f.d-q(d,.5)>30).length,max:d[d.length-1],js:q(L.map(f=>f.w.js).sort((a,b)=>a-b),.5),js95:q(L.map(f=>f.w.js).sort((a,b)=>a-b),.95),odd:odd/L.length*100,sec:T/1000}}
/* 끊김마다 가장 그럴듯한 까닭 하나 */
function kind(f){const w=f.w,x=f.d-f.m,p=Object.entries(w.pt).sort((a,b)=>b[1]-a[1]);if(w.whole>4)return'땅 몰아 그림';if(w.res)return'해상도 바뀜';if((w.pt['저장']||0)>x*.4)return'저장';
  if(w.g>x*.5)return'땅 나눠 그림';if(w.js>Math.max(f.m*.8,x*.6)){return'계산: '+(p[0]?p[0][0]:'?')}if(f.late>Math.max(3,x*.5))return'다른 일이 앞을 막음';if(w.g>0)return'기다림(땅 그리던 때)';return'기다림(다른 때)'}
function why(f){const w=f.w,o=[kind(f)];if(w.g>1)o.push('땅 '+n1(w.g));if(w.done)o.push('땅 완성');if(w.fig>1)o.push('다듬기 '+n1(w.fig));if(w.img)o.push('그림 받음 '+w.img);for(const[k,v]of Object.entries(w.pt).sort((a,b)=>b[1]-a[1]).slice(0,3))if(v>1)o.push(k+' '+n1(v));if(f.late>2)o.push('늦게 시작 '+n1(f.late));
  const l=LO.find(l=>l[0]<f.t&&l[0]+l[1]>f.t-f.d);if(l)o.push('['+l[2]+']');return o.join(' · ')}
function show(){/* 화면 주사율: 가장 흔한 빠른 간격 */const all=F.map(f=>f.d).sort((a,b)=>a-b),one=q(all,.1),hz=[60,90,120,144].reduce((a,b)=>Math.abs(1000/b-one)<Math.abs(1000/a-one)?b:a);
  /* 끊김: 그 구간의 보통 간격보다 화면 한 번(주사율) 넘게 늦게 나온 것. 한두 화면만 빠져도 잡힘 */
  for(const n of new Set(F.map(f=>f.seg))){const L=F.filter(f=>f.seg==n),m=q(L.map(f=>f.d).sort((a,b)=>a-b),.5);for(const f of L){f.bad=f.d-m>1000/hz*.8;f.m=m}}
  const S=['새 땅','아는 땅','낮은 해상도','가','나','직접','손 가','손 나'].map(n=>stat(n)).filter(Boolean),bad=F.filter(f=>f.bad),s=window.__wrS();
  let gpu='';try{const g=document.createElement('canvas').getContext('webgl'),x=g.getExtension('WEBGL_debug_renderer_info');gpu=g.getParameter(x?x.UNMASKED_RENDERER_WEBGL:g.RENDERER)}catch(e){}
  const drs=[];for(const f of F)if(!drs.length||drs[drs.length-1]!=f.drs)drs.push(f.drs);
  const ua=(/Chrome\/(\d+)/.exec(navigator.userAgent)||[])[1]||'?',lines=[...bad].sort((a,b)=>b.d-a.d).slice(0,6);
  const per=n=>{const on=F.filter(f=>f.seg!='낮은 해상도'&&(f.w.gn>0)==n),b=on.filter(f=>f.bad).length;return on.length?(b/on.length*100).toFixed(2)+'%':'없음'};
  box.className='out';box.hidden=false;
  box.innerHTML='<div class="s"></div><table><tr>'+['구간','FPS','보통 간격','끊김(10초에)','큰 끊김','가장 김','계산 보통/김','움직임 들쭉날쭉',HAND?'고른 간격':'제자리 화면'].map(t=>'<th>'+t+'</th>').join('')+'</tr>'+S.map(x=>'<tr>'+[x.n,n1(x.fps),n1(x.mid)+'ms',n1(x.hit)+'번',x.big+'번',Math.round(x.max)+'ms',n1(x.js)+' / '+n1(x.js95),n1(x.odd)+'%',Math.round(HAND?x.even:x.still)+'%'].map(t=>'<td>'+t+'</td>').join('')+'</tr>').join('')+'</table><div class="s"></div><div class="s"></div><div><button data-a="copy">글로 복사</button><button data-a="again">다시 하기</button></div>';
  const D=box.querySelectorAll('.s');D[0].textContent=`걷기 기록 · b${window.SONMAT_BUILD||'?'}${window.QA_BUILD?' '+(new URLSearchParams(location.search).get('build')||''):''} · Chrome ${ua} · ${hz}Hz · 화면 ${innerWidth}x${innerHeight} ×${devicePixelRatio} · 그림판 ${s[5]}x${s[6]} · 땅 배율 ${(+s[7]).toFixed(2)} · 해상도 ${drs.map(x=>x.toFixed(2)).slice(0,8).join('→')} · 길 ${ROUTE} · 화질 낮춤 ${s[4]} · 메모리 ${navigator.deviceMemory||'?'} · ${gpu}`;
  const G={};for(const f of bad){const k=kind(f);(G[k]=G[k]||[]).push(f.d-f.m)}
  D[1].textContent=`눈으로 본 느낌: ${EYE}${ORDER?' ('+ORDER+')':''} · 끊김 ${bad.length}번의 까닭: ${Object.entries(G).sort((a,b)=>b[1].length-a[1].length).map(([k,v])=>k+' '+v.length+'번(평균 +'+Math.round(v.reduce((a,b)=>a+b,0)/v.length)+'ms)').join(' · ')||'없음'} · 땅 그릴 때 끊긴 비율 ${per(true)}, 안 그릴 때 ${per(false)}`;
  const t0=F.length?F[0].t:0;D[2].innerText=lines.map(f=>`${n1((f.t-t0)/1000)}초 ${f.seg} ${Math.round(f.d)}ms (보통 ${Math.round(f.m)}, 계산 ${n1(f.w.js)}) ${why(f)}`).join('\n')||'긴 화면이 없었어요';
  window.WALKREC={S,bad,F,hz};box.querySelector('[data-a=again]').onclick=()=>location.reload();
  box.querySelector('[data-a=copy]').onclick=async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText([...box.children].slice(0,4).map(x=>x.innerText).join('\n'));b.textContent='복사했어요'}catch(x){b.textContent='복사가 안 돼요. 사진으로 찍어 주세요'}}}
if(HAND)box.querySelector('p').innerHTML='조이스틱으로 20초씩 두 번 걸어 주세요. 여러 방향으로 걸으면 좋아요.<br>끝나면 가와 나 중 부드러운 쪽을 고르고, 결과 화면을 올려 주세요.';
box.querySelector('button').onclick=()=>{const ld=document.getElementById('ldOv');box.querySelector('p').textContent='게임을 불러오는 중이에요';const w=setInterval(()=>{if(document.body.dataset.qa=='ready'&&(!ld||ld.hidden)){clearInterval(w);(HAND?hand:run)().catch(e=>{say('');box.hidden=false;box.querySelector('p').textContent='기록하다 멈췄어요: '+e.message})}},200)};
})();
