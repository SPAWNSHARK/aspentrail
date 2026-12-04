# Assemble the per-room top-down layers (tools/render-room-top.js → /tmp/map-test/*-layer.png + -meta.json) into one ship-coordinate map per deck.
#   python3 tools/assemble-deck.py   → /tmp/map-test/deck-upper.png, deck-lower.png
import json, math, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
D = '/tmp/map-test/'; L = json.load(open('reference/atrium-kit/layout.json'))
S = 24; SX0, SZ0, SX1, SZ1 = -30, -53, 30, 57; W, H = (SX1 - SX0) * S, (SZ1 - SZ0) * S
P = lambda x, z: ((x - SX0) * S, (z - SZ0) * S)
BZ = 0.765
XF = {  # page-local (x,z) → ship (x,z)
  'bridge': lambda x, z: (x, -24 + (z - 8.3)), 'holodeck': lambda x, z: (-4.6 + (z - 8.7), -14 - x), 'lounge': lambda x, z: (4.6 - (z - 8.7), -14 + x),
  'media': lambda x, z: (4.6 - (z - 8.9), 9 + x), 'quarters': lambda x, z: (-4.6 + (z - 3.85), 9 - x), 'library': lambda x, z: (-x, 36 - z),
  'medbay': lambda x, z: (-4.6 + (z - 3.4), -14 - x), 'core': lambda x, z: (x, 36 + z)}
ident = lambda x, z: (x, z)
LK = {'bridge': 'Command_Bridge', 'holodeck': 'Holodeck', 'lounge': 'Crew_Lounge', 'media': 'Media_Nexus', 'quarters': 'Captains_Quarters', 'library': 'Library_Halcyon',
      'firefly': 'Firefly_Hangar', 'medbay': 'Medbay', 'xeno': 'Xenobiology', 'mess': 'Mess_Hall', 'maint': 'Maintenance_Storage', 'core': 'Engine_Room'}
NAME = {'bridge': 'COMMAND BRIDGE', 'holodeck': 'HOLODECK', 'lounge': 'CREW LOUNGE', 'media': 'MEDIA NEXUS', 'quarters': "CAPTAIN'S QUARTERS", 'library': 'LIBRARY',
        'firefly': 'FIREFLY HANGAR', 'medbay': 'MEDBAY', 'xeno': 'XENOBIOLOGY', 'mess': 'MESS HALL', 'maint': 'MAINTENANCE', 'core': 'THE CORE'}
def lay_bbox(k):
    r = L['rooms'][LK[k]]
    if 'polygon' in r: p = np.array(r['polygon']); return p[:, 0].min(), p[:, 0].max(), p[:, 1].min(), p[:, 1].max()
    cx, cz = r['center'][0], r['center'][2]; return cx - r['radius'], cx + r['radius'], cz - r['radius'], cz + r['radius']
def place(base, key, layer, fit=False):
    m = json.load(open(D + layer + '-meta.json')); im = Image.open(D + layer + '-layer.png').convert('RGBA'); f = XF.get(key, ident)
    pp = m['PPM']; loc = lambda u, v: (m['x0'] + u / pp, m['z0'] + v / pp)
    corners = [(0, 0), (im.width, 0), (0, im.height)]
    if fit and key in LK:   # non-uniform fit (in SHIP space, after the page→ship rotation) of the page's hull box onto the kit outline box
        sb = [f(*q) for q in m['bnd']]; bx = [q[0] for q in sb]; bz = [q[1] for q in sb]; a, b, c, d = lay_bbox(key)
        out = lambda u, v: (lambda q: P(a + (q[0] - min(bx)) / (max(bx) - min(bx)) * (b - a), c + (q[1] - min(bz)) / (max(bz) - min(bz)) * (d - c)))(f(*loc(u, v)))
    else:
        sc = 1.0
        if key in FIT_HULL:   # shrink uniformly about the room's door until every point of its outline sits inside the hull (user, Nov 28)
            dx, _, dz = L['rooms'][LK[key]]['door']; pr = L['deckProfiles'][CUR[0]]
            hw = lambda z: np.interp(z, [p[0] for p in pr], [p[1] for p in pr], left=0, right=0)
            while sc > 0.4 and any(abs(dx + sc * (q[0] - dx)) > hw(dz + sc * (q[1] - dz)) - 0.9 for q in [f(*r) for r in m['bnd']]): sc -= 0.01
            print(' ', key, 'scale', round(sc, 2)); SCALES[key] = round(sc, 2)
        dd = L['rooms'][LK[key]]['door'] if key in LK else (0, 0, 0)
        g = (lambda x, z: (dd[0] + sc * (x - dd[0]), dd[2] + sc * (z - dd[2]))) if key in FIT_HULL else (lambda x, z: (x, z))
        out = lambda u, v: P(*g(*f(*loc(u, v))))
    src = np.array([[u, v, 1] for u, v in corners], float); dst = np.array([out(u, v) for u, v in corners], float)
    A = np.linalg.solve(src, dst)   # [u v 1] @ A = [X Y]
    M = np.linalg.inv(np.vstack([A.T, [0, 0, 1]]))[:2]   # out→in
    r, g_, b_, al = im.split(); lut = [min(255, round(9 + 246 * (v / 255) ** 0.76)) for v in range(256)]   # shadow lift: the dark interiors must stay readable on a phone
    im = Image.merge('RGBA', (r.point(lut), g_.point(lut), b_.point(lut), al))
    t = im.transform((W, H), Image.AFFINE, tuple(M.reshape(-1)), Image.BICUBIC)
    sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); sh.paste((0, 0, 0, 150), mask=t.split()[3].filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(7)))
    USED.append(t.split()[3]); base.alpha_composite(sh); base.alpha_composite(t)
