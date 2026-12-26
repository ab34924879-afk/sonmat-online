# 손맛 온라인 — R8 전투/조작/지형 성능 시험판 (2026-12-27)

## 범위 및 보호
- R7 시험 커밋 `95397b7405bdf7bb5da19448514d2775b0879240` 위의 독립 시험 브랜치. 정식 main/운영 배포/운영자 계정/Firebase/저장 데이터는 건드리지 않는다.
- 이미지, 해상도, 스프라이트 프레임 수, 조명, 입자, 날씨, 텍스처, 몬스터 충돌 크기/공격 사거리/공격 주기, 경험치/아이템/골드 등의 전투/경제 설정을 변경하지 않는다.
- `world/space.js`: 두 선분의 거리 계산에서 같은 길이 제곱 재사용. 공격/대기자리 탐색의 방향 불변 항을 한 계획에서 재사용. 몬스터 A*와 플레이어 경로 탐색에서 동일 지형 칸의 판정을 한 검색 동안만 재사용. 검색 순서·우선순위·예산·수치 연산 순서는 유지.
- `index.html`: 네 모서리의 판정 순서 및 조기 종료를 보존하면서 일회 배열 할당 제거. 지형 생성의 물 깊이 배열은 전체 세계가 아니라 현재 청크 범위로 제한. 고정 seed 128×128 질감 캔버스는 재사용하고 난수 상태도 기존과 동일하게 복원. 외부 스크립트 버전 문자열 갱신.
- `fieldfx/fieldfx.js`: 한 지형 생성 작업 내에서 동일 lattice의 네 corner hash와 계수만 재사용. 원래 noise 보간, 다중 octave, path edge, 마스크 해상도, 합성 및 yield 순서는 동일. 여러 generator가 교차 실행되어도 별도 캐시로 유지.
- `?r8perf=0`: 새 index의 지형/네 모서리/곡면 noise 개선을 끄고 이전 방식을 비교한다. world/space 엔진 자체의 전체 롤백은 R7 시험 커밋 이용. R7 `?r7render=0`, `?r7diag=1`, `SONMAT_R7_PERF.report()` 보존.

## 검증
- 기존 회귀 테스트 120/120, 생명주기 8/8, 빈자리 4/4, 대기 양보 생명주기 통과.
- 기존 raster/flood 기준: 384 지도, 884,736 칸, 288 flood, 100,000 broad-phase 비교 통과. 36,000 snapshot 비교 통과.
- 9개 20/40마리 30/60Hz synthetic combat 시나리오 (이동, 벽 포함): 모든 프레임 상태 해시 및 전투 요약 정확히 일치. 실제 게임 렌더링/네트워크 제외.
- 추가 R8: 100,000 선분 거리 exact, 192 플레이어 경로 exact (성공 92/불가 100, 이전과 동일). 지형 판정 호출 수 1,472,943 → 1,458,951.
- 네 모서리 충돌/마을/문/계단 20,000 입력과 호출 순서 일치. 물 깊이 16,000 칸 일치. 20회 질감 픽셀/난수 상태 일치. 각 버전 noise 100,000건 exact; Native Skia 합성 지형 6장 전체 RGBA hash 일치 (R7, R8 ON, R8 OFF).
- 6장 지형 해시 호출 3,276,052 → 1,046,376 (-68.06%). 물 깊이 660×660 세계의 20×20 청크 예제, 배열 435,600 → 400 bytes (-99.91%, 이 버퍼만). 질감은 청크마다 16,384회 난수/픽셀 쓰기를 반복하던 작업을 첫 생성으로 한정.

## 재현
```sh
node tools/space_test.js
node tools/space_lifecycle_test.js
node tools/space_vacancy_lifecycle_test.js
node tools/space_yield_lifecycle_test.js
node tools/space_cache_test.js
node tools/space_snapshot_test.js
node tools/space_frame_perf_test.js /path/to/R7 stress > r7.jsonl
node tools/space_frame_perf_test.js /path/to/R8 stress > r8.jsonl
node tools/space_frame_perf_test.js --compare r7.jsonl r8.jsonl
node tools/space_r8_test.js /path/to/R7 /path/to/R8
# install @napi-rs/canvas in a test-only Node environment
node tools/terrain_r8_test.js /path/to/R7 /path/to/R8
R8_BENCH=1 node tools/terrain_r8_test.js /path/to/R7 /path/to/R8
```

## 한계
Native V8/Skia 격리 시험이므로 브라우저/모바일 실기기/실제 게임 FPS의 보장은 아니다. 실제 GPU/메인 스레드 타이밍과 고정 화질 건전성은 시험판 접속에서 최종 확인해야 한다. 장시간 발열/메모리/대규모 동시 접속은 사용자 우선순위에 따라 후순위. 16.67ms/33.33ms는 전체 프레임이 아닌 격리 AI 엔진 CPU 프레임의 기준이다. 노드 벤치마크에는 JIT/GC/호스트 부하에 의한 편차가 있다.

## 성능 측정 결과 (동일 환경 재측정)
| 지표 | R7 | R8 | 변화 |
|---|---:|---:|---:|
| 9개 고정 시나리오 총 AI CPU 시간 | 58,291.979 ms | 49,499.289 ms | -15.08% |
| AI CPU 프레임 >16.667ms | 175 | 144 | -17.71% |
| AI CPU 프레임 >33.333ms | 32 | 28 | -12.50% |
| 벽시계 >16.667ms | 174 | 156 | -10.34% |
| 벽시계 >33.333ms | 33 | 32 | -3.03% |
| 6개 합성 지형 작업 평균 CPU (ABBA, 계측 카운터 OFF) | 6083.972 ms | 2960.268 ms | -51.34% |
| 6개 합성 지형 마스크 평균 시간 (ABBA) | 5230 ms | 2132 ms | -59.24% |

집계는 개선되었으나 개별 조건을 보장하지 않는다. 재측정에서 40 오크 측방 30Hz 조건 AI CPU +11.6%; 다른 조건도 일부 임계 초과 횟수 상승. 첫 실행(다른 테스트 동시 진행) 및 앞선 R7 측정 비교에서는 AI CPU -5.9%, >16.667ms +1.5%, >33.333ms -20.3%였다. 편차까지 원본 기록으로 보관. 실제 폰과 브라우저의 전투 화면에서 후보를 검수해야 하며, 실측 악화가 있으면 R7로 롤백할 수 있다.
