/* 659: 비교 음원 선택 URL 무시. 아래 과거 옵션은 제작 이력입니다. */
/* 통합 시험판 기본값은 SOUND-QA.md 참고. 아래 시험 옵션 설명은 초기 제작 이력. */
/* 손맛 온라인 · 신규 무기 효과음 시험과 수정 거수 보스의 소리 (fieldfx/nwsnd.js, B-095, 시험 브랜치만)
   음원: ChatGPT가 만든 02-weapons 10개를 원본 그대로 audio/sonmat_new/weapons/에 따로 둠 (이용 조건 최종 확인 전, 정식 배포 금지).
   ?nw=1 신규 무기 소리 10개 / ?nw=2 같은데 장검 휘두르는 소리만 기존 네 가지 / 없으면 기존 소리. 실행 중에는 NWSND.set(0~6)으로 바꿔 듣는다.
   ?nw=3 은 2차 검수에서 정한 조합: 단검과 세검은 공격음과 명중음 모두 신규, 장검, 활, 지팡이는 기존 공격음에 신규 명중음, 양손검은 모두 기존.
   ?nw=4 는 위 조합에 R2 검수(12-25)에서 유지가 승인된 지팡이 공격음과 양손검 명중음을 더함(CC0 원본, audio/sonmat_new/weapons_r2/). 세 가지씩이고 같은 것이 이어서 나지 않음.
   ?nw=5 는 여기에 보류된 활 공격음 R2까지 더한 비교용. 활은 기존 공격음을 씀.
   ?nw=6 은 ?nw=4 에 활 공격음 R3(실제 활 녹음, audio/sonmat_new/weapons_r3/)를 더한 시험.
   망령, 정령 타격음은 출처가 확인된 CC0 녹음으로 만든 audio/sonmat_new/monsters/spirit_hit1~3 (2차 검수 승인). ?sp=0 이면 기존 hit_spirit1~3.
   ?ns=1 이면 스킬과 마법 10가지도 신규 음원(03-skills, audio/sonmat_new/skills/)으로 바꿔 듣는다. 기본은 기존 소리.
   ?ns=2 는 그 가운데 화염구 시전, 화염구 명중, 연속 사격만 R2(CC0 원본, audio/sonmat_new/skills_r2/)로 바꾼 것. 나머지 7개는 ?ns=1 과 같음. 실행 중에는 NWSND.skillOn = 0, 1, 2, 3, 4.
   ?ns=3 은 ?ns=2 에서 화염구 명중만 R3(음역을 다시 맞춘 새 파일, audio/sonmat_new/skills_r3/)로 바꾼 것. 시전 0.85, 연속 사격 0.77, 활 R3 1.15 는 12-26 검수에서 채택돼 고정.
   ?ns=4 는 ?ns=3 에서 화염구 명중만 R4(원본에서 피크 제한 없이 다시 만든 파일, audio/sonmat_new/skills_r4/)로 바꾼 것.
   ?sb=1 이면 방패치기가 맞는 순간의 쿵 소리(합성음)만 R1 세 가지(CC0 원본, audio/sonmat_new/shield_r1/)로 바꿔 듣는다. 휘두르는 소리, 몸에 맞는 소리, 방패 막기는 기존 그대로. 실행 중에는 NWSND.shieldOn = 0, 1.
   ?ph=1 이면 캐릭터가 맞을 때의 합성 충격음만 R1 세 가지(CC0 녹음, audio/sonmat_new/player_hit_r1/)로 바꿔 듣는다. 남녀 목소리와 명중음 2안(전갈, 벌레, 화살)은 그대로. 실행 중에는 NWSND.hurtOn = 0, 1.
   ?bf=1 이면 강화 주문의 합성음(레벨업 소리와 같은 소리)만 R1 세 가지(CC0 녹음, audio/sonmat_new/buff_r1/)로 바꿔 듣는다. 여명의 가호, 별빛 각성, 2차 전직의 강화 주문. 실행 중에는 NWSND.buffOn = 0, 1, 2.
   ?bf=2 는 그 가운데 여명의 가호와 별빛 각성만 R2(audio/sonmat_new/buff_r2/)로 바꾼 것. 2차 전직의 강화 주문은 채택된 R1 0.66 그대로.
   ?ms=1 이면 회색 늑대, 오크, 돌 골렘, 숲거미 네 종류만 후보 음원(audio/sonmat_new/mon_r1/, 이용 조건 최종 확인 전)으로 바꿔 듣는다. 늑대와 오크는 공격, 반응 목소리, 사망. 골렘은 공격만. 숲거미는 공격, 껍데기 맞는 소리, 사망. 무기 소리와 몸에 맞는 소리는 그대로. 실행 중에는 NWSND.monOn = 0, 1.
   ?ms=2 는 그 네 종류의 2차 파일(audio/sonmat_new/mon_r2/). 공격은 종류마다 세 가지가 같은 파일이 이어지지 않게 섞여 나온다. 늑대와 오크의 반응 목소리는 채택된 1차 그대로. 
   ?ms=3 은 ?ms=2 에서 오크 사망만 R3(orc_fall_r3, 저음 보강)로 바꾼 것. 
   ?ms=4 는 ?ms=3 에서 회색 늑대의 공격 세 가지와 사망만 R3(beast_r3_, beast_fall_r3, CC0 녹음)로 바꾼 것. 실행 중에는 NWSND.monOn = 0, 1, 2, 3, 4, 5.
   ?ms=5 는 ?ms=4 에서 회색 늑대와 오크의 피격 반응만 R2(beast_hurt_r2, orc_hurt_r2, CC0 녹음)로 바꾼 것.
   ?fs=a, ?fs=b 이면 내 발소리만 지면에 따라 네 가지(풀, 모래, 눈, 돌) 후보 음원 A 또는 B(audio/sonmat_new/steps_ab1/, 이용 조건 최종 확인 전)로 바꿔 듣는다. 흙, 나무판, 용암 지대처럼 정하지 않은 지면은 기존 발소리. 실행 중에는 NWSND.stepOn = 0, 'a', 'b', 'c'.
   ?fs=c 는 지면마다 C 세 가지(CC0 녹음, audio/sonmat_new/steps_c1/, 돌은 stone_equip_c/). 같은 파일이 이어지지 않는다.
   ?eq=c 이면 장비를 실제로 착용했을 때의 소리만 C(같은 폴더)로 바꿔 듣는다. 단축키, 창고, 버튼은 기존 소리. 실행 중에는 NWSND.equipOn = 0, 1.
   ?co=c 이면 바닥의 금화를 주웠을 때의 소리만, ?po=c 이면 물약을 실제로 마셨을 때의 소리만 C 세 가지(CC0 녹음, audio/sonmat_new/coin_potion_c/)로 바꿔 듣는다. 판매, 창고, 물약 줍기, 회복 주문은 기존 소리.
   ?co=r 이면 금화를 R1 세 가지(프로그래밍으로 계산한 수학적 합성, 외부 샘플 없음, 0.46으로 채택 12-26, audio/sonmat_new/coin_r1/)로 바꿔 듣는다. 실행 중에는 NWSND.coinOn = 0, 1, 2, NWSND.sipOn = 0, 1.
   ?dv=a, ?dv=b 이면 캐릭터가 쓰러질 때 그 캐릭터의 피격 목소리와 같은 사람의 목소리(CC0 녹음, audio/sonmat_new/hero_dead_r1/)를 낸다. a 는 짧게 끝나고 b 는 숨이 빠진다. 마지막 한 방의 피격 목소리는 겹치지 않게 빠진다.
   b 는 12-26 채택. 목소리가 나면 기존 쓰러짐 소리(합성음 화음)는 나지 않고, ?dt=1 을 더하면 비교용으로 함께 난다. 파일을 못 받았으면 기존 피격 목소리와 화음이 난다. 실행 중에는 NWSND.fallOn = 0, 'a', 'b', NWSND.fallTone = 0, 1.
   ?bs=0 이면 수정 거수의 소리를 고치기 전으로 되돌린다.
   소리만 고릅니다. 판정, 피해, 공격 속도, 저장, 서버는 건드리지 않습니다. 파일을 못 받았으면 기존 소리가 납니다. */
