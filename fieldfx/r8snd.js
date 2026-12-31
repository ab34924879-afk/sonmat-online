/* 손맛 온라인 · 서리 화살 명중, 투지의 물약 두 단계, 캐릭터가 쓰러지는 소리, 치유·버프·단축칸·슬라임·유령 (fieldfx/r8snd.js, B-095, 빌드 717·719·721·724·727)
   음원: audio/r8, audio/r9 (외부 녹음과 AI 생성 없이 프로그램으로 합성, 팔마리온 사운드 GPT).
   R9(audio/r9, ?r9=0 이면 예전 소리): 지팡이 타격의 나무 마찰, 유령 피격의 기류, 서리 화살 시전. 타격음 본체와 0.2초 제한은 그대로입니다.
   R10(audio/r10, ?r10=0 이면 예전 소리): 캐릭터가 쓰러질 때.
   R11(audio/r11, ?r11=0): 치유가 닿을 때, 일반 버프, 끌어당기기, 단축칸 등록. R12(audio/r12, ?r12=0): 슬라임이 맞을 때 보조음, 유령과 불정령이 사라질 때.
   R16(audio/r16, ?r16=0): 레벨업 소리 파일을 못 받았을 때만 나는 소리.
   R17(audio/r17, ?r17=0): 스킬을 저절로 배우거나 살 때(crest), 스킬북으로 배울 때(leaf). 졸업, 버프, 전직은 그대로입니다.
   R18(audio/r18, ?r18=0): 강화 성공·실패·증발 소리 파일을 못 받았을 때만 나는 소리.
   소리만 고릅니다. 부르는 쪽이 r8 표시로 어떤 소리인지 말하고, 표시가 없는 벼락·화염·몬스터 마법·다른 물약은 그대로입니다.
   파일을 못 받으면 같은 묶음의 다른 파일, 그다음 비슷한 녹음, 그다음 짧은 바람 소리이고 예전의 올라가는 전자음은 나지 않습니다. ?r8=0 이면 예전 소리. fieldfx/newsnd.js 뒤에 불러옵니다. */
