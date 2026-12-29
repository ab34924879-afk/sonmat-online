/* 손맛 온라인 · 그림 캐릭터 (2D sprite heroes, b394). Every class and gender draws from its own 8-direction sheets; the 3D hero is the fallback.
   On by default. ?sprite=3d (or localStorage af-sprite=3d) keeps the 3D hero; ?sprite=knight... are the old test modes.
   ?sprite=knight              male knight walk from the user's 8-direction x 4-frame sheet; everything else stays 3D.
   ?sprite=knight&walk=8       walk from ChatGPT's 8-frame candidate.
   ?sprite=knight&walk=c8      Claude's male knight set: walk 8, idle 6, attack 8, hit 2, death 5. &anims=walk keeps only the walk.
   ?sprite=claude              Claude's sets for every class and gender that has one (knight, elf, mage, squire x m/f).
                               Only the set of the hero on screen is downloaded.
   Attack sheet: sword/staff swings (sA/sB/sC/sE) for everyone, bow shots and staff casts (shot, cB/cC/cD) for elf and mage.
   Chop (sD) and dash stay 3D. Nothing here touches save data, the server or the 3D renderer.
   Sheet layout: one row per direction in atlas order S,SW,W,NW,N,NE,E,SE; figures 194 px tall.
   222 px cells: feet at y=202, torso at AX[row]. 300 px cells: the same anchors moved by +39 / +78. */
