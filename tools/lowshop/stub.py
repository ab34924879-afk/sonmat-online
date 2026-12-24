import sys,numpy as np,os
from PIL import Image
O='/home/user/sonmat-online/art/shop/low/';os.makedirs(O,exist_ok=True)
for k in('smith','armor','potion','sage'):
    for n in('','-b'):
        a=np.asarray(Image.open(f'in/{k}{n}.png').convert('RGB')).astype(int);al=np.where((a[...,0]>240)&(a[...,1]<20)&(a[...,2]>240),0,255)
        im=Image.fromarray(np.dstack([a,al]).astype(np.uint8),'RGBA').resize((1152,768),Image.LANCZOS)
        for t in((n,) if n else ('','-o')):im.save(f'{O}{k}{t}.webp',quality=90)
