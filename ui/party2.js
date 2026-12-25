/* 파티 창과 머리 위 HP·MP바 시안 (2026-12-25 운영자 지시서). 기본 꺼짐.
   ?party2=a  A안: 반투명 흑갈색 바탕과 얇은 앤티크 골드 테두리
   ?party2=b  B안: 테두리를 최소로 줄인 반투명 바탕
   표시 기준
     내 캐릭터  머리 위 HP(빨강)·MP(파랑), 이름은 PC에서 마우스를 올리거나 폰에서 터치했을 때만
     파티원     이름과 HP만
     그 밖의 유저  이름만. HP는 화면에 그리지 않고, 받은 값도 갖고 있지 않으며, 파티가 없는 내 HP는 보내지도 않는다
   회복·버프 대상(PSEL)만 바꾸고 몬스터 공격 대상과 스킬 조건은 건드리지 않는다. 고르는 것만으로 스킬이 나가지 않는다. */
(()=>{
const m=/[?&]party2=([ab])\b/.exec(location.search);if(!m)return;
document.documentElement.classList.add('pty2','pty2'+m[1]);
const MAX=4,LOW=25,REACH=9/* doHeal의 사거리 */;
const CN={knight:'여명기사',elf:'숲그림자',mage:'별술사',squire:'견습'};
/* 왼쪽부터 중요한 순서. 물약의 마나 회복처럼 전투에 바로 쓰이지 않는 것은 뺀다 */
const BUF={dawn:'여명의 가호',star:'별빛 각성',gale:'바람걸음',sight:'바람의 시야',edge:'날 선 바람',boost:'투지',speed:'속도 향상'},BK=Object.keys(BUF);
const CROWN='<svg class="cr" viewBox="0 0 16 12" aria-label="파티장"><path d="M1.5 2.5 4.6 5.6 8 1l3.4 4.6 3.1-3.1L13 11H3z"/></svg>';
const now=()=>performance.now();
let E,box,list,cnt,rows=new Map(),shut=false,hudT=0,mine=0;
try{shut=localStorage.getItem('sonmat-pty-shut')=='1'}catch(e){}

/* ---------- 파티 명단 ---------- */
const join=new Map(),seenOn=new Map();/* uid -> 들어온 때, uid -> {t:물어본 때, on:접속 여부} */
/* 같은 지역에 없는 파티원이 다른 지역에 있는지, 접속을 끊었는지 20초마다 한 번 물어본다 */
function online(u){let s=seenOn.get(u);if(!s)seenOn.set(u,s={t:-1e9,on:null});
  if(now()-s.t>20000){s.t=now();E.net.onl(u).then(v=>{if(v!==undefined)s.on=typeof v=='number'&&Date.now()-v<75000}).catch(()=>{})}return s.on}
function buffs(){return BK.filter(k=>E.P.buffs.some(b=>b.kind==k&&b.t>0)).join(',')}
const myHp=()=>E.P.dead?0:Math.max(1,Math.min(100,Math.round(E.P.hp/Math.max(1,E.maxHp())*100)));
const sent=h=>E.P.dead?0:Math.max(1,h);/* 살아 있으면 0%로 보내지 않는다 (0은 사망) */
const healer=()=>E.P.cls=='mage'&&(E.knows('sk:heal')||E.knows('sk:heal2'));
function members(){const L=E.net.party();if(!L.length)return[];const pa=E.net.partyId,near=new Map(E.net.list().map(r=>[r.uid,r])),P=E.P,far=healer();
  const out=L.map(e=>{const r=near.get(e.uid),v=e.here&&r?r.v:null;if(v&&v.pj)join.set(e.uid,v.pj);if(e.here)seenOn.delete(e.uid);
    const st=!e.here?(online(e.uid)===false?'off':'away'):v&&v.h===0?'dead':far&&r&&Math.hypot(r.dx-P.x,r.dy-P.y)>REACH?'far':'';
    return{u:e.uid,n:e.n,c:e.c,h:v?v.h:null,st,bf:v&&!st.match(/dead/)&&v.bf?String(v.bf).split(',').filter(k=>BUF[k]):[]}});
  out.push({u:E.me(),n:E.name(),c:P.cls,h:myHp(),st:P.dead?'dead':'',bf:P.dead?[]:buffs().split(',').filter(Boolean),me:1});join.set(E.me(),mine||1);
  const o=x=>x.u===pa?0:join.get(x.u)||1e15;out.sort((a,b)=>o(a)-o(b)||(a.u<b.u?-1:1));out.forEach(x=>x.ld=x.u===pa);return out}

/* ---------- 왼쪽 파티 창 ---------- */
const WORD={off:'접속 종료',away:'다른 지역',dead:'사망',far:'거리 밖'};
function build(){box=document.getElementById('ptyBox');box.innerHTML='<div class="ph2"><button class="ptT" type="button" aria-label="파티 목록 접기, 펼치기"><svg class="pp" viewBox="0 0 18 14" aria-hidden="true"><circle cx="6.5" cy="4" r="2.7"/><path d="M1.2 13c.2-3.4 2.3-5 5.3-5s5.1 1.6 5.3 5z"/><path d="M11.2 1.6a2.7 2.7 0 0 1 0 4.8M13.2 8.4c2.1.6 3.4 2.2 3.6 4.6"/></svg><b></b><svg class="ar" viewBox="0 0 12 8" aria-hidden="true"><path d="M1.5 6.5 6 2l4.5 4.5"/></svg></button><button class="ptS" type="button" aria-label="파티 메뉴"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="3" cy="8" r="1.5"/><circle cx="8" cy="8" r="1.5"/><circle cx="13" cy="8" r="1.5"/></svg></button></div><div class="pl2"></div>';
  cnt=box.querySelector('.ptT b');list=box.querySelector('.pl2');
  /* pointerdown: 조이스틱을 잡은 채 두 번째 손가락으로 눌러도 되게 (click은 오지 않는다) */
  box.addEventListener('pointerdown',e=>{if(e.button>0)return;const t=e.target.closest('button');if(!t)return;e.preventDefault();e.stopPropagation();
    if(t.className=='ptT'){shut=!shut;try{localStorage.setItem('sonmat-pty-shut',shut?'1':'0')}catch(_){}E.snd('click');hud(1)}
    else if(t.className=='ptS')menu(e.clientX,e.clientY);
    else pick(t.dataset.u)})}
function menu(x,y){E.snd('click');const p=E.pop('<b>파티</b><div><button data-p="q">파티 탈퇴</button><button data-p="x">닫기</button></div>',x,y+90,8000);
  p.onclick=e=>{const b=e.target.closest('button');if(!b)return;e.stopPropagation();p.hidden=true;if(b.dataset.p=='q'){E.net.quit();hud(1)}}}
function row(){const b=document.createElement('button');b.type='button';b.innerHTML='<span class="l1"><i class="no"></i><b class="nm2"></b></span><span class="hb"><u></u><em></em></span><span class="l3"><span class="cl"></span><span class="bf"></span><span class="st"></span></span>';
  const q=s=>b.querySelector(s);return{b,no:q('.no'),nm:q('.nm2'),l1:q('.l1'),bar:q('u'),pc:q('em'),cl:q('.cl'),bf:q('.bf'),st:q('.st'),k:{}}}
/* 바뀐 것만 고쳐 쓴다: 누르는 중인 줄이 새로 만들어지지 않고, 전투 중 화면 계산도 늘지 않는다 */
function put(R,k,v,f){if(R.k[k]!==v){R.k[k]=v;f(v)}}
function hud(force){if(!E)return;if(!force&&now()-hudT<200)return;hudT=now();if(!box)build();
  const L=members();if(box.hidden!==!L.length)box.hidden=!L.length;if(!L.length){if(rows.size){list.textContent='';rows.clear()}if(E.sel())E.sel(null);join.clear();seenOn.clear();return}
  const s=E.sel();if(s&&!L.some(x=>x.u===s&&x.st!='off'&&x.st!='away'))E.sel(null);
  put(box._k||(box._k={k:{}}),'n',`파티 ${L.length}/${Math.max(MAX,L.length)}`,v=>cnt.textContent=v);put(box._k,'s',shut,v=>box.classList.toggle('shut',v));
  if(shut)return;const live=new Set(L.map(x=>x.u));for(const[u,R]of rows)if(!live.has(u)){R.b.remove();rows.delete(u)}
  L.forEach((x,i)=>{let R=rows.get(x.u);if(!R){rows.set(x.u,R=row());R.b.dataset.u=x.u}if(list.children[i]!==R.b)list.insertBefore(R.b,list.children[i]||null);
    const known=x.h!=null&&x.st!='off'&&x.st!='away';
    put(R,'c','pr2'+(x.st?' '+x.st:'')+(known&&x.h>0&&x.h<=LOW?' low':'')+(E.sel()===x.u?' sel':'')+(x.me?' me':'')+(x.n.length>8?' ln':''),v=>R.b.className=v);
    put(R,'i',i+1,v=>R.no.textContent=v);put(R,'n',x.n,v=>R.nm.textContent=v);put(R,'l',x.ld,v=>{const o=R.l1.querySelector('.cr');if(o)o.remove();if(v)R.l1.insertAdjacentHTML('beforeend',CROWN)});
    put(R,'h',known?x.h:0,v=>R.bar.style.width=v+'%');put(R,'p',known?x.h+'%':'',v=>R.pc.textContent=v);
    put(R,'j',CN[x.c]||'',v=>R.cl.textContent=v);put(R,'s',WORD[x.st]||'',v=>R.st.textContent=v);
    put(R,'b',known?x.bf.slice(0,3).join():'',v=>R.bf.innerHTML=v?v.split(',').map(k=>`<i title="${BUF[k]}">${E.icon(k)}</i>`).join(''):'')})}
/* 창에서 고르든 화면의 캐릭터를 누르든 같은 회복·버프 대상이 된다. 나를 고르면 나에게 쓴다 */
function pick(u){const x=members().find(q=>q.u===u);if(!x)return;if(x.st=='off'||x.st=='away'){E.toast(x.st=='off'?'접속을 종료한 파티원이에요':'다른 지역에 있는 파티원이에요');return}
  const on=E.sel()!==u;E.sel(on?u:null);E.snd('click');hud(1);if(on)E.toast(x.me?'나를 선택했어요 (회복·버프 대상)':`${x.n}님을 선택했어요 (회복·버프 대상)`)}

/* ---------- 머리 위 ---------- */
let meT=-1;
/* 화면의 실제 점에 맞춰 그려 1배에서도 가장자리가 흐리지 않다. X: 가운데, B: 막대 묶음의 아래 (월드 px) */
function geo(){const g=E.ctx(),T=g.getTransform(),k=T.a/E.zm(),w=2*Math.round(Math.max(36,Math.min(62,38*E.zm()))*k/2),pc=E.zm()>1.25;return{g,T,k,w,o:Math.max(1,Math.round(k)),hp:Math.round((pc?6:4)*k),mp:Math.round((pc?4:3)*k)}}
function bars(G,X,B,h,mp){const{g,T,w,o}=G,H=o+G.hp+o+(mp==null?0:G.mp+o),x=Math.round(X*T.a+T.e)-w/2,y=Math.round(B*T.d+T.f)-H;
  g.save();g.setTransform(1,0,0,1,0,0);g.fillStyle='#050302';g.fillRect(x-o,y,w+2*o,H);
  const one=(yy,hh,v,c,e)=>{const f=v>0?Math.max(1,Math.round(w*Math.min(1,v))):0;g.fillStyle=e;g.fillRect(x+f,yy,w-f,hh);g.fillStyle=c;g.fillRect(x,yy,f,hh)};
  one(y+o,G.hp,h,'#e03a2c','#3a1512');if(mp!=null)one(y+2*o+G.hp,G.mp,mp,'#3f8cf0','#14233f');g.restore()}
/* 막대 묶음의 높이 (월드 px) */
const barH=mp=>{const G=geo();return(G.o+G.hp+G.o+(mp?G.mp+G.o:0))/G.T.d};
const fz=()=>10.5/Math.sqrt(E.zm());
function text(g,s,X,Y,c){const f=fz();g.font=`bold ${f}px "Gowun Dodum",sans-serif`;g.textAlign='center';g.lineJoin='round';g.lineWidth=f/4;g.strokeStyle='rgba(0,0,0,.85)';g.strokeText(s,X,Y);g.fillStyle=c;g.fillText(s,X,Y)}
const TW=new Map();function wid(g,s){const k=s+fz();let w=TW.get(k);if(w==null){g.font=`bold ${fz()}px "Gowun Dodum",sans-serif`;w=g.measureText(s).width;if(TW.size>300)TW.clear();TW.set(k,w)}return w}
let PL=[],ME=null;
/* 이름과 막대의 자리를 먼저 정한다. 몬스터 이름표는 여기서 돌려준 자리를 비켜 간다.
   내 막대가 가장 먼저, 다음이 파티원(겹치면 위로 비켜 늘 보임), 그 밖의 유저 이름은 겹치면 숨긴다(가리키는 사람은 보임) */
function layout(){const g=E.ctx(),z=E.zm(),gap=5/z,f=fz(),hh=E.headH(),hov=E.hover(),out=[];PL=[];ME=null;const hit=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
  if(!E.P.dead&&!E.duel()){const[X,Y]=E.isoP(),B=Y-hh-gap,H=barH(1),nm=hov===E.P||E.time()<meT?E.name():'',w=Math.max(21,nm?wid(g,nm)/2+2:0);ME={X,B,nm,ny:B-H-3/z};out.push([X-w,B-H-(nm?f+4/z:0)-1,X+w,B+1])}
  const L=[];for(const r of E.net.seen()){const[X,Y]=E.isoH(r.dx,r.dy);if(X<-90||X>E.W()+90||Y<-60||Y>E.H()+150)continue;const pt=E.net.inParty(r),pr=pt?2:r===hov||r.uid===E.osel()?1:0;L.push({r,X,Y,pt,pr})}
  L.sort((a,b)=>b.pr-a.pr||b.Y-a.Y);
  for(const c of L){const r=c.r,B=c.Y-hh-gap,H=c.pt&&r.v.h!=null&&!E.hides(r.uid)?barH(0):0,nm=r.v.n||'모험가',w=Math.max(H?21:0,wid(g,nm)/2+2),q=[c.X-w,B-H-f-(H?3/z:0),c.X+w,B];let up=0;
    if(c.pt)for(let k=0;k<5;k++){const b=out.find(b=>hit([q[0],q[1]-up,q[2],q[3]-up],b));if(!b)break;up=q[3]-b[1]+1}
    const d=up-(r._u2||0);r._u2=Math.abs(d)<.3||Math.abs(d)>60?up:(r._u2||0)+d*Math.min(1,E.dt()*14);
    c.show=c.pt||!!c.pr||!out.some(b=>hit(q,b));c.B=B-r._u2;c.h=H;c.nm=nm;c.ny=c.B-H-(H?3/z:0);if(c.show)out.push([q[0],q[1]-up,q[2],q[3]-up]);PL.push(c)}
  return out}
function heads(){hud();const G=geo(),g=G.g,z=E.zm(),f=fz();g.save();g.globalAlpha=1;g.globalCompositeOperation='source-over';
  for(let i=PL.length-1;i>=0;i--){const c=PL[i];if(c.h)bars(G,c.X,c.B,c.r.v.h/100);if(c.show)text(g,c.nm,c.X,c.ny-f*.06,c.pt?'#a8f0b8':'#dfe9f2');const s=c.r.say;if(s&&s.t>0){s.t-=E.dt();E.bubble(s,c.X,c.show?c.ny-f*.95:c.B)}}
  const P=E.P;if(P.say&&P.say.t>0&&!P.dead){P.say.t-=E.dt();const[X,Y]=E.isoP();E.bubble(P.say,X,ME?ME.ny-(ME.nm?f*.95:0):Y-E.headH()-5/z)}
  if(ME){bars(G,ME.X,ME.B,P.hp/E.maxHp(),P.mp/Math.max(1,E.maxMp()));if(ME.nm)text(g,ME.nm,ME.X,ME.ny-f*.06,'#fff2cf')}g.restore()}
/* 고른 파티원의 발밑: 창의 선택 테두리와 같은 금색 */
function ring(X,Y){const g=E.ctx();g.save();for(const[w,c]of[[3.4,'rgba(20,12,4,.7)'],[1.7,'#f0c35a']]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.ellipse(X,Y,17,7.5,0,0,6.283);g.stroke()}g.restore()}

window.PTY2={MAX,nameOn:()=>!!(ME&&ME.nm),layout,heads,ring,hud,barH:()=>barH(1),
  init(e){E=e;hud(1)},
  /* 보내는 값: 파티가 있을 때만 HP, 들어온 때, 버프를 보낸다 */
  join(pa){if(!pa){mine=0;try{sessionStorage.removeItem('af-ptyj')}catch(e){}return}if(mine)return;mine=Date.now();try{sessionStorage.setItem('af-ptyj',mine)}catch(e){}},
  resume(pa){if(!pa)return;try{mine=+sessionStorage.getItem('af-ptyj')||0}catch(e){}if(!mine)this.join(pa)},
  send:(pa,h,beat)=>pa&&E?{h:sent(h),pj:mine||1,bf:buffs()}:beat?{}:{h:null,pj:null,bf:null},
  sig:(pa,h)=>pa&&E?sent(h)+buffs():'',
  /* 받은 값: 같은 파티가 아니면 HP와 버프를 바로 버린다 */
  got(v,same){if(!same){delete v.h;delete v.bf;delete v.pj}},
  room(n){if(n<MAX)return true;E.toast(`파티가 가득 찼어요 (최대 ${MAX}명)`);return false},
  /* 다른 유저와 겹쳐 서 있으면 파티원이 먼저 눌린다 */
  near(sx,sy){const z=E.zm();let b=null,bd=16;for(const r of E.net.seen()){if(!E.net.inParty(r))continue;const[X,Y]=E.isoH(r.dx,r.dy),d=Math.hypot(sx/z-X,sy/z-(Y-24));if(d<bd){bd=d;b=r}}return b},
  /* 화면의 파티원을 누름: 처음이면 회복·버프 대상으로 고르고, 이미 고른 사람이면 예전처럼 메뉴를 연다 */
  tap(r){if(!E.net.inParty(r)||E.sel()===r.uid)return false;pick(r.uid);return true},
  touchMe(sx,sy){const z=E.zm(),[X,Y]=E.isoP(),h=E.headH();if(Math.abs(sx/z-X)<Math.max(14,20/z)&&sy/z>Y-h-4&&sy/z<Y+6)meT=E.time()+2.5}};
})();
