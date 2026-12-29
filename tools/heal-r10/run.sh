#!/usr/bin/env bash
# 파티 회복 시험(10차, 11차)을 가상 서버에서 그대로 돌린다. 정식 서버와 시험 서버에는 접속하지 않는다.
# 필요한 것: Node 22, Java 11 이상(가상 서버), 화면 시험은 Xvfb와 openbox(창 최소화만)
#   bash tools/heal-r10/run.sh setup              부품 내려받기 (처음 한 번)
#   bash tools/heal-r10/run.sh unit               꺼짐 모의 시험 893개 (부품 없이 됨, 약 20초)
#   bash tools/heal-r10/run.sh rules              함수와 데이터베이스 규칙 168개 (약 1분)
#   bash tools/heal-r10/run.sh game 이름 [환경]   진짜 게임 화면 두 개. 이름: move speed main kill tab multi leave regress regress2
#      예) game main W=stale      위치가 늦게 닿을 때의 거리 10가지 × 2
#          game main W=miss       상대가 받기 전에 꺼짐, 돌아오지 않음, 둘 다 꺼짐
#          game kill DEV=0:0,1:20000,1:60000    강제 종료 12순간 (DEV = 다른 기기인지:몇 ms 뒤)
#          game tab LAG=250 D=5,15,25,35          누른 직후 탭 숨김 (30~50ms 안에 든 것을 따로 셈)
#          game tab MIN=1 LAG=250 D=5,15,25,35    누른 직후 창 최소화
#          game speed KR=1 N=30       누름에서 상대 HP 숫자까지 (한국 거리를 흉내 낸 어림값)
#          game leave W=back,ret,close,recv
#          game meter                 검수 상자의 속도 재기 단추
set -euo pipefail
R=$(cd "$(dirname "$0")/../.." && pwd); H=$R/tools/heal-r10; W=${R10_DIR:-/tmp/heal-r10}; O=${OUT:-$W/out}; mkdir -p "$W/fn" "$O"
need() { [ -d "$W/node_modules/firebase-tools" ] || { echo "먼저: bash tools/heal-r10/run.sh setup"; exit 1; }; }
files() { cp "$R"/functions/{heal,healcall,healfn,duel,duelstat}.js "$H"/fn/* "$W/fn/"; ln -sfn "$W/node_modules" "$W/fn/node_modules"; cp "$H/firebase.json" "$W/"; cp "$R/firebase/firestore.rules" "$W/f.rules"; cp "$R/firebase/b238.database.rules.json" "$W/rules.json"
  printf 'HEAL_DB_URL=https://sonmat-heal-default-rtdb.asia-southeast1.firebasedatabase.app\nHEAL_BACK=1\n' > "$W/fn/.env"; }
case "${1:-}" in
  setup) cp "$H"/package*.json "$W/"; (cd "$W" && npm ci --no-audit --no-fund && { [ -n "${PLAYWRIGHT_BROWSERS_PATH:-}" ] || npx playwright install chromium; });;
  unit) V=1 node "$R/functions/healcrash.test.js" | tee "$O/unit.txt" | grep -E "FAIL|passed";;
  rules) need; files; had=0; [ -e "$R/functions/node_modules" ] && had=1 || ln -s "$W/node_modules" "$R/functions/node_modules"; trap '[ $had = 1 ] || rm -f "$R/functions/node_modules"' EXIT
    cd "$W"; CSV="$O/distance.csv" npx firebase emulators:exec --config firebase.json --only firestore,database --project sonmat-heal "node $R/firebase/heal.test.mjs" 2>&1 | grep -v "WARNING\|^i " | tee "$O/rules.txt" | grep -E "^FAIL|passed";;
  game) need; files; n=$2; shift 2; cat "$H/game/head.js" "$H/game/$n.js" "$H/game/tail.js" > "$W/$n.mjs"; cp "$H/game/server.mjs" "$R/qa/heal.js" "$W/"
    # 시험 도구(Playwright)는 모든 화면을 "보고 있는 것"으로 속인다. 진짜로 숨겨지게 끈다 (내려받은 사본에서만)
    sed -i 's/"Emulation.setFocusEmulationEnabled", { enabled: true }/"Emulation.setFocusEmulationEnabled", { enabled: false }/' "$W/node_modules/playwright-core/lib/coreBundle.js"
    cd "$W"; for kv in "$@"; do export "${kv?}"; done
    node_modules/.bin/firebase emulators:start --config firebase.json --project sonmat-heal > "$O/emulator.log" 2>&1 & E=$!; S=; trap 'kill $S 2>/dev/null; kill -INT $E 2>/dev/null; wait $E 2>/dev/null || true' EXIT
    for i in $(seq 90); do grep -q "All emulators ready" "$O/emulator.log" && break; sleep 1; done
    curl -fsS -X PUT -H "Authorization: Bearer owner" --data-binary @rules.json "http://127.0.0.1:9000/.settings/rules.json?ns=sonmat-heal-default-rtdb" > /dev/null
    node server.mjs "${GAME:-$R}" 8107 > "$O/server.log" 2>&1 & S=$!; sleep 1; kill -0 $S 2>/dev/null || { echo "8107번을 다른 프로그램이 쓰고 있어요"; exit 1; }
    xvfb-run -a -s "-screen 0 1700x1000x24" bash -c "command -v openbox > /dev/null && { openbox 2>/dev/null & sleep 1; }; node $n.mjs 8107 '$O/game-$n.txt'";;
  *) sed -n 2,19p "$0";;
esac
