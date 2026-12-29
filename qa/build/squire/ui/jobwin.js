/* 손맛 온라인 · 작은 전직 창 (ui/jobwin.js, ?jobfx=3, 기본 OFF)
   전직하는 동안에도 게임은 멈추지 않는다. 화면 왼쪽 일부만 쓰는 창이라 이동, 공격, 물약을 그대로 쓸 수 있다.
     레벨 10: 창을 억지로 열지 않는다. 위쪽 알림이 잠깐 뜨고, "전직 가능" 버튼이 남아 원하는 때에 누른다(V 키도 된다).
     고르기 → 전직하기 → 마지막 확인. 상세 정보는 같은 창 안에서 따로 본다. 숫자는 게임이 실제로 쓰는 값에서 읽는다.
     맞으면 창이 저절로 닫힌다. 싸우는 중에는 확정할 수 없다(SAFE초 동안 맞지도 때리지도 않고, 쫓아오는 몬스터가 가까이 없어야 한다).
   전직 처리와 지급과 저장은 index.html 의 pickCls 하나만 한다. 이 창은 그것을 부르기만 한다.
   가운데 크게 뜨는 예전 전직 창(#clsOv, 97.6점)은 지우지 않았고, ?jobfx=3 이 없으면 그대로 쓴다. */
