/* 손맛 온라인 · 사운드 1차 묶음, 시험용 (fieldfx/pack1.js, B-095). 운영자와 ChatGPT의 재검수 전에는 main에 넣지 않습니다.
   음원은 ChatGPT가 만든 audio/pack1/ 7개(원본 그대로)이고, 여기서는 언제 얼마나 크게 낼지만 정합니다. 판정·데미지·공격 간격·저장·서버는 건드리지 않습니다.
   끄기: ?pk1=0 전부, ?pk1=m 로그인 음악만 켬, ?pk1=s 몬스터 소리만 켬, ?pk1=l 전부 켜고 몬스터 소리를 지금 소리만큼 키움(비교용). 끄거나 파일이 없으면 예전 소리가 그대로 납니다.
     공격음  벌레와 전갈은 때리기 직전의 준비 동작이 보일 때 한 번, 궁수의 화살과 전갈의 독침은 떠나는 순간 한 번
     명중음  실제로 체력이 깎이는 순간에만 한 번(hurt). 회피하거나 빗나가면 나지 않고, 독 지속 피해는 hurt를 거치지 않아 나지 않음 */
(function(){'use strict';
const q=(/[?&]pk1=([a-z0-9]+)/.exec(location.search)||[])[1]||'1';
const T={bandit:['bow_release','arrow_hit'],sworm:['worm_attack','worm_hit'],scorp:['scorpion_attack','scorpion_hit']};
/* how long before the blow the attack is heard (s): the raise that fieldfx/feel2.js draws is on screen by then */
const LEAD={sworm:.21,scorp:.195};
const M={on:q=='1'||/[sl]/.test(q),up:q.includes('l'),login:q=='1'||/[ml]/.test(q),vol:.6,T,LEAD};
M.files=()=>M.on?Object.values(T).flat().map(n=>'pack1/'+n):[];
/* one attack sound per blow: `cue` says yes once while a blow is being raised (own: a special move, which counts by itself), `cued` tells the blow itself that it was already heard */
M.cue=(m,left,time,own)=>{const L=LEAD[m.type];if(!M.on||!L||left>L||!own&&time-m._pk<.5)return false;m._pk=time;return true};
M.cued=(m,time)=>{const r=time-m._pk<.6;m._pk=null;return r};
/* ?pk1=l, for comparing only: steps in dB that bring the files near the loudness of the sounds now in the game (the guide's .6 leaves them 19 to 27 dB below).
   Aimed at the band a phone speaker plays; the two low thuds stop earlier so that they do not distort */
const UP={bow_release:17.5,arrow_hit:10.5,worm_attack:20,worm_hit:12,scorpion_attack:25.5,scorpion_hit:19.5},vol=n=>M.vol*(M.up?Math.pow(10,UP[n]/20):1);
let an=0,at=-9,ht=-9,hn=0;
/* a crowd that keeps swinging gets softer, and an attack gives way to a blow the player has just taken. Distance, side and
   the two-at-once limit come from SND */
M.attack=(o,{smp,now,rnd})=>{const f=M.on&&o&&o.mob&&T[o.mob.type];if(!f)return false;const t=now(),n=an*Math.exp((at-t)/1.5)+1;
  if(!smp('pack1/'+f[0],{rate:rnd(.97,1.03),v:vol(f[0])*Math.max(.45,1/(1+.18*Math.max(0,n-2)))*(t-ht<.06?.6:1)}))return false;an=n;at=t;return true};
/* blows landing within 60 ms: the second and third are quieter, more are left out */
M.hit=(o,{smp,now,rnd})=>{const f=M.on&&o&&T[o.by];if(!f)return false;const t=now(),n=t-ht>.06?0:hn;if(n>2)return true;
  if(!smp('pack1/'+f[1],{rate:rnd(.97,1.03),v:vol(f[1])*[1,.5,.35][n]}))return false;if(!n)ht=t;hn=n+1;return true};
/* music (settings under test, from the review of 12-24). v: login music at 50% of the file after the music (.5) and master (.8) levels;
   tv: the village tracks at 56% of what the game plays now; fin / fout: the login music in and out; go: when the world is asked for after the
   start button (s), before the fade is over so that entering waits as little as possible; rest: pause before the song starts again (ms).
   The page loads again between signing in, choosing a character and the world, so the place in the song is carried over */
M.MUS={src:'pack1/login.mp3',v:1.25,fin:.8,fout:.4,go:.1,rest:2000,tv:.56,town:['town','harbor','ember']};
/* the hero's cry when struck, -3 dB while the new monster sounds are on */
M.vo=.708;
const K='af-lgm';
M.keep=el=>{try{sessionStorage.setItem(K,JSON.stringify([el.ended?0:el.currentTime,Date.now()]))}catch(e){}};
M.back=()=>{try{const[t,d]=JSON.parse(sessionStorage.getItem(K)||'[0,0]');sessionStorage.removeItem(K);return Date.now()-d<20000?t:0}catch(e){return 0}};
window.PACK1=M;
})();
