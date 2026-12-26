# 손맛 온라인 소리 출처

통합 시험판의 현재 기본 재생 설정은 SOUND-QA.md를 따른다. 아래의 시험 옵션과 보류 기록은 제작 당시 기준이다. 비교용 WAV 세 곡은 기존 시험 브랜치에 보존한다.

음원은 두 갈래입니다. 처음부터 쓰던 소리와 대부분의 새 소리는 CC0(퍼블릭 도메인)로 공개된 원본을 다듬고 섞은 것입니다. 상업적 이용과 수정이 자유롭고 표기 의무도 없지만, 고마움의 뜻으로 출처를 남깁니다.
시험 브랜치에는 OpenAI Sound로 만든 음원도 있습니다. 이것은 CC0가 아니며 상업 이용 확답 전에는 정식 배포하지 않습니다(목록: `audio/LICENSE-OPENAI-FILES.csv`). `hit_spirit1~3`의 바람 소리(Organic Wooshes)도 이용 조건을 확인하지 못해 조건부입니다. 2026-12-26의 확인 결과: `audio/LICENSE-REVIEW-R1.md`.
원본은 OpenGameArt 항목이며, 이번 작업에서는 GitHub 미러(zuujis-cc0/opengameart-music-*, Robj1925/free-sfx-library)에서 받았습니다.

파일마다 섞은 원본은 `audio/SOURCES-FILES.csv`에 있습니다. 413개가 모두 있으며, 원본을 어디까지 확인했는지는 "추적 수준" 칸에 적었습니다.

## 배경음 (audio/bgm, MP3 96 kbps, 음량 -17 LUFS로 통일)

| 파일 | 쓰이는 곳 | 곡 | 작곡 | 원본 |
| --- | --- | --- | --- | --- |
| title.mp3 | 앱 첫 화면 (로그인/타이틀) | A Legend Will Rise (Orchestral) | CodeManu | https://opengameart.org/content/a-legend-will-rise-orchestral |
| town.mp3 | 솔빛 마을 | Medieval: Harvest Season | RandomMind | https://opengameart.org/content/medieval-harvest-season |
| harbor.mp3 | 바람항 (나루 마을, 선착장) | Town Theme RPG | cynicmusic | https://opengameart.org/content/town-theme-rpg |
| ember.mp3 | 잿불 마을 | Medieval: King's Feast | RandomMind | https://opengameart.org/content/medieval-kings-feast |
| meadow.mp3 | (지금은 안 씀) | Medieval: Exploration | RandomMind | https://opengameart.org/content/medieval-exploration |
| rejoice.mp3 | 초보 사냥터: 이끼 들판, 솔빛 들녘, 가시덤불 숲, 용기의 평원, 무너진 감시탑 (빌드 570, 음량 -16.5 LUFS) | Medieval: Rejoicing | RandomMind | https://opengameart.org/content/medieval-rejoicing |
| plains.mp3 | (빌드 570부터 안 씀, `?snd=0`에서만) 초보 사냥터: 이끼 들판, 솔빛 들녘, 가시덤불 숲, 용기의 평원, 무너진 감시탑 | Pretty Maiden – medieval/fantasy game cheerful opening | Mageonduty | https://opengameart.org/content/pretty-maiden-medievalfantasy-game-cheerful-opening |
| field.mp3 | (지금은 안 씀) | Fantasy - Grasslands | Doge | https://opengameart.org/content/fantasy-grasslands |
| thicket.mp3 | (지금은 안 씀) | Happy Forest! (36초 루프를 4번 이어 붙임) | 1khaled_khalil1 | https://opengameart.org/content/happy-forest |
| forest.mp3 | (지금은 안 씀) | Dark Forest Theme | cynicmusic | https://opengameart.org/content/dark-forest-theme |
| wolf.mp3 | (지금은 안 씀) | War Horns | Eldritch Grim | https://opengameart.org/content/war-horns |
| orc.mp3 | 거친 사냥터: 거미 숲, 지하던전 입구, 늑대 지역, 오크 지역 (얼음 지역 곡이 없을 때도) | Fantasy - Battlegrounds | Doge | https://opengameart.org/content/fantasy-battlegrounds |
| desert.mp3 | 먼 땅: 사막, 오아시스, 신전, 골렘 공방, 용광로, 거인족 무덤 | Desert calmness and fighting (orchestral) – Negev Desert Loop | Dizzy Crow | https://opengameart.org/content/desert-calmness-and-fighting-orchestral-141 |
| giant.mp3 | (지금은 안 씀) | Epic March Loop | Eldritch Grim | https://opengameart.org/content/epic-march-loop |
| volcano.mp3 | 화염의 섬, 불타는 분화구 | The Fire Dragon (loop v2) | Umplix | https://opengameart.org/content/the-fire-dragon |
| sea.mp3 | 잿빛 바다 (항해 중) | Pirate's Orchestra | Dizzy Crow | https://opengameart.org/content/pirates-orchestra-208 |
| dungeon.mp3 | 어둠의 지하던전, 용기의 탑 층 안 | Great Labyrinth (Orchestral dungeon music) | MintoDog | https://opengameart.org/content/great-labyrinthorchestral-dungeon-music |

