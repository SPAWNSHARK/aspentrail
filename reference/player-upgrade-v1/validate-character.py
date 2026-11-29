import json,struct, numpy as np
from pathlib import Path
p=Path(__file__).resolve().parent/'assets'/'wayfarer-player.glb';b=p.read_bytes(); magic,version,size=struct.unpack_from('<4sII',b); assert magic==b'glTF' and version==2 and size==len(b); n,t=struct.unpack_from('<I4s',b,12);assert t==b'JSON'; d=json.loads(b[20:20+n]);o=20+n; bn,t=struct.unpack_from('<I4s',b,o);assert t==b'BIN\0' and bn==len(b)-o-8; raw=b[o+8:]
for v in d['bufferViews']: assert v.get('byteOffset',0)+v['byteLength']<=len(raw)
def read(i):
 a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];typ={5126:'<f4',5125:'<u4',5123:'<u2'}[a['componentType']];k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']];return np.frombuffer(raw,dtype=typ,count=a['count']*k,offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,k)
joints=d['skins'][0]['joints'];assert len(joints)==32; assert len(d['animations'])==22
for m in d['meshes']:
 for p in m['primitives']:
  a=p['attributes'];v=read(a['POSITION']);w=read(a['WEIGHTS_0']);j=read(a['JOINTS_0']);norm=read(a['NORMAL']);i=read(p['indices']);assert np.isfinite(v).all() and np.isfinite(norm).all();assert len(v)==len(w)==len(j)==len(norm);assert (j<len(joints)).all() and np.allclose(w.sum(1),1);assert i.max()<len(v)
for anim in d['animations']:
 for s in anim['samplers']:
  t=read(s['input']); out=read(s['output']);assert np.all(np.diff(t[:,0])>0) and len(t)==len(out) and np.isfinite(out).all();
  if out.shape[1]==4: assert np.allclose(np.linalg.norm(out,axis=1),1,atol=1e-5)
print('PASS: GLB container, byte ranges, 32-joint skin, indices, finite normals, normalized weights, 22 animation sampler timings and unit quaternions.')
