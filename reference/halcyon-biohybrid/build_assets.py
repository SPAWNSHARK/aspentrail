import numpy as np, trimesh as tm, struct, json, math, os, pathlib, zipfile
from collections import defaultdict
ROOT=pathlib.Path(__file__).parent
TAU=2*math.pi
MATS={
 'titanium':([.19,.23,.27,1],.82,.36,None), 'black':([.045,.065,.085,1],.65,.47,None),
 'bronze':([.58,.32,.13,1],.83,.34,None),'steel':([.48,.57,.62,1],.8,.27,None),
 'rubber':([.026,.035,.041,1],.05,.85,None),'cyan':([.03,.5,.66,1],.25,.28,[.035,.65,.85]),
 'amber':([.75,.32,.055,1],.3,.32,[.9,.29,.04]),'glass':([.24,.64,.72,.16],0,.18,None),
 'fluid':([.12,.58,.62,.12],0,.25,None),'brain':([.66,.39,.31,1],0,.64,None),
 'artery':([.53,.13,.09,1],.1,.48,None),'vein':([.15,.31,.56,1],.15,.45,None),
 'screen':([.025,.12,.17,1],.15,.3,[.015,.12,.18]), 'green':([.06,.52,.30,1],.2,.3,[.035,.6,.24]),
 'ivory':([.72,.76,.72,1],.2,.48,None), 'gold':([.72,.48,.19,1],.75,.35,None)
}

def translate(m,p): m.apply_translation(p); return m

def box(d,p=(0,0,0)):
 m=tm.creation.box(extents=d); m.unmerge_vertices(); return translate(m,p)
def cyl(r,h,p=(0,0,0),axis=(0,1,0),n=32):
 m=tm.creation.cylinder(radius=r,height=h,sections=n); m.apply_transform(tm.geometry.align_vectors([0,0,1],axis)); return translate(m,p)
def sphere(r,p=(0,0,0),scale=(1,1,1),sub=2):
 m=tm.creation.icosphere(subdivisions=sub,radius=r); m.apply_scale(scale); return translate(m,p)
def rod(a,b,r,n=16):
 a,b=np.array(a),np.array(b); v=b-a; return cyl(r,np.linalg.norm(v),(a+b)/2,v/np.linalg.norm(v),n)
def ring(r,t,p=(0,0,0),axis=(0,1,0),n=48,k=8):
 u=np.arange(n)*TAU/n; v=np.arange(k)*TAU/k
 a,b=np.meshgrid(u,v,indexing='ij'); verts=np.stack([(r+t*np.cos(b))*np.cos(a),(r+t*np.cos(b))*np.sin(a),t*np.sin(b)],-1).reshape(-1,3)
 faces=[]
 for i in range(n):
  for j in range(k):
   x=i*k+j;y=((i+1)%n)*k+j;z=((i+1)%n)*k+(j+1)%k;w=i*k+(j+1)%k;faces.extend([(x,y,z),(x,z,w)])
 m=tm.Trimesh(verts,faces,process=False);m.apply_transform(tm.geometry.align_vectors([0,0,1],axis));return translate(m,p)
def shell(r,h,p=(0,0,0),n=64):
 verts=[(r*math.cos(i*TAU/n),y,r*math.sin(i*TAU/n)) for y in [-h/2,h/2] for i in range(n)]
 f=[]
 for i in range(n):
  j=(i+1)%n;f.extend([(i,i+n,j+n),(i,j+n,j)])
 return translate(tm.Trimesh(verts,f,process=False),p)

def q(axis,theta):
 axis=np.array(axis)/np.linalg.norm(axis);return [*(axis*math.sin(theta/2)),math.cos(theta/2)]
