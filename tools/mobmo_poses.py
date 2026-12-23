"""How each kind of monster moves, for tools/build_mobmo.py. All lengths are shares of the monster's height, angles are degrees.

pose   pel (x, y) hips; lean forward; twist shoulders with the arms; tilt shoulders against hips; chest ribs only; head (nod up > 0, x, y);
       arm {name: fw forward, up, out, turn of the weapon}; node {loose part: (x, y)}; foot(L, i) -> pixels and turn of the foot; hips forward swing
idle(G, b, g)   b 0..1 quiet movement, there and back; g -1..0..1 the two small gestures
guard(G, b)     ready to fight: b 0 a little, 1 deep (also shown right after a blow, so the monster gathers itself)
walk(G, p)      p 0..1 one step with each foot
"""
import numpy as np

TAU = 2 * np.pi
cos, sin, pi = np.cos, np.sin, np.pi


def lat(G):
    """how much a shift to one side shows in this view, and which side the first foot is on"""
    real = [L for L in G.legs if 'drop' not in L]
    L = next((L for L in real if L['ph'] == 0), real[0])
    s = 1 if L['j'][0][0] > G.cx else -1
    return s * (1 - .75 * G.side)


class Biped:
    # walk
    bob, roll, tilt, lean, twist, hips = .012, .014, .035, .02, .02, .012
    arm, wpn, lag, wturn, heel, steady = .11, .05, .04, 6, 26, .5
    lift = None
    # idle
    ch, sh = .010, 0
    crouch, gl = .030, .03

    def walk(s, G, p, step):
        W, H = G.R['walk'], G.H
        A, duty, lift = W['A'], W['duty'], s.lift or W['lift']

        def foot(L, i):
            e, up, turn = step(p + L['ph'], duty)
            d = G.tv * A * e
            return (d[0], d[1] - up * lift * H), turn * s.heel
        q = lat(G)
        # the body is lowest when both feet are down, and it stands over the foot that carries it
        c = cos(2 * TAU * p)
        wx = s.roll * q * sin(TAU * (p + .02))

        def arm(name, amp, turn):
            def f(A):
                sw = -cos(TAU * (p - s.lag + A['ph']))
                sw *= .4 if A['back'] and name == 'off' else 1      # mostly hidden behind the back
                return dict(fw=amp * sw, up=amp * .22 * abs(sw), turn=turn * sw * (.4 + .6 * G.side))
            return f
        nod = s.steady
        return dict(p=p, foot=foot, pel=(wx, s.bob * c), hips=s.hips, twist=s.twist * cos(TAU * p), lean=s.lean, tilt=-s.tilt * q * sin(TAU * p),
                    head=(-2.2 * cos(2 * TAU * (p - .08)) * G.side, -wx * nod, -s.bob * c * nod),
                    arm={'wpn': arm('wpn', s.wpn, s.wturn), 'off': arm('off', s.arm, 5), 'arm': arm('arm', s.arm, 0)}, node=s.loose(G, p))

    def loose(s, G, p):
        return {}

    def idle(s, G, b, g):
        q = lat(G)
        a, c = max(g, 0), max(-g, 0)
        r = s.quiet(G, b)
        for k, v in s.gesture(G, a, c, q).items():
            if k == 'arm':
                r['arm'] = {n: {m: r['arm'].get(n, {}).get(m, 0) + v.get(n, {}).get(m, 0) for m in ('fw', 'up', 'out', 'turn')} for n in set(v) | set(r['arm'])}
            elif k == 'node':
                r[k] = v
            elif isinstance(v, tuple):
                r[k] = tuple(np.add(r.get(k, (0,) * len(v)), v))
            else:
                r[k] = r.get(k, 0) + v
        return r

    def quiet(s, G, b):
        return dict(chest=s.ch * b, arm={'wpn': dict(up=.006 * b, out=.006 * b, turn=2.5 * b), 'off': dict(up=.005 * b, out=.008 * b), 'arm': {}}, head=(1.2 * b * G.side, 0, -.002 * b), node={})

    def gesture(s, G, a, c, q):
        return {}

    def guard(s, G, b):
        d = s.crouch * (.55 + .45 * b)
        return dict(pel=(0, d), lean=s.gl * (.7 + .3 * b), chest=.004 * b, head=(3 * G.side, 0, -d * .25),
                    arm={'wpn': dict(fw=.07 + .02 * b, up=.055 - .02 * b, turn=16 - 5 * b), 'off': dict(fw=.08 - .02 * b, up=.06 - .015 * b, out=.02), 'arm': dict(fw=.03, up=.02)},
                    foot=s.stance(G), node={})

    def stance(s, G):
        return lambda L, i: ((0, 0), 0)

    # fight: how far the shoulders coil, how deep the body goes after the blow
    coil, deep = .040, .055

    def tw(s, G, v):
        """shoulders turned over the hips: v > 0 takes the weapon side back"""
        A = next((A for A in G.arms if A['name'] == 'wpn'), None)
        return v * cos(TAU * A['ph']) if A else 0

    def prep(s, G, b):
        """guard -> wind up: weight on the back leg, the weapon side goes back"""
        r = s.guard(G, 1)
        r['pel'] = (0, s.crouch * (1 + .35 * b))
        r['lean'] = s.gl * (.5 - 1.1 * b)
        r['twist'] = s.tw(G, s.coil * (.5 + .5 * b))
        w = r['arm'].get('wpn')
        if w:
            r['arm']['wpn'] = dict(w, fw=w.get('fw', 0) * (.5 - .7 * b), up=w.get('up', 0) + .02 + .035 * b, turn=w.get('turn', 0) + 5 + 9 * b)
        return r

    def rec(s, G, b):
        """after the blow: deep over the front leg, the weapon low and late, then up into the guard"""
        r, e = s.guard(G, 1), (1 - b) ** 1.4
        r['pel'] = (0, r['pel'][1] + (s.deep - s.crouch) * e)
        r['lean'] = r['lean'] + .045 * e
        r['twist'] = s.tw(G, -s.coil * e)
        w = r['arm'].get('wpn')
        if w:
            r['arm']['wpn'] = dict(w, fw=w.get('fw', 0) + .05 * e, up=w.get('up', 0) - .06 * e, turn=w.get('turn', 0) * (1 - 1.5 * e))
        return r


