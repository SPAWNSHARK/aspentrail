import numpy as np, math, json, struct, os, io
from PIL import Image
from collections import defaultdict
from scipy.spatial.transform import Rotation
from pathlib import Path
P=Path(__file__).resolve().parent; A=P/'assets'; A.mkdir(exist_ok=True)
# Meter scale, +Y up +Z forward, joints in world bind pose.
B=[]
def bone(n,p,pos): B.append((n,p,np.array(pos,float))); return len(B)-1
root=bone('root',-1,(0,0,0)); hip=bone('hips',root,(0,.92,0)); spine=bone('spine',hip,(0,1.11,0)); chest=bone('chest',spine,(0,1.36,0)); neck=bone('neck',chest,(0,1.54,0)); head=bone('head',neck,(0,1.64,0))
for s,x in [('L',1),('R',-1)]:
 cl=bone('clavicle_'+s,chest,(x*.09,1.44,0)); up=bone('upper_arm_'+s,cl,(x*.205,1.43,0)); lo=bone('forearm_'+s,up,(x*.26,1.17,0)); hand=bone('hand_'+s,lo,(x*.275,.93,0));
 th=bone('thigh_'+s,hip,(x*.105,.93,0)); sh=bone('shin_'+s,th,(x*.115,.52,0)); ft=bone('foot_'+s,sh,(x*.115,.12,0)); toe=bone('toe_'+s,ft,(x*.115,.055,.115))
 for i in range(4): bone('finger%d_%s'%(i+1,s),hand,(x*(.248+i*.017),.85,.012))
 bone('thumb_'+s,hand,(x*.232,.895,.035))
J={n:i for i,(n,_,__) in enumerate(B)}; N=len(B)
# Materials: color in linear glTF, textured surfaces for cloth/leather/metal.
M=[('Graphite woven fabric',[.038,.051,.066],.1,.85,'cloth'),('Dark ballistic textile',[.018,.026,.035],.05,.93,'cloth'),('Brushed copper',[.46,.19,.075],.75,.36,'metal'),('Gunmetal ceramic',[.105,.135,.17],.45,.46,'metal'),('Carbon black seals',[.022,.025,.03],.05,.79,'cloth'),('Cyan status lights',[.025,.55,.9],.1,.26,None),('Warm brass insignia',[.68,.34,.10],.75,.34,'metal'),('Skin',[.47,.30,.21],0,.73,None),('Hair',[.045,.028,.019],0,.85,None),('Eye white',[.66,.70,.68],0,.36,None),('Iris',[.065,.16,.18],0,.28,None),('Pupil',[.008,.009,.011],0,.27,None),('Visor smoked blue',[.045,.14,.22],.6,.20,'metal'),('EVA ivory shell',[.48,.52,.54],.42,.41,'metal'),('Dark burgundy textile',[.15,.028,.034],.05,.75,'cloth')]
G=defaultdict(lambda:[[],[],[],[],[]]);
def add(group,mat,verts,faces,weights,uv=None):
 v=np.asarray(verts,float); f=np.asarray(faces,int); g=G[(group,mat)]; off=len(g[0]); g[0].extend(v); g[1].extend(f+off)
 if isinstance(weights,int): weights=[[(weights,1.)]]*len(v)
 for w in weights:
  w=sorted(w,key=lambda x:-x[1])[:4]; total=sum(q for _,q in w); g[2].append([j for j,q in w]+[0]*(4-len(w)));g[3].append([q/total for j,q in w]+[0]*(4-len(w)))
 if uv is None: uv=v[:,[0,1]]*5
 g[4].extend(uv)
def rings(group,mat,centers,radii,bones,segments=32,axes=None):
 centers=np.asarray(centers,float); v=[]; uv=[]; ww=[]; f=[]
 if axes is None: axes=(np.array([1.,0,0]),np.array([0,0,1.]))
 u,z=axes
 for i,(c,(rx,rz)) in enumerate(zip(centers,radii)):
  for k in range(segments):
   t=2*np.pi*k/segments; v.append(c+u*rx*np.cos(t)+z*rz*np.sin(t)); uv.append((k/segments*2,i/(len(centers)-1)*2)); ww.append(bones[i] if isinstance(bones,list) else [(bones,1.)])
 for i in range(len(centers)-1):
  for k in range(segments):
   a=i*segments+k;b=i*segments+(k+1)%segments;c=b+segments;d=a+segments;f.extend([(a,b,c),(a,c,d)])
 # normals face outward via cross check after generation, rings ascend y, xz angle yields outward for face winding above
 f.extend([(0,k+1,k) for k in range(1,segments-1)]); a=(len(centers)-1)*segments; f.extend([(a,a+k,a+k+1) for k in range(1,segments-1)])
 add(group,mat,v,[tuple(reversed(q)) for q in f],ww,uv)
