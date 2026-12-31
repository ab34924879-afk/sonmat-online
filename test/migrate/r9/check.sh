#!/usr/bin/env bash
# 9차 검수가 독립 확인을 청한 것을 한 번에 돌린다. 하나라도 실패하면 종료 코드 1
# 쓰기: SERVER=게임 서버 폴더 [LOGS=기록 폴더] bash r9/check.sh base          Linux와 Windows (Windows에서는 Git Bash)
#       SERVER=... ADMIN=firebase-admin 이 깔린 node_modules  FN=고친 숙련 1판  FN2=숙련 2판  bash r9/check.sh fire twice r8/twice.js     가상 Firestore 안에서.
#       같은 계정 이름을 쓰는 시험이 있으므로 시험마다 가상 서버를 새로 켠다 (.github/workflows/migrate-check.yml 참고)
cd "$(dirname "$0")/.."; export BUILD=${BUILD:-711}; L=${LOGS:-r9/logs}; mkdir -p "$L"; bad=0
go(){ n=$1; shift; local t=$SECONDS; node --no-warnings "$@" >"$L/$n.txt" 2>&1 </dev/null; c=$?; echo "[$c] $n ($((SECONDS-t))초) $(grep -a '^통과 [0-9]*, 실패' "$L/$n.txt" | tail -1)"; if [ -n "$GITHUB_ACTIONS" ]; then echo "<<<기록 $n"; cat "$L/$n.txt"; echo ">>>"; fi; if [ $c != 0 ]; then bad=1; grep -av '^통과' "$L/$n.txt" | tail -25; fi; }
os=$(uname -s)
case $1 in
base) go hash r10/hash.js; go counter r10/counter.js; go twolists r11/counter.js; go duelstat r11/duelstat.js; go rows r12/counter.js; go numbers r13/counter.js; go spawn r14/spawn.js; go platform r9/platform.js; go gold r7/gold.js; go retire r8/retire.js; go far r8/far.js; go sale r7/sale.js; go last r7/last.js; go kill r7/kill.js; go proof r8/proof.js 100000 7
 if [ "$os" = Linux ]; then go linux r10/linux.js; go kernel r11/linux.js; go logfull r12/linux.js; go gate r6/gate.js; if [ "$(id -u)" = 0 ]; then DISK=1 go far-disk r8/far.js; fi; fi;;
fire) go "$2" "$3";;
esac
exit $bad
