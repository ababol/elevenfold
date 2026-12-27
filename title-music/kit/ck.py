"""Cast kit: everything that makes Arnaud's chosen Sella (a/04, "Comet Scarf") look the way she does, as reusable pieces.
Game space: metres, x = THEIR left (+), y up, z forward, soles at y = 0. Same joints as Sella (kit.Rig), so the game's moves fit.
Heads are drawn in PORTRAIT units: origin at the chin, 420 units = the height of the head without hair (0.46 m), x their left, y up, z forward."""
import bpy, sys, os, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from kit import *
import kit as _kit
from math import sin, cos, pi
def _out(f):  # kit's block() and torus() are built inside out: turn their faces outwards (else their line and soft shade are wrong)
    def g(*a, **k): t = f(*a, **k); t.f = t.f[:, ::-1]; return t
    g.__name__ = f.__name__; return g
block, torus = _out(_kit.block), _out(_kit.torus)
Y, H = 1.196, .46
K = H / 420
origin = A(0, Y, 0)
SKREF = '#e9ac83'
SKINS = dict(tan='#e9ac83', light='#f3c4a0', olive='#d39a6a', brown='#a96a45', deep='#774630')
# Colours. TEAL scarf, CORAL ring and ivory + teal as the main pair belong to Sella alone.
IVORY, CREAM, NAVY, DARK, GOLD, WOOD, STEEL, SOLE = '#ead7c2', '#f2dcc2', '#37364e', '#28263a', '#e09d37', '#80533d', '#aab7c4', '#1f1f30'
JOB = dict(wanderer='#8f8782', villager='#c98f3c', builder='#c4702e', farmer='#4b83a6', archer='#6d5594', knight='#a63f3c', mender='#3f7f6c')  # the colours of the hiring banners
def hx(c): return '#%02x%02x%02x' % tuple(int(round(float(np.clip(v, 0, 1)) * 255)) for v in c)
def mix(a, b, t): return hx(lerp(srgb(a), srgb(b), t))
def unit(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-10)
def portrait(p): return origin + K * np.array(p, float)

# ------------------------------------------------------------------ plain solids, flat facets
def form(rings, col, n=16, sq=.9, mat='cloth', edge=None):
    """stack of outlines, bottom to top: (y, half width, half depth, z, x, tilt). Few outlines + small n + edge=25..40 = big flat planes"""
    p = grid([ring(y, w, d, n, z, x, sq, tilt) for y, w, d, z, x, tilt in [(*r, *[0] * (6 - len(r))) for r in rings]], col, mat, True, True)
    return p.edges(edge) if edge else p
def band(y0, y1, w, d, col, x=0, z=0, mat='cloth', n=16, edge=35, t=.005):
    """a flat hoop with a small bevel (cuff, belt, ring)"""
    return form([(y0, w - t, d - t, z, x), (y0 + t, w, d, z, x), (y1 - t, w, d, z, x), (y1, w - t, d - t, z, x)], col, n, .86, mat, edge)
def box(size, col, at=(0, 0, 0), bevel=.006, mat='cloth', taper=1.):
    """a bevelled box; size = width, height, depth"""
    return block(size, bevel, col, mat, at, taper).edges(30)
def star(place, step=.024, col=IVORY):
    """Our side's sign: four squares around an empty one. place(u, v) gives the point on the cloth for u, v in metres (put it ~2 mm outside the cloth). Returns parts without a joint."""
    return [grid([[place((du + x) * step, (dv + y) * step) for x in np.linspace(-.5, .5, 4)] for y in np.linspace(-.5, .5, 4)], col, 'line') for du, dv in [(1, 0), (-1, 0), (0, 1), (0, -1)]]

