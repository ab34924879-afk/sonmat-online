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

## 서버 검사 (functions/, 레벨·금화 조작 잡기)

`saves/{uid}`가 바뀔 때마다 Cloud Function `checkSave`가 직전 기록과 비교합니다.

- 걸리는 것: 같은 캐릭터가 저장 사이 시간에 비해 레벨이 너무 빨리 오름(1분에 1레벨분 + 3레벨 여유, Lv10까지는 안 봄),
  금화가 너무 빨리 늘어남(1분에 3만 + 10만 여유), 최고 레벨(50) 초과, 금화 20억 초과·음수, 강화 15 초과, 물약 10만 개 초과, 깨진 저장.
  기준은 정상 플레이 최고 속도보다 훨씬 넉넉하게 잡았습니다. 값은 `functions/check.js`의 `LIMIT`.
- GM 도구로 고친 기록(`gm: true`, GM 계정만 쓸 수 있음)은 검사하지 않습니다.
- 결과는 `flags` 컬렉션에 남고 GM 도구의 **의심 기록** 버튼으로 봅니다.

모드 (`functions/.env`의 `SAVE_CHECK_MODE`):
- `flag` (기본): 기록만 남김. 처음 1~2주는 이걸로 두고 의심 기록에 정상 플레이어가 걸리는지 봅니다.
- `revert`: 기록을 남기고 그 저장을 직전 기록으로 되돌립니다. 게임은 '다른 기기의 기록'으로 알고 되돌린 기록을 불러옵니다.
  되돌린 기록은 의심 기록의 **복구** 버튼으로 GM이 확인 후 다시 살릴 수 있습니다.
  '높은 레벨 캐릭터가 새로 생김'은 저장 코드 가져오기와 구별이 안 돼서 이 모드에서도 표시만 합니다.

시험: `cd functions && npm test` (기준 25개), 에뮬레이터 연결 시험은 `firebase/save-check.test.mjs`.

배포 (운영자 승인 후에만):
1. Firebase 요금제를 Blaze(종량제)로 바꿉니다. 함수는 무료 사용량(월 200만 회 호출)이 있어 지금 규모면 대부분 0원입니다. 예산 알림을 걸어 두세요.
2. `functions/index.js`의 `REGION`을 Firestore 데이터베이스 위치와 같게 맞춥니다 (콘솔 > Firestore > 데이터베이스 위치).
3. `cd functions && npm ci`, 그다음 `npx firebase deploy --only functions --project sonmat-online`.
   처음 배포 때 `SAVE_CHECK_MODE`를 물으면 `flag`.
   서버 검사만 새로 올릴 때는 `--only functions:checkSave`. 결투 함수는 함께 올리지 않습니다.
   HP 성장 씨앗은 꺼져 있습니다. `firestore.rules`의 `growth` 읽기 규칙을 올린 뒤에만 `functions/.env.sonmat-online`에 `GROWTH_SEED=on`을 적습니다.
4. 보안 규칙(`flags` 읽기, `gm` 표시 허용)도 이번 파일로 다시 적용해야 GM 도구의 의심 기록·저장이 됩니다.

## HP 성장 씨앗 (`growth/{uid}`, B-064)

- 캐릭터를 처음 저장할 때 `checkSave` 함수가 계정마다 `{seed, t}`를 한 번만 만듭니다. 플레이어는 읽기만, 아무도 고칠 수 없습니다.
- 게임은 씨앗 + 캐릭터 칸 + 레벨로 그 레벨의 HP를 정합니다. 재접속, 저장 되돌리기, 삭제 후 재생성을 해도 같은 값입니다.
- 이미 저장된 값(`hpA`)과 이 규칙 이전에 오른 레벨(`hpF`까지)은 바꾸지 않습니다.
- 공식이 바뀌면 `GROWTH.TABLES` 끝에 새 표를 더합니다. 게임(`index.html`)과 서버(`functions/growth.js`)의 코드는 글자까지 같아야 하며 `npm test`가 비교합니다.
- 서버에 씨앗이 없으면(함수·규칙 배포 전) 게임은 예전처럼 무작위로 정합니다.
- 어긋난 값은 의심 기록에 `hp-roll`·`hp-bad`·`hp-keep`으로 남기만 하고, `revert` 모드에서도 되돌리지 않습니다.
- 배포: 규칙과 함수(위 '서버 검사 배포'). 게임이 먼저 나가 있어도 되며, 배포하면 다음 저장부터 씨앗이 만들어집니다.
- 시험: `firebase/growth.test.mjs` (에뮬레이터)

## 결투장 심판 (`functions/duel.js`·`duelcall.js`, B-062)

1대1 결투의 피해와 승패를 정하는 함수 `duel`(asia-southeast1)입니다. 게임은 "무슨 공격을 했다"만 보내고, 피해·사거리·재사용 대기·MP는 함수가 정합니다.

- 저장 자리(Realtime Database): `duel/{서버}/now` 지금 판(로그인한 사람 읽기), `duel/{서버}/ask/{uid}` 받은 신청(본인만 읽기),
  `duelp/{판}` 능력치 재료와 `duelx/{uid}` 끊김 횟수(아무도 못 읽음). 쓰기는 모두 함수만 합니다.
- 능력치는 서버에 저장된 `saves/{uid}`로 계산합니다. 계산식은 `functions/duelstat.js`인데, **손으로 고치지 말고** 게임에서 뽑아 만듭니다.
  `index.html`의 능력치·장비·직업 계산을 바꾸면 `node tools/build_duelstat.mjs`를 돌리고 함수를 다시 배포하세요. `npm test`가 다르면 알려 줍니다.
- 게임에서는 주소에 `?duel=1`이 있을 때만 켜집니다(기본 꺼짐).
- 시험: `cd functions && npm test`, 가상 서버 시험은
  `npx firebase emulators:exec --only firestore,auth,functions,database --project sonmat-online "node firebase/duel.test.mjs"`(약 2분).

배포 (운영자 승인 후에만). `checkSave`(HP 성장 검사 포함)는 스텟 수치가 확정될 때까지 배포하지 않기로 했으니, **결투 함수 이름을 꼭 붙여서** 그것만 올립니다:
1. `cd functions && npm ci && cd ..`
2. `npx firebase deploy --only functions:duel,database --project sonmat-online` (결투 함수와 결투장 읽기 규칙). `SAVE_CHECK_MODE`를 물으면 `flag`.
3. 두 계정으로 `?duel=1` 시험을 마친 뒤 게임에서 기본으로 켭니다.
