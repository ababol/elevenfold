"""Copy the original Dawn head into the driver's bind hierarchy without resampling any vertices.
Run after horses_king.py with python3 own-src/horses_laugh.py."""
import json,struct
def read(name):
 b=open('own/'+name+'.glb','rb').read()
 n=struct.unpack_from('<I',b,12)[0]
 return json.loads(b[20:20+n]),b[28+n:]
g,buf=read('horses-driver')
face,fbuf=read('dawn-risen')
out=dict(asset=g['asset'],extensionsUsed=g['extensionsUsed'],scene=0,scenes=[{'nodes':[]}],nodes=[],materials=[],meshes=[],accessors=[],bufferViews=[])
data=bytearray()
def copy_nodes(src,raw,roots):
 mats={};attrs={}
 def attr(i):
  if i not in attrs:
   a=src['accessors'][i].copy()
   v=src['bufferViews'][a['bufferView']].copy()
   s=v.get('byteOffset',0);v['byteOffset']=len(data)
   data.extend(raw[s:s+v['byteLength']]);data.extend(bytes(-len(data)%4))
   a['bufferView']=len(out['bufferViews']);out['bufferViews'].append(v)
   attrs[i]=len(out['accessors']);out['accessors'].append(a)
  return attrs[i]
 def node(i):
  n=src['nodes'][i].copy()
  if 'mesh' in n:
   m=src['meshes'][n['mesh']]
   for p in m['primitives']:
    j=p['material']
    if j not in mats:
     mat=src['materials'][j];mats[j]=len(out['materials']);out['materials'].append(mat)
     if mat['name'] in ['rose cloth','mulberry silk']:
      mat['pbrMetallicRoughness']['baseColorFactor']=[.99,.322,.385,1] if mat['name']=='rose cloth' else [.74,.194,.317,1]
    p.update(indices=attr(p['indices']),attributes={k:attr(a) for k,a in p['attributes'].items()},material=mats[j])
   n['mesh']=len(out['meshes']);out['meshes'].append(m)
  if n['name']=='head':n['children']=head
  elif 'children' in n:n['children']=[node(j) for j in n['children']]
  out['nodes'].append(n);return len(out['nodes'])-1
 return [node(i) for i in roots]
head=copy_nodes(face,fbuf,[i for i,n in enumerate(face['nodes']) if n['name'] in ['neck','jaw','irisL','irisR','beardL','beardR']])
out['scenes'][0]['nodes']=copy_nodes(g,buf,g['scenes'][0]['nodes'])
out['buffers']=[dict(byteLength=len(data))]
meta=json.dumps(out,separators=(',',':')).encode();meta+=b' '*(-len(meta)%4)
open('own/horses-sun.glb','wb').write(struct.pack('<4sIII4s',b'glTF',2,len(data)+len(meta)+28,len(meta),b'JSON')+meta+struct.pack('<I4s',len(data),b'BIN\0')+data)
