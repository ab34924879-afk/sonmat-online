"""Build painted field-prop atlases: python3 -I tools/build_fieldart.py <rawdir> <outdir> <meta.json>
Each category is one row of objects cut from a generated sheet, scaled so the tallest object is H game px (stored at 2x)."""
import sys, json, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from slice_sheet import split_row, foot
from PIL import Image, ImageEnhance, ImageFilter

# colour lift per category (saturation, brightness, contrast): painted art sits under the game's haze and grade
GRADE = {'broad': (1.35, 1.05, 1.1), 'fir': (1.45, 1.0, 1.12), 'dead': (1.1, 1.05, 1.1), 'rock': (1.15, 1.08, 1.08),
         'tuft': (1.35, 1.12, 1.05), 'shrub': (1.35, 1.1, 1.08), 'flower': (1.25, 1.1, 1.05), 'mega': (1.1, 1.08, 1.08),
         'tall': (1.3, 1.1, 1.05), 'reed': (1.25, 1.08, 1.05), 'mush': (1.15, 1.08, 1.05),
         'spine': (1.15, 1.04, 1.08), 'icry': (1.1, 1.04, 1.06), 'srock': (1.05, 1.06, 1.06), 'pillar': (1.1, 1.06, 1.08),
         'tomb': (1.1, 1.06, 1.08), 'tent': (1.2, 1.06, 1.08), 'totem': (1.2, 1.06, 1.08), 'cactus': (1.3, 1.06, 1.08),
         'palm': (1.3, 1.06, 1.08), 'dbld1': (0.92, 1.0, 1.06), 'dbld2': (0.92, 1.0, 1.06), 'dwell': (0.92, 1.0, 1.06),
         'vprop': (1.1, 1.06, 1.06), 'vprop2': (1.1, 1.06, 1.06), 'wruin': (1.05, 1.06, 1.06), 'wdark': (1.0, 1.06, 1.06),
         'wdesert': (0.95, 1.02, 1.04), 'worc': (1.05, 1.06, 1.06), 'wgiant': (1.0, 1.06, 1.06), 'guard': (1.05, 1.04, 1.06), 'sbld': (1.0, 1.02, 1.05), 'tbld1': (1.0, 1.02, 1.05), 'tbld2': (1.0, 1.02, 1.05),
         'gorc': (1.05, 1.06, 1.08), 'gorcb': (1.05, 1.06, 1.08),
         'gdesert': (0.95, 1.02, 1.06), 'gdesertb': (0.95, 1.02, 1.06), 'gapend': (1.05, 1.06, 1.06), 'gapend2': (1.05, 1.06, 1.06),
         'dkgate': (1.0, 1.03, 1.06), 'dkgate2': (1.0, 1.03, 1.06), 'amast': (1.0, 1.03, 1.06), 'board': (1.0, 1.02, 1.05), 'solgate': (0.82, 0.74, 1.14), 'icegate': (1.0, 0.98, 1.1), 'ithrone': (0.95, 1.0, 1.06),
         'fvolc': (1.05, 1.22, 1.08), 'fcol': (1.05, 1.22, 1.08), 'ftree': (1.05, 1.24, 1.08), 'fbone': (1.0, 1.04, 1.05), 'fnest': (1.5, .98, 1.22),
         'fvent': (1.05, 1.18, 1.08), 'frock': (1.05, 1.18, 1.08), 'gruin': (1.0, 1.05, 1.06), 'gruinb': (1.0, 1.0, 1.06), 'ctower': (1.0, 1.04, 1.05)}

def grade(img, sat, bri, con):
    a = img.getchannel('A')
    rgb = img.convert('RGB')
    rgb = ImageEnhance.Color(rgb).enhance(sat)
    rgb = ImageEnhance.Brightness(rgb).enhance(bri)
    rgb = ImageEnhance.Contrast(rgb).enhance(con)
    rgb.putalpha(a)
    return rgb

