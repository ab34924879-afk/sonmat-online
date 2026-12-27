#!/usr/bin/env bash
# 시험 서버(sonmat-test)의 회복 복구 함수가 실제로 동작하는지 본다. 가짜 회복 기록 하나를 만들고 회복함에 전달되는지 확인한 뒤 지운다.
set -uo pipefail
exec > >(tee "$HOME/heal-check.txt") 2>&1   # 결과를 남겨 나중에 다시 볼 수 있게
P=sonmat-test; R=asia-northeast3; DB=https://sonmat-test-default-rtdb.asia-southeast1.firebasedatabase.app
A="Authorization: Bearer $(gcloud auth print-access-token)"; F="https://firestore.googleapis.com/v1/projects/$P/databases/(default)/documents/casts"
echo "== 복구 재시도 간격"
SUB=$(gcloud eventarc triggers list --location "$R" --project "$P" --format='value(name,transport.pubsub.subscription)' | grep -i recover | awk '{print $NF}' | head -1)
if [ -n "$SUB" ]; then gcloud pubsub subscriptions update "$SUB" --min-retry-delay=1s --max-retry-delay=5s --project "$P" 2>&1 | tail -1; gcloud pubsub subscriptions describe "$SUB" --project "$P" --format='value(retryPolicy)'; else echo "구독을 찾지 못함"; gcloud eventarc triggers list --location "$R" --project "$P"; fi
echo "== 복구 함수 확인"
for n in 1 2 3; do
  ID="check-$(date +%s)-$n"; U="healcheck$n"; T=$(date +%s%3N)
  curl -gfsS -o /dev/null -X PATCH -H "$A" -H 'Content-Type: application/json' "$F/$ID" -d "{\"fields\":{\"id\":{\"stringValue\":\"$ID\"},\"by\":{\"stringValue\":\"check\"},\"srv\":{\"stringValue\":\"yeomyeong\"},\"pid\":{\"stringValue\":\"check\"},\"k\":{\"stringValue\":\"heal\"},\"st\":{\"stringValue\":\"new\"},\"t\":{\"integerValue\":\"$T\"},\"to\":{\"mapValue\":{\"fields\":{\"$U\":{\"integerValue\":\"1\"}}}}}}" || { echo "기록을 만들지 못함"; exit 1; }
  G=null; for i in $(seq 1 40); do G=$(curl -fsS -H "$A" "$DB/heal/yeomyeong/$U/m/$ID.json"); [ "$G" != null ] && break; sleep .4; done
  D=$(( $(date +%s%3N) - T )); ST=$(curl -gfsS -H "$A" "$F/$ID" | grep -A1 '"st"' | grep -o 'new\|sent\|late\|off')
  [ "$G" != null ] && echo "$n번째: 전달됨, ${D}ms, 상태 $ST" || echo "$n번째: 전달 안 됨, 상태 $ST"
  curl -fsS -o /dev/null -X DELETE -H "$A" "$DB/heal/yeomyeong/$U.json"; curl -gfsS -o /dev/null -X DELETE -H "$A" "$F/$ID"
done
echo "== 확인 끝"
