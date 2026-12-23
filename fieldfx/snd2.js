/* 손맛 온라인 · 소리 다듬기 (fieldfx/snd2.js, B-095, b569 운영자 청취 승인, 기본 켜짐)
   index.html의 SND가 이 설정을 읽습니다. 전투 판정·데미지·저장·서버는 건드리지 않습니다.
   끄기: ?snd=0 (예전 소리 그대로). 글자를 골라서 일부만 켜기: ?snd=vndma
     v  배경음악·전투음·환경음·UI음을 따로 조절 (SND.setVol, 조절 창은 UI 개편 때). 울림도 함께 줄어듦
     n  너무 작은 소리를 키우고, 마지막에 상한을 두어 찌그러짐을 막음
     d  몬스터의 활·마법·내려찍기는 멀수록 작게, 13칸 밖은 안 들림. 스킬·활이 한꺼번에 겹치면 줄임
     m  지역을 오갈 때 음악을 이어서 재생하고, 경계에서는 1.5초 머문 뒤에 바꿈
     a  실제 녹음으로 만든 성취음 7개 (audio/ach/). 파일을 못 불러오면 예전 소리. 버프 시작과 줍기는 예전 소리 그대로 */
(function(){'use strict';
const KEYS='vndma',S={KEYS};
S.set=v=>{v=v==='1'?KEYS:String(v||'');for(const k of KEYS)S[k]=v.includes(k)?1:0;S.any=[...KEYS].some(k=>S[k])?1:0};
S.set((/[?&]snd=([a-z0-9]+)/.exec(location.search)||[])[1]||'1');
/* which slider a sound belongs to; everything not listed is UI */
const CAT={};for(const n of'swing hit bow spFireCast spFireHit spFarrow spCharge spThunder spHeal zap fire thunder boom spin die miss clang hurt dead mobA'.split(' '))CAT[n]='fx';for(const n of['step','door'])CAT[n]='amb';
S.cat=n=>CAT[n]||'ui';
/* loudness steps in dB, from the b564 measurements. Hits, deaths, spells and the first class change are approved and stay as they are */
const DB={swing:7,miss:7,step:12,spin:8,zap:5,door:9,click:4,open:4,equip:4,coin:2,buy:4,potion:1,enhOk:3,pick:1,enhFail:5,enhBreak:5};
S.gain=(n,own)=>S.n&&DB[n]&&!own?Math.pow(10,DB[n]/20):1;
/* [window s, how many inside it]; the second and third are quieter. Hits and deaths keep their own limits in SND */
const LIM={bow:[.07,2],zap:[.07,2],spin:[.1,2],boom:[.1,2],spThunder:[.09,2],spFireHit:[.09,2],spFarrow:[.05,3],spCharge:[.1,2],coin:[.06,1],pick:[.12,1],buffOn:[.15,1],dropRare:[.8,1],lvlUp:[.8,1],mob:[.12,2]},ST={};
/* 0 = do not play, otherwise a factor. key: the sound's name, or 'mob' for every monster shot together so they never mute the player's own */
S.gate=(key,t)=>{const L=LIM[key];if(!L)return 1;const s=ST[key]||(ST[key]={t:-9,n:0});if(t-s.t>L[0]||t<s.t){s.t=t;s.n=0}return++s.n>L[1]?0:[1,.6,.4][s.n-1]};
S.FAR=13;S.dist=d=>d>S.FAR?0:1/(1+Math.max(0,d-2)*.14)*Math.min(1,(S.FAR-d)/3+.15);
/* end of the chain: a little headroom, then a fast limiter (its built-in make-up gain is taken back by `post`) */
S.out=(A,comp)=>{const l=A.createDynamicsCompressor(),post=A.createGain();l.threshold.value=-2;l.knee.value=0;l.ratio.value=20;l.attack.value=.001;l.release.value=.08;
  post.gain.value=Math.pow(10,-1.14/20);comp.connect(l);l.connect(post);post.connect(A.destination)};
S.NEW={enhOk:'enh_ok.wav',enhFail:'enh_fail.wav',enhBreak:'enh_break.wav',dropRare:'drop_rare.wav',lvlUp:'level_up.mp3',jobK:'job1_complete.mp3',jobE:'job1_complete.mp3',jobM:'job1_complete.mp3',cls2:'job2_complete.mp3'};
window.SND2=S;
})();
