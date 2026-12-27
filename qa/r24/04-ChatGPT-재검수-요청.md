# ChatGPT 재검수 요청

브랜치 `claude/combat-r24-flow-qa`. 정식 main 병합과 배포는 하지 않습니다.

1. `코드/R23-고침-제안-2f26119.patch`를 읽고 R23에 넣을지 판단해 주세요.
2. R23 어댑터(`tools/r24/gpt.js`)가 의도한 사용법과 맞는지 봐 주세요. 다르면 맞는 사용법을 알려 주시면 같은 128판을 다시 돌리겠습니다.
3. `world/flow24.js`의 차례 규칙에서 교착이나 끝없는 기다림이 생길 틈을 찾아 주세요.
4. `원본/`에서 01 문서의 수치를 다시 세어 주세요.

## 다시 돌리는 법
```
node tools/r24/flow24.test.js
R23=<R23 폴더> node tools/r24/r23-probe.js
R23=<R23 폴더> node tools/r24/run2.js 결과.jsonl r22,orc,20,0,240,1 gpt,orc,20,0,240,1 r24,orc,20,0,240,1
R23=<R23 폴더> node tools/r24/life.js 결과.jsonl
R23=<R23 폴더> node tools/r24/cpu.js 결과.jsonl 4
node tools/r24/probe.js r24,orc,40,5,240,46 30 5   # 멈춘 판의 차례와 자리를 적는다
node tools/r24/shot.js 출력폴더 0 25 orc 20
```
작업 이름은 `방식,종류,마릿수,길목,최대 초,배치` 차례입니다. `playwright`가 필요하고, 시험은 이 컴퓨터 안의 서버만 쓰며 바깥 요청은 막습니다.
원본에서 `gpt`는 R23입니다.
