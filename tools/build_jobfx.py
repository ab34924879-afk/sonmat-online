"""필드 전직 이펙트 그림 묶음 (?jobfx=3): 원본 3장 → art/field/jobfx_{knight,elf,mage}.webp

    python3 tools/build_jobfx.py <원본 폴더>

원본(knight.png, elf.png, mage.png)은 프로젝트 파일 jobchange-field-v1/원본그림에 있다. 4칸 × 2줄 격자를 그대로 두고, 둘레의 옅은 뿌연 알파만 걷어 낸 뒤
칸 하나를 288×384로 줄인다(게임 속 크기의 약 2.6배, 폰 3배 화면에서도 또렷한 정도). 표의 숫자는 fieldfx/jobfx3.js의 A(칸 안 발 위치)와 짝이다."""
import sys
import numpy as np
from PIL import Image
for k in ('knight', 'elf', 'mage'):
    a = np.array(Image.open(f'{sys.argv[1]}/{k}.png').convert('RGBA')).astype(np.float32)
    al = np.clip((a[..., 3] - 26) / (232 - 26), 0, 1)
    q = np.dstack([a[..., :3] * al[..., None], al * 255]).clip(0, 255).astype(np.uint8)
    p = np.array(Image.fromarray(q, 'RGBA').resize((1152, 768), Image.LANCZOS)).astype(np.float32)
    p[..., :3] = np.minimum(255, p[..., :3] * 255 / np.maximum(p[..., 3:], 1))
    Image.fromarray(p.astype(np.uint8), 'RGBA').save(f'art/field/jobfx_{k}.webp', quality=88, method=6)
