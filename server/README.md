# 몬스터 공유 서버 (시험판)

모든 유저가 같은 몬스터와 싸우게 하는 게임 서버입니다. 정식 게임에는 연결되어 있지 않습니다. 정식 Firebase, 유저 저장 데이터, 운영자 계정에는 붙지 않습니다.
구조와 정한 규칙, 측정값, 남은 일은 [docs/shared-world.md](../docs/shared-world.md)에 있습니다.

## 켜기
```
cd server && npm install && npm run trial      # ws://localhost:8787, 시험 명령 켜짐
npm test                                       # 게임 규칙과 같은지 확인하고 서버만 시험 (약 20초, 강제 종료 5번 포함)
```
포트 바꾸기: `node server.js --port 9000 --test`. 로그인과 서버가 가진 캐릭터로 돌리기: `node server.js --test --db 시험.db` (계정과 캐릭터가 이 파일에만 남음, 게임 주소에 `&srvtok=세션`을 더함). 게임 폴더를 로컬 웹 서버로 열고 주소에 `?srv=ws://localhost:8787`을 붙이면 연결됩니다 (공간 점유 엔진도 함께 켜집니다).
`?srv=`는 게임을 localhost나 사설망 주소에서 열었을 때만 듣습니다. 정식 주소에서는 아무 일도 하지 않습니다.

## 게임 규칙을 고친 뒤
서버는 `index.html`의 전투 코드를 그대로 떼어 씁니다 (`server/gen/`, 손으로 고치지 않음).
```
node tools/build_server_rules.mjs              # 전투 규칙, 보스 시간표
NODE_PATH=$(npm root -g) node tools/build_server_world.js   # 땅, 벽, 몬스터 배치 (Playwright, 약 1분)
```

## 시험 명령 (`--test`일 때만, HTTP)
| 주소 | 하는 일 |
|---|---|
| `/state?lay=0&x=415&y=255&r=30` | 지금 틱, 몬스터(번호, 몇 번째 생, 자리, HP, 죽음, 대상), 유저, 물건 |
| `/log?from=0&max=20000` | 번호가 붙은 사건: spawn, dmg, miss, die, xp, drop, pick, hurt, heal, party, rej, join, gone, back, leave |
| `/place?x=415&y=255&n=40&type=orc,gwolf&lay=0&hp=2&clear=34` | 몬스터 놓기. `aggro=1` 바로 쫓기, `resp=초` 다시 태어나기 |
| `/warp?uid=... (서버 캐릭터는 t_계정)&x=...&y=...&lay=...` | 유저 옮기기 |
| POST `/account` `{id,pw,char:{nm,lv,cls,eq,bag}}`, POST `/login` `{id,pw}` | `--db`일 때 시험 계정 만들기, 세션 받기. `hello`에 `{tok,slot}`을 보냄 |
| `/metrics`, `/reset` | 틱 계산 시간, 메모리, 통신량, 거절한 요청 수 / 다시 재기 |

## 화면과 서버를 견주는 법
게임 화면에서 `SHARED.view()`를 부릅니다. 몬스터 번호 `id`와 `life`는 서버와 같습니다.
- 몬스터와 다른 유저의 **자리**: `view().tick`(소수)과 가장 가까운 서버 틱의 자리와 견줍니다. 화면은 약 0.1초 전을 부드럽게 보여 줍니다.
- **HP와 죽음**: 몬스터마다 있는 `at` 틱의 서버 상태와 견줍니다.
- `up`이 false면 끊긴 동안이니 견주지 않습니다. `/state`는 부를 때의 틱만 주므로, 틱마다 견주려면 같은 프로세스에서 `require('./server')({port:0,test:true})`로 켜고 `room.tick` 뒤에 `room.state()`를 모읍니다.