class Asset:
 def __init__(self,name): self.name=name;self.parts=defaultdict(list);self.nodes={'root':{'name':name}};self.parents={};self.anims=[]
 def node(self,name,p=(0,0,0),parent='root'): self.nodes[name]={'name':name,'translation':list(p)};self.parents[name]=parent;return name
 def add(self,mat,mesh,node='root'): self.parts[(node,mat)].append(mesh)
 def b(self,mat,d,p=(0,0,0),node='root'): self.add(mat,box(d,p),node)
 def c(self,mat,r,h,p=(0,0,0),axis=(0,1,0),node='root',n=32): self.add(mat,cyl(r,h,p,axis,n),node)
 def s(self,mat,r,p=(0,0,0),scale=(1,1,1),node='root',sub=2): self.add(mat,sphere(r,p,scale,sub),node)
 def r(self,mat,r,t,p=(0,0,0),axis=(0,1,0),node='root',n=48): self.add(mat,ring(r,t,p,axis,n),node)
 def pipe(self,mat,pts,r=.035,node='root'):
  for a,b in zip(pts[:-1],pts[1:]): self.add(mat,rod(a,b,r),node)
  for p in pts[1:-1]:self.s(mat,r,p,node=node,sub=1)
 def glass(self,r,h,p,node='root'): self.add('glass',shell(r,h,p),node)
 def anim(self,name,tracks): self.anims.append((name,tracks))
 def export(self,folder):
  folder=ROOT/folder;folder.mkdir(exist_ok=True)
  doc={'asset':{'version':'2.0','generator':'Halcyon modular procedural asset builder'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[],'meshes':[],'materials':[],'bufferViews':[],'accessors':[],'buffers':[{}]};blob=bytearray(); ids={key:i for i,key in enumerate(self.nodes)};doc['nodes']=[dict(v) for v in self.nodes.values()]
  for child,par in self.parents.items():doc['nodes'][ids[par]].setdefault('children',[]).append(ids[child])
  used={}
  def accessor(arr,typ,component,target=None,bounds=False):
   while len(blob)%4:blob.append(0)
   off=len(blob); arr=np.ascontiguousarray(arr); blob.extend(arr.tobytes()); view={'buffer':0,'byteOffset':off,'byteLength':arr.nbytes};
   if target:view['target']=target
   doc['bufferViews'].append(view);acc={'bufferView':len(doc['bufferViews'])-1,'componentType':component,'count':len(arr),'type':typ}
   if bounds:acc.update(min=np.min(arr,axis=0).reshape(-1).tolist(),max=np.max(arr,axis=0).reshape(-1).tolist())
   doc['accessors'].append(acc);return len(doc['accessors'])-1
  def material(name):
   if name in used:return used[name]
   color,metal,rough,em=MATS[name];m={'name':name,'pbrMetallicRoughness':{'baseColorFactor':color,'metallicFactor':metal,'roughnessFactor':rough}}
   if color[3]<1:m.update(alphaMode='BLEND',doubleSided=False)
   if em:m['emissiveFactor']=em
   used[name]=len(doc['materials']);doc['materials'].append(m);return used[name]
  triangles=0
  for node in self.nodes:
   prim=[]
   for (nd,mat),meshes in self.parts.items():
    if nd!=node:continue
    mesh=tm.util.concatenate(meshes);v=np.asarray(mesh.vertices,dtype='<f4');norm=np.asarray(mesh.vertex_normals,dtype='<f4');f=np.asarray(mesh.faces,dtype='<u4').reshape(-1);triangles+=len(mesh.faces)
    prim.append({'attributes':{'POSITION':accessor(v,'VEC3',5126,34962,True),'NORMAL':accessor(norm,'VEC3',5126,34962)},'indices':accessor(f,'SCALAR',5125,34963),'material':material(mat)})
   if prim:doc['nodes'][ids[node]]['mesh']=len(doc['meshes']);doc['meshes'].append({'name':node,'primitives':prim})
  if self.anims:
   doc['animations']=[]
   for name,tracks in self.anims:
    anim={'name':name,'samplers':[],'channels':[]}
    for node,path,times,values in tracks:
     ta=accessor(np.array(times,dtype='<f4'),'SCALAR',5126,bounds=True);va=accessor(np.array(values,dtype='<f4'),'VEC4' if path=='rotation' else 'VEC3',5126)
     anim['channels'].append({'sampler':len(anim['samplers']),'target':{'node':ids[node],'path':path}});anim['samplers'].append({'input':ta,'output':va,'interpolation':'LINEAR'})
    doc['animations'].append(anim)
  doc['buffers'][0]['byteLength']=len(blob);js=json.dumps(doc,separators=(',',':')).encode();js+=b' '*((-len(js))%4);blob+=b'\0'*((-len(blob))%4)
  path=folder/(self.name+'.glb');path.write_bytes(struct.pack('<4sII',b'glTF',2,12+8+len(js)+8+len(blob))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(blob),b'BIN\0')+blob)
  loaded=tm.load(path,force='scene');bounds=loaded.bounds.tolist();return {'file':str(path.relative_to(ROOT)),'triangles':triangles,'bytes':path.stat().st_size,'bounds_m':np.round(bounds,3).tolist(),'animations':[n for n,t in self.anims],'nodes':list(self.nodes)}