(function(){'use strict';
if(!/[?&]jobfx=3\b/.test(location.search))return;
const SAFE=5,NEAR=6,C3=['knight','elf','mage'],$=id=>document.getElementById(id);
/* what this window reads from the game (index.html hands it over in init) */
let E=null;
let box=null,btn=null,note=null,sel=null,view='pick',fightAt=-99,last=null,hp=null,noteT=0,tn=0;
const now=()=>performance.now()/1000,open=()=>!!box&&!box.hidden,can=()=>E.started&&E.P.lv>=E.CLS_LV&&E.P.cls==='squire';
const busy=()=>E.P.dead||E.P.warp||E.P.voy||E.P.raft||window.__INT.on;
const chased=()=>E.mobs.some(m=>!m.dead&&m.aggro&&Math.hypot(m.x-E.P.x,m.y-E.P.y)<NEAR);
/* '' when the change may be confirmed, else the reason in one line */
function why(){if(!can())return'지금은 전직할 수 없어요';if(busy())return'지금은 전직할 수 없어요';return now()-fightAt<SAFE||chased()?'전투가 끝나면 전직할 수 있어요':''}

const CSS=`#jwBtn,#jw{position:fixed;z-index:24;left:calc(10px + env(safe-area-inset-left));font-family:inherit}
#jwBtn{min-height:44px;padding:0 16px 0 12px;display:flex;align-items:center;gap:8px;border-radius:8px;border:1px solid #d9a441;background:#2a200e;color:#ffe3a0;font-size:15px;font-weight:700;cursor:pointer;touch-action:manipulation}#jwBtn[hidden],#jw[hidden],#jwNote[hidden]{display:none}#jwBtn i{width:9px;height:9px;transform:rotate(45deg);background:#ffcf5e;border:1px solid #fff0c0;animation:jwP 1.6s ease-in-out infinite}@keyframes jwP{50%{background:#a8741c}}
#jw{width:264px;box-sizing:border-box;padding:6px 6px 7px;border-radius:10px;border:1px solid #a27a35;background:#17120b;color:#efe6d0;font-size:14.2px;line-height:1.35;touch-action:manipulation;user-select:none;-webkit-user-select:none}
#jw .hd{padding-left:2px;display:flex;align-items:center;justify-content:space-between;height:30px}#jw .hd b{font-size:15px;color:#ffd98a;font-weight:700}#jw .x{width:44px;height:44px;margin:-7px -8px -7px 0;border:0;background:none;color:#d8c9a6;font:400 20px/1 inherit;cursor:pointer}
#jw .c3{display:grid;grid-template-columns:repeat(3,1fr);gap:3px}#jw .c3 button{position:relative;height:86px;padding:0;border-radius:7px;border:1px solid #6d5a34;background:#221a0f;color:#e9dcbc;font:inherit;cursor:pointer;overflow:hidden}#jw .c3 canvas{position:absolute;left:0;top:0;width:100%;height:100%}#jw .c3 span{position:absolute;left:0;right:0;bottom:0;height:20px;line-height:20px;font-size:14px;font-weight:700;background:#120d07e8;text-align:center}#jw .c3 .on{border-color:#ffd876;box-shadow:inset 0 0 0 1px #ffd876}#jw .c3 .on span{background:#6a4a14;color:#fff3cf}
#jw .ln{min-height:20px;margin:6px 1px 7px;text-align:center;word-break:keep-all}#jw .ln.w{color:#ffb39a}
#jw dl{margin:2px 2px 8px;display:grid;grid-template-columns:auto 1fr;gap:2px 10px}#jw dt{color:#c6b592;white-space:nowrap}#jw dd{margin:0;word-break:keep-all}
#jw .qs{margin:6px 2px 9px;text-align:center}#jw .qs b{display:block;font-size:16px;color:#ffe3a0;margin-bottom:2px}#jw .qs .w{color:#ffb39a}
#jw .bt{display:flex;gap:6px}#jw .bt button{min-height:46px;padding:0 12px;border-radius:7px;border:1px solid #8a6d38;background:#231b10;color:#e9dcbc;font:inherit;font-size:14px;cursor:pointer;white-space:nowrap}#jw .bt .go{flex:1;border-color:#ffd876;background:#5a3f12;color:#fff0c4;font-weight:700}#jw .bt .go:disabled{border-color:#5d5038;background:#1d1912;color:#a89d86;cursor:default}
#jwNote{position:fixed;z-index:24;left:50%;top:calc(9% + env(safe-area-inset-top));transform:translateX(-50%);padding:7px 22px 8px;text-align:center;pointer-events:none;border-top:1px solid #d9a441;border-bottom:1px solid #d9a441;background:#17120be0;color:#efe6d0;font-size:13px;white-space:nowrap}#jwNote b{display:block;font-size:18px;color:#ffd98a}
@media (max-height:540px){#jw{padding:3px 6px 6px;width:252px}#jw .c3 button{height:71px}#jw .ln{margin:2px 1px 4px}#jw dl{gap:0 10px;font-size:13.6px;margin-bottom:5px}}
@media (max-height:540px){#jw .hd{height:28px}}
/* .low: a phone on its side where the stick begins right under this window. The line moves up into the title row, so the window ends above the stick's touch area while faces and buttons keep their size */
#jw.low{top:calc(2px + env(safe-area-inset-top))!important;padding:1px 6px 4px}#jw.low .hd{height:26px}#jw.low .c3 button{height:var(--ch,50px)}#jw.low .ln{position:absolute;left:9px;right:42px;top:4px;margin:0;text-align:left;font-weight:700;color:#ffd98a;white-space:nowrap}#jw.low .ln.w{color:#ffb39a}#jw.low .ln+.bt{margin-top:4px}#jw.low .hd.p b{visibility:hidden}#jw.low dl{font-size:13.6px;line-height:1.3;gap:0 8px;margin:1px 2px 2px}#jw.low .qs{margin:0 2px 5px}#jw.low .bt button{min-height:44px}
/* .row: the smallest phones on their side (568x320). Faces and buttons stand in one line, so the window ends above the stick */
#jw.low.row .rw{display:flex;gap:6px;align-items:stretch}#jw.low.row .c3{flex:1;min-width:0}#jw.low.row .c3 button{height:46px}#jw.low.row .c3 span{font-size:13px;height:17px;line-height:17px}#jw.low.row .ln+.bt,#jw.low.row .bt{margin:0;gap:4px}#jw.low.row .bt button{padding:0 8px;min-width:44px;font-size:13.5px}#jw.low.row .qs{flex:1;margin:0;font-size:12.5px;letter-spacing:-.4px;align-self:center}#jw.low.row .qs b{font-size:14.5px;margin:0}#jw.low.row dl{grid-template-columns:auto 1fr auto 1fr;font-size:12.5px;line-height:1.2;gap:0 6px;margin:0 2px}#jw.low.row dl .w4{grid-column:2/5}
#jw .bk{height:44px;margin:-9px 0 -9px -8px;padding:0 10px 0 8px;border:0;background:none;color:#ffe3a0;font:inherit;font-size:14px;cursor:pointer}#jw .bk+b{margin-right:auto}
@media (max-width:480px){#jw{width:232px}#jw:not(.low) .c3 span{font-size:12.5px;letter-spacing:-.6px;white-space:nowrap}#jw:not(.low) .bt .go{font-size:13px;letter-spacing:-.4px;padding:0 4px}#jw:not(.low) .bt [data-a=more]{padding:0 6px;font-size:13px;min-width:44px}}@media (max-width:370px){#jw:not(.low) .bt .go{font-size:12px;letter-spacing:-.7px;padding:0 2px}}
/* upright phone with a short screen (a browser bar showing): lower, so the hero under it stays in sight */
@media (max-width:480px) and (max-height:820px){#jw{padding:3px 6px 6px}#jw .hd{height:25px}#jw .c3 button{height:50px}#jw .ln{margin:2px 1px 3px}#jw dl{font-size:13px;line-height:1.2;gap:0 8px;margin:0 2px 4px}#jw .qs{margin:3px 2px 6px}#jw .bt{gap:4px}#jw .bt button{min-height:44px;padding:0 9px}}`;

const n1=v=>v.toFixed(2)+'초',nw=s=>s.replace(/ /g,'\u00a0');
const NM={knight:'여명기사',elf:'숲그림자',mage:'별술사'},SAY={knight:'앞장서는 전사 · 근접, 검과 방패',elf:'멀리 노리는 궁수 · 활',mage:'별빛을 쏘는 마법사 · 지팡이'};
function facts(c){const A=E.BAL_ASPD,B=E.BAL_RANGE,G=E.GROWTH.TABLES[E.GROWTH.TABLES.length-1][c].join('~'),m=E.CLS[c].gm,mp=Number.isInteger(m)?m:Math.floor(m)+'~'+Math.ceil(m);
  return[['공격',{knight:nw(`한손검 ${n1(A.one)}`)+' '+nw(`양손검 ${n1(A.two)}`),elf:`활 ${n1(A.bow)} · ${B.bow}칸`,mage:`지팡이 ${n1(A.staff)} · 주문 ${B.spell}칸`}[c]],['스킬',{knight:'일격필살, 질풍 돌격',elf:'연속 사격',mage:'화염구'}[c]],
    ['치명타',Math.round(E.CLS[c].crit*100)+'%'],['레벨당',`HP +${G} · MP +${mp}`],['받는 무기',E.CLS_INFO[c].w?E.ITEMS[E.CLS_INFO[c].w].name:'없음 (쓰던 검 그대로)']]}

const IM={};/* the approved portraits from character select, head and shoulders */
function face(cv,c){const k=c+'_'+(E.P.gender==='f'?'f':'m');let im=IM[k];if(!im){im=IM[k]=new Image();im.decoding='async';im.src=`portrait/img2/${k}.webp?v=1`}
  const d=()=>{if(!cv.isConnected)return;const r=cv.getBoundingClientRect(),z=Math.min(3,Math.max(2,devicePixelRatio||1)),w=cv.width=Math.round(r.width*z)||160,h=cv.height=Math.round(r.height*z)||150,g=cv.getContext('2d'),q=FACE[k],N=im.naturalWidth,s=Math.min(N,N*q[2]*.94/Math.min(1,(r.height-20)/46))/* a low cell zooms out so the name never covers the eyes */,x0=Math.max(0,Math.min(N-s,N*q[0]-s/2));g.imageSmoothingQuality='high';g.drawImage(im,x0,im.naturalHeight*q[1],s,s*h/w,0,0,w,h)};
  if(im.complete&&im.naturalWidth)d();else im.addEventListener('load',d,{once:true})}
/* centre x, top y, width of the cut, as parts of the picture */
const FACE={knight_m:[.68,.135,.5],elf_m:[.555,.16,.46],mage_m:[.57,.12,.5],knight_f:[.6,.15,.48],elf_f:[.63,.195,.44],mage_f:[.5,.135,.5]};

function build(){const st=document.createElement('style');st.textContent=CSS;document.head.append(st);
  btn=document.createElement('button');btn.type='button';btn.id='jwBtn';btn.hidden=true;btn.innerHTML='<i></i>전직 가능';
  box=document.createElement('div');box.id='jw';box.hidden=true;box.setAttribute('role','dialog');box.setAttribute('aria-label','전직');
  note=document.createElement('div');note.id='jwNote';note.hidden=true;note.setAttribute('role','status');document.body.append(btn,box,note);
  /* a mouse press never takes the keyboard away from the game (Space stays the attack key) */
  for(const e of[btn,box])e.addEventListener('mousedown',v=>v.preventDefault());
  btn.onclick=()=>show();box.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const a=b.dataset.a;
    if(a==='x')hide();else if(a==='more'){E.SND.play('click');view=view==='more'?'pick':'more';draw()}else if(a==='no'){E.SND.play('click');view='pick';draw()}else if(a==='ask'){if(!sel)return;E.SND.play('open');view='ask';draw()}else if(a==='yes')yes();
    else if(C3.includes(a)){E.SND.play('click');sel=a;draw();warm(a)}});
  twoHands();
  addEventListener('keydown',e=>{if(e.code!=='Escape'||!open()||E.uiOpen)return;e.preventDefault();e.stopImmediatePropagation();if(view!=='pick'){view='pick';draw()}else hide()},true)}
