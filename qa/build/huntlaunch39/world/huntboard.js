/* 손맛 온라인 · 마을 사냥 정보 게시판 (B-080)
   마을 6곳에 게시판을 하나씩 세우고, 누르면 근처 사냥터 안내를 보여 줍니다. 읽기만 하는 안내라 수락·완료·보상이 없습니다.
   몬스터 이름·레벨·많이 나오는 순서는 지금 놓여 있는 몬스터에서 바로 읽으므로 배치나 레벨이 바뀌어도 안내가 따라갑니다.
   사람이 쓴 글은 방향(dir)과 한 줄 안내(note)뿐입니다. 저장·Firebase·몬스터 배치는 건드리지 않습니다.
   index.html: 몬스터와 마을을 모두 놓은 뒤 apply(E), 매 프레임 push(list), 누르면 open(n). 끄기 ?huntboard=0 */
window.HUNTBOARD=/[?&]huntboard=0\b/.test(location.search)?null:(()=>{'use strict';
/* 사냥터: z 지역 이름(zoneOf), lay 던전 층 묶음, min/max 이 레벨 밖의 몬스터는 옆 지역에서 섞여 든 것이라 뺌, boss 보스 종류 */
// Local QA only. Read the avatar position to display a bearing. No movement input.
const guideEnabled=window.SONMAT_TEST===true&&window.QA_SRV==='local'&&window.QA_BUILD?.id==='huntlaunch39';
const ranged=p=>p&&['elf','mage'].includes(p.cls)&&p.lv>=31&&p.lv<=39;
const spots=[['돌 골렘',622.5,606.5],['강철 골렘',627.5,417.5]];
const help=p=>p.lv===39?'최고 레벨입니다. 물약을 아끼려면 돌 골렘부터, 강철 골렘은 보스 구역에 들어가지 않도록 한 마리씩 유인하세요.':(p.cls==='elf'?'활을 쏜 뒤':'주문을 쓴 뒤')+' 가까워지면 빈 곳으로 빠지세요. 2층 계단 오른쪽 위 돌 골렘으로 시작하고, 여유가 생기면 강철 골렘을 한 마리씩 유인하세요. 강철 골렘 너머는 보스 구역입니다.';
function bearing(p,i){
  const [name,x,y]=spots[i],dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy);
  const a=Math.atan2((dx+dy)/2,dx-dy);
  return name+' · '+(d<=4?'도착':'→↘↓↙←↖↑↗'[(Math.round(a*4/Math.PI)+8)%8]+' '+Math.ceil(d)+'칸');
}
function installGuide(){
  const row=document.getElementById('zRow');if(!row||document.getElementById('r4Direction'))return;
  const b=document.createElement('button');b.type='button';b.id='r4Direction';b.hidden=true;
  b.style.cssText='pointer-events:auto;touch-action:manipulation;align-self:flex-start;max-width:46vw;white-space:normal;padding:6px 9px;color:#ffe2a1;background:#201a14ed;border:1px solid #ae894d;border-radius:6px;font:600 12px/1.35 sans-serif';
  row.after(b);
  let mode=-1,last='';
  function refresh(){
    const g=window.QA?.G,p=g?.P;
    if(!g?.started||g.DLAY!==2||!ranged(p)||p.dead||!g.zoneOf(p.x,p.y).startsWith('용기의 탑 2층')){
      mode=-1;b.hidden=true;return
    }
    b.hidden=false;
    const label=mode<0?'사냥터 방향 보기':bearing(p,mode);
    if(last!==label){last=label;b.textContent=label;b.setAttribute('aria-label',label+' · '+['돌 골렘 방향 보기','강철 골렘 방향 보기','안내 끄기'][mode+1])}
  }
  b.addEventListener('pointerdown',e=>e.stopPropagation());
  b.addEventListener('click',e=>{e.stopPropagation();mode=mode===1?-1:mode+1;refresh()});
  setInterval(refresh,300);
}
if(guideEnabled)installGuide();

const A={
  moss:{z:['이끼 들판'],note:'첫 사냥터예요. 고블린 말고는 먼저 덤비지 않아요.'},
  thorn:{z:['가시덤불 숲'],note:'가시덩굴 늑대가 빠르게 달려들어요.'},
  down:{z:['솔빛 들녘'],note:'회색 늑대는 걸음이 빨라요. 여럿이 붙기 전에 물러서세요.'},
  sweb:{z:['솔빛 거미 숲'],note:'숲거미 사이에 더 강한 맹독 거미가 섞여 있어요.'},
  scout:{z:['오크 정찰 야영지'],min:5,note:'오크 궁수가 멀리서 활을 쏴요.'},
  sdun:{n:'솔빛 던전',lay:3,at:'sdun',boss:'sboss',note:'1층은 난쟁이와 오크, 2층은 언데드가 지켜요.'},
  ruin:{z:['무너진 감시탑'],note:'잿빛 마법사가 멀리서 마법을 쏴요.'},
  wolf:{z:['늑대 고원','달빛 늑대인간 언덕'],boss:'wwalpha',note:'빠른 늑대가 무리 지어 다녀요.'},
  dawn:{z:['여명의 들'],note:'마을과 가까워 위험하면 바로 돌아올 수 있어요.'},
  web:{z:['거미 숲'],max:12,note:'맹독 거미가 빽빽해요. 한 마리씩 떼어 내세요.'},
  were:{z:['거미 숲'],n:'거미 숲 안쪽 늑대인간 땅',min:13,note:'웨어울프가 창과 도끼, 활을 들고 몰려다녀요.'},
  orc:{z:['오크 벌판'],boss:'orcl',note:'오크 궁수와 주술사가 뒤에서 쏴요.'},
  dun:{n:'어둠의 지하던전',lay:1,at:'dun',boss:'dlord',note:'언데드 소굴이에요. 2층은 훨씬 강해요.'},
  rough:{z:['거친 땅'],boss:'bogel',note:'늪과 숲이 섞인 땅이에요. 곰은 체력이 많아요.'},
  brave:{z:['용기의 평원'],note:'약한 오크와 강한 사막 몬스터가 섞여 있어요.'},
  tower1:{n:'용기의 탑 1층',lay:2,at:'tower',z:['용기의 탑 1층 · 거인의 무덤'],boss:'gking',note:'거인들이 지켜요. 궁수와 주술사는 멀리서 공격해요.'},
  tower2:{n:'용기의 탑 2층',lay:2,at:'tower',z:['용기의 탑 2층 · 골렘 공방'],boss:'tgolem',note:'방어가 단단한 골렘들이에요. 1층을 익힌 뒤 오르세요.'},
  fire:{z:['화염의 섬'],min:19,boss:'flord',note:'화염 임프와 불꽃 정령이 멀리서 공격해요. 귀환 주문서를 챙기세요.'},
  nest:{z:['화염의 섬 · 잿날개 둥지'],note:'좁은 곳에 몬스터가 촘촘해요.'},
  desert:{z:['불모의 사막'],boss:'kscorp',note:'도적 궁수와 모래바람 정령이 멀리서 공격해요.'},
  snow:{z:['서리 설원'],note:'서리 늑대가 아주 빨라요. 마을 울타리 가까이에서 싸우세요.'},
  ice:{z:['얼어붙은 숲'],note:'서리 늑대와 설인이 많고 눈보라 망령도 나와요.'},
  lake:{z:['빙결 호수'],note:'빙하 골렘이 얼음 위를 지켜요.'},
  fdun:{n:'서리 던전',lay:4,at:'fdun',boss:'iqueen',note:'세 층짜리 던전이에요. 맨 아래에 서리 여왕이 있어요.'}};
/* 게시판: 자리(칸)와 보여 줄 사냥터. 화살표와 거리는 몬스터가 사는 자리(던전과 탑은 입구)에서 계산하고, '사냥터:글'이면 글을 대신 씀 */
const B=[
  {t:'솔빛 마을',x:137,y:144,L:['moss','thorn','down','sweb','scout','sdun'],more:'여객선을 타면 본토로 건너가요. 거미 숲, 오크 벌판, 불모의 사막이 기다려요.'},
  {t:'여명의 마을',x:313,y:308,L:['ruin','wolf','dawn','web','were','orc','dun','rough']},
  {t:'바람항',x:530,y:267,L:['orc','brave','fire:배로 건너감','tower1','tower2']},
  {t:'붉은모래 마을',x:446,y:479,L:['rough','desert','tower1','tower2']},
  {t:'잿불 마을',x:613,y:263,L:['fire','nest']},
  {t:'서리성 마을',x:466,y:156,L:['snow','ice','lake','fdun']}];
/* SHARE: 한 지역에서 이보다 적게 사는 종류는 옆에서 넘어온 것으로 보고 뺌 (던전은 섞이지 않으므로 모두 셈) */
let E=null,cnt=null,img=null;const W=86,H=97,SHARE=.06;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* 게시판이 설 칸: 정한 칸이 막혀 있으면(예전 마을 스위치 등) 가까운 빈칸 */
function spot(x,y){const{O,T,id,WATER,solid}=E,ok=(i,j)=>{const q=id(i,j);return T[q]!=WATER&&(!O[q]||O[q]==5||O[q]==6)&&!solid(i+.5,j+.5)};
  if(ok(x,y))return[x,y];let b=null,bd=99;for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){const d=Math.hypot(i,j);if(d<bd&&ok(x+i,y+j)){bd=d;b=[x+i,y+j]}}return b}
