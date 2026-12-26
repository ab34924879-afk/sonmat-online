> 교체 이전의 검토 기록입니다. 현재 타격·사망·피격·마법 소리 51개는 외부 샘플 없이 합성했습니다. 현재 자료는 SOURCES-FILES.csv 및 SFX51-QA.csv를 보세요.

# 라이선스 보완 기록 R1 (2026-12-26)

받은 `먼저읽기-라이선스보완.md`와 `R1-라이선스-추가6곡.csv`를 기록에 합치고, 지적된 원본을 다시 찾은 결과입니다. 음원 파일과 음량은 바꾸지 않았습니다. 법률 검토가 아닙니다.

**현재 상태: 정식 배포 보류.** 남은 이유는 세 가지입니다. OpenAI Sound의 상업 이용 확답, Organic Wooshes의 이용 조건, 타격음과 사망음에 섞인 미확인 소리입니다.

## 1. 집계
- 빌드 624 표 276건에 R1 6곡을 더해 282건, OpenAI Sound 계열은 35건입니다.
- 35건의 쓰임: 채택된 시험 조합에서 재생 15(12월 26일에 채택된 음악 R1 5곡 포함), 채택된 R1의 원본 보존 5, 비교용과 이전 버전 12(잿불 마을 R1 포함), 재생하지 않는 보존용 WAV 3.
- 그 뒤에 더한 파일까지 세면 저장소의 음원은 398개이고, OpenAI Sound로 만들었거나 섞인 것은 80개(섞인 것 4개 포함)입니다. 채택된 시험 조합에서 재생되는 것은 30개입니다(12월 26일에 늑대와 오크의 피격 반응 두 개가 CC0 녹음으로 바뀌어 32개에서 줄었습니다). 전체 목록: `audio/LICENSE-OPENAI-FILES.csv`.
- 채택된 시험 조합은 `?bgm9=1&mq=1&nw=6&ns=4&sb=1&ph=1&bf=2&fs=c&eq=c&co=r&po=c&ms=5&dv=b`입니다. 저장소의 음원은 그 뒤에 금화 획득음 R1 3개와 쓰러지는 목소리 12개(나안 6개 채택, 가안 6개 보존)가 더해져 413개입니다.
- **금화 획득음 R1 3개(`audio/sonmat_new/coin_r1/`)는 OpenAI Sound 상업 이용 확인 대기 목록에 넣지 않습니다.** 운영자 확인(2026-12-26): OpenAI Sound 기능을 쓰지 않고, 외부 샘플 없이 프로그래밍으로 파형을 계산한 수학적 합성 음원입니다. 별도로 CC0가 부여된 사실은 없으므로 CC0로 적지 않습니다.

- **398개와 382개의 차이 16개:** 표 세 개를 합치면 382개였고, 빠진 16개는 모두 처음부터 있던 CC0 배경음악입니다(desert, dungeon, ember, field, forest, giant, harbor, meadow, orc, rejoice, sea, thicket, title, town, volcano, wolf). `CREDITS.md`와 빌드 624 표에는 곡 이름, 만든 사람, 주소가 이미 있었고 `SOURCES-FILES.csv`에만 없었습니다.
- 지금은 `SOURCES-FILES.csv` 한 표에 398개가 모두 있습니다. 앞의 16개와, 다른 표에만 있던 30개(OpenAI Sound 29개, plains.mp3)를 더했습니다.

