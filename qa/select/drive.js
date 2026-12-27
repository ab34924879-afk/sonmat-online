/* 캐릭터 선택창 폰 시험: 게임 화면 안에서 고르기, 회전, 여백, 삭제를 재서 바깥 페이지(page.html)로 보냄.
   게임 코드는 바꾸지 않음. 저장은 메모리에만 있어 페이지를 닫으면 사라짐. */
(()=>{
const $$=s=>[...document.querySelectorAll('#slotOv '+s)],say=o=>parent.postMessage(Object.assign({src:'sel'},o),'*'),wait=ms=>new Promise(r=>setTimeout(r,ms)),r1=x=>Math.round(x*10)/10;
const land=()=>innerWidth>innerHeight,sa=()=>{const g=getComputedStyle(document.documentElement);return['top','right','bottom','left'].map(k=>parseFloat(g.getPropertyValue('--sa-'+k))||0)};
let quit=false,on=null,CL=[];const LAF=[];
try{new PerformanceObserver(l=>l.getEntries().forEach(e=>{if(e.duration>50)LAF.push({t:e.startTime,d:Math.round(e.duration),b:Math.round(e.blockingDuration||0),ls:e.styleAndLayoutStart?Math.round(e.startTime+e.duration-e.styleAndLayoutStart):0,s:(e.scripts||[]).map(s=>[(s.sourceFunctionName||s.invoker||'').slice(0,40),(s.sourceURL||'').split('/').pop().split('?')[0].slice(0,24),Math.round(s.duration)]).sort((a,b)=>b[2]-a[2]).slice(0,3)})})).observe({type:'long-animation-frame',buffered:false})}catch(e){}
/* 시험 중 게임으로 들어가거나 다른 화면으로 넘어가지 않게 막음. 나머지 누름은 게임이 그대로 받음 */
let WATCH=null;
/* 두 번 누르면 게임이 시작돼 시험이 처음부터 다시 돌던 것을 막음 */
addEventListener('dblclick',e=>{if(e.target.closest&&e.target.closest('#slotOv')){e.stopImmediatePropagation();e.preventDefault()}},true);
addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('button');if(!t)return;const stop=t.matches('#slotOv .csBtns .go')||t.matches('.csSlot.on')||t.matches('.srvChip')||(t.closest('#e4Acc')&&!t.matches('.x'))||(t.matches('.csSlot.empty'));
  if(stop){e.stopImmediatePropagation();e.preventDefault();say({toast:t.matches('.csSlot.on')?'이미 고른 캐릭터예요. 다른 쪽을 눌러 주세요':'시험 화면이라 여기서는 넘어가지 않아요'});return}
  if(e.isTrusted&&t.matches('.csSlot')&&WATCH&&WATCH.pick)WATCH.pick(t,e)},true);
addEventListener('pointerup',e=>{const t=e.target.closest&&e.target.closest('button');if(t&&WATCH&&WATCH.up)WATCH.up(t,e)},true);
/* 프레임 재기. 처음 세 장면은 버림 */
function meter(){const F=[],T=[],t0=performance.now();let l=0,go=true;const f=x=>{if(l)F.push([x,x-l]);l=x;go&&requestAnimationFrame(f)};requestAnimationFrame(f);return{mark:()=>T.push(performance.now()),end(){go=false;const a=F.slice(3),d=a.map(q=>q[1]).sort((x,y)=>x-y);if(!d.length)return{};
  const big=a.filter(q=>q[1]>40).map(q=>{const p=T.filter(z=>z<=q[0]).pop();return[Math.round(q[1]),p==null?null:Math.round(q[0]-p),T.filter(z=>z<=q[0]).length]}),after=big.filter(b=>b[1]!=null&&b[1]<260).length;
  return{sec:r1((performance.now()-t0)/1000),hz:Math.round(1000/d[d.length>>1]),fps:r1(1000*d.length/d.reduce((x,y)=>x+y,0)),p95:r1(d[Math.floor(d.length*.95)]),p99:r1(d[Math.floor(d.length*.99)]),max:Math.round(d[d.length-1]),n40:d.filter(x=>x>40).length,n50:d.filter(x=>x>50.5).length,n100:d.filter(x=>x>=100).length,picks:T.length,after,big:big.sort((x,y)=>y[0]-x[0]).slice(0,12),laf:LAF.filter(q=>q.t>=t0).sort((x,y)=>y.d-x.d).slice(0,6),mem:performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576):null}}}}
