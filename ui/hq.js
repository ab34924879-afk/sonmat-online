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