function apply(e){E=e;img=new Image();img.src='art/town/huntboard.webp?v=1';
  for(const b of B){const p=spot(b.x,b.y);if(!p)continue;const q=E.id(p[0],p[1]);E.O[q]=10;/* 막힌 칸, 그림은 push()가 그림 */
    E.NPCS.push({kind:'hunt',x:p[0]+.5,y:p[1]+.5,name:b.t,title:'사냥 정보 게시판',hb:b})}}
/* 지역마다 어떤 몬스터가 몇 마리 사는지 (처음 열 때 한 번만 셈) */
function count(){if(cnt)return cnt;cnt=new Map();for(const m of E.mobs){if(m.t.guard||m.tmp)continue;const l=m.lay||0,z=E.zone(m),ks=l?[l+'|'+z,l+'|']:['0|'+z];
    for(const k of ks){let o=cnt.get(k);if(!o)cnt.set(k,o={n:0,x:0,y:0,t:{}});o.n++;o.x+=m.hx;o.y+=m.hy;o.t[m.type]=(o.t[m.type]||0)+1}}return cnt}
function area(k){const a=A[k],C=count(),o={},at=[0,0,0],MT=E.MT,l=a.lay||0;for(const z of a.z||['']){const c=C.get(l+'|'+z);if(!c)continue;at[0]+=c.n;at[1]+=c.x;at[2]+=c.y;for(const t in c.t)if(t!=a.boss&&MT[t].lv>=(a.min||0)&&MT[t].lv<=(a.max||999))o[t]=(o[t]||0)+c.t[t]}
  const all=Object.values(o).reduce((s,n)=>s+n,0),L=Object.keys(o).filter(t=>(l||o[t]>=all*SHARE)).sort((x,y)=>o[y]-o[x]);if(!L.length)return null;const lv=L.map(t=>MT[t].lv);
  return{n:a.n||a.z[0],lo:Math.min(...lv),hi:Math.max(...lv),mobs:L.map(t=>MT[t].name),boss:a.boss&&MT[a.boss]&&E.mobs.some(m=>m.type==a.boss)?MT[a.boss]:null,note:guideEnabled&&k==='tower2'&&ranged(E.P())?help(E.P()):a.note,at:a.at?E.ent[a.at]:{x:at[1]/at[0],y:at[2]/at[0]}}}
