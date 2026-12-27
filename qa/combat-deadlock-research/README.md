# 집단전투 길막힘 연구 자료 (보관·검수 전용)

게임에 연결된 코드가 아닙니다. main에 병합하거나 배포하지 마세요. 이 폴더 밖의 파일은 바꾸지 않았습니다.

| 파일 | 내용 |
|---|---|
| `docs/measurement-design-v2.md` | **먼저 볼 문서.** 길막힘 측정 설계서 2판 |
| `docs/r24-review.md` | R24 독립 검수 보고서 (66점, 게임 연결 보류) |
| `docs/tech-comparison.md` | 차세대 집단전투 기술 비교 |
| `tools/jam-observer.js` | 측정용 코드 1: 읽기만 하는 관찰기 2판 |
| `tools/run-scenarios.js` | 측정용 코드 2: 관찰기를 시험하는 실행기 |
| `tools/unit-test.js` | 정답을 아는 작은 지도 시험 13개 |
| `tools/corridor-model.js`, `grids.json` | 기술 비교에 쓴 게임 밖 통로 모형 |
| `evidence/` | 시험 원자료 |
| `original-v1/` | 1판 설계서와 코드 원본 |

## 다시 해 보기

```
node tools/unit-test.js
node tools/corridor-model.js side
node tools/corridor-model.js run 1000

# 실제 게임 시험: playwright 필요. 외부 통신은 막고 실행됨
R22=<R22 브랜치 폴더> node tools/run-scenarios.js 결과.jsonl r22,two,0,1,ogre,5 r22,one,0,1,ogre,8
```

작업 이름의 순서는 `버전,상황,통로 번호,시드,종류,마릿수`입니다. 상황은 `one`(한 방향), `back`(귀환만), `mid`(통로 안 전투), `two`(마주침), `nat`(사냥 흉내)입니다.

기준 커밋: R22 `54d0810`, R24 `3a1431e`, R23 `2f26119`