(function(){'use strict';
let Q;try{Q=new URLSearchParams(location.search)}catch(e){Q=new URLSearchParams('')}
/* release: drawn heroes are on by default; ?sprite=3d (or localStorage 'af-sprite'='3d') keeps the 3D hero */
let mode=Q.get('sprite')||'';try{if(!mode)mode=localStorage.getItem('af-sprite')||''}catch(e){}
if(!mode)mode='claude';
if(mode!=='knight'&&mode!=='knight-any'&&mode!=='claude'){window.KSPR=null;return}
/* b408 calm walk (?walkcalm=0 = the old b393 walk): fewer, steadier steps. The sheets were drawn frame by frame, so the figure's height and head line
   wobble from frame to frame (up to 6% of its height, with a jump back on the loop). When a walk sheet is cut into strips, each frame is redrawn with a
   small height scale about the feet and a sideways shift (sprite/walkcalm.js) so the body rises and sways on one smooth, gentle curve, feet still on their mark. Cadence 1.8 (was 2.5): about 2.9 steps a second at walking pace instead of 4.
   b417: cadence 1.45, about 2.3 steps a second. The drawn stride is about half the figure's height (25-28 px on screen) and the hero covers about 71 px a
   second sideways, so at this pace the feet drift only 3-5 px a step on the ground (slower would show them sliding) */
const CALM=Q.get('walkcalm')!=='0';
const WQ=Q.get('walk')||'',C8=WQ==='c8'||mode==='claude',
  RATE=(()=>{const v=+Q.get('wrate');return v>0&&v<=4?v:(C8?(CALM?1.45:2.5):1)})(),/* &wrate=: walk cycles per 3D walk cycle */
  AX=[114,113,113,110,107,102,110,117],
  HQ=(()=>{const v=+Q.get('spriteh');return v>20&&v<200?v:54})();/* on-screen figure height (game px) */
/* &kforce=atk|hit|die: test harness only, shows that animation in place of the current one so it can be checked at game scale */
const FORCE=Q.get('kforce')||'';
const dpr=Math.min(3,window.devicePixelRatio||1);
/* sheet tables: src, cell size, frames per row, figure height in the sheet */
/* b410 weapon looks: the equipped weapon picks its own drawn set where one exists.
   knight: dagger (w_dagger...), two-handed greatsword (hands 2), else the sword-and-shield set; mage: one-handed staff (hands 1), else the tall staff set;
   elf: a sword (kind sword), else the bow set. ?wlook=0 keeps one set per class. Variant sheets are art/characters/{cls}_{g}_{var}_{anim}.webp, 300 px cells */
const WV=Q.get('wlook')!=='0';
/* the weapon sets drawn so far, per class and gender; anything else keeps the class's own set */
/* b447 (b453: the two-hand staff too): the staff cast is drawn with its crystal flare on frame 4 (index 3); the game's swing table (FU) lands the blow at .41 of the swing, which is index 4.
   Hold the flare frame through the blow so the brightest frame and the hit are on screen together; the fade (index 4) plays one step later and index 5 is left out */
const AMAP={s1h:[0,1,2,3,3,4,6,7],s2h:[0,1,2,3,3,4,6,7]};
const WSETS={knight_m:['dagger','w1h','w2h'],knight_f:['dagger','w1h','w2h'],elf_m:['sword'],elf_f:['sword'],mage_m:['s1h','s2h'],mage_f:['s1h','s2h']};
/* B-144 the squire's dagger and two-handed greatsword (sprite/squirewpn.js) */if(window.SQWPN){WSETS.squire_m=WSETS.squire_f=['dagger','w2h','bow','staff'];AMAP.staff=AMAP.s1h}
function wvar(look){const v=wv0(look),L=look&&WSETS[look.cls+'_'+look.g];return v&&L&&L.includes(v)?v:''}
function wv0(look){if(!WV||!look||!look.eq||!look.eq.w)return'';let it=null;try{it=K.item?K.item(look.eq.w):null}catch(e){}if(!it)return'';
  if(look.cls==='knight'&&it.kind==='sword')return it.dagger?'dagger':it.hands===2?'w2h':'w1h';
  if(look.cls==='mage'&&it.kind==='staff')return it.hands===1?'s1h':'s2h';
  if(look.cls==='elf'&&it.kind==='sword')return'sword';
  if(window.SQWPN&&look.cls==='squire'&&it.kind==='sword')return it.dagger?'dagger':it.hands===2?'w2h':'';
  /* 견습의 활과 지팡이 (sprite/squirewpn2.js) */if(window.SQWPN&&look.cls==='squire'&&(it.kind==='bow'||it.kind==='staff'))return it.kind;
  return''}
function setFor(cls,g,v){
  if(v){const b=cls+'_'+g+'_'+v+'_',w={C:300,B:194},o={walk:{src:b+'walk8.webp',n:8,...w,base:cls+'_'+g+'_walk8_claude.webp'},idle:{src:b+'idle6.webp',n:6,...w},atk:{src:b+'attack8.webp',n:8,...w,map:AMAP[v]},
    hit:{src:b+'hit2.webp',n:2,...w},die:{src:b+'die5.webp',n:5,...w}};/* B-132 the tall staff held with both hands (sprite/staff2.js; off with ?staff2=0) */if(v==='s2h'&&window.STAFF2){for(const a in o)o[a].src=STAFF2.src(o[a].src);/* its half-way frame back (index 5) is shown, or the long staff would leap from full reach to rest */o.atk.map=[0,1,2,3,3,5,6,7];/* a spell thrown at a body leaves at once: the staff goes straight out, without the lift, so the spell never leaves before it points */o.atk.cast=[0,2,3,3,3,5,6,7]}return o}
  if(cls==='knight'&&g==='m'){
    const s={walk:C8?{src:'knight_m_walk8_claude.webp',C:222,n:8,B:194}:WQ==='8'?{src:'sonmat_knight_m_walk8_8dir.png',C:222,n:8,B:178}:{src:'sonmat_knight_walk_8dir_4frames.png',C:222,n:4,B:194}};
    if(C8&&Q.get('anims')!=='walk')Object.assign(s,{idle:{src:'knight_m_idle6_claude.webp',C:222,n:6,B:194},atk:{src:'knight_m_attack8_claude.webp',C:300,n:8,B:194},
      hit:{src:'knight_m_hit2_claude.webp',C:222,n:2,B:194},die:{src:'knight_m_die5_claude.webp',C:300,n:5,B:194}});
    return s}
  if(mode!=='claude')return null;
  const b=cls+'_'+g+'_';return{walk:{src:b+'walk8_claude.webp',C:300,n:8,B:194},idle:{src:b+'idle6_claude.webp',C:300,n:6,B:194},atk:{src:b+'attack8_claude.webp',C:300,n:8,B:194},
    hit:{src:b+'hit2_claude.webp',C:300,n:2,B:194},die:{src:b+'die5_claude.webp',C:300,n:5,B:194}}}
/* b410 edge line: a soft dark line one pixel round the figure, drawn into the strip once when it is cut (no cost per frame),
   so a light cloak or pale hair still reads on bright sand or snow. Colours inside the figure are untouched. ?outline=0 turns it off */
const RIM=Q.get('outline')!=='0';
/* b482 test (?outline=soft): the edge line read as a black sticker border round every hero (at 1x on a phone: a ~65% near-black ring,
   four straight + four diagonal copies). The soft edge keeps one ring, straight neighbours only, at .3, and its colour is the figure's own
   edge colour darkened (not a flat near-black), so it still separates the figure from bright sand without a black band. Inside the figure nothing changes */
/* b485: the soft edge is the default (outline reviews: heroes 97, monsters 96.5, approved). Heroes use rimSoft; monsters use the
   30% copies in art/mobs/soft on PC and phone alike (mobart.js reads window.SOFTRIM). ?outline=hard brings back the b483 look */
const SOFTRIM=Q.get('outline')!=='hard';window.SOFTRIM=SOFTRIM;
/* b453 phones keep the original two-ring edge even on the sharp sets: their strips were never stretched, and at 1x on a small screen that edge is what keeps the figure crisp on dark ground */
const COARSE=(()=>{try{return matchMedia('(pointer:coarse)').matches}catch(e){return false}})();
/* b445: classes drawn with the sharp strips; ?sharp=1 on, ?sharp=elf the first sample only, ?sharp=0 off */
/* b446 test switch: everything of the sharpness work (sharp heroes, softened monster edges, phone resolution floor, sharper phone ground)
   is on only with ?sharp=1 (remembered on this device) until it is approved; ?sharp=0 turns it off again. Without it the game is exactly as before. */
/* b460 test build for real devices: on only while ?sharp=1 is in the address; nothing is remembered, so opening the game without it is the normal game again
   (the old remembered setting from b446-b459 is cleared) */
/* b483 player setting: 게임 메뉴 > 선명한 화면 saves 'sonmat-sharp' ('1' on / '0' off) on this device and it applies from the next time the game opens.
   ?sharp=1 / ?sharp=0 in the address still wins for that visit only (not saved). Without either, SHARP_DEFAULT decides
   (b483: '1' = on by default, approved after the real-device checks; players can still turn it off in the menu). */
const SHARP_DEFAULT='1';
const SHQ=Q.get('sharp')||'';try{localStorage.removeItem('af-sharp')}catch(e){}
let SHP=null;try{SHP=localStorage.getItem('sonmat-sharp')}catch(e){}
const SHV=SHQ==='1'||SHQ==='0'||SHQ==='elf'?SHQ:SHP==='1'||SHP==='0'?SHP:SHARP_DEFAULT;
window.SHARPSRC=SHQ==='1'||SHQ==='0'||SHQ==='elf'?'주소':SHP==='1'||SHP==='0'?'설정':'기본';window.SHARP_DEFAULT=SHARP_DEFAULT;
window.SHARPON=SHV==='1'||SHV==='elf';
const HD=!window.SHARPON?[]:SHV==='elf'?['elf']:['elf','knight','mage','squire'];/* b446 second sample: the male knight and male mage join the elves. b456: every class, both genders */
const isHD=(cls,g)=>HD.includes(cls)||HD.includes(cls+'_'+g);
function zoomNow(){let z=0;try{z=typeof ZM==='number'?ZM:0}catch(e){}if(!(z>0))z=Math.min((innerHeight-150)/350,innerWidth/560);return Math.max(1,Math.min(3.6,z))}
/* b445 sharp sets: one line only, no diagonal second ring. b453: the strip is now cut at screen size, so this one-pixel line stays one screen
   pixel wide (not the old thick 2x-stretched edge); at .5 it keeps the outline crisp on a phone at 1x and on dark ground (.16 left the edge soft) */
function rimSoft(c){try{const w=c.width,h=c.height,t=document.createElement('canvas');t.width=w;t.height=h;const x=t.getContext('2d');
  x.drawImage(c,0,0);x.globalCompositeOperation='source-atop';x.fillStyle='rgba(22,15,10,.6)';x.fillRect(0,0,w,h);
  const o=document.createElement('canvas');o.width=w;o.height=h;const g=o.getContext('2d');
  g.globalAlpha=.3;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]])g.drawImage(t,a,b);g.globalAlpha=1;g.drawImage(c,0,0);t.width=t.height=0;return o}catch(e){return c}}
