from PIL import Image,ImageDraw
K=4;WALL=64;RISE=34;OV=.24;M=(255,0,255)
SH={'smith':(1,5.25,3.75),'armor':(1,5.25,3.75),'potion':(-1,5.25,3.75),'sage':(-1,3.75,3.25)}   # side, width along the door face, depth
ROOF={'smith':(84,104,134),'armor':(178,58,48),'potion':(104,122,58),'sage':(104,70,122)}
DOFF={'smith':.6,'armor':.6,'potion':.6,'sage':.35}   # door middle: this far from the wall's middle, away from the front corner
class G:
    def __init__(s,k):
        s.k=k;s.s,s.w,s.d=SH[k];s.im=Image.new('RGB',(1536,1024),M);s.g=ImageDraw.Draw(s.im);s.ox=768-s.s*(s.w-s.d)*16*K;s.oy=1024-72
    def Q(s,a,b,z=0): # a: 0 at the door wall, negative inwards; b: 0 at the front corner, negative away
        return (s.ox+s.s*(a-b)*32*K,s.oy+(a+b)*16*K-z*K)
    def P(s,pts,c,o=(30,22,16),w=3):
        q=[s.Q(*p) for p in pts];s.g.polygon(q,fill=c);s.g.line(q+[q[0]],fill=o,width=w)
def outside(k):
    g=G(k);w,d,P=g.w,g.d,g.P;st=(140,136,126);pl=(222,204,164);wd=(122,80,46);rf=ROOF[k];yl=(255,196,70) if k!='sage' else (70,150,235)
    dk=lambda c,f:tuple(int(v*f) for v in c)
    P([(-d,0,0),(0,0,0),(0,0,WALL),(-d,0,WALL)],st);P([(-d,0,34),(0,0,34),(0,0,WALL),(-d,0,WALL)],pl)      # short side wall
    P([(-d,0,WALL),(0,0,WALL),(-d/2,0,WALL+RISE)],pl)                                                       # gable
    P([(0,0,0),(0,-w,0),(0,-w,WALL),(0,0,WALL)],dk(st,.9));P([(0,0,34),(0,-w,34),(0,-w,WALL),(0,0,WALL)],dk(pl,.92))
    bc=-(w/2+DOFF[k]);dw=.5
    # windows
    if w>4:P([(0,-.55,20),(0,-1.65,20),(0,-1.65,44),(0,-.55,44)],yl)
    P([(0,-w+.35,24),(0,-w+.95,24),(0,-w+.95,44),(0,-w+.35,44)],yl)
    m=-d/2-.3;P([(m-.65,0,20),(m+.65,0,20),(m+.65,0,44),(m-.65,0,44)],yl);P([(m-.65,.2,14),(m+.65,.2,14),(m+.65,.2,20),(m-.65,.2,20)],(230,150,190))
    if k in('smith','armor'):P([(m-.85,0,58),(m+.85,0,58),(m+.85,.5,47),(m-.85,.5,47)],(240,226,196) if k=='smith' else (214,70,60))
    # door, steps
    P([(0,bc-dw-.12,0),(0,bc+dw+.12,0),(0,bc+dw+.12,61),(0,bc-dw-.12,61)],wd);P([(0,bc-dw,7),(0,bc+dw,7),(0,bc+dw,57),(0,bc-dw,57)],(196,120,52))
    for r,h0,h1 in((.62,0,3.5),(.32,3.5,7)):
        P([(0,bc-.72,h1),(r,bc-.72,h1),(r,bc+.72,h1),(0,bc+.72,h1)],(196,192,182));P([(r,bc-.72,h1),(r,bc+.72,h1),(r,bc+.72,h0),(r,bc-.72,h0)],(150,146,138));P([(0,bc+.72,h1),(r,bc+.72,h1),(r,bc+.72,h0),(0,bc+.72,h0)],(126,122,114))
    # lantern, sign on the front wall beside the door
    q=g.Q(.12,bc+.86,42);g.g.rectangle((q[0]-10,q[1]-18,q[0]+10,q[1]+18),fill=(255,214,90),outline=(20,20,20),width=3)
    # roof: far slope hidden, near slope over the door wall
    sl=RISE/(d/2);e=OV;ze=WALL-sl*e
    P([(-d/2,e,WALL+RISE),(e,e,ze),(e,-w-e,ze),(-d/2,-w-e,WALL+RISE)],rf)
    P([(-d/2,e,WALL+RISE),(e,e,ze),(e,e,ze-4),(-d/2,e,WALL+RISE-5)],wd);P([(-d/2,e,WALL+RISE),(-d-e,e,ze),(-d-e,e,ze-4),(-d/2,e,WALL+RISE-5)],wd)
    q=[g.Q(-d/2,e,WALL+RISE+1),g.Q(-d/2,-w-e,WALL+RISE+1)];g.g.line(q,fill=dk(rf,.75),width=16)
    if k=='sage':   # little round turret on the front half of the roof
        x,y=g.Q(-d/2+.5,-w+.85,WALL+16);g.g.rectangle((x-44,y-60,x+44,y+30),fill=pl,outline=(30,22,16),width=3);g.g.polygon([(x-60,y-56),(x+60,y-56),(x,y-140)],fill=rf,outline=(30,22,16));g.g.rectangle((x-11,y-40,x+11,y-6),fill=yl,outline=(30,22,16),width=3)
    else:
        x,y=g.Q(-d/2-.1,-.95,WALL+RISE-6);g.g.rectangle((x-30,y-76,x+30,y+10),fill=st,outline=(30,22,16),width=3)
        b=-1.55;a0=-.35 # dormer
        z=lambda a:WALL-sl*a
        P([(a0,b-.45,z(a0)),(a0,b+.45,z(a0)),(a0,b+.45,z(a0)+17),(a0,b,z(a0)+27),(a0,b-.45,z(a0)+17)],pl);P([(a0,b-.26,z(a0)+3),(a0,b+.26,z(a0)+3),(a0,b+.26,z(a0)+16),(a0,b-.26,z(a0)+16)],yl)
        P([(a0+.1,b,z(a0)+29),(a0+.1,b+.6,z(a0)+15),(a0-.75,b+.6,z(a0)+15),(a0-1.45,b,z(a0)+29)],dk(rf,.85));P([(a0+.1,b,z(a0)+29),(a0+.1,b-.6,z(a0)+15),(a0-.75,b-.6,z(a0)+15),(a0-1.45,b,z(a0)+29)],rf)
    # round hanging sign at the front corner, on a beam from the gable wall
    a=-.35;x,y=g.Q(a,.55,40);P([(a-.06,0,56),(a-.06,.75,56),(a-.06,.75,59),(a-.06,0,59)],wd);g.g.ellipse((x-40,y-42,x+40,y+42),fill=wd,outline=(30,22,16),width=4)
    g.im.save(f'in/{k}.png');return g
if __name__=='__main__':
    S=Image.new('RGB',(1536,1024))
    for n,k in enumerate(SH):S.paste(outside(k).im.resize((768,512)),(n%2*768,n//2*512))
    S.save('guide.png')
