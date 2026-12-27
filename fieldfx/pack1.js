/* 659: 비교 음원 선택 URL 무시. 아래 과거 옵션은 제작 이력입니다. */
/* 통합 시험판 기본값은 SOUND-QA.md 참고. 아래 시험 옵션 설명은 초기 제작 이력. */
/* 손맛 온라인 · 사운드 1차 묶음, 시험용 (fieldfx/pack1.js, B-095). 운영자와 ChatGPT의 재검수 전에는 main에 넣지 않습니다.
   음원은 ChatGPT가 만든 것을 원본 그대로 씁니다: 효과음은 수정본 R2(audio/pack1r2/ 6개), 로그인 음악은 1차(audio/pack1/login.mp3). 여기서는 언제 얼마나 크게 낼지만 정합니다. 판정·데미지·공격 간격·저장·서버는 건드리지 않습니다.
   끄기: ?pk1=0 전부, ?pk1=m 로그인 음악만 켬, ?pk1=s 몬스터 소리만 켬. 1차 효과음은 ?pkr=1, 둘 다 불러와 바꿔 듣기는 ?pkr=all, 재생 기록은 ?pklog=1(PACK1.log). 끄거나 파일이 없으면 예전 소리가 그대로 납니다.
     공격음  벌레와 전갈은 때리기 직전의 준비 동작이 보일 때 한 번, 궁수의 화살과 전갈의 독침은 떠나는 순간 한 번
     명중음  실제로 체력이 깎이는 순간에만 한 번(hurt). 회피하거나 빗나가면 나지 않고, 독 지속 피해는 hurt를 거치지 않아 나지 않음 */