# ------------------------------------------------------------------ hair: long bevelled locks, as on Sella
_cross = np.array([(1, 0), (.82, .62), (.36, .98), (-.32, 1), (-.83, .56), (-1, 0), (-.8, -.6), (0, -.8), (.76, -.58)])
def lock_(guide, tone, root=None, depth=.57, front=False, tip=None, steps=None, sway=None, joint='head', y0=1.393, y1=1.204, shade=True):
    """one lock. guide: [(x, y, z, half width), ...] from root to tip in PORTRAIT units (last width 1 or 2 = pointed, 15+ = blunt).
    front=True for locks lying over the forehead. sway='waveL' lets the lower end swing (the name must be in the person's sway list)."""
    q = curve(guide, steps or 2 * len(guide) - 1); xyz = q[:, :3]; t = unit(np.gradient(xyz, axis=0)); out = xyz - A(0, 210, -10); out[:, 1] = np.maximum(out[:, 1], -45)
    if front: out = out * A(.35, .5, 1) + A(0, 0, 85)
    s = unit(np.cross(out, t)); u = np.cross(t, s)
    part = grid([portrait(p + max(1, r) * (_cross[:, 0, None] * l + depth * _cross[:, 1, None] * v)) for (x, y, z, r), p, l, v in zip(q, xyz, s, u)], tone, 'hair', True, True)
    k = np.r_[np.repeat(np.linspace(0, 1, len(q)), len(_cross)), 0, 1]
    if root: part.paint(root, sm(.40, .044, k))
    part.paint(tip or mix(tone, '#ffffff', .35), sm(.76, 1, k) * .33)
    if shade: part.c *= np.r_[np.tile([.53, .81, .98, .91, .72, .48, .41, .38, .43], len(q)), .7, 1.][:, None]
    norm = part.normals(); f = part.f.ravel(); part = part.on('head').edges(1).split(); part.n = unit(.77 * part.n + .23 * norm[f]); part.c *= .86
    part.c *= 1 - .14 * sm(60, 185, part.v[:, 2:3] / K) * sm(222, 350, (part.v[:, 1:2] - Y) / K)
    return part.sway(sway, joint, y0, y1) if sway else part.on(joint)
EDGE = ([0, .43, .75, 1, 1.29, 1.58, 2, pi], [315, 313, 285, 234, 157, 83, 13, -1])   # hairline of Sella: angle from the front, height
def cap_hair(root, edge=EDGE, size=1., lighter='#af8f78'):
    """the layer under the locks: a close cap that follows the hairline, so no skin ever shows between locks. edge = (angles 0 front..pi back, heights in portrait units)"""
    a = np.linspace(-pi, pi, 48, endpoint=False); rows = []
    for t in np.linspace(0, 1, 12):
        y = lerp(np.interp(abs(a), *edge), 432, t); r = np.sqrt(1 - np.maximum((y - 224) / 209, 0) ** 2) * (1 - .18 * sm(96, -10, y)) * size; rows.append(portrait(np.c_[173 * r * np.sin(a), y, 201 * r * np.cos(a) - 5]))
    return grid(rows, root, 'hair', True, True).on('head')

