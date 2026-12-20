"""Blade-tip table for the hero attack sheets (b450 타격감 2차).
Reads art/characters/*attack8*.webp (300 px cells, 8 frames x 8 rows, atlas rows S,SW,W,NW,N,NE,E,SE, feet at x=AX[row]+39, y=280,
figure 194 px tall) and finds the sword tip in every frame: the opaque pixel farthest from the shoulder, leaving out the feet and the
cloak hem (bottom band) so a lowered cloak never wins over the blade. Writes sprite/bladetip.js:
  BLADETIP[sheet][row] = [[x,y] x 8 frames] in units of the figure height, relative to the feet (x right, y down).
The game draws the sword trail through these points, so it follows the drawn blade exactly.
When a sheet is redrawn, run:  python3 tools/build_bladetip.py   (and check tools/out/bladetip_*.png)
Only the swing frames 1-4 matter (wind-up, high point, cut, contact at frame 4 = 41.5% of the swing, see FU in index.html).
The automatic guess is right for most frames but can land on a flapping cloak or a stepping leg, so every sheet the game uses
has its tips checked by eye and written in MANUAL below (cell pixels, 300 px cells); only checked sheets are written to the
game file, the others keep the plain shoulder arc. A redrawn sheet: run this, look at tools/out/bladetip_<sheet>.png
(red = automatic guess, green = checked value) and fix the MANUAL numbers where green is off the blade tip."""
import glob, json, os, sys
import numpy as np
from scipy import ndimage
from PIL import Image, ImageDraw
AX=[114,113,113,110,107,102,110,117]
C,B,FY=300,194.0,280
SHEETS=[s for s in sorted(glob.glob('art/characters/*attack8*.webp')) if ('knight' in s or 'elf' in s and 'sword' in s or 'squire' in s or 'mage' in s and 'attack8_claude' in s)]
out={}
# checked by eye on the b438 sheets: MANUAL[sheet][row] = tips for frames 1,2,3,4 (cell px)
MANUAL={'knight_m_attack8_claude.webp':[
  [(155,60),(165,178),(212,182),(202,245)],
  [(168,65),(168,52),(73,186),(98,262)],
  [(193,62),(137,42),(55,153),(53,250)],
  [(148,63),(135,58),(68,152),(65,230)],
  [(160,62),(135,80),(230,103),(225,195)],
  [(135,73),(137,55),(230,105),(228,220)],
  [(160,57),(100,77),(248,160),(235,240)],
  [(160,55),(135,65),(238,212),(230,245)]]}
# b455 (3차): the other sword-type sheets, each checked by eye frame by frame (None = blade hidden behind the body in that frame)
MANUAL['knight_f_attack8_claude.webp']=[
  [(160,61),(159,65),(193,160),(202,240)],
  [(127,88),(175,73),(182,220),(82,243)],
  [(192,61),(140,68),(74,151),(163,232)],
  [(202,133),(204,67),(89,113),(89,215)],
  [(154,75),(123,67),(204,98),(205,177)],
  [(117,64),(217,89),(232,92),(213,189)],
  [(147,57),(84,76),(226,155),(222,244)],
  [(164,73),(216,206),(224,234),(222,235)]]
MANUAL['knight_m_dagger_attack8.webp']=[
  [(119,98),(135,157),(178,192),(180,213)],
  [(91,111),(95,114),(97,176),(156,217)],
  [(85,105),(101,90),(68,152),(82,220)],
  [(153,72),(149,66),(64,144),(73,218)],
  [(188,91),(180,93),(191,103),(214,196)],
  [(176,92),(169,77),(216,132),(200,197)],
  [(132,86),(131,94),(209,162),(212,205)],
  [(137,81),(111,95),(202,188),(196,196)]]
MANUAL['knight_f_dagger_attack8.webp']=[
  [(128,88),(136,74),(154,152),(173,202)],
  [(87,140),(101,84),(139,195),(105,197)],
  [(188,76),(117,87),(62,160),(156,202)],
  [(187,116),(161,95),(101,122),(91,205)],
  [(168,91),(149,75),(198,106),(190,169)],
  [(160,72),(216,111),(226,105),(197,170)],
  [(122,83),(105,84),(205,154),(206,211)],
  [(138,84),(203,203),(204,203),(209,217)]]
MANUAL['squire_m_attack8_claude.webp']=[
  [(143,84),(115,86),(134,154),(200,224)],
  [(171,80),(111,89),(186,177),(197,231)],
  [(180,84),(113,90),(77,136),(113,239)],
  [(147,81),(126,75),(90,104),(89,184)],
  [(161,93),(165,102),(193,123),None],
  [(163,89),(171,81),(216,114),(210,188)],
  [(147,88),(122,98),(226,134),(225,201)],
  [(150,80),(140,102),(219,191),(212,236)]]
MANUAL['squire_f_attack8_claude.webp']=[
  [(148,99),(190,146),(194,171),(119,221)],
  [(143,81),(130,102),(188,171),(196,219)],
  [(188,97),(123,99),(93,163),(178,230)],
  [(153,78),(93,140),(89,105),(85,192)],
  [(161,86),(167,83),(203,114),(197,178)],
  [(162,80),(203,107),(207,107),(201,170)],
  [(153,86),(211,114),(224,124),(219,207)],
  [(152,85),(140,102),(212,186),(214,230)]]
MANUAL['elf_m_sword_attack8.webp']=[
  [(57,106),(253,221),(257,232),(245,230)],
  [(183,76),(248,229),(256,237),(275,231)],
  [(213,96),(90,36),(27,183),(39,228)],
  [(121,55),(54,188),(41,231),(27,237)],
  [(126,50),(283,157),(279,180),(33,182)],
  [(114,57),(264,229),(268,220),(262,197)],
  [(172,45),(230,220),(249,242),(257,216)],
  [(94,138),(263,209),(253,236),(260,230)]]