def thump(p):
    """a heavy step: +1 the body is lowest. It drops fast just after a foot lands, stays down a moment and is pushed up slowly over the standing leg"""
    q = (2 * p) % 1
    k = [(0, .35), (.17, 1), (.34, .75), (.67, -1), (.84, -.75), (1, .35)]
    return float(np.interp(q, *zip(*k)))


class Orc(Biped):
    """broad and restless: rolls the shoulders, weighs the cleaver"""
    bob, roll, tilt, lean, twist, hips, arm, wpn = .014, .020, .050, .025, .034, .018, .13, .055

    coil, deep = .055, .060

    def gesture(s, G, a, c, q):
        return dict(pel=(.022 * q * a - .018 * q * c, .004 * (a + c)), tilt=-.05 * q * a + .035 * q * c, twist=.012 * a,
                    head=(-4 * a + 3 * c, -.022 * a + .022 * c, .004 * a),
                    arm={'wpn': dict(fw=.05 * a, up=.05 * a, turn=26 * a, out=.01 * c), 'off': dict(up=.045 * c, out=.03 * c, fw=.03 * c)})


class Skel(Biped):
    """no breath: the skull tips, the shield arm sags and is pulled up again; walks stiffly, with hardly a bend in the knee"""
    bob, roll, tilt, lean, twist, hips, arm, wpn, lag, heel, steady = .010, .012, .075, .005, .030, .022, .045, .07, .0, 10, 0

    def walk(s, G, p, step):
        r = Biped.walk(s, G, p, step)
        return s.shield(G, r)

    def shield(s, G, r):
        """seen from the side or from behind, the shield covers the arm that holds it: it stays close to the body"""
        if G.r >= 2:
            q = r['arm']['off']
            q = q(next(A for A in G.arms if A['name'] == 'off')) if callable(q) else q
            w = r['arm']['wpn']
            w = w(next(A for A in G.arms if A['name'] == 'wpn')) if callable(w) else w
            if G.r < 4:
                r['arm']['wpn'] = {k: v * ((.65, .35)[G.r - 2] if k != 'turn' else .8) for k, v in w.items()}
            r['arm']['off'] = {k: v * (.3 if k != 'turn' else 1) for k, v in q.items()}
        return r

    def idle(s, G, b, g):
        return s.shield(G, Biped.idle(s, G, b, g))

    def quiet(s, G, b):
        z = 2 * b - 1
        return dict(head=(2.5 * z, .006 * z, 0), tilt=.018 * z, arm={'wpn': dict(turn=3.5 * z, fw=.008 * z), 'off': dict(up=-.020 * b, turn=-2 * z), 'arm': dict(fw=.012 * z)}, node={})

    def gesture(s, G, a, c, q):
        return dict(head=(11 * a - 9 * c, .02 * a - .02 * c, .006 * (a + c)), tilt=.03 * a, arm={'off': dict(up=.080 * a, fw=.05 * a), 'wpn': dict(up=.03 * c, fw=.03 * c, turn=17 * c)})

    def guard(s, G, b):
        r = Biped.guard(s, G, b)
        r['chest'] = 0
        r['head'] = (-3 + 5 * b, 0, .004)
        r['arm']['off'] = dict(fw=.10, up=.10 - .02 * b)
        r['arm']['wpn'] = dict(fw=.03 + .03 * b, up=.05, turn=22 - 6 * b)
        return s.shield(G, r)


    def hit(s, G, i):
        """the shield goes up in front of the skull and takes it: the arm gives, the bones rattle after it"""
        e, z = (1, .8, .4, .12)[i], (1, -.7, .4, -.1)[i]
        g = s.guard(G, 1)
        f = 1 if G.r < 2 else .55
        return dict(pel=(-.012 * G.ux * e, .020 + .030 * e), lean=-.055 * e, twist=-s.tw(G, .030 * e), tilt=.030 * z, head=(-9 * z * (.4 + .6 * G.side), -G.f[0] / 45 * .4 * e, .012 * e), chest=0, foot=s.stance(G), node={},
                    arm={'off': dict(up=(.085 + .02 * e) * f, fw=(.10 - .06 * e) * f, turn=-9 * e, out=.03 * e * f), 'wpn': dict(up=.03 + .03 * e, fw=.02 - .05 * e, turn=16 + 12 * z), 'arm': {}})