/* A browser makes no click for a finger while another finger is on the screen, so with a thumb on the stick these buttons went dead.
   Only for such a press, lifting the finger on the same button is the click. One finger alone still clicks the usual way. */
function twoHands(){const down=new Set(),press=new Map();let made=-1e9;
  const at=(x,y)=>{const e=document.elementFromPoint(x,y),b=e&&e.closest('#jwBtn,#jw button,#mstAsk button');return b&&!b.disabled?b:null},key=b=>b.id||b.dataset.a||b.textContent;
  addEventListener('pointerdown',e=>{if(e.pointerType!=='touch')return;if(e.isPrimary){down.clear();press.clear()}down.add(e.pointerId);
    if(down.size>1)for(const v of press.values())v.two=true;
    const b=e.target.closest&&e.target.closest('#jwBtn,#jw button,#mstAsk button');if(b&&!b.disabled)press.set(e.pointerId,{k:key(b),two:down.size>1})},true);
  const end=e=>{if(e.pointerType!=='touch')return;down.delete(e.pointerId);const v=press.get(e.pointerId);press.delete(e.pointerId);if(!v||!v.two||e.type!=='pointerup')return;
    const b=at(e.clientX,e.clientY);if(b&&key(b)===v.k){made=performance.now();b.click()}};
  addEventListener('pointerup',end,true);addEventListener('pointercancel',end,true);
  /* should a browser send its own click after all, it must not press what has just appeared in the same place */
  addEventListener('click',e=>{if(e.isTrusted&&performance.now()-made<400&&e.target.closest&&e.target.closest('#jwBtn,#jw,#mstAsk')){e.preventDefault();e.stopImmediatePropagation()}},true)}