/* 게시판에서 사냥터까지: 미니맵(화면)과 같은 방향의 화살표와 대략의 거리 */
function way(n,at){const x=at.x-n.x,y=at.y-n.y,d=Math.hypot(x,y);if(d<25)return'마을 둘레';
  return`<svg class="hbA" viewBox="-8 -8 16 16" style="transform:rotate(${Math.round(Math.atan2((x+y)/2,x-y)*180/Math.PI)}deg)"><path d="M7 0 0-6V-2.4H-7V2.4H0V6Z"/></svg>${d<75?'가까운 곳':d<150?'조금 먼 곳':'먼 곳'}`}
/* 대략적인 난이도: 내 레벨과 그 지역에 주로 사는 몬스터의 레벨 차이 */
const rank=(r,lv)=>lv>r.hi+2?['ez','쉬움']:lv>=r.lo-1?['ok','알맞음']:lv>=r.lo-4?['hd','어려움']:['no','위험'];
const css=`#huntOv .hbW{margin:auto;width:min(640px,100%);max-height:100%;display:flex;flex-direction:column;box-sizing:border-box;padding:8px;border-radius:8px;border:2px solid #1e130a;background:linear-gradient(#6a4a2c,#452d18);box-shadow:0 14px 36px #000a}
#huntOv .hbP{display:flex;flex-direction:column;min-height:0;border-radius:3px;border:1px solid #8f7040;background:#ecdcb4;color:#2a1a0b}
#huntOv .hbH{display:flex;align-items:center;gap:10px;padding:7px 8px 7px 14px;border-bottom:2px solid #a98a52}
#huntOv .hbH h3{flex:1;margin:0;font:700 19px/1.3 'Gowun Batang',serif;color:#3a210c;letter-spacing:.02em;text-shadow:none}
#huntOv .hbM{font:13px/1.3 'Gowun Dodum',sans-serif;color:#5a3e1a}#huntOv .hbA{width:18px;height:18px;margin-right:5px;vertical-align:-4px;fill:#7a2d12}
#huntOv .hbX{min-width:64px;min-height:40px;border-radius:6px;border:1px solid #2a1a0b;background:#5a3c20;color:#fbeecb;font:700 14px/1 'Gowun Dodum',sans-serif;cursor:pointer}
#huntOv .hbL{overflow-y:auto;min-height:0;overscroll-behavior:contain;touch-action:pan-y;-webkit-overflow-scrolling:touch;font:14px/1.45 'Gowun Dodum',sans-serif;word-break:keep-all}
#huntOv .hbR{display:grid;grid-template-columns:172px 1fr;gap:2px 14px;padding:8px 14px;border-bottom:1px solid #c6aa74}
#huntOv .hbR.ok{background:#dfc88f;box-shadow:inset 4px 0 0 #3f6b2a}
#huntOv .hbR b{display:block;font-size:16px;line-height:1.3;color:#2f1a08}
#huntOv .hbV{color:#4a3214}#huntOv .hbV strong{color:#2f1a08}
#huntOv .hbD{display:inline-block;margin-left:6px;padding:0 7px;border-radius:4px;font-size:12px;font-weight:700;line-height:1.55;color:#fff}
#huntOv .ez .hbD{background:#6b6250}#huntOv .ok .hbD{background:#3f6b2a}#huntOv .hd .hbD{background:#a5540f}#huntOv .no .hbD{background:#9c2318}
#huntOv .hbB{color:#8a1d12;font-weight:700}#huntOv .hbN{color:#5a3e1a}
#huntOv .hbF{padding:9px 14px;color:#4a3214;font-weight:700}
@media (max-width:560px){#huntOv .hbR{grid-template-columns:1fr}}
@media (max-height:480px){#huntOv{padding:6px}#huntOv .hbW{padding:5px}#huntOv .hbH{padding:3px 5px 3px 12px}#huntOv .hbH h3{font-size:17px}#huntOv .hbR{padding:6px 12px}}`;
function ui(){let o=document.getElementById('huntOv');if(o)return o;const s=document.createElement('style');s.textContent=css;document.head.append(s);
  o=document.createElement('div');o.className='ov';o.id='huntOv';o.hidden=true;o.innerHTML='<div class="hbW"><div class="hbP"><div class="hbH"><h3></h3><span class="hbM">화살표는 미니맵 방향</span><button class="hbX" type="button">닫기</button></div><div class="hbL"></div></div></div>';
  document.getElementById('manOv').after(o);o.querySelector('.hbX').onclick=()=>E.closeUI();o.addEventListener('click',e=>{if(e.target===o)E.closeUI()});return o}
