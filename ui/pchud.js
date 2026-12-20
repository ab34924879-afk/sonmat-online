/* 손맛 온라인 · PC 하단 HUD (b424). PC only (mouse, no touch): the phone dock is untouched.
   - left: character panel with bag / skills / gear / menu under it (moved by layoutHUD when window.PCHUD is on)
   - centre: HP / MP / day dial, then a larger chat with tabs (전체 / 대화 / 시스템) and a button that opens it upward for history
   - right: F1~F12 and 1~0 · E R T on two rows, attack and the Q skill under them
   Nothing here touches stats, combat, saves, Firebase, hotkeys or how chat is sent. ?pchud=0 (or ?uihq=0) keeps the old dock. */
(function(){'use strict';
const OFF=/[?&](uihq|pchud)=0\b/.test(location.search);
window.PCHUD=!OFF&&!matchMedia('(pointer:coarse)').matches;
if(!window.PCHUD)return;
const TABS=[['all','전체'],['lc','대화'],['sys','시스템']];
function build(){const B=document.body,log=document.getElementById('dkLog');if(!B||!log)return false;
  if(B.classList.contains('touch')){window.PCHUD=false;return true}
  B.classList.add('pch');if(document.getElementById('chBox'))return true;
  let f='all',up=false;try{f=localStorage.getItem('af-chf')||'all'}catch(e){}if(!TABS.some(t=>t[0]===f))f='all';
  const box=document.createElement('div');box.id='chBox';const inr=document.createElement('div');inr.id='chIn';
  const bar=document.createElement('div');bar.id='chTabs';
  bar.innerHTML=TABS.map(([k,n])=>`<button type="button" data-cf="${k}">${n}</button>`).join('')+'<button type="button" id="chUp" title="대화창 크게 / 작게 (기록 보기)" aria-label="대화창 펼치기"><i></i></button>';
  log.parentNode.insertBefore(box,log);inr.append(bar,log);box.append(inr);
  const paint=()=>{log.dataset.f=f;bar.querySelectorAll('[data-cf]').forEach(b=>b.classList.toggle('on',b.dataset.cf===f));box.classList.toggle('up',up);
    const u=document.getElementById('chUp');u.setAttribute('aria-label',up?'대화창 접기':'대화창 펼치기');log.scrollTop=log.scrollHeight};
  bar.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='chUp')up=!up;else{f=b.dataset.cf;try{localStorage.setItem('af-chf',f)}catch(_){}}paint();
    try{document.getElementById('cv')?.focus?.()}catch(_){}});
  /* the opened chat closes again with Escape or a click on the game */
  addEventListener('keydown',e=>{if(up&&e.key==='Escape'){up=false;paint()}},true);
  addEventListener('pointerdown',e=>{if(up&&!box.contains(e.target)&&!e.target.closest('#dkChat')){up=false;paint()}},true);
  paint();try{window.dispatchEvent(new Event('resize'))}catch(e){}return true}
function go(){if(!build())requestAnimationFrame(go)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
})();
