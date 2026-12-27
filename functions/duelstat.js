/* 자동으로 만든 파일. 고치지 마세요: node tools/build_duelstat.mjs (게임 index.html의 능력치 식 그대로) */
'use strict';
module.exports=function(P,INV,opChar){const window={};
const hpSync=()=>{let t=0;for(const v of P.hpA||[])t+=v;return t};
const ITEMS={
  /* 견습 시작 무기 3종. nb: 강화·창고 불가, 상점에서는 0 금화로 버리기만 된다. MP 회복 옵션은 없다: 견습의 회복은 무엇을 들든 같다 */
  /* 견습 패키지의 솔빛 전용 장비. 저장을 읽기 전에 있어야 다시 접속할 때 사라지지 않으므로 여기 두고, 파는 것만 ?sqpack=1 이 켠다. 그림은 HLOOK 의 기존 장비를 그대로 쓴다 */
  sol_sword:{slot:'w',hands:1,kind:'sword',name:'솔빛 한손검',dmg:[2,6],price:120},
  sol_dagger:{slot:'w',hands:1,kind:'sword',dagger:1,name:'솔빛 단검',dmg:[2,5],price:120},
  sol_two:{slot:'w',hands:2,kind:'sword',cls2:['squire','knight'],name:'솔빛 양손검',dmg:[3,7],price:120},
  sol_staff:{slot:'w',hands:1,kind:'staff',cls2:['squire','mage'],name:'솔빛 지팡이',dmg:[3,7],sp:1,price:120},
  sol_shirt:{slot:'s',name:'솔빛 티셔츠',hp:5,price:40},
  sol_cape:{slot:'c',name:'천 망토',def:1,price:70},
  b_sword:{slot:'w',hands:1,kind:'sword',nb:1,name:'초보자 한손검',dmg:[2,4],price:0},
  b_bow:{slot:'w',hands:2,kind:'bow',cls2:['squire','elf'],nb:1,name:'초보자 활',dmg:[1,1],price:0},
  b_staff:{slot:'w',hands:1,kind:'staff',cls2:['squire','mage'],nb:1,sp:0,name:'초보자 지팡이',dmg:[2,6],price:0},
  w_practice:{slot:'w',hands:1,kind:'sword',name:'수련용 검',dmg:[1,4],price:0},
  w_iron:{slot:'w',hands:1,kind:'sword',name:'철 장검',dmg:[1,8],price:80},
  w_knight:{slot:'w',hands:1,kind:'sword',name:'솔빛 장검',dmg:[1,10],price:300},
  w_dagger:{slot:'w',hands:1,kind:'sword',dagger:1,name:'강철 단검',dmg:[1,4],dmgSmall:[1,5],dmgLarge:[1,3],price:60},
  w_shadow:{slot:'w',hands:1,kind:'sword',dagger:1,name:'검은송곳 단검',dmg:[2,10],dmgSmall:[2,12],dmgLarge:[2,8],price:850},
  w_great:{slot:'w',hands:2,kind:'sword',cls2:['squire','knight'],name:'강철 대검',dmg:[1,17],dmgSmall:[1,15],dmgLarge:[1,19],price:160},
  w_claymore:{slot:'w',hands:2,kind:'sword',cls2:['squire','knight'],name:'검은모루 대검',dmg:[1,20],dmgSmall:[1,18],dmgLarge:[1,22],price:450},
  /* b369 여명기사·숲그림자 공용 한손검: an elf can close in with a blade and still raise a shield; knight-only blades stay stronger */
  w_leaf:{slot:'w',hands:1,kind:'sword',cls2:['knight','elf'],name:'달잎 세검',dmg:[2,9],dmgSmall:[2,10],dmgLarge:[2,8],price:420},
  w_tide:{slot:'w',hands:1,kind:'sword',cls2:['knight','elf'],name:'청월 곡검',dmg:[2,12],dmgSmall:[2,13],dmgLarge:[2,11],price:1250},
  w_frost:{slot:'w',hands:1,kind:'sword',cls2:['knight','elf'],top:1,name:'서리달 장검',dmg:[3,14],dmgSmall:[3,13],dmgLarge:[3,15]},
  bw_hunt:{slot:'w',hands:2,kind:'bow',cls:'elf',name:'사냥꾼 활',dmg:[1,6],price:60},
  bw_elven:{slot:'w',hands:2,kind:'bow',cls:'elf',name:'바람결 장궁',dmg:[2,7],price:320},
  st_oak:{slot:'w',hands:1,kind:'staff',cls:'mage',mpf:1,name:'참나무 지팡이',dmg:[1,4],sp:1,price:60},
  st_star:{slot:'w',hands:1,kind:'staff',cls:'mage',mpf:1,name:'여명의 지팡이',dmg:[1,5],sp:2,price:340},
  sh_wood:{slot:'sh',name:'나무 방패',def:1,price:40},
  sh_kite:{slot:'sh',name:'철 카이트 방패',def:2,price:180},
  h_leather:{slot:'h',name:'가죽 모자',def:1,price:35},
  h_iron:{slot:'h',name:'철 투구',def:2,price:140},
  a_practice:{slot:'a',name:'수련 갑옷',def:1,price:0},
  a_leather:{slot:'a',name:'가죽 갑옷',def:2,price:60},
  a_mail:{slot:'a',name:'사슬 갑옷',def:3,price:250},
  a_plate:{slot:'a',cls:'knight',set:'guard',name:'솔빛 갑옷',def:5,price:520},
  a_sylph:{slot:'a',mr:2,cls:'elf',set:'sylv',name:'바람숲 갑옷',def:3,price:380},
  a_robe:{slot:'a',mr:3,cls:'mage',mpf:1,set:'star',name:'별무리 갑옷',def:2,hp:20,price:360},
  s_cotton:{slot:'s',name:'무명 티셔츠',hp:10,price:20},
  s_silk:{slot:'s',name:'비단 티셔츠',hp:25,price:90},
  p_cloth:{slot:'p',name:'천 바지',def:1,price:25},
  p_leather:{slot:'p',name:'가죽 바지',def:1,price:70},
  p_vigor:{slot:'p',pb:'hp',name:'생기가 깃든 바지',def:1,hp:20,price:650},
  p_arcane:{slot:'p',pb:'mp',name:'마력이 깃든 바지',def:1,mp:20,price:650},
  g_leather:{slot:'g',name:'가죽 장갑',def:1,price:30},
  c_wander:{slot:'c',mr:2,name:'여행자의 망토',def:1,price:90},
  c_ember:{slot:'c',mr:4,name:'잿불 망토',def:1,hp:15,price:420},
  c_dusk:{slot:'c',mr:7,name:'황혼 망토',def:2,hp:30,mp:10,price:1300},
  c_phoenix:{slot:'c',mr:10,name:'불새깃 망토',def:2,hp:45,atk:1},
  g_iron:{slot:'g',name:'철 건틀릿',def:1,atk:1,price:120},
  b_leather:{slot:'b',name:'가죽 장화',def:1,price:30},
  b_iron:{slot:'b',name:'철 장화',def:1,price:110},
  b_elf:{slot:'b',cls:'elf',set:'sylv',name:'바람숲 긴장화',def:1,price:120},
  h_sylv:{slot:'h',mr:1,cls:'elf',set:'sylv',name:'바람숲 머리띠',def:1,price:160},
  g_sylv:{slot:'g',cls:'elf',set:'sylv',name:'바람숲 장갑',def:1,atk:1,price:140},
  h_star:{slot:'h',mr:1,cls:'mage',mpf:1,set:'star',name:'별무리 고깔',def:1,price:160},
  g_star:{slot:'g',cls:'mage',mpf:1,set:'star',name:'별무리 장갑',def:1,atk:1,price:140},
  b_star:{slot:'b',cls:'mage',mpf:1,set:'star',name:'별무리 신발',def:1,price:130},
  h_guard:{slot:'h',cls:'knight',set:'guard',name:'솔빛 투구',def:2,price:180},
  g_guard:{slot:'g',cls:'knight',set:'guard',name:'솔빛 건틀릿',def:1,atk:1,price:160},
  b_guard:{slot:'b',cls:'knight',set:'guard',name:'솔빛 장화',def:2,price:150},
  /* class gear, tier 2 and tier 3 (above 솔빛 / 바람숲 / 별무리) */
  a_valor:{slot:'a',cls:'knight',set:'valor',name:'철벽 갑옷',def:7,hp:20,hpr:15,mpr:5,price:1100},
  h_valor:{slot:'h',cls:'knight',set:'valor',name:'철벽 투구',def:3,hpr:10,mpr:5,price:420},
  g_valor:{slot:'g',cls:'knight',set:'valor',name:'철벽 건틀릿',def:2,atk:2,hpr:10,mpr:5,price:380},
  b_valor:{slot:'b',cls:'knight',set:'valor',name:'철벽 장화',def:3,hpr:10,mpr:5,price:360},
  a_dragon:{slot:'a',mr:2,cls:'knight',set:'dragon',name:'용비늘 갑옷',def:9,hp:40,hpr:25,mpr:8,price:2600},
  h_dragon:{slot:'h',cls:'knight',set:'dragon',name:'용비늘 투구',def:4,hpr:15,mpr:8,price:900},
  g_dragon:{slot:'g',cls:'knight',set:'dragon',name:'용비늘 건틀릿',def:3,atk:3,hpr:15,mpr:8,price:820},
  b_dragon:{slot:'b',cls:'knight',set:'dragon',name:'용비늘 장화',def:4,hpr:15,mpr:8,price:780},
  a_gale:{slot:'a',mr:3,cls:'elf',set:'gale',name:'푸른매 갑옷',def:5,hp:15,hpr:12,mpr:12,price:1000},
  h_gale:{slot:'h',mr:1,cls:'elf',set:'gale',name:'푸른매 머리띠',def:2,hpr:8,mpr:8,price:400},
  g_gale:{slot:'g',cls:'elf',set:'gale',name:'푸른매 장갑',def:1,atk:2,hpr:8,mpr:8,price:380},
  b_gale:{slot:'b',cls:'elf',set:'gale',name:'푸른매 긴장화',def:2,hpr:8,mpr:8,price:340},
  a_moon:{slot:'a',mr:4,cls:'elf',set:'moon',name:'달그늘 갑옷',def:7,hp:30,hpr:20,mpr:20,price:2400},
  h_moon:{slot:'h',mr:2,cls:'elf',set:'moon',name:'달그늘 머리띠',def:3,hpr:12,mpr:12,price:850},
  g_moon:{slot:'g',cls:'elf',set:'moon',name:'달그늘 장갑',def:2,atk:3,hpr:12,mpr:12,price:800},
  b_moon:{slot:'b',cls:'elf',set:'moon',name:'달그늘 긴장화',def:3,hpr:12,mpr:12,price:720},
  a_aurora:{slot:'a',mr:6,cls:'mage',mpf:1,set:'aurora',name:'서리빛 갑옷',def:3,hp:40,mp:20,hpr:5,mpr:15,price:1050},
  h_aurora:{slot:'h',mr:2,cls:'mage',mpf:1,set:'aurora',name:'서리빛 고깔',def:1,mp:10,hpr:5,mpr:10,price:400},
  g_aurora:{slot:'g',cls:'mage',mpf:1,set:'aurora',name:'서리빛 장갑',def:1,atk:2,hpr:5,mpr:10,price:380},
  b_aurora:{slot:'b',cls:'mage',mpf:1,set:'aurora',name:'서리빛 신발',def:1,hpr:5,mpr:10,price:340},
  a_astral:{slot:'a',mr:10,cls:'mage',mpf:1,set:'astral',name:'별그늘 갑옷',def:4,hp:70,mp:40,hpr:8,mpr:25,price:2500},
  h_astral:{slot:'h',mr:3,cls:'mage',mpf:1,set:'astral',name:'별그늘 고깔',def:2,mp:20,hpr:8,mpr:15,price:850},
  g_astral:{slot:'g',cls:'mage',mpf:1,set:'astral',name:'별그늘 장갑',def:1,atk:3,hpr:8,mpr:15,price:800},
  b_astral:{slot:'b',cls:'mage',mpf:1,set:'astral',name:'별그늘 신발',def:2,hpr:8,mpr:15,price:720},
  w_rune:{slot:'w',hands:1,kind:'sword',cls:'knight',name:'새벽 기사검',dmg:[2,16],price:1100},
  w_dragon:{slot:'w',hands:2,kind:'sword',cls:'knight',name:'용비늘 대검',dmg:[2,26],dmgSmall:[2,23],dmgLarge:[2,29],price:2500},
  bw_gale:{slot:'w',hands:2,kind:'bow',cls:'elf',name:'바람항 장궁',dmg:[2,10],price:1100},
  bw_moon:{slot:'w',hands:2,kind:'bow',cls:'elf',name:'달그늘 장궁',dmg:[3,13],price:2500},
  st_aurora:{slot:'w',hands:1,kind:'staff',cls:'mage',mpf:1,name:'서리빛 지팡이',dmg:[1,6],sp:3,price:1150},
  st_astral:{slot:'w',hands:1,kind:'staff',cls:'mage',mpf:1,name:'별그늘 지팡이',dmg:[1,8],sp:4,price:2600},
  /* b363 two-hand staves (별술사): longer and heavier, held in both hands, no off-hand; more damage and spell power than the one-hand staff of the same tier */
  st_elder:{slot:'w',hands:2,kind:'staff',cls:'mage',mpf:1,name:'천년목 대지팡이',dmg:[2,7],sp:3,price:180},
  st_constel:{slot:'w',hands:2,kind:'staff',cls:'mage',mpf:1,name:'별무리 대지팡이',dmg:[2,9],sp:4,price:780},
  st_polar:{slot:'w',hands:2,kind:'staff',cls:'mage',mpf:1,name:'서리빛 대지팡이',dmg:[3,11],sp:6,price:2300},
  st_nebula:{slot:'w',hands:2,kind:'staff',cls:'mage',mpf:1,top:1,name:'별그늘 대지팡이',dmg:[3,14],sp:7},
  /* b363 별술사 off-hand (방패 칸): crystal orbs lean to MP and spell power, spell books to AC and HP */
  of_orb1:{slot:'sh',kind:'orb',cls:'mage',mpf:1,name:'맑은 수정구',def:1,mp:10,price:90},
  of_book1:{slot:'sh',mr:1,kind:'book',cls:'mage',mpf:1,name:'견습 마법서',def:1,hp:15,price:90},
  of_orb2:{slot:'sh',kind:'orb',cls:'mage',mpf:1,name:'여명 수정구',def:1,mp:20,sp:1,mpr:5,price:520},
  of_book2:{slot:'sh',mr:2,kind:'book',cls:'mage',mpf:1,name:'별자리 마법서',def:2,hp:30,mpr:5,price:520},
  of_orb3:{slot:'sh',kind:'orb',cls:'mage',mpf:1,name:'서리빛 수정구',def:1,mp:35,sp:2,mpr:10,price:1400},
  of_book3:{slot:'sh',mr:3,kind:'book',cls:'mage',mpf:1,name:'서리빛 마법서',def:2,hp:50,sp:1,mpr:8,price:1400},
  of_orb4:{slot:'sh',kind:'orb',cls:'mage',mpf:1,top:1,name:'별그늘 수정구',def:1,mp:50,sp:3,mpr:15},
  of_book4:{slot:'sh',mr:4,kind:'book',cls:'mage',mpf:1,top:1,name:'별그늘 마법서',def:3,hp:70,sp:2,mpr:12},
  /* pauldrons (견갑): one of three kinds per class; from +3 every enhancement step adds atk +1, hp +20 or mp +20 */
  u_k_atk:{slot:'u',cls:'knight',ub:'atk',name:'사자갈기 견갑',def:1,atk:1,price:900},
  u_k_hp:{slot:'u',cls:'knight',ub:'hp',name:'성벽 견갑',def:2,hp:20,price:900},
  u_k_mp:{slot:'u',cls:'knight',ub:'mp',name:'서약 견갑',def:1,mp:15,price:900},
  u_e_atk:{slot:'u',cls:'elf',ub:'atk',name:'매깃 견갑',def:1,atk:1,price:880},
  u_e_hp:{slot:'u',cls:'elf',ub:'hp',name:'고목 견갑',def:1,hp:20,price:880},
  u_e_mp:{slot:'u',cls:'elf',ub:'mp',name:'이슬잎 견갑',def:1,mp:15,price:880},
  u_m_atk:{slot:'u',cls:'mage',mpf:1,ub:'atk',name:'별조각 견갑',def:1,atk:1,price:880},
  u_m_hp:{slot:'u',cls:'mage',mpf:1,ub:'hp',name:'수호진 견갑',def:1,hp:20,price:880},
  u_m_mp:{slot:'u',cls:'mage',mpf:1,ub:'mp',name:'마력샘 견갑',def:1,mp:20,price:880},
  r_power:{slot:'r',name:'힘의 반지',atk:2,price:120},
  r_guard:{slot:'r',name:'수호의 반지',def:1,price:120},
  r_life:{slot:'r',name:'생명의 반지',hp:30,price:150},
  n_bone:{slot:'n',name:'뼈 조각 목걸이',hp:15,price:90},
  e_copper:{slot:'e',name:'구리 귀걸이',def:1,price:80},
  r_pulse:{slot:'r',set:'pulse',name:'숨결의 반지',hpr:60,hp:15,price:450},
  n_pulse:{slot:'n',set:'pulse',name:'숨결의 목걸이',hp:50,price:520},
  e_pulse:{slot:'e',set:'pulse',name:'숨결의 귀걸이',hpr:40,price:380},
  r_fury:{slot:'r',set:'fury',name:'전장의 반지',atk:4,price:500},
  n_fury:{slot:'n',set:'fury',name:'전장의 목걸이',atk:2,hp:20,price:560},
  e_fury:{slot:'e',set:'fury',name:'전장의 귀걸이',atk:2,price:420},
  r_spring:{slot:'r',set:'spring',name:'달샘의 반지',mpr:60,mp:10,price:450},
  n_spring:{slot:'n',set:'spring',name:'달샘의 목걸이',mp:40,price:520},
  e_spring:{slot:'e',set:'spring',name:'달샘의 귀걸이',mpr:40,price:380}
};
const SETS={sylv:{name:'바람숲',max:4,4:{atk:3,hpf:3,mpf:3}},star:{name:'별무리',max:4,4:{atk:3,hpf:3,mp:30,mpf:5}},guard:{name:'솔빛',max:4,4:{atk:3,hpf:3,mpf:3}},valor:{name:'철벽',max:4,4:{atk:5,hp:40,hpf:5,mpf:5}},dragon:{name:'용비늘',max:4,4:{atk:8,hp:80,hpf:8,mpf:8}},gale:{name:'푸른매',max:4,4:{atk:5,hp:40,hpf:5,mpf:5}},moon:{name:'달그늘',max:4,4:{atk:8,hp:80,hpf:8,mpf:8}},aurora:{name:'서리빛',max:4,4:{atk:5,hp:40,hpf:5,mp:30,mpf:7}},astral:{name:'별그늘',max:4,4:{atk:8,hp:80,hpf:8,mp:30,mpf:10}},pulse:{name:'숨결',2:{hp:25,hpr:20},3:{hp:60,hpr:60}},fury:{name:'전장',2:{atk:2},3:{atk:5}},spring:{name:'달샘',2:{mp:15,mpr:20},3:{mp:30,mpr:60}}};
const baseK=k=>k?k.split('+')[0]:k,enhK=k=>k?+(k.split('+')[1]||0):0,IT=k=>k?ITEMS[baseK(k)]:null,clsOk=it=>!it||(it.cls2?it.cls2.includes(P.cls):!it.cls||it.cls==P.cls),clsOnly=it=>it&&it.cls2?it.cls2.filter(c=>c!='squire').map(c=>CLS[c].t).join('·')+(it.cls2.includes('squire')?'·견습':'')+' 전용':it&&it.cls?CLS[it.cls].t+' 전용':'',nameK=k=>(enhK(k)?'+'+enhK(k)+' ':'')+IT(k).name,/* B-153: gear names in windows, one ivory for every piece (ui/gearname.css) */gnH=t=>`<bdi class="gn">${t}</bdi>`,nameH=k=>gnH(nameK(k));
const setCount=()=>{const c={};const seen=new Set();for(const s of['r1','r2','n','e','h','g','b','a']){const it=IT(INV.eq[s]);if(it&&it.set&&(!it.cls||it.cls==P.cls)){const kk=it.set+':'+it.slot;if(seen.has(kk))continue;seen.add(kk);c[it.set]=(c[it.set]||0)+1}}return c};
const setBonus=k=>{let t=0;const c=setCount();for(const st in c){const n=Math.min(SETS[st].max||3,c[st]);const b=SETS[st][n];if(b&&b[k])t+=b[k]}return t+(k=='hpf'&&typeof LEATHER4=='function'?LEATHER4():0)/* 서버의 결투 계산(functions/duelstat.js)에는 이 시험 값이 없다 */};
const armAtk=e=>Math.max(0,e-8),accHi=e=>Math.max(0,e-6),earHp=(it,e)=>it&&(it.slot=='e'||it.slot=='n')?2*accHi(e):0,neckAtk=(it,e)=>it&&(it.slot=='n'||it.slot=='e'||it.slot=='r')?accHi(e):0,enhHi=e=>Math.max(0,Math.min(e,8)-4)+2*Math.max(0,e-8),isArmEnh=it=>it&&!it.dmg&&(it.def||it.slot=='s')&&!['r','n','e'].includes(it.slot),accV=(v,k,e)=>!v||!e?v||0:k=='atk'?v+Math.floor((e+1)/2):v+Math.max(e,Math.round(v*.15*e)),uBon=(it,e)=>it&&it.ub&&e>2?(e-2)*(it.ub=='atk'?1:20):0,sv=(it,k,e)=>['r','n','e'].includes(it.slot)?accV(it[k],k,e):(it[k]||0)+(it.ub==k?uBon(it,e):0)+(it.pb==k?10*Math.max(0,e):0);
const gearSum=k=>{let t=0;for(const s in INV.eq){const it=IT(INV.eq[s]);if(it&&it[k])t+=sv(it,k,enhK(INV.eq[s]));if(k=='atk'&&it&&it.dmg)t+=enhHi(enhK(INV.eq[s]));if(k=='hp'&&isArmEnh(it))t+=10*enhHi(enhK(INV.eq[s]));if(k=='def'&&isArmEnh(it))t+=enhK(INV.eq[s]);if(k=='atk'&&isArmEnh(it))t+=armAtk(enhK(INV.eq[s]));if(k=='atk')t+=neckAtk(it,enhK(INV.eq[s]));if(k=='hpr')t+=earHp(it,enhK(INV.eq[s]))}return t+setBonus(k)};
const CLS={squire:{t:'견습 모험가',hp:0,mp:0,gh:12,gm:2,def:0,crit:.12,sk:'일격필살'},knight:{t:'여명기사',hp:0,mp:0,gh:12,gm:1,def:0,crit:.12,sk:'일격필살'},
  elf:{t:'숲그림자',hp:0,mp:0,gh:10.5,gm:4.5,def:0,crit:.2,sk:'연속 사격'},mage:{t:'별술사',hp:0,mp:0,gh:7.5,gm:8,def:0,crit:.12,sk:'화염구'}};
const CLS_LV=10,pivLv=()=>P.cls=='squire'?CLS_LV:(P.clsLv||5),preLv=()=>Math.min(P.lv,pivLv())-1,postLv=()=>Math.max(0,P.lv-pivLv());
const AC_STEP={knight:10,elf:10,mage:10,squire:10},acStep=()=>AC_STEP[P.cls]||10;
const OLD_GH={squire:14,knight:19,elf:11,mage:7.5};
const SPDICE={bolt:[9,18],farrow:[12,30],thunder:[10,34],brain:[30,60]},spW=()=>{const w=wpn();return w&&w.sp?w.sp+Math.floor(enhK(INV.eq.w)/2):0},spellBonus=()=>Math.floor(P.lv/4)+spW()+((IT(INV.eq.sh)||{}).sp||0)+gearSum('atk')+(P.cls=='mage'&&P.buffs&&P.buffs.some(b=>b.kind=='star'&&b.t>0)?3:0)+(window.J2?J2.sp():0);
const BAL_MR={cls:{knight:0,elf:4,mage:8,squire:0},perLv:.2,k:60,cap:.6,rk:40,rcap:.75};
const mrP=()=>Math.round((BAL_MR.cls[P.cls]||0)+P.lv*BAL_MR.perLv+gearSum('mr'));
const mrCut=v=>Math.min(BAL_MR.cap,Math.max(0,v)/(Math.max(0,v)+BAL_MR.k)),mrResist=v=>Math.min(BAL_MR.rcap,Math.max(0,v)/(Math.max(0,v)+BAL_MR.rk));
const baseAtk=()=>Math.floor((({elf:.45,mage:.4})[P.cls]||.5)*P.lv),wpn=()=>IT(INV.eq.w),wKind=()=>wpn()?.kind||'sword',weaponDice=(it,size)=>size==='large'?(it?.dmgLarge||it?.dmg||[1,1]):size==='small'?(it?.dmgSmall||it?.dmg||[1,1]):(it?.dmg||[1,1]),wDice=m=>weaponDice(wpn(),m?.t?.combatSize);
const atkBonus=()=>baseAtk()+enhK(INV.eq.w)+gearSum('atk')+(P.cls=='elf'&&P.buffs&&P.buffs.some(b=>b.kind=='edge'&&b.t>0)?5:0)+(P.cls=='knight'&&P.buffs&&P.buffs.some(b=>b.kind=='dawn'&&b.t>0)?3:0)+(window.J2?J2.atk():0);
const aspdUp=e=>e>=9?e-7:0;
const BAL_ASPD={dagger:.8,one:.9,two:1.05,bow:.62,staff:1.2};
const BAL_RANGE={bow:6.4,spell:7.6,sight:1.2,melee:.78,meleeAny:1.35};const MELEE_FMAX=1.9;
const rangeUp=e=>e>=7?Math.min(1.6,(e-6)*.2):0;/* rangeP(m): reach towards m (melee depends on the screen direction); with no m the old all-round reach */const rangeP=m=>{const k=wKind(),b={bow:BAL_RANGE.bow}[k];return b?b+rangeUp(enhK(INV.eq.w))+(k=='bow'&&P.cls=='elf'&&P.buffs&&P.buffs.some(x=>x.kind=='sight'&&x.t>0)?BAL_RANGE.sight:0):m?BAL_RANGE.melee*1.9:BAL_RANGE.meleeAny},/* attack intervals from the classic action tables (frames x 40 ms): dagger 0.84 s, one-hand sword 0.88 s, two-hand 1.0 s, bow 0.96 s, directed spell 0.96 s */
  atkCdP=()=>{const k=wKind(),it=IT(INV.eq.w),A=BAL_ASPD;return(k=='bow'?A.bow:k=='staff'?A.staff:it&&it.dagger?A.dagger:it&&it.hands==2?A.two:A.one)/(P.spdMul||1)/(1+aspdUp(enhK(INV.eq.w))/100)};
const PROCW={w_dragon:'bolt',bw_moon:'wind',st_astral:'fire',st_nebula:'fire'},procKind=()=>{const w=INV.eq.w;return w?PROCW[String(w).split('+')[0]]||null:null};const procChance=e=>e<6?0:Math.min(.2,.08+(e-6)*.015);
window.J2=(()=>{const LV2=30;
const BR={
  kl:{base:'knight',side:'light',t:'새벽수호자',hpL:5,mpL:.5,hp0:40,mp0:0,def:3,crit:0,atk:0,sp:0,sk:['sk:kl1','sk:kl2'],
      col:'255,214,130',next:null},
  kd:{base:'knight',side:'dark',t:'칠흑기사',hpL:2.5,mpL:.5,hp0:20,mp0:0,def:1,crit:.06,atk:2,sp:0,sk:['sk:kd1','sk:kd2'],
      col:'190,40,60',next:null},
  el:{base:'elf',side:'light',t:'은빛매',hpL:1.5,mpL:1,hp0:15,mp0:10,def:0,crit:.06,atk:2,sp:0,sk:['sk:el1','sk:el2'],
      col:'255,236,170',next:null},
  ed:{base:'elf',side:'dark',t:'밤가시',hpL:3,mpL:1,hp0:25,mp0:10,def:2,crit:.03,atk:1,sp:0,sk:['sk:ed1','sk:ed2'],
      col:'170,90,220',next:null},
  ml:{base:'mage',side:'light',t:'빛살현자',hpL:2,mpL:2,hp0:20,mp0:30,def:1,crit:0,atk:0,sp:1,sk:['sk:ml1','sk:ml2'],
      col:'255,246,210',next:null},
  md:{base:'mage',side:'dark',t:'공허술사',hpL:1,mpL:2.5,hp0:10,mp0:20,def:0,crit:0,atk:0,sp:3,sk:['sk:md1','sk:md2'],
      col:'150,90,255',next:null}};
const br=()=>{if(typeof P=='undefined'||!P.learn)return null;for(const s of P.learn)if(s.startsWith('j2:')){const k=s.slice(3);if(BR[k]&&BR[k].base==P.cls)return k}return null};
const B=()=>{const k=br();return k?BR[k]:null};
const on=k=>P.buffs&&P.buffs.some(b=>b.kind==k&&b.t>0);
const lvOver=()=>Math.max(0,P.lv-LV2);
const CLC={};
function cl(base){const k=br();if(!k)return base;const b=BR[k],o=CLC[k]||(CLC[k]={});
  o.t=b.t;o.gh=base.gh;o.gm=base.gm;o.sk=base.sk;
  o.hp=(base.hp||0)+b.hp0+Math.floor(b.hpL*lvOver());o.mp=(base.mp||0)+b.mp0+Math.floor(b.mpL*lvOver());
  o.def=(base.def||0)+b.def+(on('j2wall')?2:0);
  o.crit=(base.crit||0)+b.crit+(on('j2pact')?.05:0)+(on('j2eye')?.1:0)+(on('j2mist')?.05:0);return o}
const atk=()=>{const b=B();return b?b.atk+(on('j2pact')?5:0):0};
const sp=()=>{const b=B();return b?b.sp:0};
return{br,cl,atk,sp}})();const J2=window.J2;
const CL=()=>{const c=CLS[P.cls]||CLS.squire;return window.J2?J2.cl(c):c};
const baseHp=()=>opChar()?20+14*preLv()+(OLD_GH[P.cls]||14)*postLv():20+hpSync();
const maxHp=()=>Math.floor(baseHp())+CL().hp+gearSum('hp'),maxMp=()=>Math.floor(10+2*preLv()+CL().gm*postLv())+CL().mp+gearSum('mp'),defP=()=>Math.floor(P.lv/acStep())+CL().def+gearSum('def')+(P.cls=='knight'&&P.buffs&&P.buffs.some(b=>b.kind=='dawn'&&b.t>0)?3:0);
function hitChance(m){const lv=Math.max(1,m.t.lv|0),df=m.t.def||0,up=Math.max(0,lv-P.lv);return Math.max(.45,Math.min(.97,.95-.03*up-.006*Math.max(0,df-P.lv*.6)+.01*enhK(INV.eq.w)+(P.cls=='elf'&&wKind()=='bow'?.04:0)))}
return{maxHp,maxMp,defP,atkBonus,spellBonus,wDice,wKind,atkCdP,rangeP,CL,mrP,mrCut,hitChance,enhK,procKind,procChance,SPDICE,BAL_RANGE,ITEMS,br:()=>window.J2.br()}};
