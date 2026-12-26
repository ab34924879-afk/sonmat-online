/* Actual b641 R4 formula excerpts, isolated without a game client or network. */
const window={};
const ITEMS={
  w_practice:{slot:'w',hands:1,kind:'sword',name:'수련용 검',dmg:[1,4],price:0,desc:'나무를 깎아 만든 연습용 기사검'},
  w_iron:{slot:'w',hands:1,kind:'sword',name:'철 장검',dmg:[1,8],price:80,desc:'마을 대장간에서 벼린 튼튼한 강철 검'},
  w_knight:{slot:'w',hands:1,kind:'sword',name:'솔빛 장검',dmg:[3,14],price:300,desc:'은을 입힌 긴 날과 금빛 가드'},
  w_dagger:{slot:'w',hands:1,kind:'sword',dagger:1,name:'강철 단검',dmg:[1,4],dmgSmall:[1,5],dmgLarge:[1,3],price:60,desc:'짧고 가벼운 단검 · 공격이 가장 빨라요 (0.80초)'},
  w_shadow:{slot:'w',hands:1,kind:'sword',dagger:1,name:'검은송곳 단검',dmg:[2,10],dmgSmall:[2,12],dmgLarge:[2,8],price:850,desc:'검게 벼린 날의 단검 · 공격이 가장 빨라요 (0.80초)'},
  w_great:{slot:'w',hands:2,kind:'sword',cls2:['squire','knight'],name:'강철 대검',dmg:[1,17],dmgSmall:[1,15],dmgLarge:[1,19],price:160,desc:'두 손으로 휘두르는 묵직한 대검'},
  w_claymore:{slot:'w',hands:2,kind:'sword',cls2:['squire','knight'],name:'검은모루 대검',dmg:[1,20],dmgSmall:[1,18],dmgLarge:[1,22],price:450,desc:'금빛 가드의 긴 양손 대검'},
  /* b369 여명기사·숲그림자 공용 한손검: an elf can close in with a blade and still raise a shield; knight-only blades stay stronger */
  w_leaf:{slot:'w',hands:1,kind:'sword',cls2:['knight','elf'],name:'달잎 세검',dmg:[2,9],dmgSmall:[2,10],dmgLarge:[2,8],price:420,desc:'여명기사·숲그림자 공용 · 버들잎처럼 가운데가 부푼 은빛 날, 잎맥 무늬 홈과 초록 옥 손잡이'},
  w_tide:{slot:'w',hands:1,kind:'sword',cls2:['knight','elf'],name:'청월 곡검',dmg:[2,12],dmgSmall:[2,13],dmgLarge:[2,11],price:1250,desc:'여명기사·숲그림자 공용 · 푸른 강철을 휘어 벼린 가는 곡검, 은빛 코등이에 청옥이 박혀 있다'},
  w_frost:{slot:'w',hands:1,kind:'sword',cls2:['knight','elf'],top:1,name:'서리달 장검',dmg:[3,14],dmgSmall:[3,13],dmgLarge:[3,15],desc:'여명기사·숲그림자 공용 · 달빛을 머금은 넓은 날에 서리 룬이 은은하게 빛난다. 강한 보스에게서만 얻을 수 있다'},
  bw_hunt:{slot:'w',hands:2,kind:'bow',cls:'elf',name:'사냥꾼 활',dmg:[1,6],price:60,desc:'숲그림자 전용 · 단단한 물푸레나무 활'},
  bw_elven:{slot:'w',hands:2,kind:'bow',cls:'elf',name:'바람결 장궁',dmg:[3,8],price:320,desc:'숲그림자 전용 · 은실 시위를 건 긴 활'},
  st_oak:{slot:'w',hands:1,kind:'staff',cls:'mage',mpf:1,name:'참나무 지팡이',dmg:[1,4],sp:1,price:60,desc:'별술사 전용 · 한손 지팡이 · 푸른 수정이 박힌 지팡이 · 수정구나 마법서를 함께 들 수 있어요'},
  st_star:{slot:'w',hands:1,kind:'staff',cls:'mage',mpf:1,name:'여명의 지팡이',dmg:[1,5],sp:2,price:340,desc:'별술사 전용 · 한손 지팡이 · 별빛 보석을 감싼 지팡이 · 수정구나 마법서를 함께 들 수 있어요'},
  sh_wood:{slot:'sh',name:'나무 방패',def:1,price:40,desc:'쇠테를 두른 둥근 나무 방패'},
  sh_kite:{slot:'sh',name:'철 카이트 방패',def:2,price:180,desc:'문장이 그려진 긴 철 방패'},
  h_leather:{slot:'h',name:'가죽 모자',def:1,price:35,desc:'바느질한 가죽 모자'},
  h_iron:{slot:'h',name:'철 투구',def:2,price:140,desc:'코 보호대가 달린 둥근 철 투구'},
  a_practice:{slot:'a',name:'수련 갑옷',def:1,price:0,desc:'솜을 누벼 만든 견습 모험가의 누비옷. 가죽 어깨받이를 덧댔다'},
  a_leather:{slot:'a',name:'가죽 갑옷',def:2,price:60,desc:'단단히 무두질한 가죽 흉갑과 어깨받이'},
  a_mail:{slot:'a',name:'사슬 갑옷',def:3,price:250,desc:'철 고리를 엮은 사슬 갑옷과 붉은 겉옷'},
  a_plate:{slot:'a',cls:'knight',name:'솔빛 갑옷',def:6,price:520,desc:'여명기사 전용 · 큰 어깨갑과 판금 흉갑, 정강이 보호대'},
  a_sylph:{slot:'a',mr:2,cls:'elf',name:'바람숲 갑옷',def:5,price:380,desc:'숲그림자 전용 · 푸른 경갑과 비늘 치마, 흰 목도리'},
  a_robe:{slot:'a',mr:3,cls:'mage',mpf:1,name:'별무리 갑옷',def:5,hp:20,price:360,desc:'별술사 전용 · 흰 로브와 하늘빛 앞판, 금실 허리띠'},
  s_cotton:{slot:'s',name:'무명 티셔츠',hp:10,price:20,desc:'갑옷 안에 받쳐 입는 무명 셔츠'},
  s_silk:{slot:'s',name:'비단 티셔츠',hp:25,price:90,desc:'가볍고 질긴 푸른 비단 셔츠'},
  p_cloth:{slot:'p',name:'천 바지',def:1,price:25,desc:'두툼한 천으로 지은 바지'},
  p_leather:{slot:'p',name:'가죽 바지',def:1,price:70,desc:'무릎을 덧댄 가죽 바지'},
  p_vigor:{slot:'p',pb:'hp',name:'생기가 깃든 바지',def:1,hp:20,price:650,desc:'짙은 숲빛 누빔 바지에 금빛 무릎 보호대와 녹옥 장식 · 강화 +1마다 체력 +10'},
  p_arcane:{slot:'p',pb:'mp',name:'마력이 깃든 바지',def:1,mp:20,price:650,desc:'밤하늘빛 비단 바지에 은빛 룬 무릎 보호대와 청옥 장식 · 강화 +1마다 MP +10'},
  g_leather:{slot:'g',name:'가죽 장갑',def:1,price:30,desc:'손에 잘 붙는 가죽 장갑'},
  c_wander:{slot:'c',mr:2,name:'여행자의 망토',def:1,price:90,desc:'모든 직업 · 먼 길을 걸어온 이의 두툼한 양모 망토'},
  c_ember:{slot:'c',mr:4,name:'잿불 망토',def:1,hp:15,price:420,desc:'모든 직업 · 꺼지지 않는 잿불처럼 붉은 비단에 금실 테두리'},
  c_dusk:{slot:'c',mr:7,name:'황혼 망토',def:2,hp:30,mp:10,price:1300,desc:'모든 직업 · 해 질 녘 하늘빛 겹비단, 은빛 성채 문양'},
  c_phoenix:{slot:'c',mr:10,name:'불새깃 망토',def:2,hp:45,atk:1,desc:'모든 직업 · 화산의 군주가 지키던 불새깃 망토 · 끝자락에 불씨가 일렁임'},
  g_iron:{slot:'g',name:'철 건틀릿',def:1,atk:1,price:120,desc:'철판을 이어 붙인 전투 장갑'},
  b_leather:{slot:'b',name:'가죽 장화',def:1,price:30,desc:'무릎까지 오는 승마용 장화'},
  b_iron:{slot:'b',name:'철 장화',def:1,price:110,desc:'정강이 보호대가 달린 철 장화'},
  b_elf:{slot:'b',cls:'elf',name:'바람숲 긴장화',def:2,price:120,desc:'숲그림자 전용 · 무릎까지 오는 은테 두른 장화'},
  h_sylv:{slot:'h',mr:1,cls:'elf',name:'바람숲 머리띠',def:3,price:160,desc:'숲그림자 전용 · 녹옥 잎새를 단 은빛 머리띠'},
  g_sylv:{slot:'g',cls:'elf',name:'바람숲 장갑',def:2,atk:1,price:140,desc:'숲그림자 전용 · 활시위를 당기기 좋은 얇은 가죽 장갑'},
  h_star:{slot:'h',mr:1,cls:'mage',mpf:1,name:'별무리 고깔',def:3,price:160,desc:'별술사 전용 · 금별 장식을 단 보랏빛 고깔모자'},
  g_star:{slot:'g',cls:'mage',mpf:1,name:'별무리 장갑',def:2,atk:1,price:140,desc:'별술사 전용 · 금실로 별을 수놓은 비단 장갑'},
  b_star:{slot:'b',cls:'mage',mpf:1,name:'별무리 신발',def:2,price:130,desc:'별술사 전용 · 발끝이 살짝 말린 보랏빛 신발'},
  h_guard:{slot:'h',cls:'knight',name:'솔빛 투구',def:3,price:180,desc:'여명기사 전용 · 푸른 깃장식을 단 은빛 투구'},
  g_guard:{slot:'g',cls:'knight',name:'솔빛 건틀릿',def:1,atk:1,price:160,desc:'여명기사 전용 · 푸른 테를 두른 은빛 건틀릿'},
  b_guard:{slot:'b',cls:'knight',name:'솔빛 장화',def:3,price:150,desc:'여명기사 전용 · 무릎 보호대가 달린 은빛 판금 장화'},
  /* class gear, tier 2 and tier 3 (above 솔빛 / 바람숲 / 별무리) */
  a_valor:{slot:'a',cls:'knight',set:'valor',name:'철벽 갑옷',def:7,hp:20,hpr:15,mpr:5,price:1100,desc:'여명기사 전용 · 푸른 강철 판금, 큰 어깨갑과 두꺼운 흉갑'},
  h_valor:{slot:'h',cls:'knight',set:'valor',name:'철벽 투구',def:3,hpr:10,mpr:5,price:420,desc:'여명기사 전용 · 푸른 강철 깃장식 투구'},
  g_valor:{slot:'g',cls:'knight',set:'valor',name:'철벽 건틀릿',def:2,atk:2,hpr:10,mpr:5,price:380,desc:'여명기사 전용 · 푸른 강철 건틀릿'},
  b_valor:{slot:'b',cls:'knight',set:'valor',name:'철벽 장화',def:3,hpr:10,mpr:5,price:360,desc:'여명기사 전용 · 푸른 강철 판금 장화'},
  a_dragon:{slot:'a',mr:2,cls:'knight',set:'dragon',name:'용비늘 갑옷',def:9,hp:40,hpr:25,mpr:8,price:2600,desc:'여명기사 전용 · 붉은 용비늘을 덧댄 판금'},
  h_dragon:{slot:'h',cls:'knight',set:'dragon',name:'용비늘 투구',def:4,hpr:15,mpr:8,price:900,desc:'여명기사 전용 · 붉은 비늘 투구'},
  g_dragon:{slot:'g',cls:'knight',set:'dragon',name:'용비늘 건틀릿',def:3,atk:3,hpr:15,mpr:8,price:820,desc:'여명기사 전용 · 붉은 비늘 건틀릿'},
  b_dragon:{slot:'b',cls:'knight',set:'dragon',name:'용비늘 장화',def:4,hpr:15,mpr:8,price:780,desc:'여명기사 전용 · 붉은 비늘 장화'},
  a_gale:{slot:'a',mr:3,cls:'elf',set:'gale',name:'푸른매 갑옷',def:5,hp:15,hpr:12,mpr:12,price:1000,desc:'숲그림자 전용 · 금빛 테를 두른 푸른빛 경갑과 비늘 치마'},
  h_gale:{slot:'h',mr:1,cls:'elf',set:'gale',name:'푸른매 머리띠',def:2,hpr:8,mpr:8,price:400,desc:'숲그림자 전용 · 금빛 잎새를 단 푸른빛 머리띠'},
  g_gale:{slot:'g',cls:'elf',set:'gale',name:'푸른매 장갑',def:1,atk:2,hpr:8,mpr:8,price:380,desc:'숲그림자 전용 · 금빛 장식의 푸른빛 궁수 장갑'},
  b_gale:{slot:'b',cls:'elf',set:'gale',name:'푸른매 긴장화',def:2,hpr:8,mpr:8,price:340,desc:'숲그림자 전용 · 금빛 테를 두른 푸른빛 긴장화'},
  a_moon:{slot:'a',mr:4,cls:'elf',set:'moon',name:'달그늘 갑옷',def:7,hp:30,hpr:20,mpr:20,price:2400,desc:'숲그림자 전용 · 금실로 수놓은 짙은 푸른빛 경갑'},
  h_moon:{slot:'h',mr:2,cls:'elf',set:'moon',name:'달그늘 머리띠',def:3,hpr:12,mpr:12,price:850,desc:'숲그림자 전용 · 금빛 달 보석을 박은 푸른빛 머리띠'},
  g_moon:{slot:'g',cls:'elf',set:'moon',name:'달그늘 장갑',def:2,atk:3,hpr:12,mpr:12,price:800,desc:'숲그림자 전용 · 금실 푸른빛 궁수 장갑'},
  b_moon:{slot:'b',cls:'elf',set:'moon',name:'달그늘 긴장화',def:3,hpr:12,mpr:12,price:720,desc:'숲그림자 전용 · 금빛 장식의 푸른빛 긴장화'},
  a_aurora:{slot:'a',mr:6,cls:'mage',mpf:1,set:'aurora',name:'서리빛 갑옷',def:3,hp:40,mp:20,hpr:5,mpr:15,price:1050,desc:'별술사 전용 · 서리빛 로브와 금실 허리띠'},
  h_aurora:{slot:'h',mr:2,cls:'mage',mpf:1,set:'aurora',name:'서리빛 고깔',def:1,mp:10,hpr:5,mpr:10,price:400,desc:'별술사 전용 · 서리빛 고깔모자'},
  g_aurora:{slot:'g',cls:'mage',mpf:1,set:'aurora',name:'서리빛 장갑',def:1,atk:2,hpr:5,mpr:10,price:380,desc:'별술사 전용 · 서리빛 비단 장갑'},
  b_aurora:{slot:'b',cls:'mage',mpf:1,set:'aurora',name:'서리빛 신발',def:1,hpr:5,mpr:10,price:340,desc:'별술사 전용 · 서리빛 신발'},
  a_astral:{slot:'a',mr:10,cls:'mage',mpf:1,set:'astral',name:'별그늘 갑옷',def:4,hp:70,mp:40,hpr:8,mpr:25,price:2500,desc:'별술사 전용 · 별무늬를 수놓은 보랏빛 로브'},
  h_astral:{slot:'h',mr:3,cls:'mage',mpf:1,set:'astral',name:'별그늘 고깔',def:2,mp:20,hpr:8,mpr:15,price:850,desc:'별술사 전용 · 짙은 보랏빛 고깔모자'},
  g_astral:{slot:'g',cls:'mage',mpf:1,set:'astral',name:'별그늘 장갑',def:1,atk:3,hpr:8,mpr:15,price:800,desc:'별술사 전용 · 짙은 보랏빛 비단 장갑'},
  b_astral:{slot:'b',cls:'mage',mpf:1,set:'astral',name:'별그늘 신발',def:2,hpr:8,mpr:15,price:720,desc:'별술사 전용 · 짙은 보랏빛 신발'},
  w_rune:{slot:'w',hands:1,kind:'sword',cls:'knight',name:'새벽 기사검',dmg:[2,16],price:1100,desc:'여명기사 전용 · 푸른 룬이 빛나는 한손 기사검'},
  w_dragon:{slot:'w',hands:2,kind:'sword',cls:'knight',name:'용비늘 대검',dmg:[2,26],dmgSmall:[2,23],dmgLarge:[2,29],price:2500,desc:'여명기사 전용 · +6 강화부터 공격 시 확률로 하늘에서 벼락이 떨어져요 · 붉은 용비늘 손잡이의 양손 대검'},
  bw_gale:{slot:'w',hands:2,kind:'bow',cls:'elf',name:'바람항 장궁',dmg:[2,10],price:1100,desc:'숲그림자 전용 · 바람을 머금은 금장식 푸른빛 장궁'},
  bw_moon:{slot:'w',hands:2,kind:'bow',cls:'elf',name:'달그늘 장궁',dmg:[3,13],price:2500,desc:'숲그림자 전용 · 금빛 시위를 건 푸른빛 장궁 · +6 강화부터 활을 쏠 때 확률로 맞은 적 주위에 금빛 바람이 3초 동안 휘몰아쳐요'},
  st_aurora:{slot:'w',hands:1,kind:'staff',cls:'mage',mpf:1,name:'서리빛 지팡이',dmg:[1,6],sp:3,price:1150,desc:'별술사 전용 · 한손 지팡이 · 서리빛 수정을 박은 지팡이 · 수정구나 마법서를 함께 들 수 있어요'},
  st_astral:{slot:'w',hands:1,kind:'staff',cls:'mage',mpf:1,name:'별그늘 지팡이',dmg:[1,8],sp:4,price:2600,desc:'별술사 전용 · 한손 지팡이 · 별빛이 어려 있는 보주 지팡이 · +6 강화부터 공격 시 확률로 화염이 터져요'},
  /* b363 two-hand staves (별술사): longer and heavier, held in both hands, no off-hand; more damage and spell power than the one-hand staff of the same tier */
  st_elder:{slot:'w',hands:2,kind:'staff',cls:'mage',mpf:1,name:'천년목 대지팡이',dmg:[2,7],sp:3,price:180,desc:'별술사 전용 · 양손 지팡이 · 천 년 묵은 고목을 통째로 깎아, 뒤엉킨 뿌리 속에 푸른 수정을 가둔 큰 지팡이 · 방패·보조구를 함께 들 수 없어요'},
  st_constel:{slot:'w',hands:2,kind:'staff',cls:'mage',mpf:1,name:'별무리 대지팡이',dmg:[2,9],sp:4,price:780,desc:'별술사 전용 · 양손 지팡이 · 은빛 자루 끝 금빛 초승달이 별 보석을 품고, 작은 별들이 그 둘레를 돌아요 · 방패·보조구를 함께 들 수 없어요'},
  st_polar:{slot:'w',hands:2,kind:'staff',cls:'mage',mpf:1,name:'서리빛 대지팡이',dmg:[3,11],sp:6,price:2300,desc:'별술사 전용 · 양손 지팡이 · 세 갈래 얼음 수정 날개가 서리빛 보주를 감싼 큰 지팡이 · 방패·보조구를 함께 들 수 없어요'},
  st_nebula:{slot:'w',hands:2,kind:'staff',cls:'mage',mpf:1,top:1,name:'별그늘 대지팡이',dmg:[3,14],sp:7,desc:'별술사 전용 · 양손 지팡이 · 금빛 두 고리가 엇갈려 도는 속에 보랏빛 별무리가 소용돌이치는 대지팡이 · +6 강화부터 공격 시 확률로 화염이 터져요 · 방패·보조구를 함께 들 수 없어요'},
  /* b363 별술사 off-hand (방패 칸): crystal orbs lean to MP and spell power, spell books to AC and HP */
  of_orb1:{slot:'sh',kind:'orb',cls:'mage',mpf:1,name:'맑은 수정구',def:1,mp:10,price:90,desc:'별술사 전용 · 보조구 · 왼손 위에 떠서 천천히 도는 맑은 수정 구슬'},
  of_book1:{slot:'sh',mr:1,kind:'book',cls:'mage',mpf:1,name:'견습 마법서',def:1,hp:15,price:90,desc:'별술사 전용 · 보조구 · 가죽 장정에 놋쇠 모서리를 댄 첫 주문서'},
  of_orb2:{slot:'sh',kind:'orb',cls:'mage',mpf:1,name:'여명 수정구',def:1,mp:20,sp:1,mpr:5,price:520,desc:'별술사 전용 · 보조구 · 금빛 받침 위에 별빛이 맴도는 수정구'},
  of_book2:{slot:'sh',mr:2,kind:'book',cls:'mage',mpf:1,name:'별자리 마법서',def:2,hp:30,mpr:5,price:520,desc:'별술사 전용 · 보조구 · 남빛 표지에 금실 별자리를 수놓은 주문서'},
  of_orb3:{slot:'sh',kind:'orb',cls:'mage',mpf:1,name:'서리빛 수정구',def:1,mp:35,sp:2,mpr:10,price:1400,desc:'별술사 전용 · 보조구 · 은빛 고리 둘이 감싼 서리빛 수정구'},
  of_book3:{slot:'sh',mr:3,kind:'book',cls:'mage',mpf:1,name:'서리빛 마법서',def:2,hp:50,sp:1,mpr:8,price:1400,desc:'별술사 전용 · 보조구 · 얼음빛 수정 표지에 은 자물쇠를 채운 주문서'},
  of_orb4:{slot:'sh',kind:'orb',cls:'mage',mpf:1,top:1,name:'별그늘 수정구',def:1,mp:50,sp:3,mpr:15,desc:'별술사 전용 · 보조구 · 금빛 별 고리 셋이 엇갈려 도는 속에 보랏빛 별무리가 소용돌이치는 수정구'},
  of_book4:{slot:'sh',mr:4,kind:'book',cls:'mage',mpf:1,top:1,name:'별그늘 마법서',def:3,hp:70,sp:2,mpr:12,desc:'별술사 전용 · 보조구 · 밤하늘빛 표지에 금빛 별무늬와 보라색 보석을 박고, 책장이 스스로 빛나는 마법서'},
  /* pauldrons (견갑): one of three kinds per class; from +3 every enhancement step adds atk +1, hp +20 or mp +20 */
  u_k_atk:{slot:'u',cls:'knight',ub:'atk',name:'사자갈기 견갑',def:1,atk:1,price:900,desc:'여명기사 전용 · 붉은 강철 판금에 금빛 사자갈기 장식 · +3 강화부터 강화마다 공격력 +1'},
  u_k_hp:{slot:'u',cls:'knight',ub:'hp',name:'성벽 견갑',def:2,hp:20,price:900,desc:'여명기사 전용 · 녹옥을 박은 두툼한 3겹 판금 · +3 강화부터 강화마다 체력 +20'},
  u_k_mp:{slot:'u',cls:'knight',ub:'mp',name:'서약 견갑',def:1,mp:15,price:900,desc:'여명기사 전용 · 청옥 서약석을 박은 푸른 판금 · +3 강화부터 강화마다 MP +20'},
  u_e_atk:{slot:'u',cls:'elf',ub:'atk',name:'매깃 견갑',def:1,atk:1,price:880,desc:'숲그림자 전용 · 붉은 잎새 경갑과 흰 매 깃털 · +3 강화부터 강화마다 공격력 +1'},
  u_e_hp:{slot:'u',cls:'elf',ub:'hp',name:'고목 견갑',def:1,hp:20,price:880,desc:'숲그림자 전용 · 천년 고목 껍질을 겹친 녹빛 잎새 경갑 · +3 강화부터 강화마다 체력 +20'},
  u_e_mp:{slot:'u',cls:'elf',ub:'mp',name:'이슬잎 견갑',def:1,mp:15,price:880,desc:'숲그림자 전용 · 이슬 보석을 단 푸른 잎새 경갑 · +3 강화부터 강화마다 MP +20'},
  u_m_atk:{slot:'u',cls:'mage',mpf:1,ub:'atk',name:'별조각 견갑',def:1,atk:1,price:880,desc:'별술사 전용 · 붉은 별조각 수정과 금빛 초승달 고리 · +3 강화부터 강화마다 공격력 +1'},
  u_m_hp:{slot:'u',cls:'mage',mpf:1,ub:'hp',name:'수호진 견갑',def:1,hp:20,price:880,desc:'별술사 전용 · 녹옥 수호진을 수놓은 비단 망토 견갑 · +3 강화부터 강화마다 체력 +20'},
  u_m_mp:{slot:'u',cls:'mage',mpf:1,ub:'mp',name:'마력샘 견갑',def:1,mp:20,price:880,desc:'별술사 전용 · 마력이 샘솟는 청옥 수정 견갑 · +3 강화부터 강화마다 MP +20'},
  r_power:{slot:'r',name:'힘의 반지',atk:2,price:120,desc:'붉은 보석이 박힌 반지'},
  r_guard:{slot:'r',name:'수호의 반지',def:1,price:120,desc:'푸른 보석이 박힌 반지'},
  r_life:{slot:'r',name:'생명의 반지',hp:30,price:150,desc:'초록 보석이 박힌 반지'},
  n_bone:{slot:'n',name:'뼈 조각 목걸이',hp:15,price:90,desc:'사냥꾼들이 부적으로 거는 목걸이'},
  e_copper:{slot:'e',name:'구리 귀걸이',def:1,price:80,desc:'가볍고 튼튼한 구리 귀걸이'},
  r_pulse:{slot:'r',set:'pulse',name:'숨결의 반지',hpr:60,hp:15,price:450,desc:'숨결처럼 빛이 오르내리는 녹색 보석. 체력이 빨리 차올라요'},
  n_pulse:{slot:'n',set:'pulse',name:'숨결의 목걸이',hp:50,price:520,desc:'생명의 기운을 품은 녹옥 목걸이'},
  e_pulse:{slot:'e',set:'pulse',name:'숨결의 귀걸이',hpr:40,price:380,desc:'은은한 녹빛 물방울 귀걸이'},
  r_fury:{slot:'r',set:'fury',name:'전장의 반지',atk:4,price:500,desc:'핏빛 홍옥이 박힌 전사의 반지'},
  n_fury:{slot:'n',set:'fury',name:'전장의 목걸이',atk:2,hp:20,price:560,desc:'송곳니 모양 홍옥 목걸이'},
  e_fury:{slot:'e',set:'fury',name:'전장의 귀걸이',atk:2,price:420,desc:'불꽃처럼 흔들리는 홍옥 귀걸이'},
  r_spring:{slot:'r',set:'spring',name:'달샘의 반지',mpr:60,mp:10,price:450,desc:'맑은 청옥. 마나가 샘처럼 솟아요'},
  n_spring:{slot:'n',set:'spring',name:'달샘의 목걸이',mp:40,price:520,desc:'깊은 호수 빛 청옥 목걸이'},
  e_spring:{slot:'e',set:'spring',name:'달샘의 귀걸이',mpr:40,price:380,desc:'물결무늬 청옥 귀걸이'}
};
const SETS={valor:{name:'철벽',max:4,4:{atk:5,hp:40,hpf:5,mpf:5}},dragon:{name:'용비늘',max:4,4:{atk:8,hp:80,hpf:8,mpf:8}},gale:{name:'푸른매',max:4,4:{atk:5,hp:40,hpf:5,mpf:5}},moon:{name:'달그늘',max:4,4:{atk:8,hp:80,hpf:8,mpf:8}},aurora:{name:'서리빛',max:4,4:{atk:5,hp:40,hpf:5,mp:30,mpf:7}},astral:{name:'별그늘',max:4,4:{atk:8,hp:80,hpf:8,mp:30,mpf:10}},pulse:{name:'숨결',2:{hp:25,hpr:20},3:{hp:60,hpr:60}},fury:{name:'전장',2:{atk:2},3:{atk:5}},spring:{name:'달샘',2:{mp:15,mpr:20},3:{mp:30,mpr:60}}};
let P={cls:'knight',lv:10};const INV={eq:{}};const baseK=k=>k?k.split('+')[0]:k,enhK=k=>k?+(k.split('+')[1]||0):0,IT=k=>k?ITEMS[baseK(k)]:null,wpn=()=>IT(INV.eq.w);
const setCount=()=>{const c={};const seen=new Set();for(const s of['r1','r2','n','e','h','g','b','a']){const it=IT(INV.eq[s]);if(it&&it.set&&(!it.cls||it.cls==P.cls)){const kk=it.set+':'+it.slot;if(seen.has(kk))continue;seen.add(kk);c[it.set]=(c[it.set]||0)+1}}return c};
const setBonus=k=>{let t=0;const c=setCount();for(const st in c){const n=Math.min(SETS[st].max||3,c[st]);const b=SETS[st][n];if(b&&b[k])t+=b[k]}return t};
const armAtk=e=>Math.max(0,e-8),accHi=e=>Math.max(0,e-6),earHp=(it,e)=>it&&(it.slot=='e'||it.slot=='n')?2*accHi(e):0,neckAtk=(it,e)=>it&&(it.slot=='n'||it.slot=='e'||it.slot=='r')?accHi(e):0,enhHi=e=>Math.max(0,Math.min(e,8)-4)+2*Math.max(0,e-8),isArmEnh=it=>it&&!it.dmg&&(it.def||it.slot=='s')&&!['r','n','e'].includes(it.slot),accV=(v,k,e)=>!v||!e?v||0:k=='atk'?v+Math.floor((e+1)/2):v+Math.max(e,Math.round(v*.15*e)),uBon=(it,e)=>it&&it.ub&&e>2?(e-2)*(it.ub=='atk'?1:20):0,sv=(it,k,e)=>['r','n','e'].includes(it.slot)?accV(it[k],k,e):(it[k]||0)+(it.ub==k?uBon(it,e):0)+(it.pb==k?10*Math.max(0,e):0);
const COMMON_MP=new Set(['st_oak','st_star','of_orb1','of_book1','h_star','a_robe','g_star','b_star']);
const gearSum=(k,recoveryScale=1,weaponScale=recoveryScale)=>{let t=0;for(const s in INV.eq){const it=IT(INV.eq[s]);if(it&&it[k])t+=sv(it,k,enhK(INV.eq[s]))*(k==='mpf'&&(recoveryScale!==1||weaponScale!==1)&&COMMON_MP.has(baseK(INV.eq[s]))?(it.slot==='w'||it.slot==='sh'?weaponScale:recoveryScale):1);if(k=='atk'&&it&&it.dmg)t+=enhHi(enhK(INV.eq[s]));if(k=='hp'&&isArmEnh(it))t+=10*enhHi(enhK(INV.eq[s]));if(k=='def'&&isArmEnh(it))t+=enhK(INV.eq[s]);if(k=='atk'&&isArmEnh(it))t+=armAtk(enhK(INV.eq[s]));if(k=='atk')t+=neckAtk(it,enhK(INV.eq[s]));if(k=='hpr')t+=earHp(it,enhK(INV.eq[s]))}return t+setBonus(k)};
const EARLY_BOLTS=Object.freeze(Array.from({length:5},(_,i)=>Object.freeze([Math.min(9,7+i),Math.min(18,14+i)])));
const SPDICE={bolt:[9,18],farrow:[12,30],thunder:[10,34],brain:[30,60]},commonBoltDice=()=>wpn()===ITEMS.st_oak||wpn()===ITEMS.st_star?EARLY_BOLTS[Math.min(4,Math.floor(Math.max(0,P.lv-10)/5))]:SPDICE.bolt,staffSP=(it,e=0)=>it&&it.sp?it.sp+(it.dmg?(it===ITEMS.st_star?Math.floor(1.5*Math.min(e,3))+Math.max(0,Math.floor(e/2)-1):Math.floor(e/2)):0):0,spW=()=>staffSP(wpn(),enhK(INV.eq.w)),spellBonus=()=>Math.floor(P.lv/4)+spW()+((IT(INV.eq.sh)||{}).sp||0)+gearSum('atk')+(P.cls=='mage'&&P.buffs&&P.buffs.some(b=>b.kind=='star'&&b.t>0)?3:0)+(window.J2?J2.sp():0);
const BAL_ASPD={dagger:.8,one:.9,two:1.05,bow:.62,staff:1.2};
const bowCd=it=>(it===ITEMS.bw_hunt||it===ITEMS.bw_elven)?.78:BAL_ASPD.bow;
const MHX=1,acCut=()=>({elf:1/3,mage:.2})[P.cls]||.5;
const EARLY_DAMAGE=Object.freeze({8:.92,9:.86,10:.74,11:.74,12:.74,13:.74,14:.74,15:.76,16:.77,17:.86,18:.94});
const earlyDamage=t=>t.boss||t.guard?1:(EARLY_DAMAGE[t.lv]||1);
const earlyAC=t=>acCut()+Math.min(1,(1-earlyDamage(t))/.26)*(({elf:.155,mage:.21})[P.cls]||0);
let df=15;const defP=()=>df;const nightUD=m=>!!m.night,UDN={atk:1.3};let seq=[.2,.7],ii=0;const R=()=>seq[ii++%seq.length];
function mobBlow(m,k,mag){const lv=Math.max(1,m.t.lv|0),w=Math.min(1.45,Math.max(.7,m.t.atk/(4.6*lv+2)))*(m.t.boss?1.8:1),str=Math.min(30,11+lv/5)*w;
  const raw=(Math.floor(R()*lv)+str/2+1)*k*MHX*(nightUD(m)?UDN.atk:1),cut=mag?0:Math.floor(R()*(Math.floor((10+defP())*earlyAC(m.t))+1));return Math.max(1,Math.round(raw*earlyDamage(m.t)-cut))}