def ell(group,mat,c,r,j,seg=24):
 # from bottom to top, rounded surface
 a=np.linspace(-np.pi/2+.012,np.pi/2-.012,17); rings(group,mat,[(c[0],c[1]+r[1]*np.sin(t),c[2]) for t in a],[(r[0]*np.cos(t),r[2]*np.cos(t)) for t in a],j,seg)
def limb(group,mat,a,b,r0,r1,j,seg=24):
 a,b=np.array(a),np.array(b); d=b-a; d=d/np.linalg.norm(d); u=np.cross(d,[0,0,1]); u=u/np.linalg.norm(u); z=np.cross(u,d); # u,z orientation consistent with +Y
 # bevelled taper
 ts=[0,.06,.22,.65,.94,1]; factors=[.76,1,1,1,1,.76]; radii=[]
 for t,k in zip(ts,factors): radii.append(tuple(k*((1-t)*np.array(r0)+t*np.array(r1))))
 rings(group,mat,[a+(b-a)*t for t in ts],radii,j,seg,(u,z))
def panel(group,mat,center,size,j,bevel=.22):
 # rounded rectangle via beveled ring, vertical
 x,y,z=center; w,h,d=np.array(size)/2; rings(group,mat,[(x,y+h*t,z) for t in [-1,-.82,.82,1]],[(w*k,d*k) for k in [.76,1,1,.76]],j,8)
def tube(group,mat,pts,r,j):
 for a,b in zip(pts,pts[1:]): limb(group,mat,a,b,(r,r),(r,r),j,10)