S = 2  # stored resolution per game px
# name: (raw file, objects expected, height of each object in game px [per object or one value], drop list)
SPEC = {
    'broad':  ('raw_broad.png', 4, 140),
    'fir':    ('raw_fir.png', 4, [150, 150, 140, 128]),
    'dead':   ('raw_dead.png', 3, [122, 108, 112]),
    'rock':   ('raw_rock.png', 6, [34, 26, 38, 36, 22, 40]),
    'tuft':   ('raw_tuft.png', 8, 9),
    'shrub':  ('raw_shrub.png', 7, [15, 15, 13, 16, 11, 12, 11]),
    'flower': ('raw_flower.png', 7, [10, 10, 10, 10, 5, 5, 5]),
    'mega':   ('raw_mega.png', 4, [70, 60, 66, 60]),
    'tall':   ('raw_tall.png', 5, 22),
    'reed':   ('raw_reed.png', 4, [30, 26, 30, 28]),
    'mush':   ('raw_mush.png', 7, [7, 7, 8, 9, 5, 5, 5]),
    'spine':  ('raw_spine.png', 4, [140, 148, 144, 136]),
    'icry':   ('raw_icry.png', 3, [56, 64, 46]),
    'srock':  ('raw_srock.png', 4, [26, 26, 30, 28]),
    'pillar': ('raw_pillar.png', 3, [40, 72, 86]),
    'tomb':   ('raw_tomb.png', 3, [32, 34, 28]),
    'tent':   ('raw_tent.png', 3, [78, 84, 76]),
    'totem':  ('raw_totem.png', 3, 100),
    'cactus': ('raw_cactus.png', 3, [52, 64, 58]),
    'palm':   ('raw_palm.png', 3, [96, 100, 96]),
    # desert town (붉은모래 마을): blacksmith, shop, inn, warehouse, teleporter / five houses; ~3 tiles wide
    'dbld1':  ('raw_dbld1.png', 5, [239, 189, 270, 163, 186]),
    'dbld2':  ('raw_dbld2.png', 5, [191, 283, 161, 259, 160]),
    'dwell':  ('raw_dwell.png', 3, [54, 58, 36]),
    # village props: stone well, street lamp, unlit campfire ring (flames stay live) / barrels, crates, anvil, log
    'vprop':  ('raw_vprop.png', 3, [60, 60, 23]),
    'vprop2': ('raw_vprop2.png', 4, [32, 34, 30, 28]),
    # hunting-ground walls, one tile long, running upper-left to lower-right (mirrored for the other diagonal)
    'wruin':  ('raw_wruin.png', 3, [33, 36, 48]),
    'wdark':  ('raw_wdark.png', 3, [40, 38, 40]),
    'wdesert': ('raw_wdesert.png', 3, [32, 35, 41]),
    'worc':   ('raw_worc.png', 3, [44, 48, 62]),
    'wgiant': ('raw_wgiant.png', 3, [43, 39, 73]),
    # town guards (spear tip to boots): 솔빛, 여명, 바람항, 서리성, 잿불
    'guard':  ('raw_guard.png', 5, 80),
    # 서리성 마을 buildings (snow roofs): potion shop, two-storey house, log cottage; ~3 tiles wide
    'sbld':   ('raw_sbld.png', 3, [240, 262, 185]),
    # 솔빛·여명·바람항 buildings: weapon, armour, jewel shops (door on the right wall) / potion, skill teacher, house (door on the left wall)
    'tbld1':  ('raw_tbld1.png', 3, [250, 256, 250]),
    'tbld2':  ('raw_tbld2.png', 3, [211, 230, 211]),
    # orc hunting-ground gate (b490): three skull-topped log posts (the crossbeam rests ~72 px up) / two hanging-trophy crossbeams, painted side-on and
    # sheared onto the gate line in game. Painted on green and keyed first: tools/key_green.py (beams: rows=2)
    'gorc':   ('raw_gorc.png', 3, [100, 102, 104]),
    'gorcb':  ('raw_gorcb.png', 2, 60),
    # desert gate: sand-worn sandstone pillars (beam rests ~86 px up) / palm-timber beams with sun banners, bells and an antelope skull
    'gdesert':  ('raw_gdesert.png', 3, 94),
    'gdesertb': ('raw_gdesertb.png', 2, 44),
    # b490 orc palisade broken ends beside the two side gaps: stakes shorten and snap toward the gap, loose rope, a fallen stake and crumbled earth.
    # gapend runs upper-left to lower-right and breaks at the lower-right end (mirrored in game); gapend2 runs lower-left to upper-right and breaks at the upper-right.
    'gapend':  ('raw_gapend.png', 4, 84),
    'gapend2': ('raw_gapend2.png', 3, 74),
}
SPEC['dkgate'] = ('raw_dkgate.png', 1, 160)   # b492 지하던전 입구: grey stone arch over the stairwell, anchored at the middle of the dark opening
ANCHOR2 = {'dkgate': (0.534, 0.677)}
# 지하던전 입구 고침: open front-left side, steps going down through the arch (tools/build_dkstairs.py paints the stairwell). Anchored so that the threshold is 1.2 tiles before the tile centre
SPEC['dkgate2'] = ('raw_dkgate2.png', 1, 160)
ANCHOR2['dkgate2'] = (0.4548, 0.7401)
# B-050 4번 비행선 승강장 계류 철탑: 솔빛 two towers (a, b) and 서리 one snowy tower; plinth about one tile wide
SPEC['amast'] = ('raw_amast.png', 3, [140, 140, 154])
# anchor at the middle of the plinth's diamond footprint: the lowest pixel is its front corner, half a diamond (width/4) below the middle
DIAMOND = {'amast', 'ctower'}
# B-050 5번 배 시간표 판: 바람항(유목·밧줄·닻) / 화염의 섬(그을린 나무·쇠 장식·등불). Blank parchment; the timetable text is drawn on it in game
SPEC['board'] = ('raw_board.png', 2, 82)
# B-050 6번 무너진 감시탑 입구: mossy grey limestone pillars (3) and straight stone lintels with hanging ivy (2), like the ruin walls
SPEC['gruin'] = ('raw_gruin.png', 3, 80)
SPEC['gruinb'] = ('raw_gruinb.png', 2, 52)
# B-050 7번 용기의 탑: one painted tower, same design as the old sprite (plinth about 156px wide, top about as high as the old one), anchored at the middle of its round plinth
SPEC['ctower'] = ('raw_tower.png', 1, 440)
# B-050 8·16번 솔빛 던전 입구(폐광)·서리 던전 입구(눈 덮인 동굴), 9번 서리 여왕의 왕좌: anchored at the middle of the pit's / dais's ground diamond
SPEC['solgate'] = ('raw_solgate.png', 1, 129)  # b520 open front-left side, steps going down
SPEC['icegate'] = ('raw_icegate.png', 1, 210)
SPEC['ithrone'] = ('raw_ithrone.png', 1, 156)
ANCHOR2.update({'solgate': (0.477, 0.708), 'icegate': (0.503, 0.847), 'ithrone': (0.498, 0.846)})
# anchor at the foot of the intact fence (fraction of the width), not at the lowest pixel (the fallen stake's tip)
ANCHOR = {'gapend': 0.30, 'gapend2': 0.30}