function baseBlow(m,k,mag){const lv=Math.max(1,m.t.lv|0),w=Math.min(1.45,Math.max(.7,m.t.atk/(4.6*lv+2)))*(m.t.boss?1.8:1),str=Math.min(30,11+lv/5)*w;
  const raw=(Math.floor(R()*lv)+str/2+1)*k*MHX*(nightUD(m)?UDN.atk:1),cut=mag?0:Math.floor(R()*(Math.floor((10+defP())*acCut())+1));return Math.max(1,Math.round(raw-cut))}
const results=[];const ok=(n,b)=>{if(!b)throw Error(n);results.push(n)};const sets=[['knight','h_guard','a_plate','g_guard','b_guard','w_knight','sh_kite'],['elf','h_sylv','a_sylph','g_sylv','b_elf','bw_elven',null],['mage','h_star','a_robe','g_star','b_star','st_star','of_orb1']];const eq=(c,e)=>{P.cls=c[0];INV.eq=Object.fromEntries(['h','a','g','b','w','sh'].map((k,i)=>[k,c[i+1]?(c[i+1]+(e?'+'+e:'')):null]))};for(const c of sets)for(let e=0;e<=3;e++){eq(c,e);ok(c[0]+' +'+e+' set bonus disabled',!Object.keys(setCount()).length&&setBonus('atk')===0&&setBonus('mp')===0&&gearSum('hpf')===0);if(c[0]==='mage'){ok('mage MP total unchanged +'+e,gearSum('mpf')===6&&Math.abs(gearSum('mpf',.20,.65)-2.1)<1e-10&&Math.abs(gearSum('mpf',.10,.45)-1.3)<1e-10);ok('mage SP step +'+e,staffSP(wpn(),e)===[2,3,5,6][e]);ok('mage damage early +'+e,commonBoltDice().join(',')==='7,14')}}eq(sets[2],0);INV.eq.h=INV.eq.a=INV.eq.g=INV.eq.b=null;ok('early weapon/offhand MP fight and move',Math.abs(gearSum('mpf',.10,.45)-.9)<1e-10&&Math.abs(gearSum('mpf',.20,.65)-1.3)<1e-10);INV.eq.w='st_aurora';ok('future staff bolt original',commonBoltDice().join(',')==='9,18');for(const cls of ['knight','elf','mage']){P.cls=cls;for(const mag of [0,1])for(const t of [{lv:19,atk:88},{lv:15,atk:64,boss:true},{lv:12,atk:44,guard:true},{lv:4,atk:12}]){for(let j=0;j<30;j++){seq=[j/30,((j*13)%30)/30];ii=0;const x=mobBlow({t},1,mag);ii=0;const y=baseBlow({t},1,mag);ok('unaffected '+cls+' '+t.lv+' '+mag+' '+j,x===y)}}}P.cls='knight';ok('early 13 scale .74',earlyDamage({lv:13})===.74&&earlyAC({lv:13})===.5);P.cls='elf';ok('elf early AC',Math.abs(earlyAC({lv:13})-(1/3+.155))<1e-10);P.cls='mage';ok('mage early AC',Math.abs(earlyAC({lv:13})-.41)<1e-10);ok('future sets still exist',!!SETS.valor&&!!SETS.aurora);
const baseAtk=()=>Math.floor((({elf:.45,mage:.4})[P.cls]||.5)*P.lv)+(P.cls==='knight'?3:0);
const mageRecoveryStep=()=>P.cls==='mage'?Math.min(6,Math.floor(Math.max(0,P.lv-10)/5)):0,mpTickMax=()=>64-4*mageRecoveryStep();
const RGST={squire:[14,10],knight:[18,9],elf:[13,14],mage:[12,18]},RGLV=[30,25,20,16,14,12,11,10,9,3,2];
const BAL_MPR={wis:w=>w>=19?4:w>=17?3:w>=15?2:1,town:1,pot:w=>P.cls=='knight'?2:w<=12?1:w-11,potSec:300,potMax:6};
let time=0;const town=()=>false,maxHp=()=>1e6,maxMp=()=>1e6;
function regenTick(dt){if(P.dead)return;const[con,wis]=RGST[P.cls]||RGST.squire,inTown=town(P.x,P.y),fight=time-(P.lastAtk??-9)<1.2||P.last<1.2;
  const pt=(fight?1:P.moving?2:4)*dt;P.rgH=(P.rgH||0)+pt;P.rgM=(P.rgM||0)+pt;
  const lvI=P.lv>=30&&P.cls=='knight'?10:Math.min(10,P.lv)-1,hMax=RGLV[lvI]*4;
  if(P.rgH>=hMax){P.rgH-=hMax;if(P.rgH>hMax)P.rgH=0;const mb=P.lv>11&&con>=14?Math.min(14,con-12):1;
    const v=(Math.floor(R()*mb)+1+Math.max(1,con-10)+(inTown?5:0))*(1+gearSum('hpr')/100);P.hp=Math.min(maxHp(),P.hp+Math.round(v))}
  const mMax=mpTickMax();if(P.rgM>=mMax){P.rgM-=mMax;if(P.rgM>mMax)P.rgM=0;const v=(BAL_MPR.wis(wis)+mageRecoveryStep()+(inTown?BAL_MPR.town:0)+(P.buffs.some(b=>b.kind=='mana'&&b.t>0)?BAL_MPR.pot(wis):0))*(1+gearSum('mpr')/100)*(P.cls=='mage'&&P.buffs&&P.buffs.some(b=>b.kind=='star'&&b.t>0)?1.5:1);P.mp=Math.min(maxMp(),P.mp+Math.round(v))}
  P.hp=Math.min(maxHp(),P.hp+gearSum('hpf')*dt);P.mp=Math.min(maxMp(),P.mp+gearSum('mpf',fight?.10:P.moving?.20:1,fight?.45:P.moving?.65:1)*dt)}

