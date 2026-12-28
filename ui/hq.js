/* b403 HQ UI: damage trail and low-HP glow for the dock bars. index.html calls uiHQ(hpFrac, mpFrac) from hud();
   it does nothing unless a value changed, and only touches transform / a class, so it costs nothing per frame. */
(function(){
  if(/[?&]uihq=0\b/.test(location.search)){window.uiHQ=null;return}
  const bars={};let low=null;
  function get(k){let b=bars[k];if(b&&b.el.isConnected)return b;const el=document.querySelector('#dkTop .dbar.'+k);if(!el)return null;
    const tr=document.createElement('b');tr.className='hqTr';el.insertBefore(tr,el.firstChild);return bars[k]={el,tr,v:-1,shown:0,t:0}}
  function show(b,v,anim){b.shown=v;b.tr.style.transition=anim?'transform .55s cubic-bezier(.3,.6,.4,1)':'none';b.tr.style.transform='scaleX('+v+')'}
  function set(k,f){const b=get(k);if(!b)return;f=Math.max(0,Math.min(1,f||0));if(Math.abs(f-b.v)<1e-4)return;
    const prev=b.v;b.v=f;
    if(prev<0||f>=b.shown){clearTimeout(b.t);b.t=0;show(b,f,false);return}
    /* only a real loss lights the trail: regeneration (going up) never restarts the wait, so the trail always drains.
       b405 fix: MP ticking up between casts kept restarting the timer, so the spent part of the MP bar stayed lit */
    if(f>prev&&b.t)return;
    if(f<prev){clearTimeout(b.t);b.t=setTimeout(()=>{b.t=0;show(b,b.v,true)},360)}
    else if(!b.t)show(b,f,true)}
  window.uiHQ=function(hp,mp){set('hp',hp);set('mp',mp);
    const l=hp>0&&hp<.3;if(l!==low){low=l;const b=get('hp');if(b)b.el.classList.toggle('hqLow',l)}};
})();
/* b413 PC: the login, consent, server and character-select windows were a fixed 400px column that looked tiny on big
   monitors. On a mouse-and-keyboard screen at least 900px wide they now grow with the window (CSS zoom, so text stays
   crisp) until they fill about 92% of its height, up to 1.8x. Phones and tablets keep the size they had. Work only
   happens when a window opens, changes or the browser is resized. */
(function(){
  if(/[?&]uihq=0\b/.test(location.search))return;
  /* b426: character select left out. Its 1000px-wide stage hit the 46%-of-width cap and was shrunk to 0.85x;
     it now sizes itself from the window height in CSS (index.html, 'b426 PC'), which also keeps its canvases sharp. */
  /* b427: server select left out too; ui/pcentry.css sizes it from the window height over its own wide painting */
  const IDS=['login'];let q=0;
  /* this file runs in <head>: a resize before <body> has been read found no body and threw. Nothing can be sized yet then; go() below fits once the page is read */
  function fit(){q=0;const B=document.body;if(!B)return;const pc=!B.classList.contains('touch')&&innerWidth>=900&&innerHeight>=560;
    for(const id of IDS){const ov=document.getElementById(id);if(!ov)continue;const box=ov.querySelector(':scope>.box');if(!box)continue;
      if(!pc||ov.hidden){if(box.style.zoom)box.style.zoom='';continue}
      /* wide monitors: the login form splits in two, crest and title on the left, the sign-in panel on the right */
      const wide=id==='login'&&innerWidth/innerHeight>=1.45;if(id==='login'){split(box);box.classList.toggle('hqWide',wide);ov.classList.toggle('hqWideOn',wide)}
      box.style.zoom='';const h=box.scrollHeight,w=box.offsetWidth||400;if(!h)continue;
      /* b430: the wide two-column login stops at 1.4x so the sign-in panel stays a compact card beside the big emblem */
      const z=Math.max(.85,Math.min(wide?1.4:1.8,innerHeight*.92/h,innerWidth*(wide?.8:.46)/w));box.style.zoom=Math.abs(z-1)>.02?z.toFixed(3):''}}
  /* wrap the form's children once into a left and a right group; display:contents keeps every other screen exactly as before */
  function split(box){if(box.querySelector(':scope>.hqL'))return;const L=document.createElement('div'),R=document.createElement('div');L.className='hqL';R.className='hqR';
    const kids=[...box.children];for(const k of kids){(k.matches('.dkCrest,.dkLogo,.dkMotto')?L:R).appendChild(k)}box.append(L,R)}
  const later=()=>{if(!q)q=requestAnimationFrame(fit)};
  addEventListener('resize',later);
  const go=()=>{for(const id of IDS){const ov=document.getElementById(id);if(ov)new MutationObserver(later).observe(ov,{attributes:true,attributeFilter:['hidden','class'],subtree:true,childList:true})}later()};
  document.readyState==='loading'?addEventListener('DOMContentLoaded',go):go();
  addEventListener('load',later);
})();
