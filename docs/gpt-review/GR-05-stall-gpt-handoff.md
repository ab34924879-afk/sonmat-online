# GR-05 · B-283 / B-320 GPT 인수 후 독립 시험 후보 (2026-12-29)

상태: **시험 가지 only / 독립 검수 대기 / 정식 적용 금지**. 바탕 `81e5bb329bedb2552dcc4cdd098a767a1233b75d` (진행표 GR-05, PR #475). 가지 `gpt/GR-05`. 기존 firstfight2 시험, B-321 패치, Claude의 통합 SOFTCV 패치는 적용하지 않았다. main·배포·운영 서버·데이터는 건드리지 않았다. 능력치, 전투, 몬스터, 충돌, 드롭 확률/줍기, 그림 원본 변경 없음.

## 변경과 독립 스위치
- `world/clarity.js` `?stallground=1`: 원래 선명화 수식과 래핑/Float32 중간 저장, 덧셈 순서를 유지. 반복 나머지 계산 제거, 수직 합을 행 방향 메모리 순서로 순회, fine=0이면 불필요 이웃 계산 제외. 기존 GPU/CPU 캔버스 종류 유지. 캐시 miss에만 적용. 미설정/0 기본 원래 경로.
- `fieldfx/drop3.js` + `index.html` `?stalldrop=1`: 현재 화면 배율/야간 단계에 맞는 금화·물약 공통 11종을 requestIdleCallback으로 한 번에 1개, 시도 간격 >=120ms, 잔여시간 >=8ms에서만 준비. 숨김/입력 대기/배율·밤 변경/바쁜 상태 취소. 후보에서만 160개 제한 LRU, 144개 이상 사전 준비 안 함. 실제 드롭 즉시 원래 그림을 그리는 cold path는 그대로. 장비/SVG/주문서의 첫 드롭은 미해결. 브라우저에 idle API 없으면 워밍 기능만 건너뜀. 실제 GPU 작업이 8ms 안에 끝난다는 보장은 없음.
- 게임 내 draw에서만 호출, 이동/타겟/전투 직후/죽음/워프/이동수단/바닥 작업 중 제외. 클릭이나 조작, 저장을 변경하지 않음.
- 정식 702 `428eb3a8` 파일 비교: 두 모듈 원본 blob SHA가 시험 바탕과 동일, index의 삽입 위치는 하나만 존재. **정적 대조만 통과**, 702에서 실행해서 확인한 것은 아님.

## 결과와 해석
원본 그림(저장소의 실제 gd_grass/dirt/sand/snow JPG, drops3.webp + meta3.js) 사용. 실행 환경은 Node @napi-rs/canvas CPU 렌더링. Chromium 로컬 실행 시 /usr/lib/chromium/chromium 바이너리가 없어 실패. Git 전체 checkout도 TLS 오류로 실패; 필요한 파일만 GitHub 연결에서 원본 SHA로 읽음. 실제 PC/휴대폰, GPU, 전투 게임 전체 프레임/끊김/메모리 결과는 없음.
- 실제 바닥 이미지: 128/128 픽셀 완전 동일, OFF 32/32 동일. 순수 연산: 260/260 동일(5 크기 × fine 2 × 26). 기본 fine=0 중앙값 64/160/320/512/768 크기 모두 감소. 512의 p95는 증가. 전체 캔버스 지연은 v2 실행 중앙값 19.471→16.562ms, p95 118.809→85.846ms였으나 최종 반복에서는 중앙값 11.710→11.016ms, p95 42.892→49.618ms, 최대 252.988→269.263ms. **바닥 전체/게임 FPS 성능 합격 아님.**
- 드롭 231/231 픽셀 동일, OFF 220/220 동일. 준비된 공통 첫 드롭 11종의 draw 읽기 11→0, draw 중앙값 0.739→0.091ms. 실제로 idle 준비 작업 11회로 옮긴 것으로 총연산 삭제 아님. idle 준비 자체 중앙값 .718ms, 최대 2.026ms(이 환경 한정). 짧은 시간/숨김/입력/배율 변경/바쁨 취소, 160개 초과 후 hot cache 확인. 원본 PC/GPU에서의 긴 첫 드롭 해소는 아직 모름.
- 변경 JS와 두 모듈 시험 코드 syntax check 통과, 기록 오류 0. 원본/후보 게임 전체 실행 미검수.

## 재현
시험 가지를 로컬에서 checkout한 뒤(정식 서버에 접속하지 않음), 저장소 root에서:
```bash
BASE=81e5bb329bedb2552dcc4cdd098a767a1233b75d
ROOT=$(pwd)
T=$(mktemp -d)
mkdir -p "$T"/{src,work}/{world,fieldfx} "$T"/art/drops "$T"/tex
for f in world/clarity.js fieldfx/drop3.js; do
  git show "$BASE:$f" > "$T/src/$f"
  cp "$f" "$T/work/$f"
done
cp art/drops/{meta3.js,drops3.webp} "$T/art/drops/"
cp tex/gd_{grass,dirt,sand,snow}.jpg "$T/tex/"
cd "$T"
# @napi-rs/canvas를 설치한 환경/Node 모듈 검색 경로에서 수행
node "$ROOT/tools/qa_gr05_stall_node.cjs"
node "$ROOT/tools/qa_gr05_stall_pixels.cjs"
# 선택: 설치된 Chromium과 playwright 필요. 이 브라우저 시험은 GPT 환경에서 미실행.
CHROMIUM=/path/to/chromium node "$ROOT/tools/qa_gr05_stall_chromium.cjs"
```

## Claude 독립 검증 필수
1. 해당 가지의 qa/play.html?cls=knight&lv=11&srv=local 를 로컬에서만 띄워 2×2 비교: 00 / 10 / 01 / 11. `stallground`와 `stalldrop`를 각각 0 또는 1로 지정. 일반 이용자/실서버 데이터 변경 없음. 702 적용 검증은 별도, GPT 작업 가지를 main에 병합하지 않음.
2. 같은 씨드/좌표/입력/야간/화질/화면 배율로 새 땅, 기존 땅, 첫 금화/물약, 최초 장비와 주문서, 첫 전투, 연속 드롭, 여러 지역, 회전/화질 변경, Safari idle API 없음. 냉각/캐시 조건 구분, 최소 10쌍 교차 순서로 비교. rAF와 실제 그린 게임 프레임을 분리, p50/95/99/max, 50/100/250ms 이상 횟수, 이동별 GPU 지연, 준비 작업별 시간, 장시간 메모리. 새 땅에 동일한 빈 화면/타일 누락 없는지, 렌더링 픽셀 동일 여부 확인.
3. 전체 FPS/긴 멈춤 악화가 없어야 하며, 실제 안드로이드·iPhone과 PC 확인 전 정식 유지/병합 금지. 702에 바로 적용하지 말 것. B-321 120Hz 터치 페이싱은 별도 비교. 최초 장비/주문서 및 바닥의 GPU readback/텍스처 업로드, gMake 동기 chunk 완료는 추가 분석 대상. 첫 전투 firstfight2 시각 승인과 실제 PC 검증도 별도.
4. PR #475에 독립 결과를 남겨 주고, 사용자가 승인하기 전 배포·병합·운영 데이터 변경 없음.

## 원본 기록
최종 Node:
```json
{
  "environment": "Node @napi-rs/canvas software; not Chromium or GPU",
  "groundPixelExact": 128,
  "groundOffExact": 32,
  "groundBaselineMs": {
    "n": 96,
    "median": 11.71,
    "p95": 42.892,
    "max": 252.988
  },
  "groundCandidateMs": {
    "n": 96,
    "median": 11.016,
    "p95": 49.618,
    "max": 269.263
  },
  "dropPixelExact": 231,
  "dropOffExact": 220,
  "firstCommonDrops": {
    "coldReads": 11,
    "warmReads": 0,
    "baselineMs": {
      "n": 11,
      "median": 0.739,
      "p95": 2.528,
      "max": 2.528
    },
    "candidateMs": {
      "n": 11,
      "median": 0.091,
      "p95": 1.316,
      "max": 1.316
    }
  },
  "idle": {
    "busy": {
      "n": 0,
      "read": 0,
      "ms": 0.037
    },
    "short": {
      "n": 1,
      "read": 0,
      "ms": 0.08
    },
    "cancel": {
      "n": 1,
      "read": 0,
      "ms": 0.005
    },
    "resize": {
      "n": 1,
      "read": 0,
      "ms": 0.008
    },
    "hidden": {
      "n": 1,
      "read": 0,
      "ms": 0.004
    },
    "input": {
      "n": 1,
      "read": 0,
      "ms": 0.013
    },
    "jobs": [
      {
        "n": 1,
        "read": 1,
        "ms": 2.026
      },
      {
        "n": 1,
        "read": 1,
        "ms": 0.804
      },
      {
        "n": 1,
        "read": 1,
        "ms": 0.821
      },
      {
        "n": 1,
        "read": 1,
        "ms": 0.691
      },
      {
        "n": 1,
        "read": 1,
        "ms": 0.512
      },
      {
        "n": 1,
        "read": 1,
        "ms": 0.61
      },
      {
        "n": 1,
        "read": 1,
        "ms": 0.849
      },
      {
        "n": 1,
        "read": 1,
        "ms": 0.553
      },
      {
        "n": 1,
        "read": 1,
        "ms": 0.718
      },
      {
        "n": 1,
        "read": 1,
        "ms": 0.995
      },
      {
        "n": 1,
        "read": 1,
        "ms": 0.537
      }
    ],
    "warmWorkMs": {
      "n": 11,
      "median": 0.718,
      "p95": 2.026,
      "max": 2.026
    }
  },
  "cacheHotAfterInsertion": true,
  "errors": []
}
```
순수 픽셀 연산:
```json
[
  {
    "n": 64,
    "fine": 0,
    "exact": 26,
    "baselineMedian": 0.196,
    "candidateMedian": 0.135,
    "baselineP95": 1.834,
    "candidateP95": 0.348
  },
  {
    "n": 64,
    "fine": 0.15,
    "exact": 26,
    "baselineMedian": 0.149,
    "candidateMedian": 0.193,
    "baselineP95": 0.238,
    "candidateP95": 0.783
  },
  {
    "n": 160,
    "fine": 0,
    "exact": 26,
    "baselineMedian": 1.688,
    "candidateMedian": 1.178,
    "baselineP95": 4.122,
    "candidateP95": 2.204
  },
  {
    "n": 160,
    "fine": 0.15,
    "exact": 26,
    "baselineMedian": 1.535,
    "candidateMedian": 1.31,
    "baselineP95": 2.911,
    "candidateP95": 3.563
  },
  {
    "n": 320,
    "fine": 0,
    "exact": 26,
    "baselineMedian": 4.722,
    "candidateMedian": 3.054,
    "baselineP95": 5.053,
    "candidateP95": 3.329
  },
  {
    "n": 320,
    "fine": 0.15,
    "exact": 26,
    "baselineMedian": 6.482,
    "candidateMedian": 4.746,
    "baselineP95": 15.355,
    "candidateP95": 8.581
  },
  {
    "n": 512,
    "fine": 0,
    "exact": 26,
    "baselineMedian": 12.008,
    "candidateMedian": 8.75,
    "baselineP95": 23.489,
    "candidateP95": 24.668
  },
  {
    "n": 512,
    "fine": 0.15,
    "exact": 26,
    "baselineMedian": 27.892,
    "candidateMedian": 22.09,
    "baselineP95": 102.421,
    "candidateP95": 103.737
  },
  {
    "n": 768,
    "fine": 0,
    "exact": 26,
    "baselineMedian": 27.472,
    "candidateMedian": 18.115,
    "baselineP95": 95.843,
    "candidateP95": 85.328
  },
  {
    "n": 768,
    "fine": 0.15,
    "exact": 26,
    "baselineMedian": 27.449,
    "candidateMedian": 21.021,
    "baselineP95": 35.913,
    "candidateP95": 30.79
  }
]
```
직전 v2 반복(전체 캔버스 타이밍의 편차 비교):
```json
{
  "environment": "Node @napi-rs/canvas software; not Chromium or GPU",
  "groundPixelExact": 128,
  "groundOffExact": 32,
  "groundBaselineMs": {
    "n": 96,
    "median": 19.471,
    "p95": 118.809,
    "max": 241.761
  },
  "groundCandidateMs": {
    "n": 96,
    "median": 16.562,
    "p95": 85.846,
    "max": 165.472
  },
  "dropPixelExact": 231,
  "dropOffExact": 220,
  "firstCommonDrops": {
    "coldReads": 11,
    "warmReads": 0,
    "baselineMs": {
      "n": 11,
      "median": 0.677,
      "p95": 2.447,
      "max": 2.447
    },
    "candidateMs": {
      "n": 11,
      "median": 0.076,
      "p95": 1.916,
      "max": 1.916
    }
  },
  "idle": {
    "busy": {
      "n": 0,
      "read": 0
    },
    "short": {
      "n": 1,
      "read": 0
    },
    "cancel": {
      "n": 1,
      "read": 0
    },
    "resize": {
      "n": 1,
      "read": 0
    },
    "hidden": {
      "n": 1,
      "read": 0
    },
    "input": {
      "n": 1,
      "read": 0
    },
    "jobs": [
      {
        "n": 1,
        "read": 1
      },
      {
        "n": 1,
        "read": 1
      },
      {
        "n": 1,
        "read": 1
      },
      {
        "n": 1,
        "read": 1
      },
      {
        "n": 1,
        "read": 1
      },
      {
        "n": 1,
        "read": 1
      },
      {
        "n": 1,
        "read": 1
      },
      {
        "n": 1,
        "read": 1
      },
      {
        "n": 1,
        "read": 1
      },
      {
        "n": 1,
        "read": 1
      },
      {
        "n": 1,
        "read": 1
      }
    ]
  },
  "cacheHotAfterInsertion": true,
  "errors": []
}
```
