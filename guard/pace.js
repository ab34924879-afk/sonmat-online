/* 손맛 온라인 · 자동 입력 기록 (PACE, B-359). 기록만 하고, 막거나 불이익을 주지 않는다.
   꺼져 있는 것이 기본이다. 켜지 않으면 입력을 듣지도, 저장하지도 않는다. 켜기: ?pace=1 (시험), 정식으로 켤 때는 아래 LIVE를 true로.
   LIVE를 켜기 전에: 입력 간격은 처리방침(policy/privacy.html)에 없는 새 수집 항목이다. 처리방침 13조대로 30일 전에 알리고 다시 동의를 받아야 한다.

   보는 것 (같은 키, 같은 단추마다 따로):
   - 같은 간격: 누른 간격 100개의 표준편차가 평균의 2%보다 작은 것이 3번 이어짐. 사람이 박자를 맞춰 두드려도 2.8~6%는 흔들린다
     (1~5초 간격, 건강한 성인 18명, PMC3818774. 0.2~2초는 3~6%, 같은 글이 옮긴 Madison 2001)
   - 같은 자리: 손가락 터치 100번이 소수점까지 똑같은 자리
   - 만든 입력: 사람이 아니라 스크립트가 만든 입력 100번 (isTrusted가 false)
   남기는 것: 걸린 날짜와 세 가지의 횟수뿐. 걸린 날부터 14일이 지나면 다음 저장 때 지운다. 걸린 적이 없으면 아무것도 남기지 않는다. 어떤 키를 눌렀는지, 어디를 눌렀는지는 남기지 않는다.
   한계: 간격을 일부러 흔드는 프로그램은 못 잡는다. 저장본을 고치면 지울 수 있다. 손이 불편해 보조 프로그램을 쓰는 사람도 걸릴 수 있으므로 이 기록만으로 제재하지 않는다 */
(function(root){'use strict';
const LIVE=false,N=100,CV=.02,RUN=3,KEEP=14,MIN=120,MAX=30000;
function make(today){let keys=new Map(),spot=null,same=0,fake=0,days=[];
  /* older than KEEP days (today counts as one): gone at the next save */
  const old=()=>{const e=Date.parse(today())-(KEEP-1)*864e5;days=days.filter(r=>!(Date.parse(r.d)<e))};
  const mark=f=>{const d=today();let r=days[days.length-1];if(!r||r.d!==d){r={d,iv:0,sp:0,sc:0};days.push(r);if(days.length>KEEP)days.shift()}r[f]++};
  return{
    /* k: which key or button, t: the event's own time in ms */
    press(k,t){let s=keys.get(k);if(!s){if(keys.size>40)keys.clear();keys.set(k,s={t,n:0,a:0,b:0,run:0});return}
      const g=t-s.t;s.t=t;if(!(g>=MIN&&g<=MAX)){s.n=s.a=s.b=s.run=0;return}
      s.n++;const e=g-s.a;s.a+=e/s.n;s.b+=e*(g-s.a);
      if(s.n>=N){const sd=Math.sqrt(s.b/(s.n-1));if(sd<s.a*CV){if(++s.run>=RUN){s.run=0;mark('iv')}}else s.run=0;s.n=s.a=s.b=0}},
    touch(x,y){if(spot&&spot[0]===x&&spot[1]===y){if(++same>=N-1){same=0;spot=null;mark('sp')}}else{spot=[x,y];same=0}},
    made(){if(++fake>=N){fake=0;mark('sc')}},
    read(a){days=(Array.isArray(a)?a:[]).filter(r=>r&&/^\d{4}-\d\d-\d\d$/.test(r.d)).slice(-KEEP).map(r=>({d:r.d,iv:r.iv|0,sp:r.sp|0,sc:r.sc|0}))},
    out(){old();return days.length?days.map(r=>({...r})):undefined}}}
/* one line for the GM window */
const line=a=>(Array.isArray(a)?a:[]).filter(r=>r&&r.d).map(r=>`${String(r.d).slice(0,10)}: `+[['같은 간격',r.iv],['같은 자리 터치',r.sp],['만든 입력',r.sc]].filter(x=>x[1]>0).map(x=>`${x[0]} ${x[1]|0}번`).join(', ')).join(' / ');
if(typeof module!=='undefined'&&module.exports){module.exports={make,line};return}
const on=LIVE||/[?&]pace=1\b/.test(location.search),day=()=>new Date(Date.now()+9*36e5).toISOString().slice(0,10),T=make(day);
root.PACE={on,line,read:a=>on&&T.read(a),out:()=>on?T.out():undefined,
  /* playing(): only presses made while walking and fighting count, not shop or window clicks */
  start(playing){if(!on)return;
    addEventListener('keydown',e=>{if(e.repeat||!playing()||e.target&&/^(INPUT|TEXTAREA)$/.test(e.target.tagName))return;if(!e.isTrusted){T.made();return}T.press('k'+e.code,e.timeStamp)},true);
    addEventListener('pointerdown',e=>{if(!playing())return;if(!e.isTrusted){T.made();return}const b=e.target&&e.target.closest&&e.target.closest('button,[id]');T.press('p'+(b&&b.id||'')+(e.button|0),e.timeStamp);if(e.pointerType=='touch')T.touch(e.clientX,e.clientY)},true)}};
})(typeof window==='undefined'?globalThis:window);
