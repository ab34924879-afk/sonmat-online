# 손맛 온라인 R9 — 오크 집단전투 CPU 최적화 (2026-12-27)

기준: R8 시험 커밋 `fd3a38292fd7a7a1513a003f67248839e9e1cddd`. 정식 배포, main, Firebase, 운영 계정 및 저장 데이터 변경 없음.

## 변경
- 원형 몸체 두 개의 공격 위치 후보 교차점: 두 대칭 해를 만들 때 같은 길이/높이 계산을 반복하지 않는다. 후보 순서, 점수, 개수와 계획 예산은 그대로.
- 원형 몸체 접촉과 보행 충돌: 같은 좌표 변환/몸체 반경/방향 값을 재사용. lookahead 및 step의 이웃별 계산에서 불필요한 형태 조회 제거. 충돌 반경, 공격 범위, 이동 속도, 공격 주기 및 순서를 바꾸지 않음.
- 현재 이동 거리의 hypot은 이미 구한 값을 사거리 계산에 전달. 같은 계획 내 두 사거리 판정 및 같은 동기 S.go 호출 안에서 이미 계산한 사거리 재사용. 기존 게임 adapter의 stop()은 고정 MELEE_STOP, MELEE_FMAX 및 HW/HH의 방향 함수이고, MOBR은 정적 t.sz 기반. `reachStable` 명시한 adapter에만 재사용; 비동기/프레임 간 캐시는 없다. 상대 좌표가 변경되면 원래 함수로 다시 검사. 원거리/S 모드도 원래 규칙.
- HTML 스크립트 버전 및 adapter opt-in만 변경. `?r9reach=0` 으로 사거리 재사용 기능만 끌 수 있다. 전체 R9 롤백은 R8 커밋 이용.
- 기존 R8 그림, 효과, 지형 화질, 사운드, 능력치, 경제, AI 규칙 그대로.

## 검증
- 기존 전체 회귀 검수: reachStable 켠 시험에서 120/120 통과.
- 20/40 마리 9개 고정 stress 시나리오(오크, 전갈, 혼합, 이동, 벽): R8과 프레임 상태 hash 및 전투 요약 모두 정확히 일치.
- R9 전용 추가 검사: 40,000 사거리 및 16,000 lookahead/접촉 비교 정확히 일치. 상대 위치 변경, 원거리, S/E 거리 모드, opt-in OFF 및 bodyR 변동 포함. LOS 호출 횟수도 일치.
- 고정 40 오크 측방 30Hz/60초 전투: 공격 303회, 잘못된 공격 0, 공격 중 미끄러짐 0, 최소 분리비 0.8984, trace `db18cc9c` 그대로.
- 별도 **호출 계수**(CPU 타이밍과 별개 계측): hypot 1,578,551 → 1,457,122 (-7.69%), 형태 조회 5,646,693 → 5,311,191 (-5.94%), stop 방향 사거리 311,800 → 298,428 (-4.29%). sep 1,566,247 → 1,565,822; full 112,221 동일.
- 후보 A(프레임 간 WeakMap 사거리 캐시), 후보 C(추가 지름길/지연 계산)는 오크 ABBA에서 느려져 미채택. 후보 B는 수치 분산이 커 단독 채택하지 않음. 최종 D는 프레임 간 cache 없이 동일 호출 내부 재사용.
- 동시 실행된 stress 성능 결과는 기존 R8의 별도 측정과 공정한 타이밍 비교가 아니므로 동작 동일성 증거로만 사용.

## 재현
```sh
node tools/space_test.js
node tools/space_r9_exact_test.js /path/to/R8 /path/to/R9
node tools/space_frame_perf_test.js /path/to/R8 orc-one > base.jsonl
node tools/space_frame_perf_test.js /path/to/R9 orc-one > cand.jsonl
node tools/space_frame_perf_test.js --compare base.jsonl cand.jsonl
SPACE_R9_COUNTS=1 node tools/space_frame_perf_test.js /path/to/R9 orc-one
node tools/space_frame_perf_test.js /path/to/R9 orc-suite
node tools/space_frame_perf_test.js /path/to/R9 stress
```

실제 모바일/PC 브라우저의 렌더러, 네트워크 및 FPS는 이 격리 AI 시험에 포함되지 않는다. 호스트 속도, GC, JIT에 따라 시간 측정 편차가 크므로 프레임 초과 0을 보장하지 않는다. 운영 배포 전 실제 사냥터에서 오크/오크궁수/오크전사 혼합 및 전투 중 클릭 반응을 고정 화질로 재측정할 것.

## 최종 동일 조건 ABBA (R8/R9/R9/R8, 격리 Node V8)
| 40 오크 측방, 30Hz 60초 두 번 합산 | R8 | R9 | 변화 |
|---|---:|---:|---:|
| AI CPU 총 시간 | 12,012.024ms | 11,644.611ms | -3.06% |
| CPU >16.667ms 프레임 | 79 | 51 | -35.44% |
| CPU >33.333ms 프레임 | 19 | 26 | +36.84% |
| wall >16.667ms 프레임 | 81 | 48 | -40.74% |
| wall >33.333ms 프레임 | 23 | 24 | +4.35% |

이전 D 후보 ABBA는 CPU -4.91%, >16.667ms -33.03%, >33.333ms -28.57%였음. 마지막 긴 프레임은 두 번의 상황에서 방향이 달라 **아직 해결되지 않은 항목**. 16.667ms 초과 CPU 프레임 감소와 계수 감소는 반복 확인했지만, 실제 게임 렌더링 FPS 및 33ms 이상 프레임에 대해 개선을 보장하지 않는다. 시험 브랜치만 유지.
