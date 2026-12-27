# 빌드 652 × R18 집단전투 QA 통합

2026-12-27, 시험 브랜치 전용. 정식 서버 배포 및 운영 데이터 변경 없음.

- 정식 b652: `0ddcbcd9c350b12d32642b088b664260a491b8e0` (#412, NPC 미세 떨림 수정).
- R18 기준: `f686963560b8234029d68c1f9ab78f1023455b72`.
- R18 분기 후 652 커밋의 변경 4개 파일을 정확히 이식(충돌 없음); 엔진 `world/space.js` blob `c04bc98167d66bdea1408a56b0a8dd2dfbee1a96` 그대로. 원본 652 변경 37줄(index.html)과 동일. WORKLOG/IMPROVEMENT_BACKLOG/version.txt는 정식 b652와 동일. merge commit이 아닌 수정 내용 이식.
- NPC 상체 자세 9단계 보간, 발 고정, 기존 전용 동작/그래픽 유지. 기존 R18 전투 기능 및 사거리 전환 유지. R19 후보는 50ms 목표 미통과로 적용하지 않음.

## 이번 오프라인 재검수 (실제 실행)
- index inline classic scripts 31개 문법 검사 통과.
- `node tools/b651_spawn.cjs .`: 8005개체, 용암 슬라임 94, 경비병 12, 장면 해시 `4e4f024d2eb755a190e4b51e7018914239bc07f5fba57fcb891bb295afffb445`. 지형/시야 120075건 해시 `696747b22dc03723cf02bffa672926264354d8bec169bea690e9151ba89c5043`, b651 일치.
- `node tools/space_test.js`: 120/120.
- `node tools/space_r18_spawn.cjs`: 위치/방향 880건 일치.
- `node tools/space_r11_test.js`: 527989 후보 순서/128000 조회 PASS.
- `node tools/space_r14_test.js`: 활성/휴면/생명주기 720프레임 PASS.

## 남은 검수
NPC 표시 수정과 함께 실제 PC/모바일 렌더링 및 4배 CPU 감속(S.begin~S.end 및 전체 프레임) 재측정 필요. R18 기존 8,640프레임 >100ms 0회, >50ms 19회는 이전 빌드 측정이지 b652에서의 신규 성능 결과가 아니다. 다음 집단전투 개선은 이 통합 브랜치 기준으로 S 사거리 공격 접근 및 50ms 초과 끊김을 우선 검토. 정식 반영 금지.
