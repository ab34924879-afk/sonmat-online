# 서버 보안 규칙 (Firebase)

손맛 온라인은 Firebase 두 곳을 씁니다.

| 곳 | 경로 | 쓰는 곳 |
|---|---|---|
| Firestore | `saves/{uid}` = `{data, id, t}` | 캐릭터 저장 (`CLOUD`), GM 도구 |
| Firestore | `saves/{uid}` (아이디가 `rc.<아이디>.<해시>`) | 비밀번호 복구 코드 (`RC`, 빌드 386). 숨은 복구용 계정 `rc.<아이디>.<해시>@sonmat-online.game`의 자기 문서라 지금 규칙 그대로 통과. data에는 복구 코드로만 풀리는 암호문만 있음 |
| Realtime Database | `pres/{서버}/L{층}/{uid}` | 다른 플레이어 보기, 파티, 회복, 말풍선 (`NET`) |
| Realtime Database | `online/{서버}/{uid}` | 서버 접속자 수 |

## 규칙이 막는 것

- 남의 캐릭터 기록 읽기·덮어쓰기·지우기 (자기 uid 문서만)
- 로그인 안 한 접근 전부
- 전체 플레이어 목록 훑기 (GM `peaceofage` 계정만 가능)
- 저장 문서에 다른 필드 끼워 넣기, 다른 아이디로 사칭(`id`는 로그인 이메일과 같아야 함), 너무 큰 문서
- 기록 삭제 (게임은 지우지 않음, GM도 불가)
- 남의 접속 정보(위치·파티·회복·채팅) 쓰기
- 이상한 값: 이름 24자·채팅 120자 초과, HP% 0~100 밖, 음수 회복, 숫자 자리에 객체 같은 것
- 그 밖의 모든 경로

## 규칙으로 못 막는 것

캐릭터 기록은 게임(브라우저)이 계산해서 JSON 문자열 하나로 올립니다. 규칙은 그 문자열 안의 레벨·금화를 믿을 수 있게 확인할 수 없어서,
마음먹은 사람이 **자기 캐릭터**를 고치는 것은 규칙만으로는 막을 수 없습니다. 이건 서버 쪽 검사(Cloud Functions)가 있어야 합니다.

## 접속 정보에 새 필드를 추가할 때

`NET`이 보내는 필드를 새로 만들면 `database.rules.json`의 `pres` 아래에 검사를 추가하세요.
추가하지 않아도 짧은 글자(200자 이하)·숫자·참거짓 값은 통과합니다. 객체는 막힙니다.

## 시험 (에뮬레이터)

Java 21 기준 firebase-tools 14를 씁니다.

```
npm i firebase-tools@14 @firebase/rules-unit-testing firebase
npx firebase emulators:exec --only firestore,database --project sonmat-online "node firebase/rules.test.mjs"
```

## 배포 (운영자 승인 후에만)

콘솔: Firebase 콘솔 → Firestore Database → 규칙 탭에 `firestore.rules` 내용 붙여넣기 → 게시.
Realtime Database → 규칙 탭에 `database.rules.json` 내용 붙여넣기 → 게시.
배포 전에 지금 규칙을 복사해 두면 문제가 생겼을 때 바로 되돌릴 수 있습니다.

CLI: `npx firebase deploy --only firestore:rules,database --project sonmat-online`
