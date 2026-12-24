/* 손맛 온라인 · 오프닝 (인트로) 3차: painted opening (the page loads behind it) -> login. Styles: ui/intro3.css. ?intro3=0 shows the previous opening.
   The whole oath always plays: taps, clicks and keys do nothing until every line is up, and then only a fresh press moves on.
   Nothing here touches sign-in, accounts, characters or saves. */
(function(){
  if(/[?&]intro3=0\b/.test(location.search))return;
  const S=k=>{try{return sessionStorage.getItem(k)}catch(e){return null}};
  const first=!S('af-acct')&&S('af-oath')!=='1';           /* only the first screen of a visit has the opening */
  const wide=()=>matchMedia('(min-aspect-ratio:1/1)').matches,SRC={h:'portrait/bg/intro-wide.webp?v=1',v:'portrait/bg/intro-tall.webp?v=1'};
  const pic={};
  function load(k){if(pic[k])return pic[k].ok;const im=new Image();im.className=k;im.alt='';im.decoding='async';im.draggable=false;im.src=SRC[k];
    pic[k]={im,ok:im.decode().catch(()=>{})};return pic[k].ok}
  const within=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(r,ms))]);
  /* what the opening needs before it may start; a file that never comes only delays it, never blocks it */
  const art=first?load(wide()?'h':'v'):Promise.resolve();
  const font=first&&document.fonts?Promise.all([document.fonts.load('20px SonmatTitle','오로지 내 손으로'),document.fonts.load('20px SonmatBrand','는')]).catch(()=>{}):Promise.resolve();
  if(first){art.then(()=>window.BOOT&&BOOT.part('art'));font.then(()=>window.BOOT&&BOOT.part('font'))}
  /* seconds on the opening's own clock. It only runs while the page is really drawing, so a hidden tab or a stall never swallows a line */
  const STEPS=[[.5,'s1'],[1.7,'s2'],[2.5,'s3'],[3,'s4'],[3.6,'s5'],[4.8,'s6'],[5.4,'s7'],[6.8,'ready']];
  let ran=false,el=null,turn=null;
  /* the painting alone, up from the first moment. Returns where the loading number goes; that small line shows only if the wait is long */
  function pre(){if(el)return el.querySelector('.wt b');
    el=document.createElement('div');el.id='in3';if(!window.IN3_FLAT)el.className='sw';
    el.innerHTML='<div class="pic"></div><div class="fog"></div><div class="sh"></div><div class="hush"></div><div class="ems"></div>'+
      '<div class="tx"><p class="a a1">자동 사냥도 없다.</p><p class="a a2">강해지는 캐시템도 없다.</p><div class="ru"></div>'+
      '<p class="b b1"><s>오로지 내 손으로</s><em aria-hidden="true">오로지 내 손으로</em></p><p class="b b2"><s>강해지리라</s><em aria-hidden="true">강해지리라</em></p>'+
      '<p class="c"><span class="c1">어설픈 각오라면,</span> <span class="c2">검을 들지 마라!</span></p></div><div class="go3">화면을 누르면 시작</div><div class="wt">불러오는 중 <b></b></div>';
    document.body.append(el);
    const wrap=el.querySelector('.pic'),put=k=>{load(k);if(!pic[k].im.isConnected)wrap.append(pic[k].im)};put(wide()?'h':'v');
    /* turning the phone only swaps the painting and the layout: the clock and the lines carry on */
    turn=()=>put(wide()?'h':'v');addEventListener('resize',turn);
    const coarse=matchMedia('(pointer:coarse)').matches,em=el.querySelector('.ems');
    for(let k=0;k<(coarse?10:20);k++){const i=document.createElement('i'),z=1.5+Math.random()*2;i.className='em';
      i.style.cssText=`left:${(Math.random()*100).toFixed(1)}%;width:${z}px;height:${z}px;animation-duration:${(8+Math.random()*8).toFixed(1)}s;animation-delay:${(-Math.random()*14).toFixed(1)}s;--dx:${((Math.random()-.5)*140)|0}px`;em.append(i)}
    const o=el;within(load(wide()?'h':'v'),9000).then(()=>requestAnimationFrame(()=>o.classList.add('play')));
    return el.querySelector('.wt b')}
  /* the page never came up: take the painting away so that whatever is behind it can be seen */
  function drop(){if(ran||!el)return;removeEventListener('resize',turn);el.remove();el=null}
  function run(L,done){if(ran)return;pre();ran=true;
    const box=L.querySelector('.box'),put=k=>{load(k);if(!pic[k].im.isConnected)el.querySelector('.pic').append(pic[k].im)};if(box)box.inert=true;
    let t=0,last=0,n=0,armed=false,down=false;
    const tick=now=>{if(last)t+=Math.min(.1,(now-last)/1000);last=now;while(n<STEPS.length&&t>=STEPS[n][0])el.classList.add(STEPS[n++][1]);
      if(n<STEPS.length)requestAnimationFrame(tick);else{setTimeout(()=>{armed=true},600);put('h');put('v')}};   /* the prompt is fully up before a press can count */
    const leave=()=>{if(!armed)return;armed=false;removeEventListener('keydown',key,true);removeEventListener('resize',turn);
      if(box)box.inert=false;el.classList.add('out');L.classList.add('in3w');done();setTimeout(()=>{el.remove()},600);setTimeout(()=>L.classList.remove('in3w'),1700)};
    /* a press that began before the prompt was up does not count, nor does one out of a run of quick taps still going on from before it */
    let tap=-1e9;const fresh=()=>{const n=performance.now(),q=n-tap>450;tap=n;return armed&&q};
    el.addEventListener('pointerdown',()=>{down=fresh()});el.addEventListener('click',()=>{if(down)leave()});
    const key=e=>{if(e.ctrlKey||e.altKey||e.metaKey||/^F\d/.test(e.key))return;if(e.repeat){tap=performance.now();return}if(e.key==='Enter'||e.key===' '){e.preventDefault();if(fresh())leave()}};
    addEventListener('keydown',key,true);
    const go=()=>requestAnimationFrame(tick);
    within(Promise.all([art,font]),9000).then(()=>{window.BOOT&&BOOT.end();el.classList.add('play','on');go()});
  }
  window.INTRO3={first,pre,run,drop};
})();
