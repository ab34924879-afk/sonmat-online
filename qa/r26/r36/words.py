import sys
R=[("float(m.x,m.y,'강타!','#ffd98a');",""),("e.float(e.P.x,e.P.y,'막기!','#bfe2ff');",""),("said=time;float(P.x,P.y,'빗나감','#dfe6ee','sm');SND","said=time;SND"),("float(P.x,P.y,'회피!','#b8ffe0');",""),("float(P.x,P.y,'막음!','#ffe9a8');",""),("if(R()<mrResist(mrP()))float(P.x,P.y,'저주 저항','#c8b8ff','sm');else{addBuff('curse',.7,3)","if(R()>=mrResist(mrP())){addBuff('curse',.7,3)"),(";if(ud)float(m.x,m.y,'정화!','#fff6c0','sm')},230)","},230)")]
def go(s,name):
  for a,b in R:
    c=s.count(a)
    if a.startswith("float(m.x") and not c:continue
    print(name,c,a[:40])
    s=s.replace(('e.'+a) if a.startswith("float(m.x") else a,b)
  return s
if __name__=='__main__':
  p=sys.argv[1];s=open(p).read();open(p,'w').write(go(s,p))
