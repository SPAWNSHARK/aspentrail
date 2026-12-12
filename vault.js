// SS Wayfarer — VAULT, the "Pocket Bridge" (Dec 12, user: "Build the loader next", "Keep on phone"). Design: the Obsidian bridge design PDF.
// Zip the vault in the iPhone Files app (long-press the folder › Compress), then Settings › Vault › Load vault zip. The ship unzips and reads
// the .md notes ON THE PHONE. Nothing is uploaded, fetched or committed: this file has no network code. Notes are kept in this phone's
// IndexedDB (database 'wf-vault') until Forget. Never in localStorage; WF_STORE only holds the active vault's id ('wf-vault-active').
// Rooms: frontmatter `room:` first, then a #room/<id> tag, else the Library. `private: true` / `wayfarer: false` notes are dropped on load.
// Medbay + Mess Hall notes are stored ONLY sealed: AES-GCM, key from your passphrase (PBKDF2-SHA256, 310k rounds). The key lives in this
// page's memory and is gone when you leave the room, so sealed rooms ask for the passphrase on each visit. Note text is rendered as text
// (textContent), never as HTML, so a note holding <script> stays inert. Needs iOS 16.4+ (DecompressionStream 'deflate-raw').
//   WF_VAULT.open(room?)   WF_VAULT.active() -> Promise<vault|null>   WF_VAULT.notes(room) -> Promise<[note]> (clear rooms only)
// In Node (tests) this file exports the pure core: zip reader, parser, room mapping, seal/unseal.
(function (G) {
  'use strict';
  var CORE = (function () {
    var ROOMS = { library: 'Library', core: 'The Core', xeno: 'Xenobiology', mess: 'Mess Hall', armory: 'Armory & Workshop', medbay: 'Medbay',
      holodeck: 'Holodeck', quarters: 'Captain’s Quarters', media: 'Media Nexus' };
    var ORDER = ['library', 'xeno', 'mess', 'armory', 'medbay', 'core', 'holodeck', 'quarters', 'media'];
    var SEALED = ['medbay', 'mess'];
    var EXCLUDE_DIRS = ['.obsidian', '.trash', 'templates'];
    var KEEP = ['room', 'tags', 'aliases', 'anchor', 'created', 'private', 'wayfarer'];
    var MAX_NOTE = 2 * 1048576, ITER = 310000;

    function u16(d, o) { return d.getUint16(o, true); }
    function u32(d, o) { return d.getUint32(o, true); }
    function u64(d, o) { return d.getUint32(o, true) + d.getUint32(o + 4, true) * 4294967296; }

    function readZip(buf) {
      var d = new DataView(buf), n = buf.byteLength, eocd = -1, i;
      for (i = n - 22; i >= Math.max(0, n - 65557); i--) if (u32(d, i) === 0x06054b50) { eocd = i; break; }
      if (eocd < 0) throw new Error('This is not a zip file, or it is damaged.');
      var count = u16(d, eocd + 10), cdOff = u32(d, eocd + 16);
      if (eocd >= 20 && u32(d, eocd - 20) === 0x07064b50) { var z = u64(d, eocd - 12); if (u32(d, z) === 0x06064b50) { count = u64(d, z + 32); cdOff = u64(d, z + 48); } }
      var td = new TextDecoder('utf-8'), entries = [], p = cdOff, k;
      for (k = 0; k < count; k++) {
        if (u32(d, p) !== 0x02014b50) throw new Error('The zip is damaged (entry ' + (k + 1) + ').');
        var flags = u16(d, p + 8), method = u16(d, p + 10), crc = u32(d, p + 16), csize = u32(d, p + 20), usize = u32(d, p + 24), off = u32(d, p + 42);
        var nl = u16(d, p + 28), el = u16(d, p + 30), cl = u16(d, p + 32), name = td.decode(new Uint8Array(buf, p + 46, nl));
        var e = p + 46 + nl, end = e + el;
        while (e + 4 <= end) {
          var id = u16(d, e), q = e + 4;
          if (id === 1) { if (usize === 0xffffffff) { usize = u64(d, q); q += 8; } if (csize === 0xffffffff) { csize = u64(d, q); q += 8; } if (off === 0xffffffff) { off = u64(d, q); q += 8; } }
          e += 4 + u16(d, e + 2);
        }
        entries.push({ name: name, flags: flags, method: method, crc: crc, csize: csize, usize: usize, off: off, dir: /\/$/.test(name) });
        p += 46 + nl + el + cl;
      }
      return entries;
    }

    var CRC = (function () { var t = new Uint32Array(256); for (var i = 0; i < 256; i++) { var c = i; for (var k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0; } return t; })();
    function crc32(u8) { var c = 0xffffffff; for (var i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }

    async function unpack(buf, ent) {
      var d = new DataView(buf);
      if (u32(d, ent.off) !== 0x04034b50) throw new Error('file header missing');
      if (ent.flags & 1) throw new Error('file is password-protected');
      var start = ent.off + 30 + u16(d, ent.off + 26) + u16(d, ent.off + 28), raw = new Uint8Array(buf, start, ent.csize), out;
      if (ent.method === 0) out = raw.slice();
      else if (ent.method === 8) {
        if (typeof DecompressionStream === 'undefined') throw new Error('this browser cannot unzip (needs iOS 16.4 or later)');
        out = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
      } else throw new Error('compression method ' + ent.method + ' is not supported');
      if (out.length !== ent.usize || crc32(out) !== ent.crc) throw new Error('checksum mismatch');
      return out;
    }

    function skipReason(name) {
      var parts = name.split('/'), base = parts[parts.length - 1];
      if (parts[0] === '__MACOSX' || /^\._/.test(base) || base === '.DS_Store') return 'junk';
      if (parts.slice(0, -1).some(function (p) { return EXCLUDE_DIRS.indexOf(p.toLowerCase()) >= 0; })) return 'excluded';
      if (!/\.md$/i.test(base)) return 'other';
      return '';
    }

    function scalar(v) {
      v = v.trim();
      if (/^(["']).*\1$/.test(v)) return v.slice(1, -1);
      if (/^(true|yes)$/i.test(v)) return true;
      if (/^(false|no)$/i.test(v)) return false;
      return v;
    }
    function parseFront(text) {
      text = text.replace(/^﻿/, '');
      var m = text.match(/^---\r?\n([\s\S]*?)\r?\n---[ \t]*(\r?\n|$)/);
      if (!m) return { fm: {}, body: text };
      var fm = {}, key = null;
      m[1].split(/\r?\n/).forEach(function (line) {
        var li = line.match(/^\s*-\s+(.*)$/);
        if (li && key) { if (!Array.isArray(fm[key])) fm[key] = []; fm[key].push(scalar(li[1])); return; }
        var kv = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/); if (!kv) return;
        key = kv[1].toLowerCase(); var v = kv[2].trim();
        if (v === '') fm[key] = [];
        else if (/^\[.*\]$/.test(v)) fm[key] = v.slice(1, -1).split(',').map(scalar).filter(function (x) { return x !== ''; });
        else fm[key] = scalar(v);
      });
      var kept = {}; KEEP.forEach(function (k) { if (k in fm) kept[k] = fm[k]; });
      return { fm: kept, body: text.slice(m[0].length) };
    }
    function arr(v) { return v == null ? [] : Array.isArray(v) ? v : String(v).split(/[,\s]+/).filter(Boolean); }
    function hash(s) { var h = 0x811c9dc5; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return ('0000000' + h.toString(16)).slice(-8); }
    function slug(s) { return String(s).toLowerCase().replace(/\.zip$/i, '').normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'vault'; }

    function parseNote(rel, text) {
      var parts = rel.split('/'), file = parts.pop(), title = file.replace(/\.md$/i, ''), folder = parts.join('/');
      var f = parseFront(text), fm = f.fm, body = f.body;
      var code = body.replace(/```[\s\S]*?```/g, ' ').replace(/`[^`\n]*`/g, ' ');
      var inline = Array.from(code.matchAll(/(?:^|[\s(])#([\p{L}\p{N}_][\p{L}\p{N}_/-]*)/gu)).map(function (x) { return x[1]; }).filter(function (t) { return !/^\d+$/.test(t); });
      var tags = Array.from(new Set(arr(fm.tags).map(function (t) { return String(t).replace(/^#/, ''); }).concat(inline)));
      var links = [];
      Array.from(code.matchAll(/!?\[\[([^\]\n]+?)\]\]/g)).forEach(function (x) { var t = x[1].split('|')[0].split('#')[0].trim(); if (t && links.indexOf(t) < 0) links.push(t); });
      var room = 'library', roomSource = 'default', fmRoom = String(fm.room || '').toLowerCase().trim();
      var tagRoom = tags.map(function (t) { var r = (t.match(/^room\/(.+)$/i) || [])[1]; return r && r.toLowerCase(); }).filter(function (r) { return r && ROOMS[r]; })[0];
      if (fmRoom && ROOMS[fmRoom]) { room = fmRoom; roomSource = 'frontmatter'; } else if (tagRoom) { room = tagRoom; roomSource = 'tag'; }
      var plain = body.replace(/^#+\s*/gm, '').replace(/!?\[\[([^\]|]+\|)?([^\]]+)\]\]/g, '$2').replace(/^>\s?/gm, '').replace(/[*_`]/g, '').replace(/\s+/g, ' ').trim();
      return { id: hash(rel), path: rel, title: title, folder: folder, room: room, roomSource: roomSource, tags: tags,
        aliases: arr(fm.aliases).map(String), anchor: fm.anchor ? String(fm.anchor) : null, created: fm.created ? String(fm.created) : null,
        words: plain ? plain.split(' ').length : 0, excerpt: plain.slice(0, 280), body: body, linkText: links,
        drop: fm.private === true ? 'private' : fm.wayfarer === false ? 'private' : '' };
    }

    function linkUp(notes) {
      var by = new Map();
      notes.forEach(function (n) { by.set(n.title.toLowerCase(), n); });
      notes.forEach(function (n) { n.aliases.forEach(function (a) { if (!by.has(a.toLowerCase())) by.set(a.toLowerCase(), n); }); n.links = []; n.backlinks = []; n.unresolved = []; });
      notes.forEach(function (n) {
        n.linkText.forEach(function (t) {
          var hit = by.get(t.split('/').pop().replace(/\.md$/i, '').toLowerCase());
          if (hit && hit !== n) { if (n.links.indexOf(hit.id) < 0) n.links.push(hit.id); if (hit.backlinks.indexOf(n.id) < 0) hit.backlinks.push(n.id); }
          else if (!hit) n.unresolved.push(t);
        });
        delete n.linkText;
      });
      return notes;
    }

    // build(buf, fileName) -> { vault: {id, name, skipped}, notes: [note with room] }. Pure: nothing is stored here.
    async function build(buf, fileName) {
      var files = readZip(buf).filter(function (e) { return !e.dir; });
      var tops = new Set(files.filter(function (e) { return !/^__MACOSX\//.test(e.name); }).map(function (e) { return e.name.indexOf('/') >= 0 ? e.name.split('/')[0] : ''; }));
      var top = tops.size === 1 ? Array.from(tops)[0] : '', prefix = top ? top + '/' : '';
      var skipped = { private: 0, excluded: 0, tooBig: 0, failed: 0, other: 0 }, notes = [], td = new TextDecoder('utf-8'), seen = new Set();
      for (var i = 0; i < files.length; i++) {
        var e = files[i], why = skipReason(e.name);
        if (why === 'junk') continue;
        if (why) { skipped[why]++; continue; }
        if (e.usize > MAX_NOTE) { skipped.tooBig++; continue; }
        var rel = prefix && e.name.indexOf(prefix) === 0 ? e.name.slice(prefix.length) : e.name, text;
        try { text = td.decode(await unpack(buf, e)); } catch (err) { skipped.failed++; continue; }
        var n = parseNote(rel, text);
        if (n.drop) { skipped.private++; continue; }
        delete n.drop; while (seen.has(n.id)) n.id = hash(n.id + rel); seen.add(n.id); notes.push(n);
      }
      linkUp(notes);
      var name = top || String(fileName || 'Vault').replace(/\.zip$/i, '');
      return { vault: { id: slug(name), name: name, skipped: skipped }, notes: notes };
    }

    // seal: Medbay + Mess Hall notes become {id, room, iv, ct}; everything else about them (title, text, links) is inside ct.
    // Clear notes lose their links to sealed notes so a sealed title never shows in a clear room.
    function split(notes) {
      var sealedIds = new Set(notes.filter(function (n) { return SEALED.indexOf(n.room) >= 0; }).map(function (n) { return n.id; }));
      var clear = [], sealed = [];
      notes.forEach(function (n) {
        if (sealedIds.has(n.id)) { sealed.push(n); return; }
        var c = Object.assign({}, n);
        c.links = n.links.filter(function (id) { return !sealedIds.has(id); });
        c.backlinks = n.backlinks.filter(function (id) { return !sealedIds.has(id); });
        clear.push(c);
      });
      return { clear: clear, sealed: sealed };
    }
    function subtle() { return (G.crypto || {}).subtle; }
    async function deriveKey(pass, salt) {
      var base = await subtle().importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
      return subtle().deriveKey({ name: 'PBKDF2', salt: salt, iterations: ITER, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    }
    async function enc(key, obj) {
      var iv = G.crypto.getRandomValues(new Uint8Array(12));
      return { iv: iv, ct: new Uint8Array(await subtle().encrypt({ name: 'AES-GCM', iv: iv }, key, new TextEncoder().encode(JSON.stringify(obj)))) };
    }
    async function dec(key, box) { return JSON.parse(new TextDecoder().decode(await subtle().decrypt({ name: 'AES-GCM', iv: box.iv }, key, box.ct))); }
    // sealAll(pass, notes) -> { seal: {salt, check}, records: [{id, room, sealed, iv, ct}] }   check = a known value to test a passphrase
    async function sealAll(pass, notes) {
      var salt = G.crypto.getRandomValues(new Uint8Array(16)), key = await deriveKey(pass, salt), records = [];
      for (var i = 0; i < notes.length; i++) { var b = await enc(key, notes[i]); records.push({ id: notes[i].id, room: notes[i].room, sealed: true, iv: b.iv, ct: b.ct }); }
      return { seal: { salt: salt, check: await enc(key, { ok: 'wayfarer' }) }, records: records };
    }
    async function unlock(pass, seal) {   // -> key, or null for a wrong passphrase
      var key = await deriveKey(pass, seal.salt);
      try { return (await dec(key, seal.check)).ok === 'wayfarer' ? key : null; } catch (e) { return null; }
    }
    return { ROOMS: ROOMS, ORDER: ORDER, SEALED: SEALED, readZip: readZip, unpack: unpack, crc32: crc32, parseNote: parseNote, build: build, split: split,
      sealAll: sealAll, unlock: unlock, dec: dec, slug: slug };
  })();

  if (typeof module !== 'undefined' && module.exports) { module.exports = CORE; return; }
  if (G.WF_VAULT || typeof document === 'undefined') return;

  // ---------- storage: IndexedDB on this phone ----------
  var DB = null;
  function db() {
    if (DB) return DB;
    DB = new Promise(function (ok, no) {
      var r = indexedDB.open('wf-vault', 1);
      r.onupgradeneeded = function () {
        var d = r.result; d.createObjectStore('vaults', { keyPath: 'id' });
        var s = d.createObjectStore('notes', { keyPath: ['vault', 'id'] }); s.createIndex('room', ['vault', 'room']);
      };
      r.onsuccess = function () { ok(r.result); }; r.onerror = function () { DB = null; no(r.error); };
    });
    return DB;
  }
  function req(r) { return new Promise(function (ok, no) { r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error); }; }); }
  function done(tx) { return new Promise(function (ok, no) { tx.oncomplete = function () { ok(); }; tx.onerror = tx.onabort = function () { no(tx.error || new Error('storage failed')); }; }); }
  function range(id) { return IDBKeyRange.bound([id, ''], [id, '￿']); }
  async function save(vault, clear, sealedRecs) {
    var d = await db(), tx = d.transaction(['vaults', 'notes'], 'readwrite'), notes = tx.objectStore('notes');
    notes.delete(range(vault.id));
    tx.objectStore('vaults').put(vault);
    clear.forEach(function (n) { n.vault = vault.id; notes.put(n); });
    sealedRecs.forEach(function (n) { n.vault = vault.id; notes.put(n); });
    await done(tx);
  }
  async function vaults() { var d = await db(); return req(d.transaction('vaults').objectStore('vaults').getAll()); }
  async function roomNotes(vid, room) { var d = await db(); return req(d.transaction('notes').objectStore('notes').index('room').getAll([vid, room])); }
  async function getNote(vid, id) { var d = await db(); return req(d.transaction('notes').objectStore('notes').get([vid, id])); }
  async function forget(vid) {
    var d = await db(), tx = d.transaction(['vaults', 'notes'], 'readwrite');
    tx.objectStore('notes').delete(range(vid)); tx.objectStore('vaults').delete(vid); await done(tx);
    if (activeId() === vid) setActive(null);
  }
  function activeId() { return G.WF_STORE ? WF_STORE.get('wf-vault-active', null) : null; }
  function setActive(id) { if (G.WF_STORE) WF_STORE.set('wf-vault-active', id || undefined); }
  async function active() {
    var all = await vaults(), id = activeId();
    return all.filter(function (v) { return v.id === id; })[0] || all[0] || null;
  }

  // ---------- UI: one glass panel (class "panel" = the shared glass material) ----------
  var R = CORE.ROOMS, keys = {}, cache = {}, P = null, view = { room: null, note: null, msg: '' }, pending = null;
  var PAGE = (function () { var b = document.body && document.body.getAttribute('data-room'); if (b && R[b]) return b; var f = (location.pathname.split('/').pop() || '').replace(/\.html$/, ''); return R[f] ? f : null; })();
  function h(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function btn(text, fn, cls) { var b = h('button', cls || '', text); b.type = 'button'; b.addEventListener('click', function (e) { e.stopPropagation(); fn(e); }); return b; }
  function css() {
    var s = document.createElement('style');
    s.textContent = '#wf-vault{position:fixed;left:50%;top:calc(46px + env(safe-area-inset-top,0px));transform:translateX(-50%);width:min(94vw,540px);' +
      'max-height:calc(100vh - 64px - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px));max-height:calc(100dvh - 64px - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px));' +
      'overflow:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;z-index:67;display:none;padding:14px 16px 18px;border-radius:22px;font:15px/1.5 -apple-system,system-ui,sans-serif;color:#fff}' +
      '#wf-vault.open{display:block}#wf-vault .hd{display:flex;align-items:center;gap:10px;margin-bottom:8px}#wf-vault h2{flex:1;margin:0;font:800 13px -apple-system,system-ui,sans-serif;letter-spacing:.16em}' +
      '#wf-vault button.x{flex:none;width:40px;height:40px;padding:0;border-radius:50%;display:grid;place-items:center;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.08);color:#fff;font-size:18px}' +
      '#wf-vault button{min-height:44px;padding:0 16px;font:600 15px -apple-system,system-ui,sans-serif;cursor:pointer}#wf-vault .row{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}' +
      '#wf-vault .chips{display:flex;gap:6px;overflow-x:auto;padding:2px 0 8px;-webkit-overflow-scrolling:touch}#wf-vault .chips button{flex:none;min-height:38px;padding:0 12px;font-size:13px;border-radius:999px}' +
      '#wf-vault .nl{display:grid;gap:6px}#wf-vault .nl button{display:block;width:100%;text-align:left;padding:10px 12px;min-height:52px}#wf-vault .nl b{display:block;font-size:15px}' +
      '#wf-vault .nl span{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:13px;font-weight:400;opacity:.72}' +
      '#wf-vault .meta,#wf-vault .msg{font-size:13px;opacity:.78;margin:4px 0}#wf-vault .msg.err{opacity:1;color:#ffb3a0}#wf-vault .body{white-space:pre-wrap;overflow-wrap:anywhere;font-size:15px;line-height:1.6;margin-top:10px}' +
      '#wf-vault h3{margin:6px 0 2px;font:700 19px -apple-system,system-ui,sans-serif;letter-spacing:0;overflow-wrap:anywhere}#wf-vault h4{margin:14px 0 4px;font:700 11px -apple-system,system-ui,sans-serif;letter-spacing:.14em;opacity:.7}' +
      '#wf-vault input[type=password]{display:block;width:100%;min-height:46px;margin:6px 0;padding:0 12px;font-size:16px;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.35);color:#fff}' +
      '#wf-vault .pick{position:relative;display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 16px;border-radius:14px;font-weight:600;background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.22);overflow:hidden}' +
      '#wf-vault .pick input{position:absolute;inset:0;opacity:0;font-size:16px}#wf-vault .warn{color:#ffd29a}';
    document.head.appendChild(s);
  }
  function panel() {
    if (P) return P;
    css(); P = h('div', 'panel'); P.id = 'wf-vault'; P.setAttribute('role', 'dialog'); P.setAttribute('aria-label', 'Vault'); document.body.appendChild(P);
    ['pointerdown', 'touchstart', 'mousedown', 'click', 'wheel', 'keydown', 'keyup', 'keypress'].forEach(function (n) { P.addEventListener(n, function (e) { e.stopPropagation(); }, { passive: true }); });
    return P;
  }
  function close() { if (P) P.classList.remove('open'); document.body.classList.remove('reading'); view.note = null; }
  function head(title, back) {
    var d = h('div', 'hd'); if (back) d.appendChild(btn('‹', back, 'x')); d.appendChild(h('h2', null, title)); d.appendChild(btn('✕', close, 'x')); return d;
  }
  function fmtDate(s) { try { return new Date(s).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }); } catch (e) { return ''; } }

  function picker(label) {
    var l = h('label', 'pick', label), i = document.createElement('input'); i.type = 'file';
    i.addEventListener('change', function () { var f = i.files && i.files[0]; i.value = ''; if (f) read(f); });
    l.appendChild(i); return l;
  }
  async function read(file) {
    pending = null; view.note = null; view.msg = 'Reading ' + file.name + ' on this phone…'; render();
    try {
      var r = await CORE.build(await file.arrayBuffer(), file.name), parts = CORE.split(r.notes);
      if (!r.notes.length) { view.msg = '!No notes found in ' + file.name + '. Pick the zip of your vault folder.'; return render(); }
      pending = { vault: r.vault, clear: parts.clear, sealed: parts.sealed, file: file.name };
      if (!parts.sealed.length) return store(null);
      view.msg = ''; render();
    } catch (err) { view.msg = '!Could not read ' + file.name + ': ' + err.message; render(); }
  }
  async function store(pass) {
    var p = pending; if (!p) return;
    try {
      view.msg = pass ? 'Locking Medbay and Mess Hall notes…' : 'Saving…'; render();
      var s = pass ? await CORE.sealAll(pass, p.sealed) : { seal: null, records: [] }, rooms = {};
      p.clear.forEach(function (n) { rooms[n.room] = (rooms[n.room] || 0) + 1; }); s.records.forEach(function (n) { rooms[n.room] = (rooms[n.room] || 0) + 1; });
      if (!pass) p.vault.skipped.leftOut = p.sealed.length;
      var v = Object.assign({}, p.vault, { schema: 1, loadedAt: new Date().toISOString(), noteCount: p.clear.length + s.records.length, rooms: rooms, seal: s.seal });
      await save(v, p.clear, s.records);
      setActive(v.id); delete keys[v.id]; cache = {}; pending = null;
      try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
      var sk = v.skipped, extra = [];
      if (sk.private) extra.push(sk.private + ' private note(s) dropped');
      if (sk.leftOut) extra.push(sk.leftOut + ' Medbay/Mess Hall note(s) left out');
      if (sk.failed) extra.push(sk.failed + ' file(s) could not be read');
      if (sk.tooBig) extra.push(sk.tooBig + ' note(s) over 2 MB skipped');
      view.room = null; view.msg = 'Saved ' + v.noteCount + ' notes from ' + v.name + ' on this phone.' + (extra.length ? ' ' + extra.join(', ') + '.' : '');
      render(); row();
    } catch (err) { view.msg = '!Could not save: ' + err.message; render(); }
  }

  async function notesFor(v, room) {
    var k = v.id + '/' + room; if (cache[k]) return cache[k];
    var list = await roomNotes(v.id, room);
    if (CORE.SEALED.indexOf(room) >= 0) {
      if (!keys[v.id]) return null;
      var out = []; for (var i = 0; i < list.length; i++) { try { out.push(await CORE.dec(keys[v.id], list[i])); } catch (e) {} } list = out;
    }
    list.sort(function (a, b) { return a.title.localeCompare(b.title); });
    return (cache[k] = list);
  }
  async function noteById(v, id) {
    var n = await getNote(v.id, id); if (!n) return null;
    if (n.sealed) { if (!keys[v.id]) return null; try { return await CORE.dec(keys[v.id], n); } catch (e) { return null; } }
    return n;
  }

  var token = 0;
  async function render() {
    var my = ++token, p = panel(), v = null;
    try { v = await active(); } catch (e) { v = null; view.msg = view.msg || '!This browser cannot keep a vault (storage is blocked).'; }
    if (my !== token) return;
    var f = document.createDocumentFragment();
    if (view.note && v) { await renderNote(f, v, view.note); if (my === token) p.replaceChildren(f); return; }
    f.appendChild(head('VAULT'));
    if (view.msg) f.appendChild(h('p', 'msg' + (view.msg[0] === '!' ? ' err' : ''), view.msg.replace(/^!/, '')));
    if (pending) { renderSeal(f); p.replaceChildren(f); return; }
    if (!v) {
      f.appendChild(h('p', null, 'No vault on this phone yet.'));
      f.appendChild(h('p', 'meta', 'In the Files app, long-press your vault folder and tap Compress. Then load the zip here. The ship reads it on this phone and keeps it here. Nothing is uploaded.'));
      var r0 = h('div', 'row'); r0.appendChild(picker('Load vault zip')); f.appendChild(r0);
      p.replaceChildren(f); return;
    }
    f.appendChild(h('p', 'meta', v.name + ' · ' + v.noteCount + ' notes · loaded ' + fmtDate(v.loadedAt)));
    var rooms = CORE.ORDER.filter(function (r) { return v.rooms && v.rooms[r]; });
    if (!view.room || rooms.indexOf(view.room) < 0) view.room = rooms.indexOf(PAGE) >= 0 ? PAGE : rooms[0];
    var chips = h('div', 'chips');
    rooms.forEach(function (r) { var b = btn(R[r] + ' ' + v.rooms[r] + (CORE.SEALED.indexOf(r) >= 0 && !keys[v.id] ? ' · locked' : ''), function () { view.room = r; view.msg = ''; render(); }, r === view.room ? 'sel' : ''); chips.appendChild(b); });
    f.appendChild(chips);
    if (view.room) {
      var list = await notesFor(v, view.room); if (my !== token) return;
      if (list === null) renderLock(f, v);
      else { var nl = h('div', 'nl'); list.forEach(function (n) { var b = btn('', function () { view.note = n.id; render(); }); b.appendChild(h('b', null, n.title)); if (n.excerpt) b.appendChild(h('span', null, n.excerpt)); nl.appendChild(b); }); f.appendChild(nl); }
    }
    var acts = h('div', 'row'); acts.appendChild(picker('Load new zip'));
    acts.appendChild(btn(view.forget === v.id ? 'Tap again to forget' : 'Forget vault', async function () {
      if (view.forget !== v.id) { view.forget = v.id; return render(); }
      view.forget = null; await forget(v.id); delete keys[v.id]; cache = {}; view.msg = v.name + ' was removed from this phone.'; render(); row();
    }, view.forget === v.id ? 'warn' : ''));
    f.appendChild(acts);
    var all = await vaults(); if (my !== token) return;
    if (all.length > 1) {
      f.appendChild(h('h4', null, 'OTHER VAULTS ON THIS PHONE'));
      var ov = h('div', 'row'); all.filter(function (x) { return x.id !== v.id; }).forEach(function (x) { ov.appendChild(btn(x.name, function () { setActive(x.id); view.room = null; view.msg = ''; render(); row(); })); }); f.appendChild(ov);
    }
    f.appendChild(h('p', 'meta', 'Kept on this phone only. Rooms come from room: in a note’s frontmatter or a #room/ tag; the rest go to the Library. Medbay and Mess Hall stay locked.'));
    p.replaceChildren(f);
  }
  function renderSeal(f) {
    var p = pending;
    f.appendChild(h('p', null, (p.clear.length + p.sealed.length) + ' notes are ready. ' + p.sealed.length + ' of them belong in Medbay or Mess Hall.'));
    f.appendChild(h('p', 'meta', 'Those are only kept locked. Choose a passphrase to lock them. You will type it each time you open those rooms. If you forget it, load the zip again.'));
    var a = document.createElement('input'), b = document.createElement('input');
    [a, b].forEach(function (i, k) { i.type = 'password'; i.autocomplete = 'new-password'; i.autocapitalize = 'off'; i.spellcheck = false; i.placeholder = k ? 'Type it again' : 'Passphrase'; f.appendChild(i); });
    var r = h('div', 'row');
    r.appendChild(btn('Lock and save', function () {
      if (a.value.length < 6) { view.msg = '!Use at least 6 characters.'; return render(); }
      if (a.value !== b.value) { view.msg = '!The two passphrases do not match.'; return render(); }
      var pass = a.value; a.value = b.value = ''; store(pass);
    }, 'sel'));
    r.appendChild(btn('Leave them out', function () { store(null); }));
    r.appendChild(btn('Cancel', function () { pending = null; view.msg = ''; render(); }));
    f.appendChild(r);
  }
  function renderLock(f, v) {
    f.appendChild(h('p', null, R[view.room] + ' is locked.'));
    if (!v.seal) { f.appendChild(h('p', 'meta', 'No passphrase was set for this vault.')); return; }
    var i = document.createElement('input'); i.type = 'password'; i.autocomplete = 'current-password'; i.autocapitalize = 'off'; i.spellcheck = false; i.placeholder = 'Passphrase'; f.appendChild(i);
    var r = h('div', 'row');
    var go = btn('Unlock', async function () {
      var pass = i.value; i.value = ''; view.msg = 'Unlocking…'; render();
      var k = await CORE.unlock(pass, v.seal);
      if (k) { keys[v.id] = k; cache = {}; view.msg = ''; } else view.msg = '!Wrong passphrase. It stays locked.';
      render();
    }, 'sel');
    i.addEventListener('keydown', function (e) { if (e.key === 'Enter') go.click(); });
    r.appendChild(go); f.appendChild(r);
  }
  async function renderNote(f, v, id) {
    var n = await noteById(v, id);
    f.appendChild(head(n ? R[n.room].toUpperCase() : 'VAULT', function () { view.note = null; render(); }));
    if (!n) { f.appendChild(h('p', 'msg', 'This note is locked or no longer on this phone.')); return; }
    f.appendChild(h('h3', null, n.title));
    f.appendChild(h('p', 'meta', [n.folder || null, n.words + ' words', n.tags.length ? n.tags.map(function (t) { return '#' + t; }).join(' ') : null].filter(Boolean).join(' · ')));
    f.appendChild(h('div', 'body', n.body));
    async function links(label, ids) {
      var out = []; for (var i = 0; i < ids.length; i++) { var m = await noteById(v, ids[i]); if (m) out.push(m); }
      if (!out.length) return; f.appendChild(h('h4', null, label));
      var r = h('div', 'row'); out.forEach(function (m) { r.appendChild(btn(m.title, function () { view.note = m.id; render(); })); }); f.appendChild(r);
    }
    await links('LINKS TO', n.links || []); await links('LINKED FROM', n.backlinks || []);
    if (n.unresolved && n.unresolved.length) f.appendChild(h('p', 'meta', 'Not in this vault: ' + n.unresolved.join(', ')));
  }

  function open(room) { panel().classList.add('open'); document.body.classList.add('reading'); if (room && R[room]) view.room = room; view.note = null; render(); }

  // Settings › Second brain › Vault (same glass tile as the other Settings rows)
  var ICON = '<span class="em ic" style="--c:#7fe3d4"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16v12H4z"/><path d="M4 10h16M9 14h6"/></svg></span>';
  async function row() {
    var set = document.getElementById('wf-set'); if (!set) return;
    var b = set.querySelector('.wf-vaultrow');
    if (!b) {
      var gh = h('div', 'wf-gh wf-ghv', 'Second brain'); gh.style.order = 40; set.appendChild(gh);
      b = document.createElement('b'); b.className = 'wf-vaultrow'; b.setAttribute('role', 'button'); b.tabIndex = 0; b.style.order = 41;
      b.innerHTML = ICON + '<span class="lb">Vault</span><span class="st"></span>';
      function go(e) { e.stopPropagation(); set.classList.remove('open'); var g = document.querySelector('#wf-btns [aria-label="Settings"]'); if (g) g.classList.remove('open'); open(PAGE); }
      b.addEventListener('click', go); b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(e); } });
      set.appendChild(b);
    }
    try { var v = await active(); b.querySelector('.st').textContent = v ? v.noteCount + ' notes' : 'Empty'; } catch (e) { b.querySelector('.st').textContent = ''; }
  }
  var tries = 0, iv = setInterval(function () { if (document.getElementById('wf-set')) { clearInterval(iv); row(); } else if (++tries > 60) clearInterval(iv); }, 500);

  G.WF_VAULT = {
    open: open, close: close, active: active,
    notes: async function (room) { var v = await active(); if (!v || CORE.SEALED.indexOf(room) >= 0) return []; return notesFor(v, room); },
    core: CORE
  };
})(typeof window !== 'undefined' ? window : globalThis);
