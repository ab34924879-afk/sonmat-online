# 손맛 온라인 19차 · 50ms 목표 미통과

18차 f6869635를 유지한다. 정식 반영 금지. 시험판 후보 B는 브라우저에서 전투 엔진을 불러올 때 독립된 인스턴스에서 두 개체를 한 번 움직여 처음 실행되는 계산을 일부 준비한다. 라이브 개체, 그림, 실제 맵과 저장 데이터는 사용하지 않는다. 엔진 초기화 시간도 따로 측정했다. 전투 중에는 18차와 같은 코드를 사용한다. 직전 커밋 df2e068d는 목록 순회 최적화 실험으로 최대 167.715ms가 나와 제외했다.

- 4배 감속 8,640프레임에서 100ms 초과는 0회. 최대 98.99 → 92.005ms, 16ms 초과 301 → 268회. 하지만 50ms 초과는 늑대 9 → 15회, 전갈 10 → 7회, 합계 19 → 22회로 늘었다.
- 첫 탐색을 단순히 늦춘 실험은 전갈 이동 해시가 달라져 제외했다. trials.json은 도중에 중단한 후보도 포함한다. 측정 횟수가 다른 실험 간 단순 총합 비교는 피한다.
- 4배 감속에서는 스크립트 초기화가 29.68~37.39ms 걸렸다. 평가 시작 이후 소스 초기화만 포함하며 전체 게임 로딩은 별도다. 18차 재측정은 각 장면 1회다. 19차 후보 B의 첫 두 측정은 일부 다른 검사와 겹쳤고 두 번째 두 측정은 순차 실행했다. 가상 환경의 부하 편차를 고려해야 한다.
## 재현
Node 24로 격리 브라우저의 CDP를 제어한다. 각 장면마다 about:blank만 연 새 브라우저와 포트 9321을 준비한다. 다음 순서로 실행해 JSON 한 줄씩 같은 파일에 기록한다.

```sh
node tools/hitch_19.cjs . target 4 gwolf
node tools/hitch_19.cjs . target 4 scorp
node tools/hitch_19.cjs . target 4 gwolf
node tools/hitch_19.cjs . target 4 scorp
node tools/hitch_19.cjs . target 1 gwolf
node tools/hitch_19.cjs . target 1 scorp
node tools/space_r18_gate.cjs qa/r19/browser.jsonl
node tools/space_r19_gate.cjs qa/r19/browser.jsonl
node tools/space_test.js
node tools/space_r18_spawn.cjs
node tools/space_r11_test.js
node tools/space_r14_test.js
node tools/b651_spawn.cjs .
for m in small r11-perf r11-extra; do node tools/hitch.cjs . "$m"; done > /tmp/nine19.jsonl
node tools/hitch_check.cjs qa/r17/nine0.jsonl /tmp/nine19.jsonl
```

Qt WebEngine Chromium 83에서 CDP로 감속했다. 늑대는 30Hz 1,440프레임, 벽 앞 전갈은 60Hz 2,880프레임이다. 첫 프레임부터 S.begin~S.end 구간을 측정했다. 실제 기기 렌더링과 네트워크는 미포함이다.

## 측정 결과
|버전|장면|감속|초기화 ms|최대 ms|P95 ms|16ms 초과|50ms 초과|
|---|---|---|---|---|---|---|---|
| 18차 | 늑대 | 4 | — | 98.99 | 15.63 | 67 | 6 |
| 18차 | 벽 앞 전갈 | 4 | — | 79.27 | 9.3 | 81 | 8 |
| 18차 | 늑대 | 4 | — | 87.08 | 15.29 | 69 | 3 |
| 18차 | 벽 앞 전갈 | 4 | — | 54.18 | 9.69 | 84 | 2 |
| 18차 | 늑대 | 1 | — | 18.84 | 3.575 | 2 | 0 |
| 18차 | 벽 앞 전갈 | 1 | — | 27.925 | 2.87 | 3 | 0 |
| 19차 | 늑대 | 4 | 37.385 | 72.925 | 14.04 | 60 | 8 |
| 19차 | 벽 앞 전갈 | 4 | 34.54 | 56.87 | 9.27 | 68 | 2 |
| 19차 | 늑대 | 4 | 34.385 | 92.005 | 13.52 | 60 | 7 |
| 19차 | 벽 앞 전갈 | 4 | 29.68 | 83.71 | 8.72 | 80 | 5 |
| 19차 | 늑대 | 1 | 6.64 | 17.33 | 3.01 | 3 | 0 |
| 19차 | 벽 앞 전갈 | 1 | 6.51 | 20.01 | 1.975 | 1 | 0 |
| 18차 재측정 | 늑대 | 4 | 9.275 | 79.29 | 16.12 | 75 | 9 |
| 18차 재측정 | 벽 앞 전갈 | 4 | 10.3 | 52.875 | 8.565 | 85 | 2 |
