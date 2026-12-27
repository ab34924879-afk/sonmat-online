#!/usr/bin/env bash
# 파티 회복 비상 중단 스위치를 시험 서버(sonmat-test)에서만 20분 켰다가 스스로 끈다 (B-238). 정식 서버 이름은 받지 않는다.
#   bash tools/heal_test_off.sh        20분 켜 둠 (Ctrl+C를 눌러도 끄고 끝남)
#   bash tools/heal_test_off.sh end    바로 끄기
# Google Cloud Shell(sonmat-test를 관리하는 계정)에서 실행한다.
set -euo pipefail
U=https://sonmat-test-default-rtdb.asia-southeast1.firebasedatabase.app/cfg/healOff.json
put() { curl -fsS -X "$1" -H "Authorization: Bearer $(gcloud auth print-access-token)" ${2:+--data "$2"} "$U" >/dev/null; }
end() { put DELETE && printf '\n== 스위치를 껐어요. 시험 서버의 파티 회복이 다시 됩니다\n'; }
if [ "${1:-}" = end ]; then end; exit 0; fi
trap end EXIT
put PUT true
printf '== 스위치를 켰어요. Claude에게 "켰어요"라고 알려 주세요\n   20분 뒤 스스로 꺼져요. 이 창은 닫지 마세요\n'
sleep 1200