/* fetch the effect and the new figure while the player is still reading, so nothing pops in late */
function warm(c){const w=E.CLS_INFO[c].w,eq={...E.INV.eq};if(w){eq.w=w;eq.sh=null}try{window.JOBFX&&JOBFX.pre&&JOBFX.pre(c,{g:E.P.gender,cls:c,eq})}catch(e){}}
function draw(){const w=why(),low=box.classList.contains('low'),hd=(t,k='',b='')=>`<div class="hd ${k}">${b}<b>${t}</b><button type="button" class="x" data-a="x" aria-label="닫기">✕</button></div>`;let h;
  if(view==='ask')h=hd('마지막 확인')+`<div class="qs"><b>${NM[sel]}로 전직할까요?</b><span class="w">전직 후에는 직업을 바꿀 수 없어요.</span></div><div class="bt"><button type="button" data-a="no">다시 고르기</button><button type="button" class="go" data-a="yes" disabled></button></div>`;
  else{h=view==='more'?hd(NM[sel]+' 상세','',low?'<button type="button" class="bk" data-a="more" aria-label="돌아가기">◀ 뒤로</button>':''):hd('직업 선택','p');
    h+=view==='more'?`<dl>${facts(sel).map(([t,d])=>`<dt>${t}</dt><dd>${d}</dd>`).join('')}</dl>`:`<div class="c3">${C3.map(c=>`<button type="button" data-a="${c}" class="${c===sel?'on':''}" aria-pressed="${c===sel}"><canvas></canvas><span>${NM[c]}</span></button>`).join('')}</div><div class="ln">${sel?SAY[sel]:'걸어갈 길을 골라 주세요'}</div>`;const row=box.classList.contains('row');
    if(!(low&&view==='more'))h+=`<div class="bt"><button type="button" data-a="more" ${sel?'':'disabled'}>${view==='more'?'돌아가기':'상세'}</button><button type="button" class="go" data-a="ask"></button></div>`;if(row&&view!=='more')h=h.replace(/(<div class="c3">.*?<\/div>)(<div class="ln">.*?<\/div>)(.*)$/s,'$2<div class="rw">$1$3</div>')}
  if(view==='ask'&&box.classList.contains('row'))h=h.replace(/<div class="qs">.*$/s,x=>`<div class="rw">${x}</div>`);if(view==='more'&&box.classList.contains('row')){const D=facts(sel);h=h.replace(/<dl>.*<\/dl>/s,`<dl>${[0,1,3,2,4].map((i,k)=>`<dt>${D[i][0]}</dt><dd${k<3?' class="w4"':''}>${D[i][1]}</dd>`).join('')}</dl>`)}
  box.innerHTML=h;box.dataset.w='-';if(view==='pick')box.querySelectorAll('.c3 button').forEach(b=>face(b.firstChild,b.dataset.a));if(view==='ask')askAt=now();state(w)}
