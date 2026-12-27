/* 검수 전용: 우두머리 증표 시험 창 (B-264). qa/play.html?mark=1 에서만, 가짜 서버로만 돕니다.
   증표 규칙과 교환 창은 정식 게임의 world/bossmark.js를 그대로 씁니다. 이 파일은 기다리지 않고 우두머리를 부르는 단추만 더합니다. */
(()=>{if(!window.__qa||!window.QA||!window.BOSSMARK||QA_SRV=='test'||new URLSearchParams(location.search).get('mark')!='1')return;
const M=window.BOSSMARK,G=QA.G,$=id=>document.getElementById(id),kill=window.__qa('m=>kill(m)'),say=window.__qa('t=>toast(t)');
/* 8시간을 기다리지 않게 마지막으로 받은 구간을 지움 */
const next=()=>{const w=M.data().w;for(const k in w)w[k]=1};
const st=document.createElement('style');st.textContent=`
body:has(.ov:not([hidden])) #mkGo2{display:none}
#mkT{position:fixed;z-index:99998;left:50%;top:calc(env(safe-area-inset-top) + 34px);transform:translateX(-50%);width:min(430px,94vw);max-height:78vh;overflow:auto;box-sizing:border-box;padding:12px;border:1px solid #8a6a38;border-radius:9px;background:#17120cf5;color:#ece2cf;font:14px/1.5 sans-serif}
#mkT[hidden]{display:none}#mkT p{margin:0 0 8px}#mkT .r{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:5px}#mkT .r span{flex:1}
#mkT button{min-height:38px;padding:0 10px;border:1px solid #8a6a38;border-radius:7px;background:#3a2c1a;color:#ffe9c0;font:600 13px/1.1 sans-serif}`;document.head.append(st);
const t=document.createElement('div');t.id='mkT';t.hidden=true;t.innerHTML='<p><b>우두머리 증표 시험</b><br>정식에서는 정해진 때에만 나타나지만, 여기서는 바로 부를 수 있어요. 실제 기록과는 섞이지 않아요.</p>'+Object.keys(M.T).map(k=>`<div class="r"><span>${G.MT[k].name} Lv ${G.MT[k].lv}</span><button data-c="${k}">불러서 싸우기</button><button data-w="${k}">바로 잡기</button></div>`).join('')+'<div class="r" style="margin-top:10px"><button data-x="mark">증표 창 열기</button><button data-x="town">마을 게시판으로</button><button data-x="wipe">증표 비우기</button><button data-x="shut">닫기</button></div>';document.body.append(t);
const go=document.createElement('button');go.textContent='우두머리 시험';go.id='mkGo2';go.onclick=()=>{t.hidden=!t.hidden};document.body.append(go);
const place=()=>{const q=$('qaBtn');const r=q&&q.getBoundingClientRect();go.style.cssText='position:fixed;z-index:99998;'+(r&&r.width?`left:${r.right+6}px;top:${r.top}px;height:${r.height}px;`:'left:50%;top:0;height:28px;')+'padding:0 10px;border:1px solid #8a6a38;border-radius:7px;background:#3a2c1a;color:#ffe9c0;font:600 12px/1 sans-serif'};place();addEventListener('resize',place);
t.addEventListener('click',e=>{const d=e.target.dataset;if(d.c){next();if(G.uiOpen)G.closeUI();QA.crowd(1,d.c);/* 때가 아닌 우두머리는 게임이 바로 치우므로 나타난 것으로 표시 */for(const m of G.A.added)if(m.t.boss){m.bossUp=true;m.lastHit=m.upAt=Date.now()}t.hidden=true}
  else if(d.w){next();const p=G.P,m=G.mk(d.w,p.x+1.2,p.y+.4);m.hp=0;kill(m);G.A.added=G.A.added.filter(x=>x!=m)}
  else if(d.x=='mark'){t.hidden=true;M.open()}
  else if(d.x=='town'){QA.clear();const n=G.NPCS.find(n=>n.kind=='hunt'&&/여명/.test(n.name));G.place(n.x+1.3,n.y+1.3);t.hidden=true;G.openShop0(n)}
  else if(d.x=='wipe'){G.P.bmk=M.read();G.save();say('증표를 비웠어요')}
  else if(d.x)t.hidden=true});
(async()=>{while(!G.started)await new Promise(r=>setTimeout(r,200));M.ready=true;t.hidden=false})();
})();
