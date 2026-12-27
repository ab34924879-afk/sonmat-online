/* 검수 전용: 지하던전 1층 새 그림 시험판 (B-269). qa/play.html?build=dk1 에서만, 가짜 서버로만 돕니다.
   던전 1층에서 바로 시작하고, 볼 만한 자리로 옮기고, 예전 모습(dk1=0)과 바꿔 봅니다. 게임 규칙은 건드리지 않습니다 */
(()=>{if(!window.__qa||QA_SRV=='test'||window.QA_BUILD?.name===undefined)return;
const ev=window.__qa,S=sessionStorage,old=/[?&]dk1=0\b/.test(location.search);
const AT=[['위층 계단',1,178.2,420.6],['굽은 벽',1,143,424],['묘지 방',1,70,488],['아래층 계단',1,160,501],['지상 필드',0,90,150]];
const go=k=>{const[,l,x,y]=AT[k];S.setItem('dk-at',k);ev(`setLayer(${l});{const f=freeNear(${x},${y});P.x=f.x;P.y=f.y}P.vx=P.vy=0;P.mv=P.pend=null;target=null;camFX=null;gJump=1;P.hp=maxHp();1`)};
const st=document.createElement('style');st.textContent=`
#dkB,#dkM button{border:1px solid #8a6a38;border-radius:7px;background:#3a2c1a;color:#ffe9c0;font:600 13px/1.1 sans-serif}
#dkB{position:fixed;z-index:99997;left:calc(env(safe-area-inset-left) + 8px);top:calc(env(safe-area-inset-top) + 62px);height:34px;padding:0 10px;opacity:.9}
#dkM{position:fixed;z-index:99998;left:calc(env(safe-area-inset-left) + 8px);top:calc(env(safe-area-inset-top) + 100px);width:216px;display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:8px;box-sizing:border-box;border:1px solid #8a6a38;border-radius:9px;background:#17120cf5}
#dkM[hidden]{display:none}#dkM button{min-height:40px}#dkM .w{grid-column:1/3;background:#6a3a18}`;document.head.append(st);
const b=document.createElement('button'),m=document.createElement('div');b.id='dkB';b.textContent='던전 시험: '+(old?'예전':'새')+' 모습';m.id='dkM';m.hidden=true;
m.innerHTML=`<button class="w" data-s="1">${old?'새':'예전'} 모습으로 바꾸기</button>`+AT.map((a,k)=>`<button data-k="${k}">${a[0]}</button>`).join('');
b.onclick=()=>{m.hidden=!m.hidden};
m.onclick=e=>{const t=e.target.dataset;if(t.k){go(+t.k);m.hidden=true}else if(t.s){const q=new URLSearchParams(location.search);old?q.delete('dk1'):q.set('dk1','0');location.search=q}};
for(const x of[b,m])for(const n of['pointerdown','touchstart','mousedown'])x.addEventListener(n,e=>e.stopPropagation());
document.body.append(b,m);
const w=setInterval(()=>{let ok=false;try{ok=ev("started&&!P.warp&&GTX.n>=8")}catch(e){}if(ok){clearInterval(w);go(+(S.getItem('dk-at')||0))}},300);
})();
