/* 손맛 온라인 · 직업 무기 미리 보기 (시험: ?sqpack=1, 견습에게만)
   무기 상점의 세 번째 탭. 여명기사, 숲그림자, 별술사의 무기를 그림, 이름, 기본 능력치, 가격, 공격 방식, 사용 직업, 공격 모션으로 보여 준다.
   보기만 한다: 사는 단추가 없고 저장도 바꾸지 않는다. 그 직업만 쓰는 무기를 먼저, 그 안에서는 아이템 표에 적힌 차례대로 두고 추천이나 순위는 넣지 않는다. 능력치와 가격은 표에서 바로 읽으므로 따로 적은 숫자가 없다.
   공격 모션은 승인된 캐릭터 그림(sprite/hero-sprites.js)을 게임과 같은 간격으로 돌린다. index.html: init(E), tab(kind), draw(box) */
window.WPNVIEW=(()=>{'use strict';
if(!/[?&]sqpack=1\b/.test(location.search)||/[?&]sqview=0\b/.test(location.search))return null;
/* 비교용: ?sqvz=1 원래 크기, 1.15, 1.2 (PC만), ?sqvl=side 세로 화면의 이전 배치 */
const Q=new URLSearchParams(location.search),ZOOM=Math.min(1.3,Math.max(1,parseFloat(Q.get('sqvz'))||1.2)),OLD=Q.get('sqvl')=='side';
const C3=['knight','elf','mage'];let E=null,tb=null,cls='knight',key='',cv=null,raf=0,t0=0;
const can=(it,c)=>it.cls2?it.cls2.includes(c):it.cls==c;
/* 상점에서 파는 무기 가운데 견습이 낄 수 없는 것 */
const list=c=>Object.keys(E.ITEMS).filter(k=>{const it=E.ITEMS[k];return it.slot=='w'&&it.price>0&&(it.cls||it.cls2)&&!can(it,'squire')&&can(it,c)}).sort((a,b)=>!!E.ITEMS[b].cls-!!E.ITEMS[a].cls);
const kindOf=it=>it.kind=='bow'?'활':it.kind=='staff'?it.hands==2?'양손 지팡이':'한손 지팡이':it.dagger?'단검':it.hands==2?'양손검':'한손검';
const gap=it=>E.ASPD[it.kind=='bow'?'bow':it.kind=='staff'?'staff':it.dagger?'dagger':it.hands==2?'two':'one'];
const way=it=>`${kindOf(it)} · ${it.kind=='bow'?'원거리':'근접'} · ${gap(it).toFixed(2)}초`;
/* 몬스터 크기에 따라 데미지가 다른 무기는 둘 다 적는다 (소: 소형, 대: 대형) */
const power=it=>[it.dmgSmall?`데미지 소 ${it.dmgSmall.join('~')} / 대 ${it.dmgLarge.join('~')}`:`데미지 ${it.dmg[0]}~${it.dmg[1]}`,it.sp?`주문력 +${it.sp}`:'',it.hit?`명중 +${it.hit}`:''].filter(Boolean).join(' · ');
function init(e){E=e;const st=document.createElement('style');st.textContent=`#shopOv.wv #shopW{display:none}
#wv{display:grid;grid-template-columns:minmax(0,46%) minmax(0,1fr);gap:10px;color:#E8DEC5}
#wv .cl{display:flex;gap:4px;grid-column:1/3}#wv .cl button{flex:1;min-height:40px}
#wv button{box-sizing:border-box;border:1px solid #57492c;border-radius:5px;background:#14120f;color:#E8DEC5;font:inherit;font-size:15px;touch-action:manipulation;cursor:pointer}
#wv button[aria-pressed=true]{border-color:#E8DEC5;background:#33281a}
#wv .ls{display:flex;flex-direction:column;gap:4px}#wv .ls button{display:flex;align-items:center;gap:8px;min-height:46px;padding:2px 8px;text-align:left}#wv .ls svg,#wv .ls img{width:38px;height:38px;flex:none}
#wv .dt{min-width:0;align-self:start;position:sticky;top:0}#wv .dt canvas{display:block;width:100%;height:112px;background:#0b0c10;border:1px solid #3b3323;box-sizing:border-box}
#wv dl{display:grid;grid-template-columns:auto minmax(0,1fr);gap:2px 10px;margin:6px 0 0;font-size:14px;line-height:1.4}#wv dt{color:#bdb39d;white-space:nowrap}#wv dd{margin:0;word-break:keep-all}
#wv .cp{margin:3px 0 0;font-size:12px;line-height:1.3;color:#bdb39d;text-align:center;word-break:keep-all}
#wv .no{margin:6px 0 0;font-size:13.5px;color:#bdb39d;word-break:keep-all}
/* 세로 화면: 무기 이름이 한 줄에 들어가도록 목록을 두 줄로 위에, 상세를 넓게 아래에 */
@media(orientation:portrait) and (max-width:560px){#wv.st{grid-template-columns:minmax(0,1fr);gap:8px}#wv.st .cl{grid-column:1}#wv.st .ls{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}#wv.st .ls button{min-height:44px;padding:2px 5px;gap:5px;font-size:clamp(12.5px,3.9vw,15px)}#wv.st .ls span{white-space:nowrap}#wv.st .ls svg,#wv.st .ls img{width:28px;height:28px}#wv.st .dt{position:static}#wv.st .dt canvas{height:132px}}
@media(orientation:portrait) and (max-width:370px){#tabView{white-space:nowrap;font-size:14px!important;padding-inline:0}#wv.st .ls button{font-size:12.5px;padding:2px 3px;gap:3px}#wv.st .ls svg,#wv.st .ls img{width:24px;height:24px}}
@media(min-width:900px) and (min-height:481px){#wv .dt canvas{height:150px}}
@media(orientation:landscape) and (max-height:480px){#wv .dt{display:grid;grid-template-columns:122px minmax(0,1fr);gap:0 10px}#wv .dt canvas{height:98px}#wv .dt .no{grid-column:2;margin-top:3px}#wv .dt .cp{grid-column:1;grid-row:2;font-size:11px;white-space:nowrap}#wv dl{margin:0;font-size:13.5px;line-height:1.36;gap:0 10px;align-content:start}#wv{grid-template-columns:minmax(0,30%) minmax(0,1fr);gap:6px 10px}#wv .cl button{min-height:36px}html.ui3 body.touch.dock:not(.port) #shopOv.wv .pnl{width:min(690px,100%);max-width:none}}
@media(orientation:landscape) and (max-height:480px) and (max-width:680px){#wv{grid-template-columns:minmax(0,34%) minmax(0,1fr)}#wv .ls button{font-size:13px;gap:5px;padding:2px 5px}#wv .ls svg,#wv .ls img{width:30px;height:30px}#wv .dt{grid-template-columns:100px minmax(0,1fr);gap:0 8px}#wv .dt canvas{grid-row:1/4}#wv dl{font-size:12.5px;gap:0 6px}#wv .dt .no{margin-top:2px;font-size:12.5px;line-height:1.35}#wv .dt .cp{grid-column:2;grid-row:3;margin-top:1px;text-align:left}}`;document.head.append(st);
  tb=document.createElement('button');tb.type='button';tb.id='tabView';tb.textContent='직업 무기';tb.hidden=true;document.getElementById('tabSell').after(tb);tb.onclick=E.open;
  document.getElementById('shopL').addEventListener('click',ev=>{const b=ev.target.closest('#wv button');if(!b)return;ev.stopPropagation();const L=ev.currentTarget,y=L.scrollTop;if(b.dataset.vc){cls=b.dataset.vc;key=''}else key=b.dataset.vk;E.click();draw(L);if(!b.dataset.vc)L.scrollTop=y},true)}
/* 상점을 그릴 때마다: 견습이 무기 상점에 있을 때만 탭을 보인다. 이 탭을 그려야 하면 true */
function tab(kind,cur){if(!tb)return false;const on=E.P().cls=='squire'&&(kind=='weapon'||kind=='smith');tb.hidden=!on;const v=on&&cur=='view';tb.classList.toggle('on',v);document.getElementById('shopOv').classList.toggle('wv',v);return v}
function draw(L){const ks=list(cls);if(!ks.includes(key))key=ks[0];const it=E.ITEMS[key];
  L.innerHTML=`<div id="wv"${OLD?'':' class="st"'}><div class="cl">${C3.map(c=>`<button type="button" data-vc="${c}" aria-pressed="${c==cls}">${E.CLS[c].t}</button>`).join('')}</div><div class="ls">${ks.map(k=>`<button type="button" data-vk="${k}" aria-pressed="${k==key}">${E.icon(k)}<span>${E.ITEMS[k].name}</span></button>`).join('')}</div><div class="dt"><canvas aria-label="${E.CLS[cls].t} ${kindOf(it)} 공격 모션"></canvas><p class="cp">무기 종류별 공격 모션</p><dl><dt>이름</dt><dd>${it.name}</dd><dt>기본 능력치</dt><dd>${power(it)}</dd><dt>가격</dt><dd>${E.HOLD&&E.HOLD.has(key)?'지금은 상점에서 팔지 않아요':E.won(it.price)+' 금화'}</dd><dt>공격 방식</dt><dd>${way(it)}</dd><dt>사용 직업</dt><dd>${C3.filter(c=>can(it,c)).map(c=>E.CLS[c].t).join(', ')}</dd></dl><p class="no">전직한 뒤에 사고 낄 수 있습니다.</p></div></div>`;
  cv=L.querySelector('canvas');t0=performance.now();if(!raf)raf=requestAnimationFrame(tick)}
const ent={},BOX={},MARGIN=5;
const isLow=()=>innerHeight<=480&&innerWidth>innerHeight,poses=it=>[it.kind=='bow'?'shot':'sA','idle'],frame=(it,an,k)=>an=='shot'?E.BOWMAP[k]:k;
const pick=(it,an,k)=>{const K=window.KSPR;return K&&K.on&&K.pick({g:E.P().gender,cls,eq:{w:key}},1,an,0,k,ent)};
/* 이 무기의 모든 동작 그림을 발끝을 기준으로 겹쳐 놓았을 때 차지하는 넓이 [왼쪽, 위, 오른쪽, 아래]. 그림마다가 아니라 무기마다 배율을 하나만 쓰려고 미리 잰다.
   한 번 재면 기억한다. 아직 다 불러오지 못했으면 null */
const IDS=new WeakMap();let idn=0;const idOf=f=>{let i=IDS.get(f.s);if(!i)IDS.set(f.s,i=++idn);return i+':'+f.sx};
function reach(it){const id=E.P().gender+cls+key,P=[];for(const an of poses(it))for(let i=0;i<8;i++){const s=pick(it,an,frame(it,an,i));if(!s)return null;P.push(s)}
  /* 무기를 든 그림이 오기 전에는 게임이 맨몸 그림을 먼저 내준다. 그림이 바뀌면 다시 잰다 */
  const sig=P.map(s=>idOf(s.f)).join(),o=BOX[id];if(o&&o.sig==sig)return o.b;const b=[0,0,0,0],seen={};
  for(const s of P){const f=s.f,n=idOf(f);if(seen[n])continue;seen[n]=1;const W=f.s.w,H=f.s.h,q=document.createElement('canvas');q.width=W;q.height=H;const x=q.getContext('2d',{willReadFrequently:true});x.drawImage(f.s.c,f.sx,0,W,H,0,0,W,H);const d=x.getImageData(0,0,W,H).data;let L=W,T=H,R=-1,B=-1;
    for(let y=0,p=3;y<H;y++)for(let X=0;X<W;X++,p+=4)if(d[p]>8){if(X<L)L=X;if(X>R)R=X;if(y<T)T=y;B=y}
    if(R<0)continue;const c=s.sc,[fx,fy]=s.foot;b[0]=Math.min(b[0],(f.s.ox+L-fx)*c);b[1]=Math.min(b[1],(f.s.oy+T-fy)*c);b[2]=Math.max(b[2],(f.s.ox+R+1-fx)*c);b[3]=Math.max(b[3],(f.s.oy+B+1-fy)*c)}
  BOX[id]={sig,b};return b}
/* 칸 안쪽에 여백을 두고 모두 들어가는 배율과 발끝 자리 */
function fit(it,w,h){const b=reach(it);if(!b)return null;const top=1.45*(innerWidth>=900&&!isLow()?ZOOM:1),low=Math.max(b[3],5),z=Math.min(top,(w-MARGIN*2)/(b[2]-b[0]),(h-MARGIN*2)/(low-b[1]));
  return{z,x:Math.min(Math.max(w/2,MARGIN-b[0]*z),w-MARGIN-b[2]*z),y:h-MARGIN-low*z,b}}
/* 한 장면을 그린다. 돌려주는 값: 이때의 칸 크기, 실제 캔버스 크기, 배율 (시험이 읽는다). 아직 못 불러왔으면 null */
function paint(an,k){const it=E.ITEMS[key],w=cv.clientWidth,h=cv.clientHeight,r=Math.min(devicePixelRatio||1,3);if(!w||!it)return null;if(cv.width!=Math.round(w*r)||cv.height!=Math.round(h*r)){cv.width=Math.round(w*r);cv.height=Math.round(h*r)}
  const g=cv.getContext('2d'),F=fit(it,w,h),s=F&&pick(it,an,k);g.setTransform(r,0,0,r,0,0);g.clearRect(0,0,w,h);
  if(!s){g.fillStyle='#bdb39d';g.font='13px "Gowun Dodum",sans-serif';g.textAlign='center';g.fillText('그림을 불러오는 중',w/2,h/2);return null}
  const f=s.f,c=s.sc*F.z,[fx,fy]=s.foot;g.imageSmoothingQuality='high';g.translate(F.x,F.y);g.fillStyle='rgba(0,0,0,.45)';g.beginPath();g.ellipse(0,0,14*F.z,4.8*F.z,0,0,6.283);g.fill();g.drawImage(f.s.c,f.sx,0,f.s.w,f.s.h,(f.s.ox-fx)*c,(f.s.oy-fy)*c,f.s.w*c,f.s.h*c);
  return{w,h,cw:cv.width,ch:cv.height,r,z:F.z}}
function tick(){raf=0;if(!cv||!cv.isConnected||document.getElementById('shopOv').hidden){cv=null;return}raf=requestAnimationFrame(tick);if(hold)return;
  const it=E.ITEMS[key];if(!it)return;const t=(performance.now()-t0)/1000,p=gap(it),bow=it.kind=='bow',dur=Math.min(bow?.5:it.kind=='staff'?.38:it.dagger?.3:it.hands==2?.46:.36,p*.85),u=(t%p)/dur;let k=Math.min(7,Math.floor(u*8)),an=bow?'shot':'sA';
  if(u>=1){an='idle';k=Math.floor(t*4)}else if(bow)k=E.BOWMAP[k];
  paint(an,k)}
let hold=false;
return{init,tab,draw,list,/* 시험용: 움직임을 멈추고 한 장면씩 */paint,freeze:v=>{hold=v},poses:()=>poses(E.ITEMS[key]),frame:(an,i)=>frame(E.ITEMS[key],an,i)}})();
