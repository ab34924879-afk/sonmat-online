# R4 Claude 독립 검수 자료

검수 전용입니다. main에 병합하지 마세요.

- [CLAUDE-REVIEW.md](CLAUDE-REVIEW.md): 검수 결과
- [summary.csv](summary.csv): 318조건 요약. `사용여부`가 `폐기`인 행은 시험 조작 모형의 결함(벽 너머 대상 선택)으로 판단에 쓰지 않았습니다.
- [evidence/](evidence): 원시 결과. 파일 이름은 CSV의 `자료` 열과 같습니다. 각 조건의 시드는 `seed`입니다.
- [scripts/](scripts): 실행에 쓴 코드 기록입니다. 경로가 Claude 작업 공간 기준이라 그대로 실행되지 않습니다.
- [guide-phone-after-fix.png](guide-phone-after-fix.png): 안내 버튼 한 줄 수정을 메모리에서만 적용했을 때의 화면입니다. 원본에서는 버튼이 나오지 않습니다.

`규칙` 열의 655와 657은 정식판, r4는 R6 규칙의 시험판입니다. 시험 코드와 게임 파일은 이 브랜치에서 바꾸지 않았습니다.
