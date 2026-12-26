# R17 집단 전투 성능 검수 — 정식 반영 불가

비교 기준은 빌드 651 be1cd388과 시험 브랜치 882fa081. 시험 후보에서만 충돌 전 축 범위 검사, 교차 가능성 검사, 자리 후보 생성 분리, 키 배열 재사용, 이동 상태 초기화와 거리 계산을 변경했다. 그래픽과 전투 규칙 변경 없음. 최대 100ms 기준을 충족하지 못했으며 평소 비용도 증가했다. 기존 시험판에 병합하지 않는다.

## 재현
Qt WebEngine 5.15.2 / Chromium 83.0.4103.122, 로컬 격리 브라우저에서 각 조합마다 새 about:blank 탭만 열고 디버깅 포트 9321로 연결. Node 24는 CDP 제어용. 각 실행 전에 rate 1 또는 4를 설정하고 종료 시 1로 복원한다. 각 프레임 전에 타이머로 실행권을 반환하고 그 대기는 측정에서 제외한다. 첫 프레임 포함 48초 분량, 측정 조합당 1회. gwolf 40 side seed 29 30Hz 1440프레임, scorp 40 ring seed 28 벽 2개 60Hz 2880프레임. AI 시작부터 영웅 이동, 개체별 추격 및 모의 공격, 종료까지의 경과 시간. 렌더링, 네트워크, 실제 기기 입력은 제외. 651은 원본 gridPath, mobChase 등을 추출해 같은 배치에 넣은 추격 대조군으로 시험판의 몸체 분리와 자리 예약이 없다. 게임 전체 성능 비교에 쓰지 않는다.

```sh
# 각 rate와 장면별로 별도 브라우저 프로세스 사용. 예시
LEGACY=1 node tools/hitch_browser.cjs ../main target 4 gwolf
node tools/hitch_browser.cjs ../before target 4 gwolf
node tools/hitch_browser.cjs . target 4 gwolf
node tools/hitch_gate.cjs qa/r17/b651.jsonl qa/r17/before.jsonl qa/r17/candidate.jsonl
node tools/space_test.js
node tools/space_r11_test.js
node tools/space_r14_test.js
for mode in small r11-perf r11-extra; do node tools/hitch.cjs . "$mode"; done > /tmp/nine.jsonl
node tools/hitch_check.cjs qa/r17/nine0.jsonl /tmp/nine.jsonl
node tools/b651_spawn.cjs .
```
hitch_gate 는 후보가 100ms 초과 시 종료 코드 1. 수동 QA 검사이며 배포 워크플로는 변경하지 않았다. 120/120 통과. 9개 모의 전투의 위치 및 상태 해시, 첫 공격, 대기와 이동량, 공격 수 일치. 공격 미끄러짐 및 잘못된 공격 0건. 몬스터 8005, 지형 검사 120075.

## 별도 원인 분석
수정 전 CDP CPU 샘플(400µs 간격)에서 늑대/전갈의 place 자체 533/725, S.go 396/650, flood 212/238, 공유 field 69/74. 지도는 이미 분할·공유한다. 이 샘플은 총비용이며 개별 긴 프레임의 직접 원인을 단정하지 않는다.
후보에 HITCH_TRACE=파일명 옵션을 붙인 별도 4배 측정에서 V8.OptimizeCode가 늑대 107번 프레임 125.6ms, 전갈 530번 프레임 204.6ms. 모든 긴 프레임을 설명하지는 않는다. 추적 오버헤드가 있어 표에서 제외. V8 이벤트는 중첩되므로 더하지 않는다. 다음 조사에서는 실제 클라이언트와 같은 최신 Chrome에서 최적화 대상 함수 이름을 확인하고, 자리 탐색과 이동 코드를 작은 단위로 나눌 때 상태 전환 순서를 유지해야 한다.

## 전체 프레임 결과 (ms, 횟수)
|CPU|장면|버전|최대|P95|>16|>50|
|---|---|---|---|---|---|---|
|1|gwolf|651|11.795|0.435|0|0|
|1|gwolf|before|35.83|5.435|10|0|
|1|gwolf|candidate|58.775|7.2|13|1|
|1|scorp|651|2.43|0.16|0|0|
|1|scorp|before|26.44|3.35|6|0|
|1|scorp|candidate|48.345|4.735|9|0|
|4|gwolf|651|12.315|1.035|0|0|
|4|gwolf|before|233.325|27.41|132|34|
|4|gwolf|candidate|161.765|28.3|115|33|
|4|scorp|651|27.255|1.015|1|0|
|4|scorp|before|343.005|16.995|152|43|
|4|scorp|candidate|245.25|22.465|195|39|
