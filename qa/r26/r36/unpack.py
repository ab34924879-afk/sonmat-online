import subprocess,re
T=lambda s:s.replace('location.search','(window.__Q||"")')
def git(*a):return subprocess.run(['git','-C','/tmp/w24',*a],capture_output=True,text=True).stdout
B=git('merge-base','origin/main','refs/r35/pr475').strip()
def go(g,rep):
  d=git('diff','-U0',B,'refs/r35/pr475','--','mobart/mobart.js','sprite/hero-sprites.js','fieldfx/fx2.js','world/figclear.js','index.html')
  m=[];p=[];f='';skip=0;done=0;miss=[]
  def flush():
    nonlocal g,m,p,done
    if m:
      o='\n'.join(map(T,m));n='\n'.join(map(T,p))
      if '<script src=' in o or 'document.write' in o:pass
      elif g.count(o)==1:g=g.replace(o,n);done+=1
      else:miss.append((f,g.count(o),o,n))
    elif p:miss.append((f,-1,'',"\n".join(map(T,p))))
    m,p=[],[]
  for l in d.split('\n'):
    if l.startswith('@@'):flush();ctx=l
    elif l.startswith('+++'):f=l[6:]
    elif l.startswith('---') or l.startswith('diff') or l.startswith('index '):flush()
    elif l.startswith('-'):m.append(l[1:])
    elif l.startswith('+'):p.append(l[1:])
  flush();rep(done,miss);return g
if __name__=='__main__':
  g=open('/tmp/t/pub31/game.html').read()
  def rep(d,m):
    print('ok',d)
    for x in m:print(x[0],x[1],x[2][:150].replace('\n','|'),'=>',x[3][:200].replace('\n','|'))
  go(g,rep)
