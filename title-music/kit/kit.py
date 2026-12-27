"""Shared kit for the 20 small Sellas. Pure numpy; with Blender's Python it also bakes soft shade.
All places are in GAME space: metres, x = HER left (+) / right (-), y up, z forward (she looks along +z), soles at y = 0.
Rest pose: standing straight, arms hanging down and a little out. Every shape is a Part; a list of Parts becomes sella.glb.
"""
import json, struct, zlib, math, os
import numpy as np
A = lambda *v: np.array(v, float)
def hexc(c):  # '#rrggbb' or 0..1 triple, sRGB in, linear out
    c = np.array([int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]) if isinstance(c, str) else np.asarray(c, float); return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
lerp = lambda a, b, t: a + (b - a) * t
def curve(pts, n=24, closed=False):
    """smooth line through the points (Catmull-Rom), n samples; works for any number of columns (x, y, z, radius...)"""
    p = np.asarray(pts, float); k = len(p)
    if k < 3 and not closed: return np.array([p[0] + (p[-1] - p[0]) * t for t in np.linspace(0, 1, n)])
    q = np.vstack([p[-1], p, p[0], p[1]]) if closed else np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); seg = k if closed else k - 1; out = []
    for t in np.linspace(0, seg, n, endpoint=not closed):
        i = min(int(t), seg - 1); u = t - i; a, b, c, d = q[i], q[i + 1], q[i + 2], q[i + 3]; out.append(.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
    return np.array(out)

# ---------------------------------------------------------------- joints
class Rig:
    """The joints the game moves. Change the proportions here, not the names.
    hip/chest/neck/... are heights of the joints; shoulder and leg are half widths. sway = extra joints that swing on their own: {'hairL': ('head', x, y, z)} (world place)."""
    def __init__(s, hip=.66, chest=.76, neck=1.23, shoulder=.215, shoulder_y=1.12, elbow_y=.88, wrist_y=.68, knee_y=.34, leg=.105, arm_out=.02, tail=(0, 1.55, -.27), coat=(.05, .74, -.03), sway=None):
        P = {'base': (None, 0, 0, 0), 'hips': ('base', 0, hip, 0), 'chest': ('hips', 0, chest, 0), 'head': ('chest', 0, neck, 0), 'tail': ('head', *tail)}
        for k, q in (('L', 1), ('R', -1)):
            P['arm' + k] = ('chest', q * shoulder, shoulder_y, 0); P['fore' + k] = ('arm' + k, q * (shoulder + arm_out), elbow_y, 0)
            P['leg' + k] = ('hips', q * leg, hip, 0); P['shin' + k] = ('leg' + k, q * leg, knee_y, 0); P['coat' + k] = ('hips', q * coat[0], coat[1], coat[2])
        P['nock'] = ('foreL', shoulder + arm_out, wrist_y, 0); P['held'] = ('nock', shoulder + arm_out, wrist_y, 0); P['tool'] = ('foreR', -shoulder - arm_out, wrist_y - .04, 0)
        for k, v in (sway or {}).items(): P['sway_' + k] = tuple(v)
        order = []; add = lambda n: None if n in order else (P[n][0] and add(P[n][0]), order.append(n)); [add(n) for n in P]
        s.names = order; s.parent = {n: P[n][0] for n in order}; s.at = {n: np.array(P[n][1:], float) for n in order}; s.ix = {n: i for i, n in enumerate(order)}

# ---------------------------------------------------------------- parts
class Part:
    def __init__(s, v, f, color='#ffffff', mat='cloth', uv=None, name=''):
        s.v = np.asarray(v, float).reshape(-1, 3); s.f = np.asarray(f, int).reshape(-1, 3); s.mat = mat; s.uv = uv; s.name = name; s.n = None; s.glow = 0.; s.w = None; s.hard = None
        c = np.asarray(color) if not isinstance(color, str) else hexc(color); s.c = np.tile(c, (len(s.v), 1)) if c.ndim == 1 else c.astype(float)
    # placing
    def move(s, x=0, y=0, z=0): s.v = s.v + [x, y, z]; return s
    def scale(s, k, at=(0, 0, 0)): s.v = (s.v - at) * k + at; s.f = s.f[:, ::-1] if np.prod(np.broadcast_to(k, 3)) < 0 else s.f; return s
    def turn(s, axis, deg, at=(0, 0, 0)): a = np.asarray({'x': (1, 0, 0), 'y': (0, 1, 0), 'z': (0, 0, 1)}.get(axis, axis) if isinstance(axis, str) else axis, float); a /= np.linalg.norm(a); t = math.radians(deg); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); R = np.eye(3) + math.sin(t) * K + (1 - math.cos(t)) * K @ K; s.v = (s.v - at) @ R.T + at; return s
    def bend(s, fn): s.v = np.asarray(fn(s.v.copy())); return s                      # any function of the points
    def mirror(s): m = s.copy(); m.v = m.v * [-1, 1, 1]; m.f = m.f[:, ::-1]; m.w = None if m.w is None else {k[:-1] + {'L': 'R', 'R': 'L'}[k[-1]] if k[-1:] in 'LR' and k != 'tail' else k: v for k, v in m.w.items()}; return m
    def copy(s): q = Part(s.v.copy(), s.f.copy(), s.c.copy(), s.mat, None if s.uv is None else s.uv.copy(), s.name); q.glow = s.glow; q.hard = s.hard; q.w = None if s.w is None else {k: np.array(v) for k, v in s.w.items()}; return q
    # colour
    def paint(s, color, where): k = np.asarray(where(s.v) if callable(where) else where, float)[:, None]; s.c = s.c * (1 - k) + hexc(color) * k; return s   # where: 0..1 per point
    def fade(s, color, y0, y1): return s.paint(color, sm(y0, y1, s.v[:, 1]))                                    # towards `color` from height y0 to y1
    def shine(s, g): s.glow = g; return s                                                                      # 0..1: lit from inside
    def edges(s, deg=35): s.hard = deg; return s                                                               # hard edges above this angle (metal, wood)
    # joints
    def on(s, joint): s.w = {joint: np.ones(len(s.v))}; return s                                               # moves with one joint
    def chain(s, rig, *joints, soft=.05):
        """bends along hanging joints from top to bottom, e.g. ('armL', 'foreL') or ('legL', 'shinL'); soft = half length of the bend"""
        y = s.v[:, 1]; w = {joints[0]: np.ones(len(y))}
        for a, b in zip(joints, joints[1:]): k = sm(rig.at[b][1] + soft, rig.at[b][1] - soft, y); w[b] = w[a] * k; w[a] = w[a] * (1 - k)
        s.w = w; return s
    def trunk(s, rig, soft=.07): k = sm(rig.at['chest'][1] - soft, rig.at['chest'][1] + soft, s.v[:, 1]); s.w = {'hips': 1 - k, 'chest': k}; return s
    def skirt(s, rig, top='hips', y0=None, y1=None, mid=.05):
        """coat tails and skirts: the upper edge stays with `top`, lower down the left half follows coatL, the right half coatR"""
        y = s.v[:, 1]; y1 = rig.at['coatL'][1] if y1 is None else y1; y0 = y1 - .12 if y0 is None else y0; k = sm(y1, y0, y); l = sm(-mid, mid, s.v[:, 0]); s.w = {top: 1 - k, 'coatL': k * l, 'coatR': k * (1 - l)}; return s
    def sway(s, name, base, y0, y1): k = sm(y0, y1, s.v[:, 1]); s.w = {base: 1 - k, 'sway_' + name: k}; return s  # hair or scarf ends: full swing at height y1
    def normals(s):
        if s.n is not None: return s.n
        q, inv = np.unique(s.v.round(6), axis=0, return_inverse=True); inv = inv.ravel(); n = np.zeros((len(q), 3)); fn = np.cross(s.v[s.f[:, 1]] - s.v[s.f[:, 0]], s.v[s.f[:, 2]] - s.v[s.f[:, 0]]); [np.add.at(n, inv[s.f[:, i]], fn) for i in range(3)]; n /= np.linalg.norm(n, axis=1)[:, None] + 1e-12; s.n = n[inv]; return s.n
    def split(s):  # hard edges: corners get the average of the neighbouring faces within the angle
        if s.hard is None: return s
        q, inv = np.unique(s.v.round(6), axis=0, return_inverse=True); inv = inv.ravel(); fn = np.cross(s.v[s.f[:, 1]] - s.v[s.f[:, 0]], s.v[s.f[:, 2]] - s.v[s.f[:, 0]]); l = np.linalg.norm(fn, axis=1); u = fn / (l[:, None] + 1e-15); at = {}
        for i, t in enumerate(s.f):
            for c in t: at.setdefault(inv[c], []).append(i)
        lim = math.cos(math.radians(s.hard)); N = np.zeros((len(s.f) * 3, 3))
        for i, t in enumerate(s.f):
            for k, c in enumerate(t): j = np.array(at[inv[c]]); j = j[u[j] @ u[i] > lim]; m = fn[j].sum(0); N[i * 3 + k] = m / (np.linalg.norm(m) + 1e-15)
        ix = s.f.ravel(); r = Part(s.v[ix], np.arange(len(ix)).reshape(-1, 3), s.c[ix], s.mat, None if s.uv is None else s.uv[ix], s.name); r.n = N; r.glow = s.glow; r.w = {k: v[ix] for k, v in s.w.items()}; return r

