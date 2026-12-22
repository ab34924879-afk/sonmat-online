"""Block-in guide for the 거미 숲 stone footbridge: python3 tools/sbridge_guide.py -> guide.png (1536x1024, flat magenta).
The exact game geometry (tile axes, deck arch, parapets, arch opening) for gpt-image-2 to paint over; build_sbridge.py
and world/sbridge.js use the same numbers, so the painting lands on the walkable tiles without any fitting."""
import math
from PIL import Image,ImageDraw
K=3.6;W,H=1536,1024;L=9.6;HW,HH=32,16
IN,OUT=1.12,1.42;RH=9;ZH=18;ZW=-5
CX,CY=W/2,H/2+20
def z(s): return ZH*max(0,1-(2*s/L)**2)
def p(t,s,h): # t along +i, s along +j, h px up
    return (CX+(t-s)*HW*K, CY+((t+s)*HH-h)*K)
def arch(s,a=2.5,top=9): return ZW+(top-ZW)*math.sqrt(max(0,1-(s/a)**2))
if __name__=='__main__':
    im=Image.new('RGB',(W,H),(255,0,255));d=ImageDraw.Draw(im)
    S=[-L/2+L*k/96 for k in range(97)]
    def strip(f,g,col):
        for a,b in zip(S,S[1:]): d.polygon([f(a),f(b),g(b),g(a)],fill=col(a) if callable(col) else col)
    def rail(t0,t1):
        strip(lambda s:p(t0,s,z(s)+RH),lambda s:p(t1,s,z(s)+RH),(168,166,156))
    # far rail: inner face (faces +i) + top
    strip(lambda s:p(-IN,s,z(s)),lambda s:p(-IN,s,z(s)+RH),(112,112,106)); rail(-OUT,-IN)
    # deck
    n=[0]
    for k in range(24):
        a,b=-L/2+L*k/24,-L/2+L*(k+1)/24
        for m in range(4):
            t0,t1=-IN+2*IN*m/4,-IN+2*IN*(m+1)/4;v=(k*7+m*5)%4*6
            d.polygon([p(t0,a,z(a)),p(t0,b,z(b)),p(t1,b,z(b)),p(t1,a,z(a))],fill=(132+v,130+v,120+v),outline=(84,84,78))
    # near side face with arch opening
    for a,b in zip(S,S[1:]):
        def bot(s): return arch(s) if abs(s)<2.5 else (ZW if abs(s)<3.6 else 0)
        d.polygon([p(OUT,a,z(a)+RH),p(OUT,b,z(b)+RH),p(OUT,b,bot(b)),p(OUT,a,bot(a))],fill=(98,98,94))
    for k in range(-9,10):# voussoirs
        s=2.5*k/9.; 
        if abs(s)<2.5: d.line([p(OUT,s,arch(s)),p(OUT,s*1.15,arch(s)+4)],fill=(60,60,58),width=3)
    # intrados seen through the opening: far lower edge
    rail(IN,OUT)
    # end face of near rail at +s end
    e=L/2
    for t0,t1 in((IN,OUT),(-OUT,-IN)): d.polygon([p(t0,e,RH),p(t1,e,RH),p(t1,e,0),p(t0,e,0)],fill=(120,120,114))
    im.save('guide.png')