class Goblin(Biped):
    """stoops and is never quite still: peers to both sides, short quick steps"""
    bob, roll, tilt, lean, twist, hips, arm, wpn, heel, steady = .020, .016, .060, .050, .030, .015, .09, .07, 30, .7
    ch, crouch, gl = .008, .045, .045

    def loose(s, G, p):
        return {'cape': (.018 * sin(2 * TAU * (p - .1)) + .02 * G.side, -.010 * cos(2 * TAU * (p - .15)))}

    def quiet(s, G, b):
        r = Biped.quiet(s, G, b)
        r['lean'] = .012 * b
        r['arm']['wpn']['turn'] = 6 * b
        r['node'] = {'cape': (.008 * b, -.006 * b)}
        return r

    def gesture(s, G, a, c, q):
        return dict(head=(5 * a - 5 * c, -.050 * a + .050 * c, .010 * (a + c)), pel=(-.012 * a + .012 * c, .008 * (a + c)), lean=.03 * (a + c), tilt=.04 * a - .04 * c,
                    arm={'wpn': dict(up=.05 * a, turn=20 * a - 6 * c), 'off': dict(up=.06 * c, fw=.03 * c)})


class Golem(Biped):
    """stone does not breathe: the arms settle in their joints and the weight goes from one leg to the other"""
    bob, roll, tilt, lean, twist, hips, arm, wpn, lag, heel, wturn, steady = .017, .040, .075, .015, .030, .012, .075, .075, .09, 7, 0, .15
    lift, crouch, gl = .075, .028, .03

    def quiet(s, G, b):
        return dict(chest=0, arm={'wpn': dict(up=-.010 * b), 'off': dict(up=-.010 * (1 - b))}, tilt=.010 * (2 * b - 1), head=(0, 0, 0), node={})

    def gesture(s, G, a, c, q):
        return dict(pel=(.042 * q * a - .020 * q * c, .012 * a), tilt=-.085 * q * a + .03 * q * c, head=(-5 * a + 9 * c * G.side, -.016 * a + .028 * c * (1 - G.side), 0),
                    arm={'off': dict(up=.10 * c, fw=.09 * c), 'wpn': dict(up=.03 * a, fw=.06 * a)})

    def guard(s, G, b):
        r = Biped.guard(s, G, b)
        r['chest'] = 0
        r['head'] = (0, 0, 0)
        r['arm'] = {'wpn': dict(fw=.08, up=.075 - .025 * b), 'off': dict(fw=.07, up=.055 + .02 * b)}
        return r


    coil, deep = .045, .060

    def walk(s, G, p, step):
        r = Biped.walk(s, G, p, step)
        h, late = thump(p), thump(p - .06)
        r['pel'] = (r['pel'][0], .026 * h if h > 0 else .010 * h)       # up only as far as the hips stay seated on the legs
        r['lean'] = s.lean + .012 * max(0, late)
        r['head'] = (2.5 * late * G.side, 0, .010 * late)          # the head block and the shoulders settle a moment after the hips
        o = dict(r['arm'])
        for n in ('wpn', 'off'):
            k = .35 if G.r == 3 and n == 'wpn' else 1                 # seen from behind, the far arm is mostly hidden
            r['arm'][n] = lambda A, g=o[n], k=k: (lambda v: dict(v, fw=k * v['fw'], up=k * v['up'] - .016 * late))(g(A))
        return r

    def rec(s, G, b):
        r = Biped.rec(s, G, b)
        r['lean'] = s.gl + .012 * (1 - b)             # the blocks of the belly would come apart further over
        return r

    def hit(s, G, i):
        """stone does not give: the blow turns the upper block on the hips, it grinds and falls back into its seat"""
        e, z = (1, .85, .45, .12)[i], (1, .5, -.25, .1)[i]
        return dict(pel=(-.010 * G.ux * e, .020 + .012 * e), lean=-.030 * e, twist=s.tw(G, .050 * z * (.5 if G.r == 3 else 1)), tilt=.045 * z * (.4 if G.r == 3 else 1), head=(-3 * e * G.side, .018 * z, .010 * e), chest=0, foot=s.stance(G), node={},
                    arm={'wpn': dict(fw=.02 - .05 * e, up=.03 + .02 * e), 'off': dict(fw=.05 * e, up=.04 - .05 * e)})