def grid(P, color='#ffffff', mat='cloth', closed_u=False, caps=False, flip=False, name=''):
    """a surface from rows of points, P[row][column] = place. closed_u joins the last column to the first; caps closes the first and last row"""
    P = np.asarray(P, float); m, n = P.shape[:2]; f = []; v = P.reshape(-1, 3).tolist()
    for i in range(m - 1):
        for j in range(n if closed_u else n - 1): a, b, c, d = i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j; f += [(a, b, c), (a, c, d)]
    if caps:
        for r, s_ in ((0, 1), (m - 1, 0)): c = len(v); v.append(P[r].mean(0).tolist()); f += [((r * n + (j + 1) % n, r * n + j, c) if s_ else (r * n + j, r * n + (j + 1) % n, c)) for j in range(n)]
    f = np.array(f); return Part(v, f[:, ::-1] if flip else f, color, mat, name=name)
def ring(y, rx, rz, n=28, z=0, x=0, square=1., tilt=0):  # one horizontal outline, seen from above; square < 1 = boxier; tilt = front lower (metres)
    a = np.linspace(0, 2 * np.pi, n, endpoint=False); s, c = np.sin(a), np.cos(a); p = lambda t: np.sign(t) * np.abs(t) ** square; return np.c_[x + rx * p(s), y - tilt * c, z + rz * p(c)]
def loft(rings, color='#ffffff', mat='cloth', n=28, smooth=4, caps=True, name=''):
    """a body from outlines given bottom to top: each (y, rx, rz) or (y, rx, rz, z) or (y, rx, rz, z, x); `smooth` outlines are filled in between"""
    R = np.array([tuple(r) + (0,) * (5 - len(r)) for r in rings], float); R = curve(R, (len(R) - 1) * smooth + 1) if smooth > 1 else R; return grid([ring(r[0], max(r[1], 1e-4), max(r[2], 1e-4), n, r[3], r[4]) for r in R], color, mat, True, caps, name=name)
def frames(p, up=(0, 0, 1)):  # directions along a line: forward, side, up, without twisting
    t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1)[:, None] + 1e-12; u = np.asarray(up, float); u = u - t[0] * (u @ t[0]); u = u if np.linalg.norm(u) > 1e-3 else np.cross(t[0], (1, 0, 0)); u /= np.linalg.norm(u); U = [u]
    for i in range(1, len(p)): w = U[-1] - t[i] * (U[-1] @ t[i]); U.append(w / (np.linalg.norm(w) + 1e-12))
    U = np.array(U); return t, np.cross(U, t), U
def tube(path, r, color='#ffffff', mat='cloth', n=10, steps=20, up=(0, 0, 1), flat=1., caps=True, name=''):
    """round (or flattened: flat < 1) tube along a smooth line. r = one radius, or one per path point"""
    p = np.asarray(path, float); r = np.broadcast_to(np.asarray(r, float), len(p)); q = curve(np.c_[p, r], steps); t, s, u = frames(q[:, :3], up); a = np.linspace(0, 2 * np.pi, n, endpoint=False)
    return grid([q[i, :3] + np.maximum(q[i, 3], 1e-4) * (np.cos(a)[:, None] * s[i] + flat * np.sin(a)[:, None] * u[i]) for i in range(len(q))], color, mat, True, caps, name=name)