/* 자리 재기: 그림의 실제 경계, 단추와 창, 발과 그림자, 첨탑. 노치와 제스처 여백(sa) 안쪽인지 */
const seen=new WeakMap();function edge(c){let e=seen.get(c);if(e&&e.w==c.width)return e;const w=160,h=Math.round(w*c.height/c.width),t=document.createElement('canvas');t.width=w;t.height=h;const g=t.getContext('2d',{willReadFrequently:true});g.drawImage(c,0,0,w,h);const d=g.getImageData(0,0,w,h).data;let a=w,b=0,y0=h;for(let y=0;y<h*.88;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>60){if(x<a)a=x;if(x>b)b=x;if(y<y0)y0=y}e={w:c.width,l:a/w,r:(b+1)/w,t:y0/h};seen.set(c,e);return e}
function snap(){const S=sa(),W=innerWidth,H=innerHeight,bad=[],note=[],box=document.querySelector('#slotOv>.box'),v=n=>parseFloat(box.style.getPropertyValue(n))||0,B=box.getBoundingClientRect(),L=land();
  const figs=$$('.csSlot canvas.e4v').filter(c=>c.offsetWidth).map(c=>{const q=c.getBoundingClientRect(),e=edge(c),s=c.parentNode.querySelector('.e4s'),z=s&&s.getBoundingClientRect(),u=q.height/1680;return{l:r1(q.x+e.l*q.width),r:r1(W-q.x-e.r*q.width),t:r1(q.y+e.t*q.height),foot:r1(q.y+1525*u),h:r1(1464*u),sh:z?r1(Math.hypot(z.y+145*u-(q.y+1525*u),z.x+200*u-q.x)):null}});
  figs.forEach((f,i)=>{if(f.l<0||f.r<0||f.t<0)bad.push('캐릭터 '+(i+1)+' 화면 밖');if(f.sh>2)bad.push('그림자 어긋남 '+f.sh)});
  let mn=[1e9,1e9,1e9,1e9];for(const s of['h2.dkLogo','.srvChip','.e4Mb','.plate','.csInfo','.go','.e4Mg'])for(const e of $$(s)){const q=e.getBoundingClientRect();if(!q.width)continue;const m=[q.top-S[0],W-q.right-S[1],H-q.bottom-S[2],q.left-S[3]];m.forEach((x,i)=>{mn[i]=Math.min(mn[i],x);if(x<-.5)(/csInfo|plate|Logo/.test(s)?note:bad).push(s+' '+['위','오른쪽','아래','왼쪽'][i]+' 여백을 '+r1(-x)+'px 넘음')})}
  const go=$$('.go')[0]?.getBoundingClientRect();return{o:L?'가로':'세로',W,H,sa:S,figs,minIn:mn.map(r1),goUp:go?r1(H-go.bottom):null,spire:r1(B.top+v('--by')+v('--bh')*(L?.025:.0364)),bad,note}}
const diff=(a,b)=>Math.max(0,...a.figs.map((f,i)=>b.figs[i]?Math.max(...['l','r','t','foot','h'].map(k=>Math.abs(f[k]-b.figs[i][k]))):99));
const cols=()=>$$('.csSlot'),sel=()=>cols().findIndex(c=>c.classList.contains('on'));
async function to(k){if(sel()!==k){cols()[k].click();await wait(420)}}
/* 1. 저절로 번갈아 고르기 */
async function auto(n,name,txt){await to(0);await wait(700);const m=meter();let miss=0,far=0;const base={};for(let i=0;i<n&&!quit;i++){const k=(i+1)%2;m.mark();cols()[k].click();if(i%5==0)say({msg:txt+' '+(i+1)+'/'+n});await wait(470);if(sel()!==k)miss++}
  const r=m.end();/* 자리 재기는 프레임을 잰 뒤에 */for(const k of[0,1]){await to(k);await wait(250);base[k]=snap()}for(let i=0;i<4;i++){const k=i%2;await to(k);await wait(250);far=Math.max(far,diff(base[k],snap()))}
  say({row:Object.assign({name,kind:'pick',miss,far:r1(far)},r),snaps:[base[0],base[1]]});return base}
