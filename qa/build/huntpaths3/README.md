# 손맛 온라인 R3 · 철문 수비 진지 QA

Claude 독립 검수용입니다. [검수보고서](REVIEW.md), [전체 결과 CSV](results/전체결과.csv), [원시 결과](results/), [게임 원본](game.txt), [전용 게시판](world/huntboard.js), [실행기](run.cjs)를 함께 확인해 주세요.

## 기준

- 이 브랜치는 R2 커밋 `23b491394ef2085ea84250065d97f6d3394d9da6`에서 분기했습니다. 정식판 653은 별도 비교 기준입니다. 이 브랜치 전체를 main에 병합하거나 배포하지 마세요.
- R3 game.txt Git blob은 `328d6801c340f3d24625710881baf2fe244c91e4`입니다. 보고서로 재구성할 필요가 없습니다.
- R2의 qa/build/huntpaths2/game.txt와 이 폴더의 game.txt를 비교하세요. 게시판은 루트의 world/huntboard.js와 이 폴더의 world/huntboard.js를 비교하세요. 전투 타입은 gtroll, 게시판 키는 qaGateTroll입니다.
- R3-31.json부터 R3-39.json까지 108조건, field35.json 12조건입니다. R2-35.json 18조건과 check-FULL-35.json 12조건은 별도 대조 자료입니다.

## 로컬 시험

별도 체크아웃의 저장소 루트에서 Node.js 24로 실행합니다. 기존 패키지의 실행기에서 runtime 의존 파일 경로만 저장소 루트 기준으로 변경했습니다. 출력 이름은 기존 파일과 겹치지 않게 지정하세요.

```sh
node qa/build/huntpaths3/run.cjs r3 35 123 repeat35
FIELD=1 node qa/build/huntpaths3/run.cjs r3 35 123 field-repeat
FULL=1 node qa/build/huntpaths3/run.cjs r3 35 123 full-repeat
node qa/build/huntpaths3/run.cjs r2 35 123 control35
```

브라우저는 로컬 정적 서버에서만 확인하세요. 저장소 루트에서 `python -m http.server 8080 --bind 127.0.0.1`을 실행하고 아래 주소로 접근합니다.

`http://127.0.0.1:8080/qa/play.html?build=huntpaths3&srv=local&cls=knight&lv=35&enh=3&gfx=2&drsmin=1`

QA 로더의 가짜 서버를 사용하세요. game.txt를 HTML로 직접 열지 마세요. 12조건 버튼은 단일 대상 비교용입니다. 철문 수비 진지 이동 버튼으로 실제 배치를 확인하세요. 수동 회피, 거리 유지, 점멸과 브라우저 실행 결과를 Node 결과와 구분해 주세요. 운영 계정, Firebase, main, R20 및 배포 설정은 변경하지 마세요.