A='A_Biological'; B='B_Robotic_Archive'; C='C_Transport'; D='D_Core_Abyss'; manifest=[]
def save(a,f):
 x=a.export(f);manifest.append(x);print(x['file'],x['triangles'],x['bytes'],flush=True)
def plinth(a,w,d,h=.16):
 a.b('black',(w,h,d),(0,h/2,0));a.b('titanium',(w*.97,.045,d*.96),(0,h,0));a.b('bronze',(w*.92,.035,d*.94),(0,h+.038,0))
def screen(a,w,h,p):
 x,y,z=p;a.b('black',(w+.05,h+.05,.055),p);a.b('screen',(w,h,.012),(x,y,z+.034));a.b('cyan',(w*.72,.008,.008),(x,y+h*.35,z+.043));
 for i in range(4):a.b('cyan' if i%2==0 else 'steel',(w*(.25+.08*i),.008,.009),(x-w*.32+w*(.25+.08*i)/2,y+h*.16-i*h*.16,z+.044))
def vessel(a,r,h,p,liquid='cyan'):
 x,y,z=p;a.glass(r,h,(x,y,z));a.c('titanium',r*1.12,.12,(x,y-h/2,z));a.c('titanium',r*1.12,.12,(x,y+h/2,z));a.r('bronze',r,.024,(x,y-h/2+.08,z));a.r('bronze',r,.024,(x,y+h/2-.08,z));a.c(liquid,r*.29,h*.85,(x,y,z),n=16)
 for i in range(3):
  t=TAU*i/3;a.c('steel',.026,h,(x+r*math.cos(t),y,z+r*math.sin(t)),n=12)
# Chamber: dual lobed procedural cortex, no external textures
x=Asset('halcyon_brain_chamber');x.c('black',1.15,.22,(0,.11,0),n=64);x.c('titanium',1.12,.13,(0,.29,0),n=64);x.r('bronze',1.08,.048,(0,.37,0),n=64);x.r('cyan',1.02,.021,(0,.41,0),n=64);x.glass(1.04,2.43,(0,1.65,0));x.c('titanium',1.13,.18,(0,2.96,0),n=64);x.c('black',.97,.12,(0,3.11,0),n=48);x.r('bronze',1.08,.045,(0,2.86,0),n=64);x.r('cyan',1.0,.024,(0,2.83,0),n=64)
for i in range(6):
 t=i*TAU/6;px,pz=1.08*math.cos(t),1.08*math.sin(t);x.c('steel',.044,2.48,(px,1.63,pz),n=12);x.c('bronze',.075,.16,(px,.49,pz),n=12);x.c('bronze',.075,.16,(px,2.77,pz),n=12)
# smooth grooved cortex: high resolution but only ~14k triangles
for side in [-1,1]:
 n=88;k=48;vs=[];fs=[]
 for j in range(k+1):
  phi=math.pi*j/k
  for i in range(n):
   th=TAU*i/n;f1=math.sin(11*th+2.2*math.sin(4*phi)+1.8*math.sin(3*th-6*phi));f2=math.sin(19*phi+2*math.sin(7*th));r=1+.035*f2-.075*math.exp(-((f1+.9)/.20)**2)-.028*math.exp(-((f2+.94)/.20)**2)
   vs.append((side*.32+.32*r*math.sin(phi)*math.cos(th),1.81+.40*r*math.cos(phi),.63*r*math.sin(phi)*math.sin(th)))
 for j in range(k):
  for i in range(n):
   a=j*n+i;b=j*n+(i+1)%n;c=(j+1)*n+(i+1)%n;d=(j+1)*n+i;fs.extend([(a,d,c),(a,c,b)])
 m=tm.Trimesh(vs,fs,process=True);m.fix_normals();x.add('brain',m)