# ------------------------------------------------------------------ the person
class Person:
    """p = Person('w' or 'm', skin='tan', sway={...}); p.add(part, ...); p.save(path)"""
    def __init__(p, build='w', skin='tan', sway=None):
        p.m = build == 'm'; p.skin = SKINS.get(skin, skin); p.P = []; b = p.b = dict(sh=.158, tw=1.10, td=1.06, neck=1.2, arm=1.1) if p.m else dict(sh=.144, tw=1., td=1., neck=1., arm=1.)
        p.R = Rig(hip=.748, chest=.872, neck=1.198, shoulder=b['sh'], shoulder_y=1.061, elbow_y=.848, wrist_y=.682, knee_y=.37, leg=.107, arm_out=.04, coat=(.07, .826, 0),
                  sway={'waveL': ('head', .17, 1.43, 0), 'waveR': ('head', -.17, 1.43, 0), **(sway or {})}); p.look = {}
    def add(p, *parts):
        for q in parts: p.add(*q) if isinstance(q, (list, tuple)) else p.P.append(q)
        return p
    def tone(p, c):  # a colour drawn for Sella's skin, moved to this skin
        return hx(srgb(c) * srgb(p.skin) / srgb(SKREF))
    # ---- head
    def head(p, eyes='#165456', lashes=None, brow='#412b28', brow_h=1., brow_tilt=0, brow_y=0, lid=0., mouth='#994634', lip='#da775c', smile=0., freckles=False, mole=False, age=0., jaw=None, chin=1., nose=1., blush=.32, beard=None):
        """Sella's faceted head with other features. eyes: iris colour. lashes: default women yes, men a plain lid. brow_h thickness, brow_tilt + = worried outwards down / - = stern (units), lid 0..1 = lowered lids,
        smile units the corners rise, age 0..1 folds, jaw = width of the jaw (women 1, men 1.13), nose = size, beard = (colour, height in units) painted shadow of a short beard."""
        jaw = jaw or (1.13 if p.m else 1.); lashes = not p.m if lashes is None else lashes; SK = p.skin
        prof = [(0, 25, 144, 116, .85), (6, 43, 153, 85, .78), (19, 65, 161, 39, .75), (43, 99, 167, -18, .70), (72, 116, 170, -60, .67), (106, 130, 174, -105, .66), (142, 141, 177, -142, .66), (169, 146, 178, -160, .65), (200, 150, 179, -175, .64), (227, 154, 180, -184, .67), (273, 158, 174, -184, .76), (319, 154, 155, -170, .85), (363, 131, 123, -139, .95), (400, 88, 77, -94, 1), (417, 36, 26, -47, 1), (420, 4, -6, -14, 1)]
        prof = [(y, w * lerp(jaw * (chin if y < 50 else 1), 1, float(sm(40, 175, y))), f + (6 * (p.m) * float(sm(60, 5, y))), b, e) for y, w, f, b, e in prof]; rows = []; ang = np.linspace(0, 2 * pi, 80, endpoint=False)
        for y, w, f, b, e in curve(prof, 46):
            c = np.cos(ang); x = w * np.sin(ang); z = (f + b) / 2 + (f - b) / 2 * np.sign(c) * abs(c) ** np.where(c > 0, e, 1.)
            g = lambda a, h, r, d: np.exp(-((abs(x) - a) / r) ** 2 - ((y - h) / d) ** 2) * sm(.1, .6, c)
            z = z + 5 * g(87, 127, 45, 35) + 5 * g(62, 216, 49, 15) - 8 * g(69, 174, 47, 24) + 4 * g(67, 169, 33, 16) + 2 * g(64, 192, 37, 5) + nose * (12 * g(0, 149, 15, 51) + 19 * g(0, 110, 17, 14) + 6 * g(13, 105, 9, 7)) + 4 * g(0, 69, 33, 8) + 4 * g(0, 59, 26, 6) - 2 * g(0, 46, 24, 7) + 3 * g(0, 27, 34, 18) + (4 * g(60, 214, 40, 10) if p.m else 0)
            rows.append(portrait(np.c_[x, y + 0 * x, z]))
        hd = grid(rows, SK, 'face', True, True).on('head'); hd.uv = face_uv(hd.v, Y, H, 160 * K); hd.uv[hd.v[:, 2] < .035, 0] = .01
        n = hd.normals(); x, y, z = ((hd.v - origin) / K).T; eye = sm(89, 138, y) * sm(244, 216, y) * sm(130, 100, abs(x)) * sm(70, 120, z); n[:] = lerp(n, A(0, 0, 1), eye[:, None] * .88); n /= np.linalg.norm(n, axis=1)[:, None] + 1e-10
        hd.glow = .42 * eye * sm(39, 53, abs(x)) * sm(94, 81, abs(x)) * sm(137, 149, y) * sm(199, 186, y); hd.paint(p.tone('#9e5745'), np.clip(.58 * sm(103, 154, abs(x)) + .61 * sm(244, 315, y) + .15 * sm(63, 0, y), 0, 1)); p.add(hd)
        def draw(blink):
            f = Face(SK, 768); T = p.tone; poly = lambda pts, c, a=1, s=1: f.fill([(x / 160, y / 420) for x, y in pts], c, a, False, s); rect = lambda x, y, w, h, c, a=1: poly([(x, y), (x + w, y), (x + w, y + h), (x, y + h)], c, a); L = -14 * lid
            if beard: poly([(-150, beard[1] + 34), (-112, beard[1] + 6), (-52, beard[1] - 4), (-44, 84), (44, 84), (52, beard[1] - 4), (112, beard[1] + 6), (150, beard[1] + 34), (150, -10), (-150, -10)], beard[0], .8, 2)
            for q in (1, -1):
                shape = lambda pts, *a: poly([(q * x, y) for x, y in pts], *a)
                f.spot(q * .57, .284, .39, .115, T('#ed795e'), blush); f.spot(q * .43, .46, .39, .095, T('#964536'), .25)
                by = brow_y + L * .3; h = 20 * brow_h; shape([(29, 229 - h + by - brow_tilt * -1 * .5), (28, 229 + by + brow_tilt * .5), (96, 231 + by - brow_tilt * .3), (116, 218 + by - brow_tilt), (117, 218 - 5 * brow_h + by - brow_tilt), (90, 231 - h + by - brow_tilt * .3)], brow)
                shape([(34, 201 + L * .3), (34, 205 + L * .3), (94, 213 + L * .3), (110, 211 + L * .3)], T('#af674c'), .26)
                if age: shape([(100, 150), (128, 138), (127, 134), (99, 146)], T('#9a5a44'), .55 * age); shape([(44, 118), (64, 72), (59, 70), (39, 116)], T('#9a5a44'), .5 * age); shape([(44, 136), (96, 138), (92, 133), (46, 131)], T('#9a5a44'), .4 * age)
                if blink: shape([(29, 164), (47, 157), (92, 157), (113, 167), (103, 153), (88, 149), (47, 150)], '#402a26'); continue
                shape([(39, 147), (39, 177), (47, 190), (103, 190), (103, 154), (90, 146)], '#e6dccd')
                dark, light = mix(eyes, '#0a1420', .38), mix(eyes, '#ffffff', .10); rect(q * 67 - 19, 146, 38, 43, dark); rect(q * 67 - 17, 146, 34, 27, eyes); rect(q * 67 - 12, 146, 24, 13, light); rect(q * 67 - 8, 161, 16, 28, mix(eyes, '#0a0c18', .74)); rect(q * 67 - 4, 161, 12, 10, mix(eyes, '#0a0c18', .55)); rect(q * 67 - 9, 173 + L, 10, 10, '#cadbd4')
                if L: shape([(30, 186 + L), (30, 203), (104, 203), (112, 196 + L)], T('#d8936c'))
                if lashes: shape([(31, 176 + L), (32, 187 + L), (43, 196 + L), (99, 199 + L), (101, 196 + L), (117, 196 + L), (113, 181 + L), (103, 174 + L), (102, 187 + L), (46, 186 + L)], '#332224')
                else: shape([(33, 180 + L), (34, 188 + L), (44, 195 + L), (100, 196 + L), (107, 186 + L), (104, 178 + L), (101, 187 + L), (46, 187 + L)], '#3a2826')
                shape([(37, 199 + L * .5), (46, 202 + L * .5), (100, 205 + L * .5), (93, 203 + L * .5)], T('#c27a5b')); shape([(42, 144), (90, 144), (101, 151), (91, 146)], T('#aa624d'), .6)
            if freckles:
                for x, y, r in [(-74, 124, 3.8), (-58, 110, 2.6), (-39, 124, 3.2), (-22, 132, 2.8), (11, 133, 2.6), (24, 128, 3.2), (44, 125, 3.4), (60, 110, 3.6), (81, 125, 4)]: rect(x - r, y - r, 2 * r, 2 * r, T('#a24e35'), .34)
            if mole: rect(mole[0] - 5, mole[1] - 5, 10, 10, '#3c2826')
            w = 1 + .25 * (nose - 1); poly([(-15 * w, 109), (14 * w, 109), (13 * w, 98), (-12 * w, 98)], T('#ae5638'), .52); poly([(-12, 109), (0, 113), (13, 109)], T('#ffd39e'), .7); [rect(q * 9 - 2, 99, 5, 4, T('#a65036'), .68) for q in (-1, 1)]
            e = smile; poly([(-36, 60 + e), (-36, 66 + e), (-17, 68), (17, 68), (36, 66 + e), (36, 60 + e), (17, 62 - e * .3), (-17, 62 - e * .3)] if e else [(-36, 60), (-36, 66), (-17, 68), (17, 68), (36, 66), (36, 60)], T(mouth)); poly([(-31, 59 + e * .6), (30, 59 + e * .6), (17, 52 - e * .2), (-15, 52 - e * .2)], T(lip), .55 if not p.m else .3); rect(-12, 43, 24, 4, T('#b56046'), .3); return f
        p.face, p.blink = draw(False), draw(True)
        for q in (-1, 1): p.add(ball(portrait([q * 145, 135, 13]), A(22, 39, 19) * K, SK, 'skin', 10, 7).on('head'), ball(portrait([q * 154, 137, 23]), A(11, 24, 10) * K, p.tone('#c47955'), 'skin', 8, 5).on('head'))
        k = p.b['neck']; p.add(loft([(1.073, .086 * k, .07 * k), (1.19, .058 * k, .06 * k), (1.29, .073 * k, .07 * k)], SK, 'skin', 14, 2).on('chest')); return p
    # ---- body, all in big facets
    def torso(p, col, belt=None, neck_y=1.113):
        """upper body from the waist (.80) to the neck"""
        w, d = p.b['tw'], p.b['td']; hip = .97 if p.m else 1.; p.add(form([(.799, .107 * hip * w, .081 * d), (.839, .105 * w, .087 * d), (.878, .106 * w, .085 * d), (.938, .127 * w, .106 * d, .005), (.983, .139 * w, .118 * d if not p.m else .121, .007), (1.025, .15 * w, .106 * d, .005), (1.067, .169 * w, .087 * d), (1.097, .136 * w, .075 * d), (neck_y, .079 * w, .062 * d)], col, 20, edge=24).trunk(p.R))
        if belt: p.add(band(.834, .884, .125 * w, .103 * d, belt, n=20).trunk(p.R))
        return p
    def seat(p, col): return p.add(form([(.68, .126, .069), (.719, .138, .074), (.791, .11 * p.b['tw'], .07 * p.b['td']), (.825, .1 * p.b['tw'], .07)], col, 14, edge=30).on('hips'))
    def pants(p, col, shape='baggy', dark=None):
        """shape 'baggy' = Sella's; 'straight'; 'short' ends under the knee (then give skin or wraps below)"""
        p.seat(col); y0 = .30 if shape == 'short' else .168
        for q, k in ((1, 'L'), (-1, 'R')):
            x = .107 * q; r = {'baggy': [(.168, .054, .06, 0, x), (.243, .065, .072, 0, x), (.27, .071, .077, 0, x), (.31, .087, .089, 0, x), (.37, .118, .11, .003, x), (.434, .107, .101, .006, x), (.583, .088, .084, .004, x * .95)], 'straight': [(.168, .066, .070, 0, x), (.27, .072, .078, 0, x), (.37, .080, .086, .003, x), (.46, .086, .088, .005, x), (.583, .087, .084, .004, x * .95)], 'short': [(.262, .060, .064, 0, x), (.285, .098, .098, 0, x), (.37, .112, .106, .003, x), (.45, .103, .098, .006, x), (.583, .088, .084, .004, x * .95)]}[shape]
            t = form(r + [(.686, .071, .069, 0, x * .83), (.763, .047, .05, 0, x * .65)], col, 10, .79, edge=28)
            if shape == 'baggy': xx, y, z = t.v.T; t.v[:, 2] += .008 * np.sin(5 * np.arctan2(xx - x, z) + .4) * sm(.46, .29, y)
            p.add(t.fade(dark or mix(col, '#1a1626', .4), .36, .25).chain(p.R, 'leg' + k, 'shin' + k, soft=.087))
        return p
    def shins(p, col, mat='skin'):
        """bare or wrapped lower legs, for short trousers"""
        for q, k in ((1, 'L'), (-1, 'R')): p.add(form([(.10, .046, .050, 0, .107 * q), (.20, .058, .062, -.004, .107 * q), (.31, .058, .062, 0, .107 * q)], col, 10, .85, mat, 30).on('shin' + k))
        return p
    def boots(p, col, cuff=None, sole=SOLE, tall=.187, cuff_y=(.149, .224), size=1.):
        for q, k in ((1, 'L'), (-1, 'R')):
            b = [form([(.023, .071, .114, .034), (.055, .07, .111, .035), (.072, .066, .102, .03), (.099, .062, .078, .012), (.136, .06, .065), (tall, .065, .065)], col, 12, .63, 'leather', 42), band(0, .037, .078, .123, sole, z=.034, mat='leather', n=12)]
            if cuff: b.append(band(*cuff_y, .085, .084, cuff, n=12))
            p.add(*[s.scale((size, 1, size)).turn('y', q * 9).move(.107 * q, 0, 0).on('shin' + k) for s in b])
        return p
    def sleeves(p, col, cuff=None, length='elbow', lining='#916c58', puff=1.):
        """'elbow' = Sella's wide sleeve with a turned cuff; 'long' reaches the wrist and bends; 'cap' only covers the shoulder"""
        for q, k in ((1, 'L'), (-1, 'R')):
            s = p.b['arm'] * puff; put = lambda t, j: t.turn('z', q * 11).move(q * p.b['sh'], 1.061, 0).on(j)
            if length == 'elbow':
                p.add(put(form([(-.226, .075 * s, .078 * s), (-.176, .071 * s, .074 * s), (-.136, .068 * s, .071 * s), (-.055, .066 * s, .07 * s), (0, .065 * s, .066 * s), (.035, .05 * s, .052 * s), (.056, .021, .022)], col, 12, .91, edge=36), 'arm' + k), put(form([(-.226, .044, .045), (-.239, .059 * s, .059 * s), (-.242, .077 * s, .079 * s), (-.236, .079 * s, .081 * s)], lining, 12, .91, edge=36), 'arm' + k))
                p.add(put(form([(-.243, .076 * s, .079 * s), (-.236, .085 * s, .086 * s), (-.179, .083 * s, .086 * s), (-.173, .078 * s, .079 * s)], cuff or mix(col, '#ffffff', .18), 12, .91, edge=36), 'arm' + k))
            elif length == 'cap': p.add(put(form([(-.112, .070 * s, .073 * s), (-.10, .076 * s, .079 * s), (-.05, .072 * s, .075 * s), (0, .066 * s, .068 * s), (.035, .05 * s, .052 * s), (.056, .021, .022)], col, 12, .91, edge=36), 'arm' + k))
            else:
                X = q * (p.b['sh'] + .04); p.add(put(form([(-.225, .058 * s, .061 * s), (-.12, .064 * s, .067 * s), (0, .065 * s, .066 * s), (.035, .05 * s, .052 * s), (.056, .021, .022)], col, 12, .91, edge=36), 'arm' + k), ball((X * .995, .85, 0), (.060 * s, .055, .062 * s), col, 'cloth', 10, 6).edges(36).on('arm' + k), form([(.700, .058 * s, .062 * s), (.712, .066 * s, .070 * s), (.80, .060 * s, .063 * s), (.88, .054 * s, .057 * s)], col, 12, .91, edge=36).move(X).on('fore' + k))
                p.add(band(.690, .728, .067 * s, .071 * s, cuff or mix(col, '#ffffff', .18), x=X, n=12).on('fore' + k))
        return p
    def arms(p, col=None, glove=None, upper=False, cuff=None):
        """forearms and hands: col = skin by default; glove = colour of the hand (None = bare). Both hands are closed mittens with fingers, made to hold things"""
        s = p.b['arm']; c = col or p.skin; g = glove or p.skin; m = 'cloth' if col else 'skin'; gm = 'cloth' if glove else 'skin'
        for q, k in ((1, 'L'), (-1, 'R')):
            X = q * (p.b['sh'] + .04); p.add(form([(.652, .034 * s, .035 * s), (.699, .031 * s, .034 * s), (.783, .043 * s, .045 * s), (.851, .045 * s, .046 * s), (.889, .045 * s, .044 * s)], c, 12, edge=None if m == 'skin' else 32, mat=m).move(X).on('fore' + k), ball((X, .862, 0), (.046 * s, .05, .046 * s), c, m, 10, 6).on('arm' + k))
            if upper: p.add(form([(-.215, .043 * s, .045 * s), (-.10, .050 * s, .052 * s), (0, .052 * s, .054 * s), (.04, .03, .03)], c, 12, mat=m).turn('z', q * 11).move(q * p.b['sh'], 1.061, 0).on('arm' + k))
            if cuff: p.add(band(.668, .712, .046 * s, .049 * s, cuff, x=X, n=12).on('fore' + k))
            p.add(p.hand(k, g, gm, s))
        return p
    def hand(p, k, col, mat='cloth', s=1.):  # Sella's closed left hand, mirrored for the right; the grip hole runs along z at y = .629
        X = p.b['sh'] + .04; h = [ball((X + .021, .637, 0), (.032, .05, .049), col, mat, 10, 6)]
        for i in range(4): z = (i - 1.5) * .021; h.append(tube([(X + .034, .634, z), (X + .024, .607, z), (X - .005, .6, z), (X - .025, .617, z), (X - .024, .627, z)], [.013, .014, .013, .012, .008], col, mat, 6, 7))
        h.append(tube([(X + .01, .659, .024), (X - .021, .655, .038), (X - .034, .632, .026), (X - .028, .617, .011)], [.018, .019, .016, .01], col, mat, 6, 7))
        return [(t.mirror() if k == 'R' else t).on('fore' + k) for t in h]
    def skirt(p, col, lining='#c59e82', y0=.866, length=.238, w0=.103, flare=.107, d0=.082, dflare=.076, split=True, folds=1., edge=39, n=19):
        """the lower half of a tunic in two halves that follow the legs (Sella's). length .20 short .. .45 to the knee and below"""
        w = p.b['tw']; d = p.b['td']
        for q in (1, -1):
            rows = []; leg = 'legL' if q > 0 else 'legR'
            for t in (0, .12, .32, .55, .78, 1):
                a0 = (.05 + .32 * t + (-.078 + .205 * sm(.68, 1, t)) * q) if split else .0; a = np.linspace(a0 * q, pi * (q if not split else 1) + (.035 if split else 0), n) if q > 0 or not split else np.linspace(a0 * q, -pi + .035, n)
                f = (.004 * np.cos(5 * a + t) + .003 * np.cos(8 * a)) * t * folds; rows.append(np.c_[(w0 * w + flare * t + .009 * sin(pi * t) + f) * np.sin(a), y0 - length * t + .01 * np.sin(a) ** 2 * t, (d0 * d + dflare * t + .01 * sin(pi * t) + f) * np.cos(a) - .004 * t - .009 * q * sm(.95, .12, abs(a))])
            s = sheet(rows, .012, col, lining); s.f = s.f if q > 0 else s.f; b = sm(y0 - .042, y0 - .186, s.v[:, 1]) * (1 if length < .3 else .8) * sm(-.02, .05, q * s.v[:, 0]); b = np.where(q * s.v[:, 0] > -.03, np.maximum(b, 0), 0); s.w = {leg: b, 'hips': 1 - b}; p.add(s.edges(edge))
        return p
    def scarf(p, col, col2=None, size=1., y=1.106):
        """the folded roll round the neck (Sella's shape; never teal)"""
        for i, (h0, w, d, c) in enumerate([(y, .18 * size, .154 * size, col), (y + .062, .156 * size, .141 * size, col2 or mix(col, '#1a1626', .18))]):
            rows = []
            for h, r in [(-.054, .76), (-.049, .93), (-.018, 1.03), (.026, 1), (.049, .91), (.047, .58)]: row = ring(h0 + h, w * r, d * r, 14, -.01, 0, .81, .019); row[:, 1] += (-.14 if not i else .09) * row[:, 0] + .006 * np.sin(np.arange(14) * pi / 3); rows.append(row)
            p.add(grid(rows, c, 'cloth', True, True).edges(36).on('chest'))
        return p
    def tail(p, name, path, col, base='chest', y0=1.104, y1=.87, steps=30, face=(-.54, 0, .84), thick=.010, stars=IVORY, star_at=.82, star_step=.024):
        """a long cloth end (scarf, ribbon, hood tail): path [(x, y, z, half width), ...]; give the sway joint 'sway name' to Person(sway={name: (base, x, y, z)})"""
        f = curve(path, 140); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(f[:, :3], axis=0), axis=1))]; Q = np.stack([np.interp(np.linspace(0, l[-1], steps), l, c) for c in f.T], 1); T = unit(np.gradient(Q[:, :3], axis=0)); W = unit(np.cross(T, face)); N = unit(np.cross(W, T)); us = [-1, -.64, 0, .64, 1]
        t = sheet([[Q[i, :3] + u * Q[i, 3] * W[i] + N[i] * .009 * (1 - u * u) for u in us] for i in range(steps)], thick, col).sway(name, base, y0, y1); p.add(t)
        if stars:
            fc = t.v[:-2].reshape(steps, 12, 3); nn = t.normals()[:-2].reshape(steps, 12, 3); c = int(steps * star_at); h = star_step / np.linalg.norm(Q[c + 1, :3] - Q[c, :3])
            for j in (1, -1):
                pan = fc[:, :5] if j == 1 else fc[:, 10:5:-1]; np_ = nn[:, :5] if j == 1 else nn[:, 10:5:-1]
                def at(i, u): i = min(max(i, 0), steps - 1.001); a = int(i); d = float(np.interp(u / Q[a, 3], us, range(5))); m = min(3, int(d)); x, y = i - a, d - m; return (1 - x) * ((1 - y) * pan[a, m] + y * pan[a, m + 1]) + x * ((1 - y) * pan[a + 1, m] + y * pan[a + 1, m + 1]) + .003 * np_[a, m]
                for du, dv in [(1, 0), (-1, 0), (0, 1), (0, -1)]: p.add(grid([[at(c + (dv + b) * h, (du + a) * star_step) for a in np.linspace(-.5, .5, 5)] for b in np.linspace(-.5, .5, 5)], stars, 'line', flip=j == -1).on('sway_' + name))
        return p
    def strap(p, pts, col, w=.021, thick=.012, joint=None):
        """a flat belt over the body through closed points (x, y, z) in metres"""
        s = curve(pts, 48, True); rows = []
        for a, b, c in zip(s, np.roll(s, 1, 0), np.roll(s, -1, 0)): t = unit(c - b); v = unit(np.cross(unit(a * A(.74, 0, 1.15) + A(0, max(0, a[1] - 1.06) * 2, 0)), t)); rows.append([a + v * k for k in (-w, 0, w)])
        t = sheet(rows + [rows[0]], thick, col).edges(40); p.add(t.on(joint) if joint else t.trunk(p.R)); return p
    # ---- tools: held in the right hand, long side along +z from the joint 'tool'; the bow is held in the left
    def held(p, *parts):
        """parts made around (0, 0, 0) = the middle of the right fist, the tool pointing to +z (forwards)"""
        X = -(p.b['sh'] + .04); return p.add(*[t.move(X, .629, 0).on('foreR') if False else t.move(X, .629, 0).on('tool') for t in parts])
    def on_left(p, *parts):
        """parts made around (0, 0, 0) = the middle of the left forearm at .74, for a shield"""
        X = p.b['sh'] + .04; return p.add(*[t.move(X, .74, 0).on('foreL') for t in parts])
    def bow(p, limb, tip=GOLD, grip=DARK, size=1.):
        """Sella's square-edged bow in other colours, with string and arrow"""
        g = A(p.b['sh'] + .04, .629, 0); nock = g + A(0, .065, .062); p.R.at['nock'] = p.R.at['held'] = nock; put = lambda t: p.add(t.turn('x', 90).move(*g).on('foreL')); put(band(-.083, .083, .022, .021, grip, n=10))
        for s in (1, -1):
            rows = [ring(s * (.07 + t * .362 * size), (.024 - .012 * t * t) * .74, .024 - .012 * t * t, 8, .041 * sin(pi * t) - .065 * t * t, 0, .68) for t in np.linspace(0, 1, 12)]; put(grid(rows, limb, 'leather', True, True, flip=s < 0).edges(40))
            for y, z, w, h in [(.071, 0, .027, .02), (.07 + .362 * size, -.065, .022, .039)]: put(block((w * 1.72, h, w * 2), .004, tip, at=(0, s * y, z)))
            e = g + A(0, .065, (.07 + .362 * size) * s); t = tube([e, nock], .0032, DARK, 'line', 5, 4); b = np.clip((t.v[:, 2] - e[2]) / (nock[2] - e[2]), 0, 1); t.w = {'foreL': 1 - b, 'nock': b}; p.add(t)
        d = A(0, -1, 0); p.add(tube([nock, nock + .66 * d], .0065, '#c49354', n=6, steps=2).on('held'), tube([nock + .65 * d, nock + .73 * d], [.02, .0001], '#cad8dc', 'metal', 5, 2).on('held')); [p.add(sheet([[nock + l * d + A(0, 0, q * z) for z in (0, .017)] for l in (.015, .048, .077)], .004, IVORY).on('held')) for q in (-1, 1)]; return p
    def quiver(p, col, trim=GOLD, fletch='#fff0d6', at=(.013, .931, -.171), tilt=-37):
        put = lambda t: p.add(t.turn('z', tilt).move(*at).on('chest')); put(form([(-.199, .045, .04), (-.18, .052, .044), (.166, .059, .052), (.18, .055, .05)], col, 12, 1, edge=40)); [put(band(y, y + .024, w, w * .88, trim, mat='metal', n=12)) for y, w in [(-.202, .054), (.15, .063)]]; put(band(.174, .183, .053, .045, '#392728', n=12))
        for i, (x, z) in enumerate([(-.034, -.006), (0, .018), (.033, -.006)]):
            y = [.262, .285, .255][i]; put(tube([(x, .14, z), (x, y + .01, z)], .005, WOOD, n=5, steps=2)); [put(plate([(0, -.071), (.016, -.05), (.016, .01), (0, 0)], .005, fletch, 'cloth', .001).turn('y', a + 26).move(x, y, z)) for a in range(0, 360, 120)]
        return p
    def under_hat(p, front=300, back=205, size=1., soft=22):
        """call after the hair, before the hat: presses all hair above the hat's rim into the skull so nothing pokes through. front/back = height of the rim (portrait units) at the forehead and the nape"""
        for t in p.P:
            if t.mat != 'hair': continue
            q = (t.v - origin) / K; rim = lerp(back, front, np.clip((q[:, 2] + 200) / 380, 0, 1)); k = sm(rim - soft, rim + soft, q[:, 1]); e = np.sqrt((q[:, 0] / (172 * size)) ** 2 + ((q[:, 2] + 5) / (196 * size)) ** 2 + (np.maximum(q[:, 1] - 224, 0) / (206 * size)) ** 2); s = np.minimum(1, 1 / np.maximum(e, 1e-6)); c = A(0, 224, -5); base = np.c_[q[:, 0] * 0, np.minimum(q[:, 1], 224), q[:, 0] * 0 - 5]
            t.v = lerp(t.v, portrait(base + (q - base) * s[:, None]), k[:, None])
        return p
    # ---- finish
    def save(p, path, rays=32, **look):
        """look: tool = angle (radians) the tool tips up while standing or walking (1.45 = upright pole)"""
        P = []
        for t in p.P:
            if t.hard is not None:
                t = t.split(); _, keep, ix = np.unique(np.c_[t.v, t.n.round(5), t.c], axis=0, return_index=True, return_inverse=True); g = t.glow; t.v, t.n, t.c = t.v[keep], t.n[keep], t.c[keep]; t.f = ix.reshape(-1, 3); t.w = {j: w[keep] for j, w in t.w.items()}; t.glow = g if np.ndim(g) == 0 else g[keep]
            P.append(t)
        shade(P, rays, .102, .41); _kit.MATS['skin'] = (1., 0); os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
        return save(path, p.R, P, p.face, p.blink, look=dict(line=.36, near=.35, colour='#32212b', tone=.44, face=.43, skin=.68, soft=.19, fill=.14, rim=.9, flat=0, **p.look, **look))