function rim(c,cw,hd){try{const w=c.width,h=c.height,t=document.createElement('canvas');t.width=w;t.height=h;const x=t.getContext('2d');
  x.drawImage(c,0,0);x.globalCompositeOperation='source-in';x.fillStyle='rgb(22,15,10)';x.fillRect(0,0,w,h);
  const o=document.createElement('canvas');o.width=w;o.height=h;const g=o.getContext('2d'),d=hd?1:Math.max(1,Math.round(cw/200));
  g.globalAlpha=hd?.5:.42;for(const[a,b]of[[d,0],[-d,0],[0,d],[0,-d]])g.drawImage(t,a,b);g.globalAlpha=hd?0:.22;if(g.globalAlpha)for(const[a,b]of[[d,d],[-d,d],[d,-d],[-d,-d]])g.drawImage(t,a,b);
  g.globalAlpha=1;g.drawImage(c,0,0);t.width=t.height=0;return o}catch(e){return c}}
/* B-113: over half of every cell is empty, so a strip keeps only the part its row really uses (sprite/herobox.js, measured ahead of time;
   ?crop=0 = whole cells as before). Offsets and cell width change in steps of 8 px, so the browser's shrinking lands on the same pixel groups and the
   picture on screen stays the same. c.box tells world/figclear.js where the piece sits in its cell. The free edge covers the edge line and the calm walk's shift */