# B-050 11·14번 화염의 섬: small volcano / basalt columns / burnt trees / drake bones / ember-egg nests / fissures / boulders.
# Anchored at the middle of each footprint (one fraction pair per object). The cliff strip is built by build_cliff()
SPEC.update({'fvolc': ('raw_fvolc.png', 1, 130), 'fcol': ('raw_fcol.png', 3, [66, 106, 108]), 'ftree': ('raw_ftree.png', 3, [104, 108, 106]),
             'fbone': ('raw_fbone.png', 3, [74, 86, 72]), 'fnest': ('raw_fnest.png', 3, [72, 74, 70]), 'fvent': ('raw_fvent.png', 2, [27, 30]),
             'frock': ('raw_frock.png', 4, [46, 42, 46, 24])})
ANCHORN = {'fvolc': [(.5, .74)], 'fcol': [(.5, .74), (.5, .84), (.5, .84)], 'ftree': [(.46, .9), (.5, .91), (.5, .9)],
           'fbone': [(.5, .74), (.5, .8), (.5, .62)], 'fnest': [(.5, .6)] * 3, 'fvent': [(.5, .52), (.5, .5)], 'frock': [(.5, .82), (.5, .8), (.5, .84), (.5, .78)]}

def build_cliff(raw, out, meta):
    """B-053 화염의 섬 절벽: one painted wall cut into a face strip and a top strip, both seamless left to right.
    The strip repeats every CLIFF_L game px and carries 40 px more than that, so a slice never has to wrap."""
    import numpy as np
    a = np.array(Image.open(os.path.join(raw, 'raw_fcliff.png')).convert('RGB')).astype(np.float32)
    # lip and upper columns, then the rubble at the foot, joined over a soft band
    top, foot_, band = a[178:520], a[700:905], 70
    w = np.linspace(0, 1, band)[:, None, None]
    face = np.vstack([top[:-band], top[-band:] * (1 - w) + foot_[:band] * w, foot_[band:]])
    cells, x = [], 0
    for part, h in ((face, 44), (a[20:170], 12)):
        f = 130                                       # crossfade the right end into the left end
        wx = np.linspace(0, 1, f)[None, :, None]
        body = part[:, f:].copy()
        body[:, -f:] = body[:, -f:] * (1 - wx) + part[:, :f] * wx
        L = CLIFF_L * S
        im = Image.fromarray(body.clip(0, 255).astype(np.uint8)).resize((L, h * S), Image.LANCZOS)
        full = Image.new('RGB', (L + 40 * S, h * S))
        full.paste(im, (0, 0)); full.paste(im.crop((0, 0, 40 * S, h * S)), (L, 0))
        cells.append((grade(full.convert('RGBA'), 1.05, 1.16, 1.1), [x, 0, L + 40 * S, h * S, 0, 0]))
        x += L + 40 * S + 2
    atlas = Image.new('RGBA', (x, 44 * S))
    for r, m in cells:
        atlas.paste(r, (m[0], 0))
    atlas.save(os.path.join(out, 'fcliff.webp'), 'WEBP', quality=88, method=6)
    meta['fcliff'] = [m for _, m in cells]
