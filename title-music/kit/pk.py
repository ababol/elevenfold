"""pk.py: small things people hold or that stand on the ground, in the style of Sella's figures. Metres, y up.
    from pk import *
    q = Prop()                                    # one joint 'base' at (0, 0, 0)
    q = Prop(mid=('base', 0, .70, 0), ...)        # more joints: name = (parent, x, y, z), places in the world
    q.add(part.on('base'), ...); q.bend(part, 'base', 'mid', 'top', soft=.10)      # a long thing along +Y that bends over its joints
    q.save('rod', limit=3000)
Parts come from ck.py / kit.py: form (stack of outlines), tube, curve + grid, loft, ball, band, box, block, torus, sheet, plate, lathe-like rings ...; part.edges(35) = hard edges, part.paint(colour, 0..1 per point), part.fade(colour, y0, y1).
Materials: 'cloth' (matte: use it for wood, food, skin of the fish), 'leather' (a little shine), 'metal', 'line' (drawn marks and thread, no outline)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ck import *
from ck import A
import kit as _k
D = os.path.dirname(os.path.abspath(__file__))
WOODS = dict(dark='#5b3a2c', warm='#80533d', pale='#b98a5e')
class _Rig:
    def __init__(s, joints): P = {'base': (None, 0, 0, 0), **joints}; s.names = list(P); s.parent = {n: P[n][0] for n in P}; s.at = {n: np.array(P[n][1:], float) for n in P}; s.ix = {n: i for i, n in enumerate(P)}
class Prop:
    def __init__(q, **joints):
        q.R = _Rig({**joints, **{f"spare{i}": ("base", 0, 0, 0) for i in range(3 - len(joints))}})   # the file needs four joints
        q.P = []
    def add(q, *parts):
        for t in parts: q.add(*t) if isinstance(t, (list, tuple)) else q.P.append(t)
        return q
    def bend(q, t, *joints, soft=.10):
        """weights along +Y (or along -Y when the joints go down)"""
        y = t.v[:, 1]; w = {joints[0]: np.ones(len(y))}
        for a, b in zip(joints, joints[1:]): at = q.R.at[b][1]; up = at >= q.R.at[a][1]; k = sm(at - soft, at + soft, y) if up else sm(at + soft, at - soft, y); w[b] = w[a] * k; w[a] = w[a] * (1 - k)
        t.w = w; q.P.append(t); return q
    def save(q, name, limit, rays=32, reach=.05, **look):
        P = []
        for t in q.P:
            if t.w is None: t.on('base')
            if t.hard is not None: t = t.split()
            P.append(t)
        _k.shade(P, rays, reach, .41); n = sum(len(t.f) for t in P); os.makedirs(f'{D}/out', exist_ok=True)
        _k.save(f'{D}/out/{name}.glb', q.R, P, Face('#ffffff', 2), None, look=dict(line=.36, near=.35, colour='#32212b', tone=.44, soft=.19, fill=.14, rim=.9, flat=0, **look)); lo, hi = np.vstack([t.v for t in P]).min(0), np.vstack([t.v for t in P]).max(0)
        print(name, n, 'triangles', 'of', limit, '' if n <= limit else '  TOO MANY', ' from', lo.round(3), 'to', hi.round(3)); assert n <= limit
