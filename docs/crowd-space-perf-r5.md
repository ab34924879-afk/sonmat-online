# R5 · 혼합 40마리 빈자리 양보 탐색 최적화 (2026-12-27 KST)

시험 브랜치 전용. 기준 R4 commit 344c902f8815414e92eda15255d1bb02fd198c3f, world/space.js blob 4f0512d03395a60eacbbd02318ddc237605e5608. main 병합·정식 서버 배포 금지. R4 기준 브랜치는 main과 이미 분기(2026-12-27 확인: main보다 13 커밋 뒤, 132 커밋 앞)되어 있으므로 전체 브랜치를 그대로 병합하지 말고 통합 검수 필요.

## 바꾼 것
- 한 번의 동기 탐색 안에서 몸통·예약좌표·공중 착지·다른 플레이어의 충돌 자료를 재사용한다. 각 타일의 보수적 후보 목록과 거리 제곱을 이용해 멀리 떨어져 있는 몸통 비교를 건너뛴다. 실제 이동과 공격에는 기존 엔진의 검사를 그대로 적용한다.
- A*의 동일 노드 휴리스틱은 한 번만 계산한다. 같은 경로를 여러 양보 위치에서 확인할 때 고정 장애물 검사 결과는 재사용하고, 이동할 대기자의 새 위치만 별도로 검사한다.
- 일반 직접 충원이 가능한 경우는 기존 방식 유지. 선택적 양보 탐색에서 빈자리당 가까운 원형 대기자 2명과 최대 1회 A* 시도만 허용한다(R4 최대 3회). 발견 실패 시 일반 충원이 계속 작동한다. 탐색 후보를 줄였으므로 아직 시험하지 않은 조건에서는 R4보다 늦게 충원될 수 있다.
- 사거리, 몬스터 HP/공격력/속도, 충돌 허용치, 공격 중 발 고정, 플레이어 탈출 규칙, 그래픽 및 사운드, 서버/저장/운영자 계정 변경 없음.

## 재현 시험
기존 회귀 120/120 통과. 부활·착지 등 8/8, 사망 빈자리 수명주기 4/4, 양보 취소(hero/floor/remove/reset) 4/4 통과.
실제 world/space.js, Node v24.24.0 VM, 가상 지형. PC/폰 게임 화면과 네트워크는 렌더링하지 않음. 20조건(오크·전갈·혼합, 20·40마리, 한쪽/사방, 여러 시드, 30·60 FPS)의 게임플레이 지표는 R4와 전부 동일(첫 타, 공격 수, 이전 대기 이동량, 동시 공격 수, 첫 충원, 위치 간격 등). 거리 밖 공격 0, 공격 중 발 밀림 0, 최소 간격 비율 0.8971, R4와 동일. 탐색 총 노드 493→236 (-52.1%), 사방 혼합 40마리 seed18 372→115 (-69.1%). 한쪽 혼합 40마리 seed17 첫 충원 3.0333게임초 유지, 사방 seed18 2.3667초 유지. 추가 충돌 샘플 36,000개, 기존 판정 불일치 0(벽, 얇은 장애물, 긴 몸통, 위치 예약, 공중 착지, 다른 플레이어, 양수/음수 좌표, 양보 생략·이동 포함). 무기/방어구/경험치 등 밸런스 변경 없음.

빈자리 양보 함수 한 프레임의 최대 실행 시간(벽시계, ms, 두 차례 반복; 다른 테스트 프로세스가 함께 수행돼 전체 시간의 잡음이 큼):

| 혼합 40마리 | R4 1회 / 2회 | R5 1회 / 2회 |
|---|---:|---:|
| 한쪽 seed17 | 65.09 / 33.22 | 9.86 / 16.76 |
| 사방 seed18 | 51.75 / 32.75 | 8.53 / 9.13 |

사망 직후 1게임초 동안 전체 시험 프레임 최대: 한쪽 70.19/35.05→10.79/19.82ms, 사방 53.99/36.09→12.25/14.65ms. 전체 전투 프레임 p95, p99, 최댓값은 일관된 개선이 확인되지 않았다. 따라서 양보 탐색 병목은 줄었지만, 전체 게임의 렉 해결·60FPS 보장은 아님. 실기기 및 동시접속 시험과 추가 CPU/GPU 분석이 필요. 통과 기준은 R4의 게임플레이 지표 그대로, 추가 안전 테스트 불일치 0이며 시험 브랜치 안에서만 승인.

```
node tools/space_snapshot_test.js
node tools/space_vacancy_test.js /path/to/R4 full > r4-full.jsonl
node tools/space_vacancy_test.js /path/to/R4 extra > r4-extra.jsonl
node tools/space_vacancy_test.js . full > r5-full.jsonl
node tools/space_vacancy_test.js . extra > r5-extra.jsonl
cat r4-full.jsonl r4-extra.jsonl > r4-all.jsonl
cat r5-full.jsonl r5-extra.jsonl > r5-all.jsonl
node tools/space_perf_test.js --compare r4-all.jsonl r5-all.jsonl
node tools/space_perf_test.js /path/to/R4 diag
node tools/space_perf_test.js . diag
node tools/space_lifecycle_test.js
node tools/space_vacancy_lifecycle_test.js
for mode in hero floor remove reset; do node tools/space_yield_lifecycle_test.js . "$mode"; done
node tools/space_test.js
```

원본 수치: crowd-space-perf-r5-results.json. 전체 게임 화면·실제 모바일 렌더링·실제 서버 RTT는 미측정. 다음 단계는 실제 폰 가로 사냥에서 몬스터 20·40, 5분 및 30분 연속 플레이의 p95/p99/최대 프레임 및 발열/메모리 확인, CPU 연산 병목과 GPU 렌더링 구분. 
