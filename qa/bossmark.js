/* 검수 전용: 우두머리 증표와 전용 장비 시험 (B-264, 운영자가 시험판 제작을 고름 2026-12-27). qa/play.html?mark=1 에서만, 가짜 서버로만 돕니다.
   정식 게임 파일은 바꾸지 않고 kill()과 save()에 덧붙입니다. 지금 드롭은 그대로 두고 아래 셋만 더합니다.
   1) 오크 대장군, 은빛 웨어울프 족장, 늪 고목 거인, 황금 왕전갈을 잡으면 그 우두머리의 증표 1개 (우두머리마다 8시간에 한 개)
   2) 전용 장비가 OWN_RATE 확률로 바로 떨어짐
   3) 마을의 사냥 정보 게시판에서 증표 need개를 전용 장비 하나로 교환 */
(()=>{if(!window.__qa||!window.QA||QA_SRV=='test'||new URLSearchParams(location.search).get('mark')!='1')return;
const M=window.BOSSMARK=window.__qa('('+function(){
  const T={orcl:{need:5,own:['r_power','w_claymore']},wwalpha:{need:5,own:['p_vigor','s_silk']},kscorp:{need:5,own:['p_arcane','c_ember']},bogel:{need:5,own:['r_life']}},RATE=.1;
  let skip=0;const block=()=>bWin(bNow())+skip,D=()=>P.bmk||(P.bmk={n:{},w:{}}),num=(v,max=9999)=>Number.isInteger(v)&&v>0?Math.min(v,max):0;
  /* 저장: {n:{우두머리:개수}, w:{우두머리:마지막으로 받은 8시간 구간}}. 이 파일이 붙기 전에 게임이 먼저 저장하면 캐릭터 칸의 모르는 항목이 지워지므로,
     시험판은 캐릭터 칸 번호를 붙인 따로 된 칸에 둠. 정식에 넣을 때는 게임의 save()와 불러오기에 한 항목으로 넣어야 함 */
  const KEY=()=>'bmk:'+SLOT;
  function load(){let b=null;try{b=JSON.parse(localStorage.getItem(KEY()))}catch(e){}const o={n:{},w:{}};for(const k in T){o.n[k]=num(b&&b.n&&b.n[k]);o.w[k]=num(b&&b.w&&b.w[k],1e9)}skip=Math.max(0,...Object.values(o.w).map(w=>w-bWin(bNow())));P.bmk=o}
  const save0=save;save=function(){save0.apply(this,arguments);if(SLOT==null||!P.bmk)return;try{localStorage.setItem(KEY(),JSON.stringify(P.bmk))}catch(e){}};
  const kill0=kill;kill=function(m){const r=kill0.apply(this,arguments),t=m&&T[m.type];if(!t||m.tmp)return r;const d=D(),k=m.type;
    if(d.w[k]>=block()){log(`${m.t.name}의 증표는 이 시간대에 이미 받았어요.`,'#c8b8a0');return r}
    d.w[k]=block();d.n[k]=num(d.n[k])+1;log(`${m.t.name}의 증표를 얻었습니다. (${d.n[k]}/${t.need})`,'#ffd23f');toast(d.n[k]>=t.need?`${m.t.name}의 증표 ${d.n[k]}개! 마을 게시판에서 바꿀 수 있어요`:`${m.t.name}의 증표 ${d.n[k]}/${t.need}`,true);
    /* 바로 떨어지는 것은 지금 직업이 쓸 수 있는 것만 (교환 창에서는 모두 고를 수 있음) */if(R()<RATE){const L=t.own.filter(i=>clsOk(ITEMS[i])),it=L[Math.floor(R()*L.length)];drops.push({x:m.x+(R()-.5)*1.4,y:m.y+(R()-.5)*1.4,k:'item',it,n:1,t:0});gearFell(m.t.name,it)}
    save();return r};
  function trade(k,it){const t=T[k],d=D();if(!t||!t.own.includes(it))return'없는 교환이에요';if(num(d.n[k])<t.need)return'증표가 모자라요';if(INV.bag.length>=BAG_MAX)return'가방이 가득 찼어요';
    d.n[k]-=t.need;INV.bag.push(it);SND.play('buy');log(`${MT[k].name}의 증표 ${t.need}개를 ${ITEMS[it].name}(으)로 바꿨습니다.`,'#E8DEC5');save();return''}
  const rows=()=>Object.keys(T).map(k=>({k,name:MT[k].name,lv:MT[k].lv,have:num(D().n[k]),need:T[k].need,own:T[k].own.map(i=>({i,name:ITEMS[i].name,ic:icon(i),st:stat(ITEMS[i],0).split(' · ').filter(x=>!/^(AC 0|MR \+0)$/.test(x)).map(x=>x.replace(/^강화 보너스 \S+ \+0 \(\+1마다 (\d+)\)$/,'강화 +1마다 +$1')).join(' · '),no:!clsOk(ITEMS[i])}))}));
  const open0=HUNTBOARD.open;HUNTBOARD.open=function(n){open0(n);BOSSMARK.onBoard()};
  return{T,load,trade,rows,full:()=>INV.bag.length>=BAG_MAX,next(){skip++},wipe(){P.bmk={n:{},w:{}};skip=0;save()},data:D,show:()=>showUI('markOv'),close:()=>closeUI(),say:t=>toast(t),kill:m=>kill(m),block}
}.toString()+')()');
const G=QA.G,$=id=>document.getElementById(id);
const st=document.createElement('style');st.textContent=`
#markOv .mkL{overflow-y:auto;min-height:0;overscroll-behavior:contain;touch-action:pan-y}
#markOv .mkB{padding:10px 2px 12px;border-bottom:1px solid #3b3323}
#markOv .mkB:last-child{border-bottom:0}
#markOv .mkH{display:flex;align-items:center;gap:10px;margin-bottom:7px}
#markOv .mkH b{flex:1;font-size:16px;color:#fff}
#markOv .mkH small{margin-left:6px;font-size:12.5px;font-weight:400;color:#bdb39d}
#markOv .mkP{display:flex;gap:4px}
#markOv .mkP i{width:12px;height:12px;box-sizing:border-box;border:1.5px solid #8a7648;transform:rotate(45deg) scale(.8)}
#markOv .mkP i.on{background:#e9bd58;border-color:#fbe3a0}
#markOv .mkN{min-width:46px;text-align:right;font-size:16px;font-weight:700;color:#ffe08a;font-variant-numeric:tabular-nums}
#markOv .mkI{display:flex;align-items:center;gap:12px;padding:7px 9px;margin-top:-1px;background:#0b0c10;border:1px solid #3b3323}
#markOv .mkI .ic{flex:none;width:44px;height:44px;box-sizing:border-box;padding:3px;background:#1b1a1f;border:1px solid #57492c}
#markOv .mkI .ic>*{width:100%;height:100%;display:block}
#markOv .mkI .tx{flex:1;min-width:0}
#markOv .mkI .tx b{display:block;font-size:15.5px;color:#E8DEC5}
#markOv .mkI .tx small{display:block;font-size:12.5px;line-height:1.4;color:#a5e08d}
#markOv .mkI .tx small.no{color:#ff9c8c}
#markOv .mkI button{flex:none;min-width:76px;min-height:44px;padding:0 10px;font-size:15px;font-weight:700;color:#201503;background:#e9bd58;border:1px solid #fbe3a0;border-radius:5px;touch-action:manipulation}
#markOv .mkI button:disabled{color:#8d836c;background:#1d1a16;border-color:#3b3323}
#markOv .mkI button.arm{color:#fff;background:#b8332a;border-color:#ff9c8c}
#huntOv .mkGo{min-height:40px;padding:0 12px;border-radius:6px;border:1px solid #2a1a0b;background:#5a3c20;color:#fbeecb;font:700 14px/1 'Gowun Dodum',sans-serif;white-space:nowrap;cursor:pointer}
@media (max-width:560px){#huntOv .hbM,#huntOv .mkGo span{display:none}#huntOv .hbH h3{font-size:17px;white-space:nowrap}}
body:has(.ov:not([hidden])) #mkGo2{display:none}
#mkT{position:fixed;z-index:99998;left:50%;top:calc(env(safe-area-inset-top) + 34px);transform:translateX(-50%);width:min(430px,94vw);max-height:78vh;overflow:auto;box-sizing:border-box;padding:12px;border:1px solid #8a6a38;border-radius:9px;background:#17120cf5;color:#ece2cf;font:14px/1.5 sans-serif}
#mkT[hidden]{display:none}#mkT p{margin:0 0 8px}#mkT .r{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:5px}#mkT .r span{flex:1}
#mkT button{min-height:38px;padding:0 10px;border:1px solid #8a6a38;border-radius:7px;background:#3a2c1a;color:#ffe9c0;font:600 13px/1.1 sans-serif}`;document.head.append(st);
const ov=document.createElement('div');ov.className='ov';ov.id='markOv';ov.hidden=true;ov.innerHTML='<div class="pnl"><div class="ph"><h3>우두머리 증표</h3><button class="x" aria-label="닫기">닫기</button></div><p class="say">우두머리를 잡을 때마다 증표를 하나 얻어요. 모으면 원하는 장비로 바꿀 수 있어요.</p><div class="mkL"></div></div>';
$('manOv').after(ov);ov.querySelector('.x').onclick=()=>M.close();ov.addEventListener('click',e=>{if(e.target===ov)M.close()});
let arm='';
function draw(){const full=M.full();ov.querySelector('.mkL').innerHTML=M.rows().map(r=>{const ok=r.have>=r.need;return`<div class="mkB"><div class="mkH"><b>${r.name}<small>Lv ${r.lv}</small></b><span class="mkP">${Array.from({length:r.need},(_,i)=>`<i class="${i<r.have?'on':''}"></i>`).join('')}</span><span class="mkN">${r.have}/${r.need}</span></div>`+
  r.own.map(o=>{const id=r.k+':'+o.i;return`<div class="mkI"><div class="ic">${o.ic}</div><div class="tx"><b>${o.name}</b><small>${o.st}</small>${o.no?'<small class="no">지금 직업은 착용할 수 없어요</small>':''}</div><button data-mk="${id}" class="${arm==id?'arm':''}" ${ok&&!full?'':'disabled'}>${!ok?`${r.need-r.have}개 더`:full?'가방 가득':arm==id?'한 번 더':'바꾸기'}</button></div>`}).join('')+'</div>'}).join('')}
ov.addEventListener('click',e=>{const b=e.target.closest('[data-mk]');if(!b)return;const id=b.dataset.mk,[k,i]=id.split(':');if(arm!=id){arm=id;draw();return}arm='';const w=M.trade(k,i);M.say(w||`${G.ITEMS[i].name}: 가방에 넣었어요`);draw()});
M.open=()=>{arm='';M.show();draw();ov.querySelector('.mkL').scrollTop=0};
M.onBoard=()=>{const h=document.querySelector('#huntOv .hbH');if(!h||h.querySelector('.mkGo'))return;const b=document.createElement('button');b.type='button';b.className='mkGo';b.innerHTML='<span>우두머리 </span>증표';b.onclick=()=>M.open();h.insertBefore(b,h.querySelector('.hbX'))};
/* 시험용 창: 기다리지 않고 우두머리를 부르거나 바로 잡은 것으로 침. 정식에 넣을 부분이 아님 */
const t=document.createElement('div');t.id='mkT';t.hidden=true;t.innerHTML='<p><b>우두머리 증표 시험</b><br>정식에서는 정해진 때에만 나타나지만, 여기서는 바로 부를 수 있어요. 실제 기록과는 섞이지 않아요.</p>'+M.rows().map(r=>`<div class="r"><span>${r.name} Lv ${r.lv}</span><button data-c="${r.k}">불러서 싸우기</button><button data-w="${r.k}">바로 잡기</button></div>`).join('')+'<div class="r" style="margin-top:10px"><button data-x="mark">증표 창 열기</button><button data-x="town">마을 게시판으로</button><button data-x="wipe">증표 비우기</button><button data-x="shut">닫기</button></div>';document.body.append(t);
const go=document.createElement('button');go.textContent='우두머리 시험';go.id='mkGo2';go.onclick=()=>{t.hidden=!t.hidden};document.body.append(go);
const place=()=>{const q=$('qaBtn');const r=q&&q.getBoundingClientRect();go.style.cssText='position:fixed;z-index:99998;'+(r&&r.width?`left:${r.right+6}px;top:${r.top}px;height:${r.height}px;`:'left:50%;top:0;height:28px;')+'padding:0 10px;border:1px solid #8a6a38;border-radius:7px;background:#3a2c1a;color:#ffe9c0;font:600 12px/1 sans-serif'};place();addEventListener('resize',place);
t.addEventListener('click',e=>{const d=e.target.dataset;if(d.c){M.next();if(G.uiOpen)G.closeUI();QA.crowd(1,d.c);/* 때가 아닌 우두머리는 게임이 바로 치우므로 나타난 것으로 표시 */for(const m of G.A.added)if(m.t.boss){m.bossUp=true;m.lastHit=m.upAt=Date.now()}t.hidden=true}
  else if(d.w){M.next();const p=G.P,m=G.mk(d.w,p.x+1.2,p.y+.4);m.hp=0;M.kill(m)}
  else if(d.x=='mark'){t.hidden=true;M.open()}
  else if(d.x=='town'){QA.clear();const n=G.NPCS.find(n=>n.kind=='hunt'&&/여명/.test(n.name));G.place(n.x+1.3,n.y+1.3);t.hidden=true;G.openShop0(n)}
  else if(d.x=='wipe'){M.wipe();M.say('증표를 비웠어요')}
  else if(d.x)t.hidden=true});
(async()=>{while(!G.started)await new Promise(r=>setTimeout(r,200));M.load();M.ready=true;t.hidden=false})();
})();
