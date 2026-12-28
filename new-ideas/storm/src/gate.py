"""From storm/ run blender -b --factory-startup -P src/gate.py."""
import sys
from pathlib import Path
root = Path(__file__).resolve().parents[1]
sys.dont_write_bytecode = True
sys.path.insert(0,str(root.parents[1]/'hydra'))
from foe import *

ink, green, brass = '#102637','#116458','#ce984c'
parts = {'shoe':[], 'west':[], 'east':[]}
foot=parts['shoe']
# Turned sockets sunk in a low curved yoke.
foot.append(limb([(-1.52,.62,0,.39),(-1.38,.35,0,.35),(-1,.22,0,.26),
                  (1,.22,0,.26),(1.38,.35,0,.35),(1.52,.62,0,.39)],green,10))
for s,c,shade,name in [(-1,'#ff7461','#b42c3e','west'),(1,'#74e8de','#148696','east')]:
    x=s*1.52
    def collar(y,r,h,col):
        return form([(y,r*.88,r*.88),(y+h*.18,r,r),(y+h*.8,r,r),(y+h,r*.87,r*.87)],col,12,.8).move(x)
    foot.extend([collar(.02,.59,.19,ink),collar(.18,.52,.62,green),
                 collar(.72,.49,.14,brass)])
    pole=parts[name]
    def sweep(path,col):
        pole.append(limb([(x+s*dx,y,0,r) for dx,y,r in path],col,12,.92))
    sweep([(0,.64,.41),(0,1.04,.43),(0,1.34,.34),(.02,2.85,.29),
           (-.01,3.54,.34)],green)
    sweep([(-.01,3.45,.34),(-.04,3.78,.34),(-.11,4.14,.36),(-.22,4.45,.38),
           (-.38,4.68,.4),(-.61,4.85,.4),(-.86,4.94,.39)],c)
    pole[-1].fade(shade,4.96,3.36)
    pole.extend([collar(3.43,.39,.14,brass),collar(1.11,.417,.08,brass)])
    # Forged caps, a bright bevel on the worn iron. The contact faces oppose each other.
    sweep([(-.71,4.89,.415),(-.8,4.93,.435),(-.91,4.96,.435)],ink)
    sweep([(-.81,4.94,.39),(-.86,4.95,.436),(-1,4.98,.436),(-1.04,4.99,.37)],'#899ca6')
    pole[-1].fade('#d1dacc',4.72,5.37)
# One GLTF node per rigid section. loadGlb merges them into one skinned draw.
data=bytearray()
doc=dict(asset={'version':'2.0'},scene=0,scenes=[{'nodes':[]}],nodes=[],meshes=[],accessors=[],bufferViews=[])
def acc(a,kind='VEC3'):
    a=np.ascontiguousarray(a,dtype='<u4' if kind=='SCALAR' else '<f4')
    i=len(doc['accessors'])
    doc['bufferViews'].append(dict(buffer=0,byteOffset=len(data),byteLength=a.nbytes))
    data.extend(a.tobytes())
    doc['accessors'].append(dict(bufferView=i,componentType=5125 if kind=='SCALAR' else 5126,count=len(a),type=kind,min=a.min(0).reshape(-1).tolist(),max=a.max(0).reshape(-1).tolist()))
    return i
total=0
for i,(name,group) in enumerate(parts.items()):
    vs=[]; ns=[]; cs=[]; fs=[]; offset=0
    for p in group:
        r=p.on(name).edges(32).split()
        vs.append(r.v); ns.append(r.n); cs.append(r.c); fs.append(r.f+offset); offset+=len(r.v)
        total+=len(r.f)
    attrs=dict(POSITION=acc(np.vstack(vs)),NORMAL=acc(np.vstack(ns)),COLOR_0=acc(np.vstack(cs)))
    doc['meshes'].append(dict(primitives=[dict(attributes=attrs,indices=acc(np.vstack(fs).ravel(),'SCALAR'))]))
    doc['scenes'][0]['nodes'].append(i); doc['nodes'].append(dict(name=name,mesh=i))
doc['buffers']=[dict(byteLength=len(data))]
j=json.dumps(doc,separators=(',',':')).encode(); j+=b' '*(-len(j)%4)
(root/'repo/levels/09/aurora/storm-gate.glb').write_bytes(struct.pack('<5I',0x46546C67,2,28+len(j)+len(data),len(j),0x4E4F534A)+j+struct.pack('<2I',len(data),0x004E4942)+data)
print(total,'triangles')
