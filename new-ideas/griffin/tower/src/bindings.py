"""Build the tower and its falling books in metres. Run from the tower directory."""
import json
import math
import struct
from pathlib import Path

doc = dict(asset=dict(version="2.0"), scene=0, scenes=[dict(nodes=[])],
           nodes=[], meshes=[], accessors=[], bufferViews=[], materials=[dict(name='paper')])
data = bytearray()
palette = ['04ded2', 'ffb324', 'f52c57', '9963ff', 'fff1b1']
gold, light = 'ffbd39', 'fff094'
faces = []
cache = {}
triangles = 0


def node(name, parent=None, at=(0, 0, 0), mesh=None):
    idx = len(doc['nodes'])
    (doc['scenes'][0]['nodes'] if parent is None else doc['nodes'][parent]['children']).append(idx)
    item = dict(name=name, translation=at, children=[])
    if mesh is not None:
        item['mesh'] = mesh
    doc['nodes'].append(item)
    return idx


def attribute(points, color=False):
    count = len(points)
    width = len(points[0])
    start = len(data)
    for p in points:
        data.extend(struct.pack('<' + ('B' if color else 'f') * width, *p))
    doc['bufferViews'].append(dict(buffer=0, byteOffset=start, byteLength=len(data)-start))
    a = dict(bufferView=len(doc['bufferViews'])-1, count=count,
             componentType=5121 if color else 5126, type=f'VEC{width}')
    if color:
        a['normalized'] = True
    else:
        a.update(min=list(map(min, zip(*points))), max=list(map(max, zip(*points))))
    doc['accessors'].append(a)
    return len(doc['accessors'])-1


def bake(key):
    global triangles
    triangles += sum(len(poly)-2 for poly, c in faces)
    if key not in cache:
        pos, colors = [], []
        for poly, c in faces:
            col = [round(255*(x/255)**2.2) for x in bytes.fromhex(c)] + [255]
            for i in range(2, len(poly)):
                pos.extend([poly[0], poly[i-1], poly[i]])
                colors.extend([col]*3)
        cache[key] = len(doc['meshes'])
        attrs = dict(POSITION=attribute(pos), COLOR_0=attribute(colors, True))
        doc['meshes'].append(dict(primitives=[dict(attributes=attrs, material=0)]))
    faces.clear()
    return cache[key]


def face(c, *p):
    faces.append((p, c))


def join(a, b, color):
    for i in range(len(a)):
        face(color, a[i-1], a[i], b[i], b[i-1])


def rect(x, y, z):
    return [(-x, y, z), (x, y, z), (x, y, -z), (-x, y, -z)]


def half(index, s):
    # Spine is on the left. Both covers revolve around the centre of its fold.
    cover = palette[index]
    layers = [(2.12, 0, 1.335), (2.12, .22, 1.39), (2.09, .25, 1.36),
              (2.12, .29, 1.38), (2.12, .535, 1.42), (2.1, .58, 1.38),
              (2.25, .58, 1.46), (2.30, .63, 1.5), (2.30, .765, 1.5), (2.25, .8, 1.46)]
    rings = [rect(x, y*s, z) for x, y, z in layers]
    for a, b, c in zip(rings, rings[1:], ['fff2bf', 'c48545', 'ffdb82', 'fffee1', 'e4aa59',
                                         '592542', gold, cover, cover]):
        join(a, b, c)
    face('fff3c8', *rings[0][::-1])
    face(cover, *rings[-1])
    # Rounded binding, raised bands and a return over the front page edges.
    for z, w, c in [(0, 1.51, cover), (-1.11, .105, gold), (.99, .105, gold), (1.36, .05, light)]:
        path = [(-1.85, 0), (-1.85, .79), (-2.15, .79), (-2.32, .62), (-2.4, .26), (-2.4, 0)]
        a, b = [[(x-(.035 if c!=cover else 0), y*s, z+t*w) for x,y in path] for t in (1,-1)]
        join(a, b, c)
        if c == cover:
            face(c, *a)
            face(c, *b[::-1])
    # Foil corners, double rule and compass rose, visible when the book spins.
    for x in (-1, 1):
        for z in (-1, 1):
            face(gold, (x*2.26,.81*s,z*1.46), (x*2.26,.81*s,z*.94), (x*1.64,.81*s,z*1.46))
    join(rect(2,.812*s,1.24), rect(1.94,.812*s,1.18), gold)
    for i in range(8):
        def ray(j):
            a = math.pi*j/4
            r = .28 if j%1 else .94 if j%2==0 else .6
            return (math.cos(a)*r, .813*s, math.sin(a)*r)
        face(light, ray(i-.5), ray(i), ray(i+.5), (0,.813*s,0))
    if s < 0:
        faces[:] = [(p[::-1], c) for p,c in faces]
    return bake((index,s))


def book(i, index):
    root = node(f'book{i}')
    for s, name in [(1,'lid'),(-1,'base')]:
        hinge = node(f'{name}{i}', root, (-2.21,0,0))
        node(f'mesh_{i*3+(s+1)//2}', hinge, (2.21,0,0), half(index,s))
    ribbon = node(f'tab{i}', hinge, (2.21+(1.12 if i%2 else -.87),0,1.37))
    c = 'eb164d' if index!=2 else '0acccb'
    a,b,d,e,f = (-.22,0,.2), (.22,0,.2), (.26,-.98,.4), (.04,-.76,.36), (-.18,-.98,.4)
    face(c, (-.22,0,-.3), (.22,0,-.3), b,a)
    face(c, a,b,d,e)
    face(c, a,e,f)
    face(gold, (-.20,-.56,.33),(.24,-.56,.33),(.24,-.63,.35),(-.20,-.63,.35))
    node(f'mesh_{i*3+2}', ribbon, mesh=bake(c))


for i, index in enumerate([0,2,1,3, 2,2,2,2, 0, 4,0,2,3,1,0,2,4,3]):
    book(i,index)
for i in range(32):
    face('fff0bd', (-.25,0,0), (.19,.11,0), (.21,0,.33), (-.23,0,.28))
    face(gold, (-.25,0,0), (.19,.11,0), (.17,0,-.21), (-.17,-.05,-.2))
    node(f'mesh_{100+i}', node(f'scrap{i}'), mesh=bake('scrap'))

# White paper eye, ink pupil and catchlight, seen in profile.
for i, sign in enumerate([1,-1]):
    for x, y, z, r, color in [(0,0,0,.305,'201031'),(.02,0,0,.267,'fffbe1'),
                                (.04,-.04,.082,.135,'211338'),(.06,.018,.13,.048,'fffcdf')]:
        poly = [(sign*x, y+r*math.cos(j*math.pi/6), z+r*math.sin(j*math.pi/6)) for j in range(12)]
        face(color, *poly)
    node(f'mesh_{140+i}',node(f'eye{i}'),mesh=bake(('eye',i)))

doc['buffers'] = [dict(byteLength=len(data))]
for item in doc['nodes']:
    if not item['children']:
        del item['children']
header = json.dumps(doc, separators=(',',':')).encode()
header += b' ' * (-len(header)%4)
out = struct.pack('<4sIII4s', b'glTF',2,28+len(header)+len(data),len(header),b'JSON')
out += header + struct.pack('<I4s',len(data),b'BIN\0') + data
Path('repo/levels/10/silk/tower.glb').write_bytes(out)
print(len(out), 'bytes,', triangles, 'triangles')