function open(n){const o=ui(),b=n.hb,lv=E.P().lv;o.querySelector('h3').textContent=b.t+' 사냥 정보';
  o.querySelector('.hbL').innerHTML=b.L.map(q=>{const[k,txt]=q.split(':'),r=area(k);if(!r)return'';const[c,w]=rank(r,lv);
    return`<div class="hbR ${c}"><div><b>${esc(r.n)}</b><span class="hbV"><strong>Lv ${r.lo}${r.hi>r.lo?'~'+r.hi:''}</strong><span class="hbD">${w}</span><br>${txt?esc(txt):way(n,r.at)}</span></div><div>${esc(r.mobs.slice(0,4).join(', '))}${r.mobs.length>4?' 등':''}${r.boss?`<br><span class="hbB">보스 ${esc(r.boss.name)} (Lv ${r.boss.lv})</span>`:''}<br><span class="hbN">${esc(r.note)}</span></div></div>`}).join('')+(b.more?`<div class="hbF">${esc(b.more)}</div>`:'');
  E.showUI('huntOv');o.querySelector('.hbL').scrollTop=0}
/* 그림: 다른 소품처럼 깊이 순서에 끼움. 주인공이 뒤에 서면 비쳐 보이게 */
function push(list,V){if(!E||!img.naturalWidth)return;for(const n of E.NPCS){if(n.kind!='hunt')continue;const[X,Y]=E.iso(n.x,n.y);if(X<-60||X>V.W+60||Y<-20||Y>V.H+110)continue;
    list.push({d:n.x+n.y,k:9,f:c=>{const P=E.P(),[px,py]=E.iso(P.x,P.y),hid=P.x+P.y<n.x+n.y&&Math.abs(px-X)<44&&py>Y-86;
      c.save();c.translate(X,Y);V.shadow(2,-1,34,8);if(hid)c.globalAlpha=.5;c.imageSmoothingQuality='high';c.drawImage(img,-W/2,-H+9,W,H);c.restore()}});
    if(V.NK>.02)V.lights.push([X-31,Y-34,44,'255,190,110',.3*V.NK])}}
const hit=(n,sx,sy)=>{const[X,Y]=E.iso(n.x,n.y);return Math.abs(sx-X)<W/2&&sy>Y-H+8&&sy<Y+10};
return{apply,push,open,hit,H,area:k=>area(k),B,A}})();