const CROP=Q.get('crop')!=='0';
function crop(c,S,r,cw,q,A){const R=CROP&&window.HEROBOX&&HEROBOX[S.src]&&HEROBOX[S.src][r];if(!R)return null;
  let m=3,u=3;if(A)for(const a of A){m=Math.max(m,3+Math.abs(a[1])*q);u=Math.max(u,3+cw*Math.abs(1-a[0]))}
  const ox=Math.max(0,Math.floor((R[0]*q-m)/8)*8),oy=Math.max(0,Math.floor((R[1]*q-u)/8)*8),w=cw-8*Math.floor((cw-Math.min(cw,Math.ceil(R[2]*q+m))+ox)/8),h=cw-8*Math.floor((cw-Math.min(cw,Math.ceil(R[3]*q+u))+oy)/8);
  if(w*h>cw*cw*.92)return null;const d=document.createElement('canvas');d.width=w*S.n;d.height=h;const g=d.getContext('2d'),cx=Math.min(w,cw-ox),cy=Math.min(h,cw-oy);
  for(let k=0;k<S.n;k++)g.drawImage(c,k*cw+ox,oy,cx,cy,k*w,0,cx,cy);return{c:d,w,h,ox,oy}}
/* K.soft (set by fieldfx/jobfx3.js while the class window gets a new figure ready): the same cutting, spread out so the game never stops for it.
   The picture is unpacked away from the main thread, then one direction is cut per turn. Every other load works as before.
   A plain <img> drawn small is first halved by the browser (once below 1/2, twice below 1/4) and then drawn with simple smoothing; doing the same here
   by hand gives the very same pixels (compared on every class, both genders) */
const SQ=[];let sqT=0;
function softStep(){sqT=0;const j=SQ[0];if(!j)return;try{j.row(j.im,j.r)}catch(e){console.warn('KSPR: soft cut',e);j.r=8}if(++j.r>=8){SQ.shift();if(j.im.close)j.im.close();j.done()}if(SQ.length)sqT=setTimeout(softStep,14)}
function softCut(im,q,row,done){const z=q>=.5?1:q>=.25?2:4,put=x=>{SQ.push({im:x,row:x===im?row:(m,r)=>row(m,r,z),done,r:0});if(!sqT)sqT=setTimeout(softStep,14)};
  if(!window.createImageBitmap||!window.fetch)return put(im);fetch(im.currentSrc||im.src).then(r=>{if(!r.ok)throw 0;return r.blob()})
    .then(b=>z===1?createImageBitmap(b):createImageBitmap(b,{resizeWidth:im.naturalWidth/z,resizeHeight:im.naturalHeight/z,resizeQuality:'medium'})).then(put,()=>put(im))}