def lock(path, width, thick=.45, color='#f2dfb2', tip=None, out=(0, 0, 1), steps=16, n=12, point=.9, full=.35, root=.55, ridge=.25, mat='hair', name=''):
    """one clump of hair along a line, root to tip. width = widest half width (m); full = where it is widest (0..1); root = share of the width at the root;
    out = the side facing away from the head at the root; ridge = how marked its middle edge is; tip = colour at the tip"""
    q = curve(path, steps); t, s, u = frames(q, out); k = np.linspace(0, 1, steps); w = width * np.where(k < full, lerp(root, 1, sm(0, full, k)), (1 - np.clip((k - full) / (1 - full), 0, 1) ** (1 + point)) ** (.5 + point * .5)); w = np.maximum(w, 4e-4); a = np.linspace(0, 2 * np.pi, n, endpoint=False)
    x = np.cos(a); y = np.sin(a); y = np.where(y > 0, y * (1 - ridge) + ridge * (1 - np.abs(x)), y * .55)
    p = grid([q[i] + w[i] * (x[:, None] * s[i] + thick * y[:, None] * u[i]) for i in range(steps)], color, mat, True, True, name=name); g = np.repeat(k, n); g = np.r_[g, 0, 1]
    p.c = p.c * (.80 + .20 * sm(0, .35, g))[:, None]; return p if tip is None else p.paint(tip, sm(.45, 1, g))
def sheet(P, thick=.008, color='#ffffff', lining=None, hem=None, hem_w=.014, mat='cloth', closed_u=False, name=''):
    """cloth with a real thickness from rows of points (first row = top, last row = hem; at least 3 rows), hem = colour of a crisp border hem_w metres wide, outside facing away from the body. Returns ONE part"""
    P = np.asarray(P, float); hem_rows = 0
    if hem: d = P[-2] - P[-1]; d /= np.linalg.norm(d, axis=1)[:, None] + 1e-9; keep = P[np.linalg.norm(P - P[-1], axis=2).min(1) > hem_w * 1.15]; P = np.concatenate([keep, [P[-1] + d * (hem_w + 2e-4), P[-1] + d * hem_w, P[-1]]]); hem_rows = 2
    g = grid(P, color, mat, closed_u); n = g.normals().reshape(P.shape); c0 = P.mean((0, 1)); flip = ((P - c0) * n).sum() < 0; n = -n if flip else n; m, k = P.shape[:2]; O = P + n * thick / 2; I = P - n * thick / 2
    # rounded hem and edges: one loop round the cloth
    if closed_u: rows = [*O, O[-1] * .5 + I[-1] * .5 + (O[-1] - O[-2]) / (np.linalg.norm(O[-1] - O[-2], axis=1)[:, None] + 1e-9) * thick * .5, *I[::-1]]; p = grid(rows, color, mat, True, flip=flip)
    else:
        ex = lambda a, b: (a + b) / 2; L, R = ex(O[:, 0], I[:, 0]), ex(O[:, -1], I[:, -1]); dl = O[:, 0] - O[:, 1]; dr = O[:, -1] - O[:, -2]; nn = lambda d: d / (np.linalg.norm(d, axis=1)[:, None] + 1e-9) * thick * .5; Q = np.concatenate([O, (R + nn(dr))[:, None], I[:, ::-1], (L + nn(dl))[:, None]], 1); p = grid(Q, color, mat, True, True, flip=flip)
        rowix = np.r_[np.repeat(np.arange(m), Q.shape[1]), 0, m - 1]; inside = np.r_[np.tile(np.r_[np.zeros(k), .5, np.ones(k), .5], m), .5, .5]
    if closed_u: rowix = np.repeat(np.r_[np.arange(m), m - 1, np.arange(m)[::-1]], k); inside = np.repeat(np.r_[np.zeros(m), .5, np.ones(m)], k)
    if lining: p.paint(lining, inside > .6)
    if hem: p.paint(hem, (rowix >= m - hem_rows) & (inside < .7))
    p.name = name; return p
def wrap(rows, n=28, a0=-180, a1=180, fold=0, folds=7, seed=0):
    """rows of points round the body for sheet(): each row (y, rx, rz[, z]) from top to hem; a0..a1 degrees seen from above, 0 = front, + = her left; fold = depth of soft folds that grow towards the hem"""
    a = np.radians(np.linspace(a0, a1, n, endpoint=not (a1 - a0 >= 360))); out = []; rng = np.random.default_rng(seed); ph = rng.uniform(0, 6.28, 3)
    for i, r in enumerate(rows): y, rx, rz = r[:3]; z = r[3] if len(r) > 3 else 0; k = (i / max(1, len(rows) - 1)) ** 1.3; d = 1 + fold * k * (np.sin(a * folds + ph[0]) * .6 + np.sin(a * (folds * 1.7) + ph[1]) * .4) / max(rx, 1e-3); out.append(np.c_[np.sin(a) * rx * d, np.full(n, float(y)), z + np.cos(a) * rz * d])
    return np.array(out)
def ball(at, r, color='#ffffff', mat='cloth', n=18, m=12, name=''):
    r = np.broadcast_to(np.asarray(r, float), 3); t = np.linspace(-np.pi / 2, np.pi / 2, m + 1)[1:-1]; a = np.linspace(0, 2 * np.pi, n, endpoint=False); p = grid([np.c_[np.sin(a) * np.cos(k), np.full(n, np.sin(k)), np.cos(a) * np.cos(k)] for k in t], color, mat, True, True, name=name); p.v[-2] = [0, -1, 0]; p.v[-1] = [0, 1, 0]; p.v = p.v * r + at; return p
def block(size, bevel=.01, color='#ffffff', mat='metal', at=(0, 0, 0), taper=1., name=''):
    """box with cut edges; taper = width of the top against the bottom"""
    x, y, z = np.asarray(size, float) / 2; b = min(bevel, x * .9, y * .9, z * .9); o = lambda X, Z, c, h: [(X - c, h, Z), (X, h, Z - c), (X, h, -Z + c), (X - c, h, -Z), (-X + c, h, -Z), (-X, h, -Z + c), (-X, h, Z - c), (-X + c, h, Z)]; T = taper
    p = grid([o(x - b, z - b, b * .6, -y), o(x, z, b, -y + b), o(x * T, z * T, b, y - b), o(x * T - b, z * T - b, b * .6, y)], color, mat, True, True, flip=True, name=name); p.v = p.v + at; return p.edges(25)