(function(){'use strict';
// Branch defaults. Explicit per-feature overrides still work, including zero.
const params=new URLSearchParams();
const defaults={nw:6,ns:4,sb:1,ph:1,bf:2,ms:5,fs:'c',eq:'c',po:'c',co:'r',dv:'b'};
const standard=![...Object.keys(defaults)].some(k=>params.has(k));
for(const [k,v] of Object.entries(defaults))if(!params.has(k))params.set(k,v);
const search='?'+params.toString();
const q=(k,d)=>(new RegExp('[?&]'+k+'=([0-6])(?![0-9])').exec(search)||[0,d])[1],DIR='sonmat_new/weapons/';
/* 659-r3: 별도 승인 전에는 AI로 만든 소리(weapons/, skills/)를 부르지도 받지도 않는다. 그 자리에는 원래 게임의 소리가 난다. rights/ai-hold.csv */
const AI_HOLD=true;
const N={mode:+q('nw',0),ask:/[?&]nw=/.test(search),boss:q('bs','1')!='0',spirit:q('sp','1')!='0'};
/* one new file per weapon, so the four sword blows keep their own pitch and level: [file, rate, gain]. Gains come from measuring each file against
   the sound it stands in for, not from one number for all. A two-handed sword has no new file and keeps its own sounds */
/* the swings each choice leaves to the sounds in use */
const KEEP={2:['sword'],3:['sword','staff','bow'],4:['sword','bow'],5:['sword'],6:['sword']},old=k=>!N.mode||(KEEP[N.mode]||[]).includes(k);
const SW={side:['sword',1,.95],back:['sword',1.1,.78],over:['sword',.88,1.08],thrust:['sword',1.22,.7],dagger:['dagger',1,.38],rapier:['rapier',1,.43],staff:['staff',1,1]},BOW=4,GH='sonmat_new/monsters/spirit_hit',HV=.75;
/* the weapon's part of a landed blow. What was struck is still told by the body sample (hit_flesh, hit_hard ...): the new file takes the place of the old
   synthesised weapon part, never on top of it. In a phone speaker's band each sits about 8 dB under the body sample, and adds 0.3 to 2 dB to the blow */
const HIT={sword:1.6,dagger:2.5,rapier:3.2,bow:1.8,staff:2};
/* the quiet run-up in the file (s) that is skipped, so that the blow is heard at the moment of the blow, as with the sounds in use */
const OFF={sword:.034,dagger:.0174,rapier:.0146,staff:.0159,bow:.019},BOFF=.0435;
/* R2: three takes each; the take just heard is never the next one. The two-handed take is weight only: the body sample (flesh, stone, bone ...) sounds as before, and the take
   stands where the synthesised thump was */
const R2={staff:['weapons_r2/staff_attack_r2_',.42],bow:['weapons_r2/bow_attack_r2_',1.15],two:['weapons_r2/two_hit_r2_',.75],bow3:['weapons_r3/bow_attack_r3_',1.15],rapid:['skills_r2/skill_rapid_r2_',.77],bash:['shield_r1/shield_hit_r1_',.6],hurt:['player_hit_r1/player_hit_r1_',.85]},LAST={},RD='sonmat_new/',on2=()=>N.mode>=4;
const take=(k,spread,{smp,rnd},fv=1)=>{const l=LAST[k]||0,i=l?1+(l+Math.floor(Math.random()*2))%3:1+Math.floor(Math.random()*3);if(!smp(RD+R2[k][0]+i,{rate:rnd(1-spread,1+spread),v:R2[k][1]*fv}))return false;LAST[k]=i;return true};
N.R2=R2;N.G={SW,HIT,BOW,OFF,BOFF};
N.files=()=>[...(N.spirit?[1,2,3].map(i=>GH+i):[]),...(N.ask?Object.entries(R2).filter(e=>e[0]!='rapid'&&e[0]!='bash'&&e[0]!='hurt').map(e=>e[1]).flatMap(a=>[1,2,3].map(i=>RD+a[0]+i)):[]),...(N.ask?['bow','dagger','rapier','staff','sword'].flatMap(k=>[DIR+k+'_attack',DIR+k+'_hit']):[])];
N.set=m=>{N.mode=m;return m};
N.swing=(w,{smp,rnd})=>{const k=w||'side',s=SW[k];if(!s||old(s[0]))return false;if(k=='staff'&&on2())return take('staff',.03,{smp,rnd});if(AI_HOLD)return false;return smp(DIR+s[0]+'_attack',{rate:s[1]*rnd(.96,1.05),v:s[2]})};
N.shoot=({smp,rnd})=>N.mode==6?take('bow3',.03,{smp,rnd}):N.mode==5?take('bow',.03,{smp,rnd}):!old('bow')&&smp(DIR+'bow_attack',{rate:rnd(.97,1.04),v:BOW,off:BOFF});
/* o: the hit as the game tells it. Spells, monsters and duels have no weapon part here */
N.kind=o=>!N.mode||o.sp||!o.w?'':o.w=='sword'?(o.wp=='two'?on2()?'two':'':o.wp||'sword'):o.w;
N.hit=(o,fv,{smp,rnd})=>{const k=N.kind(o);if(k=='two')return take('two',.03,{smp,rnd},fv);return !AI_HOLD&&k in HIT&&smp(DIR+k+'_hit',{rate:rnd(.96,1.05),v:HIT[k]*fv,off:OFF[k]})};
/* the crystal beast is stone, not flesh */
N.vo=(VO)=>{if(N.boss&&VO.sboss)VO.sboss=['crystal',0]};
N.body=o=>N.boss&&!o.type&&o.mob&&o.mob.type=='sboss'?'sboss':o.type;
/* the sample of the body: the candidate for spirits, once it is loaded */
N.sample=(n,SB)=>{const c=N.spirit&&/^hit_spirit/.test(n)?GH+n.slice(-1):'';return c&&SB[c]?c:n};
/* its weight: a second, lower stone right behind the first. On a blow it counts as one of the three hit samples a moment may hold; the death crumbles a little longer.
   A slam has no type and stays one stone */
N.heavy=(o,w,{smp,rnd,n})=>{if(!N.boss||o.type!='sboss')return false;
  if(w=='die')return smp(n,{rate:.66*rnd(.97,1.03),v:.8,d:.16});
  const k='hit_hard'+(+n.slice(-1)%3+1);return smp(k,{rate:.66*rnd(.96,1.04),v:HV,d:.018})};
/* the maker's ten skill and spell sounds, under test. Each stands in for the one sound the game plays at that moment, so the two are never heard together.
   Fire has sounds of its own in the game; the others are told apart by `ns`, which the skill names when it plays: the same old sound is shared by skills that have no new one.
   [file, gain, spread of pitch, quiet run-up that is skipped (s)]. The gains come from measuring each file against
   the sound it stands in for (the files are 7 to 22 dB quieter), with the true peak kept at or under -2 dB. nv: the waves of the thunder rain after the first step back */
const SK={cast:['sp_fire_cast',5.2,0,.0585],fhit:['sp_fire_hit',4.2,.04,.0298],farrow:['sp_farrow',5,.06,.0504],charge:['sp_charge',8,0],thunder:['sp_thunder',7.2,.05],heal:['sp_heal',10,0,.0209],spring:['sp_spring',8,0],frost:['sp_frost',1.1,.03,.0109],strike:['skill_strike',1.9,.04,.0263],rapid:['skill_rapid',7,.04,.0241]},
  OWN={spFireCast:'cast',spFireHit:'fhit',spFarrow:'farrow',spHeal:'heal'},SD='sonmat_new/skills/';
N.SK=SK;N.skillOn=+(/[?&]ns=([1234])(?!\d)/.exec(search)||[0,0])[1];N.skillAsk=!!N.skillOn;
/* the three made again (?ns=2), at the gains of the sounds they stand in for, then lowered where the game measured too much: the hit from .95 (4.8 LU over in a phone's band), the volley from .80 (three together 1.1 LU over); the volley has three takes and never the same one twice running */
const SK2={cast:['sp_fire_cast_r2',.85,0],fhit:['sp_fire_hit_r2',.66,.04]},SD2='sonmat_new/skills_r2/';N.SK2=SK2;
/* the fire hit once more (?ns=3): the R2 take with its bands set again, 40-300 Hz +2 dB, 300 Hz-4 kHz -4 dB, the top as it was; at the gain of the old sound */
const SK3={fhit:['sp_fire_hit_r3',.95,.04,'sonmat_new/skills_r3/']};N.SK3=SK3;
/* and made anew from the source with nothing clipped (?ns=4): only the gain is ours */
const SK4={fhit:['sp_fire_hit_r4',1.05,.04,'sonmat_new/skills_r4/']};N.SK4=SK4;{const f=N.files;N.files=()=>[...f(),...(N.skillAsk?[...Object.values(SK).map(a=>SD+a[0]),...Object.values(SK2).map(a=>SD2+a[0]),...[...Object.values(SK3),...Object.values(SK4)].map(a=>a[3]+a[0]),...[1,2,3].map(i=>RD+R2.rapid[0]+i)]:[])]}
/* the shield's blow, under test (?sb=1): stands where the synthesised thump of the bash was, by the name the bash gives it. The strike and the rest that share the thump keep it */
N.shieldOn=/[?&]sb=1(?!\d)/.test(search)?1:0;{const f=N.files,on=N.shieldOn;N.files=()=>[...f(),...(on?[1,2,3].map(i=>RD+R2.bash[0]+i):[])]}
/* the hero struck, under test (?ph=1): stands where the synthesised thud was, softened by a crowd as that was (fv). The voice, and the blows that have a sound of their own, are not touched */
N.hurtOn=/[?&]ph=1(?!\d)/.test(search)?1:0;{const f=N.files,on=N.hurtOn;N.files=()=>[...f(),...(on?[1,2,3].map(i=>RD+R2.hurt[0]+i):[])]}
N.hurt=(fv,{smp,rnd})=>!!N.hurtOn&&take('hurt',.03,{smp,rnd},fv);
/* the strengthening spells, under test (?bf=1): one take for each kind of spell, by the name the spell gives. The knight's oath shares the old sound but is no such spell and keeps it. [file, gain] */
const BF={dawn:['buff_on_r1_1',.53],buff:['buff_on_r1_2',.66],star:['buff_on_r1_3',.57]},BD='sonmat_new/buff_r1/',BF2={dawn:['buff_on_r2_1',.53],star:['buff_on_r2_3',.57]},BD2='sonmat_new/buff_r2/';N.BF=BF;N.BF2=BF2;N.buffOn=+(/[?&]bf=([12])(?!\d)/.exec(search)||[0,0])[1];{const f=N.files,on=N.buffOn;N.files=()=>[...f(),...(on?[...Object.values(BF).map(a=>BD+a[0]),...Object.values(BF2).map(a=>BD2+a[0])]:[])]}
/* four monsters, one by one, under test (?ms=1). Each file stands where one sound of that very monster was and keeps its moment, its softening in a crowd and its limits. part: [file, gain] */
const MS={gwolf:{atk:['beast',2.69],cry:['beast_hurt',2.69],die:['beast_fall',7.94]},orc:{atk:['orc',4.47],cry:['orc_hurt',2.85],die:['orc_fall',1.0]},sgolem:{atk:['golem',2.66]},spider:{atk:['insect',7.59],body:['shell_hurt',5.25],die:['shell_fall',5.31]}},MD='sonmat_new/mon_r1/';
/* the second making (?ms=2), at gains of its own: three takes for each attack, dealt from a shuffled hand of three and never the same take twice running, not even from one hand to the next. The cries of the wolf and the orc are the first making's, chosen 12-26. [file, gain, takes] */
const MD2='sonmat_new/mon_r2/',MS2={gwolf:{atk:['beast_r2_',1.19,3],cry:MS.gwolf.cry,die:['beast_fall_r2',2]},orc:{atk:['orc_r2_',1.2,3],cry:MS.orc.cry,die:['orc_fall_r2',1.35]},sgolem:{atk:['golem_r2_',1.25,3]},spider:{atk:['insect_r2_',1.37,3],body:['shell_hurt_r2',1.4],die:['shell_fall_r2',1.58]}},HAND={};
const deal=(k,n,rnd)=>{const h=HAND[k]||(HAND[k]={q:[],l:0});if(!h.q.length){h.q=Array.from({length:n},(_,i)=>i+1);for(let i=n-1;i>0;i--){const j=Math.min(i,Math.floor(rnd(0,i+1)));[h.q[i],h.q[j]]=[h.q[j],h.q[i]]}if(h.q[0]==h.l)h.q.push(h.q.shift())}return h.l=h.q.shift()};
const MS3={...MS2,orc:{...MS2.orc,die:['orc_fall_r3',1.35]}},MS4={...MS3,gwolf:{...MS2.gwolf,atk:['beast_r3_',1.19,3],die:['beast_fall_r3',2]}},/* the cries again, from recordings: only these two differ from MS4 */MS5={...MS4,gwolf:{...MS4.gwolf,cry:['beast_hurt_r2',2.69]},orc:{...MS4.orc,cry:['orc_hurt_r2',2.85]}},mset=()=>N.monOn==5?MS5:N.monOn==4?MS4:N.monOn==3?MS3:N.monOn==2?MS2:MS,mfile=a=>(/_r[23]/.test(a[0])?MD2:MD)+a[0];
N.MS=MS;N.MS2=MS2;N.MS3=MS3;N.MS4=MS4;N.MS5=MS5;N.monOn=+(/[?&]ms=([12345])(?!\d)/.exec(search)||[0,0])[1];{const f=N.files,on=N.monOn;N.files=()=>[...f(),...(on?[...Object.values(MS),...Object.values(MS2),MS3.orc,MS4.gwolf,MS5.gwolf,MS5.orc].flatMap(m=>Object.values(m).flatMap(a=>a[2]?[1,2,3].map(i=>mfile(a)+i):[mfile(a)])):[])]}
N.mon=(part,type)=>{const m=N.monOn&&mset()[type];return!!m&&!!m[part]};
/* f, a: the sound in use and how it would play. The body and the attack keep its pitch, a voice made for this one monster is only varied a little */
N.monPlay=(part,type,f,a,k,{smp,rnd})=>{const s=mset()[type][part];return smp(mfile(s)+(s[2]?deal(type,s[2],rnd):''),{...a,rate:part=='cry'||part=='die'?rnd(.95,1.05):a.rate,v:s[1]*k})||smp(f,a)};
if(window.MATK){const at=MATK.attack;MATK.attack=(o,c)=>at(o,o&&o.mob&&N.mon('atk',o.mob.type)?{...c,smp:(f,a)=>N.monPlay('atk',o.mob.type,f,a,a.v/Math.pow(10,(MATK.GAIN[f]||0)/20)/.75,c)}:c)}
/* the hero's own footsteps by the ground under the foot, under test (?fs=a or b). index.html says which ground (N.ground) at each footfall; the footstep's own level step and limits stay. set: ground: [file, gain] */
const FT={a:{grass:['grass_step',0.11],sand:['sand_step',0.217],snow:['snow_step',0.115],stone:['stone_step',0.299]},b:{grass:['grass_step_test_b',0.135],sand:['sand_step_test_b',0.126],snow:['snow_step_test_b',0.132],stone:['stone_step_test_b',0.164]}},FD='sonmat_new/steps_ab1/';
/* c: three takes for each ground, never the same one twice running, at the gains of b; the stone a little lower, for its weight. Chosen 12-26. [file, gain, takes, folder] */
const FC='sonmat_new/steps_c1/';FT.c={grass:['grass_c',.135,3,FC],sand:['sand_c',.126,3,FC],snow:['snow_c',.132,3,FC],stone:['stone_c',.151,3,'sonmat_new/stone_equip_c/']};const ffile=a=>(a[3]||FD)+a[0];
N.FT=FT;N.stepOn=(/[?&]fs=([abc])(?!\w)/.exec(search)||[0,0])[1];{const f=N.files,on=N.stepOn;N.files=()=>[...f(),...(on?Object.values(FT).flatMap(m=>Object.values(m).flatMap(a=>a[2]?[1,2,3].map(i=>ffile(a)+i):[ffile(a)])):[])]}
N.step=({smp,rnd})=>{const a=N.stepOn&&FT[N.stepOn]&&FT[N.stepOn][N.ground];return!!a&&smp(ffile(a)+(a[2]?deal('step_'+N.ground,a[2],rnd):''),{rate:rnd(.95,1.05),v:a[1]})};
/* a piece of gear put on, under test (?eq=c): once for each time it is really worn. Buttons, slots and the store room keep the old sound */
const EQ=['sonmat_new/stone_equip_c/equip_c1',1.36];N.EQ=EQ;N.equipOn=/[?&]eq=c(?!\w)/.test(search)?1:0;{const f=N.files,on=N.equipOn;N.files=()=>[...f(),...(on?[EQ[0]]:[])]}
N.equip=({smp,rnd})=>!!N.equipOn&&smp(EQ[0],{rate:rnd(.98,1.02),v:EQ[1]});
/* gold picked up and a bottle drunk, under test (?co=c, ?po=c): three takes each, never the same one twice running. Sales, the store room, bottles picked up and healing spells keep the old sounds. [file, gain, takes] */
const CP={coin:['coin_c',2.13,3],sip:['potion_c',1.12,3],gold:['coin_R1_',.46,3,'sonmat_new/coin_r1/']},CD='sonmat_new/coin_potion_c/';N.CP=CP;N.coinOn={c:1,r:2}[(/[?&]co=([cr])(?!\w)/.exec(search)||[])[1]]||0;N.sipOn=/[?&]po=c(?!\w)/.test(search)?1:0;{const f=N.files,on=[N.coinOn&&(N.coinOn==2?CP.gold:CP.coin),N.sipOn&&CP.sip].filter(Boolean);N.files=()=>[...f(),...on.flatMap(a=>[1,2,3].map(i=>(a[3]||CD)+a[0]+i))]}
const cp=(k,{smp,rnd})=>smp((CP[k][3]||CD)+CP[k][0]+deal(k,CP[k][2],rnd),{rate:rnd(.98,1.02),v:CP[k][1]});N.coin=c=>!!N.coinOn&&cp(N.coinOn==2?'gold':'coin',c);N.sip=c=>!!N.sipOn&&cp('sip',c);
/* the hero falls, under test (?dv=a, ?dv=b): the voice that cries when struck, once more, in place of the last blow's cry. It takes the place of the old chord too (?dt=1 keeps the chord under it, to compare). hero: gains of a and b, each measured in the game against the same hero struck hard (over 300 Hz) */
const DV={knight_m:[1.22,.79],knight_f:[1.5,1.43],elf_m:[1,.58],elf_f:[1.14,.91],mage_m:[1.05,.89],mage_f:[.97,.85]},DD='sonmat_new/hero_dead_r1/';N.DV=DV;N.fallOn=(/[?&]dv=([ab])(?!\w)/.exec(search)||[0,0])[1];N.fallTone=/[?&]dt=1(?!\d)/.test(search)?1:0;{const f=N.files,on=N.fallOn;N.files=()=>[...f(),...(on?Object.keys(DV).flatMap(h=>['a','b'].map(s=>DD+h+'_dead_'+s)):[])]}
const fname=o=>window.MATK&&o&&o.cls?DD+MATK.hero(o.cls,o.fem)+'_dead_'+N.fallOn:'';
/* true when the fall will bring its own voice, so that the last blow leaves it alone */
N.falls=(o,SB)=>!!(N.fallOn&&o.ko&&SB[fname(o)]);
N.fall=(o,{smp,rnd})=>{const f=N.fallOn&&fname(o);return!!f&&smp(f,{rate:rnd(.98,1.02),v:DV[MATK.hero(o.cls,o.fem)][N.fallOn=='b'?1:0]})};
N.skills=(FX,{smp,rnd})=>{{const old=FX.buffOn;FX.buffOn=o=>{const c=N.buffOn==2&&o&&BF2[o.ns],b=c||N.buffOn&&o&&BF[o.ns];if(!b||!smp((c?BD2:BD)+b[0],{rate:rnd(.985,1.015),v:b[1]}))old(o)}}
  for(const k of['spFireCast','spFireHit','spFarrow','spCharge','spThunder','spHeal','zap','boom','bow']){const old=FX[k];if(old)FX[k]=o=>{
  if(o&&o.ns=='bash'){if(!(N.shieldOn&&take('bash',.03,{smp,rnd})))old(o);return}
  const id=N.skillOn&&!(o&&o.mob)&&(o&&o.ns||OWN[k]);if(N.skillOn>=2&&id=='rapid'&&take('rapid',.03,{smp,rnd}))return;
  const b=N.skillOn==4&&SK4[id]||N.skillOn==3&&SK3[id]||N.skillOn>=2&&SK2[id];if(b&&smp((b[3]||SD2)+b[0],{rate:rnd(1-b[2],1+b[2]),v:b[1]}))return;
  const a=!AI_HOLD&&SK[id];if(!a||!smp(SD+a[0],{rate:rnd(1-a[2],1+a[2]),v:a[1]*(o&&o.nv||1),off:a[3]||0}))old(o)}}};
// The default mix only requests takes that can actually be played.
if(standard) N.files=()=>{
 const trio=p=>[1,2,3].map(i=>p+i);
 return [...new Set([
  ...(N.spirit?trio(GH):[]),
  ...['staff','two','bow3','rapid','bash','hurt'].flatMap(k=>trio(RD+R2[k][0])),
  ...AI_HOLD?[]:['dagger','rapier'].map(k=>DIR+k+'_attack'),...AI_HOLD?[]:Object.keys(HIT).map(k=>DIR+k+'_hit'),
  ...AI_HOLD?[]:Object.keys(SK).filter(k=>!['rapid','cast','fhit'].includes(k)).map(k=>SD+SK[k][0]),
  SD2+SK2.cast[0],SK4.fhit[3]+SK4.fhit[0],BD+BF.buff[0],...Object.values(BF2).map(a=>BD2+a[0]),
  ...Object.values(MS5).flatMap(m=>Object.values(m).flatMap(a=>a[2]?trio(mfile(a)):[mfile(a)])),
  ...Object.values(FT.c).flatMap(a=>trio(ffile(a))),EQ[0],...trio(CP.gold[3]+CP.gold[0]),...trio(CD+CP.sip[0]),
  ...Object.keys(DV).map(h=>DD+h+'_dead_b')
 ])];
};
window.NWSND=N;
})();