x.s('brain',.22,(0,1.48,-.35),(.85,.8,1.1));x.s('brain',.12,(0,1.30,-.22),(.7,1.7,.75));x.c('steel',.19,.64,(0,.72,0));x.c('cyan',.10,.57,(0,1.04,0));x.r('bronze',.22,.04,(0,.98,0));
for i in range(6):
 t=i*TAU/6;px,pz=.77*math.cos(t),.77*math.sin(t);x.pipe('artery' if i%2==0 else 'vein',[(px,.43,pz),(px,.72,pz),(px*.55,1.15,pz*.55),(px*.35,1.53,pz*.45)],.027);x.pipe('steel',[(px,2.83,pz),(px*.82,2.55,pz*.82),(px*.63,2.22,pz*.6)],.019)
for i in range(12):
 t=i*TAU/12;x.b('amber',(.09,.045,.09),(.99*math.cos(t),.33,.99*math.sin(t)))
save(x,A)
# pump assembly
x=Asset('perfusion_pump');plinth(x,1.05,.65);x.b('titanium',(.83,.49,.46),(0,.42,0));x.c('bronze',.255,.17,(0,.46,.28),(0,0,1));x.c('black',.21,.045,(0,.46,.38),(0,0,1));x.r('steel',.22,.022,(0,.46,.41),(0,0,1));rot=x.node('pump_rotor',(0,.46,.42));x.c('steel',.07,.07,node=rot,axis=(0,0,1));
for i in range(6):
 t=i*TAU/6;x.add('cyan',rod((.075*math.cos(t),.075*math.sin(t),0),(.18*math.cos(t+.32),.18*math.sin(t+.32),0),.027,12),rot)
x.anim('pump_cycle',[(rot,'rotation',[0,.5,1,1.5,2],[q((0,0,1),t) for t in np.linspace(0,TAU,5)])]);x.pipe('bronze',[(-.36,.52,0),(-.48,.52,0),(-.48,.88,0),(-.24,.88,0)],.07);x.pipe('steel',[(.35,.52,0),(.49,.52,0),(.49,.88,0),(.25,.88,0)],.07);x.b('amber',(.25,.035,.03),(0,.76,.24));save(x,A)
for name,kind in [('membrane_oxygenator','oxygen'),('nutrient_reservoir','nutrient'),('metabolic_filter','filter'),('thermal_regulator','thermal'),('neural_interface','neural'),('digital_coprocessor','server')]:
 x=Asset(name);plinth(x,.95,.65);x.b('titanium',(.87,.12,.57),(0,1.38,0));
 for px in [-.40,.40]:
  for pz in [-.25,.25]:x.b('steel',(.055,1.19,.055),(px,.78,pz));x.b('bronze',(.09,.09,.09),(px,1.30,pz))
 if kind in ['oxygen','nutrient','filter']:
  count=3 if kind=='filter' else 2
  for j in range(count):
   px=(j-(count-1)/2)*(.25 if count==3 else .36);vessel(x,.105 if count==3 else .145,.79,(px,.83,0),'green' if kind=='nutrient' else 'cyan');x.pipe('bronze',[(px,1.28,0),(px,1.48,0),(px,1.48,-.18)],.032)
  x.pipe('steel',[(-.38,.32,0),(.38,.32,0),(.38,1.22,0)],.037);screen(x,.39,.17,(0,.33,.30))
 elif kind=='thermal':
  x.b('black',(.65,1.04,.3),(0,.80,-.05));
  for j in range(10):x.b('steel',(.59,.042,.26),(0,.37+j*.091,.05));
  pts=[(.32*math.cos(t),.35+(.86*i/100),.17+.10*math.sin(t)) for i,t in enumerate(np.linspace(0,TAU*5,101))];x.pipe('bronze',pts,.018);screen(x,.38,.14,(0,1.27,.28))
 else:
  x.b('black',(.66,1.07,.4),(0,.79,-.03));
  for j in range(7):
   yy=.34+j*.14;x.b('titanium',(.61,.105,.045),(0,yy,.20));x.b('cyan',(.27,.012,.016),(-.10,yy,.23));x.b('amber',(.025,.025,.016),(.23,yy,.23));
   for k in range(3):x.b('black',(.035,.024,.012),(.05+k*.044,yy,.23))
  if kind=='neural':
   for j in range(5):x.pipe('cyan',[(-.30+j*.15,1.4,-.14),(-.30+j*.15,1.55,-.14),(-.30+j*.15,1.58,-.28)],.014)
  else:screen(x,.43,.16,(0,1.29,.28))
 save(x,A)
