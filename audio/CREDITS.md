# 손맛 온라인 음원 출처

## 이번 시험판에 적용한 효과음 54개

- 타격 22개(망령 3개 포함), 사망 16개, 몬스터 비명 10개, 마법 6개. [재료표](SFX54-SOURCES.csv)에 효과음과 망령의 공통 원료 1개를 함께 기록했습니다.
- 51개는 외부 샘플 없이 합성했습니다. 망령 1~3은 spirit_c2 녹음 조합과 각각 hit_hard 1~3 합성음을 사용합니다. 원료별 링크와 라이선스는 재료표에 있습니다.
- [제작 기록](https://github.com/ab34924879-afk/sonmat-online/tree/55199c6757f709b7c16fd36c046e3104e8a5df6a/tools)에서 sfx51.py, sfx51-targets.json, sfx83.py, sfx83.json을 확인할 수 있습니다. 파일은 웹 시험본 818da0db과 동일합니다.
- [품질 비교](SFX54-QA.csv)는 205ef70e 기준입니다. 시작 시점은 기존 QA 기록, 음량과 최대치는 양쪽 파일의 끝에 무음 0.5초를 붙여 FFmpeg ebur128으로 재측정한 값입니다. 파일 자체에 무음을 추가하지 않았습니다.

## 나머지 음원의 기존 기록

아래 내용은 이전 제작 기록입니다. 원본 페이지와 재배포 조건을 추가 확인 중이며 미러 표기만으로 모든 파일을 일괄 승인하지 않습니다.

원본은 OpenGameArt 항목이며, 이번 작업에서는 GitHub 미러(zuujis-cc0/opengameart-music-*, Robj1925/free-sfx-library)에서 받았습니다.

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

## 캐릭터 신음 7개

- **rubberduck – 80 CC0 creature SFX #2** (human_01–08): 캐릭터 신음 vo_m1–4(human_04, 05, 06, 08), vo_f1–3(human_01, 02, 그리고 human_05를 15% 높여서) — https://opengameart.org/content/80-cc0-creture-sfx-2

## 성취음 (`audio/ach`, 빌드 569) · 기존 CC0 표기 (2026-12-23 확인)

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