def plate(outline, depth=.01, color='#ffffff', mat='metal', bevel=.004, at=(0, 0, 0), name=''):
    """flat shape with a bevelled rim: outline = points (x, y) counter-clockwise, convex or star shaped round its middle; faces +z"""
    o = np.asarray(outline, float); c = o.mean(0); d = o - c; l = np.linalg.norm(d, axis=1)[:, None]; i = c + d * np.maximum(0, 1 - bevel / (l + 1e-9)); z = depth / 2; q = lambda p, h: np.c_[p, np.full(len(p), h)]; p = grid([q(i, -z), q(o, -z + min(bevel, z * .9)), q(o, z - min(bevel, z * .9)), q(i, z)], color, mat, True, True, name=name); p.v = p.v + at; return p.edges(25)
def torus(at, R, r, color='#ffffff', mat='metal', axis='y', n=32, m=10, flat=1., name=''):
    a = np.linspace(0, 2 * np.pi, n, endpoint=False); b = np.linspace(0, 2 * np.pi, m, endpoint=False); P = np.array([[((R + r * math.cos(v)) * math.sin(u), r * flat * math.sin(v), (R + r * math.cos(v)) * math.cos(u)) for v in b] for u in np.r_[a, 0]]); p = grid(P, color, mat, True, False, flip=False, name=name)
    if axis == 'z': p.turn('x', 90)
    if axis == 'x': p.turn('z', 90)
    n_ = p.normals(); return p.move(*at)
def seam(path, r=.0022, color='#5a4a4a', steps=24, mat='line', name=''): return tube(path, [r * .5] + [r] * (len(path) - 2) + [r * .5] if len(path) > 2 else r, color, mat, 5, steps, name=name)  # a drawn line lying on the surface
def from_blender(ob, color='#ffffff', mat='cloth', name=''):
    """any Blender object (its modifiers applied) as a Part. Blender space: x, -z, y of the game, so model her looking along Blender's -Y with z up"""
    import bpy; dg = bpy.context.evaluated_depsgraph_get(); e = ob.evaluated_get(dg); me = e.to_mesh(); me.calc_loop_triangles(); M = np.array(e.matrix_world); v = np.array([x.co for x in me.vertices]) @ M[:3, :3].T + M[:3, 3]; f = np.array([t.vertices for t in me.loop_triangles]); e.to_mesh_clear(); return Part(np.c_[v[:, 0], v[:, 2], -v[:, 1]], f, color, mat, name=name)

# ---------------------------------------------------------------- head and face
def head(at_y, h=.46, w=.205, d=.215, jaw=.42, chin=.10, chin_w=.30, cheek=.03, nose=.012, nose_y=.36, nose_w=.020, back=1.05, flat=.12, brow=.004, eye_dent=.010, eye_y=.44, eye_x=.42, lips=.002, mouth_y=.225, z=.01, skin='#f7cda9', n=56, m=44):
    """her skull and face. at_y = height of the chin, h = chin to crown, w and d = half width and half depth.
    jaw 0..1 how much the lower face narrows; chin = how far it is drawn down to a point (share of h); chin_w = width of the chin; cheek = fullness; flat = flatness of the face
    heights (nose_y, eye_y, mouth_y) are shares of h above the chin. Returns the part; .face(x, y) gives a point on its front (x in metres, y share of h)"""
    t = np.linspace(-np.pi / 2, np.pi / 2, m); a = np.linspace(0, 2 * np.pi, n, endpoint=False); T, U = np.meshgrid(t, a, indexing='ij'); X, Y, Z = np.sin(U) * np.cos(T), np.sin(T), np.cos(U) * np.cos(T)
    low = sm(.12, -1, Y); X = X * (1 - jaw * low ** 1.15 * (1 - chin_w * sm(-.55, -1, Y))); Z = np.where(Z > 0, Z * (1 - .10 * low), Z * back * (1 - .42 * low)); Z = Z + .16 * low * sm(-.4, .9, Z)
    r = np.sqrt(np.clip(X ** 2, 0, 1)); Z = np.where(Z > 0, Z - flat * np.clip(Z, 0, 1) ** 2 * sm(.9, .1, r) * sm(.75, .2, Y), Z)
    y = (Y + 1) / 2 * h; y = y - chin * h * sm(-.35, -1, Y) * sm(-.1, .7, Z) + chin * h; k = h / (h + chin * h); P = np.stack([X * w, y * k, Z * d + z], -1)
    yy, xx, zf = P[..., 1] / h, P[..., 0], sm(.25, .7, Z)
    g = lambda cx, cy, sx, sy: np.exp(-((np.abs(xx) - cx) / sx) ** 2 - ((yy - cy) / sy) ** 2) * zf
    P[..., 2] += nose * np.exp(-(xx / nose_w) ** 2) * np.where(yy > nose_y, np.exp(-((yy - nose_y) / .085) ** 2), np.exp(-((yy - nose_y) / .028) ** 2)) * zf + cheek * d * g(w * .52, nose_y - .03, w * .34, .10) - eye_dent * g(w * eye_x, eye_y, w * .30, .075) + brow * g(w * eye_x, eye_y + .13, w * .42, .04) + lips * g(0, mouth_y, w * .20, .03); P[..., 0] += np.sign(xx) * cheek * w * .6 * np.exp(-((yy - .30) / .12) ** 2)
    P[..., 1] += at_y; p = grid(P[1:-1], skin, 'skin', True, True, flip=True, name='head'); p.v[-2] = P[0].mean(0); p.v[-1] = P[-1].mean(0); p.uv = face_uv(p.v, at_y, h, w); p.box = (at_y, h, w)
    F = P[(P[..., 2] > z)].reshape(-1, 3); front = lambda X_, Y_: np.array([X_, at_y + Y_ * h, F[np.argsort((F[:, 0] - X_) ** 2 + (F[:, 1] - at_y - Y_ * h) ** 2)[:4], 2].mean()]); p.face = front
    def skull(az, el, lift=1.0):
        """a point on (lift 1) or above (1.1 ...) the skull: az degrees seen from above, 0 = front, 90 = her left, 180 = back; el degrees, 0 = level with the brows, 90 = crown. For hair roots and hats"""
        a_, e_ = math.radians(az), math.radians(el); q = A(math.sin(a_) * math.cos(e_) * w, math.sin(e_) * h * .46, math.cos(a_) * math.cos(e_) * d * (1 if math.cos(a_) > 0 else back)); return A(0, at_y + h * .54, z) + q * lift
    p.skull = skull; return p