# B: rigid articulated hierarchy, Z-forward, vertical rail carriage. Local poses
x=Asset('archive_robot');car=x.node('rail_carriage',(0,0,0));x.b('black',(.48,.20,.32),(0,.10,0),car);x.b('bronze',(.43,.10,.29),(0,.25,0),car);x.b('cyan',(.22,.024,.012),(0,.15,.17),car)
base=x.node('base_yaw',(0,.30,0),car);x.c('titanium',.17,.17,(0,.085,0),node=base);x.r('amber',.15,.012,(0,.14,0),node=base)
shoulder=x.node('shoulder',(0,.22,0),base);x.c('steel',.105,.22,axis=(1,0,0),node=shoulder);x.b('bronze',(.16,.51,.15),(0,.26,0),shoulder);x.b('black',(.175,.30,.16),(0,.27,0),shoulder);x.b('cyan',(.03,.19,.015),(0,.29,.09),shoulder)
elbow=x.node('elbow',(0,.52,0),shoulder);x.c('steel',.085,.20,axis=(1,0,0),node=elbow);x.b('bronze',(.12,.39,.12),(0,.195,0),elbow);x.b('black',(.14,.24,.14),(0,.18,0),elbow)
wrist=x.node('wrist',(0,.40,0),elbow);x.c('steel',.065,.15,axis=(1,0,0),node=wrist);x.b('titanium',(.22,.12,.16),(0,.09,0),wrist);x.b('cyan',(.09,.025,.012),(0,.10,.087),wrist)
left=x.node('gripper_left',(-.11,.15,0),wrist);right=x.node('gripper_right',(.11,.15,0),wrist)
for nd,sign in [(left,-1),(right,1)]:
 x.b('bronze',(.04,.15,.07),(0,.075,0),nd);x.b('rubber',(.06,.045,.075),(-sign*.01,.15,0),nd)
x.node('cartridge_socket',(0,.24,0),wrist);x.nodes[shoulder]['rotation']=q((1,0,0),math.radians(20));x.nodes[elbow]['rotation']=q((1,0,0),math.radians(65))
def rottrack(nd,times,angles,axis=(1,0,0)):return (nd,'rotation',times,[q(axis,math.radians(a)) for a in angles])
def griptracks(t,opens):return [(left,'translation',t,[[-v,.15,0] for v in opens]),(right,'translation',t,[[v,.15,0] for v in opens])]
# all action clips use explicit absolute poses, closed jaws approx 0.14 m opening
x.anim('robot_idle',[rottrack(shoulder,[0,1.5,3],[20,23,20]),rottrack(elbow,[0,1.5,3],[65,62,65])]);x.anim('robot_scan',[rottrack(base,[0,1,2],[-28,28,-28],(0,1,0)),rottrack(shoulder,[0,2],[20,20]),rottrack(elbow,[0,2],[65,65])]);x.anim('robot_extend',[rottrack(shoulder,[0,1],[20,65]),rottrack(elbow,[0,1],[65,25]),rottrack(wrist,[0,1],[0,0])]+griptracks([0,1],[.11,.11]));x.anim('gripper_close',griptracks([0,.35],[.11,.065]));x.anim('robot_retract',[rottrack(shoulder,[0,1],[65,20]),rottrack(elbow,[0,1],[25,65])]);x.anim('robot_transfer',[rottrack(base,[0,1.4],[0,90],(0,1,0)),rottrack(shoulder,[0,1.4],[20,65]),rottrack(elbow,[0,1.4],[65,25])]);x.anim('gripper_open',griptracks([0,.35],[.065,.11]));x.anim('robot_return',[rottrack(base,[0,1.4],[90,0],(0,1,0)),rottrack(shoulder,[0,1.4],[65,20]),rottrack(elbow,[0,1.4],[25,65])]);save(x,B)
x=Asset('archive_rail_segment');x.b('black',(1.5,.20,.18),(0,.10,0));
for yy in [.035,.165]:x.b('steel',(1.5,.045,.065),(0,yy,.115));
for px in [-.60,0,.60]:x.b('bronze',(.065,.26,.24),(px,.13,0));x.b('amber',(.025,.12,.015),(px,.13,.13))
save(x,B)
x=Asset('digital_codex');x.b('black',(.13,.22,.045),(0,.11,0));x.b('bronze',(.12,.205,.046),(0,.11,0));x.b('screen',(.104,.183,.012),(0,.11,.025));x.b('cyan',(.014,.17,.009),(-.041,.11,.033));
for i in range(5):x.b('steel',(.052,.008,.009),(.012,.165-i*.022,.033));
x.b('cyan',(.08,.009,.009),(0,.019,.032));save(x,B)
x=Asset('archive_shelf_module');plinth(x,1.22,.47,.12);x.b('black',(1.20,1.82,.065),(0,1.03,-.19));
for px in [-.58,.58]:x.b('bronze',(.055,1.84,.42),(px,1.04,0));x.b('amber',(.014,1.66,.014),(px,1.04,.215))
for j in range(6):
 yy=.15+j*.31;x.b('titanium',(1.15,.05,.40),(0,yy,0));x.b('bronze',(1.16,.018,.035),(0,yy+.02,.21));
 for i in range(7):
  px=(i-3)*.145
  if (j,i)==(2,3):
   x.node('live_slot',(px,yy+.025,.12));continue
  x.b('black',(.128,.23,.21),(px,yy+.14,-.03));x.b('bronze',(.12,.22,.015),(px,yy+.14,.082));x.b('cyan' if (j+i)%4 else 'amber',(.012,.16,.014),(px-.042,yy+.14,.094));x.b('steel',(.066,.015,.014),(px+.012,yy+.20,.094));x.node(f'slot_{j}_{i}',(px,yy+.13,.12))
