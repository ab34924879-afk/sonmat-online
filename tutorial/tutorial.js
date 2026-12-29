/* 손맛 온라인 · 첫 접속 안내 (빌드 387)
   A new character is walked through the basics on the spot, one small card at a time: moving, the bag, the equipment
   window, finding a monster, targeting and attacking it (touch: one tap targets, a double tap attacks; PC: a click
   attacks), the main skill, and the first kill. Each step ends by doing the thing itself, so nobody reads a wall of text.
   It never stops the game: the card sits in the free space at the top, a gold ring points at the button to press,
   and a small arrow by the hero points at the nearest weak monster when it is off screen.
   Only characters made from this build on carry P.tut (the step to resume), so existing characters never see it.
   The 설명서 window gets a button to watch it again. */
(()=>{
'use strict';
const N=9;/* steps 1..9; P.tut=0 or missing means done or never started */
let A=null,on=false,step=0,el=null,ring=null,arrow=null,raf=0,lastX=null,lastY=null,walked=0,killed=false,doneT=0,busy=false,nearM=null,nearT=0,hidden=false,flashT=0,lastU=null;
const css=`
#tutCard{position:fixed;z-index:46;top:calc(env(safe-area-inset-top,0px) + 8px);left:50%;width:min(430px,calc(100vw - 24px));transform:translate(-50%,-8px);opacity:0;
  transition:opacity .35s ease,transform .35s ease;pointer-events:none;color:#efe4cc;font:500 14px/1.5 'Gowun Batang',serif;
  border:1px solid transparent;border-radius:12px;background:linear-gradient(180deg,rgba(38,27,15,.94),rgba(14,10,6,.95)) padding-box,linear-gradient(#f8e3a0,#c8994a 28%,#6e4a18 50%,#d9ae5c 68%,#4e320c) border-box;
  box-shadow:0 10px 30px rgba(0,0,0,.55),0 0 0 1px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,230,170,.12)}
#tutCard.on{opacity:1;transform:translate(-50%,0)}
#tutCard.hide,#tutCard.cov{opacity:0!important}
/* b495: once the card is gone (안내 끄기, finished, or hidden behind a window) its buttons stop catching taps meant for the field */
#tutCard:not(.on) button,#tutCard.hide button,#tutCard.cov button{pointer-events:none!important;visibility:hidden}
#tutCard .tIn{position:relative;padding:11px 15px 11px 15px;display:flex;gap:12px;align-items:flex-start}
#tutCard .tIc{flex:0 0 38px;height:38px;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 50% 35%,#4a361a,#1a1209);box-shadow:inset 0 0 0 1px #c9a25a88,0 0 12px #e8b04a30}
#tutCard .tIc svg{width:22px;height:22px}
#tutCard .tTx{flex:1;min-width:0}
#tutCard .tK{display:flex;align-items:center;gap:8px;font:400 11px/1 'SonmatUI','Gowun Batang',serif;letter-spacing:.14em;color:#c9a25a}
#tutCard .tDots{display:flex;gap:4px;margin-left:auto;margin-right:62px}
#tutCard .tDots i{width:6px;height:6px;border-radius:50%;background:#5a4628;box-shadow:inset 0 0 0 1px #000}
#tutCard .tDots i.d{background:#c9a25a}#tutCard .tDots i.c{background:#f8e3a0;box-shadow:0 0 6px #f8d27a}
#tutCard h4{margin:5px 0 3px;font:400 18px/1.25 'SonmatUI','SonmatTitle','Gowun Batang',serif;letter-spacing:.04em;color:#f3d68e;text-shadow:0 1px 2px #000,0 0 10px #e8a84a40}
#tutCard p{margin:0;color:#e6dac0;text-shadow:0 1px 1px #000}
#tutCard p b{color:#ffe7a6;font-weight:700}
#tutCard kbd{display:inline-block;min-width:1.5em;padding:0 5px;margin:0 1px;border-radius:4px;font:700 11.5px/1.55 ui-monospace,monospace;text-align:center;color:#2a1c08;background:linear-gradient(#fff1c4,#d7ad5c);box-shadow:0 1px 0 #6e4a18,inset 0 -1px 0 #b0843a}
#tutCard .tB{display:flex;gap:8px;justify-content:flex-end;margin-top:8px}
#tutCard .tB:empty{display:none}
#tutCard button{pointer-events:auto;cursor:pointer;border-radius:7px;padding:5px 13px;font:400 13px/1.2 'SonmatUI','Gowun Batang',serif;letter-spacing:.06em}
#tutCard button.go{color:#2a1a06;border:1px solid #f8e3a0;background:linear-gradient(#f6d98e,#c8994a);box-shadow:0 2px 0 #5a3c12,0 0 10px #e8b04a40}
#tutCard button.sk{color:#c9b48a;border:1px solid #6e5430;background:rgba(0,0,0,.35)}
#tutCard .tX{position:absolute;top:6px;right:8px;pointer-events:auto;cursor:pointer;border:0;background:none;color:#a8916a;font:400 11.5px/1 'SonmatUI','Gowun Batang',serif;letter-spacing:.06em;padding:4px 2px}
#tutCard .tX:hover{color:#f3d68e}
#tutCard.ok .tIc{background:radial-gradient(circle at 50% 35%,#6a8a3a,#1e2a10);box-shadow:inset 0 0 0 1px #c8e88a,0 0 16px #b8e07a80}
#tutCard .tOk{position:absolute;inset:0;border-radius:12px;display:grid;place-items:center;font:400 20px/1 'SonmatUI','SonmatTitle',serif;letter-spacing:.1em;color:#ffe9a8;text-shadow:0 0 14px #e8b04a,0 2px 2px #000;
  background:radial-gradient(ellipse at center,rgba(60,42,14,.92),rgba(20,14,6,.96));opacity:0;transition:opacity .2s}
#tutCard.ok .tOk{opacity:1}
#tutRing{position:fixed;z-index:45;pointer-events:none;border-radius:50%;display:none;
  box-shadow:0 0 0 2px #f8e3a0,0 0 0 5px rgba(232,176,74,.35),0 0 18px 4px rgba(248,214,122,.55);animation:tutP 1.3s ease-in-out infinite}
#tutRing.sq{border-radius:10px}
#tutRing::after{content:attr(data-l);position:absolute;left:50%;top:calc(100% + 8px);transform:translateX(-50%);white-space:nowrap;padding:2px 9px;border-radius:999px;font:400 12px/1.5 'SonmatUI','Gowun Batang',serif;letter-spacing:.06em;color:#2a1a06;background:linear-gradient(#f6d98e,#c8994a);box-shadow:0 1px 4px #000}
#tutRing.up::after{top:auto;bottom:calc(100% + 8px)}
#tutRing[data-l=""]::after{display:none}
@keyframes tutP{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.08);opacity:.75}}
#tutArrow{position:fixed;z-index:45;left:0;top:0;width:0;height:0;pointer-events:none;display:none}
#tutArrow svg{position:absolute;left:-21px;top:-21px;width:42px;height:42px;filter:drop-shadow(0 0 6px #f8c85a) drop-shadow(0 2px 2px #000)}
#tutArrow span{position:absolute;left:0;top:24px;padding:1px 8px;border-radius:999px;background:rgba(14,10,6,.72);box-shadow:inset 0 0 0 1px #c9a25a66;transform:translateX(-50%);white-space:nowrap;font:400 11.5px/1.4 'SonmatUI','Gowun Batang',serif;color:#ffe7a6;text-shadow:0 1px 2px #000,0 0 6px #000;letter-spacing:.04em}
#tutCard.small{font-size:12.5px;line-height:1.42}#tutCard.small .tIn{padding:8px 12px;gap:9px}#tutCard.small .tIc{display:none}#tutCard.small h4{font-size:15.5px;margin:3px 0 2px}#tutCard.small .tTx{display:grid;grid-template-columns:1fr auto;column-gap:10px}#tutCard.small .tK,#tutCard.small h4{grid-column:1/-1}#tutCard.small .tB{margin:0;align-self:end;flex-direction:column-reverse;gap:5px}#tutCard.small .tB button{white-space:nowrap}#tutCard.small .tK{font-size:10px}#tutCard.small button{padding:4px 11px;font-size:12px}
/* b632 phones held sideways: a narrow card on the left, between the zone label and the joystick, so the hero in the middle stays in view */
#tutCard.side{transform:translate(-8px,0)}#tutCard.side.on{transform:none}
#tutCard.side .tIn{padding:7px 10px 8px}#tutCard.side .tTx{display:block}#tutCard.side h4{font-size:14.5px;letter-spacing:0}
#tutCard.side p{word-break:keep-all}#tutCard.side .tB{flex-direction:row-reverse;justify-content:flex-start;gap:7px;margin-top:6px}#tutCard.side .tB button{position:relative;min-height:34px;padding:3px 11px}#tutCard.side .tB button.go{flex:1}
#tutCard.side .tK{letter-spacing:.04em;white-space:nowrap}#tutCard.side .tDots{gap:3px;margin-right:54px}#tutCard.side .tDots i{width:5px;height:5px}
#tutCard.free,#tutCard.free.on{transform:none!important}#tutCard.free .tDots{margin-right:78px}#tutCard.side.end .tK{display:none}#tutCard.side.end h4{margin-top:0}
/* low screens: the buttons move beside the text */
#tutCard.side.wide .tTx{padding-right:88px}#tutCard.side.wide .tB{position:absolute;right:9px;bottom:8px;width:80px;margin:0;flex-direction:column-reverse;gap:6px}#tutCard.side.wide .tB:empty{display:none}#tutCard.side.wide.end .tIn{box-sizing:border-box;min-height:94px}#tutCard.side.wide.end h4{white-space:nowrap;font-size:13px}#tutCard.side.wide .tB button{width:100%;min-height:36px;padding:3px 4px;letter-spacing:0;flex:none}
@media (prefers-reduced-motion:reduce){#tutRing{animation:none}#tutCard{transition:none}}
`;
const IC={
  hi:'<svg viewBox="0 0 24 24" fill="none" stroke="#f3d68e" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.4 5 5.6.7-4.1 3.8 1.1 5.5L12 15.3 7 18l1.1-5.5L4 8.7 9.6 8z"/></svg>',
  move:'<svg viewBox="0 0 24 24" fill="none" stroke="#f3d68e" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/></svg>',
  bag:'<svg viewBox="0 0 24 24" fill="none" stroke="#f3d68e" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 8V6.5a3.5 3.5 0 0 1 7 0V8"/><path d="M4.5 8h15l-1.2 12h-12.6z"/><path d="M9 12.5h6"/></svg>',
  eq:'<svg viewBox="0 0 24 24" fill="none" stroke="#f3d68e" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v5.5c0 4.3-3 7.7-7 9.5-4-1.8-7-5.2-7-9.5V6z"/><path d="M12 8v8M9 11h6"/></svg>',
  look:'<svg viewBox="0 0 24 24" fill="none" stroke="#f3d68e" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2" fill="#ff7a4a" stroke="none"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg>',
  atk:'<svg viewBox="0 0 24 24" fill="none" stroke="#f3d68e" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M19.5 3.5h1v1L10 15l-1-1z"/><path d="M7 13l4 4M8.5 15.5l-4 4M5.5 18.5l-1.5-1.5"/></svg>',
  sk:'<svg viewBox="0 0 24 24" fill="none" stroke="#f3d68e" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L5 13.5h6L10 22l9-12h-6.5z"/></svg>',
  win:'<svg viewBox="0 0 24 24" fill="none" stroke="#f3d68e" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4h10v4a5 5 0 0 1-10 0z"/><path d="M7 6H4c0 3 1.5 4.5 3.3 4.8M17 6h3c0 3-1.5 4.5-3.3 4.8M12 13v4M8.5 20.5h7l-1-3.5h-5z"/></svg>'
};
const T=()=>A.touch();
/* each step: icon, title, body (touch or PC), the element the ring points at, and the buttons it shows */
const S={
  1:{m:'직접 움직이고 베는 게임이에요. 첫 사냥까지 짧게 안내할게요.',ic:'hi',h:'솔빛 마을에 오신 것을 환영해요',p:()=>`손맛 온라인은 <b>자동사냥 없이</b> 직접 움직이고 베는 게임이에요. 첫 사냥까지 조작법을 하나씩 짧게 알려 드릴게요.`,go:'시작하기',sk:'건너뛰기'},
  2:{m:'왼쪽 아래 <b>둥근 패드</b>를 끌어 조금 걸어 보세요.',ic:'move',h:'걸어 보기',p:()=>T()?`왼쪽 아래 <b>둥근 패드</b>를 끌면 그 방향으로 걸어요. 마을 안을 조금 걸어 보세요.`:`<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> 나 방향키로 걷거나, <b>땅을 클릭</b>하면 그곳으로 걸어가요. 누르고 있으면 커서를 따라 계속 걸어요.`,at:()=>T()?'pad':null,lab:'끌어서 이동'},
  3:{m:'<b>가방</b>을 열어 보세요. 물약·주문서·장비가 모두 여기 있어요.',ic:'bag',h:'가방 열기',p:()=>T()?`<b>가방</b> 버튼을 눌러 보세요. 물약·주문서·주운 장비가 모두 여기에 들어가요.`:`<kbd>Tab</kbd> 이나 <b>가방</b> 버튼으로 열어요. 물약·주문서·주운 장비가 모두 여기에 들어가요.`,at:()=>'bInv',lab:'가방',ui:'invOv'},
  4:{m:'<b>장비</b> 창에서 입은 장비와 능력치를 봐요. 가방의 장비를 누르고 <b>착용</b>을 누르면 입어요.',ic:'eq',h:'장비 창',p:()=>T()?`이번엔 <b>장비</b> 버튼이에요. 지금 입은 무기와 갑옷, 능력치를 볼 수 있어요. 가방의 장비를 누른 뒤 <b>착용</b>을 누르면 갈아입어요.`:`<kbd>C</kbd> 나 <b>장비</b> 버튼으로 열어요. 지금 입은 무기와 갑옷, 능력치가 보여요. 가방의 장비를 클릭한 뒤 <b>착용</b>을 누르면 갈아입어요.`,at:()=>'bEq',lab:'장비',ui:'eqOv'},
  5:{m:'화살표를 따라 마을 밖으로! 몬스터를 <b>한 번 누르면</b> 타겟이 돼요.',ic:'look',h:'첫 사냥감 찾기',p:()=>T()?`화살표를 따라 마을 밖으로 나가 몬스터를 <b>한 번 누르면</b> 타겟으로 잡혀요. <b>타겟</b> 버튼은 가까운 몬스터를 차례로 골라 줘요.`:`화살표를 따라 마을 밖으로 나가세요. 몬스터를 <b>클릭하면</b> 다가가서 바로 공격해요.`,at:()=>T()?'bTgt':null,lab:'타겟',mob:1},
  6:{m:'같은 몬스터를 <b>빠르게 두 번</b> 누르거나 <b>공격</b> 버튼을 누르세요.',ic:'atk',h:'공격하기',p:()=>T()?`같은 몬스터를 <b>빠르게 두 번 누르면</b> 쓰러질 때까지 공격해요. <b>공격</b> 버튼을 눌러도 돼요.`:`몬스터를 <b>클릭</b>하거나 <kbd>Space</kbd> 를 누르면 공격해요. 누르고 있으면 계속 베어요.`,at:()=>'bAtk',lab:'공격',mob:1},
  7:{m:'<b>일격필살</b> 버튼으로 강한 한 방! 마나를 쓰고 잠시 뒤 다시 쓸 수 있어요.',ic:'sk',h:'스킬 쓰기',p:()=>T()?`<b>일격필살</b> 버튼을 눌러 강한 한 방을 날려 보세요. 마나(MP)를 쓰고, 다시 쓰려면 잠시 기다려야 해요.`:`<kbd>Q</kbd> 나 <b>일격필살</b> 버튼으로 강한 한 방을 날려요. 마나(MP)를 쓰고, 다시 쓰려면 잠시 기다려야 해요. 스킬창은 <kbd>K</kbd>.`,at:()=>'bSpin',lab:'스킬',mob:1,go:'다음'},
  8:{m:'쓰러뜨리면 경험치·금화를 얻어요. 체력이 줄면 <b>초급 물약</b>을 드세요.',ic:'atk',h:'끝까지 쓰러뜨리기',p:()=>`몬스터를 쓰러뜨리면 경험치와 금화를 얻고, 떨어진 아이템은 <b>가까이 가면</b> 주워요. 체력이 줄면 ${T()?'아래 단축칸의':''} <b>초급 물약</b>${T()?'':' <kbd>1</kbd>'}을 마시세요.`,mob:1},
  9:{m:'장비·물약은 상점에서, 위험하면 <b>마을귀환</b>. 헷갈리면 <b>설명서</b>를 보세요.',ic:'win',h:'첫 사냥 성공!',p:()=>`이제 혼자서도 충분해요. 마을의 무기·방어구 상점과 약초상에서 장비와 물약을 사고, 위험하면 <b>마을귀환</b>${T()?'':' <kbd>4</kbd>'} 주문서로 돌아오세요. 레벨 10이 되면 전직할 수 있어요. 조작이 헷갈리면 <b>설명서</b>를 펼쳐 보세요.`,go:'모험 계속하기'}
};
function mk(){if(el)return;const st=document.createElement('style');st.id='tutCss';st.textContent=css;document.head.append(st);
  el=document.createElement('div');el.id='tutCard';el.setAttribute('role','status');el.setAttribute('aria-live','polite');
  el.innerHTML='<div class="tIn"><div class="tIc"></div><div class="tTx"><div class="tK"><span class="tN"></span><span class="tDots"></span></div><h4></h4><p></p><div class="tB"></div></div></div><button class="tX" type="button" tabindex="-1">안내 끄기</button><div class="tOk">잘했어요</div>';
  document.body.append(el);
  el.querySelector('.tX').addEventListener('click',e=>{e.stopPropagation();e.currentTarget.blur();skip()});
  /* taps on the card never reach the game underneath */
  for(const k of['pointerdown','click'])el.addEventListener(k,e=>e.stopPropagation());
  ring=document.createElement('div');ring.id='tutRing';document.body.append(ring);
  arrow=document.createElement('div');arrow.id='tutArrow';arrow.innerHTML='<svg viewBox="0 0 34 34"><defs><linearGradient id="tutAg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c8994a"/><stop offset=".6" stop-color="#ffe9a8"/><stop offset="1" stop-color="#f6d98e"/></linearGradient></defs><path d="M5 10.5L20 10.5 20 4 31 17 20 30 20 23.5 5 23.5z" fill="url(#tutAg)" stroke="#3a2608" stroke-width="1.4" stroke-linejoin="round"/></svg><span></span>';document.body.append(arrow)}
/* short phones (landscape) get the one-line versions so the card never reaches the buttons */
const SQ=/[?&]sqpack=1\b/.test(location.search);/* 견습 패키지 시험판 */
const small=()=>T()&&(innerHeight<520||SQ&&innerWidth<=360);
function paint(){const s=S[step];if(!s)return;el.classList.remove('ok');el.classList.toggle('end',step==1||step==N);
  el.querySelector('.tIc').innerHTML=IC[s.ic];el.querySelector('.tN').textContent=step==1?'모험 안내':step==N?'안내 완료':`모험 안내 · ${step-1}/${N-2}`;
  el.querySelector('.tDots').innerHTML=step==1?'':Array.from({length:N-1},(_,i)=>`<i class="${i+2<step?'d':i+2==step?'c':''}"></i>`).join('');
  el.querySelector('h4').textContent=s.h;el.querySelector('p').innerHTML=small()&&s.m?s.m:s.p();
  const B=el.querySelector('.tB');B.innerHTML='';
  if(s.sk){const b=document.createElement('button');b.className='sk';b.type='button';b.tabIndex=-1;b.textContent=s.sk;b.onclick=e=>{e.currentTarget.blur();skip()};B.append(b)}
  if(s.go){const b=document.createElement('button');b.className='go';b.type='button';b.tabIndex=-1;b.textContent=s.go;b.onclick=e=>{e.currentTarget.blur();step==N?finish():next()};B.append(b)}
  el.querySelector('.tX').style.display=step==1||step==N?'none':'';
  requestAnimationFrame(()=>el.classList.add('on'))}
function go(n){step=n;A.P().tut=n;try{A.save()}catch(e){}paint();place();win()}
/* an open window keeps clear of the card: let it fit again when the card changes or goes */
function win(){if(window.keepWin)requestAnimationFrame(window.keepWin)}
function next(){if(step>=N)return finish();go(step+1)}
/* a step done by the player: a short "잘했어요" on the card, then the next one */
function done(to){if(busy||!on)return;busy=true;el.classList.add('ok');try{A.snd('equip')}catch(e){}
  setTimeout(()=>{busy=false;if(!on)return;go(to||step+1)},900)}
function stop(){on=false;step=0;cancelAnimationFrame(raf);raf=0;if(el){el.classList.remove('on');ring.style.display='none';arrow.style.display='none';win()}}
function finish(){const P=A.P();P.tut=0;try{A.save()}catch(e){}try{A.snd('lvl')}catch(e){}stop()}
function skip(){const P=A.P();P.tut=0;try{A.save()}catch(e){}stop();try{A.toast('안내를 껐어요 · 설명서에서 다시 볼 수 있어요')}catch(e){}}
/* b632 sideways phones: the free spot on the left, under the zone label (and any buffs or party list) and above the joystick, clear of the hero.
   Returns false when there is no room, then the card takes its place at the top */
function side(){if(!small()||document.body.classList.contains('port'))return false;const box=id=>{const e=document.getElementById(id),r=e&&e.getBoundingClientRect();return r&&r.width&&r.height?r:null};
  const z=box('zRow'),pad=box('pad');if(!pad)return false;let y=z?z.bottom:34;for(const id of['buffs','ptyBox']){const r=box(id);if(r&&r.left<innerWidth*.3)y=Math.max(y,r.bottom)}
  const x=Math.round(z?z.left:10),max=Math.round(innerWidth/2-44-x);if(max<190)return false;
  el.classList.add('side');el.style.left=x+'px';el.style.top=Math.round(y+5)+'px';
  for(const w of[236,320]){el.classList.toggle('wide',w>236);el.style.width=Math.min(w,max)+'px';if(y+5+el.offsetHeight<=pad.top-4)return true}
  return false}
/* an open window that lies over the card: the card steps aside until it closes */
function covered(u){if(!u||!el.classList.contains('side'))return false;const p=document.querySelector('#'+u+' .pnl');if(!p)return false;const a=p.getBoundingClientRect(),b=el.getBoundingClientRect();
  return a.width>0&&a.left<b.right-2&&a.right>b.left+2&&a.top<b.bottom-2&&a.bottom>b.top+2}
/* the card sits in the free strip between the zone label and the minimap (phones have little height to spare) */
function place(){if(!el)return;const sm=small();if(sm!=el.classList.contains('small')){el.classList.toggle('small',sm);if(on)paint()}
  if(!SQ||!window.FREESPOT||!on)return usual();watch();
  /* 시험판: 전투 단추, 조이스틱, 단축칸, 체력, 지금 눌러야 할 단추, 열린 창의 닫기 단추를 가리면 빈자리를 찾아 옮긴다 */
  const u=A.ui(),s=S[step],at=s&&s.at&&s.at(),H=hard(),key=step+'|'+u+'|'+at+'|'+innerWidth+'x'+innerHeight+'|'+el.offsetHeight;
  if(key==freeK&&!FREESPOT.hit(el,H))return;
  el.classList.remove('free');el.style.transition='none';usual();if(FREESPOT.hit(el,H)){el.classList.add('side','free');el.classList.remove('wide');
    const left=FREESPOT.put(el,{hard:H,soft:[[FREESPOT.hero(),6],['#mapbox',3],['#dkLog',2],['#dkChat',2],['#dkMenu',1],['#zRow',1],['#jwBtn',2],...(u?[['#'+u+' .pnl',4]]:[])],widths:[340,312,280,250,220],near:[.5,0]});tight=left>0}else tight=false;
  freeK=step+'|'+u+'|'+at+'|'+innerWidth+'x'+innerHeight+'|'+el.offsetHeight;void el.offsetHeight;el.style.transition=''}
/* 지금 가리면 안 되는 것: 전투 단추, 조이스틱, 단축칸, 체력, 지금 눌러야 할 단추, 열린 창의 제목 줄 */
function hard(){const u=A.ui(),s=S[step],at=s&&s.at&&s.at();return['#tCtl button','#pad','#hot','#dkTabs','#dkTop',...(at?['#'+at]:[]),...(u?['#'+u+' .ph']:[])]}
/* 화면을 돌리는 순간에는 숨고, 조작부가 자리를 잡으면 다시 놓는다. 자리가 없으면 숨긴 채 둔다(누를 곳의 고리와 화살표는 그대로 보인다) */
let gd=null;function watch(){if(gd||!SQ||!window.FREESPOT||!el)return;gd=FREESPOT.guard(el,{hard,place:()=>{freeK='';place();return FREESPOT.hit(el,hard())},skip:()=>!on||hidden||el.classList.contains('cov')})}
let freeK='',tight=false;
function usual(){
  if(side())return;el.classList.remove('side','wide');const z=document.getElementById('zRow'),mw=document.getElementById('mapbox')||document.getElementById('mapwrap'),vw=innerWidth;
  const zr=z?z.getBoundingClientRect():null,mr=mw?mw.getBoundingClientRect():null;let L=12,R=vw-12;
  if(zr&&zr.width&&zr.top<90)L=Math.max(L,zr.right+10);if(mr&&mr.width&&mr.top<90&&mr.left>vw/2)R=Math.min(R,mr.left-10);
  const want=Math.min(430,vw-24);
  if(R-L>=Math.min(want,300)){const w=Math.min(want,R-L),c=Math.min(Math.max((L+R)/2,L+w/2),R-w/2);el.style.width=w+'px';el.style.left=c+'px';el.style.top=`calc(env(safe-area-inset-top,0px) + 8px)`}
  else{el.style.width=want+'px';el.style.left='50%';el.style.top=(zr?Math.round(zr.bottom+6):48)+'px'}}
/* the bottom of the play field: the HUD dock covers the canvas below it */
let vbT=0,vbV=0;function viewBot(){const n=performance.now();if(n-vbT>500){vbT=n;const d=document.getElementById('dock'),r=d&&d.getBoundingClientRect();vbV=r&&r.height>4&&r.top>innerHeight*.4?r.top:innerHeight}return vbV}
function vis(e){if(!e)return null;const r=e.getBoundingClientRect();return r.width>2&&r.height>2&&r.bottom>0&&r.right>0&&r.left<innerWidth&&r.top<innerHeight?r:null}
function setRing(x,y,w,h,lab,sq){ring.style.display='block';ring.style.left=x+'px';ring.style.top=y+'px';ring.style.width=w+'px';ring.style.height=h+'px';ring.classList.toggle('sq',!!sq);ring.dataset.l=lab||'';ring.classList.toggle('up',y+h+30>innerHeight)}
/* nearest monster a new hero can take on (no guards, no bosses, not far above the hero's level) */
function nearest(){const P=A.P(),L=A.mobs();let b=null,bd=1e9;for(const m of L){if(m.dead||!m.t||m.t.guard||m.t.boss||(m.t.lv||1)>P.lv+2)continue;const d=Math.hypot(m.x-P.x,m.y-P.y);if(d<bd){bd=d;b=m}}return b}
function frame(now){raf=requestAnimationFrame(frame);if(!on)return;const P=A.P();
  /* out of the way while a shop, menu or death screen is up */
  const u=A.ui(),hide=!A.started()||P.dead||(u&&u!='invOv'&&u!='eqOv'&&u!='skOv')||A.busy();
  if(hide!=hidden){hidden=hide;el.classList.toggle('hide',hide)}
  if(hide){ring.style.display='none';arrow.style.display='none';return}
  if(now-flashT>1000||u!=lastU){flashT=now;lastU=u;place();el.classList.toggle('cov',covered(u)||tight&&!!u)}
  const s=S[step];if(!s)return;
  /* progress the player made on their own */
  if(!busy){
    if(lastX!=null){const d=Math.hypot(P.x-lastX,P.y-lastY);if(d<2)walked+=d}lastX=P.x;lastY=P.y;
    if(step==2&&walked>=3.5)done();
    else if(s.ui&&u==s.ui)done();
    else if(step==5&&T()){const t=A.target();if(t&&!t.dead&&t.t&&!t.t.guard)done()}
    else if(step==8&&killed)done()}
  /* the ring on the button to press (the inventory/equipment buttons are hidden behind their own window once open) */
  let rr=null;const id=s.at&&s.at();if(id&&!(s.ui&&u==s.ui))rr=vis(document.getElementById(id));
  /* an open window lies over the button to press: point at the window's close button first */
  let shut=false;if(rr&&u){const w=document.querySelector('#'+u+' .pnl'),x=document.querySelector('#'+u+' .ph .x:last-child'),a=w&&w.getBoundingClientRect(),c=vis(x);
    if(a&&c&&a.left<rr.right-4&&a.right>rr.left+4&&a.top<rr.bottom-4&&a.bottom>rr.top+4){rr=c;shut=true}}
  /* hunting steps: ring on the monster itself when it is on screen, otherwise an arrow by the hero */
  let mob=null;if(s.mob&&!shut){const t=A.target();if(t&&!t.dead&&t.t&&!t.t.guard)mob=t;else{if(now-nearT>400||!nearM||nearM.dead){nearT=now;nearM=nearest()}mob=nearM}}
  let showA=false;
  if(mob){const[mx,my]=A.scr(mob.x,mob.y),z=A.zm(),h=(mob.t.h||40)*z,cx=mx,cy=my-h*.45,on2=cx>20&&cy>20&&cx<innerWidth-20&&cy<viewBot()-24;
    if(on2&&!rr){const r=Math.max(26*z,h*.6);setRing(cx-r,cy-r,r*2,r*2,step==5?(T()?'한 번 누르기':'클릭'):step==6&&T()?'두 번 누르기':'',false)}
    let gx=cx,gy=cy,gl=null;
    /* still inside the village: lead to the gateway on the way, the palisade has no other way out */
    if(!on2&&A.town){const tw=A.town,inT=Math.hypot(P.x-tw.x,P.y-tw.y)<tw.r+.4,mOut=Math.hypot(mob.x-tw.x,mob.y-tw.y)>tw.r+1;
      if(inT&&mOut){let bg=null,bd=1e9;for(const g of A.gates()){const d=Math.hypot(g.x-P.x,g.y-P.y)+Math.hypot(mob.x-g.x,mob.y-g.y);if(d<bd){bd=d;bg=g}}
        if(bg){const ox=bg.x-tw.x,oy=bg.y-tw.y,ol=Math.hypot(ox,oy)||1,ex=bg.x+ox/ol*1.5,ey=bg.y+oy/ol*1.5;[gx,gy]=A.scr(ex,ey);gl=`마을 출구 · ${Math.round(Math.hypot(ex-P.x,ey-P.y))}칸`}}}
    if(!on2){const[hx,hy]=A.scr(P.x,P.y),a=Math.atan2(gy-hy,gx-hx),R=Math.min(92,innerHeight*.2),ax=hx+Math.cos(a)*R,ay=hy-26*A.zm()+Math.sin(a)*R;
      arrow.style.display='block';arrow.style.transform=`translate(${ax}px,${ay}px)`;arrow.querySelector('svg').style.transform=`rotate(${a}rad)`;
      const tiles=Math.round(Math.hypot(mob.x-P.x,mob.y-P.y));arrow.querySelector('span').textContent=gl||`${mob.t.name||'몬스터'} · ${tiles}칸`;showA=true}
    if(!on2&&!rr)ring.style.display='none'}
  if(rr){const pad=6;setRing(rr.left-pad,rr.top-pad,rr.width+pad*2,rr.height+pad*2,shut?'닫기':s.lab,true)}
  else if(!mob)ring.style.display='none';
  if(!showA)arrow.style.display='none'}
function start(from){mk();on=true;killed=false;walked=0;lastX=null;hidden=false;el.classList.remove('hide');step=0;go(from||1);cancelAnimationFrame(raf);raf=requestAnimationFrame(frame)}
window.TUT={
  /* called once the hero is in the world; A gives read access to the game without opening its insides */
  init(api){A=api;const P=A.P();const n=+P.tut||0;if(n>0&&n<=N)setTimeout(()=>start(n),1200)},
  restart(){if(!A)return;start(2)},
  active:()=>on,
  ev(kind,d){if(!on||busy)return;
    if(kind=='kill'){killed=true;if(step==8)done();else if(step>=5&&step<8){/* finished it before the steps caught up */if(step==7)done(9);else done(7)}}
    else if(kind=='hit'){if(step==5||step==6)done(7)}
    else if(kind=='skill'){if(step==7)done(killed?9:8)}}
};
})();