function load(S){if(S.started)return;S.started=true;S.ready=false;S.soft=!!K.soft;const im=new Image();im.decoding='async';
  im.onload=()=>{/* cut the sheet into one strip per direction, shrunk once to what the screen can show */
    /* b445 sharp sets (elf first, as the sample): the strip is cut at the size the figure really has on screen (field zoom included),
       not at the 1x field size, so a 1080p/1440p PC no longer stretches a ~70 px strip to ~150 px (the blur); phones keep at least the old size */
    const q0=HQ*Math.min(dpr,2)*1.3/S.B,q=Math.min(1,S.hd?Math.max(q0,HQ*zoomNow()*Math.min(dpr,2)*1.05/S.B):q0),cw=Math.round(S.C*q);S.q=cw/S.C;const L=[],row=(im,r,z)=>{/* z: soft cut, the picture is already 1/z of its size */const Z=S.C/(z||1);const c=document.createElement('canvas');c.width=cw*S.n;c.height=cw;const g=c.getContext('2d');g.imageSmoothingQuality=z?'low':'high';
      /* b408: per-frame fixes measured ahead of time (sprite/walkcalm.js, tools/build_walkcalm.py), so nothing is measured on the phone */
      const A=S.calm&&window.WALKCALM&&WALKCALM[S.src]&&WALKCALM[S.src][r];
      if(A){const fy=(202+(S.C-222))*q;for(let k=0;k<S.n;k++){const a={s:A[k][0],dx:A[k][1]};g.save();g.beginPath();g.rect(k*cw,0,cw,cw);g.clip();
          g.drawImage(im,k*Z,r*Z,Z,Z,k*cw+a.dx*q,fy*(1-a.s),cw,cw*a.s);g.restore()}}
      else g.drawImage(im,0,r*Z,Z*S.n,Z,0,0,cw*S.n,cw);
      const B=crop(c,S,r,cw,q,A),d=B?B.c:c,e=RIM?(SOFTRIM?rimSoft(d):rim(d,cw,S.hd&&!COARSE)):d;if(B)e.box={ox:B.ox,oy:B.oy,s:cw};if(e!==c)c.width=0;if(B&&e!==d)d.width=0;
      L.push(B?{c:e,w:B.w,h:B.h,ox:B.ox,oy:B.oy}:{c:e,w:cw,h:cw,ox:0,oy:0})},done=()=>{S.strips=L;S.rt=performance.now();S.ready=true};
    if(S.soft)return softCut(im,q,row,done);for(let r=0;r<8;r++)row(im,r);done()};
  im.onerror=()=>{S.bad=true;console.warn('KSPR: sheet failed to load',S.src)};
  im.src='art/characters/'+S.src+'?v=465'}/* b438 slimmer adult proportions, b450 knights and mages a little slimmer (tools/build_slim.py) */
const SETS={};
/* stepK: walk phase x stepK / PI counts footfalls of the drawn walk (two per stride), so step sounds and dust land on the drawn steps */
const K={on:true,mode,H:HQ,n:0,sets:SETS,calm:CALM,stepK:RATE*9};
/* b446 memory budget for the sharp sets: a sharp set on a 1080p PC is ~35-40 MB of canvas (a normal one ~8-11 MB).
   Your own hero always gets one; other players' looks get one only while the sharp sets in memory stay under HDMB,
   past that they are cut at the normal size (no thrashing, no growth with crowds). Phones cut at the normal size anyway. */
const HDMB=(()=>{const v=+Q.get('hdmb');return v>0?v:130})();
function setMB(s,hd){let b=0;for(const a in s){const S=s[a];if(!S||!S.C)continue;const q0=HQ*Math.min(dpr,2)*1.3/S.B,q=Math.min(1,hd?Math.max(q0,HQ*zoomNow()*Math.min(dpr,2)*1.05/S.B):q0),cw=Math.round(S.C*q);b+=cw*cw*S.n*8*4}return b/1e6}
function hdUsed(){let m=0;for(const k in SETS){const s=SETS[k];if(s&&s.hdMB)m+=s.hdMB}return m}
function sheetsK(look,v,mine){if(K.mode==='knight'&&!(look.g==='m'&&look.cls==='knight'))return null;
  const key=look.cls+'_'+look.g+(v?'_'+v:'');
  /* your own hero met a set first cut at the normal size for someone else: cut it again sharp, once */
  if(mine&&SETS[key]&&!SETS[key].hdMB&&isHD(look.cls,look.g)){const S=SETS[key];for(const a in S)if(S[a]&&S[a].strips)S[a].strips=null;delete SETS[key]}
  if(!(key in SETS)&&!mine){const c=crowded(look,v);if(c!==undefined)return c}
  if(!(key in SETS)){const s=setFor(look.cls,look.g,v);if(s&&s.walk&&CALM&&C8)s.walk.calm=true;
    if(s&&isHD(look.cls,look.g)){const mb=setMB(s,true);if(mine||hdUsed()+mb<=HDMB){for(const a in s)s[a].hd=true;s.hdMB=mb}}SETS[key]=s;if(s){s.used=performance.now();for(const a in s)if(a!=='used'&&a!=='hdMB')load(s[a])}trim()}
  const S=SETS[key];if(S)S.used=performance.now();return S}
