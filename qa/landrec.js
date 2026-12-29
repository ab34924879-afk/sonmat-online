/* 손맛 온라인 검수 도구 · 새 땅 도착 멈춤 비교 (qa/play.html?build=landcard&landrec=1)
   고치기 전(texcv=0)과 고친 뒤를 번갈아 네 번 열어, 사냥터 세 곳에 도착할 때의 멈춤을 잽니다. 결과는 화면에만 있고 어디로도 보내지 않습니다. */
(()=>{if(!window.__qa||!window.QA)return;
const KEY='landrec',SP=['thorn','fire','ice'],sleep=ms=>new Promise(r=>setTimeout(r,ms)),QS=new URLSearchParams(location.search);
let S=null;try{S=JSON.parse(sessionStorage.getItem(KEY))}catch(e){}
const css=document.createElement('style');css.textContent='#qaBtn,#qaP{display:none!important}#lr{position:fixed;inset:0;z-index:99999;background:#14110d;color:#f1e9d8;font:15px/1.45 system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center;padding:10px;box-sizing:border-box;overflow:auto}#lr[hidden],#lrT[hidden]{display:none}#lr p{margin:0;max-width:600px}#lr button{font:700 17px system-ui,sans-serif;color:#14110d;background:#e8c987;border:0;border-radius:8px;padding:11px 24px}#lr table{border-collapse:collapse;font-size:14px}#lr td,#lr th{border-bottom:1px solid #4a4030;padding:3px 12px;text-align:right}#lr td:first-child,#lr th:first-child{text-align:left}#lrT{position:fixed;left:50%;top:60px;transform:translateX(-50%);z-index:99998;background:#14110de0;color:#ffe2a4;font:700 15px system-ui,sans-serif;padding:6px 14px;border-radius:6px;pointer-events:none}';document.head.append(css);
const box=document.createElement('div');box.id='lr';box.hidden=true;const tip=document.createElement('div');tip.id='lrT';tip.hidden=true;document.body.append(box,tip);
const go=fix=>{const q=new URLSearchParams(location.search);if(fix)q.delete('texcv');else q.set('texcv','0');location.replace(location.pathname+'?'+q+'&r='+Date.now()%1e6)};
const save=()=>sessionStorage.setItem(KEY,JSON.stringify(S));
const begin=()=>{const a=Math.random()<.5?1:0;S={ord:[a,1-a,1-a,a],res:[]};save();go(S.ord[0])};
const med=a=>{a=[...a].sort((x,y)=>x-y);return a.length%2?a[a.length>>1]:(a[a.length/2-1]+a[a.length/2])/2};
function show(){box.hidden=false;const row=f=>{const R=S.res.filter(r=>r.fix==f),all=R.flatMap(r=>r.v);return`<tr><td>${f?'고친 뒤':'고치기 전'}</td><td>${Math.max(...all.map(v=>v[0]))}</td><td>${Math.round(med(all.map(v=>v[0])))}</td><td>${Math.round(all.reduce((a,v)=>a+v[1],0)/R.length)}</td><td>${(all.reduce((a,v)=>a+v[2],0)/R.length).toFixed(1)}</td></tr>`};
  const nm=f=>S.ord[0]==f?'가':'나';box.innerHTML=`<p><b>새 사냥터에 도착할 때의 멈춤</b> (사냥터 ${SP.length}곳, 두 번씩, ms)</p><table><tr><th></th><th>가장 긴 멈춤</th><th>도착마다 가장 긴 멈춤의 가운데 값</th><th>50ms 넘게 멈춘 시간의 합</th><th>멈춘 횟수</th></tr>${row(0)}${row(1)}</table><p>가 = ${S.ord[0]?'고친 뒤':'고치기 전'}, 나 = ${S.ord[0]?'고치기 전':'고친 뒤'}<br><small>각각: ${S.res.map(r=>nm(r.fix)+' '+r.v.map(v=>v[0]).join('/')).join(', ')} · ${innerWidth}x${innerHeight} x${devicePixelRatio}</small></p><p>이 화면을 사진으로 찍어 올려 주세요.</p><div><button>다시 재기</button></div>`;box.querySelector('button').onclick=begin}
async function run(){const n=S.res.length,fix=S.ord[n],v=[];tip.hidden=false;const nm=n==0||n==3?'가':'나';tip.textContent=`${nm}: 잠깐 기다려 주세요 (${n+1}/4)`;await sleep(3000);
  let l=0,G=null;const f=t=>{if(G&&l)G.push(t-l);l=t;requestAnimationFrame(f)};requestAnimationFrame(f);const hp=setInterval(()=>{QA.G.P.hp=window.__qa('maxHp()')},200);
  for(const[i,s]of SP.entries()){tip.textContent=`${nm}: 사냥터 ${i+1}/3 (${n+1}/4)`;await sleep(300);G=[];if(!QA.hunt(s)){G=null;continue}await sleep(5000);const L=G;G=null;v.push([Math.round(Math.max(0,...L)),Math.round(L.reduce((a,x)=>a+(x>50?x:0),0)),L.filter(x=>x>50).length])}
  clearInterval(hp);S.res.push({fix,v});save();if(S.res.length<4)go(S.ord[S.res.length]);else{tip.hidden=true;show()}}
if(S&&S.res.length>=4)show();
else if(S&&(QS.get('texcv')=='0'?0:1)==S.ord[S.res.length]&&QS.has('r'))run();
else{box.hidden=false;box.innerHTML='<p>고치기 전과 고친 뒤를 번갈아 네 번 열면서 사냥터 세 곳으로 저절로 이동해요. 2분쯤 걸리고, 조작하실 것은 없어요.</p><button>기록 시작</button>';box.querySelector('button').onclick=begin}
})();