# one continuous underlying tailored suit, with skin weights across torso and joint rings
for group in ['uniform','explorer','eva']:
 heavy=group=='eva'; ex=group=='explorer'; k=1.10 if heavy else 1.025 if ex else 1
 ys=[.83,.9,.99,1.08,1.17,1.25,1.34,1.42,1.48,1.51]; widths=[.155,.178,.166,.145,.15,.173,.202,.205,.15,.079]; depths=[.105,.112,.10,.089,.094,.108,.125,.113,.09,.065]; ws=[[(hip,1)],[(hip,1)],[(hip,.85),(spine,.15)],[(hip,.35),(spine,.65)],[(spine,1)],[(spine,.6),(chest,.4)],[(chest,1)],[(chest,1)],[(chest,1)],[(chest,.7),(neck,.3)]]
 rings(group,0,[(0,y,0) for y in ys],[(w*k,d*k) for w,d in zip(widths,depths)],ws)
 # high collar and belt
 rings(group,4,[(0,y,0) for y in [1.475,1.485,1.53,1.54]],[(.079,.068),(.081,.071),(.076,.065),(.072,.063)],neck)
 rings(group,2,[(0,y,0) for y in [.955,.963,1.0,1.009]],[(.177*k,.117*k),(.181*k,.119*k),(.178*k,.118*k),(.173*k,.115*k)],hip)
 panel(group,3,(0,.983,.117*k),(.087,.048,.024),hip); panel(group,5,(0,.984,.132*k),(.04,.009,.008),hip)
 # shoulder panels, sleeves, thighs and boots
 for s,x in [('L',1),('R',-1)]:
  u,l,h,t,sh,ft,to=[J[q+'_'+s] for q in ['upper_arm','forearm','hand','thigh','shin','foot','toe']];
  p0=B[u][2];p1=B[l][2];p2=B[h][2];q0=B[t][2];q1=B[sh][2];q2=B[ft][2]
  # under-suit flexible joints with blended rings along limb
  def flex(a,b,c,radii,ids):
   direction=c-a;direction/=np.linalg.norm(direction); U=np.cross(direction,[0,0,1]);U/=np.linalg.norm(U);Z=np.cross(U,direction); centers=[a,a+(b-a)*.12,a+(b-a)*.55,a+(b-a)*.88,b,b+(c-b)*.13,b+(c-b)*.58,b+(c-b)*.9,c]; w=[[(ids[0],1)]]*3+[[(ids[0],.85),(ids[1],.15)],[(ids[0],.5),(ids[1],.5)],[(ids[0],.15),(ids[1],.85)]]+[[(ids[1],1)]]*3
   rings(group,0,centers,[(r*k,r*.87*k) for r in radii],w,24,(U,Z))
  flex(p0,p1,p2,[.078,.08,.065,.051,.051,.054,.055,.039,.036],[u,l]);flex(q0,q1,q2,[.10,.104,.086,.062,.06,.063,.068,.045,.043],[t,sh])
  ell(group,4,p1,(.054*k,.051*k,.054*k),l);ell(group,4,q1,(.066*k,.064*k,.065*k),sh)
  # gloves and articulated finger digits
  ell(group,4,(x*.275,.887,.015),(.042,.064,.027),h)
  for i in range(4):
   fj=J['finger%d_%s'%(i+1,s)]; pos=B[fj][2]; limb(group,4,pos,pos+[0,-.045+(abs(i-1.5)*.005),.008],(.010,.011),(.008,.009),fj,10)
   ell(group,3,pos+[0,-.005,.016],(.009,.017,.006),fj,12)
  tj=J['thumb_'+s];pos=B[tj][2];limb(group,4,pos,pos+[-x*.025,-.027,.008],(.013,.013),(.01,.01),tj,12)
  # boots with split toe and layered soles
  ell(group,4,(x*.115,.09,.047),(.066*k,.066,.137),ft);panel(group,4,(x*.115,.033,.05),(.145*k,.034,.275),ft);ell(group,3,(x*.115,.073,.12),(.062*k,.039,.075),to)
  limb(group,3,(x*.115,.145,0),(x*.115,.31,0),(.066*k,.064),(.077*k,.072),sh)
  for yy in [.165,.193,.221]: rings(group,4,[(x*.115,yy,0),(x*.115,yy+.008,0)],[(.078*k,.075),(.078*k,.075)],sh,24)
  panel(group,2,(x*.115,.244,.061),(.055,.075,.018),sh)
  # tailored seam stripes and pocket details
  tube(group,2,[(x*.18,.94,.035),(x*.19,.78,.034),(x*.17,.63,.03)],.005,t)
  panel(group,1,(x*.17,.78,.062),(.082,.15,.035),t);panel(group,3,(x*.17,.84,.079),(.075,.023,.018),t)
  panel(group,2,(x*.20,1.427,.045),(.11,.075,.145),u);panel(group,3,(x*.253,1.06,.047),(.078,.135,.038),l)
  if s=='L':
   panel(group,4,(x*.261,1.075,.078),(.088,.092,.025),l);panel(group,5,(x*.261,1.075,.093),(.065,.065,.006),l)
   for y in [1.053,1.075,1.097]: panel(group,3,(x*.261,y,.097),(.041,.004,.004),l)
  if ex or heavy:
   shell=13 if heavy else 3
   ell(group,shell,(x*.207,1.42,.003),(.105*k,.086*k,.104*k),u);panel(group,2,(x*.209,1.43,.095),(.094,.059,.023),u)
   limb(group,shell,p0+(p1-p0)*.23,p0+(p1-p0)*.82,(.089*k,.086*k),(.071*k,.070*k),u)
   limb(group,shell,p1+(p2-p1)*.17,p1+(p2-p1)*.79,(.077*k,.075*k),(.060*k,.062*k),l)
   panel(group,shell,(x*.115,.72,.095),(.125*k,.24,.06),t);ell(group,3,(x*.115,.52,.052),(.075*k,.065,.044),sh);panel(group,2,(x*.115,.522,.096),(.075,.047,.017),sh)
   panel(group,shell,(x*.115,.36,.066),(.108*k,.20,.055),sh);panel(group,5,(x*.115,.36,.095),(.035,.012,.006),sh)
 # torso design: asymmetric seam and insignia; separate hard armor chest and back for mission suit
 tube(group,2,[(0,1.016,.10*k),(0,1.16,.103*k),(0,1.29,.118*k),(0,1.48,.085*k)],.005,chest)
 for x in [-1,1]:
  tube(group,2,[(x*.066,1.49,.072),(x*.145,1.42,.105*k),(x*.186,1.40,.084*k)],.008,chest)
  panel(group,1,(x*.12,1.26,.104*k),(.10,.065,.018),chest)
 if ex or heavy:
  shell=13 if heavy else 3
  for x in [-1,1]:
   ell(group,shell,(x*.087,1.365,.095*k),(.105*k,.105,.055*k),chest);panel(group,2,(x*.102,1.415,.15*k),(.12,.025,.012),chest)
   for y in [1.11,1.17,1.23]: panel(group,3,(x*.08,y,.098*k),(.13,.045,.035),spine)
  panel(group,3,(0,1.32,-.13*k),(.28*k,.32,.11*k),chest);panel(group,2,(0,1.32,-.196*k),(.21,.22,.05),chest)
  for x in [-1,1]:
   limb(group,3,(x*.125,1.15,-.14),(x*.125,1.42,-.14),(.045*k,.045),(.045*k,.045),chest);panel(group,5,(x*.125,1.32,-.192),(.025,.11,.012),chest)
  if heavy:
   for x in [-1,1]: tube(group,4,[(x*.12,1.45,-.15),(x*.18,1.52,-.06),(x*.12,1.56,.04)],.021,chest)
 # four-point rank star, actual geometry not text
 cx=-.105;cy=1.39;cz=.128*k+(.035 if ex or heavy else 0)
 v=[(cx,cy,cz+.004)]+[(cx+dx,cy+dy,cz) for dx,dy in [(0,.027),(.007,.007),(.025,0),(.007,-.007),(0,-.027),(-.007,-.007),(-.025,0),(-.007,.007)]]
 add(group,6,v,[(0,((i+1)%8)+1,i+1) for i in range(8)],chest)
