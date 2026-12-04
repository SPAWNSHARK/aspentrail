#!/usr/bin/env python3
"""Bake the deck map's furniture footprints (page-local XZ boxes) into maps/deck.json (upper) and maps/deck-lower.json (lower).
usage: tools/bake-footprints.py   (python3 -m http.server 8765 in the repo; env AFRAME=<local aframe-v1.5.0.min.js>, WAIT=seconds)"""
import json, os
from playwright.sync_api import sync_playwright
JS = r"""()=>{const T=AFRAME.THREE,sc=AFRAME.scenes[0],pl=document.getElementById('player'),rig=pl&&pl.object3D,out=[],bb=new T.Box3(),W=window.WAYFARER||{};
 sc.object3D.updateMatrixWorld(true);
 sc.object3D.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||o.userData.wfBatch||!o.geometry)return;const m=[].concat(o.material)[0];if(!m||m.visible===false||(m.transparent&&m.opacity<0.15))return;
  for(let q=o;q;q=q.parent){if(q===rig||q.userData.noCollide||q.userData.wfPortal||(q.visible===false&&!q.userData.wfBatched)||/^crew_/.test(q.name)||(q.el&&q.el.classList&&q.el.classList.contains('no-collide')))return;}
  if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();bb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);const w=bb.max.x-bb.min.x,d=bb.max.z-bb.min.z,fb=W.scanBase||0;
  if(bb.max.y<fb+0.45||bb.min.y>fb+1.4||w*d>12||w>7||d>7||w*d<0.0004)return;out.push([bb.min.x,bb.min.z,bb.max.x,bb.max.z]);});
 const mob=sc.components['wayfarer-mobile'];
 return {solids:out.concat(W.extraSolids||[]),bounds:W.bounds&&W.bounds.length>2?W.bounds:null,radius:mob?mob.data.radius:0};}"""
def tidy(S):                                   # round to cm, drop duplicates and boxes wholly inside another, biggest first
    S = sorted({tuple(round(v, 2) for v in b[:4]) for b in S}, key=lambda b: (-(b[2] - b[0]) * (b[3] - b[1]), b))
    keep = []
    for b in S:
        if not any(a[0] <= b[0] and a[1] <= b[1] and a[2] >= b[2] and a[3] >= b[3] for a in keep): keep.append(b)
    return [list(b) for b in keep]
GARDEN = [[-2.2, -11.25, 2.2, 11.75], [-1.65, -14.25, 1.65, -11.25], [-1.65, 11.75, 1.65, 14.75]]   # lower atrium bed: wayfarer-core.js GD / gardenHW
DECKS = {'maps/deck.json': ['bridge', 'holodeck', 'lounge', 'media', 'quarters', 'library'], 'maps/deck-lower.json': ['medbay', 'xeno', 'mess', 'maint', 'firefly']}
with sync_playwright() as p:
    br = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    for path, rooms in DECKS.items():
        data = json.load(open(path))
        for room in rooms:
            c = br.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
            if os.environ.get('AFRAME'): c.route('**/aframe.min.js', lambda r: r.fulfill(path=os.environ['AFRAME'], content_type='application/javascript'))
            c.add_init_script("try{sessionStorage.setItem('wf-opened','1')}catch(e){}")
            q = c.new_page(); q.set_default_timeout(200000); errs = []; q.on('pageerror', lambda e: errs.append(str(e)[:150]))
            q.goto('http://127.0.0.1:8765/%s.html' % room, wait_until='domcontentloaded', timeout=120000); q.wait_for_timeout(int(os.environ.get('WAIT', 28)) * 1000)
            r = q.evaluate(JS); old = data.get(room, {}); new = {'solids': tidy(r['solids'])}
            if path == 'maps/deck.json':
                b = r['bounds'] or old.get('bounds')
                if b: new['bounds'] = [[round(v, 2) for v in pt[:2]] for pt in b]
                new['radius'] = r['radius'] or old.get('radius', 0)
            data[room] = new; print(room, 'boxes', len(old.get('solids', [])), '->', len(new['solids']), errs[:2], flush=True); c.close()
        if path.endswith('lower.json'): data['corridor'] = {'solids': GARDEN}
        json.dump(data, open(path, 'w'), separators=(',', ':'))
    br.close()
