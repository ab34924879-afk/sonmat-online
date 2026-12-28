from pathlib import Path
import re,hashlib,json,subprocess
a,b=[Path('crypt-r'+str(i)+'-stairs-r2.html').read_text() for i in (10,11)]
a0=a.splitlines();b0=b.splitlines()
import difflib
edits=[(i+1,j,x+1,y)for op,i,j,x,y in difflib.SequenceMatcher(None,a0,b0,autojunk=False).get_opcodes() if op!='equal']
print('changed line ranges',edits)
assert all(i in (3,17026,17032,17074,17133,17166,17169,17205) for i,j,x,y in edits)
for k in ['function drawMob(m)','function drawPlayer(','function drawObj(','/* only monsters near the screen','function gMake(','function gDrain(','function gRun(']:
 st=a.index(k);nxt=a.find('\nfunction ',st+len(k))
 if k.startswith("/*"):nxt=a.index("// cloud shadows drifting",st)
 assert a[st:nxt] in b,k
 print('unchanged',k)
for f in ['mobmove.js','mobsize.js','art/crypt659r10/crypt.js','crypt-r10-stairs-r2.html']:
 print(f,subprocess.check_output(['git','hash-object',f],text=True).strip())
assert Path('qa/crypt659/r11/results/baseline.log').read_bytes()==Path('qa/crypt659/r11/results/check.log').read_bytes()
print('identical terrain, spawn and stair checks')
