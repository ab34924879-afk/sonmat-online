#!/bin/sh
# 견습 패키지 검수판을 qa/build/squire/ 에 담는다: qa_build.sh 로 바뀐 게임 파일을 담고, 숙련 규칙, 글꼴, 검수 도구를 더한다
#   sh tools/qa_squire.sh <커밋>      (정식에는 아무것도 바꾸지 않는다. qa/play.html?build=squire 에서만 열린다)
set -e
ref=${1:-HEAD}; cd "$(git rev-parse --show-toplevel)"; sh tools/qa_build.sh squire "$ref" "견습 패키지 검수판" >/dev/null
out=qa/build/squire; rm -rf $out/firebase* $out/test;
sed -i 's#url(fonts/songmyung-job#url(qa/build/squire/fonts/songmyung-job#' $out/fieldfx/jobfx2.js; mkdir -p $out/functions; git show "$ref:functions/mastery.js" > $out/functions/mastery.js; cp qa/squire/qa.js $out/qa.js
python3 - $out <<'P'
import json,sys,hashlib
o=sys.argv[1];g=open(o+'/game.txt',encoding='utf8').read()
import re,pathlib
# 스타일이 부르는 새 그림은 게임이 주소를 바꿔 줄 수 없으므로 여기서 바꾼다
X=json.load(open(o+'/manifest.json')).get('extra',[])
fix=lambda t:re.sub(r'(url\([\'"]?|<image href=")([^)?\'"]+)',lambda m:m[1]+('qa/build/squire/' if m[2] in X else '')+m[2],t)
for f in pathlib.Path(o).rglob('*.js'):
    t=f.read_text(encoding='utf8');n=fix(t)
    if n!=t:f.write_text(n,encoding='utf8')
g=fix(g)
assert g.count('<head>')==1;g=g.replace('<head>','<head><script src="qa/build/squire/qa.js"></script>')
open(o+'/game.txt','w',encoding='utf8').write(g);b=g.encode()
m=json.load(open(o+'/manifest.json'));m['sha']=hashlib.sha1(b'blob %d\0'%len(b)+b).hexdigest();m['files']=[f for f in m['files'] if f.endswith(('.js','.html')) and not f.startswith('test/')]
json.dump(m,open(o+'/manifest.json','w',encoding='utf8'),ensure_ascii=False,indent=1);print(m['files'],len(m.get('extra',[])))
P
du -sh $out