let askAt=0;
/* the confirm button: locked for 0.6 s so a double tap cannot confirm, and whenever it is not safe */
function state(w){const g=box.querySelector('.go');if(!g)return;const k=w?'w':view==='ask'&&now()-askAt<.6?'l':'';const s=k+view+sel;if(box.dataset.w===s)return;box.dataset.w=s;
  g.disabled=!!k||!sel;g.textContent=w?(w[0]==='전'?'전투 중':'잠시 후'):view==='ask'?'전직하기':sel?NM[sel]+' 전직':'전직하기';const l=box.querySelector('.ln,.qs .w');if(l&&view!=='more'){if(w){l.dataset.o=l.dataset.o||l.textContent;l.textContent=w;l.classList.add('w')}else if(l.dataset.o){l.textContent=l.dataset.o;if(l.classList.contains('ln'))l.classList.remove('w');delete l.dataset.o}}}
/* PC: under the zone name and party. Phone: the button sits there too, the open window takes the corner itself so the stick and the hero stay clear */
function place(){let y=8;for(const id of['zTag','clk','ptyBox']){const e=$(id);if(!e||!e.offsetParent)continue;const r=e.getBoundingClientRect();if(r.width&&r.left<270&&r.bottom<innerHeight*.55)y=Math.max(y,r.bottom+8)}
  /* narrow phone held upright: stop short of the map on the right */
  {const m=$('mapwrap'),l=m&&m.offsetParent!==undefined?m.getBoundingClientRect():null;box.style.width=innerWidth<=480&&innerWidth>340&&l&&l.width?Math.max(174,Math.min(232,Math.floor(l.left)-16))+'px':''}
  {const e=$('pad'),nar=innerHeight>innerWidth&&(innerWidth<=340||innerWidth<=480&&e&&e.offsetWidth>0&&e.getBoundingClientRect().top<200)/* 320px wide, or a browser bar that pushes the stick up: nothing beside the map is wide or tall enough, so the window lies over the map while it is open and stays above the stick and the buttons */;if(nar)box.style.width=Math.min(300,innerWidth-20)+'px';
   const t=e&&e.offsetWidth&&(innerWidth>innerHeight||nar)?e.getBoundingClientRect().top:999,row=!nar&&t<128;if(row){const m=$('mapwrap'),l=m?m.getBoundingClientRect().left:innerWidth;box.style.width=Math.min(364,Math.floor(l)-14)+'px'}if(row!==box.classList.contains('row')){box.classList.toggle('row',row);if(open())draw()}
   const low=t<(nar?200:190),was=box.classList.contains('low');box.classList.toggle('low',low);const ch=low?Math.max(44,Math.min(71,Math.floor(t)-89))+'px':'',c0=box.style.getPropertyValue('--ch');if(ch!==c0)box.style.setProperty('--ch',ch);if((low!==was||ch!==c0)&&open())draw()}
  btn.style.top=Math.round(y)+'px';box.style.top=document.body.classList.contains('touch')?'calc(4px + env(safe-area-inset-top))':Math.round(y)+'px'}
