"""b452 시안: ground-drop item sprites (?drop2=1). Packs keyed gpt-image item paintings and their soft ground shadows
into art/drops/drops.webp and writes art/drops/meta.js (window.DROPART).
usage: python3 tools/build_drops.py <dir holding sword.png shield.png helm.png hpot.png mpot.png ore.png (magenta already keyed, cropped)>

Each item gets three cells in one row: the painting, its shadow (black, alpha only), and the 1x-screen version of the painting.
  The 1x version is what the game draws (an item is 17~36 px on screen): same design, tuned to read at that size --
  more local contrast and colour, a darker face opening on the helm, brighter ore crystals, and the health potion's paper tag
  left off (at 17 px it merged with the flask into one blob; <name>_s.png in the source dir holds the edited painting if present).
  lie   items (sword, shield) rest flat: the shadow is the item's own outline pushed a little down-right and blurred.
  stand items (potions, helm, ore) stand up: the shadow is a soft ellipse under the base, a little to the right (light comes from the upper left).
h is the drawn height in world px (the hero is about 58 world px tall; sizes follow a classic isometric MMO's ground-loot scale:
a one-handed sword's box about half the hero's height, a potion about a third). ax/ay is the ground point inside the cell (0..1)."""
import sys,os,json,numpy as np
from PIL import Image,ImageFilter,ImageEnhance
S=192  # cell size (px)
ITEMS=[  # name, kind, drawn height (world px), squash y (lying shield seen at an angle)
 ('sword','lie',28,1.0),('shield','lie',21,.80),('helm','stand',18,1.0),
 ('hpot','stand',18,1.0),('mpot','stand',21,1.0),('ore','stand',17,1.0)]
# 1x tuning: unsharp percent, colour, contrast, gamma
TUNE={'sword':(70,1.1,1.12,.95),'shield':(70,1.15,1.1,.95),'helm':(90,1.2,1.22,.85),'hpot':(80,1.15,1.12,.92),'mpot':(80,1.12,1.12,.92),'ore':(90,1.2,1.18,.8)}
src=sys.argv[1];atlas=Image.new('RGBA',(3*S,len(ITEMS)*S));meta={'cell':S,'items':{}}
for r,(nm,kind,h,sq) in enumerate(ITEMS):
  im=Image.open(f'{src}/{nm}.png').convert('RGBA')
  if sq!=1:im=im.resize((im.width,round(im.height*sq)),Image.LANCZOS)
  pad=22;k=(S-2*pad)/max(im.width,im.height);w,hh=max(1,round(im.width*k)),max(1,round(im.height*k))
  it=im.resize((w,hh),Image.LANCZOS);x0,y0=(S-w)//2,(S-hh)//2
  cell=Image.new('RGBA',(S,S));cell.paste(it,(x0,y0),it);atlas.paste(cell,(0,r*S))
  a=np.zeros((S,S),np.float32)
  if kind=='lie':
    al=np.asarray(cell)[...,3].astype(np.float32)/255;dx,dy=round(S*.025),round(S*.035)
    a[dy:,dx:]=al[:S-dy,:S-dx]*.62;blur=S*.022;ax,ay=.5,.55
  else:
    al=np.asarray(cell)[...,3];ys,xs=np.where(al>60);bot=ys.max();base=xs[ys>bot-hh*.18]
    cx=(base.min()+base.max())/2+S*.02;rx=max((base.max()-base.min())/2*1.05+S*.02,S*.15);ry=rx*.34;cy=bot-ry*.25
    Y,X=np.mgrid[0:S,0:S];d=((X-cx)/rx)**2+((Y-cy)/ry)**2;a=np.clip(1-d,0,1)**.7*.58
    a+=np.clip(1-(((X-cx+S*.01)/(rx*.55))**2+((Y-cy)/(ry*.5))**2),0,1)*.25  # darker contact core right under the base
    blur=S*.012;ax,ay=(base.min()+base.max())/2/S,bot/S
  sh=Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8),'L').filter(ImageFilter.GaussianBlur(blur))
  shc=Image.new('RGBA',(S,S),(8,6,4,0));shc.putalpha(sh);atlas.paste(shc,(S,r*S))
  # 1x-screen version
  sp=f'{src}/{nm}_s.png';sm=Image.open(sp if os.path.exists(sp) else f'{src}/{nm}.png').convert('RGBA')
  if sq!=1:sm=sm.resize((sm.width,round(sm.height*sq)),Image.LANCZOS)
  sm=sm.resize((w,hh),Image.LANCZOS);al=sm.getchannel('A');rgb=sm.convert('RGB')
  rgb=rgb.filter(ImageFilter.UnsharpMask(radius=S*.03,percent=TUNE[nm][0],threshold=1))  # local contrast ("clarity")
  rgb=ImageEnhance.Color(rgb).enhance(TUNE[nm][1]);rgb=ImageEnhance.Contrast(rgb).enhance(TUNE[nm][2])
  v=np.asarray(rgb).astype(np.float32)
  if TUNE[nm][3]!=1:v=255*(v/255)**TUNE[nm][3]  # gamma: <1 lifts the mid-tones (ore crystals, helm steel)
  if nm=='helm':  # deepen the face opening and the leather so the T-shaped gap reads as a helm
    L=v.mean(-1);dk=(L<70)[...,None];v=np.where(dk,v*.55,v)
  smc=Image.fromarray(np.clip(v,0,255).astype(np.uint8),'RGB').convert('RGBA');smc.putalpha(al)
  cell3=Image.new('RGBA',(S,S));cell3.paste(smc,(x0,y0),smc);atlas.paste(cell3,(2*S,r*S))
  meta['items'][nm]={'r':r,'kind':kind,'h':h,'w':round(h*w/hh,2),'ax':round(ax,3),'ay':round(ay,3),
    'bx':x0,'by':y0,'bw':w,'bh':hh}
atlas.save('art/drops/drops.webp',quality=90,method=6)
open('art/drops/meta.js','w').write('/* b452 built by tools/build_drops.py */\nwindow.DROPART='+json.dumps(meta,separators=(',',':'))+';\n')
print(json.dumps(meta['items']))
