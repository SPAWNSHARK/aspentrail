#!/usr/bin/env python3
"""Clipping audit: flood-fill every spot the player can really walk to (using the page's own collision code) and list the
spots where the camera ends up inside, or against, a mesh. Serve the repo on :8765 first.
usage: tools/clip-audit.py out.json page.html [page.html ...]   (env AFRAME=<local aframe-v1.5.0.min.js>, WAIT=seconds)"""
import sys, json, os
from playwright.sync_api import sync_playwright
STEP = 0.25
JS = r"""([STEP,MAX])=>{
const sc=AFRAME.scenes[0],T=AFRAME.THREE,S=sc.object3D,cam=sc.camera.el.object3D,rigEl=document.getElementById('player'),rig=rigEl.object3D;
const M=sc.components['wayfarer-mobile'],host=document.querySelector('[wf-atrium]'),A=host&&host.components['wf-atrium'];
sc.pause(); const W=window.WAYFARER; if(W.door)W.door.leave=function(){}; W.dynSolids=null; W.frozen=false;
if(M){M.scans=99;M.scanAt=1e15;if(M.data.collide)M.scanSolids();M.vec={x:0,y:0};M.look=null;}
S.updateMatrixWorld(true);
const meshes=[];S.traverse(o=>{if(!o.isMesh||o.isSkinnedMesh||o.userData.wfBatch||o.userData.wfPortal)return;const m=[].concat(o.material)[0];if(!m||m.visible===false||(m.transparent&&(m.opacity<0.5||m.blending===T.AdditiveBlending)))return;
 for(let q=o;q;q=q.parent){if(q===rig||(q.visible===false&&!q.userData.wfBatched)||q.userData.wfPortal||/^crew_/.test(q.name)||(q.el&&q.el.classList&&q.el.classList.contains('interactive')))return;}
 if(o.isInstancedMesh)o.computeBoundingSphere&&o.computeBoundingSphere();meshes.push([o,new T.Box3().setFromObject(o)]);});
const ray=new T.Raycaster(),O=new T.Vector3(),D=new T.Vector3();
function nearHit(x,y,z,r){const near=[];for(const [o,b] of meshes){if(x<b.min.x-r||x>b.max.x+r||z<b.min.z-r||z>b.max.z+r||y<b.min.y-r||y>b.max.y+r)continue;near.push(o)}
 if(!near.length)return null;const sides=near.map(o=>[].concat(o.material).map(m=>[m,m.side]));sides.forEach(l=>l.forEach(([m])=>m.side=T.DoubleSide));let hit=null;
 for(let k=0;k<12&&!hit;k++){const a=k*Math.PI/6;O.set(x,y,z);D.set(Math.cos(a),0,Math.sin(a));ray.set(O,D);ray.far=r;const h=ray.intersectObjects(near,false);if(h.length)hit=h[0].object}
 sides.forEach(l=>l.forEach(([m,s])=>m.side=s));return hit}
function label(o){const n=[];for(let q=o;q&&q!==S&&n.length<3;q=q.parent){const k=q.name||(q.el&&(q.el.id||q.el.tagName.toLowerCase()));if(k&&k!=='A-ENTITY'&&k!=='a-entity')n.push(k)}
 const b=new T.Box3().setFromObject(o),s=b.getSize(new T.Vector3());return (n.join('<')||o.geometry.type)+' '+[s.x,s.y,s.z].map(v=>v.toFixed(1)).join('x')}
const start={x:cam.position.x,z:cam.position.z,y:A?A.floorY:rig.position.y};
function step(from,x,z){ if(A){A.floorY=from.y;A.last={x:from.x,z:from.z};A.walkReady=true;cam.position.x=x;cam.position.z=z;A.tick(performance.now(),16);return {x:cam.position.x,z:cam.position.z,y:A.floorY}}
 const m=cam;m.position.x=x;m.position.z=z;if(M){if(!M._lp)M._lp=new T.Vector3();M._lp.set(from.x,m.position.y,from.z);M.tick(performance.now(),16)}return {x:m.position.x,z:m.position.z,y:from.y}}
if(A)A.lightPool=function(){};
const key=p=>Math.round(p.x/STEP)+','+Math.round(p.z/STEP)+','+Math.round(p.y/1.5);
const seen=new Map([[key(start),start]]),Q=[start],bad=[];
while(Q.length&&seen.size<MAX){const c=Q.shift();
 for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const tx=(Math.round(c.x/STEP)+dx)*STEP,tz=(Math.round(c.z/STEP)+dz)*STEP;const r=step(c,tx,tz);
  if(Math.abs(r.x-tx)>0.04||Math.abs(r.z-tz)>0.04)continue;if(Math.abs(r.x)>60||Math.abs(r.z)>75)continue;const k=key(r);if(seen.has(k))continue;seen.set(k,r);Q.push(r);}}
for(const c of seen.values()){const wx=c.x+(A?0:rig.position.x),wz=c.z+(A?0:rig.position.z),fy=A?c.y:rig.position.y,ey=fy+cam.position.y;
 const eye=nearHit(wx,ey,wz,0.14),body=eye?null:(nearHit(wx,fy+0.95,wz,0.12));if(eye||body)bad.push([+wx.toFixed(2),+wz.toFixed(2),+fy.toFixed(1),eye?'eye':'body',label(eye||body)])}
const by={};for(const b of bad){const k=b[3]+' | '+b[4];(by[k]=by[k]||[]).push(b.slice(0,3))}
return {reached:[...seen.values()].map(c=>[+c.x.toFixed(2),+c.z.toFixed(2),+c.y.toFixed(1)]),cells:seen.size,eye:bad.filter(b=>b[3]==='eye').length,body:bad.filter(b=>b[3]==='body').length,solids:M&&M.solids?M.solids.length:0,by:Object.entries(by).map(([k,v])=>[k,v.length,v.slice(0,3)]).sort((a,b)=>b[1]-a[1])}}"""
out, pages = sys.argv[1], sys.argv[2:]
res = json.load(open(out)) if os.path.exists(out) else {}
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    for pg in pages:
        c = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
        if os.environ.get('AFRAME'): c.route('**/aframe.min.js', lambda r: r.fulfill(path=os.environ['AFRAME'], content_type='application/javascript'))
        c.add_init_script("try{sessionStorage.setItem('wf-opened','1')}catch(e){}")
        q = c.new_page(); q.set_default_timeout(400000)
        try:
            q.goto(os.environ.get('BASE', 'http://127.0.0.1:8765/') + pg, wait_until='domcontentloaded', timeout=120000); q.wait_for_timeout(int(os.environ.get('WAIT', 45)) * 1000)
            r = q.evaluate(JS, [STEP, int(os.environ.get("MAX", 14000))])
        except Exception as e:
            r = {'error': str(e)[:300]}
        res[pg] = r; json.dump(res, open(out, 'w'))
        print(pg, {k: v for k, v in r.items() if k not in ('by', 'reached')}, flush=True)
        for row in r.get('by', [])[:8]: print('   ', row[1], row[0][:150], row[2][:2], flush=True)
        c.close()
