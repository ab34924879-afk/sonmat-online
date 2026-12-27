/* 검수 전용 (&srv=test&heal=1): 파티 회복 함수의 응답 시간과 회복 개수를 화면 위에 보여 줌 (B-238).
   확정 = 이 기기가 쓴 회복을 서버가 받아 준 횟수, 받음 = 이 기기에 들어온 회복 횟수. 두 번 누르면 0으로.
   '기록 복사'는 한 번 한 번의 값(시각, 시전 ID, 결과, 응답 ms, 받은 양과 HP)을 표로 복사함. 로그인 정보나 계정 이름은 담지 않음 */
(()=>{
  const K='qa-heal-meter',zero=()=>({ms:[],ok:0,no:0,fail:0,got:0,log:[]}),load=()=>{try{return Object.assign(zero(),JSON.parse(localStorage.getItem(K)||'{}'))}catch(e){return zero()}};
  let S=load();
  const box=document.createElement('div');box.style.cssText='position:fixed;left:50%;top:44px;transform:translateX(-50%);z-index:99999;background:rgba(18,16,14,.86);color:#eee;border:1px solid #a07a3a;border-radius:8px;font:600 12px/1.4 sans-serif;padding:5px 9px;text-align:center;white-space:pre;user-select:none';
  const tx=document.createElement('div');box.appendChild(tx);
  const at=(a,f)=>a[Math.min(a.length-1,Math.ceil(a.length*f)-1)],sec=v=>(v/1000).toFixed(2)+'초';
  const show=()=>{const a=[...S.ms].sort((x,y)=>x-y),n=a.length;tx.textContent=`회복 확정 ${S.ok} · 거절 ${S.no} · 무응답 ${S.fail} · 받음 ${S.got}`+(n?`\n응답 평균 ${sec(a.reduce((x,y)=>x+y)/n)} · 95% ${sec(at(a,.95))} · 최대 ${sec(a[n-1])}`:'\n아직 쓴 회복이 없어요')};
  const cp=document.createElement('button');cp.textContent='기록 복사';cp.style.cssText='display:block;margin:4px auto 0;font:600 12px sans-serif;padding:4px 10px;background:#2c2620;color:#f0d79a;border:1px solid #a07a3a;border-radius:6px';
  const csv=()=>'시각,종류,시전ID,결과,응답ms,받은양,받기전HP,받은뒤HP\n'+S.log.map(a=>a.join(',')).join('\n');
  cp.onclick=async e=>{e.stopPropagation();let ok=0;try{await navigator.clipboard.writeText(csv());ok=1}catch(x){const t=document.createElement('textarea');t.value=csv();document.body.appendChild(t);t.select();try{ok=document.execCommand('copy')}catch(y){}t.remove()}cp.textContent=ok?'복사했어요 ('+S.log.length+'줄)':'복사하지 못했어요';setTimeout(()=>cp.textContent='기록 복사',2500)};
  const note=(...a)=>{S.log.push([new Date().toISOString(),...a]);if(S.log.length>400)S.log.shift()};
  const save=()=>{try{localStorage.setItem(K,JSON.stringify(S))}catch(e){}show()};
  box.addEventListener('dblclick',()=>{S=zero();save()});
  const F=window.fetch;window.fetch=function(u,o){
    let cast=false;try{cast=/cloudfunctions\.net\/heal$/.test(String(u))&&JSON.parse(o.body).data.a==='cast'}catch(e){}
    const p=F.apply(this,arguments);if(!cast)return p;const t=performance.now();
    p.then(r=>r.clone().json()).then(j=>{const r=j.result;if(r&&r.ok){S.ok++;S.ms.push(Math.round(performance.now()-t));if(S.ms.length>300)S.ms.shift()}else if(r)S.no++;else S.fail++;note('시전',r&&r.id||'',r?r.ok?r.again?'확정(재확인)':'확정':'거절:'+r.why:'무응답',Math.round(performance.now()-t),'','','');save()},()=>{S.fail++;note('시전','','무응답',Math.round(performance.now()-t),'','','');save()});
    return p};
  window.QA_HEALGOT=(n,a,b)=>{S.got++;note('받음','','','',Math.round(n),Math.round(a),Math.round(b));save()};
  const hook=()=>{try{__qa("(()=>{const o=healSelf;healSelf=function(n){const a=P.hp,r=o.apply(this,arguments);QA_HEALGOT(n,a,P.hp);return r}})()")}catch(e){return setTimeout(hook,300)}};
  hook();box.appendChild(cp);show();document.body.appendChild(box);
})();