CLIFF_L = 180

# where each crack sits on its sheet (they lean across the grid rows, so an even grid would cut them)
CRACK_BOX = [(70, 105, 712, 228), (815, 35, 1482, 332), (80, 272, 662, 545), (840, 360, 1400, 490),
             (120, 565, 636, 792), (885, 560, 1406, 780), (175, 820, 576, 950), (940, 830, 1292, 966)]

def build_crack(raw, out, meta):
    """화염의 섬 바닥 균열: eight flat lava cracks on one sheet, all cut at one scale so the rock plates stay the same size.
    Each entry also carries the crack's own direction and length on the ground (tip to tip, y doubled to undo the 2:1 view):
    [x, y, w, h, middle x, middle y, angle, length]. world/firenest.js turns and scales them to the old cracks' places."""
    import math
    import numpy as np
    from scipy import ndimage
    src = Image.open(os.path.join(raw, 'raw_fcrack.png'))
    sc, cells, x = .64, [], 0
    for box in CRACK_BOX:
        o = src.crop(box)
        o = o.crop(o.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox())
        o = o.resize((round(o.width * sc), round(o.height * sc)), Image.LANCZOS)
        a = np.array(o).astype(np.float32)
        ys, xs = np.nonzero(a[..., 3] > 60)
        # the gap goes darker and the lava clearer, so the crack still reads at 1x on the dark ash; plates lose their pink cast
        red = np.clip((a[..., 0] - a[..., 2] - 45) / 60, 0, 1)[..., None]
        lum = a[..., :3].mean(-1, keepdims=True)
        rock = (lum + (a[..., :3] - lum) * .7) * np.clip(.35 + (lum - 26) / 70, .35, .86) * np.array([1.03, 1, .95])
        lava = np.clip(a[..., :3] * np.array([1.28, 1.45, .8]) + np.array([26, 12, 0]), 0, 255)
        # a thin dull-red vein down the middle of the gap, broken by slow noise and orange only where the gap is wide
        gap = ndimage.binary_opening((lum[..., 0] < 46) & (a[..., 3] > 200) | (red[..., 0] > .3), iterations=1)
        depth = ndimage.gaussian_filter(ndimage.distance_transform_edt(gap), .8)
        n = ndimage.gaussian_filter(np.random.default_rng(7 + len(cells)).random(gap.shape), 9)
        n = (n - n.min()) / (n.max() - n.min())
        v = np.clip((depth - 1.3) / 1.5, 0, 1) * np.clip((n - .3) * 4, 0, 1)
        hot = np.clip((depth - 3) / 3, 0, 1) * np.clip((n - .45) * 4, 0, 1)
        vein = np.array([184, 42, 12]) * (1 - hot[..., None]) + np.array([255, 134, 38]) * hot[..., None]
        rock = rock * (1 - v[..., None] * .85) + vein * v[..., None] * .85
        a[..., :3] = (rock * (1 - red) + lava * red).clip(0, 255)
        o = Image.fromarray(a.astype(np.uint8), 'RGBA')
        # a thin soot stain around it (6 px at 2x) ties the broken edge to the ground
        P = 12
        r = Image.new('RGBA', (o.width + 2 * P, o.height + 2 * P))
        m = Image.new('L', r.size)
        m.paste(o.getchannel('A'), (P, P))
        stain = Image.new('RGBA', r.size, (12, 7, 5, 0))
        stain.putalpha(m.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(4)).point(lambda v: int(v * .62)))
        r.alpha_composite(stain)
        r.alpha_composite(o, (P, P))
        xs, ys = xs + P, ys + P
        l, e = xs.argmin(), xs.argmax()
        dx, dy = (xs[e] - xs[l]) / S, (ys[e] - ys[l]) / S * 2
        cells.append((r, [x, 0, r.width, r.height, round((xs[l] + xs[e]) / 2, 1), round((ys[l] + ys[e]) / 2, 1),
                          round(math.atan2(dy, dx), 3), round(math.hypot(dx, dy), 1)]))
        x += r.width + 2
    atlas = Image.new('RGBA', (x, max(r.height for r, _ in cells)))
    for r, m in cells:
        atlas.paste(r, (m[0], 0))
    atlas.save(os.path.join(out, 'fcrack.webp'), 'WEBP', quality=88, method=6)
    meta['fcrack'] = [m for _, m in cells]