# human head, visible in uniform/explorer open configuration
ell('face',7,(0,1.56,0),(.058,.078,.061),neck)
# sculpt head profile: jaw, cheek, brow, skull. forward offset shaped rings
rings('face',7,[(0,y,z) for y,z in [(1.594,.025),(1.61,.02),(1.64,.008),(1.67,0),(1.70,-.004),(1.735,-.006),(1.77,-.005),(1.793,-.008)]],[(.038,.045),(.059,.061),(.075,.074),(.079,.081),(.077,.082),(.074,.079),(.055,.06),(.018,.025)],head,40)
for x in [-1,1]:
 ell('face',7,(x*.079,1.667,0),(.015,.028,.014),head,20);ell('face',7,(x*.084,1.668,.008),(.007,.017,.007),head,16)
 ell('face',9,(x*.032,1.688,.072),(.022,.009,.010),head,24);ell('face',10,(x*.032,1.688,.081),(.009,.009,.0035),head,20);ell('face',11,(x*.032,1.688,.084),(.004,.005,.002),head,16)
 tube('face',8,[(x*.013,1.706,.077),(x*.032,1.709,.079),(x*.05,1.705,.073)],.0035,head)
 ell('face',7,(x*.019,1.663,.078),(.012,.01,.01),head)
ell('face',7,(0,1.67,.083),(.012,.025,.016),head);ell('face',7,(0,1.656,.095),(.014,.010,.012),head);ell('face',14,(0,1.629,.077),(.023,.0035,.004),head)
# hair cap partial sphere with hairline, not full helmet
rings('face',8,[(0,y,z) for y,z in [(1.715,-.012),(1.744,-.01),(1.776,-.01),(1.799,-.01),(1.807,-.01)]],[(.083,.085),(.082,.087),(.066,.071),(.038,.045),(.005,.006)],head,40)
for x in [-1,1]: ell('face',8,(x*.069,1.704,-.021),(.014,.04,.045),head)
# removable explorer helmet and sealed EVA helmet, each shaped visor and neck seal
for group,heavy in [('explorer_helmet',False),('eva_helmet',True)]:
 k=1.13 if heavy else 1; shell=13 if heavy else 3
 ell(group,shell,(0,1.694,-.007),(.104*k,.132*k,.107*k),head,40)
 # front visor curved patch: elliptical spherical front section
 verts=[];faces=[];uv=[];nx=28;ny=14
 for i in range(ny+1):
  a=-.43+.99*i/ny
  for q in range(nx+1):
   b=-1.08+2.16*q/nx;verts.append((.114*k*np.cos(a)*np.sin(b),1.69+.127*k*np.sin(a),-.007+.122*k*np.cos(a)*np.cos(b)));uv.append((q/nx,i/ny))
 for i in range(ny):
  for q in range(nx):
   a=i*(nx+1)+q; faces.extend([(a,a+1,a+nx+2),(a,a+nx+2,a+nx+1)])
 add(group,12,verts,faces,head,uv)
 for x in [-1,1]:
  ell(group,2,(x*.1*k,1.69,0),(.018,.052,.047),head);ell(group,3,(x*.115*k,1.69,0),(.009,.031,.03),head);panel(group,5,(x*.111*k,1.67,.035),(.014,.025,.01),head)
 panel(group,2,(0,1.605,.073*k),(.115*k,.055,.065),head);panel(group,5,(0,1.611,.111*k),(.055,.009,.005),head)
 rings(group,4,[(0,y,0) for y in [1.52,1.53,1.56,1.57]],[(.081*k,.072*k),(.091*k,.08*k),(.091*k,.08*k),(.083*k,.073*k)],neck)
