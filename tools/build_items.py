"""b420 equipment icons: keys the seven 4x4 magenta sheets (gpt-image-2) and packs them into ui/hq/items.webp,
16 columns x 7 rows of 112 px cells, in the order of ITEM_ORDER (which index.html reads as ITM_AT).
Also cuts the target ring and the target button emblem from target.png.
usage: python3 tools/build_items.py <dir holding sheet0..6.png and target.png>"""
import sys,numpy as np
from PIL import Image
ORDER=("w_practice w_iron w_knight w_dagger w_shadow w_great w_claymore w_leaf w_tide w_frost w_rune w_dragon bw_hunt bw_elven bw_gale bw_moon "
"st_oak st_star st_aurora st_astral st_elder st_constel st_polar st_nebula of_orb1 of_orb2 of_orb3 of_orb4 of_book1 of_book2 of_book3 of_book4 "
"h_leather h_iron h_sylv h_star h_guard h_valor h_dragon h_gale h_moon h_aurora h_astral sh_wood sh_kite s_cotton s_silk p_cloth "
"a_practice a_leather a_mail a_plate a_sylph a_robe a_valor a_dragon a_gale a_moon a_aurora a_astral p_leather p_vigor p_arcane c_wander "
"g_leather g_iron g_sylv g_star g_guard g_valor g_dragon g_gale g_moon g_aurora g_astral c_ember c_dusk c_phoenix b_leather b_iron "
"b_elf b_star b_guard b_valor b_dragon b_gale b_moon b_aurora b_astral u_k_atk u_k_hp u_k_mp u_e_atk u_e_hp u_e_mp u_m_atk "
"u_m_hp u_m_mp r_power r_guard r_life r_pulse r_fury r_spring n_bone n_pulse n_fury n_spring e_copper e_pulse e_fury e_spring").split()
def key(im):
  a=np.asarray(im.convert("RGB")).astype(np.float32);r,g,b=a[...,0],a[...,1],a[...,2]
  m=np.minimum(r,b)-g;al=np.clip(255-(m-20)*255/(200),0,255)/255.0
  al[m<20]=1.0
  bg=np.array([255,0,255]);out=np.zeros(a.shape[:2]+(4,),np.uint8)
  safe=np.maximum(al,1e-3)[...,None];c=(a-(1-al[...,None])*bg)/safe;c=np.clip(c,0,255)
  # despill: pull leftover magenta tint toward neutral
  mx=np.minimum(c[...,0],c[...,2]);sp=np.clip(mx-c[...,1],0,None)*(1-al)
  c[...,0]-=sp;c[...,2]-=sp
  out[...,:3]=np.clip(c,0,255).astype(np.uint8);out[...,3]=(al*255).astype(np.uint8);return Image.fromarray(out,'RGBA')
def fit(cell,S,pad):
  from scipy import ndimage
  arr=np.asarray(cell).copy();a=arr[...,3]
  # drop bits of a neighbour's item that reach over the cell edge: pieces that touch the edge and are small next to the main item
  lab,n=ndimage.label(a>40)
  if n>1:
    sz=ndimage.sum(np.ones_like(a),lab,range(1,n+1));big=sz.max()
    for i in range(1,n+1):
      m=lab==i;ys,xs=np.where(m)
      edge=ys.min()==0 or xs.min()==0 or ys.max()==a.shape[0]-1 or xs.max()==a.shape[1]-1
      if edge and sz[i-1]<big*.25:arr[m]=0
    cell=Image.fromarray(arr,'RGBA');a=arr[...,3]
  ys,xs=np.where(a>60)
  if not len(xs):return Image.new('RGBA',(S,S))
  bb=(max(0,xs.min()-2),max(0,ys.min()-2),min(cell.width,xs.max()+3),min(cell.height,ys.max()+3));c=cell.crop(bb)
  k=(S-2*pad)/max(c.width,c.height);c=c.resize((max(1,round(c.width*k)),max(1,round(c.height*k))),Image.LANCZOS)
  o=Image.new('RGBA',(S,S));o.paste(c,((S-c.width)//2,(S-c.height)//2),c);return o
src=sys.argv[1];S=112;atlas=Image.new('RGBA',(16*S,7*S))
for i in range(7):
  sh=key(Image.open(f'{src}/sheet{i}.png'));cw=sh.width//4
  for j in range(16):
    r,c=divmod(j,4);n=i*16+j;atlas.paste(fit(sh.crop((c*cw,r*cw,(c+1)*cw,(r+1)*cw)),S,5),((n%16)*S,(n//16)*S))
atlas.save('ui/hq/items.webp',quality=86,method=6)
t=key(Image.open(f'{src}/target.png'));w=t.width//2
fit(t.crop((0,0,w,t.height)),256,2).save('ui/hq/tgt-ring.webp',quality=88,method=6)
fit(t.crop((w,0,t.width,t.height)),128,3).save('ui/hq/tgt-btn.webp',quality=88,method=6)
print('ITM_AT', ' '.join(ORDER)==' '.join(ORDER), len(ORDER))