class Ogre(Biped):
    """heavy: the belly follows late, one leg carries, the club drags behind the arm"""
    bob, roll, tilt, lean, twist, hips, arm, wpn, lag, heel, wturn, steady = .018, .034, .060, .018, .026, .014, .10, .035, .06, 18, -7, .3
    ch, crouch, gl = .013, .030, .03

    def loose(s, G, p):
        return {'belly': (.010 * sin(TAU * (p - .14)), .012 * cos(2 * TAU * (p - .12)))}

    def quiet(s, G, b):
        r = Biped.quiet(s, G, b)
        r['node'] = {'belly': (-.004 * b * G.side, -.008 * b)}
        r['arm']['wpn']['turn'] = -1.5 * b
        return r

    def gesture(s, G, a, c, q):
        return dict(pel=(.034 * q * a, .008 * a), tilt=-.050 * q * a + .02 * q * c, twist=.01 * c, head=(-4 * a + 5 * c, -.016 * a + .012 * c, .004 * a),
                    arm={'wpn': dict(up=.060 * c, fw=.035 * c, turn=13 * c - 3 * a), 'off': dict(out=.012 * a, up=.012 * a)})


    coil, deep = .050, .065

    def near(s, G, r):
        """from the side the belly hides the fist: the club stays by it"""
        if G.r == 2:
            w = r['arm']['wpn']
            r['arm']['wpn'] = dict(w, fw=.25 * w.get('fw', 0), up=.5 * w.get('up', 0))
        return r

    def guard(s, G, b):
        return s.near(G, Biped.guard(s, G, b))

    def rec(s, G, b):
        r = Biped.rec(s, G, b)
        if G.r == 2:
            r['arm']['wpn']['fw'] = .02
            r['arm']['wpn']['up'] = max(0, r['arm']['wpn']['up'])
        return r

    def walk(s, G, p, step):
        r = Biped.walk(s, G, p, step)
        h, late, z = thump(p), thump(p - .08), sin(TAU * (p + .02))
        r['pel'] = (s.roll * 1.15 * lat(G) * z, .025 * h)
        r['lean'] = s.lean + .010 * max(0, late)
        r['head'] = (-2.5 * late * G.side, -.010 * lat(G) * z, .012 * late)
        r['node'] = {'belly': (.014 * sin(TAU * (p - .14)), .022 * late)}      # the belly lands after the foot
        return r

    def hit(s, G, i):
        """too heavy to fly: the belly takes it and swings, a shoulder goes back, the club drags after the arm"""
        e, z = (1, .8, .4, .1)[i], (1, -.7, .4, -.1)[i]
        return dict(pel=(-.016 * G.ux * e, .012 + .026 * e), lean=-.075 * e, twist=s.tw(G, .050 * e), tilt=.030 * e, chest=0, foot=s.stance(G),
                    head=(12 * e * (.3 + .7 * G.side), -G.f[0] / 90 * .5 * e, -.006 * e), node={'belly': (-.018 * z * G.ux, .024 * z)},
                    arm={'wpn': dict(fw=-.04 * e, up=.035 * e, out=.03 * e, turn=-12 * z), 'off': dict(fw=.05 * e, up=.09 * e, out=.02 * e)})


