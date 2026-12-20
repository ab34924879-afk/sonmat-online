"""Build the painted village NPC atlas: python3 -I tools/build_npcart.py <rawdir> <outdir>
rawdir holds npc_A.png .. npc_D.png: generated sheets, one row of full-body people on a flat magenta (#FF00FF) ground.
The magenta is keyed out (with the pink fringe pulled back), each sheet is cut into people left to right, and every
person is scaled by one factor per sheet (so a stout old man stays shorter than a tall smith) and stored at S px per game px.
Writes <outdir>/npc.webp and <outdir>/meta.js (window.NPCART_META = {names:[...], cells:[[x,y,w,h,footX,footY],...], S})."""
import sys, os, json, tempfile
import numpy as np
from PIL import Image, ImageEnhance
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from slice_sheet import split_row, foot

S = 3          # stored px per game px
ADULT = 64     # game px from the crown of a tall adult's head to the boots
# sheet: people left to right, and the sheet px height of a tall adult in that sheet
SPEC = [
    ('npc_A.png', 650, ['대장장이 하르반', '갑주장인 가람', '약초상 미렐', '현자 오르웬', None]),  # b425 review: the stout keeper was redrawn leaner in npc_E

    ('npc_B.png', 650, ['대장장이 단우', '갑주장인 무쇠', '약초상 새벽', '세공사 윤슬', '창고지기 미루']),
    ('npc_C.png', 610, ['여객선 선원 물결', '여객선 선원 여울', '뱃사공 도윤', '섬 뱃사공 노을', '어부 갈매']),
    ('npc_D.png', 560, ['약초상 해솔', '약초상 단비', '약초상 설화', '비행사 하늘', '비행사 서윤', None]),
    ('npc_E.png', 445, ['창고지기 보담', '얼음낚시꾼 마루']),
]

def key(path):
    a = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    R, G, B = a[..., 0], a[..., 1], a[..., 2]
    m = np.minimum(R, B) - G
    sim = 1 - np.clip(np.abs(R - B) / 90.0, 0, 1)
    alpha = 1 - np.clip((m - 70) / 120.0, 0, 1) * sim
    for c in (0, 2):
        a[..., c] = np.where(alpha < 0.999, np.minimum(a[..., c], G + (a[..., c] - G) * alpha), a[..., c])
    al = (alpha * 255).astype(np.uint8)
    al[al < 12] = 0
    return Image.fromarray(np.dstack([np.clip(a, 0, 255).astype(np.uint8), al]), 'RGBA')

def grade(img, sat=1.05, bri=1.03, con=1.06):
    al = img.getchannel('A')
    rgb = ImageEnhance.Contrast(ImageEnhance.Brightness(ImageEnhance.Color(img.convert('RGB')).enhance(sat)).enhance(bri)).enhance(con)
    rgb.putalpha(al)
    return rgb

def main(raw, out):
    names, cells, x = [], [], 0
    pics = []
    for f, ref, who in SPEC:
        tmp = os.path.join(tempfile.mkdtemp(), 'k.png')
        key(os.path.join(raw, f)).save(tmp)
        objs = split_row(tmp, len(who))
        assert len(objs) == len(who), (f, len(objs))
        k = ADULT * S / ref
        for o, nm in zip(objs, who):
            if nm is None:
                continue
            w2, h2 = max(1, round(o.width * k)), max(1, round(o.height * k))
            r = grade(o.resize((w2, h2), Image.LANCZOS))
            fx, fy = foot(r)
            names.append(nm)
            cells.append([x, 0, w2, h2, round(fx, 1), round(fy, 1)])
            pics.append(r)
            x += w2 + 2
    atlas = Image.new('RGBA', (x, max(p.height for p in pics)))
    for p, c in zip(pics, cells):
        atlas.paste(p, (c[0], 0))
    atlas.save(os.path.join(out, 'npc.webp'), 'WEBP', quality=88, method=6)
    meta = {'S': S, 'names': names, 'cells': cells}
    open(os.path.join(out, 'meta.js'), 'w').write('window.NPCART_META=' + json.dumps(meta, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print(atlas.size, os.path.getsize(os.path.join(out, 'npc.webp')))

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
