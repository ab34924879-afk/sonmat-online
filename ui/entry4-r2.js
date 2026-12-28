/* 캐릭터 선택창 새 시험판 (?entry4=1&look=4). ChatGPT 1차 시안의 구성(붉은 이름표, 쇠테 창, 상단 메뉴, 관리와 시작의 분리)을 실제 게임 자료로 옮긴 것.
   보이는 순서와 창만 다루고, 서버 변경, 로그아웃, GM 도구, 삭제는 게임에 원래 있던 단추를 그대로 눌러 줌. 새로 저장하는 값은 없음 */
(function(){
  if(!document.documentElement.classList.contains('r2'))return;
  const $=id=>document.getElementById(id),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e},put=(e,x)=>{if(e.textContent!==x)e.textContent=x};
  const svg=(v,d)=>`<svg viewBox="${v}" aria-hidden="true">${d}</svg>`;
  const STAR='M20 9l2 9 9 3-9 2-2 9-2-9-9-2 9-3z';
  const MARK={knight:'<path d="M12 9l8-3 8 3v11q0 9-8 14-8-5-8-14z" fill="none" stroke-width="1.8"/><path d="M20 12l1.8 7 5.2 2-5.2 2-1.8 7-1.8-7-5.2-2 5.2-2z" stroke="none"/>',
    mage:'<path d="M20 5l3 11 10 4-10 4-3 11-3-11-10-4 10-4z" stroke="none"/><circle cx="20" cy="20" r="3" fill="#4a1a17" stroke="none"/>',
    elf:'<path d="M13 6q16 14 0 28" fill="none" stroke-width="2.2"/><path d="M13 6v28M8 20h21" fill="none" stroke-width="1.3"/><path d="M34 20l-7-4 2 4-2 4z" stroke="none"/>',
    squire:'<path d="M20 5l3 5v14h-6V10z" stroke="none"/><path d="M12 25h16M20 25v8" fill="none" stroke-width="2.6"/>'};
  /* 창 두 개: 계정 메뉴, 캐릭터 관리 */
  function dlg(id,label){let d=$(id);if(d)return d;d=el('dialog','e4Dlg');d.id=id;d.setAttribute('aria-label',label);$('slotOv').append(d);
    d.addEventListener('click',e=>{if(e.target===d)d.close()});d.addEventListener('keydown',e=>e.stopPropagation());return d}
  function head(){const w=$('slotWho'),chip=w.querySelector('.srvChip');if(chip&&!chip.dataset.r2){chip.dataset.r2='1';const n=chip.textContent.replace(/^☀\s*|\s*·\s*변경$/g,'');chip.innerHTML=svg('0 0 40 40',`<path d="${STAR}"/>`);{const t=el('span'),[a,...z]=n.split(' ');t.append(a);if(z.length)t.append(el('span','lg',' '+z.join(' ')));chip.append(t)};chip.setAttribute('aria-label',n+', 서버 변경')}
    const mv=[...w.children].filter(e=>!e.matches('.srvChip,.e4Mb'));if(!mv.length)return;const d=dlg('e4Acc','계정 메뉴');
    if(!w.querySelector('.e4Mb')){if(d.open)d.close();d.textContent='';d.append(el('h4','','계정 메뉴'));const x=el('button','x','닫기');x.onclick=()=>d.close();d.append(x);
      const b=el('button','e4Mb');b.innerHTML=svg('0 0 18 14','<path d="M0 1h18M0 7h18M0 13h18"/>');b.setAttribute('aria-label','계정 메뉴');b.onclick=()=>{const v=$('bver'),q=d.querySelector('span');if(v&&v.textContent&&q&&!q.querySelector('i'))q.append(el('i','',' · 빌드 '+v.textContent.replace(/^b/,'')));d.showModal()};w.append(b)}
    for(const e of mv){if(e.tagName=='BUTTON')e.addEventListener('click',()=>d.close());d.lastChild.before(e)}}
  function manage(){const inf=document.querySelector('#slotOv .csInfo'),nm=inf.querySelector('h3').textContent,sub=inf.querySelector('.csSub').textContent,at=()=>[...document.querySelectorAll('#slotOv .csSlot')].findIndex(c=>c.classList.contains('on')),k=at(),d=dlg('e4Man','캐릭터 관리');
    const page=(t,msg,bs)=>{d.textContent='';d.append(el('h4','',t),el('b','nm',nm),el('p','',sub));if(msg)d.append(el('p','msg',msg));for(const[x,c,f]of bs){const b=el('button',c,x);b.onclick=f;d.append(b)}d.querySelector('.safe').focus()};
    const ask=()=>{const t0=performance.now();page('이 캐릭터를 삭제할까요?','1분 뒤에 삭제됩니다. 그 전에는 취소할 수 있어요.',[['그만두기','safe',()=>d.close()],['삭제하기','del',()=>{if(performance.now()-t0<600)return;d.close();
      /* 화면이 그사이 바뀌었으면 아무것도 하지 않음 */const now=document.querySelector('#slotOv .csInfo'),q=now&&now.querySelector('.csDel');if(!q||at()!==k||now.querySelector('h3').textContent!==nm||now.querySelector('.go').disabled)return;if(!q.classList.contains('arm'))q.click();q.click()}]])};
    page('캐릭터 관리','',[['캐릭터 삭제','dim',ask],['닫기','safe',()=>d.close()]]);if(!d.open){d.showModal();d.querySelector('.safe').focus()}}
  function panel(){const inf=document.querySelector('#slotOv .csInfo'),bt=inf&&inf.querySelector('.csBtns');if(!bt)return;const del=inf.querySelector('.csDel');inf.classList.toggle('mt',!del);if(!del)return;inf.classList.toggle('pd',inf.querySelector('.go').disabled);
    let h=inf.querySelector('.e4Hd');const on=document.querySelector('#slotOv .csSlot.on'),i=[...document.querySelectorAll('#slotOv .csSlot')].indexOf(on),s=window.__e2Box&&window.__e2Box()[i];
    if(!h){h=el('div','e4Hd');const m=el('i','mk');m.innerHTML=svg('0 0 40 40',MARK[s&&s.cls]||MARK.squire);const t=el('div','t');t.append(el('b'),el('small'));const g=el('button','e4Mg','캐릭터 관리');g.onclick=manage;h.append(m,t,g);inf.prepend(h)}
    /* 아무것도 입지 않은 캐릭터도 빈 칸 여덟 개를 보여 창 높이가 같게 함 */
    if(!inf.querySelector('.csEq')){const q=el('div','csEq');for(let n=0;n<8;n++)q.append(el('i','csEqC none'));bt.before(q)}
    put(h.querySelector('b'),inf.querySelector('.csSub').textContent.split(' · ').pop());const r=inf.querySelector('.e2Role b');put(h.querySelector('small'),r?r.textContent:'')}
  /* 이름표의 '레벨 · 직업'을 나눠 두어, 아주 좁은 이름표에서는 레벨만 보임 (직업은 그림과 정보 창에 있음) */
  function plates(){for(const m of document.querySelectorAll('#slotOv .csSlot .plate small'))if(!m.children.length&&/^Lv \d+ · /.test(m.textContent)){const[a,b]=m.textContent.split(' · ');m.textContent=a;m.append(el('span','jb',' · '+b))}}
  window.e4R2=()=>{head();panel();plates()};
})();