function ready(SH){if(!SH)return false;for(const a in SH)if(a!=='used'&&a!=='hdMB'&&!SH[a].ready)return false;return true}
/* the weapon's own set once it is ready; until then the class's plain set if that one is already drawn (no 3D pop on a weapon swap) */
function sheets(look,mine){const v=wvar(look),S=sheetsK(look,v,mine);if(!v||ready(S))return S;const B=SETS[look.cls+'_'+look.g];return ready(B)?B:S}
/* keep at most 6 sets cut into strips (each is ~10-40 MB of canvas on a phone); the least recently drawn one is dropped and re-cut if it comes back.
   b568: a set still on screen is never dropped. With 7 different looks in view each one threw out the next, so all of them were loaded and cut
   again on every frame and the game all but stood still */
const LIVE=2000,MAXSETS=COARSE?8:12,live=()=>{const t=performance.now();return Object.keys(SETS).filter(k=>SETS[k]&&t-(SETS[k].used||0)<LIVE)};
/* another player's look that is not loaded yet, while 6 or more (PC 10) are in view: first the same class and gender with another weapon, and when
   all places are taken the same class, so nobody disappears. undefined = there is room, load it */
function crowded(look,v){const ks=live();if(ks.length<MAXSETS-2)return;const own=look.cls+'_'+look.g,pick=f=>ks.find(k=>f(k)&&ready(SETS[k])),
    k=pick(k=>k===own)||pick(k=>k.startsWith(own+'_'))||(ks.length>=MAXSETS&&(pick(k=>k.startsWith(look.cls+'_'))||pick(()=>true)));
  if(k)return SETS[k];return ks.length>=MAXSETS?SETS[ks[0]]:undefined/* still loading: wait for it */}
function trim(){const ks=Object.keys(SETS).filter(k=>SETS[k]);if(ks.length<=6)return;ks.sort((a,b)=>(SETS[a].used||0)-(SETS[b].used||0));const on=new Set(live());
  for(const k of ks.slice(0,ks.length-6)){if(on.has(k))continue;const S=SETS[k];for(const a in S)if(S[a]&&S[a].strips)S[a].strips=null;delete SETS[k]}}
K.mem=()=>{let px=0,hd=0;for(const k in SETS){const S=SETS[k];if(!S)continue;if(S.hdMB)hd++;for(const a in S){const s=S[a];if(s&&s.strips)for(const q of s.strips)px+=q.c.width*q.c.height}for(const a in S.mv||{})for(const q of S.mv[a].strips||[])px+=q.c.width*q.c.height}return{sets:Object.keys(SETS).filter(k=>SETS[k]).length,hd,mb:Math.round(px*4/1e6)}};
K.has=function(look,mine){return !!look&&ready(sheets(look,mine))};
/* b449: no old hero first. Until a hero's drawn set has loaded, nothing stands in its place (the 3D or hand-drawn hero used to show for a few
   seconds on entering the game, then swap to the drawn one). wait() is true while the set is on its way; a set that failed, or is still missing
   after 12 s, lets the 3D hero stand in as before. A hero that was waited for fades in over a quarter second (out().a). */
const WT=new WeakMap();
function bad(SH){for(const a in SH)if(a!=='used'&&a!=='hdMB'&&SH[a]&&SH[a].bad)return true;return false}
K.wait=function(look,mine){if(!K.on||!look)return false;const SH=sheets(look,mine);if(!SH||ready(SH)||bad(SH))return false;
  const t=performance.now();if(!WT.has(SH))WT.set(SH,t);return t-WT.get(SH)<12000};
function fade(SH){if(!WT.has(SH))return 1;let r=0;for(const a in SH)if(a!=='used'&&a!=='hdMB'&&SH[a].rt>r)r=SH[a].rt;const v=(performance.now()-r)/260;if(v>=1){WT.delete(SH);return 1}return Math.max(0,v)}K.isHD=isHD;K.wvar=wvar;
Object.defineProperty(K,'sheets',{get:()=>SETS.knight_m||null});
function out(S,row,k,shSrc,shK){const s=S.strips[row],sd=window.SQWPN&&SQWPN.off[S.src],d=(S.C-222)/2;/* sd: a figure drawn aside in its cell to make room for a long sword (B-144) */
  return{f:{s,sx:k*s.w},sc:K.H/(S.B*S.q),foot:[(AX[row]+d+(sd?sd[row]:0))*S.q,(202+d*2)*S.q],hd:!!S.hd,shx:S.hd&&window.SHADOWX&&SHADOWX[shSrc||S.src]?shxOf(SHADOWX[shSrc||S.src][row],shSrc?shK:k):2}}