/* 바뀌는 도중 흔들림: 그려진 장면마다 정보 창, 시작 버튼, 배경, 이름표 자리를 재서 처음과 가장 많이 벗어난 값. 캐릭터는 한 장면에 커진 비율도 봄 */
async function shake(n){
  await to(0);await wait(500);
  const box=document.querySelector('#slotOv>.box'),ch=new MessageChannel();let go=true,b0=null,mv=0,step=0,h0=0,N=0,mid=0;
  const big=()=>{const v=[...cols()[1].querySelectorAll('.e4v')].find(e=>e.offsetWidth);return v?v.getBoundingClientRect().height:0};
  const at=()=>[...['.csInfo','.go'].flatMap(s=>{const q=$$(s)[0]?.getBoundingClientRect();return q?[q.top,q.height]:[]}),...$$('.plate').flatMap(e=>{const q=e.getBoundingClientRect();return[q.left,q.top]}),...['--by','--bx'].map(k=>parseFloat(box.style.getPropertyValue(k)))];
  ch.port1.onmessage=()=>{const a=at(),h=big();N++;if(!b0){b0=a;h0=h;return}a.forEach((x,i)=>{mv=Math.max(mv,Math.abs(x-b0[i])||0)});if(h&&h0){const d=Math.abs(h/h0-1);if(d>.002)mid++;step=Math.max(step,d)}h0=h};
  const f=()=>{if(!go)return;ch.port2.postMessage(0);requestAnimationFrame(f)};requestAnimationFrame(f);
  say({msg:'바뀌는 순간을 재는 중이에요. 만지지 말아 주세요'});
  for(let i=0;i<n&&!quit;i++){cols()[(i+1)%2].click();await wait(450)}go=false;
  say({row:{name:(land()?'가로':'세로')+' 바뀌는 순간',kind:'shake',move:r1(mv),step:Math.round(step*100),mid:Math.round(mid/n),frames:N}})}
/* 2. 손으로 고르기 */
const hand=n=>new Promise(res=>{let c=0,miss=0;const m=meter(),lat=[];const end=()=>{WATCH=null;const l=lat.sort((a,b)=>a-b);say({row:Object.assign({name:'손으로 고르기',kind:'hand',miss,latMid:l.length?Math.round(l[l.length>>1]):null,latMax:l.length?Math.round(l[l.length-1]):null},m.end()),snaps:[]});res()};on=end;
  WATCH={pick(t,e){const k=cols().indexOf(t);m.mark();requestAnimationFrame(()=>requestAnimationFrame(x=>{lat.push(x-e.timeStamp);if(sel()!==k)miss++}));c++;say({msg:'두 캐릭터를 번갈아 눌러 주세요 '+c+'/'+n});if(c>=n)setTimeout(()=>on===end&&(on=null,end()),600)}};say({msg:'두 캐릭터를 번갈아 눌러 주세요 0/'+n,skip:'넘어가기'})});
/* 3. 돌리기 */
const turned=want=>new Promise(res=>{if(land()===want)return res(true);const t=setInterval(()=>{if(land()===want||quit){clearInterval(t);on=null;res(!quit)}},100);on=()=>{clearInterval(t);res(false)}});
async function rot(n){const first={},R=[];const keep=async()=>{await wait(900);await to(0);await wait(300);const s=snap(),o=s.o;if(!first[o]){first[o]=s;R.push({o,far:0,bad:s.bad});say({snaps:[s]})}else R.push({o,far:r1(diff(first[o],s)),bad:s.bad})};const m=meter();await keep();let skipped=false;
  for(let i=0;i<n&&!quit;i++){const w=!land();say({msg:'폰을 '+(w?'가로':'세로')+'로 돌려 주세요 '+(i+1)+'/'+n,skip:'돌아가지 않아요',turn:w?'landscape':'portrait'});if(!await turned(w)){skipped=true;break}m.mark();await keep()}
  const f=m.end();say({row:{name:'화면 돌리기',kind:'turn',n:R.length-1,skipped,far:Math.max(0,...R.map(x=>x.far)),bad:[...new Set(R.flatMap(x=>x.bad))],max:f.max,n40:f.n40,n50:f.n50,fps:f.fps,p95:f.p95,laf:f.laf}});return first}