class Mushroom(Biped):
    """the cap is heavy for the little body: it tips a moment after every movement"""
    bob, roll, tilt, lean, twist, hips, heel = .020, .035, .05, .02, 0, 0, 8

    def walk(s, G, p, step):
        r = Biped.walk(s, G, p, step)
        z = sin(TAU * (p - .12))
        r['head'] = (7 * z, -.010 * z, .018 * cos(2 * TAU * (p - .12)))
        r['node'] = {'hand': [(0, .03 * z), (0, -.03 * z)]}
        return r

    def quiet(s, G, b):
        return dict(chest=.006 * b, head=(2.0 * (2 * b - 1), .004 * b, -.014 * b), node={'hand': [(-.012 * b, -.02 * b), (.012 * b, -.02 * b)]}, arm={})

    def gesture(s, G, a, c, q):
        return dict(head=(9 * a - 9 * c, -.03 * a + .03 * c, .012 * (a + c)), pel=(.02 * a - .02 * c, .006 * (a + c)))

    def guard(s, G, b):
        return dict(pel=(0, .03 * b + .01), head=(5 * G.side - 4 * b, 0, .02 * b), node={'hand': [(-.02, -.05 + .02 * b), (.02, -.05 + .02 * b)]}, arm={}, foot=s.stance(G))