for(const cls of ['knight','elf','mage','squire'])for(let lv=1;lv<=49;lv++){P={cls,lv};ok('base atk '+cls+' '+lv,baseAtk()===Math.floor((({elf:.45,mage:.4})[cls]||.5)*lv)+(cls==='knight'?3:0));ok('MP tick cap '+cls+' '+lv,mpTickMax()===(cls==='mage'?Math.max(40,64-4*Math.floor(Math.max(0,lv-10)/5)):64));}
P={cls:'mage',lv:10};INV.eq.w='st_star';const dice=[[10,'7,14'],[15,'8,15'],[20,'9,16'],[25,'9,17'],[30,'9,18'],[40,'9,18']];for(const [lv,expected] of dice){P.lv=lv;ok('spell dice Lv'+lv,commonBoltDice().join(',')===expected)}
ok('common bow interval',bowCd(ITEMS.bw_elven)===.78&&bowCd(ITEMS.bw_hunt)===.78);ok('future bow unchanged',bowCd(ITEMS.bw_gale)===.62);ok('future sword retains higher expected dice',(ITEMS.w_knight.dmg[0]+ITEMS.w_knight.dmg[1])<(ITEMS.w_rune.dmg[0]+ITEMS.w_rune.dmg[1]));
function regenRun(cls,lv,mode){INV.eq={};P={cls,lv,hp:0,mp:0,rgM:0,rgH:0,lastAtk:-999,last:mode==='fight'?0:99,moving:mode==='walk',buffs:[],dead:false};for(let i=0;i<640;i++){time=i*.25;regenTick(.25)}return P.mp}
const naturalMP={};for(const cls of ['knight','elf','mage']){naturalMP[cls]={};for(const mode of ['stand','walk','fight']){const lo=regenRun(cls,10,mode),hi=regenRun(cls,40,mode);naturalMP[cls][mode]=[lo,hi];ok('real MP growth '+cls+' '+mode,cls==='mage'?hi>lo:hi===lo)}}
ok('mage naked stationary no-set regen 10/40',naturalMP.mage.stand.join(',')==='30,144');
window.qaResult={passed:results.length,ok:true,naturalMP};console.log(JSON.stringify(window.qaResult));