# side branches taken off for the second version, as boxes on the raw sheet (sheet px)
CRACK_CUT = [(553, 172, 640, 216), (1352, 268, 1445, 326), (448, 338, 476, 384), (480, 425, 560, 455), (357, 735, 376, 785)]

def build_crack2(raw, out, meta, name='fcrack2'):
    """Second version of the floor cracks (fcrack2), made from the same sheet: about 35% slimmer, fewer branches, no grey stone rim,
    dark brown edges that fade into the ash, dull red-brown lava with a broken thin orange thread. fcrack stays as it was.
    fcrack3 (final) keeps that outline to the pixel; the red-brown is a touch lighter, its middle clearer, and the orange is not painted in.
    It holds three sets of eight: the crack, the orange thread (drawn near the volcano only) and the red middle (drawn at night only)."""
    final, sets = name == 'fcrack3', [[], [], []]
    import math
    import numpy as np
    from scipy import ndimage as nd
    src = Image.open(os.path.join(raw, 'raw_fcrack.png')).copy()
    for b in CRACK_CUT:
        src.paste((0, 0, 0, 0), b)
    sc, cells, x = .64, [], 0
    for k, box in enumerate(CRACK_BOX):
        a = np.array(src.crop(box)).astype(np.float32)
        body = nd.binary_fill_holes(nd.binary_closing(a[..., 3] > 60, iterations=2))
        lab, n = nd.label(body)
        size = nd.sum(body, lab, range(1, n + 1))
        body = np.isin(lab, np.nonzero(size > 900)[0] + 1)          # loose chips go
        D = nd.distance_transform_edt(body)
        half = np.zeros_like(D)                                      # half the crack's width: the biggest disc inside it that covers each point
        for q in range(1, int(D.max()) + 1):
            half[nd.distance_transform_edt(D < q) <= q] = q
        half = nd.gaussian_filter(half, 3)
        rng = np.random.default_rng(31 + k)
        grain = nd.gaussian_filter(rng.random(D.shape), 2.2)
        grain = (grain - grain.mean()) / grain.std()
        u = D / np.maximum(half, 1) + grain * .06                   # 0 at the old edge, 1 on the middle line
        alpha = np.clip((u - .27) / .24, 0, 1) * body
        lum = a[..., :3].mean(-1)
        rgb = np.array([1.14, .88, .72]) * (13 + np.minimum(lum, 130) * .47)[..., None]  # charcoal brown instead of grey and black
        slow = nd.gaussian_filter(rng.random(D.shape), 14)
        slow = (slow - slow.min()) / (slow.max() - slow.min())
        wide = np.clip((half - 5) / 6, 0, 1)
        rgb *= (1 - .5 * np.clip((u - .5) / .15, 0, 1))[..., None]      # the inside of the gap stays dark
        red = np.clip((u - .68) / .16, 0, 1) * np.clip((slow - .22) * 5, 0, 1) * np.clip(wide * 1.6, 0, 1)
        hot = np.clip((u - .9) / .1, 0, 1) * np.clip((slow - .56) * 7, 0, 1) * np.clip(wide * 1.5, 0, 1)
        core = np.clip((u - .82) / .12, 0, 1) * np.clip((slow - .16) * 5, 0, 1) * np.clip(wide * 1.8, 0, 1)
        for m, c in ((red * .92, (150, 41, 17)), (core * .7, (172, 45, 19))) if final else ((red * .92, (130, 34, 14)), (hot * .9, (236, 106, 34))):
            rgb = rgb * (1 - m[..., None]) + np.array(c) * m[..., None]
        o = Image.fromarray(np.dstack([rgb, alpha * 255]).clip(0, 255).astype(np.uint8), 'RGBA')
        o = o.resize((round(o.width * sc), round(o.height * sc)), Image.LANCZOS)
        r = Image.new('RGBA', o.size, (20, 13, 9, 0))                # a faint soot tone under the edge, no wider than the old crack
        r.putalpha(Image.fromarray((body * 255).astype(np.uint8)).resize(o.size, Image.LANCZOS).filter(ImageFilter.GaussianBlur(3)).point(lambda v: int(v * .34)))
        r.alpha_composite(o)
        ys, xs = np.nonzero(np.array(o)[..., 3] > 60)
        l, e = xs.argmin(), xs.argmax()
        dx, dy = (xs[e] - xs[l]) / S, (ys[e] - ys[l]) / S * 2
        cells.append((r, [x, 0, r.width, r.height, round((xs[l] + xs[e]) / 2, 1), round((ys[l] + ys[e]) / 2, 1),
                          round(math.atan2(dy, dx), 3), round(math.hypot(dx, dy), 1)]))
        x += r.width + 2
        if final:
            for n, m, c in ((1, hot * .9, (236, 106, 34)), (2, core * alpha, (206, 56, 26))):
                t = Image.new('RGBA', D.shape[::-1], c + (0,))
                t.putalpha(Image.fromarray((m * 255).clip(0, 255).astype(np.uint8)))
                sets[n].append((t.resize(o.size, Image.LANCZOS), cells[-1][1]))
    for n in (1, 2):
        for t, m in sets[n]:
            cells.append((t, [x] + m[1:]))
            x += t.width + 2
    atlas = Image.new('RGBA', (x, max(r.height for r, _ in cells)))
    for r, m in cells:
        atlas.paste(r, (m[0], 0))
    atlas.save(os.path.join(out, name + '.webp'), 'WEBP', quality=88, method=6, exact=final)
    meta[name] = [m for _, m in cells]