WIDE = {}; SCALES = {}; USED = []; CUR = ['upper']; FIT_HULL = ()   # true scale (Nov 28): rooms are no longer shrunk; the hull is widened to contain them (widen_profile)
def font(sz): 
    for f in ['/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf', '/usr/share/fonts/dejavu/DejaVuSansMono-Bold.ttf']:
        try: return ImageFont.truetype(f, sz)
        except Exception: pass
    return ImageFont.load_default()
import random
def fillers(img, hull, seed):
    # DECORATIVE filler (user, Nov 28): the kit outlines leave dead hull space, so it's packed with invented engineering — coolant tanks,
    # fusion coils, engine blocks, vent grates and conduit runs. Not real rooms: not clickable, not walkable, never routed through.
    rnd = random.Random(seed); C = 12   # mask cell = 0.5 m
    hm = Image.new('L', (W, H), 0); ImageDraw.Draw(hm).polygon(hull, fill=255)
    um = Image.new('L', (W, H), 0)
    for a in USED: um = Image.composite(Image.new('L', (W, H), 255), um, a.point(lambda v: 255 if v > 8 else 0))
    used = np.array(um.filter(ImageFilter.MaxFilter(17))) > 0   # rooms + atrium with a ~0.35 m wall clearance
    hmn = np.array(hm.filter(ImageFilter.MinFilter(21))) > 0
    free = hmn & ~used
    print('free frac', free.mean(), 'hull', hmn.mean(), 'used', used.mean())
    d = ImageDraw.Draw(img, 'RGBA')
    # deck plating in the void: panel seams + rivets
    for x in range(0, W, 48):
        for y in range(0, H, 48):
            if free[min(H - 1, y + 24), min(W - 1, x + 24)]:
                d.rectangle([x + 1, y + 1, x + 47, y + 47], fill=(26 + (x // 48 + y // 48) % 3 * 2, 36, 50, 255), outline=(14, 20, 30, 255))
    placed = []; ok = lambda x0, y0, x1, y1: x0 >= 0 and y0 >= 0 and x1 < W and y1 < H and free[y0:y1, x0:x1][::6, ::6].all() and all(x1 + 16 < p[0] or x0 - 16 > p[2] or y1 + 16 < p[1] or y0 - 16 > p[3] for p in placed)
    kinds = ['tank', 'coil', 'engine', 'grate', 'tank', 'coil']
    for _ in range(9000):
        k = rnd.choice(kinds); w = {'tank': rnd.choice([48, 72, 96]), 'coil': rnd.choice([48, 72]), 'engine': rnd.choice([72, 96]), 'grate': rnd.choice([48, 72])}[k]
        h = w if k == 'tank' else {'coil': rnd.choice([96, 144]), 'engine': rnd.choice([120, 168]), 'grate': 36}[k]
        x0 = rnd.randrange(0, W - w); y0 = rnd.randrange(0, H - h); x1, y1 = x0 + w, y0 + h
        if not ok(x0, y0, x1, y1): continue
        placed.append((x0, y0, x1, y1, k)); cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
        sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ImageDraw.Draw(sh).rectangle([x0 + 5, y0 + 7, x1 + 5, y1 + 7], fill=(0, 0, 0, 120)); img.alpha_composite(sh.filter(ImageFilter.GaussianBlur(5))); d = ImageDraw.Draw(img, 'RGBA')
        if k == 'tank':
            r = w // 2; d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(38, 46, 58, 255), outline=(184, 112, 64, 255), width=3)
            d.ellipse([cx - r + 8, cy - r + 8, cx + r - 8, cy + r - 8], fill=(18, 70, 62, 255), outline=(90, 220, 170, 255), width=2)
            d.ellipse([cx - r // 2, cy - r // 2, cx + r // 2, cy + r // 2], fill=(60, 190, 150, 120)); d.ellipse([cx - 6, cy - 6, cx + 6, cy + 6], fill=(200, 255, 230, 255))
        elif k == 'coil':
            d.rounded_rectangle([x0, y0, x1, y1], 8, fill=(40, 48, 60, 255), outline=(150, 160, 170, 255), width=2)
            for yy in range(y0 + 10, y1 - 8, 14): d.rectangle([x0 + 6, yy, x1 - 6, yy + 7], fill=(184, 112, 64, 255)); d.line([x0 + 8, yy + 3, x1 - 8, yy + 3], fill=(255, 190, 120, 255))
            d.rectangle([cx - 3, y0 + 4, cx + 3, y1 - 4], fill=(90, 200, 255, 200))
        elif k == 'engine':
            d.rounded_rectangle([x0, y0, x1, y1], 12, fill=(46, 36, 30, 255), outline=(184, 112, 64, 255), width=3)
            d.rounded_rectangle([x0 + 10, y0 + 10, x1 - 10, y1 - 10], 8, fill=(30, 34, 42, 255), outline=(110, 120, 130, 255), width=2)
            for yy in range(y0 + 18, y1 - 14, 16): d.line([x0 + 12, yy, x1 - 12, yy], fill=(184, 112, 64, 255), width=3)
            d.rectangle([cx - 10, y1 - 30, cx + 10, y1 - 8], fill=(80, 180, 255, 255)); glow = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ImageDraw.Draw(glow).ellipse([cx - 28, y1 - 46, cx + 28, y1 + 10], fill=(70, 160, 255, 150)); img.alpha_composite(glow.filter(ImageFilter.GaussianBlur(10))); d = ImageDraw.Draw(img, 'RGBA')
        else:
            d.rectangle([x0, y0, x1, y1], fill=(24, 30, 38, 255), outline=(120, 130, 140, 255), width=2)
            for xx in range(x0 + 6, x1 - 4, 8): d.line([xx, y0 + 5, xx, y1 - 5], fill=(70, 84, 98, 255), width=3)
    # conduit runs: L-shaped pipes between neighbouring modules, copper edge + cyan pulse dots
    cs = [((p[0] + p[2]) // 2, (p[1] + p[3]) // 2, p) for p in placed]
    for i, (ax, ay, a) in enumerate(cs):
        near = sorted(cs, key=lambda c: (c[0] - ax) ** 2 + (c[1] - ay) ** 2)[1:3]
        for bx, by, b in near[:1 + i % 2]:
            pts = [(ax, ay), (ax, by), (bx, by)]; 
            if not all(free[min(H - 1, int(y)), min(W - 1, int(x))] or any(p[0] <= x <= p[2] and p[1] <= y <= p[3] for p in (a, b)) for x, y in [(ax, (ay + by) / 2), ((ax + bx) / 2, by)]): continue
            d.line(pts, fill=(14, 18, 26, 255), width=9, joint='curve'); d.line(pts, fill=(184, 112, 64, 255), width=5, joint='curve'); d.line(pts, fill=(90, 210, 255, 190), width=1, joint='curve')
            for t in (0.3, 0.7): d.ellipse([ax + (bx - ax) * t - 2, by - 2, ax + (bx - ax) * t + 2, by + 2], fill=(180, 240, 255, 255))
    return len(placed)

def widen_profile(prof, keys):
    """Hull half-width per z = max(kit profile, true-scale room outlines + 1 m), smoothed, so rooms sit at their real size inside the drawn hull."""
    pr = L['deckProfiles'][prof]; pts = []
    for k in keys:
        m = json.load(open(D + k + '-meta.json')); f = XF.get(k, ident); b = [f(*q) for q in m['bnd']]
        for i in range(len(b)):
            (x0, z0), (x1, z1) = b[i], b[(i + 1) % len(b)]
            for t in np.linspace(0, 1, 24): pts.append((z0 + (z1 - z0) * t, abs(x0 + (x1 - x0) * t) + 1.0))
    zs = np.arange(pr[0][0], pr[-1][0] + 0.01, 1.0)
    env = np.array([max([h for z, h in pts if abs(z - zz) <= 1.0] + [0]) for zz in zs])
    base = np.interp(zs, [p[0] for p in pr], [p[1] for p in pr]); h = np.maximum(base, env)
    for _ in range(3): h = np.maximum(h, np.convolve(np.pad(h, 3, mode='edge'), np.ones(7) / 7, 'valid'))   # smooth, never below the envelope
    return [[float(z), float(v)] for z, v in zip(zs[::2], h[::2])]
def deck(name, prof, atrium, rooms, doors_y, clean=False):
    USED.clear(); CUR[0] = prof
    img = Image.new('RGBA', (W, H), (7, 18, 38, 255)); d = ImageDraw.Draw(img)
    for x in range(SX0, SX1 + 1, 2): d.line([P(x, SZ0), P(x, SZ1)], fill=(70, 140, 200, 26 if x % 10 else 60))
    for z in range(SZ0, SZ1 + 1, 2): d.line([P(SX0, z), P(SX1, z)], fill=(70, 140, 200, 26 if z % 10 else 60))
    pr = widen_profile(prof, [k for k, _ in rooms if k in ('bridge', 'holodeck', 'lounge', 'media', 'quarters', 'medbay')]); WIDE[prof] = pr; hull = [P(hw, z) for z, hw in pr] + [P(-hw, z) for z, hw in reversed(pr)]
    sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ImageDraw.Draw(sh).polygon(hull, fill=(0, 0, 0, 190)); img.alpha_composite(sh.filter(ImageFilter.GaussianBlur(14)))
    d.polygon(hull, fill=(21, 30, 44, 255)); d.line(hull + [hull[0]], fill=(184, 112, 64, 255), width=5, joint='curve')
    d.line([P(0, -50), P(0, 54)], fill=(90, 160, 200, 40), width=1)
    place(img, 'atrium', atrium)
    for k, lay in rooms: place(img, k, lay, fit=False)
    print(name, 'filler modules', fillers(img, hull, 7 if prof == 'upper' else 11))
    if not clean:
        d = ImageDraw.Draw(img)
        for k, lay in rooms:   # amber doorway marks + labels
            r = L['rooms'][LK[k]]; dx, _, dz = r['door']; x, y = P(dx, dz); d.rectangle([x - 6, y - 10, x + 6, y + 10] if k not in ('bridge', 'firefly', 'library', 'core') else [x - 14, y - 4, x + 14, y + 4], fill=(255, 176, 96, 255))
            a, b, c, e = lay_bbox(k); cx, cy = P((a + b) / 2, (c + e) / 2); f = font(15); t = NAME[k]; w = d.textlength(t, font=f); d.text((cx - w / 2, cy - 8), t, font=f, fill=(159, 232, 255, 255), stroke_width=3, stroke_fill=(7, 18, 38, 255))
        f = font(18); t = 'BOW'; d.polygon([P(0, -52.2), P(-1.2, -50.6), P(1.2, -50.6)], fill=(159, 232, 255, 255)); d.text((P(0, -50)[0] - 20, P(0, -50)[1] + 4), t, font=f, fill=(159, 232, 255, 255))
        f = font(26); d.text((24, 18), name, font=f, fill=(159, 232, 255, 255)); d.line([(24, 56), (24 + 10 * S, 56)], fill=(159, 232, 255, 255), width=3); d.text((24, 62), '10 m', font=font(14), fill=(159, 232, 255, 255))
    if clean: img.convert('RGB').save('maps/deck-' + name.split()[0].lower() + '.jpg', quality=82, optimize=True); print('wrote map image', name)
    else: img.convert('RGB').save(D + 'deck-' + name.split()[0].lower() + '.png'); print('wrote', name, img.size)
deck('UPPER DECK', 'upper', 'index', [('bridge', 'bridge'), ('holodeck', 'holodeck'), ('lounge', 'lounge'), ('media', 'media'), ('quarters', 'quarters'), ('library', 'library')], 0)
deck('LOWER DECK', 'lower', 'index-lower', [('firefly', 'firefly'), ('medbay', 'medbay'), ('mess', 'mess'), ('xeno', 'xeno'), ('maint', 'maint'), ('core', 'core')], -5.3)
for c in (True,):
    deck('UPPER DECK', 'upper', 'index', [('bridge', 'bridge'), ('holodeck', 'holodeck'), ('lounge', 'lounge'), ('media', 'media'), ('quarters', 'quarters'), ('library', 'library')], 0, c)
    deck('LOWER DECK', 'lower', 'index-lower', [('firefly', 'firefly'), ('medbay', 'medbay'), ('mess', 'mess'), ('xeno', 'xeno'), ('maint', 'maint'), ('core', 'core')], -5.3, c)
print('SCALES', SCALES)

json.dump({k: [[z, round(h, 2)] for z, h in v] for k, v in WIDE.items()}, open('maps/hull.json', 'w'))
print('wrote maps/hull.json')