# The live_slot is intentionally empty for a separately animated digital_codex.
x.b('titanium',(1.20,.075,.43),(0,1.98,0));save(x,B)
x=Asset('optical_reader');plinth(x,.65,.62);x.b('titanium',(.57,.75,.48),(0,.55,0));x.b('bronze',(.58,.08,.49),(0,.96,0));screen(x,.40,.23,(0,.78,.255));x.b('black',(.24,.07,.27),(0,1.02,0));x.b('cyan',(.19,.01,.012),(0,1.06,.12));x.node('codex_dock',(0,1.06,0));save(x,B)
# C: vertical path kit. Tube centerline origin at base, +Y.
x=Asset('transport_tube_straight');x.glass(.19,1.5,(0,.75,0));
for yy in [.055,.75,1.445]:x.r('bronze',.20,.032,(0,yy,0));x.r('cyan',.203,.010,(0,yy+.035,0));
for t in [0,TAU/3,TAU*2/3]:x.c('steel',.014,1.50,(.21*math.cos(t),.75,.21*math.sin(t)),n=12)
x.node('tube_start',(0,0,0));x.node('tube_end',(0,1.5,0));save(x,C)
x=Asset('transport_tube_elbow');# quarter circle centerline from (0,0,0) pointing up to +X at (.6,.6,0)
R=.60;r=.19;n=24;k=32;verts=[];fs=[]
for i in range(n+1):
 t=i*math.pi/2/n;center=np.array([R*(1-math.cos(t)),R*math.sin(t),0]);normal=np.array([math.cos(t),-math.sin(t),0]);
 for j in range(k):
  u=j*TAU/k;verts.append(center+r*(normal*math.cos(u)+np.array([0,0,1])*math.sin(u)))
for i in range(n):
 for j in range(k):
  a=i*k+j;b=i*k+(j+1)%k;c=(i+1)*k+(j+1)%k;d=(i+1)*k+j;fs.extend([(a,d,c),(a,c,b)])