def polish(name, img):
    """b490 review fixes (ChatGPT 93.5): orc gate posts get a faint dark rim and a little more crack/rope contrast so they don't sink
    into dark ground at night (skull and red cloth untouched); desert pillars get a slightly darker foot so they stand on the ground."""
    import numpy as np
    from PIL import ImageFilter
    if name == 'gorc':
        a = np.array(img).astype(np.float32)
        al = a[..., 3]
        r, g, b = a[..., 0], a[..., 1], a[..., 2]
        lum = .3 * r + .59 * g + .11 * b
        wood = (al > 200) & (lum < 150) & (r - g < 45) & (r >= b)
        sharp = np.array(img.filter(ImageFilter.UnsharpMask(radius=1.6, percent=55, threshold=2))).astype(np.float32)
        a[wood, :3] = sharp[wood, :3]
        out = Image.fromarray(a.clip(0, 255).astype(np.uint8), 'RGBA')
        m = Image.fromarray((al > 40).astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(3))
        rim = Image.new('RGBA', img.size, (28, 18, 10, 0))
        rim.putalpha(m.point(lambda v: int(v * .5)))
        rim.alpha_composite(out)
        return rim
    if name == 'ithrone':
        # 97-point review note: the silver seat reads a little clearer at 1x. Frame 8% lighter, blue cushion 7% darker, inside the seat's outline only
        from PIL import ImageDraw
        m = Image.new('L', img.size, 0)
        ImageDraw.Draw(m).polygon([(x * img.width, y * img.height) for x, y in [(np.float64(0.502), np.float64(0.313)), (np.float64(0.544), np.float64(0.349)), (np.float64(0.547), np.float64(0.39)), (np.float64(0.596), np.float64(0.378)), (np.float64(0.615), np.float64(0.414)), (np.float64(0.615), np.float64(0.656)), (np.float64(0.523), np.float64(0.671)), (np.float64(0.459), np.float64(0.624)), (np.float64(0.395), np.float64(0.617)), (np.float64(0.395), np.float64(0.662)), (np.float64(0.327), np.float64(0.65)), (np.float64(0.342), np.float64(0.544)), (np.float64(0.387), np.float64(0.508)), (np.float64(0.387), np.float64(0.414)), (np.float64(0.406), np.float64(0.378)), (np.float64(0.427), np.float64(0.396)), (np.float64(0.451), np.float64(0.355))]], fill=255)
        a = np.array(img).astype(np.float32)
        seat, cool = np.array(m) > 0, a[..., 2] - a[..., 0] >= 40
        a[seat & ~cool, :3] *= 1.08
        a[seat & cool, :3] *= .93
        return Image.fromarray(a.clip(0, 255).astype(np.uint8), 'RGBA')
    if name == 'gdesert':
        a = np.array(img).astype(np.float32)
        h = a.shape[0]
        k = np.ones(h, np.float32)
        y0 = int(h * .80)
        k[y0:] = 1 - .16 * np.linspace(0, 1, h - y0)
        a[..., :3] *= k[:, None, None]
        return Image.fromarray(a.clip(0, 255).astype(np.uint8), 'RGBA')
    return img

