set -e
prefix=match
rm -f ${prefix}[ab]sync*.json
for k in a b; do
 other=a; v=11; if [ "$k" = a ];then other=b; v=10;fi
 KEY=$prefix$k OTHER=$prefix$other PAIR=true OUT=$prefix$k N=${N:-10} timeout 510 python qa/crypt659/r11/replay.py "$v" >$prefix$k.log 2>&1 &
done
wait
python qa/crypt659/r11/summarize.py ${prefix}a ${prefix}b