function shxOf(v,k){return Array.isArray(v)?v[k]||0:v||0}
/* d: game direction (0 E,1 SE,2 S,3 SW,4 W,5 NW,6 N,7 NE); an, k: the 3D animation and frame chosen for this hero;
   ent: the hero (the player or another player), which keeps its own death clock.
   Returns {f,sc,foot} in the shape drawPlayer uses for 3D frames, or null to keep 3D */
K.pick=function(look,d,an,walk,k,ent){if(!K.on||!look)return null;ent=ent||K;
  if(FORCE){const t=performance.now()/1000;if(FORCE==='atk'){an='sA';k=Math.floor(t*8)%8}else if(FORCE==='hit'){an='hit';k=Math.floor(t*4)%2}else if(FORCE==='die'){an='die'}}
  const SH=sheets(look,!!ent&&ent===K.me);if(!SH)return null;
  if(an!=='die')ent.kDieT=0;
  const row=((d%8)+8+6)%8;let S,f;
  if(an==='walk'){S=SH.walk;f=Math.floor((((walk*RATE*9/(2*Math.PI))%1)+1)%1*S.n)%S.n}
  else if(an==='idle'){S=SH.idle;f=((k|0)%6+6)%6}
  else if(an==='sA'||an==='sB'||an==='sC'||an==='sD'||an==='sE'||an==='shot'||an==='cB'||an==='cC'||an==='cD'){S=SH.atk;f=Math.max(0,Math.min(7,k|0));if(S.map)f=(S.cast&&(an==='shot'||an==='cC')?S.cast:S.map)[f]}
  else if(an==='hit'){S=SH.hit;f=k?1:0}
  else if(an==='die'){S=SH.die;const t=performance.now();if(!ent.kDieT)ent.kDieT=t;f=Math.min(4,Math.floor((t-ent.kDieT)/140))}
  if(!S||!S.ready)return null;
  if(MIXON&&S!==SH.die){const own=ent===K.me,X=mixSheet(look,SH,an,own||S===SH.atk,own);if(X&&(own?ent.mix:S===SH.atk)&&f>0&&(f<7||f===7&&row===0&&X.n>6)){K.n++;K.last=[an,row,f];const o=out(X,row,f-1,SH.atk.src,f);o.a=1;return o}}
  K.n++;/* draw count, read by the test harness */K.last=[an,row,f];const o=out(S,row,f);o.a=fade(SH);return o};
/* b449: start downloading your own hero's sheets as soon as this file runs (the save already says who you are), not when the field first draws.
   The class's plain set only; a weapon's own set follows once the items are known (the plain set covers it meanwhile). */
try{const a=sessionStorage.getItem('af-acct'),sl=sessionStorage.getItem('af-slot');if(a&&/^[012]$/.test(sl||'')){
  const o=JSON.parse(localStorage.getItem('ashen-frontier-proto-v1:'+a)||'null'),s=o&&Array.isArray(o.slots)?o.slots[+sl]:(sl==='0'?o:null);
  if(s&&s.lv&&['knight','elf','mage','squire'].includes(s.cls))sheetsK({cls:s.cls,g:s.gender==='f'?'f':'m'},'',true)}}catch(e){}
/* B-113 more plain-attack motions (?atkmix=0 = the one drawn swing for every blow, as before). The approved attack8 sheet stays blow sA (right to left);
   sB backhand, sC overhead and sE thrust have their own sheets of 6 frames (1..6), frames 0 and 7 are the approved sheet's guard pose, so every blow
   starts and ends on the same picture. For your own hero only the plain attack uses them (ent.mix is set by doAttack, skills clear it). Other players' blows
   arrive as the same sA/sB/sC/sE they always sent, so they are shown from the same sheets and nothing new goes over the network; their sheets are shared by
   everyone with that look, load on the first such blow and only while the sharp-set memory budget (HDMB) allows. While a sheet is still loading, or when
   there is no room, the approved swing plays. Timing, reach and damage are the game's own and know nothing about which picture is shown. */
