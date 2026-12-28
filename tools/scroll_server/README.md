# 강화 주문서 서버 처리안 (시험용, B-275)

운영 서버와 Firebase에는 쓰지 않습니다. 몬스터 공유 시험 서버(`claude/project-thread-g3keuf` 가지의 `server/`, d5f80f5와 6babdbed에서 확인)의 사본에 네 파일을 넣고 돌립니다. 그 가지의 파일은 고치지 않습니다.

```
node scroll_ground.test.js 60   # 강제 종료 60번 포함 15가지
node net.test.js 100          # 진짜 서버와 연결에서 통신 끊김, 재접속, 중복 접속, 파티 탈퇴 7가지
node elig.test.js               # 지금 파티 자격 규칙이 휴식, 버프, 회복을 어떻게 세는지
```
