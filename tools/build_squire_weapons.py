"""B-144 the squire's two-handed greatsword and dagger. Input: raw 2400x1200 RGBA drawings (4x2 cells of 600 px) made by gen.py and gen2.py beside them:
RAW/squire_{m,f}_2h_{idle,walk,atk,back,die}_{row}.png, RAW/squire_{m,f}_dagger_thrust_{row}.png. The other dagger sheets come from tools/build_squire_dagger.py (run it first).
Every frame is shrunk to a 300 px cell and set on the ground line of the approved squire sheet. The approved sheets are only read.
  python3 tools/build_squire_weapons.py RAW_DIR   writes art/characters/squire_{m,f}_w2h_*.webp, squire_{m,f}_dagger_atk_thrust6.webp, sprite/squirewpn.js; blade marks go to tools/out/squirewpn_*.jpg"""
import build_squire_dagger as bd
import glob, json, os, re, shutil, subprocess, sys, tempfile
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
RAW, CH, C, B, FY, AX = sys.argv[1] + '/', 'art/characters/', 300, 194.0, 280, [114, 113, 113, 110, 107, 102, 110, 117]
PICK = {('m', 'atk', 4): 'b', ('m', 'atk', 5): 'b', ('f', 'atk', 3): 'b', ('f', 'atk', 6): 'b', ('f', 'atk', 7): 'b', ('m', 'idle', 4): 'b', ('f', 'idle', 1): 'b', ('f', 'walk', 1): 'b', ('f', 'walk', 7): 'b', ('m', 'walk', 7): 'b'}   # a second drawing was used
SAME = {('f', 'atk', 2): {4: 5},   # the blow lands low, as in the other directions
        # where he stands with the sword up, the way back from the low end of the cut goes through the level sword (frame 3), so it does not leap up at the end
        **{('m', 'atk', r): {6: 3} for r in (0, 3, 5, 6)}, ('f', 'atk', 5): {6: 3}, ('f', 'atk', 6): {6: 3},
        # the wind-up picture with both hands in sight is held
        ('m', 'back', 6): {2: 1}, ('m', 'back', 7): {2: 1}, ('f', 'back', 1): {2: 1}, ('f', 'back', 3): {1: 2}, ('f', 'back', 6): {2: 1, 6: 4}, ('f', 'back', 7): {2: 1}}
# the way back from the level cut: where the sword is then held upright, the last picture is one of the first blow's with the sword half way up
BACK = {('m', 4): 6, ('m', 5): 3, ('f', 5): 3, ('m', 6): 3}
# third review (92.8): facing the viewer the level sword leapt up into the guard at the end. There the last two pictures come from gen4.py's way back: half way up, then upright (cells of squire_{m,f}_2h_ret_0.png)
RET = {6: 2, 7: 5}
TIP = {(k[0], 'dagger_attack8', int(k[2]), int(k[4])): (*v, 0, 0) for k, v in json.load(open('tools/squire_dagger_tips.json')).items()}
for g_ in 'mf':
    for r_ in range(8):
        for k_ in range(1, 5): TIP.setdefault((g_, 'dagger_attack8', r_, k_), None)   # no blade to be seen in that frame
