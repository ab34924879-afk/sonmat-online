/* 손맛 온라인 · 접속 화면 브랜딩 2차 (로그인 · 캐릭터 선택). Styles: ui/entry2.css. ?entry2=0 shows the previous look.
   This file only adds text and classes to the entry screens; it does not change sign-in, server, slot or save logic. */
(function(){
  if(!document.documentElement.classList.contains('e2'))return;
  const NO='<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.2" fill="none" stroke="#c9a467" stroke-width="1.8"/><path d="M3.8 12.2 12.2 3.8" stroke="#c9a467" stroke-width="1.8"/></svg>';
  /* class roles for the character select panel: what the class does and what it fights with */
  const ROLE={squire:['모든 모험가의 첫걸음','수련용 검 · 레벨 10에 전직'],knight:['검과 방패의 근접 전사','한손검 · 양손검 · 단검'],
    elf:['바람을 읽는 원거리 사냥꾼','활 · 사거리 4칸 · 연속 사격'],mage:['별빛 주문을 다루는 마법사','지팡이 · 화염구']};
  function login(){const ov=document.getElementById('login');if(!ov)return;const box=ov.querySelector(':scope>.box');if(!box||box.querySelector('.e2Brand'))return;
    /* the painted logo (gauntlet, sword and the name in one picture) takes the place of the emblem and the lettered title */
    const h1=box.querySelector('.dkLogo'),cr=box.querySelector('.dkCrest');if(cr)cr.remove();
    if(h1){h1.classList.add('e2Logo');h1.innerHTML='<img src="portrait/bg/logo.webp?v=1" alt="손맛 온라인" width="1280" height="519" decoding="async">'}
    const b=document.createElement('div');b.className='e2Brand';
    b.innerHTML='<div class="e2En">SONMAT ONLINE</div><p class="e2Main">돈보다 노력, 자동보다 손맛.</p>'+
      '<ul class="e2Pl"><li>'+NO+'자동사냥 없음</li><li>'+NO+'전투력 캐시템 없음</li><li>'+NO+'강화 캐시템 없음</li></ul>'+
      '<p class="e2Sub">당신이 투자한 시간과 노력이 성장의 가치가 되는 세계.</p>';
    const mot=box.querySelector('.dkMotto');(mot||box.querySelector('.dkLogo')).after(b);
    /* brand on the left, everything else on the right (ui/hq.js makes the same split on PC and skips it once it is done) */
    if(!box.querySelector(':scope>.hqL')){const L=document.createElement('div'),R=document.createElement('div');L.className='hqL';R.className='hqR';
      for(const k of [...box.children])(k.matches('.dkCrest,.dkLogo,.dkMotto,.e2Brand')?L:R).appendChild(k);box.append(L,R)}
    const f=document.createElement('div');f.className='e2Foot';f.innerHTML='<span><b>손맛 온라인</b>돈보다 노력, 자동보다 손맛.</span><span>쿼터뷰 2D 판타지 MMORPG · PC · 모바일</span>';ov.append(f);
    /* phones held sideways get the two-column layout */
    const two=()=>{const t=document.body.classList.contains('touch')&&innerWidth>innerHeight&&innerHeight<=540;box.classList.toggle('e2Two',t)};
    two();addEventListener('resize',two);new MutationObserver(two).observe(document.body,{attributes:true,attributeFilter:['class']})}
  /* character select: tag each slot and the info panel with its class, and add the class role under the name */
  function slots(){const L=document.getElementById('slotL');if(!L)return;
    const paint=()=>{let bx=null;try{bx=window.__e2Box&&window.__e2Box()}catch(e){}if(!bx)return;
      const cols=[...L.querySelectorAll('.csSlot')];cols.forEach((c,i)=>{const s=bx[i];c.dataset.cls=s?(s.cls||'squire'):''});
      const info=L.querySelector('.csInfo');if(!info)return;const on=cols.findIndex(c=>c.classList.contains('on')),s=bx[on];
      info.dataset.cls=s?(s.cls||'squire'):'';if(!s||info.querySelector('.e2Role'))return;const r=ROLE[s.cls]||ROLE.squire,h=info.querySelector('h3');if(!h)return;
      const d=document.createElement('p');d.className='e2Role';const bb=document.createElement('b');bb.textContent=r[0];d.append(bb,document.createTextNode(r[1]));
      (info.querySelector('.csSub')||h).after(d)};
    new MutationObserver(paint).observe(L,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});paint()}
  const go=()=>{try{login()}catch(e){console.warn('e2 login',e)}try{slots()}catch(e){console.warn('e2 slots',e)}};
  document.readyState==='loading'?addEventListener('DOMContentLoaded',go):go();
})();
