/* 길막힘 측정 화면. 게임 함수를 바꾸거나 감싸지 않는다: 화면이 그려질 때마다 게임 시각이 얼마나 흘렀는지 보고 관찰기에 알릴 뿐이다.
   통신을 하지 않는다. 집계만 이 기기에 저장하고, 시험자가 직접 내보낸다. */
(()=>{const KEY='jam-records',NOW='jam-now',q=new URLSearchParams(location.search),LS=localStorage;/* 검수판의 저장 칸: 정식 게임 기록과 섞이지 않는다 */
const read=(k,d)=>{try{return JSON.parse(LS.getItem(k))??d}catch(e){return d}},write=(k,v)=>{try{LS.setItem(k,JSON.stringify(v));return true}catch(e){return false}};
const css=document.createElement('style');css.textContent=`#jam{position:fixed;left:50%;top:max(4px,env(safe-area-inset-top));transform:translateX(-50%);z-index:99990;font:600 13px/1.2 system-ui,sans-serif;color:#fff;display:flex;gap:8px;align-items:center;background:rgba(20,24,30,.82);border-radius:18px;padding:4px 4px 4px 12px;white-space:nowrap}
@media(max-width:600px){#jam{top:calc(92px + env(safe-area-inset-top))}}
#jam button,#jamR button{font:600 14px system-ui,sans-serif;border:0;border-radius:15px;padding:8px 13px;min-height:36px;background:#e9eef5;color:#14181e;cursor:pointer}
#jamR{position:fixed;inset:0;z-index:99999;background:#14181e;color:#eef2f7;font:16px/1.55 system-ui,sans-serif;overflow:auto;padding:24px 18px 40px;-webkit-user-select:text;user-select:text}
#jamR>div{max-width:620px;margin:auto}#jamR h1{font-size:22px;margin:0 0 6px}#jamR table{width:100%;border-collapse:collapse;margin:14px 0}#jamR td{border-bottom:1px solid #333c48;padding:7px 2px}#jamR td:last-child{text-align:right;font-weight:700}
#jamR textarea{width:100%;height:150px;box-sizing:border-box;background:#0d1014;color:#cfd8e3;border:1px solid #333c48;border-radius:8px;font:12px/1.4 ui-monospace,monospace;padding:8px}#jamR .b{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}#jamR .w{background:#4a3410;border-radius:8px;padding:9px 12px;margin:10px 0}`;
document.head.appendChild(css);const el=document.createElement('div');el.id='jam';el.innerHTML='<span>측정 준비 중</span><button hidden>끝내기</button>';document.body.appendChild(el);const tx=el.firstChild,bt=el.lastChild;
for(const e of['pointerdown','mousedown','touchstart','click','keydown'])el.addEventListener(e,x=>x.stopPropagation());
const id=()=>[...crypto.getRandomValues(new Uint8Array(4))].map(x=>x.toString(16).padStart(2,'0')).join('');
let J=null,clock,last=0,meta,act=0,px=0,py=0,saveT=0,over=false,P,idle=false,LV=null;
const start=()=>{const g=window.__qa;P=g('P');const mobs=g('mobs');clock=g('(()=>time)');const inn=g('(()=>started&&!P.dead)'),atk=g('(()=>mobs.some(m=>!m.dead&&m.st==="chase"&&Math.abs(m.x-P.x)+Math.abs(m.y-P.y)<12))');
 if(!(window.SPACE&&SPACE.on&&window.ORCA)){tx.textContent='R22 엔진이 켜지지 않아 측정할 수 없어요';return}
 J=JAM({mobs,P,free:g('((x,y)=>free(x,y,.3,true))'),meta:SPACEMETA,passes:JAM_PASSES,layer:g('(()=>DLAY)'),here:g('(m=>(m.lay??DLAY)===DLAY&&!m.pk&&!m.folk)')/* 게임의 layOf 는 값을 적어 넣으므로 부르지 않는다 */,budget:.4});
 meta={엔진:'R22-54d0810',구간:id(),유형:q.get('kind')==='narrow'?'좁은길':'자유'};last=clock();px=P.x;py=P.y;act=last;bt.hidden=false;
 const frame=()=>{if(over)return;requestAnimationFrame(frame);const t=clock(),dt=t-last;last=t;if(!(dt>0)||dt>1||!inn())return;
  if(Math.abs(P.x-px)+Math.abs(P.y-py)>.3){px=P.x;py=P.y;act=t}idle=t-act>60;/* 1분 넘게 가만히 있으면 시간을 세지 않는다 */if(!idle)J.step(dt);
  if(t-saveT>1){if(atk())act=t;const s=J.live();tx.textContent=(idle?'잠시 멈춤 ':'측정 중 ')+String(s.초/60|0).padStart(2,'0')+':'+String(s.초%60|0).padStart(2,'0');if((s.초|0)%30===0&&s.초>1)write(NOW,J.report(meta));saveT=t}};requestAnimationFrame(frame)};
const fit=r=>r.부담.평균ms<=.5&&r.부담.상위1퍼센트ms<=4&&r.부담.건너뛴비율<=.1&&r.부담.판정못한비율<=.1/* 이보다 많이 못 봤으면 막힘을 놓쳤을 수 있다 */;
const stop=()=>{if(over||!J)return;over=true;J.end();const r=J.report(meta);r.기기적합=fit(r);const L=read(KEY,[]);if(r.플레이분>0)L.push(r);const ok=write(KEY,L);LS.removeItem(NOW);el.remove();show(r,L,ok)};
const show=(r,L,ok)=>{const d=document.createElement('div');d.id='jamR';const n=L.reduce((a,x)=>a+x.플레이분,0),row=(a,b)=>`<tr><td>${a}</td><td>${b}</td></tr>`;
 d.innerHTML=`<div><h1>측정을 끝냈어요</h1><div>이 기기에 모인 기록: ${L.length}개, 총 ${n}분</div>${r.플레이분<1?'<div class="w">1분이 안 돼서 저장하지 않았어요.</div>':''}${ok?'':'<div class="w">이 기기에 저장하지 못했어요. 아래 글을 복사해 두세요.</div>'}${r.기기적합?'':'<div class="w">이 기기에서는 측정기가 무거웠어요. 이 기록은 따로 표시됩니다.</div>'}
 <table>${row('플레이 시간',r.플레이분+'분')}${row('몬스터가 좁은 길을 지나려 한 횟수',r.시도+'회')}${row('양쪽에서 마주침',r.마주침+'회')}${row('실제 길막힘',r.교착.전체+'회')}${row('그중 10초 이상',r.교착['10초이상']+'회')}${row('가장 오래 막힌 시간',r.교착.최대초+'초')}</table>
 <div>저장되는 내용은 아래가 전부예요. 이름, 계정, 위치, 날짜, 기기 정보는 없고 자동으로 보내지 않아요.</div><textarea readonly></textarea><div class="b"><button data-k="copy">복사</button><button data-k="file">파일로 저장</button><button data-k="again">이어서 측정</button><button data-k="del">이 기기 기록 지우기</button></div><div class="m" role="status"></div></div>`;
 document.body.appendChild(d);const ta=d.querySelector('textarea'),msg=d.querySelector('.m');ta.value=JSON.stringify(L.length?L:[r]);let sure=false;for(const e of['pointerdown','mousedown','touchstart','touchmove','wheel','keydown','contextmenu','selectstart'])d.addEventListener(e,x=>x.stopPropagation());
 d.addEventListener('click',async e=>{e.stopPropagation();const k=e.target.dataset&&e.target.dataset.k;if(!k)return;if(k==='copy'){try{await navigator.clipboard.writeText(ta.value);msg.textContent='복사했어요.'}catch(x){ta.focus();ta.select();msg.textContent=document.execCommand('copy')?'복사했어요.':'글을 길게 눌러 직접 복사해 주세요.'}}
  if(k==='file'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([ta.value],{type:'application/json'}));a.download='jam-'+r.구간+'.json';a.click();msg.textContent='파일로 저장했어요.'}
  if(k==='again')location.reload();if(k==='del'){if(!sure){sure=true;e.target.textContent='정말 지울까요? 한 번 더 누르세요';return}LS.removeItem(KEY);LS.removeItem(NOW);ta.value='[]';msg.textContent='지웠어요.'}})};
bt.onclick=stop;
/* 지난번에 끝내기를 누르지 못하고 닫힌 구간: 마지막 30초 전까지의 집계를 살린다 */
const left=read(NOW,null);if(left){if(left.플레이분>0){left.기기적합=fit(left);left.중간에닫힘=true;const L=read(KEY,[]);if(!L.some(x=>x.구간===left.구간)){L.push(left);write(KEY,L)}}LS.removeItem(NOW)}
const w=setInterval(()=>{try{if(window.__qa('started')&&window.JAM&&window.SPACEMETA){clearInterval(w);start()}}catch(e){}},300);
window.JAM_UI={stop,get j(){return J}}})();