def face_uv(v, at_y, h, w): return np.c_[v[:, 0] / (2.3 * w) + .5, 1 - ((v[:, 1] - at_y) / h * .84 + .04)]
class Face:
    """the drawing on her face: a square picture seen from the front. Places: x = share of the half width w (0 = middle, + = her left), y = share of the head's height above the chin.
    Lines are thin on purpose (Arnaud: finer pencil lines). Sizes of lines in thousandths of the head's height."""
    def __init__(s, skin='#f7cda9', size=1024): s.N = size; s.im = np.ones((size, size, 3)) * srgb(skin); s.skin = srgb(skin)
    def px(s, p): p = np.atleast_2d(np.asarray(p, float)); return np.c_[(p[:, 0] / 2.3 + .5) * s.N, (1 - (p[:, 1] * .84 + .04)) * s.N]
    def _put(s, box, k, color, a=1.): x0, y0, x1, y1 = box; c = np.asarray(color if not isinstance(color, str) else srgb(color)); r = s.im[y0:y1, x0:x1]; s.im[y0:y1, x0:x1] = r + (c - r) * (k * a)[..., None]
    def _box(s, q, pad): lo = np.floor(q.min(0) - pad).astype(int).clip(0, s.N); hi = np.ceil(q.max(0) + pad).astype(int).clip(0, s.N); return lo[0], lo[1], hi[0], hi[1]
    def mask(s, pts, smooth=True, soft=1.):  # (box, 0..1 picture) of a closed outline
        q = s.px(curve(pts, 72, True) if smooth else pts); b = s._box(q, 3 + soft); x0, y0, x1, y1 = b; X, Y = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5); ins = np.zeros(X.shape, bool); D = np.full(X.shape, 1e9)
        for (ax, ay), (bx, by) in zip(q, np.roll(q, -1, 0)):
            c = (ay > Y) != (by > Y); ins ^= c & (X < (bx - ax) * (Y - ay) / (by - ay + 1e-12) + ax); dx, dy = bx - ax, by - ay; t = np.clip(((X - ax) * dx + (Y - ay) * dy) / (dx * dx + dy * dy + 1e-12), 0, 1); D = np.minimum(D, np.hypot(X - ax - t * dx, Y - ay - t * dy))
        return b, np.clip(.5 + np.where(ins, D, -D) / soft, 0, 1)
    def fill(s, pts, color, a=1., smooth=True, soft=1., clip=None): b, k = s.mask(pts, smooth, soft); s._put(b, k if clip is None else k * clip[b[1]:b[3], b[0]:b[2]], color, a); return s
    def line(s, pts, width, color='#4a3438', a=1., taper=(.25, .25), clip=None, steps=60):
        """a pencil line; width in thousandths of the head's height; taper = share of the line that thins out at each end"""
        q = s.px(curve(pts, steps)); W = width / 1000 * .84 * s.N / 2; t = np.linspace(0, 1, steps); r = W * np.minimum(1, np.minimum(t / max(taper[0], 1e-6), (1 - t) / max(taper[1], 1e-6))).clip(.18, 1); b = s._box(q, W + 3); x0, y0, x1, y1 = b; X, Y = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5); K = np.zeros(X.shape)
        for i in range(steps - 1): (ax, ay), (bx, by) = q[i], q[i + 1]; dx, dy = bx - ax, by - ay; u = np.clip(((X - ax) * dx + (Y - ay) * dy) / (dx * dx + dy * dy + 1e-12), 0, 1); K = np.maximum(K, np.clip(.5 + lerp(r[i], r[i + 1], u) - np.hypot(X - ax - u * dx, Y - ay - u * dy), 0, 1))
        s._put(b, K if clip is None else K * clip[y0:y1, x0:x1], color, a); return s
    def spot(s, x, y, rx, ry=None, color='#e8927c', a=.35, soft=1.):  # soft round patch (blush, shade, freckle): soft 1 = fully soft, 0 = crisp
        ry = rx if ry is None else ry; c = s.px([(x, y)])[0]; RX, RY = rx / 2.3 * s.N, ry * .84 * s.N; b = s._box(np.array([c - [RX, RY], c + [RX, RY]]), 3); X, Y = np.meshgrid(np.arange(b[0], b[2]) + .5, np.arange(b[1], b[3]) + .5); r = np.hypot((X - c[0]) / RX, (Y - c[1]) / RY); s._put(b, (1 - sm(1 - max(soft, 2.5 / RX), 1, r)), color, a); return s
    def both(s, fn): fn(1); fn(-1); return s
    def eye(s, x=.42, y=.44, w=.21, h=.085, tilt=.012, inner=.35, white='#fffaf4', iris='#2a8f98', iris2=None, rim='#163f4a', pupil='#10242c', size=.95, look=(0, 0), pupil_size=.42, light=((-.30, .34, .26), (.32, -.36, .12)), line='#3b2a30', lash=7, tail=.05, tail_up=.012, under=2.2, crease=2.2, crease_up=.030, shade=.35, closed=False, wide_top=.5):
        """a pair of eyes. w, h = half width (share of w) and half height (share of h); tilt = outer corner higher; inner = how low the inner corner sits (0..1); size = iris height against the eye;
        iris2 = lighter colour at the bottom of the iris; light = highlights (x, y, radius) against the iris; lash = upper line (thin 4 to thick 12); tail = length of the outer flick; crease = fold line above (0 = none)"""
        for q in (1, -1):
            X = lambda a, b: (q * (x + a * w), y + b * h + tilt * a); top = [X(-1, -inner), X(-.62, .55), X(-.05 + (wide_top - .5) * .6, 1.0), X(.58, .72), X(1, -.05)]; bot = [X(1, -.05), X(.62, -.74), X(0, -1.0), X(-.6, -.80), X(-1, -inner)]
            if closed:
                s.line([X(-1, -.35), X(-.5, -.72), X(.1, -.82), X(.65, -.62), X(1.05, -.2)], lash * .95, line, taper=(.3, .25)); s.line([X(.75, -.55), X(1.15, -.62)], lash * .5, line, taper=(.1, .7)); continue
            out = np.vstack([curve(top, 40), curve(bot, 40)[1:-1]]); b, k = s.mask(out, False); C = np.zeros((s.N, s.N)); C[b[1]:b[3], b[0]:b[2]] = k; s._put(b, k, white); aspect = 2.3 * .84  # iris round on screen: width share vs height share
            iy = h * size; ix = iy * aspect * s.ratio / 2.3 * 1.0; c = (q * x + look[0] * w + q * 0, y + look[1] * h + tilt * 0 + h * .04); el = lambda r, dx=0, dy=0: [(c[0] + dx * ix + math.cos(t) * ix * r, c[1] + dy * iy + math.sin(t) * iy * r) for t in np.linspace(0, 2 * np.pi, 20, endpoint=False)]
            s.fill(el(1), rim, clip=C); s.fill(el(.88), iris, clip=C); lo = iris2 or iris
            for j in range(10): t = j / 9; s.spot(c[0], c[1] - iy * (.50 - .1 * t), ix * (.80 - .45 * t), iy * (.52 - .3 * t), lo, .16) if iris2 else None
            s.fill(el(pupil_size, 0, .05), pupil, clip=C); s.fill([(c[0] - ix * 1.05, c[1] + iy * 1.2), (c[0] + ix * 1.05, c[1] + iy * 1.2), (c[0] + ix * 1.0, c[1] + iy * .45), (c[0], c[1] + iy * .28), (c[0] - ix * 1.0, c[1] + iy * .45)], pupil, shade, clip=C, soft=10)
            s.line([(p[0], p[1] - h * .16) for p in top], 26, '#8a6f7c', .30, clip=C)  # shade of the lid on the eye
            for lx, ly, lr in light: s.fill(el(lr, lx, ly), '#ffffff', clip=None, soft=1.2)
            s.line(bot, under, line, .65, (.45, .35)) if under else None; t2 = curve(top, 24); e = np.vstack([t2, [X(1 + tail / w * .5, -.05 + tail_up / h * .5), X(1 + tail / w, .0 + tail_up / h)]]) if tail else t2; s.line(e, lash, line, 1, (.22, .22))
            if crease: s.line([(p[0], p[1] + crease_up + .1 * h) for p in curve(top, 9)[1:-1]], crease, line, .55, (.4, .4))
        return s
    ratio = 1.  # head height / (2.3 * head half width) * ... set by draw_for()
    def draw_for(s, p): at, h, w = p.box; s.ratio = h / w / .84; return s
    def brows(s, x=.42, y=.585, w=.22, rise=.018, thick=9, color='#8f7450', tilt=.0, a=1.): return s.both(lambda q: s.line([(q * (x - w), y - rise * .6 - tilt), (q * (x - w * .2), y + rise * .5), (q * (x + w * .5), y + rise + tilt * .5), (q * (x + w), y + tilt - rise * .2)], thick, color, a, (.12, .55)))
    def mouth(s, y=.215, w=.12, smile=.006, width=3.2, color='#8f4a48', lip=None, lip_a=.5, open=0):
        if open: s.fill([(-w, y + smile), (0, y - smile * .2), (w, y + smile), (w * .55, y - open), (0, y - open * 1.35), (-w * .55, y - open)], '#8e3b40'); s.fill([(-w * .5, y - open * .8), (0, y - open * .55), (w * .5, y - open * .8), (0, y - open * 1.3)], '#e88b84', .8)
        if lip: s.fill([(-w * .8, y + smile * .4), (-w * .25, y + .016), (0, y + .012), (w * .25, y + .016), (w * .8, y + smile * .4), (w * .4, y - .022), (0, y - .027), (-w * .4, y - .022)], lip, lip_a, soft=5)
        s.line([(-w, y + smile), (-w * .5, y - smile * .1), (0, y - smile * .3), (w * .5, y - smile * .1), (w, y + smile)], width, color, taper=(.3, .3)); return s
    def nose(s, y=.335, w=.028, width=2.4, color='#c9836a', a=.8, side=1): return s.line([(side * w, y + .012), (side * w * .4, y - .004), (-side * w * .5, y)], width, color, a, (.5, .5))
    def blush(s, x=.60, y=.315, r=.19, color='#f08a78', a=.30): return s.both(lambda q: s.spot(q * x, y, r, r * .42, color, a))
    def freckles(s, n=14, color='#c98660', a=.45, seed=3, y=.36, spread=.55): rng = np.random.default_rng(seed); [s.spot(rng.normal(0, 1) * spread * .6, y + rng.normal(0, .022), .012 + rng.random() * .007, None if False else .0045 + rng.random() * .002, color, a, .4) for _ in range(n)]; return s