# glTF binary utilities
D={'asset':{'version':'2.0','generator':'Wayfarer procedural character workshop'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[],'meshes':[],'skins':[],'animations':[],'materials':[],'textures':[],'images':[],'samplers':[{'wrapS':10497,'wrapT':10497,'magFilter':9729,'minFilter':9987}],'bufferViews':[],'accessors':[],'buffers':[{'byteLength':0}]}; data=bytearray()
def view(raw,target=None):
 while len(data)%4:data.append(0)
 o=len(data);data.extend(raw);v={'buffer':0,'byteOffset':o,'byteLength':len(raw)}
 if target:v['target']=target
 D['bufferViews'].append(v);return len(D['bufferViews'])-1
def acc(arr,typ,ctype=5126,target=None,bounds=False):
 arr=np.ascontiguousarray(arr,dtype={5126:'<f4',5125:'<u4',5123:'<u2'}[ctype]);a={'bufferView':view(arr.tobytes(),target),'componentType':ctype,'count':len(arr),'type':typ}
 if bounds:a.update(min=np.atleast_1d(arr.min(axis=0)).tolist(),max=np.atleast_1d(arr.max(axis=0)).tolist())
 D['accessors'].append(a);return len(D['accessors'])-1
rng=np.random.default_rng(812);y,x=np.mgrid[:256,:256]
for tex in ['cloth','metal']:
 if tex=='cloth': val=205+12*np.sin(x*2*np.pi/4)*np.sin(y*2*np.pi/4)+rng.normal(0,8,(256,256))
 else: val=225+7*np.sin(y*2*np.pi/9)+rng.normal(0,4,(256,256))+rng.normal(0,5,(256,1))
 im=Image.fromarray(np.uint8(np.clip(val,0,255))).convert('RGB');buf=io.BytesIO();im.save(buf,format='PNG');D['images'].append({'bufferView':view(buf.getvalue()),'mimeType':'image/png','name':tex});D['textures'].append({'source':len(D['images'])-1,'sampler':0})
for name,col,metal,rough,tex in M:
 p={'baseColorFactor':col+[1],'metallicFactor':metal,'roughnessFactor':rough}
 if tex:p['baseColorTexture']={'index':0 if tex=='cloth' else 1}
 m={'name':name,'pbrMetallicRoughness':p,'doubleSided':True}
 if name=='Cyan status lights':m['emissiveFactor']=[.015,.55,.9]
 D['materials'].append(m)
D['nodes'].append({'name':'WayfarerCharacter','children':[1]})
for i,(n,p,pos) in enumerate(B):
 node={'name':n,'translation':(pos-(B[p][2] if p>=0 else 0)).tolist()};kids=[j+1 for j,(_,parent,__) in enumerate(B) if parent==i]
 if kids:node['children']=kids
 D['nodes'].append(node)
ib=np.repeat(np.eye(4)[None,:,:],N,axis=0);ib[:,:3,3]=-np.array([b[2] for b in B]);D['skins'].append({'name':'Shared humanoid rig','inverseBindMatrices':acc(ib.transpose(0,2,1).reshape(N,16),'MAT4'),'joints':list(range(1,N+1)),'skeleton':1})
for group in sorted({g for g,m in G}):
 prim=[]
 for (g,m),(v,f,j,w,uv) in G.items():
  if g!=group:continue
  v=np.array(v);f=np.array(f);n=np.zeros_like(v);cross=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])
  for k in range(3):np.add.at(n,f[:,k],cross)
  n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-10)
  prim.append({'attributes':{'POSITION':acc(v,'VEC3',target=34962,bounds=True),'NORMAL':acc(n,'VEC3',target=34962),'TEXCOORD_0':acc(uv,'VEC2',target=34962),'JOINTS_0':acc(j,'VEC4',5123,34962),'WEIGHTS_0':acc(w,'VEC4',target=34962)},'indices':acc(f.ravel(),'SCALAR',5125,34963),'material':m})
 D['meshes'].append({'name':group,'primitives':prim});D['nodes'].append({'name':'outfit_'+group,'mesh':len(D['meshes'])-1,'skin':0,'extras':{'outfit':group}});D['nodes'][0]['children'].append(len(D['nodes'])-1)