MANUAL['elf_f_sword_attack8.webp']=[
  [(95,122),(262,209),(269,183),(41,194)],
  [(167,88),(267,139),(278,213),(258,211)],
  [(229,53),(117,257),(71,253),(268,206)],
  [(121,118),(49,209),(42,206),(26,169)],
  [(194,108),(269,221),(284,212),(242,249)],
  [(116,61),(270,186),(261,204),(251,215)],
  [(169,24),(82,59),(262,185),(252,217)],
  [(175,65),(235,244),(268,226),(238,247)]]
# b460: mage staff sheets, the head of the staff (the glowing crystal) checked by eye frame by frame; the staff trail ends at the crystal
MANUAL['mage_m_attack8_claude.webp']=[
  [(136,68),(132,89),(131,115),(131,118)],
  [(130,67),(113,86),(104,126),(109,133)],
  [(125,70),(101,90),(79,116),(85,105)],
  [(113,57),(100,74),(89,88),(89,88)],
  [(158,62),(182,82),(188,86),(188,87)],
  [(155,71),(184,84),(198,92),(191,92)],
  [(162,66),(197,84),(220,110),(209,113)],
  [(142,74),(191,102),(196,145),(193,145)]]
MANUAL['mage_f_attack8_claude.webp']=[
  [(130,63),(121,87),(136,125),(135,125)],
  [(120,68),(106,97),(104,129),(105,121)],
  [(131,64),(87,94),(88,122),(89,122)],
  [(130,62),(97,83),(86,93),(87,89)],
  [(148,64),(180,76),(190,87),(189,87)],
  [(156,64),(178,76),(198,88),(187,86)],
  [(169,70),(200,85),(206,103),(198,105)],
  [(126,70),(184,87),(188,111),(189,114)]]
# b464: the slimmer one-hand sword sheets (w1h) were drawn over the plain knight attack poses; their tips are checked by eye against the same points
MANUAL['knight_m_w1h_attack8.webp']=MANUAL['knight_m_attack8_claude.webp']
MANUAL['knight_f_w1h_attack8.webp']=MANUAL['knight_f_attack8_claude.webp']
os.makedirs('tools/out',exist_ok=True)
for path in SHEETS:
    im=Image.open(path).convert('RGBA');a=np.asarray(im)
    name=os.path.basename(path);rows=[];dbg=im.copy();dr=ImageDraw.Draw(dbg)
    for r in range(8):
        fx=AX[r]+39;sx,sy=fx,FY-150   # shoulder line
        fr=[]
        cells=[a[r*C:(r+1)*C,k*C:(k+1)*C,3]>150 for k in range(8)]
        # drop stray hairlines: keep only the figure (largest 8-connected piece) of each frame
        figs=[]
        for m in cells:
            lab,n=ndimage.label(m,structure=np.ones((3,3)))
            if n==0:figs.append(m);continue
            sz=ndimage.sum(m,lab,range(1,n+1));figs.append(lab==(1+int(np.argmax(sz))))
        # what stays put through the swing (body, legs, feet, most of the cloak); the blade is what moves
        still=np.sum(figs,axis=0)>=5
        rgb=a[r*C:(r+1)*C,:,:3].astype(np.int16)
        still=ndimage.binary_dilation(still,iterations=3)
        for k in range(8):
            mv=figs[k]&~still
            cr=rgb[:,k*C:(k+1)*C];mx=cr.max(2);sat=(mx-cr.min(2))/np.maximum(mx,1)
            mv&=(sat<.26)&(mx>70)   # steel: grey, not the blue cloak, its gold hem or dark leather
            thick=ndimage.binary_erosion(figs[k],iterations=4)
            mv&=~ndimage.binary_dilation(thick,iterations=2)   # the blade is thin: drop anything inside a thick part of the body
            yy,xx=np.ogrid[:C,:C];mv&=np.hypot(xx-fx,yy-(FY-178))>24   # loose hair round the head
            mv[FY-88:,:]=False   # legs and feet step during the swing; a hanging blade below the knee is not part of the cut
            ys,xs=np.nonzero(mv)
            if len(xs)<25:fr.append(None);continue
            dy=ys-sy;d=np.hypot(xs-sx,np.where(dy<0,dy*1.15,dy*.7))
            i=int(np.argmax(d));tx,ty=int(xs[i]),int(ys[i]);dist=float(d[i])
            if dist<50:fr.append(None);continue
            fr.append([round((tx-fx)/B,4),round((ty-FY)/B,4)])
            dr.ellipse((k*C+tx-7,r*C+ty-7,k*C+tx+7,r*C+ty+7),outline=(255,40,40,255),width=4)
        if name in MANUAL:
            mr=MANUAL[name][r];fr=[None]*8
            for j,p in enumerate(mr):
                if p is None:continue
                tx,ty=p;fr[j+1]=[round((tx-fx)/B,4),round((ty-FY)/B,4)];dr.ellipse(((j+1)*C+tx-6,r*C+ty-6,(j+1)*C+tx+6,r*C+ty+6),outline=(40,255,80,255),width=4)
        rows.append(fr)
    if name in MANUAL:out[name]=rows
    dbg.convert('RGB').resize((1200,1200)).save('tools/out/bladetip_'+name.replace('.webp','.png'))
with open('sprite/bladetip.js','w') as f:
    f.write('/* blade tips per attack sheet (tools/build_bladetip.py): BLADETIP[sheet][row][frame] = [x,y] / figure height from the feet, or null */\n')
    f.write('window.BLADETIP='+json.dumps(out,separators=(',',':'))+';\n')
print(len(out),'checked sheets written;',len(SHEETS),'looked at')
