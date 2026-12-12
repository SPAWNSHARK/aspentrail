// WF_STORE (step 6): the one door to saved data. Load it FIRST on every page. No raw localStorage anywhere else (tests/storage-keys.test.mjs).
//   WF_STORE.get(key, fallback) / set(key, value) / update(key, fn, fallback)   JSON values
//   WF_STORE.subscribe(key, fn) -> unsubscribe      WF_STORE.export(scope) / import(dump)      WF_STORE.flush()
//   WF_STORE.local.getItem / setItem / removeItem   raw strings, same shape as the browser's storage
// Scopes: device (this phone only, never synced) · progress (game save) · session (this tab, kept in sessionStorage) · private (never saved).
// Writes are held for a moment and saved together; reads always see them. Leaving or hiding the page saves at once.
(function () {
  if (window.WF_STORE) return;
  var SCHEMA = 1, DELAY = 250, REG = {};
  function reg(scope, keys) { keys.split(' ').forEach(function (k) { REG[k] = { scope: scope, v: 1, merge: 'last-write', syncs: scope === 'progress' }; }); }
  reg('device', 'wf-glass wf-perf wf-gfx wf-perfhud wf-stick2 wf-vol wf-view wf-mute wf-zoom wf-ai-voice wf-tv-v10 wf-ux-prefs-v1 wf-schema');
  reg('device', 'wf-vault-active');   /* vault.js: id of the vault in use. Note text lives in IndexedDB on this phone, never here */
  reg('progress', 'wf-credits wf-inv wf-goals wf-goals-seen wf-done wf-mission wf-visited wf-near wf-discoveries wf-upgrades wf-faults wf-fault-next wf-crew wf-social-v3 wf-order wf-mode2 wf-warp');
  reg('progress', 'wf-armed wf-armory-selected wf-clip wf-cells0 wf-holo-best wf-dance-best wf-bounty wf-captains-log wf-glass-count wf-glass-day wf-brawlwins wf-days wf-ration wf-star-garden-v1 wf-ux-favorites-v1 wf-ux-activity-v1 wf-ux-seen-v1');
  reg('progress', 'wf-house-plan-v1 wayfarer.captain.v1 wayfarer.player.outfit wayfarer.player.helmet');
  reg('session', 'wf-ammo-boot wf-opened wf-goto wf-arrive wf-loadscreen wf-warp-grace wf-force-fresh wf-passout wf-hp');

  var pending = new Map(), mem = new Map(), subs = {}, timer = 0, closing = false, warned = false;
  function disk() { try { return window.localStorage; } catch (e) { return null; } }
  function commit(k, v) {
    try { var d = disk(); if (v === null) d.removeItem(k); else d.setItem(k, v); mem.delete(k); }
    catch (e) { mem.set(k, v); if (!warned) { warned = true; console.warn('WF_STORE: could not save (storage full or blocked); keeping it for this visit', e); } }
  }
  function flush() { clearTimeout(timer); timer = 0; var q = pending; pending = new Map(); q.forEach(function (v, k) { commit(k, v); }); }
  function getItem(k) {
    if (pending.has(k)) return pending.get(k);
    if (mem.has(k)) return mem.get(k);
    try { return disk().getItem(k); } catch (e) { return null; }
  }
  function tell(k) { (subs[k] || []).forEach(function (f) { try { f(parse(getItem(k)), k); } catch (e) { console.warn('WF_STORE subscriber', k, e); } }); }
  function put(k, v) {
    if (!REG[k]) console.warn('WF_STORE: unregistered key', k);
    if (REG[k] && REG[k].scope === 'private') return;
    pending.set(k, v);
    if (closing) flush(); else if (!timer) timer = setTimeout(flush, DELAY);
    if (subs[k]) tell(k);
  }
  function parse(raw, fallback) { if (raw === null || raw === undefined) return fallback; try { return JSON.parse(raw); } catch (e) { return fallback; } }
  var local = { getItem: getItem, setItem: function (k, v) { put(k, String(v)); }, removeItem: function (k) { put(k, null); } };

  function leaving() { closing = true; flush(); }   /* anything written while the page is going away is saved straight to disk */
  addEventListener('pagehide', leaving); addEventListener('beforeunload', flush);
  addEventListener('pageshow', function () { closing = false; });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') leaving(); else closing = false; });
  addEventListener('storage', function (e) { if (e.key && subs[e.key]) tell(e.key); });

  // migrations: MIGRATIONS[n] brings a save from schema n to n+1. Each must be safe to run on an empty or already-migrated save.
  var MIGRATIONS = [function () {   /* planet shard counts used to share the Glass setting's key */
    var o = getItem('wf-glass'); if (o !== null && /^\d+$/.test(o)) { if (getItem('wf-glass-count') === null) local.setItem('wf-glass-count', o); local.removeItem('wf-glass'); }
  }];
  var at = +getItem('wf-schema') || 0;
  if (at < SCHEMA) { try { for (var i = at; i < SCHEMA; i++) MIGRATIONS[i](); local.setItem('wf-schema', SCHEMA); } catch (e) { console.warn('WF_STORE migration', e); } flush(); }

  window.WF_STORE = {
    registry: REG, local: local, flush: flush,
    get: function (k, fallback) { return parse(getItem(k), fallback); },
    set: function (k, v) { if (v === undefined) local.removeItem(k); else local.setItem(k, JSON.stringify(v)); },
    update: function (k, fn, fallback) { var v = fn(parse(getItem(k), fallback)); this.set(k, v); return v; },
    subscribe: function (k, fn) { (subs[k] = subs[k] || []).push(fn); return function () { subs[k] = subs[k].filter(function (f) { return f !== fn; }); }; },
    export: function (scope) { scope = scope || 'progress'; var data = {}; Object.keys(REG).forEach(function (k) { if (REG[k].scope !== scope || scope === 'session' || scope === 'private') return; var v = getItem(k); if (v !== null) data[k] = v; }); return { schema: SCHEMA, scope: scope, data: data }; },
    import: function (dump) { var n = 0; if (!dump || !dump.data || dump.schema > SCHEMA) return n; Object.keys(dump.data).forEach(function (k) { var r = REG[k]; if (!r || r.scope === 'session' || r.scope === 'private' || typeof dump.data[k] !== 'string') return; local.setItem(k, dump.data[k]); n++; }); flush(); return n; }
  };
}());