def srgb(c): return np.array([int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]) if isinstance(c, str) else np.asarray(c, float)

# ---------------------------------------------------------------- hands, bow, arrows
def hand(rig, side='L', r=.034, length=.105, color='#f7cda9', fingers=4, grip=.75, mat='skin', thumb=True):
    """a small hand at the wrist, palm towards the body, fingers half closed (grip 0 = straight, 1 = fist); it is made for holding the bow"""
    j = 'fore' + side; q = 1 if side == 'L' else -1; x, y, z = rig.at['nock' if side == 'L' else 'tool']; y = y + (.0 if side == 'L' else .04); P = [ball((0, -.030 * length / .1, 0), (r * .62, length * .40, r * 1.02), color, mat, 14, 10)]
    for i in range(fingers):
        zz = (i - (fingers - 1) / 2) * (r * 2.0 / fingers); l = length * (.52 - .05 * abs(i - 1.3)); c = grip * 1.9; pts = [(0, -.055 * length / .1, zz)]; a = 0
        for s_ in range(3): a += c / 3 * 1.15; pts.append((pts[-1][0] - math.sin(a) * l / 3 * 1.25, pts[-1][1] - math.cos(a) * l / 3 * 1.25, zz))
        P.append(tube(pts, [r * .30, r * .30, r * .27, r * .20], color, mat, 8, 10))
    if thumb: P.append(tube([(-r * .1, -.012, r * .85), (-r * .45, -.040 * length / .1, r * 1.25), (-r * .9, -.066 * length / .1, r * 1.0)], [r * .33, r * .30, r * .20], color, mat, 8, 10))
    out = join(P); out.v = out.v * [q, 1, 1] + [x, y, z]; out.f = out.f[:, ::-1] if q < 0 else out.f; return out.on(j)