(function(){'use strict';
/* only these three are read; anything else (the old ?pk1=l that made the sounds louder too) is the normal setting */
const q=(/[?&]pk1=(0|m|s)(?![a-z0-9])/.exec('')||[])[1]||'1';
const T={bandit:['bow_release','arrow_hit'],sworm:['worm_attack','worm_hit'],scorp:['scorpion_attack','scorpion_hit']};
/* how long before the blow the attack is heard (s): the raise that fieldfx/feel2.js draws is on screen by then */
const LEAD={sworm:.21,scorp:.195};
/* 659-r3: 별도 승인 전에는 AI로 만든 소리와 음악을 부르지도 받지도 않는다(rights/ai-hold.csv).
   login이 꺼지면 음악은 정식 게임의 곡과 음량 그대로다. on은 캐릭터 목소리 -3 dB 조정에도 쓰여 그대로 둔다 */
const AI_HOLD=true;
const M={on:q=='1'||q=='s',login:!AI_HOLD&&(q=='1'||q=='m'),vol:.6,T,LEAD};
const DIR={1:'pack1/',2:'pack1r2/'},pr=(/[?&]pkr=(\w+)/.exec('')||[])[1];
M.rev=pr=='1'?1:2;
M.files=()=>M.on&&!AI_HOLD?(pr=='all'?[1,2]:[M.rev]).flatMap(k=>Object.values(T).flat().map(n=>DIR[k]+n)):[];
/* ?pklog=1, tests only: [ms, 'atk' or 'hit', monster, number of the event, what became of it] */
let eid=0;M.log=/[?&]pklog=1\b/.test(location.search)?[]:null;
const note=(k,ty,what)=>{if(M.log)M.log.push([Math.round(performance.now()),k,ty,++eid,what])};
M.skip=(o,why)=>{if(M.on&&o&&o.mob&&T[o.mob.type])note('atk',o.mob.type,why)};
/* one attack sound per blow: `cue` says yes once while a blow is being raised (own: a special move, which counts by itself), `cued` tells the blow itself that it was already heard */
M.cue=(m,left,time,own)=>{const L=LEAD[m.type];if(AI_HOLD||!M.on||!L||left>L||!own&&time-m._pk<.5)return false;m._pk=time;return true};
M.cued=(m,time)=>{const r=time-m._pk<.6;m._pk=null;return r};
let an=0,at=-9,ht=-9,hn=0;
/* a crowd that keeps swinging gets softer, and an attack gives way to a blow the player has just taken. Distance, side and
   the two-at-once limit come from SND */
M.attack=(o,{smp,now,rnd})=>{const f=!AI_HOLD&&M.on&&o&&o.mob&&T[o.mob.type];if(!f)return false;const t=now(),n=an*Math.exp((at-t)/1.5)+1;
  const v=M.vol*Math.max(.45,1/(1+.18*Math.max(0,n-2)))*(t-ht<.06?.6:1),ok=smp(DIR[M.rev]+f[0],{rate:rnd(.97,1.03),v});note('atk',o.mob.type,ok?'재생 '+v.toFixed(2):'파일 없음, 예전 소리');if(!ok)return false;an=n;at=t;return true};
/* blows landing within 60 ms: the second and third are quieter, more are left out. The loudness steps count the 60 ms from the first blow,
   the limit counts the blows really played in the last 60 ms, so no 60 ms ever holds more than three (2, chosen by the operator 12-25).
   For comparing (?hl=0, ?hl=1, or PACK1.lim at run time): 0 = both count from the first blow, as before (up to five where two counts meet); 1 = both go by the last 60 ms */
M.lim=+(/[?&]hl=([012])(?!\d)/.exec(location.search)||[0,2])[1];let hr=[];
M.hit=(o,{smp,now,rnd})=>{const f=!AI_HOLD&&M.on&&o&&T[o.by];if(!f)return false;const t=now();hr=hr.filter(x=>x<=t&&t-x<.06);const n=M.lim==1?hr.length:t-ht>.06?0:hn;if(n>2||M.lim==2&&hr.length>2){note('hit',o.by,'생략: 0.06초 안의 '+(++hn)+'번째');return true}
  const v=M.vol*[1,.5,.35][n];if(DK.on&&DK.by[o.by])DK.hit(t);const ok=smp(DIR[M.rev]+f[1],{rate:rnd(.97,1.03),v});note('hit',o.by,ok?'재생 '+v.toFixed(2):'파일 없음, 예전 소리');if(!ok)return false;hr.push(t);if(!n)ht=t;hn=n+1;return true};
/* 2 dB for 0.1 s, chosen by the maker's listening check (?duck=0 or ?duck=1.5 to compare, or PACK1.duck.on at run time): while a worm's blow or an arrow lands, the hero's cry and the weapon sounds
   that sound at that very moment step back by that much for 0.1 s (down in 5 ms, back up over the last 30 ms). The blow itself, the music and every other sound stay as they are.
   Blows close together share one step back: never deeper, and never longer than 0.12 s in all */
const DK={on:+(/[?&]duck=(0|1\.5|2)(?![\d.])/.exec(location.search)||[0,2])[1],ms:.1,max:.12,by:{sworm:1,bandit:1},re:/^(hero\/|vo_|wep\/|hit_|sonmat_new\/(?!weapons\/bow_attack|weapons_r[23]\/bow_|skills_r[234]\/|shield_r1\/|player_hit_r1\/|buff_r[12]\/|mon_r[12]\/(?!beast_hurt|shell_hurt)|steps_(ab1|c1)\/|stone_equip_c\/|coin_potion_c\/))/,n:0};
let ds=-9,de=-9,dl=[];
const low=x=>x.v*Math.pow(10,-DK.on/20),up=(x,t)=>{const e=de;x.g.setValueAtTime(low(x),Math.max(t,e-.03));x.g.linearRampToValueAtTime(x.v,e)};
DK.hit=t=>{const run=t<de;if(!run)ds=t;const e=Math.min(t+DK.ms,ds+DK.max);if(run&&e<=de)return;const was=de;de=e;dl=dl.filter(x=>x.e>t);
  for(const x of dl){if(x.s>t){x.g.cancelScheduledValues(0);x.g.setValueAtTime(x.s<e?low(x):x.v,0);if(x.s<e)up(x,x.s);continue}
    const a=run?(t<was-.03?low(x):low(x)+(x.v-low(x))*(t-was+.03)/.03):x.v;x.g.cancelScheduledValues(t);x.g.setValueAtTime(a,t);x.g.linearRampToValueAtTime(low(x),t+.005);up(x,t+.005)}
  DK.n++};
/* a sound of the player's side starts: remembered while it lasts, and it starts low when it begins inside a step back */
DK.add=(n,g,v,t,d,len)=>{if(!DK.re.test(n))return;const x={g,v,s:t+d,e:t+d+len};dl=dl.filter(y=>y.e>t);dl.push(x);if(x.s<de){g.setValueAtTime(low(x),t);up(x,x.s)}};
M.duck=DK;
/* music (settings under test, from the review of 12-24). v: login music at 50% of the file after the music (.5) and master (.8) levels;
   tv: the tracks named in old, village and hunting ground alike, at 56% of what the game plays now; fin / fout: the login music in and out; go: the wait before the world is asked for after
   the start button (s); the fade goes on until the answer comes; rest: pause before the song starts again (ms).
   The page loads again between signing in, choosing a character and the world, so the place in the song is carried over */
/* old is a closed list of file names (audio/bgm), as they were on 12-24. Do not add to it: a new or replaced song is levelled in its own file, gets a new file name
   and plays as it is, so the 56% is never applied to it a second time */
M.MUS={src:'pack1/login.mp3',v:1.25,fin:.8,fout:.4,go:0,rest:2000,tv:.56,old:['town','harbor','ember','rejoice','plains','orc','desert','sea','dungeon','volcano','field','forest','wolf','giant','thicket','meadow']};
/* the nine new songs, for comparing only: ?bgm9=1, or PACK1.nine.on at run time. Off, the game plays the songs it has now.
   v: 1.2 x music .5 x master .8 = .48 of the file, the level the maker asked for; the 56% above is never applied to them.
   Places with a song of their own (desert, orc and frost wilds, volcano, sea) keep it. sm_r2_desert is for the village 붉은모래, not the desert */
const N9={on:!AI_HOLD&&!/[?&]bgm9=0\b/.test(''),v:1.2,boss:'sm_r3_boss',is:t=>/^sm_((r[23]|ab1)_|\w+_mobile_r1$)/.test(t||''),
  /* AB1: the maker's reworked ember, dungeon and field songs, chosen over their R2 (?ab1=0, or PACK1.nine.ab=false at run time, for the R2). Same level.
     The maker's MP3 plays; ?ab1=wav plays the WAV they were made from, for comparing */
  ab:!/[?&]ab1=0\b/.test(''),raw:false,wav:t=>N9.raw&&/^sm_ab1_[a-z]+$/.test(t||''),gap:()=>3000+Math.random()*3000};
/* R1 for phone speakers: the maker's rework of the ember, dungeon and boss songs, heard together with ?bgm9=1. Decided 12-25: ember plays its R1,
   the dungeon and the boss keep the songs above. ?mr1=0: none of the three, ?mr1=1: all three, for comparing (PACK1.nine.mobile(0|1), or 'ember', at run time). Same level and same rules */
/* the maker's equalised copies for phone speakers, under test (?mq=1, with ?bgm9=1; or PACK1.nine.eq(1) at run time): each stands for the one song it was made from and nothing else.
   Ember plays another song now (sm_ember_mobile_r1, chosen 12-25), so ?mq=1 leaves it; ?mq=2 plays the copy of its older song there too, for comparing only. Same level and same rules */
const EQ=['sm_ab1_dungeon','sm_ab1_field','sm_r3_boss','sm_r2_frost','sm_r2_harbor'],eq=t=>N9.mq==2&&t==MR.ember?'sm_ab1_ember_mobileeq_r1':N9.mq&&EQ.includes(t)?t+'_mobileeq_r1':t;
N9.eq=v=>{N9.mq=v;N9.mobile(N9.mr);return v};N9.mq=+(/[?&]mq=([012])(?!\d)/.exec('')||[0,window.matchMedia?.("(pointer: coarse)").matches?1:0])[1];
const MR={ember:'sm_ember_mobile_r1',dungeon:'sm_dungeon_mobile_r1'};
N9.mobile=v=>{N9.mr=v;N9.boss=eq(v==1?'sm_boss_mobile_r1':'sm_r3_boss');return v};N9.mobile(+(/[?&]mr1=([01])\b/.exec('')||[0,NaN])[1]);if(N9.mr!==N9.mr)N9.mobile('ember');
const AREA={harbor:'sm_r2_harbor',ember:'sm_r2_ember',dungeon:'sm_r2_dungeon',plains:'sm_r2_field'},area=k=>eq((N9.mr==1||N9.mr==k)&&MR[k]||AREA[k]&&(N9.ab&&k!='harbor'?AREA[k].replace('_r2_','_ab1_'):AREA[k]));
/* a boss fight: a living boss on this floor within 14 tiles that is after the player or was struck in the last 6 s.
   The boss goes down: 4 s later the song of the place comes back at once (won); in a dungeon it starts from its beginning (ready) and crosses in 1.2 s.
   A new fight inside those 4 s keeps the boss song and forgets the return; another place or floor brings that place's song without waiting.
   The player just gets away: 4 s, and then the usual wait at a border, and the old song goes on where it was */
let bt=-9,bl=-99,bp=[0,0,0,''],bm=null,kt=-1;N9.ready=null;N9.won=()=>kt>=0;
const over=()=>{bl=-99;bm=null},fight=(o,k,z)=>{const P=o.P,far=bp[2]!=o.lay||Math.hypot(bp[0]-P.x,bp[1]-P.y)>16;
  if(bl>0&&(far||kt>=0&&bp[3]!=k+z||P.dead))over();
  if(o.now-bt>.25||bm&&bm.dead&&kt<0){bt=o.now;let f=null;if(!P.dead)for(const m of o.mobs)if(m.t&&m.t.boss&&!m.dead&&(m.lay||0)==(o.lay||0)&&Math.hypot(m.x-P.x,m.y-P.y)<14&&(m.st=='chase'||Date.now()-(m.lastHit||0)<6000)){f=m;break}
    if(f){bl=o.now;bp=[P.x,P.y,o.lay,k+z];bm=f;kt=-1;N9.ready=null}
    else if(bm&&bm.dead&&kt<0){kt=bl=o.now;bp=[P.x,P.y,o.lay,k+z];N9.ready=k=='dungeon'?area(k):null}}
  return bl>0&&o.now-bl<4};
N9.pick=(k,z,o)=>{if(!N9.on)return null;if(fight(o,k,z))return N9.boss;
  if(k=='town')return/여명/.test(z)?'sm_r2_dawn':/붉은모래/.test(z)?'sm_r2_desert':/서리/.test(z)?eq('sm_r2_frost'):/솔빛/.test(z)?'sm_r2_solbit':null;return area(k)||null};
/* called when the music has changed */
N9.done=t=>{if(t!=N9.boss){kt=-1;bm=null;bl=-99;N9.ready=null}};
M.nine=N9;
/* the hero's cry when struck, -3 dB while the new monster sounds are on */
M.vo=.708;
/* the sound was cut while the game stays on the screen (a phone call, another app taking the speaker): ask for it back, a few times and further and further apart.
   Only sound that was already running and that the player has on comes back, and only the deck that is meant to play. ?back=0 turns this off.
     interrupted   while the phone itself says the sound is taken (iPhone, newer Chrome) nothing is asked for, not even when the screen or the window comes back; it is asked for once
                   that is over. Only the player's own touch or switching the sound on may still ask, once each, because some phones never say that it is over.
                   Keys, and a touch on a text field, do not count as that
     which sound   switching the effects on asks for the sound device only, never for the music. The two sound buttons speak for themselves: pressing them is not also a touch
     typing        letters going into the chat or another text field never ask
     coming back   the screen (SND.wake) and the window (focus) are one and the same return, whichever comes first: one request. A touch right after a return
                   that failed still has its own
     one touch     one request, when the finger lifts (a finger only counts as the player's touch then). The very first sound after loading goes the same way
     one place     SND.init (called by every touch, key and button), the return to the screen and the sound buttons all come through M.ask; none of them asks by itself
     held          a pause from a headset or the phone's media controls is the player's own: the music stays off, also after the page loads again, until they press play there
                   or switch the music on in the game
     hidden        nothing is asked for while the screen is off, and an answer that comes too late is taken back
   Ten steady seconds start the count of tries again */
M.held=false;const HK='af-mheld',hold=v=>{M.held=v;try{v?sessionStorage.setItem(HK,'1'):sessionStorage.removeItem(HK)}catch(e){}try{M.onhold&&M.onhold(v)}catch(e){}try{M.heldUI&&M.heldUI()}catch(e){}};M.hold=hold;
M.guard=({ctx,mus,run,pref,halted,mute})=>{if(/[?&]back=0\b/.test(location.search))return;
  try{M.held=sessionStorage.getItem(HK)=='1'}catch(e){}
  const WAIT=[1,2,4,8,15,30],now=()=>performance.now()/1000;let ran=false,n=0,at=0,ok=0,force=false,A0=null;M.onhold=mute;
  /* until when each kind of request is not made again: auto = by itself, back = the return, the others = the player's own. HOLDS: which recent requests make it wait */const until={auto:0,back:0,touch:0,key:0,sfx:0,setting:0},SPAN={auto:.6,back:1.5,touch:.6,key:.6,sfx:.6,setting:.6},own=['touch','key','sfx','setting'],HOLDS={auto:['auto','back',...own],back:['auto','back',...own],touch:own,key:own,sfx:own,setting:['setting']};
  const taken=()=>{const A=ctx(),S=navigator.audioSession;return!!A&&A.state=='interrupted'||!!S&&S.state=='interrupted'};
  const quietM=()=>{const m=mus(),el=m.el;return!!(pref.bgm&&!M.held&&m.ok&&el&&el.paused&&!m.rest&&el.getAttribute('src'))},quietA=()=>ctx().state!='running'&&(pref.bgm&&!M.held||pref.sfx);
  const need=()=>{const A=ctx();if(!A||halted()||document.hidden||A.state=='closed')return false;if(A.state=='running')ran=true;return quietA()||quietM()};
  /* SND asks these two: is the coming back looked after here, and must the music wait for now */
  M.mine=()=>true;M.wait=()=>!force&&taken();M.taken=taken;
  M.asks=[];
  M.ask=why=>{const t=now(),kind=why=='return'?'back':why;
    if(!need()||kind=='sfx'&&!quietA()||taken()&&(kind=='auto'||kind=='back'||kind=='key')||kind=='auto'&&!ran||HOLDS[kind].some(k=>t<until[k]))return false;
    until[kind]=t+SPAN[kind];at=0;M.asks.push(why);const A=ctx();force=true;
    try{if(A.state!='running'){const p=A.resume();p&&p.then&&p.then(()=>{if(document.hidden&&A.state=='running')A.suspend()},()=>{})}if(kind!='sfx'&&quietM())run(true)}finally{force=false}return true};
  const changed=()=>{if(!taken()&&need()&&ran){n=0;at=now()+.3}};
  setInterval(()=>{const A=ctx(),t=now();if(A&&A!==A0){A0=A;A.addEventListener('statechange',changed)}
    if(!need()){at=0;if(!ok)ok=t;if(t-ok>10)n=0;return}ok=0;if(taken()||!ran){at=0;return}if(at?t<at:n>=WAIT.length)return;if(!at){at=t+WAIT[n];return}n++;M.ask('auto')},250);
  try{navigator.audioSession&&navigator.audioSession.addEventListener('statechange',changed)}catch(e){}
  const on=(e,q)=>!!(e.target&&e.target.closest&&e.target.closest(q)),BTN='#bgmBtn,#sfxBtn',TEXT='input,textarea,select,[contenteditable]';
  addEventListener('pointerup',e=>{if(!on(e,BTN)&&!(taken()&&on(e,TEXT))&&M.ask('touch'))n=0},{passive:true,capture:true});
  addEventListener('keydown',e=>{if(!e.repeat&&!e.isComposing&&!on(e,BTN)&&!on(e,TEXT)&&M.ask('key'))n=0},{passive:true,capture:true});
  addEventListener('focus',()=>{if(M.ask('return'))n=0});
  /* a new absence, a new return */document.addEventListener('visibilitychange',()=>{if(document.hidden)until.back=until.auto=0},true);
  try{const S=navigator.mediaSession,off=()=>{hold(true);run(false);for(const k of own)until[k]=0};if(S){S.setActionHandler('pause',off);S.setActionHandler('play',()=>{hold(false);M.ask('setting')});S.setActionHandler('stop',off)}}catch(e){}};
const K='af-lgm';
M.keep=el=>{try{sessionStorage.setItem(K,JSON.stringify([el.ended?0:el.currentTime,Date.now()]))}catch(e){}};
M.back=()=>{try{const[t,d]=JSON.parse(sessionStorage.getItem(K)||'[0,0]');sessionStorage.removeItem(K);return Date.now()-d<20000?t:0}catch(e){return 0}};
window.PACK1=M;
})();
