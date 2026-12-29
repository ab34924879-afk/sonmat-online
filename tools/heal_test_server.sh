#!/usr/bin/env bash
# 파티 회복 확인(B-238)을 시험 서버(sonmat-test)에만 넣거나 되돌린다. 정식 서버 이름은 받지 않는다.
#   넣기:     bash tools/heal_test_server.sh
#   되돌리기: bash tools/heal_test_server.sh undo
# Google Cloud Shell(sonmat-test를 관리하는 계정)에서 실행한다.
set -euo pipefail
P=sonmat-test; R=asia-northeast3; DB=https://sonmat-test-default-rtdb.asia-southeast1.firebasedatabase.app
HERE=$(cd "$(dirname "$0")/.." && pwd); W=$HOME/heal-test; KEEP=$W/rules-before.json; mkdir -p "$W/fn"
fb() { npx -y firebase-tools@14 "$@" --project "$P"; }
say() { printf '\n== %s\n' "$*"; }
stop() { printf '\n멈춤: %s\n' "$*"; exit 1; }
token() { gcloud auth print-access-token; }

say "1. 계정 확인"
gcloud projects describe "$P" --format='value(projectId)' >/dev/null 2>&1 || stop "이 계정으로는 $P 프로젝트를 볼 수 없어요. 시험 서버를 만든 계정으로 여세요."
fb database:instances:list >/dev/null 2>&1 || fb login --no-localhost

if [ "${1:-}" = undo ]; then
  say "2. 이전 규칙으로 되돌리기"
  [ -s "$KEEP" ] || cp "$HERE/firebase/database.rules.json" "$KEEP"
  curl -fsS -X PUT -H "Authorization: Bearer $(token)" --data-binary @"$KEEP" "$DB/.settings/rules.json"
  say "3. 함수 지우기"
  fb functions:delete heal healRecover healSweep --region "$R" --force
  say "되돌렸어요"; exit 0
fi

say "   요금제 확인"
B=$(gcloud billing projects describe "$P" --format='value(billingEnabled)' 2>&1 </dev/null) || true
case "$B" in
  True) echo "Blaze(종량제) 맞음";;
  False|"") stop "$P 는 무료(Spark) 요금제예요. 아무것도 바꾸지 않았어요. 함수를 넣으려면 Blaze가 필요하니 요금제를 먼저 정해 주세요.";;
  *SERVICE_DISABLED*|*"has not been used"*|*"not enabled"*|*"is disabled"*) echo "결제 확인 기능(Billing API)이 꺼져 있어 요금제를 알 수 없어요. 계속하고, Blaze가 아니면 아래에서 Firebase가 거절해요.";;
  *PERMISSION_DENIED*|*"does not have permission"*) echo "이 계정에는 결제 정보를 볼 권한이 없어 요금제를 알 수 없어요. 계속하고, Blaze가 아니면 아래에서 Firebase가 거절해요.";;
  *) printf '%s\n' "$B"; stop "요금제를 확인하지 못했어요. 바로 위 글을 Claude에게 보여 주세요. 아무것도 바꾸지 않았어요.";;
esac
LOC=$(gcloud firestore databases describe --database='(default)' --project "$P" --format='value(locationId)')
[ "$LOC" = "$R" ] || stop "$P 의 Firestore 위치가 서울이 아니라 $LOC 이에요. 이 글을 Claude에게 알려 주세요."

say "2. 지금 규칙 보관 ($KEEP)"
[ -s "$KEEP" ] || curl -fsS -H "Authorization: Bearer $(token)" "$DB/.settings/rules.json" -o "$KEEP"

say "3. 함수와 규칙 넣기 (몇 분 걸려요)"
# 함수 설치에 필요한 시험 서버의 Google 기능을 미리 켠다 (켜는 것 자체는 무료)
gcloud services enable cloudbilling.googleapis.com cloudresourcemanager.googleapis.com cloudfunctions.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com run.googleapis.com eventarc.googleapis.com pubsub.googleapis.com cloudscheduler.googleapis.com firebaseextensions.googleapis.com --project "$P" || stop "필요한 기능을 켜지 못했어요. 바로 위 글을 Claude에게 보여 주세요."
echo "기능이 켜지기를 1분 기다려요"; sleep 60
cp "$HERE"/functions/{heal,healcall,healfn,duel,duelstat}.js "$W/fn/"
cp "$HERE/firebase/b238.database.rules.json" "$W/rules.json"
echo "const { initializeApp } = require('firebase-admin/app'); initializeApp(); Object.assign(exports, require('./healfn'));" > "$W/fn/index.js"
echo '{"name":"heal-test","private":true,"main":"index.js","engines":{"node":"22"},"dependencies":{"firebase-admin":"^13.0.0","firebase-functions":"^6.0.0"}}' > "$W/fn/package.json"
printf 'HEAL_DB_URL=%s\nHEAL_BACK=1\n' "$DB" > "$W/fn/.env"
echo '{"database":{"rules":"rules.json"},"functions":[{"source":"fn","codebase":"healtest"}]}' > "$W/firebase.json"
cd "$W"; (cd fn && npm install --no-audit --no-fund --silent)
for i in 1 2 3 4 5; do fb deploy --only functions:healtest --force 2>&1 | tee "$W/deploy.log" && break; grep -qi "blaze" "$W/deploy.log" && stop "$P 가 Blaze(종량제) 요금제가 아니에요. 함수와 규칙은 바뀌지 않았어요."; echo "--- 실패한 이유"; grep -iE "error|denied|permission|HTTP" "$W/deploy.log" | tail -6 | cut -c1-400; [ $i = 5 ] && stop "함수를 넣지 못했어요. 바로 위 글을 Claude에게 보여 주세요."; say "처음 넣을 때는 권한이 준비되는 데 시간이 걸려요. 2분 뒤 다시 해요"; sleep 120; done
fb deploy --only database

say "4. 기록 자동 삭제와 복구 간격"
for c in casts pinv parties; do gcloud firestore fields ttls update exp --collection-group=$c --enable-ttl --async --project "$P" --quiet || echo "($c 자동 삭제는 나중에 다시)"; done
SUB=$(gcloud eventarc triggers list --location "$R" --project "$P" --format='value(name,transport.pubsub.subscription)' | grep -i recover | awk '{print $NF}' | head -1)
if [ -n "$SUB" ]; then gcloud pubsub subscriptions update "$SUB" --min-retry-delay=1s --max-retry-delay=5s --project "$P" || echo "(복구 간격은 나중에 다시)"; else echo "(복구 구독을 찾지 못함)"; fi

say "끝났어요. Claude에게 '끝났어'라고 알려 주세요"
