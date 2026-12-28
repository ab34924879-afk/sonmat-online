/* B-264 우두머리 증표 (빌드 687, 운영자 승인 2026-12-27). 지금 있는 드롭과 장비 능력치는 그대로 두고 셋만 더함:
   1) 아래 네 우두머리를 잡으면 그 우두머리의 증표 1개 (캐릭터마다, 우두머리마다 8시간 구간에 한 개)
   2) 그 우두머리의 전용 장비가 RATE 확률로 바로 떨어짐 (지금 직업이 쓸 수 있는 것만)
   3) 마을 사냥 정보 게시판의 증표 단추에서 증표 need개를 전용 장비 하나로 교환
   캐릭터 저장의 bmk 칸: {n:{우두머리:개수}, w:{우두머리:마지막으로 받은 8시간 구간}}. 없거나 이상한 값은 0으로 읽음 */
window.BOSSMARK=(()=>{
const T={orcl:{need:5,own:['r_power','w_claymore']},wwalpha:{need:5,own:['p_vigor','s_silk']},kscorp:{need:5,own:['p_arcane','c_ember']},bogel:{need:5,own:['r_life']}},RATE=.1;
let E=null,ov=null,arm='';
const num=(v,max)=>Number.isInteger(v)&&v>0?Math.min(v,max):0;
/* 저장에서 읽기, 저장에 쓰기 (아무 증표도 없으면 칸을 만들지 않음) */
const read=b=>{const o={n:{},w:{}};for(const k in T){o.n[k]=num(b&&b.n&&b.n[k],9999);o.w[k]=num(b&&b.w&&b.w[k],1e9)}return o};
const out=b=>b&&Object.values(b.w).some(v=>v>0)?b:undefined;
const D=()=>{const P=E.P();return P.bmk||(P.bmk=read())};
/* kill()에서 부름: 저장과 떨어진 장비 알림은 kill()이 이어서 함 */
function kill(m){const t=T[m.type];if(!E||!t||m.tmp)return;const d=D(),k=m.type,b=E.block();
  if(d.w[k]==b){E.log(`${m.t.name}의 증표는 이 시간대에 이미 받았어요.`,'#c8b8a0');return}
  d.w[k]=b;d.n[k]=num(d.n[k]+1,9999);E.log(`${m.t.name}의 증표를 얻었습니다. (${d.n[k]}/${t.need})`,'#ffd23f');E.toast(d.n[k]>=t.need?`${m.t.name}의 증표 ${d.n[k]}개! 마을 게시판에서 바꿀 수 있어요`:`${m.t.name}의 증표 ${d.n[k]}/${t.need}`,true);
  if(Math.random()<RATE){const L=t.own.filter(i=>E.clsOk(E.ITEMS[i]));if(L.length)E.drop(m,L[Math.floor(Math.random()*L.length)])}}
function trade(k,it){const t=T[k],d=D(),bag=E.bag();if(!t||!t.own.includes(it))return'없는 교환이에요';if(d.n[k]<t.need)return'증표가 모자라요';if(bag.length>=E.BAG_MAX)return'가방이 가득 찼어요';
  d.n[k]-=t.need;bag.push(it);E.SND.play('buy');E.log(`${E.MT[k].name}의 증표 ${t.need}개를 ${E.ITEMS[it].name}(으)로 바꿨습니다.`,'#E8DEC5');E.save();return''}
const css=`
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
@media (max-width:560px){#huntOv .hbM,#huntOv .mkGo span{display:none}#huntOv .hbH h3{font-size:17px;white-space:nowrap}}`;
function ui(){if(ov)return ov;const st=document.createElement('style');st.textContent=css;document.head.append(st);
  ov=document.createElement('div');ov.className='ov';ov.id='markOv';ov.hidden=true;ov.innerHTML='<div class="pnl"><div class="ph"><h3>우두머리 증표</h3><button class="x" aria-label="닫기">닫기</button></div><p class="say">우두머리를 잡을 때마다 증표를 하나 얻어요. 모으면 원하는 장비로 바꿀 수 있어요.</p><div class="mkL"></div></div>';
  document.getElementById('manOv').after(ov);ov.querySelector('.x').onclick=()=>E.closeUI();
  ov.addEventListener('click',e=>{if(e.target===ov){E.closeUI();return}const b=e.target.closest('[data-mk]');if(!b)return;const id=b.dataset.mk,[k,i]=id.split(':');/* 두 번 눌러야 바꿈 */if(arm!=id){arm=id;draw();return}arm='';const fin=w=>{E.toast(w||`${E.ITEMS[i].name}: 가방에 넣었어요`);draw()};/* 캐릭터를 공유 서버가 가지고 있으면 서버가 바꾼다 */if(window.SHARED&&SHARED.own)SHARED.trade({op:'mark',b:k,k:i}).then(r=>{if(!r.why)E.SND.play('buy');fin(r.why)});else fin(trade(k,i))});return ov}
const stat=it=>E.stat(it,0).split(' · ').filter(x=>!/^(AC 0|MR \+0)$/.test(x)).map(x=>x.replace(/^강화 보너스 \S+ \+0 \(\+1마다 (\d+)\)$/,'강화 +1마다 +$1')).join(' · ');
function draw(){const d=D(),full=E.bag().length>=E.BAG_MAX;ov.querySelector('.mkL').innerHTML=Object.keys(T).map(k=>{const{need,own}=T[k],have=d.n[k],ok=have>=need;
  return`<div class="mkB"><div class="mkH"><b>${E.MT[k].name}<small>Lv ${E.MT[k].lv}</small></b><span class="mkP">${Array.from({length:need},(_,i)=>`<i class="${i<have?'on':''}"></i>`).join('')}</span><span class="mkN">${have}/${need}</span></div>`+
  own.map(i=>{const id=k+':'+i,it=E.ITEMS[i];return`<div class="mkI"><div class="ic">${E.icon(i)}</div><div class="tx"><b>${it.name}</b><small>${stat(it)}</small>${E.clsOk(it)?'':'<small class="no">지금 직업은 착용할 수 없어요</small>'}</div><button data-mk="${id}" class="${arm==id?'arm':''}" ${ok&&!full?'':'disabled'}>${!ok?`${need-have}개 더`:full?'가방 가득':arm==id?'한 번 더':'바꾸기'}</button></div>`}).join('')+'</div>'}).join('')}
function open(){ui();arm='';E.showUI('markOv');draw();ov.querySelector('.mkL').scrollTop=0}
/* 게시판 머리줄에 단추 하나 (게시판 창은 처음 열 때 만들어지므로 그때 붙임) */
function board(){ui();const h=document.querySelector('#huntOv .hbH');if(!h||h.querySelector('.mkGo'))return;const b=document.createElement('button');b.type='button';b.className='mkGo';b.innerHTML='<span>우두머리 </span>증표';b.onclick=open;h.insertBefore(b,h.querySelector('.hbX'))}
return{T,RATE,read,out,kill,trade,open,board,apply(e){E=e},data:()=>D()}})();