## 2. Ben Burnes, Organic Wooshes
- 만든 사람의 배포 페이지를 찾았습니다: https://ben-burnes.gumroad.com/l/MicroPacks ([FREE] Micro Sample Packs (2020)). 이 묶음에 Organic Wooshes가 들어 있다고 적혀 있습니다.
- 이 페이지에는 이용 조건 문구가 없습니다.
- 같은 사람의 다음 해 묶음(https://ben-burnes.gumroad.com/l/MicroPacks2021)에는 "These sounds are public domain (Creative Commons 0)."라고 적혀 있습니다. 2020년 묶음에 그대로 적용된다고 볼 수는 없습니다.
- 다른 게임의 출처 표와 제3자 목록의 CC0 표기는 보조 근거로만 둡니다.
- 쓰인 원본은 Swish 1~3, 가공된 파일은 `audio/sfx/hit_spirit1~3.wav`입니다. 어느 번호가 어느 파일에 쓰였는지는 기록이 없습니다.
- 판정: **조건부 유지.** 시험 브랜치는 이미 승인된 대체음 `audio/sonmat_new/monsters/spirit_hit1~3.wav`를 기본으로 씁니다. 정식 게임(main)은 아직 기존 파일을 씁니다.

## 3. Kenney, Impact Sounds
- 운영자가 받은 원본 ZIP(Impact Sounds 1.0, 소리 130개)을 확인했습니다. SHA-256: `029d734af1582474edf3a694d1b0cebc97c1c152f2f39fa34d4c2bafc5de77f8`
- 동봉된 License.txt: "License: (Creative Commons Zero, CC0)", "This content is free to use in personal, educational and commercial projects." 표기는 의무가 아닙니다.
- 공식 안내(https://kenney.nl/support)의 CC0 문구와도 같습니다. 원본 ZIP은 프로젝트 파일 `sound-pack-01/이용조건-근거/`에 보관합니다.
- 판정: **Kenney 원본 묶음은 CC0 확인 완료.** 이 판정은 원본 묶음에 대한 것이며, 이것을 섞어 만든 게임 음원 전체에 대한 것이 아닙니다.

## 4. 타격음과 사망음 38개
| 판정 | 수 | 파일 |
|---|---|---|
| 주요 겹 확인 | 16 | hit_flesh1~3, hit_hard1~3, hit_bone1~3, hit_metal1~3, hit_shell1~3, hit_crit |
| 부분 확인(중심 소리만) | 19 | die_beast1·2, die_big1·2, die_boar, die_bone, die_cute1·2, die_insect, die_metal, die_slime, die_small1·2, die_stone, die_undead1·2, hit_slime1~3 |
| 보류(조건부) | 3 | hit_spirit1~3 (칼 소리만 CC0 확인, Organic Wooshes 바람 소리는 조건부) |
| 합계 | 38 | |

- **CC0라고 적은 것은 원본을 확인한 소리에만 해당합니다.** 38개 가운데 음원 전체의 상업 이용이 확정된 것은 아직 없습니다.
- 부분 확인 19개는 중심 소리만 CC0로 확인했고 나머지 소리는 원본이 미확인입니다. die_stone은 확인된 원본이 두 개입니다(bfh1_rock_falling_02, bfh1_rock_breaking_01).
- 주요 겹 확인 16개도 남은 작은 성분은 확인하지 못했습니다. 기록에는 코드로 만든 쿵 소리와 잔향이라고 적혀 있습니다.
- 추정인 원본: hit_bone1의 impactWood_light_001, hit_bone2의 impactWood_light_002, hit_hard1의 impactPunch_heavy_002, hit_crit의 impactPunch_heavy_003.
- hit_bone3의 둘째 겹은 impactWood 계열이고 원본 번호는 미확인입니다.
- 방법과 수치: `audio/HIT-DIE-조사.md`. 파일별 원본 이름, 해시, 주소: `audio/LICENSE-TRACE-R1.csv`.

## 5. 여러 라이선스 가운데 CC0를 고른 원본
| 원본 | 페이지에 적힌 라이선스 | 고른 것 | 쓰인 게임 파일 |
|---|---|---|---|
| [Battle Sound Effects](https://opengameart.org/content/battle-sound-effects) (artisticdude) | CC-BY 3.0, CC-BY-SA 3.0, GPL 3.0, GPL 2.0, CC0 | CC0 1.0 | 12개 |
| [Male Grunt/Yelling sounds](https://opengameart.org/content/male-gruntyelling-sounds) (HaelDB) | OGA-BY 3.0, CC0 | CC0 1.0 | 30개 |
| [Pretty Maiden](https://opengameart.org/content/pretty-maiden-medievalfantasy-game-cheerful-opening) (Mageonduty) | CC-BY 4.0, CC-BY 3.0, CC-BY-SA 4.0, CC-BY-SA 3.0, GPL 3.0, GPL 2.0, OGA-BY 3.0, CC0 | CC0 1.0 | plains.mp3 |

OpenGameArt 안내(https://opengameart.org/content/faq)에는 여러 라이선스가 적힌 경우 하나만 따르면 된다고 적혀 있습니다. 43개 모두 원본 파일 이름과 해시를 표에 적었습니다. Pretty Maiden은 원본을 다시 받아 plains.mp3와 파형을 대조했고 일치도는 0.98입니다. Male Grunt/Yelling은 이름으로 짝지었고 파형은 대조하지 않았습니다.

## 6. OpenAI Sound
조건부를 그대로 유지합니다. CC0로 표시하지 않습니다. 근거와 남은 확인: `audio/OPENAI-SOUND-TERMS.md`.