const MIXON=Q.get('atkmix')!=='0',MIX={knight_m_w1h:{sB:'back6v2',sC:'over6v2',sE:'thrust6v3'}};
/* B-138 the squire has two: the approved swing and a backhand, one after the other (sprite/squireatk.js) */if(window.SQATK)MIX.squire_m=MIX.squire_f={sB:'back6'};
/* B-144 so do its dagger (cut, thrust) and greatsword (downward cut, level cut); thrust:1 = the second blow is a thrust */
if(window.SQWPN)for(const g of'mf'){MIX['squire_'+g+'_dagger']={sB:'thrust6'};MIX['squire_'+g+'_w2h']={sB:'back7'}}/* back7: a 7th picture, used facing the viewer only, brings the sword back up into the guard */
function mixKey(look){const v=look&&wvar(look),k=look?look.cls+'_'+look.g+(v?'_'+v:''):'';return MIXON&&MIX[k]?k:''}
/* the extra sheets of a look nobody has shown for a minute are let go (they load again on the next such blow) */
let relT=0;function mixFree(){const t=performance.now();if(t-relT<5000)return;relT=t;for(const k in SETS){const s=SETS[k];if(s&&s.mv&&t-(s.used||0)>60000){for(const a in s.mv)s.mv[a].strips=null;if(s.hdMB)s.hdMB-=s.mv.sB.mb;s.mv=null}}}
function mixSheet(look,SH,an,load0,own){mixFree();const k=mixKey(look);if(!k||SH!==SETS[k])return null;
  /* not enumerable: the set's own loops (ready, bad, fade, trim) keep looking at the five approved sheets only */
  if(!SH.mv){if(!load0||!MIX[k][an]&&!own)return null;const mv={};for(const a in MIX[k])mv[a]={src:k+'_atk_'+MIX[k][a]+'.webp',C:300,n:MIX[k][a]==='back7'?7:6,B:194,hd:SH.atk.hd};
    const mb=setMB(mv,SH.atk.hd);if(!own&&SH.hdMB&&hdUsed()+mb>HDMB)return null;if(SH.hdMB)SH.hdMB+=mb;for(const a in mv){mv[a].mb=mb;load(mv[a])}Object.defineProperty(SH,'mv',{value:mv,writable:true,configurable:true})}
  const S=SH.mv[an];return S&&S.ready?S:null}
K.mixes=look=>!!mixKey(look);
/* this look strikes with two motions in turn, and keeps the plain hit look and trail it always had */
K.pair=look=>mixKey(look).startsWith('squire');
/* blow an of this look is a straight thrust */
K.stab=(look,an)=>an==='sE'||(MIX[mixKey(look)]||{})[an]==='thrust6';
/* the sheet the blade trail should follow for blow an, or '' for the approved one */
K.mixSrc=(look,an)=>{const S=K.me&&K.me.mix?mixSheet(look,SETS[mixKey(look)],an):null;return S?S.src:''};
/* how that blow reads on the struck body, from the drawn blade tips: the edge crosses the screen along x,y (none for a thrust); at contact the blade's point is tx,ty px from
   the hero's feet and points along bx,by (row: sheet row) */
/* where the blade is drawn in frame k (4 contact, 5, 6 just after it): its point x,y in px from the feet, the way it points, its length; null for any other frame */
K.blade=(look,an,row,k)=>{const s=an==='sA'?mixKey(look)+'_attack8.webp':K.mixSrc(look,an),T=window.BLADEPOS&&BLADEPOS[s],b=T&&T[row]&&T[row][k-4];return b?{x:b[0]*K.H,y:b[1]*K.H,bx:b[2],by:b[3],l:b[4]*K.H}:null};
K.mixBlow=(look,an,row)=>{
  /* B-144 the squire's greatsword: straight down, then level round the body */
  if(window.SQWPN&&SQWPN.way){const s=an==='sA'?mixKey(look)+'_attack8.webp':K.mixSrc(look,an),w=SQWPN.way[s],t=window.BLADETIP&&BLADETIP[s];if(w&&t&&t[row]&&t[row][4]){const[x,y,bx,by]=w[row];return{tx:t[row][4][0]*K.H,ty:t[row][4][1]*K.H,x,y,bx,by,plain:1,soft:SQWPN.soft}}}
  /* the approved swing keeps its own trail; only its contact blade is told here, so its hit effect can be shaped too (base:1) */
  if(an==='sA'){const b=K.blade(look,an,row,4);return b&&{tx:b.x,ty:b.y,bx:b.bx,by:b.by,base:1}}
  const T=window.BLADETIP&&BLADETIP[K.mixSrc(look,an)];if(!T||!T[row])return null;
  const a=T[row][3],b=T[row][4];if(!a||!b||b.length<4)return null;const o={tx:b[0]*K.H,ty:b[1]*K.H,bx:b[2],by:b[3],thrust:K.stab(look,an)};if(K.pair(look))o.plain=1;if(o.thrust)return o;
  const x=b[0]-a[0],y=b[1]-a[1],l=Math.hypot(x,y);if(l<.05)return null;o.x=x/l;o.y=y/l;return o};
window.KSPR=K;
})();
