# 손맛 온라인 · 사운드 659 시험판

2026-12-27 KST. 정식 반영과 배포 미승인. 37046cf + main 7ad9b855 병합 후의 음원 기준이다. 이전 REVIEW, SOUND32, qa32, LICENSE-TRACE, SOUND-QA와 pack별 메모는 과거 작업 이력이다. 이전 자료에서 보류한 39개는 원문 확인 이후에도 기존 대체 경로를 유지한다.

## 검수 파일

- files659.csv는 보관 410개, audio/FILES659.csv는 패키지 후보 329개를 기록한다. 39개는 기존 제외, 42개는 추가 비교용 제외다. GitHub 브랜치 전체를 공개하면 제외가 적용되지 않는다. 반드시 web-stage.py의 별도 출력으로 검사한다.
- hit35.csv는 main 19개 타격음과 16개 사망음의 SHA-256 대조다. 보존본은 tools/sfx51.py의 재생성 결과와 일치한다. 별도 망령 3개는 이 수에 포함하지 않는다.
- original-pages.csv는 기존 미러 단독 33곳을 포함한 원문 대조표다. 확인 날짜는 열람일이며 최초 라이선스 부여일과 다를 수 있다. 화면은 별도 전달한 보관 묶음에 있다. 원문과 각 게임 파일의 편집 전 파형이 모두 일치하는지는 미확인이다.
- sound-active.csv는 기본 로드 또는 재생 경로의 Sound 33개다. sound35.csv에는 현재 닫힌 서리 왕국의 두 장치용 경로도 포함한다. 생성 원본은 총 30개다. 생성 대조 기록은 보존본을 승계했으며 개별 약정, 실제 이용자의 재생과 제3자 권리는 미확인이다.
- voice-inputs.csv는 HQ 미리듣기 4개를 기록한다. 입력을 ID.mp3로 모아 python tools/voices659.py INPUT OUTPUT으로 재현한다. voice659.csv에 25개 구간과 측정치를 기록했다. 이전 나안 3개는 d6f5c087 부모와 보관 ZIP에서 일치한다. 비교용으로만 사용한다.
- 집단 전투 루프, 몬스터 스킬 판정, 이동, 배치, 저장과 서버는 빌드 659 기준이다. 예전 시험판의 몬스터 사전 발성 삽입은 적용하지 않았다. 기기에서의 음색 구분, 혼합 청취, 지연 및 복귀는 미확인이다.

## 배포 없이 검증

전체 체크아웃에서 python tools/test659.py, python tools/check-rights.py, python tools/web-stage.py NEW_LOCAL_DIRECTORY 순으로 검사한다. test659.py --tree TREE.json은 원격 Git 목록과 파일별 Git blob을 확인하며 교체 음성만 로컬 SHA-256을 다시 잰다. 다른 파일은 기존 Git blob과 SHA-256 대조표를 승계한다. web-stage.py --plan TREE.json은 포함 목록만 출력한다. TREE.json은 [경로, Git blob, 바이트 수] 행의 JSON 배열이다.