class Wolf(Biped):
    """four legs, one after another; the head swings down as a forepaw lands, the tail balances"""

    def walk(s, G, p, step):
        W, H = G.R['walk'], G.H

        def foot(L, i):
            e, up, turn = step(p + L['ph'], W['duty'])
            d = G.tv * W['A'] * e
            return (d[0], d[1] - up * W['lift'] * H), turn * 24
        c = cos(2 * TAU * (p - .06))
        z = sin(TAU * p)
        return dict(p=p, foot=foot, pel=(.012 * z * (1 - G.side), .012 * c), hips=.015, tilt=.03 * z * (1 - G.side), lean=0,
                    head=(-4.5 * c * (.4 + .6 * G.side), -.012 * z * (1 - G.side), .022 * c), arm={'tail': lambda A: dict(up=.03 * cos(2 * TAU * (p - .2)), out=.045 * sin(TAU * (p - .15)))},
                    node={'ear': [(.006 * c, .012 * c)] * 2, 'rib': (0, .008 * c)})

    def quiet(s, G, b):
        return dict(head=(2.2 * b, 0, -.012 * b), node={'rib': (0, -.014 * b), 'ear': [(0, 0), (0, 0)]}, arm={'tail': dict(up=.012 * b, out=.02 * (2 * b - 1))})

    def gesture(s, G, a, c, q):
        # a: lifts the head and pricks an ear; c: sniffs the ground, the tail sweeps round
        return dict(head=(9 * a - 10 * c, -.012 * a + .012 * c, -.045 * a + .060 * c), node={'rib': (0, -.004), 'ear': [(-.012 * a, -.020 * a + .02 * c), (.014 * a, .022 * a)]},
                    arm={'tail': dict(up=.07 * a - .02 * c, out=.05 * a - .11 * c)}, pel=(0, .010 * c))

    def guard(s, G, b):
        d = .030 + .028 * b
        return dict(pel=(0, d), lean=-.01, head=(-6 - 2 * b, -.012 * G.side, .030), node={'ear': [(.02, .03), (.02, .03)], 'rib': (0, -.01 * b)}, arm={'tail': dict(up=.05 + .02 * b, out=-.02)}, foot=s.stance(G))


class Spider(Biped):
    """legs move one by one: each lifts at the knee, reaches and is set down before its neighbour goes"""

    def walk(s, G, p, step):
        W, H = G.R['walk'], G.H

        def foot(L, i):
            # neighbours go in turn, and a wave runs from the last leg to the first
            e, up, _ = step(p + L['ph'] + .055 * (i % 3), W['duty'])
            return G.tv * W['A'] * e, up * W['lift']
        c = cos(2 * TAU * p)
        return dict(foot=foot, pel=(.010 * sin(TAU * p), .014 * c), node={'belly': (.010 * sin(TAU * (p - .1)), .022 * cos(2 * TAU * (p - .12)))})

    def fr(s, G):
        """the two foremost legs"""
        f = G.f / np.hypot(*G.f)
        o = sorted(range(len(G.legs)), key=lambda i: -(G.legs[i]['j'][2] @ f))
        return o[0], o[1]

    def quiet(s, G, b):
        i, j = s.fr(G)
        # one foreleg feels the ground, then the other; the abdomen pulses
        return dict(node={'belly': (0, -.030 * b), 'head': (0, .012 * b)}, foot=lambda L, k: ((0, 0), .05 * max(0, 1 - abs(b - .35) / .3) if k == i else .05 * max(0, 1 - abs(b - .8) / .25) if k == j else 0))

    def idle(s, G, b, g):
        r = s.quiet(G, b)
        if g:
            i, j = s.fr(G)
            a, c = max(g, 0), max(-g, 0)
            f = G.f * G.H
            r['foot'] = lambda L, k: (f * .07 * (a if k == i else c), (.15 if k == i else .10) * (a if k == i else c)) if k in (i, j) else ((0, 0), 0)
            r['node'] = {'belly': (.012 * (a - c), .02 * (a + c)), 'head': (0, -.03 * (a + c))}
        return r

    def guard(s, G, b):
        i, j = s.fr(G)
        f = G.f * G.H
        return dict(pel=(0, .02 * b), node={'belly': (0, -.05 + .03 * b), 'head': (0, -.02)}, foot=lambda L, k: (f * .06, .15 - .06 * b) if k == i else (f * .05, .06 + .06 * b) if k == j else ((0, 0), 0))


POSES = {'orc': Orc(), 'skel': Skel(), 'goblin': Goblin(), 'sgolem': Golem(), 'ogre': Ogre(), 'mushr': Mushroom(), 'gwolf': Wolf(), 'spider': Spider()}