## 타격음·사망음 (audio/sfx, WAV 32 kHz 모노)

아래 샘플 여러 개를 겹치고, 낮은 쿵 소리(직접 합성)와 잔향을 더해 새로 믹싱했습니다. 38개 가운데 음원 전체의 원본이 확인된 것은 아직 없습니다. 파일별로 확인된 원본과 미확인 범위는 `audio/LICENSE-TRACE-R1.csv`에 있습니다.

- **Kenney – Impact Sounds** (CC0): 주먹/부드러운/채굴/금속/판/나무 타격 — https://kenney.nl/assets/impact-sounds
  - 2026-12-25 재확인: 공식 안내(https://kenney.nl/support)에 모든 게임 자산이 CC0이고 상업 프로젝트에 쓸 수 있다고 적혀 있음
- **rubberduck – 80 CC0 RPG SFX** (blade, creature_die, creature_slime) — https://opengameart.org/content/80-cc0-rpg-sfx
- **rubberduck – 80 CC0 creature SFX / 80 CC0 creature SFX #2** (roar, howl, grunt, hurt, troll, monster, bug, slime, die) — https://opengameart.org/content/80-cc0-creature-sfx , https://opengameart.org/content/80-cc0-creture-sfx-2
- **rubberduck – 75 CC0 breaking/falling/hit SFX** (나무·돌·금속이 부서지고 떨어지는 소리) — https://opengameart.org/content/75-cc0-breaking-falling-hit-sfx
- 영혼 타격 1~3은 CC0로 기록된 기존 재료를 조합했습니다. 각 번호의 `wep/back_b`, `wep/miss_a`, `mob/spirit_c`에 `mob/stone_d2`, `mob/stone_c1`, `mob/stone_d3`의 저음을 순서대로 더했습니다. 시험 브랜치 554062a의 `tools/build_spirithit.py`로 재현했습니다. 이전 Organic Wooshes 녹음은 음량 비교에만 사용했습니다.

| 파일 | 몬스터 몸 종류 |
| --- | --- |
| hit_flesh1-3 | 고블린·오크·늑대·멧돼지·좀비 등 살이 있는 몬스터 |
| hit_hard1-3 | 돌·수정 골렘, 가고일 |
| hit_metal1-3 | 철 골렘, 철갑 전갈 |
| hit_bone1-3 | 해골 |
| hit_slime1-3 | 슬라임 |
| hit_shell1-3 | 거미·전갈·벌레 |
| hit_spirit1-3 | 망령·밴시·정령 |
| hit_crit | 치명타 때 위에 덧입히는 소리 |
| die_big1-2, die_beast1-2, die_small1-2, die_boar, die_undead1-2 | 비명 뒤에 몸이 땅에 쓰러지는 쿵 |
| die_cute1-2 | 독포자 버섯꼬마 (귀여운 비명 + 포자 뿅 + 작은 통통 + 반짝임, cute_04/cute_09 사용) |
| die_bone, die_stone, die_metal, die_insect, die_slime | 무너지고 부서지는 소리 |

망령·정령의 사망음과 그 밖의 효과음(물약, 레벨업, 버튼 등)은 지금처럼 게임 코드에서 합성합니다.

## 피격 신음·몬스터 비명 (audio/sfx, WAV 32 kHz 모노, b318)

길이 다듬기(캐릭터 신음 0.13~0.15초, 몬스터 0.38초), 고음 깎기, 살짝 거칠게, 앞부분 정렬, 끝 페이드, 음량 맞춤만 했습니다. 모두 CC0.

- **rubberduck – 80 CC0 creature SFX #2** (human_01–08): 캐릭터 신음 vo_m1–4(human_04, 05, 06, 08), vo_f1–3(human_01, 02, 그리고 human_05를 15% 높여서) — https://opengameart.org/content/80-cc0-creture-sfx-2
- **rubberduck – 80 CC0 creature SFX** (hurt_02, hurt_03, hurt_04, grunt_01, grunt_03) 와 **80 CC0 creature SFX #2** (grunt_06, grunt_09), **80 CC0 RPG SFX** (creature_hurt_01, creature_hurt_02): 몬스터 비명 mc_small1–2, mc_big1–2, mc_beast1–2, mc_boar1–2, mc_undead1–2 — https://opengameart.org/content/80-cc0-creature-sfx , https://opengameart.org/content/80-cc0-rpg-sfx
- 받은 곳: GitHub 미러 Robj1925/free-sfx-library

| 파일 | 쓰이는 곳 |
| --- | --- |
| vo_m1–4 | 남자 캐릭터가 맞을 때 '윽' (번갈아, 같은 소리 연속 안 함) |
| vo_f1–3 | 여자 캐릭터가 맞을 때 |
| mc_small1–2 | 고블린·광부·드워프 등 작은 몬스터가 맞을 때 |
| mc_big1–2 | 오크·트롤·거인 등 큰 몬스터 |
| mc_beast1–2 | 늑대·곰·사슴 등 짐승 |
| mc_boar1–2 | 멧돼지 |
| mc_undead1–2 | 좀비·망령·구울 |

몬스터 비명은 몬스터마다 정해진 목소리 높이에 맞춰 재생 속도를 바꿔서, 같은 종류여도 작은 놈은 높게 큰 놈은 낮게 들립니다. 파일을 못 불러오면 예전처럼 게임 코드에서 합성한 소리로 대신합니다.

## 마법 소리 (audio/sfx/sp_*.wav, WAV 32 kHz 모노, b319)

아래 CC0 녹음을 잘라 겹치고, 낮은 쿵 소리, 전기 지지직, 종소리 화음 같은 합성음을 더해 새로 믹싱했습니다.

- **rubberduck – 80 CC0 RPG SFX** (spell_01, spell_02, spell_fire_03, spell_fire_05, spell_fire_07, item_gem_04) — https://opengameart.org/content/80-cc0-rpg-sfx
- **rubberduck – 100 CC0 SFX #2** (thunder_01) — https://opengameart.org/content/100-cc0-sfx-2
- **plinkfx** – Maximilian Feix (explosion-big-1, explosion-distant-1, explosion-small-1), CC0
- **Barty-Bart cc0-motion** (cc_whoosh_s), CC0
- 받은 곳: GitHub 미러 Robj1925/free-sfx-library

| 파일 | 쓰이는 곳 |
| --- | --- |
| sp_fire_cast | 화염구·불화살 시전 (불 붙는 소리) |
| sp_fire_hit | 화염구·불화살 적중 폭발 |
| sp_farrow | 불화살 한 발씩 날아갈 때 |
| sp_charge | 벼락·낙뢰 시전 (전기가 모이는 소리) |
| sp_thunder | 벼락이 떨어질 때 |
| sp_heal | 치유 |

## 성취음 (`audio/ach`, 빌드 569) · 모두 CC0 1.0, 상업적 이용 가능, 표기 의무 없음 (2026-12-23 확인)

실제 연주와 타격 녹음을 겹치고 자르고 짧은 잔향을 더함. 다시 만드는 도구: `tools/build_ach3.py`(강화 성공은 가, 나머지는 나).
파일: enh_ok 강화 성공, enh_fail 강화 실패, enh_break 장비 증발, level_up 레벨업, job1_complete 1차 전직 완료, job2_complete 2차 전직, drop_rare 희귀 장비 드롭

| 원본 | 쓴 소리 | 주소 |
| --- | --- | --- |
| VCSL (Versilian Community Sample Library) | 하프, 튜블러 벨, 글로켄슈필, 파이프오르간, 모루, 브레이크 드럼, 심벌, 큰북 | https://github.com/sgossner/VCSL |
| VSCO 2 Community Edition (Versilian Studios) | 호른, 트럼펫, 트롬본, 튜바, 바이올린, 비올라, 첼로, 팀파니, 윈드차임 | https://github.com/sgossner/VSCO-2-CE |
| Blacksmith's Hammer | 강화 실패 | https://opengameart.org/content/blacksmiths-hammer |
| rubberduck, 100 CC0 metal and wood SFX | 강화 실패, 장비 증발 | https://opengameart.org/content/100-cc0-metal-and-wood-sfx |
| rubberduck, 75 CC0 breaking / falling / hit SFX | 장비 증발 | https://opengameart.org/content/75-cc0-breaking-falling-hit-sfx |

## 몬스터 공격음·캐릭터 피격 목소리·활 (audio/mob, audio/hero, 빌드 580)

모두 CC0 실제 녹음을 자르고 겹쳐 만들었습니다. 전자 합성음은 쓰지 않았습니다. 묶음 c는 ChatGPT v2, d는 v3, e는 새 활, h는 여명기사 남자입니다.

- RPG male adventurer voice clips · wolfwoot — https://opengameart.org/content/voice-clip-pack-male-adventurer-rpg
- Female RPG voice starter pack · cicifyre — https://opengameart.org/content/female-rpg-voice-starter-pack
- Male grunt, yelling · HaelDB — https://opengameart.org/content/male-gruntyelling-sounds
- 15 vocal male strain, hurt · qubodup — https://opengameart.org/content/15-vocal-male-strainhurtpainjump-sounds
- Hurt sound effects · EZduzziteh — https://opengameart.org/content/hurt-sound-effects
- Gorilla sounds · AntumDeluge — https://opengameart.org/content/gorilla-sounds
- Big scary troll · Darsycho — https://opengameart.org/content/big-scary-troll-sounds
- Monster snarls · Darsycho — https://opengameart.org/content/monster-snarls
- Ghost voices · qubodup — https://opengameart.org/content/ghost-monster-voice-moaning-growling
- 75 CC0 breaking SFX · rubberduck — https://opengameart.org/content/75-cc0-breaking-falling-hit-sfx
- 37 hits and punches · Independent.nu — https://opengameart.org/content/37-hitspunches
- Skeleton SFX · Colodical — https://opengameart.org/content/skeletonsfxshortpack
- Catching fire · themightyglider — https://opengameart.org/content/catching-fire
- 80 CC0 creature SFX · rubberduck — https://opengameart.org/content/80-cc0-creature-sfx
- 80 CC0 creature SFX 2 · rubberduck — https://opengameart.org/content/80-cc0-creture-sfx-2
- 80 CC0 RPG SFX · rubberduck — https://opengameart.org/content/80-cc0-rpg-sfx
- 25 CC0 mud SFX · rubberduck — https://opengameart.org/content/25-cc0-mud-sfx
- 100 CC0 metal and wood SFX · rubberduck — https://opengameart.org/content/100-cc0-metal-and-wood-sfx
- Swish, bamboo stick · qubodup — https://opengameart.org/content/swish-bamboo-stick-weapon-swhoshes
- Dog snarl, grunt, grumble · qubodup — https://opengameart.org/content/dog-snarl-grunt-grumble
- Ghost breath · qubodup — https://opengameart.org/content/ghost-breath
- Battle sound effects · artisticdude — https://opengameart.org/content/battle-sound-effects
- Bear growls · U.S. Fish & Wildlife Service, AntumDeluge — https://opengameart.org/content/bear-growls
- Bones 2 · AntumDeluge — https://opengameart.org/content/bones-2
- Dog growl · bonebrah — https://opengameart.org/content/dog-growl
- 16 monster growls · StarNinjas — https://opengameart.org/content/16-monster-growls
- Weapons and apparel · Vehicle — https://opengameart.org/content/fantasy-weapons-and-apparel-sfx-library
- Wet squish impacts · Independent.nu — https://opengameart.org/content/8-wet-squish-slurp-impacts
- Moving boulder · themightyglider — https://opengameart.org/content/moving-boulder
- Breaking rock · themightyglider — https://opengameart.org/content/breaking-rock
- Magic spell SFX · JaggedStone — https://opengameart.org/content/magic-spell-sfx

## 무기 휘두르는 소리와 늑대 비명 (audio/wep, 빌드 585)

모두 CC0 실제 녹음을 자르고 겹치고 빠르기를 바꿔 만들었습니다(`tools/build_weapon.py`, `tools/build_wolfcry.py`). 전자 합성음은 쓰지 않았습니다.

- Swish, bamboo stick · qubodup — https://opengameart.org/content/swish-bamboo-stick-weapon-swhoshes
- Swishes sound pack · artisticdude — https://opengameart.org/content/swishes-sound-pack
- Battle sound effects · artisticdude — https://opengameart.org/content/battle-sound-effects
- 80 CC0 RPG SFX · rubberduck — https://opengameart.org/content/80-cc0-rpg-sfx
- Weapons and apparel · Vehicle — https://opengameart.org/content/fantasy-weapons-and-apparel-sfx-library
- 9 dog sounds (늑대 비명) — https://opengameart.org/content/dog-sounds

## 사운드 1차 묶음 (audio/pack1, 시험 브랜치 전용)

로그인 음악과 사막 몬스터 3종의 공격·명중 효과음은 OpenAI Sound로 생성한 뒤 게임용으로 편집했습니다. CC0가 아니며, 상업 게임 이용은 가능하다는 근거를 받았지만 최종 확인 전이고, 출처 표기가 필수라는 문구는 찾지 못했습니다(`audio/OPENAI-SOUND-TERMS.md`). 자세한 기록: `audio/pack1/LICENSES.md`

효과음 6종의 수정본 R2는 `audio/pack1r2/`에 있으며 조건은 같습니다. 자세한 기록: `audio/pack1r2/LICENSES.md`

신규 음악 9곡(`audio/bgm/sm_r2_*.mp3`, 시험 브랜치 전용, `?bgm9=1`에서만 재생)도 OpenAI Sound로 만들었고 조건은 같습니다. 자세한 기록: `audio/pack2/LICENSES.md`

보스전 곡의 수정본 `audio/bgm/sm_r3_boss.mp3`도 같은 원본을 다시 편집한 것이고 조건은 같습니다. 자세한 기록: `audio/pack3/LICENSES.md`

잿불, 던전, 초원 곡의 수정본 `audio/bgm/sm_ab1_*.mp3`(시험 브랜치 전용, `?bgm9=1`의 기본 곡)와 비교용 원본 `sm_ab1_*.wav`(`?ab1=wav`)도 같은 원본을 다시 편집한 것이고 조건은 같습니다. 자세한 기록: `audio/pack4/LICENSES.md`, `audio/pack5/LICENSES.md`

신규 무기 효과음 10개(`audio/sonmat_new/weapons/*.wav`, 시험 브랜치 전용, `?nw=1`에서만 재생)도 OpenAI Sound로 만들었고 조건은 같습니다. 상업 이용 확답 전에는 정식 배포하지 않습니다.

망령 타격음 후보(`audio/sonmat_new/monsters/spirit_hit1~3.wav`, `?sp=1`에서만 재생)는 저장소에 있는 CC0 녹음만 섞어 만들었습니다. 만든 방법: `tools/build_spirithit.py`

신규 스킬 효과음 10개(`audio/sonmat_new/skills/*.wav`, `?ns=1`에서만 재생)와 휴대폰용 음악 보정본 3곡(`audio/bgm/sm_*_mobile_r1.mp3`, `?bgm9=1`에서만 재생)도 OpenAI Sound로 만들었고 조건은 같습니다.

지팡이, 활 공격음과 양손검 명중음 R2(`audio/sonmat_new/weapons_r2/*.wav`, `?nw=4`와 `?nw=5`에서만 재생)는 OpenGameArt의 CC0 원본만 ChatGPT가 자르고 겹쳐 만들었습니다. 파일별 원본은 `audio/SOURCES-FILES.csv`에 있습니다.

스킬 효과음 R2(`audio/sonmat_new/skills_r2/*.wav`, `?ns=2`에서만 재생)와 활 공격음 R3(`audio/sonmat_new/weapons_r3/*.wav`, `?nw=6`에서만 재생)도 OpenGameArt의 CC0 원본만 ChatGPT가 가공했습니다. 활 녹음은 Ben Jaszczak과 Brian Nelson(Still North Media)이 직접 녹음한 것입니다.

화염구 명중 R3(`audio/sonmat_new/skills_r3/`, `?ns=3`), 방패치기 R1(`audio/sonmat_new/shield_r1/`, `?sb=1`), 피격음 R1(`audio/sonmat_new/player_hit_r1/`, `?ph=1`)도 제공 자료 기준 OpenGameArt의 CC0 원본입니다. 화염구 명중 R3는 R2 파일의 음역 비율만 Claude가 조정했고, 방패치기의 금속은 Vehicle(Jan Schupke), 젖은 수건은 qubodup의 녹음입니다.

화염구 명중 R4(`audio/sonmat_new/skills_r4/`, `?ns=4`)도 같은 CC0 원본(spell_fire_07, 06)에서 ChatGPT가 피크 제한 없이 다시 만들었습니다.

강화 주문 R1(`audio/sonmat_new/buff_r1/`, `?bf=1`)은 제공 자료 기준 CC0 녹음입니다. 금속은 Vehicle(Jan Schupke), 대나무는 qubodup의 녹음이고 ChatGPT가 가공했습니다.

강화 주문 R2(`audio/sonmat_new/buff_r2/`, `?bf=2`)도 같은 CC0 녹음을 ChatGPT가 다시 가공한 것입니다.

몬스터 1차 후보(`audio/sonmat_new/mon_r1/`, `?ms=1`)는 ChatGPT의 OpenAI Sound로 생성해 편집한 소리입니다. 상업 이용 조건을 확인하기 전이라 시험에만 씁니다.

몬스터 R2(`audio/sonmat_new/mon_r2/`, `?ms=2`)는 제공 자료 기준 OpenGameArt의 CC0 녹음을 ChatGPT가 겹쳐 만든 소리입니다. 만든 사람은 qubodup, StarNinjas, AntumDeluge, Vehicle(Jan Schupke)입니다. 늑대 네 파일(beast_r2_1~3, beast_fall_r2)에는 OpenAI Sound 생성음이 섞여 있어 상업 이용 조건을 확인하기 전에는 시험에만 씁니다.

지형 발소리 A, B(`audio/sonmat_new/steps_ab1/`, `?fs=a`, `?fs=b`)는 OpenAI Sound로 생성해 ChatGPT가 편집한 비교용 소리입니다. 상업 이용 조건을 확인하기 전이라 시험에만 씁니다.

발소리 C(`audio/sonmat_new/steps_c1/`, `stone_equip_c/`, `?fs=c`), 장착음 C(`stone_equip_c/equip_c1.wav`, `?eq=c`), 오크 사망 R3(`mon_r2/orc_fall_r3.wav`, `?ms=3`)는 제공 자료 기준 OpenGameArt의 CC0 녹음을 ChatGPT가 겹쳐 만든 소리입니다. 만든 사람은 qubodup, StarNinjas, AntumDeluge, Vehicle(Jan Schupke)입니다.

회색 늑대 R3(`audio/sonmat_new/mon_r2/beast_r3_1~3.wav`, `beast_fall_r3.wav`, `?ms=4`)는 Freesound의 CC0 녹음 276267(ScouseMouseJB)과 246227(lukofinc), OpenGameArt의 CC0 녹음(qubodup, AntumDeluge)을 ChatGPT가 겹쳐 만든 소리입니다. 276267은 페이지에서 CC0을 확인했고 246227은 운영자가 2026-12-26에 CC0을 확인했습니다.

금화 획득과 물약 사용 C(`audio/sonmat_new/coin_potion_c/`, `?co=c`, `?po=c`)는 제공 자료 기준 Freesound의 CC0 녹음 435780(kinglseyzissou)과 787832(RealSquink)를 ChatGPT가 편집한 소리입니다. 두 게시 페이지에서 CC0 표시를 확인했습니다.

늑대·오크 피격 반응 R2(`audio/sonmat_new/mon_r2/beast_hurt_r2.wav`, `orc_hurt_r2.wav`, `?ms=5`)는 Freesound의 CC0 녹음 276267(ScouseMouseJB)과 547195(MrFossy)를 ChatGPT가 편집한 소리입니다. 두 게시 페이지에서 CC0 표시를 확인했습니다.

모바일 음악 보정 R1 6곡(`audio/bgm/*_mobileeq_r1.mp3`, `?mq=1`)은 같은 이름의 원본 MP3(`_mobileeq_r1`을 뺀 이름)에 ChatGPT가 EQ와 고정 음량 조정만 한 것입니다. 이용 조건은 원본과 같습니다: OpenAI Sound로 만들었고, 상업 이용 확답 전에는 시험에만 씁니다. 2026-12-26에 초원, 던전, 보스전, 서리성 마을, 바람항 5곡이 채택됐고, 잿불 마을은 `sm_ember_mobile_r1.mp3`를 유지합니다. 원본과 보정본의 SHA-256은 `audio/SOURCES-FILES.csv`에 적었습니다.

금화 획득음 R1(`audio/sonmat_new/coin_r1/`, `?co=r`)은 ChatGPT가 외부 샘플 없이 프로그래밍으로 파형을 계산해 만든 수학적 합성 음원입니다(운영자 확인, 2026-12-26). OpenAI Sound 기능으로 만든 것이 아니므로 그 상업 이용 확인 대기 목록과 따로 둡니다. 별도로 CC0가 부여된 사실은 없습니다.

쓰러지는 목소리(`audio/sonmat_new/hero_dead_r1/`, 채택한 나안 `?dv=b`, 보존하는 가안 `?dv=a`)는 게임의 피격 목소리와 같은 사람의 CC0 녹음을 자르고 다듬은 소리입니다. 남자는 HaelDB(https://opengameart.org/content/male-gruntyelling-sounds), 여자는 cicifyre(https://opengameart.org/content/female-rpg-voice-starter-pack)입니다. AI 음성은 쓰지 않았습니다. 파일마다 쓴 원본은 `tools/build_herodeath.py`에 있습니다.