def main(raw, out, metap, only=None):
    meta = json.load(open(metap)) if os.path.exists(metap) else {}
    for name, (f, n, H) in SPEC.items():
        if only and name not in only:
            continue
        objs = split_row(os.path.join(raw, f), n)
        if len(objs) != n:
            print('WARN', name, 'found', len(objs), 'expected', n)
        Hs = H if isinstance(H, list) else [H] * len(objs)
        cells, x = [], 0
        for o, h in zip(objs, Hs):
            sc = h * S / o.height
            w2, h2 = max(1, round(o.width * sc)), max(1, round(o.height * sc))
            r = polish(name, grade(o.resize((w2, h2), Image.LANCZOS), *GRADE.get(name, (1, 1, 1))))
            fx, fy = foot(r)
            if name in DIAMOND:
                import numpy as np
                al = np.array(r)[..., 3] > 60
                ys = np.nonzero(al.any(1))[0]
                y1 = ys.max()
                band = al[int(y1 - .2 * (y1 - ys.min())):y1 + 1].any(0)
                xs = np.nonzero(band)[0]
                fx, fy = (xs.min() + xs.max()) / 2, y1 - (xs.max() - xs.min()) / 4
            if name in ANCHORN:
                fx, fy = (v * f for v, f in zip(r.size, ANCHORN[name][len(cells)]))
            if name in ANCHOR2:
                fx, fy = r.width * ANCHOR2[name][0], r.height * ANCHOR2[name][1]
            if name in ANCHOR:
                import numpy as np
                al = np.array(r)[..., 3] > 60
                fx = r.width * ANCHOR[name]
                c0, c1 = int(fx - 3), int(fx + 3)
                fy = float(np.nonzero(al[:, c0:c1].any(1))[0].max())
            cells.append((r, [x, 0, w2, h2, round(fx, 1), round(fy, 1)]))
            x += w2 + 2
        W, Hh = x, max(c[0].height for c in cells)
        atlas = Image.new('RGBA', (W, Hh))
        for r, m in cells:
            atlas.paste(r, (m[0], 0))
        atlas.save(os.path.join(out, name + '.webp'), 'WEBP', quality=88, method=6)
        meta[name] = [m for _, m in cells]
        print(name, len(cells), atlas.size, os.path.getsize(os.path.join(out, name + '.webp')))
    if not only or 'fcliff' in only:
        build_cliff(raw, out, meta)
    if not only or 'fcrack' in only:
        build_crack(raw, out, meta)
    if not only or 'fcrack2' in only:
        build_crack2(raw, out, meta)
    if not only or 'fcrack3' in only:
        build_crack2(raw, out, meta, 'fcrack3')
    json.dump(meta, open(metap, 'w'), separators=(',', ':'))
    open(os.path.join(out, 'meta.js'), 'w').write('window.FIELDART_META=' + json.dumps(meta, separators=(',', ':')) + ';\n')

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4:] or None)
