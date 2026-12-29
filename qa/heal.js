/* 검수 전용 (&srv=test&heal=1): 파티 회복 하나하나를 누른 순간부터 저장될 때까지 따라가는 상자 (B-238).
   게임이 알려 주는 표시(window.QA_TR)와 화면 글자만 읽고, 게임 값은 바꾸지 않는다. 시전 ID는 서버가 만든 무작위 번호와 순번이다. 로그인 정보, 계정 이름, 주소는 담지 않는다.
   - 제목 줄을 끌면 옮겨지고, 한 번 누르면 접히거나 펴진다. 접어 두어도 기록은 계속된다. 작은 화면에서는 접힌 채로 시작한다.
   - '기록 복사': 요약, 쓴 회복 표, 받은 회복 표, 일어난 순서. 두 사람의 표는 시전 ID로 이어진다. 다시 보낸 요청은 같은 ID 한 줄에 횟수로 적힌다.
   - '초기화': 두 번 누르면 0으로. 숫자를 두 번 두드려도 된다. */
(()=>{
  let K='';const VER=10,now=()=>performance.timeOrigin+performance.now(),r1=x=>x==null||x===''?'':Math.round(x*10)/10,iso=t=>t?new Date(t).toISOString():'';
  const zero=()=>({v:VER,since:now(),tap:0,stop:0,cast:{},recv:{},log:[]});let S=zero(),dirty=0;
  const game=s=>{try{return __qa(s)}catch(e){return''}},hpmp=()=>game('[P.hp,P.mp]')||['',''];
  const cut=(o,n)=>{const k=Object.keys(o);for(let i=0;i<k.length-n;i++)delete o[k[i]]};
  const save=()=>{dirty=1};setInterval(()=>{if(!dirty)return;dirty=0;flush();show()},400);
  const flush=()=>{if(!K)return;try{localStorage.setItem(K,JSON.stringify(S))}catch(e){}};addEventListener('pagehide',flush);
  const note=(w,id,x)=>{S.log.push([iso(now()),w,id||'',x||'']);if(S.log.length>600)S.log.splice(0,S.log.length-600);save()};
  /* 자연 회복과 몬스터에게 맞은 피해는 지난 회복과 섞이지 않게 따로 더해 둔다 */
  let rgH=0,rgM=0,dmg=0;window.QA_RG=(h,m)=>{rgH+=h;rgM+=m;for(const id in S.cast){const c=S.cast[id];if(c.t0&&!c.end)c.rg=(c.rg||0)+m}};window.QA_DMG=d=>{dmg+=d};
  const other=()=>{if(rgH||rgM)note('자연 회복','',`HP +${r1(rgH)} MP +${r1(rgM)}`);if(dmg)note('맞은 피해','',`HP -${r1(dmg)}`);rgH=rgM=dmg=0};
  let shown=null;const C=id=>S.cast[id]||(cut(S.cast,300),S.cast[id]={}),R=id=>S.recv[id]||(cut(S.recv,300),S.recv[id]={});
  window.QA_TAP=()=>{S.tap++;QA_TAP.t=now();save()};window.QA_STOP=()=>{S.stop++;note('누름','','기기에서 막힘(대기시간, MP, 거리 등)')};
  window.QA_TR=(w,id,o)=>{const t=now();
    if(w=='press'){other();const c=C(id);Object.assign(c,{t0:QA_TAP.t&&t-QA_TAP.t<1000?QA_TAP.t:t,tc:t,k:o.k,b:o.b,a:o.a,n:0,rg:0});note('시전',id,`MP ${r1(o.b)}→${r1(o.a)}`)}
    else if(w=='send'){const c=C(id);c.n=(c.n||0)+1;if(c.n==1)c.ts=t;note(c.n>1?'다시 보냄':'보냄',id,c.n>1?`${c.n}번째`:'')}
    else if(w=='answer'){const c=C(id),no=o.why=='net'||o.why=='rate';c.ta=t;c.r=no?'무응답':o.ok?'확정':'거절';c.why=o.why||'';c.ag=o.again?1:0;c.tm=o.tm||0;c.sv=o.sv||0;c.hid=document.hidden?1:0;if(o.ok)c.end=t;c.a2=hpmp()[1];note(c.r,id,(o.why||'')+(o.again?' (서버가 이미 아는 요청)':'')+` ${Math.round(t-c.ts)}ms`)}
    else if(w=='refund'){const c=C(id);c.rf=(c.rf||0)+1;c.rm=o.mp;c.rb=o.b;c.ra=o.a;note(o.late?'MP 환급 (상대가 못 받음)':'MP 환급',id,`${r1(o.b)}→${r1(o.a)}`)}
    else if(w=='settle'){const c=C(id);c.end=t;c.st=o.ok?'확정':'거절:'+(o.why||'');c.a2=hpmp()[1];note('정산',id,c.st)}
    else if(w=='in'){other();const c=R(id);if(!c.ti){c.ti=t;c.age=o.age;c.nom=o.n}note('도착',id,`확정 ${Math.round(o.age)}ms 뒤`)}
    else if(w=='ready'){const c=R(id);c.rd=o.ok?(o.x?'먼 자리':'됨'):'안 됨';note(o.ok?(o.x?'미리 표시: 그 자리에 없었음':'미리 받음 표시됨'):'미리 표시 안 됨',id)}
    else if(w=='mark'){const c=R(id.split('#')[0]);c.tk=t;note(o.ok?'받음 표시됨':'받음 표시 안 됨',id)}
    else if(w=='give'){const c=R(id.split('#')[0]);c.g=(c.g||0)+1;if(!c.th){c.th=t;c.b=o.b;c.a=o.a}else c.a=o.a;c.ac=(c.ac||0)+(o.a-o.b);shown=c;note('HP 오름',id,`${r1(o.b)}→${r1(o.a)} (회복 ${o.n})`)}
    else if(w=='drop'){R(id).x=o.why;note('버림',id,o.why)}
    else if(w=='dupe'){const c=R(id.split('#')[0]);c.d=(c.d||0)+1;note('중복 수신 막음',id)}
    else if(w=='saved'){const c=R(id);if(!c.tv)c.tv=t;note('서버에 저장됨',id)}save()};
  const sum=()=>{const c=Object.values(S.cast),r=Object.values(S.recv),n=f=>c.filter(f).length,add=(a,f)=>a.reduce((x,y)=>x+(f(y)||0),0);return[['누름',S.tap],['기기에서 막힘',S.stop],['시전',n(x=>x.t0)],['서버 요청',add(c,x=>x.n)],['재전송',add(c,x=>Math.max(0,(x.n||0)-1))],['확정',n(x=>x.r=='확정'||x.st=='확정')],['거절',n(x=>x.r=='거절'||x.st&&x.st!='확정')],['최종 무응답',n(x=>x.r=='무응답')],['미정산',+game('(P.hq||[]).length')||0],['MP 환급',add(c,x=>x.rf)],['받음',add(r,x=>x.g)],['버림',r.filter(x=>x.x).length],['중복 요청 막음',n(x=>x.ag)],['중복 수신 막음',add(r,x=>x.d)]]};
  const st=a=>{a=a.filter(x=>x>=0).sort((x,y)=>x-y);const q=f=>Math.round(a[Math.min(a.length-1,Math.ceil(a.length*f)-1)]);return a.length?{n:a.length,avg:Math.round(a.reduce((x,y)=>x+y)/a.length),min:q(0.0001),p50:q(.5),p95:q(.95),max:q(1)}:null};
  const csv=()=>{const row=a=>a.map(x=>x==null?'':x).join(','),L=['[요약]',row(sum().map(x=>x[0])),row(sum().map(x=>x[1]))],ans=st(Object.values(S.cast).filter(x=>x.r=='확정').map(x=>x.ta-x.t0));if(ans)L.push(`누름→답 ${ans.n}번: 평균 ${ans.avg} 최소 ${ans.min} p50 ${ans.p50} p95 ${ans.p95} 최대 ${ans.max} ms`);
    L.push('','[쓴 회복]','시전ID,누른시각(UTC),스킬,누름→시전ms,누름→보냄ms,누름→답ms,보냄→답ms,서버_준비ms,서버_확정ms,서버_전달ms,서버가쉬던ms(-1:처음),요청횟수,결과,이유,답받을때숨김,누르기전MP,누른뒤MP,그사이자연회복MP,환급횟수,환급MP,환급전MP,환급뒤MP,정산까지ms,정산결과,마지막MP');
    for(const id in S.cast){const c=S.cast[id],d=x=>x&&c.t0?r1(x-c.t0):'',m=c.tm||[];L.push(row([id,iso(c.t0),c.k,d(c.tc),d(c.ts),d(c.ta),c.ta&&c.ts?r1(c.ta-c.ts):'',m[0],m[1],m[2],c.sv?c.sv[1]:'',c.n,c.r||'답 없음',c.why,c.hid?'예':'',r1(c.b),r1(c.a),r1(c.rg),c.rf||0,c.rm,r1(c.rb),r1(c.ra),d(c.end),c.st||(c.r=='확정'?'확정':'미정산'),r1(c.a2)]))}
    L.push('','[받은 회복]','시전ID,도착시각(UTC),서버확정→도착ms,도착→받음표시ms,도착→HP오름ms,도착→화면숫자바뀜ms,HP오른시각(UTC),화면숫자바뀐시각(UTC),도착→서버저장확인ms,정해진회복량,실제오른HP,받기전HP,받은뒤HP,받은횟수,중복막음,버린이유,미리표시');
    for(const id in S.recv){const c=S.recv[id],d=x=>x&&c.ti?r1(x-c.ti):'';L.push(row([id,iso(c.ti),r1(c.age),d(c.tk),d(c.th),d(c.tw),iso(c.th),iso(c.tw),d(c.tv),c.nom,r1(c.ac),r1(c.b),r1(c.a),c.g||0,c.d||0,c.x,c.rd]))}
    L.push('','[일어난 순서]','시각(UTC),일,시전ID,내용',...S.log.map(row));return L.join('\n')};
  /* 상자 */
  const P0='qa-heal-box',st0=()=>{try{return JSON.parse(localStorage.getItem(P0)||'{}')}catch(e){return{}}},W=Object.assign({open:Math.min(innerWidth,innerHeight)>=500},st0()),keepW=()=>{try{localStorage.setItem(P0,JSON.stringify(W))}catch(e){}};
  const el=(t,css,p,x)=>{const e=document.createElement(t);e.style.cssText=css;if(x)e.textContent=x;p&&p.appendChild(e);return e},btn='font:600 11px sans-serif;padding:5px 9px;background:#2c2620;color:#f0d79a;border:1px solid #a07a3a;border-radius:6px;margin:5px 4px 0 0';
  const box=el('div','position:fixed;z-index:99999;background:rgba(18,16,14,.78);color:#eee;border:1px solid rgba(160,122,58,.8);border-radius:7px;font:600 11px/1.45 sans-serif;user-select:none;-webkit-user-select:none;'),hd=el('div','padding:4px 9px;cursor:move;touch-action:none;white-space:nowrap',box),bd=el('div','padding:0 9px 7px;white-space:pre-wrap',box),tx=el('div','',bd),cp=el('button',btn,bd,'기록 복사'),zr=el('button',btn,bd,'초기화');
  /* 어디에 두든 화면 밖으로 나가지 않게. 처음 자리는 '검수 도구' 단추의 바로 오른쪽: 파티 목록(왼쪽), 작은 지도(오른쪽), 단추(아래)를 가리지 않는다 */
  const seat=()=>{box.style.maxWidth=innerWidth<1000?'184px':'270px';const w=box.offsetWidth||120,h=box.offsetHeight||26,x=W.x==null?innerWidth/2+50:W.x*innerWidth,y=W.y==null?4:W.y*innerHeight;box.style.left=Math.max(0,Math.min(innerWidth-w,x))+'px';box.style.top=Math.max(0,Math.min(innerHeight-h,y))+'px'};
  const show=()=>{const s=Object.fromEntries(sum());hd.textContent=`${W.open?'▾':'▸'} 회복 ${s['확정']} · 거절 ${s['거절']} · 받음 ${s['받음']}`+(s['미정산']?` · 미정산 ${s['미정산']}`:'');bd.style.display=W.open?'':'none';if(W.open){const a=st(Object.values(S.cast).filter(x=>x.r=='확정').map(x=>x.ta-x.t0));tx.textContent=sum().filter(x=>!['확정','거절','받음'].includes(x[0])).map(x=>x[0]+' '+x[1]).join(' · ')+(a?`\n누름→답 평균 ${a.avg} · p95 ${a.p95} · 최대 ${a.max}ms`:'')}seat()};
  let dr=null;for(const n of['pointerdown','pointerup','click','touchstart','mousedown'])box.addEventListener(n,e=>e.stopPropagation());
  hd.addEventListener('pointerdown',e=>{const b=box.getBoundingClientRect();dr={x:e.clientX-b.left,y:e.clientY-b.top,sx:e.clientX,sy:e.clientY,mv:0};try{hd.setPointerCapture(e.pointerId)}catch(x){}e.preventDefault()});
  hd.addEventListener('pointermove',e=>{if(!dr)return;if(Math.hypot(e.clientX-dr.sx,e.clientY-dr.sy)>6)dr.mv=1;if(dr.mv){W.x=(e.clientX-dr.x)/innerWidth;W.y=(e.clientY-dr.y)/innerHeight;seat()}});
  hd.addEventListener('pointerup',()=>{if(!dr)return;if(!dr.mv)W.open=!W.open;dr=null;keepW();show()});hd.addEventListener('pointercancel',()=>{dr=null});addEventListener('resize',seat);
  cp.onclick=async()=>{const v=csv();let ok=0;try{await navigator.clipboard.writeText(v);ok=1}catch(x){const t=el('textarea','',document.body);t.value=v;t.select();try{ok=document.execCommand('copy')}catch(y){}t.remove()}cp.textContent=ok?'복사했어요':'복사하지 못했어요';setTimeout(()=>cp.textContent='기록 복사',2500)};
  const wipe=()=>{S=zero();save();show()};let z1=0;zr.onclick=()=>{if(now()-z1<3000){z1=0;zr.textContent='초기화';wipe()}else{z1=now();zr.textContent='한 번 더 누르면 0으로';setTimeout(()=>zr.textContent='초기화',3000)}};tx.addEventListener('dblclick',wipe);
  window.QA_HEALCSV=csv;
  /* 게임이 열리면 이 계정·이 캐릭터 칸의 기록을 이어서 씀. 이름표는 계정을 되짚을 수 없는 짧은 숫자 */
  const hook=()=>{if(!game('typeof healSelf=="function"&&typeof doHeal=="function"&&started&&SLOT!=null'))return setTimeout(hook,200);
    let h=5381;for(const c of String(game('ACCT')))h=(h*33^c.charCodeAt(0))>>>0;K=`qa-heal-10:${(h%9973)}-${game('SLOT')}`;try{const o=JSON.parse(localStorage.getItem(K)||'null');if(o&&o.v==VER){const mine=S;S=o;for(const k of['cast','recv'])Object.assign(S[k],mine[k]);S.log.push(...mine.log)}}catch(e){}
    __qa("(()=>{const d=doHeal;doHeal=function(){const s=(P.hq||[]).length,hc=JSON.stringify(P.hc||0),to=typeof PSEL!='undefined'&&PSEL;if(to)QA_TAP();const r=d.apply(this,arguments);if(to&&JSON.stringify(P.hc||0)===hc)QA_STOP();return r};const g=regenTick;regenTick=function(){const h=P.hp,m=P.mp,r=g.apply(this,arguments);if(P.hp!==h||P.mp!==m)QA_RG(P.hp-h,P.mp-m);return r};const u=hurt;hurt=function(){const h=P.hp,r=u.apply(this,arguments);if(P.hp<h)QA_DMG(h-P.hp);return r}})()");
    const m=hpmp();note('게임에 들어옴','',`HP ${r1(m[0])} MP ${r1(m[1])}`);setTimeout(()=>{const m=hpmp();note('8초 뒤','',`HP ${r1(m[0])} MP ${r1(m[1])}`)},8000);
    const t=document.getElementById('hpt');if(t)new MutationObserver(()=>{if(shown&&!shown.tw){shown.tw=now();save()}shown=null}).observe(t,{childList:true,characterData:true,subtree:true});
    document.addEventListener('visibilitychange',()=>{note(document.hidden?'화면 숨김':'화면 돌아옴');flush()});show()};
  document.body.appendChild(box);show();hook();
})();
