"""Verify the six current spirit effects. Earlier mix test is in revision d29d6ca."""
from pathlib import Path
import hashlib, json, os
from sfx83 import render, read
import numpy as np
os.chdir(Path(__file__).resolve().parents[1])
group=[(p,m) for p,m in json.loads(Path('tools/sfx83.json').read_text()).items() if 'hit_spirit' in p or 'spirit_hit' in p]
assert len(group)==6
for p,m in group:
    rate,x=render((p,m))
    sr,y=read(p)
    assert rate==sr and len(x)==len(y) and np.max(abs(x-y))<=2/32768,p
    print('OK',p)
