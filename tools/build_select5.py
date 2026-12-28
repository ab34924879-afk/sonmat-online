"""캐릭터 선택창 그림(portrait/sel5/)을 만듭니다. python3 tools/build_select5.py <원본 PNG 10장 폴더>
   원본: 01-Background-Landscape, 02-Background-Portrait, 03-Forest-Shadow, 04-Star-Mage, 05-Dawn-Knight, 06-Forest-Shadow-Female, 07-Star-Mage-Male, 08-Dawn-Knight-Female, 09-Novice-Male, 10-Novice-Female (프로젝트 폴더 char-select-natural-v4/원본그림)
   - 새 원화 8종은 크기를 바꾸지 않고 자리만 옮김. 모든 그림이 1200x1680, 두 발 가운데가 x=600, 앞발 바닥이 y=1525
   - 여기서는 바위에 닿는 곳(신발, 검 끝, 지팡이 끝)의 접촉 그림자만 넣음. 바닥에 눕는 그림자는 서는 자리와 해의 방향에 따라 달라서 ui/entry4.js 가 그림"""
import os,sys
import numpy as np
from PIL import Image,ImageFilter
Image.MAX_IMAGE_PIXELS=None
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');SRC=sys.argv[1];OUT=os.path.join(ROOT,'portrait/sel5');os.makedirs(OUT,exist_ok=True)
W,H,GY=1200,1680,1525
def bl(a,r):return np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)),np.float32)/255
def bake(im,feet,name,touch,knight=False):
    """feet=(앞발 x, 앞발 바닥 y, 뒷발 x, 뒷발 바닥 y), touch=바위에 닿는 곳마다 (왼쪽 x, 오른쪽 x, 짙기): 신발 두 짝, 검 끝, 지팡이 끝. 원본 좌표"""
    fx,fy,bx,by=feet;ox,oy=W//2-round((fx+bx)/2),GY-fy
    c=np.asarray(im,np.float32)/255;L=c[...,:3]@np.array([.3,.59,.11],np.float32);rgb=c[...,:3]*1.3      # 고른 캐릭터의 밝기 (화면 필터를 쓰지 않으려고 그림에 직접 넣음)
    if knight:rgb*=(1-.055*np.clip((L*1.3-.38)/.25,0,1)*(np.arange(im.height)[:,None]>250))[...,None]        # 갑옷의 밝은 곳만 5.5% 낮춤, 얼굴과 머리는 그대로
    im=Image.fromarray((np.dstack([np.clip(rgb,0,1),c[...,3]])*255+.5).astype(np.uint8))
    cv=Image.new('RGBA',(W,H));cv.paste(im,(ox,oy));a=np.asarray(cv)[...,3].astype(np.float32)/255
    assert abs(a.sum()-(np.asarray(im)[...,3]/255.).sum())<50,('잘림',name)
    s=np.zeros((H,W),np.float32)
    for xa,xb,d in touch:                                            # 밑창 모양을 따라가는 얇은 그림자: 가까이는 짙고 좁게, 둘레는 옅게
        tight=np.zeros_like(s);wide=np.zeros_like(s);small=xb-xa<60
        for x in range(xa+ox,xb+ox):
            ys=np.nonzero(a[:,x]>.5)[0]
            if not len(ys):continue
            y=min(ys.max(),GY);tight[y-9:y+(5 if small else 8),x]=1;wide[y-10:y+(9 if small else 17),x]=1
        s=1-(1-s)*(1-np.clip(bl(tight,3)*1.25,0,1)*d)*(1-np.clip(bl(wide,6 if small else 11)*1.1,0,1)*d*.62)
    S=np.zeros((H,W,4),np.uint8);S[...,:3]=(6,4,5);S[...,3]=(s*255).astype(np.uint8);S[-3:,:,3]=0
    o=Image.fromarray(S);o.alpha_composite(cv);o.save(f'{OUT}/{name}.webp',quality=88,alpha_quality=95,method=6)
new={'elf_m':('03-Forest-Shadow',(314,1525,600,1494),((266,363,.95),(478,675,.95))),
 'mage_f':('04-Star-Mage',(306,1525,560,1500),((262,350,.95),(463,597,.95),(594,630,.9))),
 'knight_m':('05-Dawn-Knight',(424,1525,675,1500),((372,384,.9),(388,481,.95),(549,698,.95))),
 'elf_f':('06-Forest-Shadow-Female',(404,1525,646,1497),((361,447,.95),(557,736,.95))),
 'mage_m':('07-Star-Mage-Male',(453,1525,737,1504),((355,391,.9),(405,503,.95),(637,838,.95))),
 'knight_f':('08-Dawn-Knight-Female',(441,1525,769,1494),((394,489,.95),(674,865,.95))),
 'squire_m':('09-Novice-Male',(398,1525,692,1493),((347,449,.95),(582,803,.95))),
 'squire_f':('10-Novice-Female',(380,1525,647,1501),((333,427,.95),(547,748,.95)))}
for k,(f,ft,to) in new.items():bake(Image.open(f'{SRC}/{f}.png').convert('RGBA'),ft,k,to,k.startswith('knight'))
for f,n in(('01-Background-Landscape','bg-wide'),('02-Background-Portrait','bg-tall')):
    im=Image.open(f'{SRC}/{f}.png').convert('RGB')
    # 바위 윗면만 조금 밝혀 발밑 그림자가 보이게 함 (하늘, 산, 절벽은 그대로)
    y0,y1,y2=(765,900,985) if n=='bg-wide' else (785,935,1010);y=np.arange(im.height,dtype=np.float32);m=np.clip((y-y0)/30,0,1)*np.clip((y2-y)/(y2-y1),0,1);mx=np.ones(im.width,np.float32)
    if n=='bg-wide':mx=np.clip((1060-np.arange(im.width))/90,0,1)
    im=Image.fromarray(np.clip(np.asarray(im,np.float32)*(1+.42*m[:,None]*mx[None])[...,None],0,255).astype(np.uint8));im=im.resize((im.width*3//2,im.height*3//2),Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.4,55,2));im.save(f'{OUT}/{n}.webp',quality=82,method=6)
