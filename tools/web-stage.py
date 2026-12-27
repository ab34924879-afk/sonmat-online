"""이전 이름을 위한 연결. 내용은 web_stage.py에 있다."""
import sys
from pathlib import Path
from web_stage import main,require
require(len(sys.argv)==2,"python3 tools/web-stage.py NEW_DIRECTORY")
main(Path(sys.argv[1]).resolve())