def join(parts):
    v, f, c, n = [], [], [], 0
    for p in parts: v.append(p.v); f.append(p.f + n); c.append(p.c); n += len(p.v)
    r = Part(np.vstack(v), np.vstack(f), np.vstack(c), parts[0].mat); r.w = None; return r
def bow(rig, limb='#4bb3ac', tip='#e6edf2', grip='#5a3b45', size=.72, r=.016, curl=.13, inlay=None, flat=.6, string='#f4efe2'):
    """her bow, lying along z in the left hand (the game turns it upright when she aims), its string on the joint `nock`, an arrow on `held`. curl = how far the tips bend back"""
    x, y, z = rig.at['nock']; y0 = y - .05; q = lambda s_: [(x, y0, s_ * .02), (x, y0 - .02, s_ * .20 * size), (x, y0 + .005, s_ * .45 * size), (x, y0 + curl * .72, s_ * .70 * size), (x, y0 + curl * .95, s_ * .84 * size), (x, y0 + curl * .62, s_ * .97 * size)]; P = []
    for s_ in (1, -1): l = tube(q(s_), [r * 1.15, r * 1.25, r * 1.1, r * .85, r * .6, r * .35], limb, 'metal', 10, 26, (1, 0, 0), flat); l.paint(tip, sm(.60 * size, .74 * size, np.abs(l.v[:, 2]))); P.append(l.on('foreL'))
    P.append(tube([(x, y0, -.06), (x, y0, .06)], r * 1.35, grip, 'cloth', 12, 6).on('foreL')); top = y0 + curl * .93
    for s_ in (1, -1):
        t = tube([(x, top, s_ * .845 * size), (x, y, 0)], .0022, string, 'line', 5, 8); k = np.clip(np.abs(t.v[:, 2]) / (.845 * size), 0, 1); t.w = {'foreL': k, 'nock': 1 - k}; P.append(t)
    P += [tube([(x, y, 0), (x, y - .80, 0)], .006, '#e9dcc0', 'cloth', 6, 2).on('held'), loft([(-.07, .001, .001), (0, .016, .016)], '#c9d2de', 'metal', 6, 1).move(x, y - .80, 0).edges(20).on('held')]
    P += [plate([(-.0, -.055), (.026, -.03), (.026, .045), (0, .03)] if a else [(0, .03), (-.026, .045), (-.026, -.03), (0, -.055)], .003, '#58c9bd', 'cloth', .001).turn('y', b).move(x, y - .03, 0).on('held') for a in (0, 1) for b in (0, 90)]
    return P
def quiver(at=(-.06, 1.0, -.19), tilt=24, length=.40, r=.055, color='#1d5c63', trim='#d9b25a', shafts=5, fletch=('#f37370', '#f6eed9'), square=.8):
    P = [loft([(-length / 2, r * .75, r * .75 * square), (0, r * .92, r * .92 * square), (length / 2, r, r * square)], color, 'cloth', 18, 3), torus((0, length / 2, 0), r * .98, .007, trim).scale((1, 1, square)), torus((0, -length * .30, 0), r * .86, .005, trim).scale((1, 1, square)), ball((0, length / 2 - .012, 0), (r * .9, .004, r * .9 * square), '#2a2430')]; rng = np.random.default_rng(2)
    for i in range(shafts): a = i / shafts * 6.28; x, z = math.cos(a) * r * .5, math.sin(a) * r * .5 * square; h = length / 2 + .10 + rng.random() * .03; P += [tube([(x, length / 2 - .05, z), (x * 1.15, h, z * 1.15)], .0045, '#e9dcc0', 'cloth', 5, 2)] + [plate([(0, -.045), (.020, -.03), (.020, .035), (0, .02)], .003, fletch[i % len(fletch)], 'cloth', .001).turn('y', 120 * k + 40 * i).move(x * 1.1, h - .02, z * 1.1) for k in range(3)]
    return [p.turn('z', tilt).move(*at).on('chest') for p in P]

# ---------------------------------------------------------------- finishing
def shade(parts, rays=48, reach=.16, strength=.42, warm=(1, .93, .90)):
    """soft shade where parts are close together (needs Blender's Python; without it nothing happens)"""
    try: import bpy
    except ImportError: pass
    try: from mathutils.bvhtree import BVHTree
    except ImportError: return print('no mathutils: soft shade left out')
    body = [p for p in parts if 'held' not in p.w and p.mat != 'line']; V, F, n = [], [], 0
    for p in body: V.append(p.v); F.append(p.f + n); n += len(p.v)
    t = BVHTree.FromPolygons(np.vstack(V).tolist(), np.vstack(F).tolist()); i = np.arange(rays) + .5; ph = np.arccos(1 - i / rays); th = np.pi * (1 + 5 ** .5) * i; D = np.c_[np.sin(ph) * np.cos(th), np.sin(ph) * np.sin(th), np.cos(ph)]
    for p in body:
        if p.uv is not None: continue   # the drawn face stays clean
        N = p.normals(); q, inv = np.unique(np.c_[p.v, N].round(4), axis=0, return_inverse=True); o = np.zeros(len(q))
        for k, r in enumerate(q):
            nn = np.nan_to_num(r[3:] / (np.linalg.norm(r[3:]) + 1e-9)); nn = nn if nn @ nn > .5 else A(0, 1, 0); a = np.cross(nn, (0, 1, 0) if abs(nn[1]) < .9 else (1, 0, 0)); a /= np.linalg.norm(a); d = D @ np.array([a, np.cross(nn, a), nn]); s0 = r[:3] + nn * .0025; hit = 0
            for e, c in zip(d, D[:, 2]):
                h = t.ray_cast(s0.tolist(), e.tolist(), reach)
                if h[0] is not None: hit += c * (1 - h[3] / reach)
            o[k] = 1 - hit / D[:, 2].sum()
        o = o[inv.ravel()]; k = np.clip(1 - strength * 1.5 * (1 - o), 1 - strength, 1)[:, None]; p.c = p.c * (k + (1 - k) * (np.array(warm) - warm[0]) * .0) * np.power(np.array(warm), (1 - k) * 1.6)