# animations: local rotations in degrees, in-place locomotion, procedural poses
# motion curves keyed as dictionaries of joint rotation euler xyz; root hip vertical offsets

def clip(name,frames,dur):
 times=np.linspace(0,dur,len(frames)); ti=acc(times,'SCALAR',bounds=True); sam=[];ch=[]
 keys=set().union(*(f.keys() for f in frames))
 for n in sorted(keys):
  if n=='hip_offset': idx=hip;path='translation'; vals=[B[hip][2]-B[root][2]+np.array(f.get(n,[0,0,0])) for f in frames];typ='VEC3'
  else:idx=J[n];path='rotation';vals=Rotation.from_euler('xyz',[f.get(n,[0,0,0]) for f in frames],degrees=True).as_quat();typ='VEC4'
  out=acc(vals,typ);sam.append({'input':ti,'output':out,'interpolation':'LINEAR'});ch.append({'sampler':len(sam)-1,'target':{'node':idx+1,'path':path}})
 D['animations'].append({'name':name,'samplers':sam,'channels':ch})
def cycle(name,dur,amp,arm,knee,bob,lean=0,side=0,reverse=1):
 frames=[]
 for i in range(17):
  a=i*2*np.pi/16; f={'hip_offset':[0,bob*(1-np.cos(2*a))/2+(-.23 if name=='CrouchWalk' else 0),0],'spine':[lean,0,0],'chest':[0,3*np.sin(a),0]}
  for s,sg in [('L',1),('R',-1)]:
   v=np.sin(a)*sg;f['thigh_'+s]=[amp*v*reverse+(-40 if name=='CrouchWalk' else 0),0,side*sg*np.cos(a)];f['shin_'+s]=[max(0,-v)*knee+(58 if name=='CrouchWalk' else 0),0,0];f['foot_'+s]=[-max(0,-v)*knee*.35,0,0];f['upper_arm_'+s]=[-arm*v,0,sg*5];f['forearm_'+s]=[-12-max(0,v)*20,0,0]
  frames.append(f)
 clip(name,frames,dur)
clip('Idle',[{'chest':[0,0,0],'head':[0,0,0]},{'chest':[1.3,0,0],'head':[0,3,0]},{'chest':[0,0,0],'head':[0,0,0]}],3.4)
for args in [('Walk',1.04,30,22,50,.028,3),('Run',.67,47,42,83,.065,13),('WalkBack',1.14,24,18,40,.022,0,0,-1),('StrafeLeft',1.1,11,12,35,.02,0,21),('StrafeRight',1.1,11,12,35,.02,0,-21),('StairUp',1.18,43,19,78,.04,9),('StairDown',1.2,29,17,62,.02,5),('CrouchWalk',1.25,18,13,45,-.04,19)]:cycle(*args)
def pose(hipy=0,th=0,sh=0,sp=0,up=0,lo=0):
 f={'hip_offset':[0,hipy,0],'spine':[sp,0,0]}
 for s in ['L','R']:f.update({'thigh_'+s:[th,0,0],'shin_'+s:[sh,0,0],'upper_arm_'+s:[up,0,0],'forearm_'+s:[lo,0,0]})
 return f
