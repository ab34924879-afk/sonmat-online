"""이전 이름을 위한 연결. 내용은 web_stage.py에 있다."""
import sys
from pathlib import Path
from web_stage import main,require
a=sys.argv[1:]
require(len(a)==1 or len(a)==2 and a[1]=="--test","python3 tools/web-stage.py NEW_DIRECTORY [--test]")
main(Path(a[0]).resolve(),len(a)==2)