(function(){'use strict';
const Y=window.SYNSND;if(!Y)return;const off=n=>new RegExp('[?&]r'+n+'=0').test(location.search),ON8=!off(8),ON9=!off(9),ON10=!off(10),ON11=!off(11),ON12=!off(12),ON16=!off(16),ON17=!off(17),ON18=!off(18);if(!(ON8||ON9||ON10||ON11||ON12||ON16||ON17||ON18))return;
const f=(k,i)=>K[k][8]?K[k][8]+'/'+k+'_'+i+'_'+K[k][8]:k=='fall'?'r10/fall_'+i+'_r10':K[k][7]?'r9/'+K[k][7]+'_'+i+'_r9':'r8/'+k+'_'+i+'_r8',dB=x=>Math.pow(10,x/20);
/* measured in the game chain: the frost as loud as the sound it replaces
   (the frost's cast sits between its old recording, 15 dB louder, and the frost that follows)
   [gain in dB, spread of pitch, stand-in, its gain, last-resort gust: seconds, Hz, level] */
const K={frost:[-2.7,.03,'syn/sp_frost_1',1.1,.12,1500,.14],sip:[0,.02,'pick/potion_c1',1.12,.1,500,.12],boost:[0,.02,'',0,.2,420,.1]};
if(!ON8)for(const k in K)delete K[k];
if(ON9)Object.assign(K,{wood:[0,.03,'',0,.05,900,.05,'staffwood'],air:[0,.03,'',0,.16,700,.05,'spiritair'],fcast:[9,.03,'sp_charge',.35,.18,900,.1,'frostcast']});
/* the hero falls: body, gear and ground, no voice; the cry of the blow (hurt) before it is untouched. +6 dB: at 0 it was 12 dB under that cry */
if(ON10)K.fall=[6,.02,'pick/player_hit_r1_1',.4,.3,260,.2];
/* levels measured in the game chain against the tones they replace: what a healed body, a plain buff, 끌어당기기 and a shortcut slot sound like; a struck slime's wet film, and spirits (veil) and flame spirits (cinder) as they are gone */
if(ON11)Object.assign(K,{renew:[0,.03,'',0,.18,700,.06,'','r11'],mantle:[3,.02,'',0,.25,600,.12,'','r11'],oath:[3,.02,'',0,.25,420,.14,'','r11'],bind:[1.5,.02,'',0,.05,700,.08,'','r11']});
if(ON12)Object.assign(K,{gel:[0,.04,'',0,.07,420,.06,'','r12'],veil:[10,.03,'',0,.6,700,.09,'','r12'],cinder:[9,.03,'',0,.6,500,.12,'','r12']});
/* a skill learned: one take each, as loud as the notes they replace (the last number: how many takes there are) */
if(ON17)Object.assign(K,{crest:[2,0,'',0,.45,620,.95,'','r17',1],leaf:[0,0,'',0,.5,520,.95,'','r17',1]});
const TK=k=>K[k][9]?[1]:[1,2,3];
let rt=-9;const last={},files=Y.files,wire=Y.wire;
const go=(k,c)=>{const[g,s,b,bv,d,hz,v]=K[k],n=TK(k).filter(i=>i!==last[k]);if(Math.random()<.5)n.reverse();if(last[k])n.push(last[k]);
  for(const i of n)if(c.smp(f(k,i),{rate:c.rnd(1-s,1+s),v:dB(g)})){last[k]=i;return}
  if(b&&c.smp(b,{v:bv}))return;if(c.noise)c.noise(d,{ft:'bandpass',f:hz,q:.8,v,a:.012})};
const RISE='r16/rise_1_r16';
/* an enhancement whose approved sound (audio/ach) could not be had: [file, dB, gust: seconds, from Hz, to Hz, level] */
const ENH={enhOk:['r18/forge_1_r18',2,.4,900,1900,.8],enhFail:['r18/dull_1_r18',-4.5,.25,420,240,.85],enhBreak:['r18/shard_1_r18',-1,.5,1500,380,.5]};
Y.files=()=>[...files(),...(ON16?[RISE]:[]),...(ON18?Object.values(ENH).map(e=>e[0]):[]),...Object.keys(K).flatMap(k=>TK(k).map(i=>f(k,i)))];
Y.wire=(FX,c)=>{wire(FX,c);const zap=FX.zap,potion=FX.potion,cast=FX.spCharge;
  /* a healing wave reaches several bodies at once: one sound for the cast */
  const mark=(n,k,g)=>{if(!K[k])return;const old=FX[n];FX[n]=o=>{if(!(o&&o.r8==k))return old(o);if(g){const t=c.now();if(t>=rt&&t-rt<g)return;rt=t}go(k,c)}};
  /* a level gained while its approved sound (audio/ach) could not be had: this one, or a short gust, never the old electronic notes. A file that comes late does not sound again */
  if(ON16&&window.SND2&&SND2.a)FX.lvlUp=()=>{if(c.smp(SND2.NEW.lvlUp)||c.smp(RISE,{v:dB(2)}))return;if(c.noise)c.noise(.5,{ft:'bandpass',f:640,to:1520,q:.68,v:.72,a:.1})};
  if(ON18&&window.SND2&&SND2.a)for(const n in ENH){const[file,g,d,hz,to,v]=ENH[n];FX[n]=()=>{if(c.smp(SND2.NEW[n])||c.smp(file,{v:dB(g)}))return;if(c.noise)c.noise(d,{ft:'bandpass',f:hz,to,q:.8,v,a:.01})}}
  if(K.fall)FX.dead=()=>go('fall',c);
  FX.spCharge=o=>{if(o&&o.r8=='fcast'&&K.fcast)go('fcast',c);else cast(o)};
  FX.zap=o=>{const k=o&&!o.mob&&o.r8;if(k&&K[k])go(k,c);else zap(o)};
  FX.potion=o=>{if(o&&o.r8=='sip'&&K.sip)go('sip',c);else potion(o)};
  mark('potion','renew',.08);mark('buffOn','mantle');mark('buffOn','oath');mark('equip','bind');mark('lvl','crest');mark('cls','leaf')};
window.R8SND={K,also:(k,c)=>{if(!K[k])return false;go(k,c);return true}};
})();
