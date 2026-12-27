/* 검수 전용: 몬스터 공격 빗나감과 마법 방어 시험 창 (B-273). qa/play.html?build=acmiss 에서만, 가짜 서버로만 돕니다.
   규칙은 시험판 game.txt의 MOBMISS를 그대로 쓰고, 이 파일은 바꿔 보는 단추와 세어 보는 글만 더합니다. */
(()=>{if(!window.__qa||!window.QA||QA_SRV=='test')return;
const M=window.__qa('MOBMISS'),G=QA.G,A=G.A,$=id=>document.getElementById(id),MOB=lv=>lv<20?['wwolf','orcs']:lv<30?['scorp','djinn']:['mgolem','cgolem'];
const st=document.createElement('style');st.textContent=`
body:has(.ov:not([hidden])) #amGo{display:none}
#amT{position:fixed;z-index:99998;right:8px;top:calc(env(safe-area-inset-top) + 34px);width:min(300px,60vw);max-height:70vh;overflow:auto;box-sizing:border-box;padding:9px 10px;border:1px solid #8a6a38;border-radius:9px;background:#17120cf5;color:#ece2cf;font:13px/1.45 sans-serif}
#amT[hidden]{display:none}#amT .r{display:flex;flex-wrap:wrap;gap:5px;margin:3px 0 7px}#amT p{margin:0 0 4px}
#amT button,#amGo{border:1px solid #8a6a38;border-radius:7px;background:#3a2c1a;color:#ffe9c0;font:600 13px/1.1 sans-serif}#amT button{min-height:36px;padding:0 9px}#amT button.on{background:#c9a25a;color:#1c140a}`;document.head.append(st);
const t=document.createElement('div');t.id='amT';t.hidden=true;t.innerHTML=`<p><b>빗나감 확률</b></p><div class="r"><button data-m="">지금</button><button data-m="a">약하게</button><button data-m="b">중간</button><button data-m="c">강하게</button></div>
<p><b>마법 피해 감소</b></p><div class="r"><button data-k="0">지금</button><button data-k="40">새 방식</button></div>
<p id="amS"></p><div class="r"><button data-c="0">근접 10마리</button><button data-c="1">마법 5마리</button><button data-x="heal">체력 채우기</button><button data-x="clear">치우기</button><button data-x="shut">닫기</button></div>`;document.body.append(t);
const go=document.createElement('button');go.id='amGo';go.textContent='빗나감 시험';go.onclick=()=>{t.hidden=!t.hidden};document.body.append(go);
const place=()=>{const q=$('qaBtn'),r=q&&q.getBoundingClientRect();go.style.cssText='position:fixed;z-index:99998;padding:0 10px;'+(r&&r.width?`left:${r.right+6}px;top:${r.top}px;height:${r.height}px`:'left:50%;top:0;height:28px')};place();addEventListener('resize',place);
let t0=0,d0=0;const zero=()=>{M.n[0]=M.n[1]=0;t0=A.gt;d0=A.taken};
const draw=()=>{if(t.hidden||!G.started)return;for(const b of t.querySelectorAll('[data-m]'))b.classList.toggle('on',b.dataset.m==M.id);for(const b of t.querySelectorAll('[data-k]'))b.classList.toggle('on',+b.dataset.k==M.mrk);
  const lv=G.P.lv,[n,m]=M.n,s=A.gt-t0;$('amS').textContent=`AC ${10-G.defP()}. 같은 레벨 몬스터의 기본 공격 ${Math.round(M.pct(lv)*100)}% 빗나감, 마법 피해 ${Math.round(M.mcut(window.__qa('mrP()'))*100)}% 감소. `+(M.on?`기본 공격 ${n}번 가운데 ${m}번 빗나감. `:'')+`받은 피해 1분에 ${s>1?Math.round((A.taken-d0)/s*60):0}`};
setInterval(draw,400);
t.addEventListener('click',e=>{const d=e.target.dataset;if(d.m!=null&&'m'in d){M.set(d.m);zero()}else if(d.k){M.mrk=+d.k;zero()}else if(d.c){QA.crowd(d.c=='0'?10:5,MOB(G.P.lv)[+d.c]);zero()}else if(d.x=='heal'){if(G.P.dead)G.revive();G.P.hp=G.maxHp();G.P.mp=G.maxMp()}else if(d.x=='clear')QA.clear();else if(d.x)t.hidden=true;draw()});
(async()=>{while(!G.started)await new Promise(r=>setTimeout(r,200));place();zero();t.hidden=false;draw()})();
})();