clip('Jump',[pose(),pose(-.11,-25,48,12,-16,-25),pose(0,-12,25,3,-40,-20),pose(0,-16,36,3,-20,-32),pose(-.13,-30,55,12,-13,-20),pose()],.92)
clip('Crouch',[pose(),pose(-.29,-51,87,22,-18,-33),pose(-.29,-51,87,22,-18,-33)],.65)
clip('Sit',[pose(),pose(-.14,-42,65,15,-12,-40),pose(-.42,-88,90,0,-15,-65)],1.2)
clip('Seated',[pose(-.42,-88,90,0,-15,-65),pose(-.42,-88,90,1,-15,-67),pose(-.42,-88,90,0,-15,-65)],2.8)
clip('StandUp',[pose(-.42,-88,90,0,-15,-65),pose(-.14,-42,65,15,-12,-40),pose()],1.1)
for name,rotation,dur in [('ConsoleUse',[-70,0,-8],1.6),('DoorInteract',[-65,0,-12],.8),('PickUp',[-48,0,-12],1.3),('PetCat',[-35,0,-10],2.2),('TalkGesture',[-30,0,-17],1.6),('WristComputer',[-50,0,12],1.5),('GrabDrink',[-64,0,-9],1.4),('Wave',[-125,0,-20],1.5)]:
 side='L' if name=='WristComputer' else 'R'; bend=name in ['PickUp','PetCat'];f=pose(-.28 if bend else 0,-46 if bend else 0,79 if bend else 0,35 if bend else 3);f['upper_arm_'+side]=rotation;f['forearm_'+side]=[-40 if not bend else -15,0,0];f2={**f,'forearm_'+side:[-55 if not bend else -27,0,0]};clip(name,[pose(),f,f2,f,pose()],dur)
# keep default preview as uniform only via default glTF scene, second scene containing all outfit nodes for integration.
# Separate scene roots share skeleton; loader clones shared roots; adapter uses only scene 1. For robust direct loading, use single scene and explicit visibility.
D['extras']={'outfits':['uniform','explorer','eva'],'defaultOutfit':'uniform','note':'Set outfit node visibility using player-visuals.mjs immediately after loading.'}
D['buffers'][0]['byteLength']=len(data);raw=json.dumps(D,separators=(',',':')).encode();raw+=b' '*((-len(raw))%4);data.extend(b'\0'*((-len(data))%4));out=struct.pack('<4sII',b'glTF',2,12+8+len(raw)+8+len(data))+struct.pack('<I4s',len(raw),b'JSON')+raw+struct.pack('<I4s',len(data),b'BIN\0')+data;(A/'wayfarer-player.glb').write_bytes(out)
print('bones',N,'verts',sum(len(g[0]) for g in G.values()),'triangles',sum(len(g[1]) for g in G.values()),'animations',len(D['animations']),'bytes',len(out))
# simple standalone preview meshes for selected outfit, export same rig model but scene root contains selected meshes only
for group in ['uniform','explorer','eva']:
 selected={group,'face'} if group!='eva' else {group,'eva_helmet'}
 D['nodes'][0]['children']=[1]+[i for i,n in enumerate(D['nodes']) if n.get('extras',{}).get('outfit') in selected];r=json.dumps(D,separators=(',',':')).encode();r+=b' '*((-len(r))%4);p=struct.pack('<4sII',b'glTF',2,12+8+len(r)+8+len(data))+struct.pack('<I4s',len(r),b'JSON')+r+struct.pack('<I4s',len(data),b'BIN\0')+data
 # not bundle these redundant GLBs; adapter provides visibility
# static data summary
(P/'asset-manifest.json').write_text(json.dumps({'version':1,'asset':'assets/wayfarer-player.glb','height_m':1.807,'forward':'+Z','up':'+Y','outfits':['uniform','explorer','eva'],'clips':[a['name'] for a in D['animations']],'joints':[x[0] for x in B]},indent=2))
