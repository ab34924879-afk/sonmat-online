#!/usr/bin/env bash
# 휴대폰 시험용 주소를 시험 서버(sonmat-test)에 만든다. 정식 게임과 정식 서버는 건드리지 않는다.
#   만들기: bash tools/heal_test_page.sh
#   지우기: bash tools/heal_test_page.sh undo      (지우지 않아도 14일 뒤 저절로 닫힌다)
# Google Cloud Shell에서 실행한다. PREP=1 이면 올릴 파일만 모으고 멈춘다.
set -euo pipefail
P=sonmat-test; HERE=$(cd "$(dirname "$0")/.." && pwd); W=$HOME/heal-page; GO='/qa/play.html?srv=test&heal=1&intro3=0'
# 도구가 지원하는 Node 22로 돌리고, 한꺼번에 200개씩 올리다 시간이 넘지 않게 10개씩 올린다
export FIREBASE_HOSTING_UPLOAD_CONCURRENCY=10
fb() { npx -y -p node@22 -p firebase-tools@14 firebase "$@" --project "$P"; }
say() { printf '\n== %s\n' "$*"; }
if [ "${1:-}" = undo ]; then fb hosting:channel:delete heal --force; rm -rf "$W"; say "시험 주소를 지웠어요"; exit 0; fi

say "1. 파일 모으기"
rm -rf "$W"; mkdir -p "$W/public/qa/build/space/world"
(cd "$HERE" && tar cf - --exclude=./.git --exclude=./.github --exclude=./android --exclude=./docs --exclude=./test --exclude=./tools --exclude=./functions --exclude=./firebase --exclude=./3d --exclude=./qa/build --exclude=./qa/hunt --exclude=./qa/gear-r3 --exclude='./*.md' --exclude=./firebase.json .) | tar xf - -C "$W/public"
cp "$HERE/qa/build/space/world/spacemeta.js" "$W/public/qa/build/space/world/"
# 게임 파일을 직접 열면 정식 서버로 가므로, 이 주소에서는 언제나 시험 서버 화면으로 보낸다
python3 - "$W/public/index.html" "$GO" <<'P'
import sys
p,go=sys.argv[1:];s=open(p,encoding='utf8').read();assert s.count('<head>')==1
open(p,'w',encoding='utf8').write(s.replace('<head>',"<head><script>if(!/^\\/qa\\//.test(location.pathname)){location.replace('%s');document.write('<plaintext style=display:none>')}</script>"%go))
P
cat > "$W/firebase.json" <<J
{"hosting":{"public":"public","redirects":[{"source":"/","destination":"$GO","type":302}],"headers":[{"source":"**","headers":[{"key":"X-Robots-Tag","value":"noindex"}]},{"source":"**/*.@(html|js|txt)","headers":[{"key":"Cache-Control","value":"no-cache"}]}]}}
J
du -sh "$W/public"; [ -z "${PREP:-}" ] || exit 0

say "2. 올리기 (몇 분 걸려요)"
cd "$W"
fb hosting:sites:list 2>/dev/null | grep -q "$P" || fb hosting:sites:create "$P" || true
# 이미 올라간 파일은 서버가 기억해서, 다시 하면 남은 것만 올린다
for i in 1 2 3 4 5; do
  fb hosting:channel:deploy heal --expires 14d 2>&1 | tee deploy.log && break
  [ $i = 5 ] && { say "멈춤: 올리지 못했어요. 이 화면을 Claude에게 보여 주세요"; exit 1; }
  say "중간에 끊겼어요. 20초 뒤 남은 파일부터 이어서 해요 ($i/5)"; sleep 20
done
U=$(grep -oE 'https://[a-z0-9-]+--heal-[a-z0-9]+\.web\.app' deploy.log | tail -1)
[ -s "$HOME/heal-check.txt" ] && { say "복구 기능 확인 결과"; cat "$HOME/heal-check.txt"; }
say "끝났어요. 휴대폰과 PC에서 이 주소를 여세요"; echo "$U"