def png(im): h, w, c = im.shape; raw = b''.join(b'\0' + im[y].tobytes() for y in range(h)); ch = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d)); return b'\x89PNG\r\n\x1a\n' + ch(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2 if c == 3 else 6, 0, 0, 0)) + ch(b'IDAT', zlib.compress(raw, 6)) + ch(b'IEND', b'')
MATS = {'skin': (.62, 0), 'hair': (.55, 0), 'cloth': (.82, 0), 'leather': (.55, 0), 'metal': (.38, .35), 'line': (.9, 0)}
def save(path, rig, parts, face, blink=None, look=None):
    """writes sella.glb: one mesh per material on one skeleton, colours per point, her face as a picture. look = numbers for the game's line and light (see BRIEF)"""
    parts = [p.split() for p in parts]; J = rig.names; bins, views, acc = [], [], []; off = 0
    def put(a, comp, typ, target=None, mm=False):
        nonlocal off; b = np.ascontiguousarray(a).tobytes(); b += b'\0' * (-len(b) % 4); views.append({'buffer': 0, 'byteOffset': off, 'byteLength': len(b), **({'target': target} if target else {})}); bins.append(b); off += len(b); o = {'bufferView': len(views) - 1, 'componentType': comp, 'count': len(a), 'type': typ}
        if mm: o['min'] = np.asarray(a).min(0).tolist(); o['max'] = np.asarray(a).max(0).tolist()
        acc.append(o); return len(acc) - 1
    def img(im): nonlocal off; b = png((im.clip(0, 1) * 255 + .5).astype(np.uint8)); n = len(b); b += b'\0' * (-n % 4); views.append({'buffer': 0, 'byteOffset': off, 'byteLength': n}); bins.append(b); off += len(b); return {'bufferView': len(views) - 1, 'mimeType': 'image/png'}
    images = [img(face.im)] + ([img(blink.im)] if blink is not None else []); mats, prims, tri = [], [], 0; groups = {}
    for p in parts:
        assert p.w is not None, f'part "{p.name}" ({p.mat}) has no joint: call .on(...), .chain(...), .trunk(...), .skirt(...) or .sway(...)'
        for j in p.w: assert j in rig.ix, f'no joint called {j}'
        groups.setdefault('face' if p.uv is not None else p.mat, []).append(p)
    for g, ps in groups.items():
        V = np.vstack([p.v for p in ps]).astype('<f4'); N = np.vstack([p.normals() for p in ps]).astype('<f4'); C = np.vstack([p.c if g != 'face' else p.c / hexc(tuple(face.skin)) for p in ps]); n = 0; F = []; W = np.zeros((len(V), len(J)))
        for p in ps:
            for j, w in p.w.items(): W[n:n + len(p.v), rig.ix[j]] = w
            F.append(p.f + n); n += len(p.v)
        F = np.vstack(F).astype('<u4'); o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); w /= w.sum(1)[:, None]; o = np.where(w > 0, o, 0); G = np.concatenate([np.full(len(p.v), p.glow) for p in ps]); at = {'POSITION': put(V, 5126, 'VEC3', 34962, True), 'NORMAL': put(N, 5126, 'VEC3', 34962), 'COLOR_0': put(np.c_[C.clip(0, 1), np.ones(len(C))].astype('<f4'), 5126, 'VEC4', 34962), 'JOINTS_0': put(o.astype('u1'), 5121, 'VEC4', 34962), 'WEIGHTS_0': put(w.astype('<f4'), 5126, 'VEC4', 34962), '_GLOW': put(G.astype('<f4')[:, None], 5126, 'SCALAR', 34962)}
        if g == 'face': at['TEXCOORD_0'] = put(np.vstack([p.uv for p in ps]).astype('<f4'), 5126, 'VEC2', 34962)
        ro, me = MATS.get('skin' if g == 'face' else g, (.8, 0)); mats.append({'name': g, 'doubleSided': True, 'pbrMetallicRoughness': {'roughnessFactor': ro, 'metallicFactor': me, **({'baseColorTexture': {'index': 0}} if g == 'face' else {})}}); prims.append({'attributes': at, 'indices': put(F.ravel(), 5125, 'SCALAR', 34963), 'material': len(mats) - 1}); tri += len(F)
    nodes = [{'name': n, 'translation': (rig.at[n] - (rig.at[rig.parent[n]] if rig.parent[n] else 0)).tolist(), **({'children': [i for i, c in enumerate(J) if rig.parent[c] == n]} if any(rig.parent[c] == n for c in J) else {})} for n in J]; ibm = np.tile(np.eye(4, dtype='<f4'), (len(J), 1, 1)); ibm[:, 3, :3] = [-rig.at[n] for n in J]; k = put(ibm.reshape(-1, 16), 5126, 'MAT4'); nodes.append({'name': 'sella', 'mesh': 0, 'skin': 0})
    js = {'asset': {'version': '2.0', 'generator': 'Elevenfold small Sella kit'}, 'scene': 0, 'scenes': [{'nodes': [0, len(nodes) - 1]}], 'nodes': nodes, 'meshes': [{'primitives': prims}], 'skins': [{'joints': list(range(len(J))), 'inverseBindMatrices': k, 'skeleton': 0}], 'materials': mats, 'textures': [{'source': i, 'sampler': 0} for i in range(len(images))], 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}], 'images': images, 'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': off}], 'extras': {'look': look or {}, 'blink': len(images) > 1}}
    b = json.dumps(js, separators=(',', ':')).encode(); b += b' ' * (-len(b) % 4); B = b''.join(bins); open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(b) + len(B)) + struct.pack('<II', len(b), 0x4E4F534A) + b + struct.pack('<II', len(B), 0x4E4942) + B)
    V = np.vstack([p.v for p in parts]); print(f'{path}: {tri} triangles, {os.path.getsize(path) / 1e6:.2f} MB, height {V[:, 1].max():.2f} m, lowest {V[:, 1].min():.3f}'); return tri
