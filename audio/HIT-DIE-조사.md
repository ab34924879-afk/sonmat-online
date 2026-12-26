# 타격음과 사망음 33개의 원본 조사 (2026-12-25, 12-26 보완)

## 2026-12-26 보완: 남아 있던 19개의 원본을 모두 찾음
운영자가 Kenney Impact Sounds 1.0 원본 ZIP을 받아 올려 주어 다시 대조했다(소리 130개, OpenGameArt 원본 315개와 함께). 200Hz~9kHz의 위상을 맞춰 보는 방법이라 비슷한 소리끼리도 번호까지 구분된다. 관계없는 소리 39개로 잰 우연의 최대값은 0.25이고, 이미 알고 있던 die_beast1(die_03, 0.85배), die_boar(troll_02, 0.80배), die_big2(roar_05, 0.80배)를 같은 방법으로 다시 찾아냈다.

| 파일 | 확인된 겹 | 첫째 겹 일치도 |
|---|---|---|
| hit_flesh1~3 | blade_01~03 + impactPunch_heavy_000~002 | 0.67, 0.67, 0.79 |
| hit_hard1~3 | impactMining_000~002 + impactPunch_heavy_002~004 (1번의 둘째 겹은 추정) | 0.68, 0.81, 0.69 |
| hit_metal1~3 | impactPlate_medium_000~002 + impactMetal_medium_000~002 + impactPunch_heavy_000~002 | 0.63, 0.78, 0.80 |
| hit_shell1~3 | impactPlate_light_000~002 + impactPunch_medium_001~003 | 0.90, 0.91, 0.91 |
| hit_bone1~3 | impactPunch_medium_000~002 + impactWood 계열 (번호는 추정이거나 미확인) | 0.83, 0.69, 0.78 |
| hit_crit | blade_03 + impactPlate_heavy_001 + impactPunch_heavy_003 (셋째 겹은 추정) | 0.61 |
| die_beast2 | howl (0.80배) | 0.80 |
| die_big1 | roar_02 (0.78배) | 0.70 |
| die_undead1 | monster_04 | 0.51 |

blade, howl, roar, monster는 rubberduck의 CC0 묶음, impact는 Kenney의 CC0 묶음이다. hit_spirit1~3에서는 blade_01~03(0.62, 0.64, 0.65)이 확인됐고 나머지 바람 소리는 어느 원본에도 맞지 않았다. 기록대로 Organic Wooshes로 보인다. 타격음 16개에서는 Organic Wooshes가 필요한 큰 겹이 남지 않았지만, 그 원본이 없어 직접 대조한 것은 아니다.
아래는 12월 25일의 조사이며 "확인하지 못한 것 19개"는 이 표로 대신한다.

대상: 섞은 묶음 안에 이용 조건을 확인하지 못한 Organic Wooshes가 함께 적혀 있는 36개 가운데 hit_spirit1~3을 뺀 33개.
방법: 원본 묶음 네 개(모두 OpenGameArt CC0, 소리 315개)를 다시 받아 빠르기를 0.6~1.6배로 바꿔 가며 0.2초 길이의 파형을 대조. 기록이 남아 있는 die_cute1(cute_04)과 die_cute2(cute_09)를 같은 방법으로 찾아내는지 먼저 확인했고, 둘 다 0.8 이상으로 맞음.

## 원본이 확인된 것: 14개 (중심이 되는 소리 기준)
| 파일 | 맞은 원본 | 빠르기 | 일치도 |
|---|---|---|---|
| die_beast1 | die_03 | 0.85 | 0.80 |
| die_big2 | roar_05 | 0.80 | 0.74 |
| die_boar | troll_02 | 0.80 | 0.92 |
| die_bone | bfh1_wood_falling_01 | 1.00 | 0.84 |
| die_insect | bug_04 | 0.80 | 0.73 |
| die_metal | bfh1_metal_falling_02 | 1.00 | 0.80 |
| die_slime | slime_08 | 0.80 | 0.78 |
| die_small1 | hurt_03 | 0.85 | 0.87 |
| die_small2 | grunt_03 | 0.85 | 0.81 |
| die_stone | bfh1_rock_falling_02, bfh1_rock_breaking_01 | 1.00 | 0.71, 0.57 |
| die_undead2 | creature_die_01 | 0.90 | 0.76 |
| hit_slime1 | slime_01 | 0.85 | 0.91 |
| hit_slime2 | slime_03 | 0.85 | 0.94 |
| hit_slime3 | slime_07 | 0.85 | 0.99 |

이 14개도 함께 겹친 작은 소리까지 모두 확인한 것은 아니다.

## 확인하지 못한 것: 19개
hit_flesh1~3, hit_hard1~3, hit_bone1~3, hit_metal1~3, hit_shell1~3, hit_crit, die_beast2, die_big1, die_undead1.
타격음 16개는 기록상 Kenney Impact Sounds(CC0)를 많이 썼는데, 그 사이트를 이 작업 환경에서 열 수 없어 대조하지 못했다. 짧고 낮은 소리는 여러 원본과 비슷하게 맞아 이 결과만으로 원본을 정할 수 없다.

## Organic Wooshes가 섞였는가
이 묶음을 다시 받지 않아 직접 대조하지는 못했다. 기록에는 영혼 계열 타격에만 썼다고 적혀 있고, 이번 대조에서 그와 어긋나는 것은 나오지 않았다. 100% 확인은 아니다.
정식 배포 전에 할 일: Kenney Impact Sounds 원본으로 타격음 16개를 대조하거나, 원본이 확실한 녹음으로 다시 만든다.