/* 4. 삭제 오조작 방지와 취소 (모의 캐릭터) */
const keyOf=()=>Object.keys(localStorage.dump()).filter(k=>/^ashen-frontier-proto-v1:qa$/.test(k)).map(k=>localStorage.getItem(k)).join();
const del=()=>new Promise(res=>{const before=keyOf(),r={name:'삭제와 취소',kind:'del',early:0,late:0,focus:null,pend:false,cancel:false,same:null,done:false};let t0=0,step=0;const nm=()=>$$('.csSlot.on .plate b')[0]?.textContent;r.who=nm();
  const tell=s=>{step=s;say({msg:['아래 "캐릭터 관리"를 누르고 "캐릭터 삭제"를 눌러 주세요 (연습용이라 괜찮아요)','"삭제하기"를 두 번 빠르게 눌러 보세요','이제 "삭제 취소"를 눌러 주세요'][s],skip:'넘어가기',low:s==1})};
  const end=()=>{clearInterval(iv);WATCH=null;on=null;r.same=before===keyOf();say({row:r});res()};on=end;
  WATCH={up(t){if(t.matches('#e4Man .del')){const dt=performance.now()-t0;(dt<600?r.early++:r.late++);r.firstMs=r.firstMs??Math.round(dt);if(dt<600)setTimeout(()=>{if($$('.csSlot.pend').length&&performance.now()-t0<600)r.leak=true},60)}}};
  const iv=setInterval(()=>{const q=document.querySelector('#e4Man .del'),op=document.querySelector('#e4Man')?.open;if(step==0&&q&&op){t0=performance.now();r.focus=document.activeElement?.textContent;r.shown=document.querySelector('#e4Man .nm')?.textContent;tell(1)}
    if(step==1&&!$$('.csSlot.pend').length&&!op)tell(0);if(step<2&&$$('.csSlot.pend').length){r.pend=true;r.locked=!!$$('.go')[0]?.disabled;r.wait=($$('.csDel')[0]?.textContent.match(/\d+/)||[])[0];tell(2)}
    if(step==2&&$$('.csSlot.pend').length&&!cols()[sel()]?.classList.contains('pend')&&!r.moved){r.moved=true;say({msg:'회색이 된 캐릭터를 누른 뒤 "삭제 취소"를 눌러 주세요',skip:'넘어가기'})}
    if(step==2&&!$$('.csSlot.pend').length){r.cancel=cols().filter(c=>!c.classList.contains('empty')).length==2;r.done=true;setTimeout(end,500);clearInterval(iv)}},40);tell(0)});
addEventListener('message',e=>{if(e.source!==parent||!e.data)return;if(e.data.skip&&on){const f=on;on=null;f()}if(e.data.quit)quit=true});
(async()=>{const t0=Date.now();while(!($$('.csSlot canvas.e4v').length>=2&&cols()[1].style.getPropertyValue('--ch'))){if(Date.now()-t0>90000){say({err:'선택 화면이 90초 안에 뜨지 않았어요'});return}await wait(200)}
  const up=Math.round(performance.now());say({msg:'준비하는 중. 만지지 말아 주세요',info:{up,W:innerWidth,H:innerHeight,dpr:devicePixelRatio}});await wait(3500);
  const q=new URLSearchParams(location.hash.slice(1)),N=+(q.get('n')||40);
  {const m=meter();await wait(4000);say({row:Object.assign({name:'가만히 있을 때',kind:'idle'},m.end())})}
  /* 안내를 크게 띄우고, 확인을 누르면 시작 */
  const gate=t=>new Promise(r=>{on=r;say({gate:t})});
  /* 화면은 바깥 페이지가 저절로 돌림. 못 돌리면 안내를 보고 손으로 돌림 */
  const face=async w=>{if(land()===w)return;say({msg:'폰을 '+(w?'가로':'세로')+'로 돌려 주세요',skip:'돌아가지 않아요',turn:w?'landscape':'portrait'});await turned(w);await wait(1000)};
  if(q.get('full')){
  if(q.get('land')){await face(true);await auto(N,'가로 저절로 고르기','저절로 고르는 중이에요. 만지지 말아 주세요');if(quit)return}
  await face(false);await auto(N,(land()?'가로':'세로')+' 저절로 고르기','저절로 고르는 중이에요. 만지지 말아 주세요');if(quit)return;
  await rot(6);if(quit)return;await face(false);
  await gate('이제 직접 눌러 볼 차례예요. 두 캐릭터를 번갈아 여섯 번 눌러 주세요.');await hand(6);if(quit)return;
  await to(0);await gate('마지막이에요. 연습용 캐릭터를 삭제해 보고 바로 취소합니다. 위에 뜨는 안내를 따라 눌러 주세요.');await del();if(quit)return;
  }else for(const w of[false,true]){
    await face(w);await shake(8);await auto(20,(land()?'가로':'세로')+' 저절로 고르기','저절로 고르는 중이에요. 만지지 말아 주세요');if(quit)return;
    if(w){await face(false);await gate('이제 직접 봐 주세요. 두 캐릭터를 번갈아 열 번 누르면서 화면이 흔들리는지 봐 주세요.');await hand(10);if(quit)return}}
  say({done:1,errs:window.QA_ERR.slice(0,20),fails:(window.QA_LOG?.실패요청||[]).slice(0,20)})})().catch(e=>say({err:'시험 오류: '+e.message}));
addEventListener('error',e=>e.message&&say({jserr:e.message+' @'+String(e.filename||'').split('/').pop()+':'+e.lineno}));
})();
