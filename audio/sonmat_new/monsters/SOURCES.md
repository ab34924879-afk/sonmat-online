# 망령 타격음 spirit_hit1~3: 출처와 가공 기록

2026-12-25 2차 검수에서 시험 적용 승인. 기존 `audio/sfx/hit_spirit1~3.wav`는 그대로 보존하며 `?sp=0`이면 그 소리가 난다.

| 파일 | 재료 (저장소 파일) | 그 재료의 CC0 원본 |
|---|---|---|
| spirit_hit1 | wep/back_b1, wep/miss_a1, mob/spirit_c1, mob/stone_d2(낮은 울림만) | swosh-02, swosh-27, swish-5, blade_01, ghostbreath, magical_2, boulder_drop_0, rock_break_0 |
| spirit_hit2 | wep/back_b2, wep/miss_a2, mob/spirit_c2, mob/stone_c1(낮은 울림만) | swosh-04, swosh-21, swish-1, blade_02, GhostMoan02, magical_4, rock_break_0, bfh1_rock_hit_01 |
| spirit_hit3 | wep/back_b3, wep/miss_a3, mob/spirit_c3, mob/stone_d3(낮은 울림만) | swosh-21, swosh-39, swish-6, blade_03, GhostMoan04, ghostbreath, bfh1_rock_breaking_02, bfh1_rock_falling_03 |

원본 페이지 (모두 OpenGameArt, CC0):
- swosh: https://opengameart.org/content/swish-bamboo-stick-weapon-swhoshes (qubodup)
- swish: https://opengameart.org/content/swishes-sound-pack (artisticdude)
- blade: https://opengameart.org/content/80-cc0-rpg-sfx (rubberduck)
- ghostbreath: https://opengameart.org/content/ghost-breath (qubodup)
- GhostMoan: https://opengameart.org/content/ghost-monster-voice-moaning-growling (qubodup)
- magical: https://opengameart.org/content/magic-spell-sfx (JaggedStone)
- boulder_drop: https://opengameart.org/content/moving-boulder
- rock_break: https://opengameart.org/content/breaking-rock (themightyglider)
- bfh1: https://opengameart.org/content/75-cc0-breaking-falling-hit-sfx (rubberduck)

가공: 재료를 0.72~0.85배로 느리게 해 겹치고, 돌 소리는 180Hz 아래만 더함. 가장 큰 곳 직전부터 잘라 0.65초 안에 사라지게 하고, 기존 hit_spirit과 같은 최대 400ms 음량에 맞춘 뒤 피크를 -1.9dB로 막음. 그대로 다시 만드는 방법: `python3 tools/build_spirithit.py`.