TIP.update({('m', 'dagger_atk_thrust6', 0, 4): None, ('f', 'dagger_atk_thrust6', 0, 4): None})   # behind the body, or straight at the viewer
# after the first review (88.8): the second blow is a level sweep (gen3.py side), and the cut to the north comes straight down (gen3.py down)
NEW = {f'squire_{g}_2h_back_{r}.png': f'squire_{g}_2h_side_{r}{"b" if r == 4 or (g, r) == ("m", 3) else ""}.png' for g in 'mf' for r in range(8)} | {'squire_m_2h_atk_4b.png': 'squire_m_2h_down_4.png', 'squire_f_2h_atk_4.png': 'squire_f_2h_down_4.png'}
NEW['squire_f_2h_back_5.png'] = 'squire_f_2h_grip_5.png'   # gen4.py: her second hand is on the grip all the way round
M = 60; WAY = {}
def cells(p):
    p = NEW.get(os.path.basename(p), p) if '/' in p else p; p = p if '/' in p else RAW + p; a = np.asarray(Image.open(p).convert('RGBA')).astype(np.float32); assert a.shape == (1200, 2400, 4), p
    if os.path.basename(p) in ('squire_m_2h_die_3.png', 'squire_f_2h_die_7.png'):   # these came on a white cloud: take away the white that touches it, and unmix the edge from it
        mn, mx = a[..., :3].min(2), a[..., :3].max(2); sure = (mn >= 246) | (a[..., 3] < 30); sure = nd.binary_opening(sure, iterations=2); w = nd.binary_propagation(sure, mask=(mn >= 196) & (mx - mn < 26) | (a[..., 3] < 30)); L, n = nd.label(nd.binary_opening((mn >= 228) & (mx - mn < 12) & ~w, iterations=2)); w |= nd.binary_propagation((np.bincount(L.ravel()) > 350)[L] & (L > 0), mask=(mn >= 205) & (mx - mn < 20)); near = nd.binary_dilation(w, iterations=3) & ~w; cov = np.where(w, 0, np.where(near, np.clip((248 - mn) / 120, 0, 1), 1))
        a[..., :3] = np.clip((a[..., :3] - 252 * (1 - cov[..., None])) / np.maximum(cov, .15)[..., None], 0, 255); a[..., 3] = cov * 250
    if os.path.basename(p) == 'squire_f_2h_ret_0.png': a[..., 3] = np.clip((a[..., 3] - 36) * 255 / 219, 0, 255)   # a faint veil over the whole sheet
    haze = ((a[..., 3] > 0) & (a[..., 3] < 250)).mean() > .13; al = np.clip((a[..., 3] - (185 if haze else 40)) / (62 if haze else 190), 0, 1)   # some drawings come with a soft halo
    f = lambda x: np.asarray(Image.fromarray(x).resize((1200, 600), Image.LANCZOS)); A = np.clip(f(al), 0, 1)
    rgb = np.dstack([f(a[..., k] / 255 * al) for k in range(3)]) / np.maximum(A, 1e-3)[..., None]; o = (np.dstack([np.clip(rgb, 0, 1), np.where(A < .03, 0, A)]) * 255 + .5).astype(np.uint8); r = []
    # a sword may reach past its 300 px cell: a cell is taken with M px of its neighbours, less whatever belongs to them
    o = np.pad(o, ((M, M), (M, M), (0, 0))); L, n = nd.label(o[..., 3] > 25, np.ones((3, 3))); ow = np.zeros(n + 1, int); yy, xx = np.nonzero(L); own = np.clip((yy - M) // C, 0, 1) * 4 + np.clip((xx - M) // C, 0, 3); H = np.zeros((n + 1, 8)); np.add.at(H, (L[yy, xx], own), 1); ow = H.argmax(1)
    for i in range(8):
        y, x = i//4*C, i%4*C; c = o[y:y+C+2*M, x:x+C+2*M].copy(); l = L[y:y+C+2*M, x:x+C+2*M]; c[(ow[l] != i) & nd.binary_dilation((l > 0) & (ow[l] != i), iterations=2)] = 0; e = np.ones(l.shape, bool); e[M:-M, M:-M] = False; c[e & (l == 0) & ~nd.binary_dilation((l > 0) & (ow[l] == i), iterations=2)] = 0
        L2, n2 = nd.label(nd.binary_dilation(c[..., 3] > 25, iterations=2))
        if n2 > 1: s = np.bincount(L2.ravel(), (c[..., 3] > 25).ravel()); s[0] = 0; c[(s < .03 * s.max())[L2]] = 0
        r.append(c)
    return r, haze
def calm(a):
    """six breathing frames and two flinching ones out of one guard frame"""
    i = Image.fromarray(a); fy = FY + M; cx = int(np.median(np.nonzero(a[fy-20:fy, :, 3] > 100)[1])); W, H = i.size
    f = lambda k: np.asarray(i.transform((W, H), Image.AFFINE, (1, 0, 0, 0, 1 / k, fy - fy / k), Image.BICUBIC)); g = lambda d: np.asarray(i.rotate(d, Image.BICUBIC, center=(cx, fy)))
    return [f(k) for k in (1, 1.003, 1.007, 1.01, 1.007, 1.003)] + [g(-6), g(-3)]
def shift(a, dx, dy): return a[M-dy:M-dy+C, M-dx:M-dx+C]   # the 300 px cell out of the wide one
def stand(a):
    """where the figure stands, without steel: lowest line of its boots, middle of its upper body, middle of its boots"""
    q = a.astype(np.float32); mx, mn = q[..., :3].max(2), q[..., :3].min(2); st = nd.binary_dilation(nd.binary_opening((q[..., 3] > 60) & (mx - mn < 26) & (mx > 120), iterations=1), iterations=4)
    L, n = nd.label((q[..., 3] > 100) & ~st); s = np.bincount(L.ravel()); s[0] = 0; y, x = np.nonzero((s > 25)[L]); b = np.sort(y)[-12]; lo = x[y > b - 30]; return np.array([b, np.median(x[(y < b - 80) & (y > b - 160)]), (lo.min() + lo.max()) / 2])
OFF = {}   # how far right of the usual spot each row stands in its cell (the figure stands aside there so the long sword fits); hero-sprites.js takes it off again
def blade(a, low=False):
    c = a.astype(int); mx, mn = c[..., :3].max(2), c[..., :3].min(2); by, bx = np.nonzero(a[..., 3] > 140); cx, cy = np.median(bx), np.median(by)
    L, n = nd.label((a[..., 3] > 150) & (mx - mn < 28) & (mx > 98), np.ones((3, 3))); best = None
    for i in range(1, n + 1):
        y, x = np.nonzero(L == i)
        if len(x) < 25 or np.percentile(mx[y, x], 75) < 145: continue
        w, v = np.linalg.eigh(np.cov(x, y)); l = 4 * w[1] ** .5
        if l / max(4 * w[0] ** .5, 3) < 2: continue
        if best is None or l > best[0]: best = (l, x, y, v[:, 1])
    if not best: return None
    _, x, y, v = best; p = x * v[0] + y * v[1]; e = [(int(x[k]), int(y[k])) for k in (p.argmin(), p.argmax())]; i = max((0, 1), key=lambda k: e[k][1] if low else np.hypot(e[k][0] - cx, e[k][1] - cy)); d = v if i else -v
    return (*e[i], float(d[0]), float(d[1]))
unit = lambda r, x, y: [round((x - AX[r] - 39) / B, 4), round((y - FY) / B, 4)]
tips = {}
def mark(g, name, sheet, first, plain):
    """blade points of frames 1..4 (frame 4 = the blow, with the way the blade points) in the units of sprite/bladetip.js"""
    T = []; D = Image.new('RGB', (4 * C, 8 * C), (90, 110, 80)); d = ImageDraw.Draw(D)
    for r in range(8):
        tr = [None] * 8
        for k in range(1, 5):
            a = sheet[r*C:r*C+C, (k-first)*C:(k-first)*C+C]; X, Y = (k-1) * C, r * C; i = Image.fromarray(a); D.paste(i, (X, Y), i); t = TIP.get((g, name, r, k), 0) or (blade(a, (name, r, k) == ('w2h_atk_back7', 0, 4)) if (g, name, r, k) not in TIP else None); d.text((X+4, Y+4), f'{r},{k}', fill='white')
            if not t: continue
            x, y, vx, vy = t; tr[k] = unit(r, x - OFF.get(f'squire_{g}_{name}.webp', [0] * 8)[r], y) + ([round(vx, 3), round(vy, 3)] if k == 4 and not plain else []); d.ellipse((X+x-6, Y+y-6, X+x+6, Y+y+6), outline=(255, 40, 40), width=2); d.line((X+x, Y+y, X+x-vx*40, Y+y-vy*40), fill=(255, 230, 0), width=2)
        T.append(tr); a = tr[2] or tr[1]
        if name[:4] == 'w2h_':   # which way the hit light crosses the struck body, and the way the blade points: straight down for the first blow, level round the body for the second
            q = np.radians(180 + 45 * r + (40 if r == 4 else 0)); w = np.array(([np.cos(q), np.sin(q) * .3] if r % 4 != 2 else [r / 2 - 2, .12]) if name == 'w2h_atk_back7' else [.28 * np.sign(round(np.cos(q - np.pi / 2), 3)), 1.]); w /= np.hypot(*w); WAY.setdefault(f'squire_{g}_{name}.webp', []).append([round(float(v), 3) for v in (*w, vx, vy)])
        if name == 'dagger_attack8' and tr[3] and tr[4]:   # a short blade gets a short light: only the way down to the blow, with no corner left over from the wind-up
            tr[1] = None
            if tr[2]:
                u, w = np.subtract(tr[3], tr[2]), np.subtract(tr[4][:2], tr[3])
                if u @ w < .5 * np.hypot(*u) * np.hypot(*w): tr[2] = None
            continue
        if name == 'w2h_atk_back7':   # the level sweep: the light lies flat round the body at the height of the blade, from the character's left to the blow
            q = np.radians(90 + 45 * r + (40 if r == 4 else 0)); R = min(.75, max(.5, abs(tr[4][0] / np.cos(q)))) if abs(np.cos(q)) > .5 else .6; y0 = tr[4][1] - R * np.sin(q) / 2
            for k, d_ in ((1, 135), (2, 95), (3, 45)): tr[k] = [round(float(R * np.cos(q - np.radians(d_))), 4), round(float(y0 + R * np.sin(q - np.radians(d_)) / 2), 4)]
            continue
        # a sword that swings past and comes back between frames 3 and 4 would leave a hook of light: the light then runs straight round to the blow
        if name != 'dagger_atk_thrust6' and a and tr[3] and tr[4]:
            u, w = np.subtract(tr[3], a[:2]), np.subtract(tr[4][:2], tr[3]); c = u @ w / max(np.hypot(*u) * np.hypot(*w), 1e-6)
            if c < .35 and np.hypot(*w) < .6 * np.hypot(*u):
                P = [(np.hypot(q[0], q[1] + .72), np.arctan2(q[1] + .72, q[0])) for q in (a, tr[4])]; t = (P[1][1] - P[0][1] + np.pi) % (2 * np.pi) - np.pi; h, n = P[0][0] + .75 * (P[1][0] - P[0][0]), P[0][1] + .75 * t; tr[3] = [round(float(h * np.cos(n)), 4), round(float(h * np.sin(n) - .72), 4)]
    tips[f'squire_{g}_{name}.webp'] = T; D.save(f'tools/out/squirewpn_{g}_{name}.jpg', quality=88)
# the stabs get the same steel blade as the other dagger sheets, at the length they were drawn. (guard x, y, tip x, y, half width) where the blade lies before the cloth or comes at the viewer
STAB = {('m', 0, 0): (125, 139, 150, 140, 5), ('m', 0, 1): (127, 142, 151, 141, 5), ('m', 0, 2): (151, 140, 174, 140, 4.6), ('m', 0, 3): (153, 138, 159, 159, 5.4), ('m', 0, 4): (133, 140, 156, 145, 5), ('m', 0, 5): (134, 164, 155, 174, 5),
        ('f', 0, 0): (133, 147, 156, 148, 4.6), ('f', 0, 1): (139, 151, 172, 150, 4.6), ('f', 0, 2): (154, 154, 175, 160, 5), ('f', 0, 3): (155, 152, 158, 172, 5.4), ('f', 0, 4): (144, 153, 170, 152, 4.6), ('f', 1, 2): (81, 142, 52, 147, 4.6), ('f', 5, 2): (202, 128, 223, 125, 4.4),
        ('f', 5, 5): (177, 152, 195, 149, 4.4), ('f', 4, 0): (185, 138, 208, 136, 4.4), ('f', 4, 1): (182, 137, 205, 134, 4.4), ('f', 4, 2): (192, 122, 213, 117, 4.4), ('f', 4, 3): (207, 112, 227, 107, 4.4), ('f', 4, 4): (194, 123, 214, 116, 4.4), ('f', 4, 5): (188, 134, 208, 130, 4.4),
        ('f', 5, 0): (172, 146, 193, 143, 4.4), ('f', 5, 1): (160, 153, 183, 149, 4.4), ('f', 5, 3): (213, 121, 237, 117, 4.4), ('f', 5, 4): (191, 130, 213, 125, 4.4), ('f', 7, 0): (149, 159, 184, 159, 5), ('m', 5, 5): (181, 150, 204, 143, 4.6), ('m', 7, 1): (129, 167, 162, 168, 5.2)}
def daggers(g, o):
    n = o.shape[1] // C; z = o.copy()
    for r in range(8):
        S = [o[r*C:r*C+C, k*C:k*C+C] for k in range(n)]; B = [STAB.get((g, r, k)) or bd.find(S[k]) for k in range(n)]; U = [(c, bd.mask(c, b)) for c, b in zip(S, B)]
        for k in range(n):
            z[r*C:r*C+C, k*C:k*C+C], l = bd.cut(S[k], B[k], U, 1, 21, 36); v = np.subtract(B[k][2:4], B[k][:2]); v = v / np.hypot(*v); TIP.setdefault((g, 'dagger_atk_thrust6', r, k + 1), (B[k][0] + v[0] * l, B[k][1] + v[1] * l, *v))
    return z
os.makedirs('tools/out', exist_ok=True)
load = lambda f: np.asarray(Image.open(CH + f).convert('RGBA'))
for g in 'mf':
    for an, parts in (('atk', [('attack8', 'attack8_claude', 0, 8)]), ('back', [('atk_back7', 'attack8_claude', 1, 7)]), ('walk', [('walk8', 'walk8_claude', 0, 8)]), ('idle', [('idle6', 'idle6_claude', 0, 6), ('hit2', 'hit2_claude', 6, 2)]), ('die', [('die5', 'die5_claude', 0, 5)]), ('thrust', [('atk_thrust6', 'attack8_claude', 1, 6)])):
        F = [f'{RAW}squire_{g}_{"dagger_thrust" if an == "thrust" else "2h_" + an}_{r}{PICK.get((g, an, r), "")}.png' for r in range(8)]
        if not all(map(os.path.exists, F)): print(g, an, 'drawings missing, left out'); continue
        G = [cells(p) for p in F]; print(g, an, 'halo in rows', [r for r in range(8) if G[r][1]])
        # no jump of the sword between standing, walking and striking: two directions stand as they walk, and every greatsword blow starts and ends on the standing picture
        if an == 'idle' or an == 'atk':
            I = G if an == 'idle' else [cells(f'{RAW}squire_{g}_2h_idle_{r}{PICK.get((g, "idle", r), "")}.png') for r in range(8)]
            k, f, i = {'m': (2, 'atk', 0), 'f': (5, 'walk', 5)}[g]; q = cells(f'{RAW}squire_{g}_2h_{f}_{k}.png'); I[k] = (calm(q[0][i]), q[1])
        if an == 'atk':
            for r in range(8):
                u, w = stand(G[r][0][0]), stand(I[r][0][0]); dx, dy = int(round((u - w)[1:].mean())), int(round((u - w)[0])); z = np.roll(I[r][0][0], (dy, dx), (0, 1)); G[r][0][0] = G[r][0][7] = z
        if an == 'back':
            for (h, r), k in BACK.items():
                if h == g:
                    z = cells(f'{RAW}squire_{g}_2h_atk_{r}{PICK.get((g, "atk", r), "")}.png')[0][k]; u, w = stand(G[r][0][6]), stand(z); G[r][0][6] = np.roll(z, (int(round((u - w)[0])), int(round((u - w)[1:].mean()))), (0, 1))
            q = cells(f'{RAW}squire_{g}_2h_ret_0.png')[0]
            for k, i in RET.items(): u, w = stand(G[0][0][5]), stand(q[i]); G[0][0][k] = np.roll(q[i], (int(round((u - w)[0])), int(round((u - w)[1:].mean()))), (0, 1))
            for r in range(1, 8): G[r][0][7] = G[r][0][SAME.get((g, an, r), {}).get(6, 6)]   # not shown: the other directions end on the standing picture
        for n, ref, i0, N in parts:
            rf = load(f'squire_{g}_{ref}.webp'); o = np.zeros((8 * C, N * C, 4), np.uint8); mv = []; edge = []
            off = []
            for r in range(8):
                K = [SAME.get((g, an, r), {}).get(i0 + i, i0 + i) for i in range(N)]; st = np.array([stand(G[r][0][j]) - [M, M, M] for j in K]); s0 = np.array([stand(rf[r*C:r*C+C, (i if n == 'hit2' else j)*C:][:, :C]) for i, j in enumerate(K)])
                D = st - s0; one = an not in ('walk', 'idle'); mid = stand(G[r][0][0]) - [M, M, M] - stand(rf[r*C:r*C+C, :C]) if an == 'back' else D[0] if one else np.median(D, 0); x = np.nonzero((np.max([G[r][0][j][..., 3] for j in K], 0) > 60).any(0))[0] - M; dx = int(np.clip(0, 4 - x.min(), 295 - x.max())) if x.max() - x.min() < 292 else int(round(149.5 - (x.min() + x.max()) / 2)); off.append(int(round(mid[1:].mean())) + dx); y0 = np.median(D[:, 0]) if an != 'die' else D[0, 0]
                for i, j in enumerate(K):
                    dy = -int(round(np.clip(D[i, 0], y0 - 2, y0 + 2) if an != 'die' else y0)); low = np.nonzero((G[r][0][j][..., 3] > 60).any(1))[0].max() - M + dy; dy -= max(0, low - 296); z = shift(G[r][0][j], dx, dy); o[r*C:r*C+C, i*C:i*C+C] = z; mv.append(abs(dy)); e = z[..., 3]
                    if max(e[0].max(), e[-1].max(), e[:, 0].max(), e[:, -1].max()) > 60: edge.append((r, i0 + i))
            if an == 'thrust': o = daggers(g, o)
            nm = ('dagger_' if an == 'thrust' else 'w2h_') + n; OFF[f'squire_{g}_{nm}.webp'] = off; print('  stands aside', off); f = f'{CH}squire_{g}_{nm}.webp'; Image.fromarray(o).save(f, quality=88, method=6, alpha_quality=95); print(' ', nm, os.path.getsize(f) // 1024, 'KB, largest move', max(mv), 'px, on the cell edge', edge)
            if an in ('atk', 'back', 'thrust'): mark(g, nm, o, i0, an == 'atk')
    mark(g, 'dagger_attack8', load(f'squire_{g}_dagger_attack8.webp'), 0, True)
# box, calm walk and shadow tables from the same tools as every other sheet
R = os.getcwd(); T = tempfile.mkdtemp(); os.makedirs(T + '/art/characters'); os.makedirs(T + '/sprite'); F = sorted(os.path.basename(p) for p in glob.glob(CH + 'squire_?_w2h_*.webp') + glob.glob(CH + 'squire_?_dagger_*.webp'))
for f in F + ['mage_m_walk8_claude.webp']: os.symlink(f'{R}/{CH}{f}', f'{T}/{CH}{f}')
for f in ('walkcalm.js', 'shadowx.js', 'herobox.js'): shutil.copy('sprite/' + f, T + '/sprite')
run = lambda *a: subprocess.run([sys.executable, *a], cwd=T, check=True, stdout=subprocess.DEVNULL)
run(R + '/tools/build_herobox.py'); run(R + '/tools/build_walkcalm.py'); run(R + '/tools/build_shadowx.py', 'art/characters', 'sprite/shadowx.js')
def tab(f, v): return {k: x for k, x in json.loads(re.search(r'window\.' + v + r'=(\{.*?\});?\s*$', open(f'{T}/sprite/{f}').read(), re.S | re.M).group(1)).items() if k in F}
sh = tab('shadowx.js', 'SHADOWX')   # the ground shadow counts from the spot where the figure stands
for f, v in sh.items(): v[:] = [[round(q - w * 54 / B, 1) for q in x] if isinstance(x, list) else round(x - w * 54 / B, 1) for x, w in zip(v, OFF.get(f, [0] * 8))]
J = lambda o: json.dumps(o, separators=(',', ':'))
open('sprite/squirewpn.js', 'w').write(f'''/* B-144 견습 모험가의 양손검과 단검 그림, 무기마다 공격 두 가지 (test, off by default until approved: ?sqwpn=1). Pictures only: attack speed, reach, damage and hit time stay the game's own.
   Made by tools/build_squire_weapons.py (dagger: tools/build_squire_dagger.py). sprite/hero-sprites.js picks the sheets while SQWPN is set */
if(/[?&]sqwpn=1\\b/.test(location.search)){{window.SQWPN={{off:{J(OFF)},way:{J(WAY)},
  /* the greatsword's hit light and arc against the knight's: a opacity, k size (?sqwfx=0 as before, 1 and 2 for comparison) */soft:[null,{{a:.85,k:.85}},{{a:.75,k:.75}}][+(/[?&]sqwfx=([012])/.exec(location.search)||[0,1])[1]]}};
  window.BLADETIP=Object.assign(window.BLADETIP||{{}},{J(tips)});
  Object.assign(window.HEROBOX||{{}},{J(tab('herobox.js', 'HEROBOX'))});
  Object.assign(window.WALKCALM||{{}},{J(tab('walkcalm.js', 'WALKCALM'))});
  Object.assign(window.SHADOWX||{{}},{J(sh)})}}
'''); shutil.rmtree(T); print(len(F), 'sheets', os.path.getsize('sprite/squirewpn.js'), 'bytes')