function show(){if(!can()||open()||busy())return;if(E.uiOpen)E.closeUI();note.hidden=true;view='pick';sel=null;E.SND.play('open');place();box.hidden=false;btn.hidden=true;draw()}
function hide(){if(!open())return;E.SND.play('click');box.hidden=true;tick()}
function yes(){const c=sel,w=why();if(w){E.toast(w);return}if(!c||view!=='ask'||now()-askAt<.6)return;box.hidden=true;btn.hidden=true;E.pickCls(c)}
/* ten times a second: combat, being hit, the button */
function tick(){if(!E.started)return;const a=can();
  if(E.P.swingT>0||E.P.chopT>0||E.P.shotT>0||E.P.spinT>0)fightAt=now();
  const hit=last!=null&&(E.P.last<last-.001||E.P.hp<hp-.5);last=E.P.last;hp=E.P.hp;if(hit)fightAt=now();
  if(open()){if(hit||!a||busy()||E.uiOpen){box.hidden=true;if(hit&&a)E.toast('공격받아 전직 창을 닫았어요')}else{state(why());/* the HUD settles a moment after the phone is turned */if((tn=(tn+1)%5)===1)place()}}
  const s=a&&!open()&&!busy()&&!(E.uiOpen&&document.body.classList.contains('touch'));if(btn.hidden===s)btn.hidden=!s;if(s&&(tn=(tn+1)%10)===1)place();
  if(!note.hidden&&now()>noteT)note.hidden=true}
function init(env){if(env)E=env;if(!box){build();setInterval(tick,100);addEventListener('resize',place)}}
window.JOBWIN={init,open:()=>{if(open())hide();else if(E.P.lv<E.CLS_LV)E.toast(`전직은 레벨 ${E.CLS_LV}부터 가능해요`);else if(E.P.cls!=='squire')E.toast(`이미 ${E.CL().t}로 전직했어요`);else show()},
  /* level 10 reached: tell, do not interrupt */
  notice(){note.innerHTML='<b>레벨 10 달성</b>이제 전직할 수 있어요';note.hidden=false;noteT=now()+4.5;tick()},
  safe:()=>!why(),why};
})();