m=tm.Trimesh(verts,fs,process=False);x.add('glass',m);x.r('bronze',.20,.032,(0,.025,0));x.r('bronze',.20,.032,(.575,.6,0),(1,0,0));x.node('tube_start');x.node('tube_end',(.6,.6,0));save(x,C)
x=Asset('transfer_capsule');x.c('black',.145,.07,(0,.035,0));x.c('bronze',.146,.065,(0,.335,0));x.glass(.132,.26,(0,.185,0));x.c('screen',.10,.25,(0,.185,0));
for yy in [.075,.29]:x.r('cyan',.138,.012,(0,yy,0));
for t in [0,TAU/3,2*TAU/3]:x.c('steel',.012,.24,(.133*math.cos(t),.185,.133*math.sin(t)),n=12)
x.node('payload_socket',(0,.10,0));save(x,C)
x=Asset('transfer_terminal');plinth(x,.76,.66);x.b('titanium',(.66,.86,.55),(0,.62,0));x.b('bronze',(.67,.06,.56),(0,1.07,0));x.b('black',(.43,.40,.012),(0,.82,.288));x.b('screen',(.40,.34,.012),(0,.82,.30));x.c('black',.19,.16,(0,1.14,0));x.glass(.19,.48,(0,1.43,0));x.r('bronze',.20,.027,(0,1.65,0));x.r('cyan',.20,.012,(0,1.17,0));screen(x,.27,.13,(0,.35,.29));
for side in [-1,1]:
 nd=x.node('hatch_left' if side<0 else 'hatch_right',(side*.105,.82,.32));x.b('bronze',(.205,.35,.035),node=nd);x.b('cyan',(.013,.28,.01),(side*.08,0,.023),nd)
tracks=[];close=[]
for side,nd in [(-1,'hatch_left'),(1,'hatch_right')]:
 t1=[side*.105,.82,.32];t2=[side*.32,.82,.32];tracks.append((nd,'translation',[0,.7],[t1,t2]));close.append((nd,'translation',[0,.7],[t2,t1]))
x.anim('terminal_open',tracks);x.anim('terminal_close',close);x.node('capsule_dock',(0,1.18,0));x.node('codex_dock',(0,.79,.33));save(x,C)
# D: non-walkable rings, trunk, heat exchanger; not rooms or collision geometry
x=Asset('abyss_structural_ring');x.r('titanium',1.7,.10,(0,.12,0),n=64);x.r('bronze',1.70,.034,(0,.24,0),n=64);x.r('black',1.46,.08,(0,.12,0),n=64);rot=x.node('inner_rotor',(0,.13,0));x.r('steel',1.30,.045,node=rot,n=64);x.r('cyan',1.30,.016,(0,.048,0),node=rot,n=64)
for i in range(12):
 t=i*TAU/12;px,pz=1.57*math.cos(t),1.57*math.sin(t);x.b('bronze',(.19,.18,.19),(px,.13,pz));x.b('amber',(.085,.025,.085),(px,.24,pz));x.b('steel',(.11,.10,.11),(1.30*math.cos(t),0,1.30*math.sin(t)),rot)
x.anim('core_rotate',[(rot,'rotation',[0,5,10,15,20],[q((0,1,0),t) for t in np.linspace(0,TAU,5)])]);save(x,D)
x=Asset('abyss_utility_trunk');x.c('black',.21,2,(0,1,0));
for i in range(6):
 t=i*TAU/6;x.c('cyan' if i%2 else 'steel',.045,1.93,(.22*math.cos(t),1,.22*math.sin(t)),n=12)
for yy in [.08,1,1.92]:x.c('titanium',.31,.10,(0,yy,0));x.r('bronze',.31,.025,(0,yy,0));
x.node('trunk_start');x.node('trunk_end',(0,2,0));save(x,D)
x=Asset('abyss_heat_exchanger');plinth(x,1.4,.65);x.b('black',(1.23,1.05,.49),(0,.76,0));
for i in range(11):x.b('steel',(1.19,.035,.50),(0,.29+i*.088,.04));
for px in [-.57,.57]:x.pipe('bronze',[(px,.15,-.16),(px,.22,.26),(px,1.31,.26),(px,1.37,-.18)],.055)
x.b('amber',(.55,.025,.022),(0,1.32,.26));save(x,D)
# Data and packaging
(ROOT/'asset_manifest.json').write_text(json.dumps({'coordinate_system':'glTF right-handed, Y-up, +Z front, meters. Origins at base except explicitly named anchors.','assets':manifest},indent=2))
