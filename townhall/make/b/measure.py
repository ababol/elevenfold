# Measure in the road frame, including the two ends of the telescope's travel.
import json, struct
from pathlib import Path
import numpy as np
for path in sorted((Path(__file__).parent/'build').glob('hall-b-*.glb')):
    data=path.read_bytes()
    end=20+struct.unpack_from('<I',data,12)[0]
    doc=json.loads(data[20:end])
    def pos(a):
        v=doc['bufferViews'][a['bufferView']]
        return np.frombuffer(data,'<f',3*a['count'],end+8+v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,3)
    meshes={node['name']:np.vstack([pos(doc['accessors'][p['attributes']['POSITION']]) for p in doc['meshes'][node['mesh']]['primitives']]) for node in doc['nodes']}
    bounds=[meshes['House']]
    x,y,z=meshes['Track'].T
    for a in np.linspace(-1.21,-.99,101):
        s,c=np.sin(a),np.cos(a)
        bounds.append(np.stack([x*c+z*s,y,z*c-x*s-1.32],axis=1))
    v=np.vstack(bounds)
    print(path.stem,'min',v.min(0).round(3),'max',v.max(0).round(3),'width',np.ptp(v[:,0]).round(3))
    stage=int(path.stem[-1])
    assert np.isfinite(v).all()
    assert v[:,1].min()>=-.0001
    assert (8.0 if stage==2 else 5.8+1.2*stage) <= v[:,1].max() <= 6.3+1.2*stage
    assert np.ptp(v[:,0])<=6+stage
    assert v[:,2].max()<=1.6 and v[:,2].min()>=-4.2
