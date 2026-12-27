#!/bin/sh
# 정식에 없는 시험판을 qa/build/<이름>/ 에 담습니다. main 과 갈라진 뒤 바뀐 게임 파일만 담고, 나머지는 정식 파일을 그대로 씁니다.
#   sh tools/qa_build.sh space origin/claude/project-thread-nobbt1 "새 공간 엔진 시험판 (PR 392)"
#   sh tools/qa_build.sh party origin/claude/project-thread-1hqxxg "파티 회복 수정판 (PR 391)"
# 먼저 git fetch 를 하고 돌리세요. 다시 돌리면 최신 커밋으로 바뀝니다.
set -e
name=$1 ref=$2 title=$3; cd "$(git rev-parse --show-toplevel)"
base=$(git merge-base origin/main "$ref"); out=qa/build/$name; rm -rf "$out"; mkdir -p "$out"
files=$(git diff --name-only --diff-filter=AM "$base" "$ref" -- . ':!qa' ':!docs' ':!tools' ':!functions' ':!*.md' ':!version.txt')
for f in $files; do mkdir -p "$out/$(dirname "$f")"; git show "$ref:$f" > "$out/$f"; done
# 게임 화면은 그대로 열면 정식 서버에 붙으므로 글 파일로 둡니다. qa/play.html 이 서버 주소를 바꾼 뒤에만 실행됩니다
mv "$out/index.html" "$out/game.txt"
python3 - "$out" "$title" "$(git rev-parse "$ref")" "$base" "$(git rev-parse "$ref:index.html")" "$(git show "$base:version.txt")" $files <<'P'
import json,sys
o,t,c,b,s,v,*f=sys.argv[1:]
# play.html 은 게임 화면이 직접 부르는 파일의 주소를 바꿉니다. 그 파일들이 스스로 부르는 그림은 폴더에만 담고 extra 에 적습니다
g=open(o+'/game.txt',encoding='utf8').read(); x=[a for a in f if a!='index.html' and 'src="'+a not in g and a.endswith(('.webp','.png','.jpg'))]; f=[a for a in f if a not in x]
json.dump({'name':t,'commit':c,'base':b,'baseBuild':v.strip(),'sha':s,'files':f,**({'extra':x} if x else {})},open(o+'/manifest.json','w',encoding='utf8'),ensure_ascii=False,indent=1)
P
echo "$out: $files"
