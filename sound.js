// SS Wayfarer — every sound, synthesised live with WebAudio (no audio files). Shared by every page.
// iOS only lets audio start after a touch, so the engine unlocks on the first tap / key. Mute: the speaker button or key M
// (localStorage 'wf-mute'). MUSIC plays only in Flight Mode and its transition scenes (user, Nov 25).
//   WF_SOUND.hum(on)        interior ship hum (auto on A-Frame pages)      WF_SOUND.warp(0..1)   light-speed whoosh layer
//   WF_SOUND.door() .step() .beep() .meow() .murmur(on)                     interior one-shots / beds
//   WF_SOUND.droid(kind,pan,vol) .cat(kind,pan,vol) .alien(kind,pan,vol)    varied voices (kind omitted = random)
//   WF_SOUND.speak(text, 'robot'|'intercom'|'kvetar'|'ai')                    spoken lines (device TTS / alien clicks)
//   WF_SOUND.laser() .enemyLaser() .boom(big) .flyby(pan) .engine(on) .warpRise()   Flight Mode
//   WF_SOUND.music(mode|null)  'explore' | 'combat' | null (fade out)        WF_SOUND.button(parent)  adds the mute toggle
(function () {
  function VOL() { try { var v = parseFloat(WF_STORE.local.getItem('wf-vol')); return isNaN(v) ? 1 : Math.max(0, Math.min(1, v)); } catch (e) { return 1; } }
  var AC = window.AudioContext || window.webkitAudioContext, ctx = null, master = null, sfx = null, mus = null, noiseBuf = null;
  var muted = false; try { muted = WF_STORE.local.getItem('wf-mute') === '1'; } catch (e) {}
  var pending = [], humNodes = null, warpNodes = null, engineNodes = null, murmurNodes = null, musicState = null;
  function init() {
    if (ctx || !AC) return !!ctx;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = muted ? 0 : 0.9 * VOL(); master.connect(ctx.destination);
    var comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.connect(master);
    sfx = ctx.createGain(); sfx.gain.value = 0.8; sfx.connect(comp); mus = ctx.createGain(); mus.gain.value = 0.45; mus.connect(comp);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); var d = noiseBuf.getChannelData(0), last = 0;
    for (var i = 0; i < d.length; i++) { var w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = w * 0.5 + last * 3.0; }   // white + brown
    return true;
  }
  // iOS: Web Audio obeys the SILENT SWITCH unless the page's audio session is 'playback' — so the hum/music stayed silent until some
  // <audio> file happened to play (a door / nav sound). Ask for playback up front (Safari 16.4+) and, on the first touch, play a
  // tiny silent <audio> clip, which flips the session on older iOS too. Every touch/click/key keeps nudging the context awake.
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
  var silentDone = false;
  function silent() { if (silentDone) return; silentDone = true; try { var a = new Audio('data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='); a.setAttribute('playsinline', ''); a.volume = 0.01; a.play().catch(function () { silentDone = false; }); } catch (e) {} }
  function unlock() { silent(); if (!init()) return; if (ctx.state !== 'running') ctx.resume(); var p = pending; pending = []; p.forEach(function (f) { f(); }); }
  ['touchstart', 'touchend', 'pointerdown', 'pointerup', 'mousedown', 'keydown', 'click'].forEach(function (n) { addEventListener(n, unlock, { capture: true, passive: true }); });
  try { init(); } catch (e) {}                                  // desktop browsers that remember you may let it start right away
  function ready(f) { if (ctx && ctx.state === 'running') f(); else { pending.push(f); if (ctx) ctx.resume().then(function () { var p = pending; pending = []; p.forEach(function (g) { g(); }); }).catch(function () {}); } }
  function now() { return ctx.currentTime; }
  function noise(dur) { var s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = dur == null; return s; }
  function env(g, t, a, peak, dcy) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dcy); }
  function osc(type, f) { var o = ctx.createOscillator(); o.type = type; o.frequency.value = f; return o; }
  function out(node, pan, bus) { if (pan && ctx.createStereoPanner) { var p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); node.connect(p); p.connect(bus || sfx); } else node.connect(bus || sfx); }

  var S = {
    muted: function () { return muted; },
    ctx: function () { return ctx; }, bus: function () { return sfx; },   // Halcyon audio controller shares the game's context and sfx bus
    volume: function (v) { if (v != null) { try { WF_STORE.local.setItem('wf-vol', String(Math.max(0, Math.min(1, v)))); } catch (e) {} if (master && !muted) master.gain.setTargetAtTime(0.9 * VOL(), now(), 0.03); } return VOL(); },
    setMute: function (m) { muted = m; try { WF_STORE.local.setItem('wf-mute', m ? '1' : '0'); } catch (e) {} if (master) master.gain.setTargetAtTime(m ? 0 : 0.9 * VOL(), now(), 0.05); document.querySelectorAll('.wf-snd').forEach(function (b) { b.innerHTML = icon(); }); },
    // ── interior beds ──
    hum: function (on) { ready(function () {
      if (on && !humNodes) { var g = ctx.createGain(); g.gain.value = 0; g.connect(sfx); var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220; lp.connect(g);
        var o1 = osc('sawtooth', 48), o2 = osc('sawtooth', 48.6), o3 = osc('sine', 96); [o1, o2].forEach(function (o) { o.connect(lp); o.start(); }); var g3 = ctx.createGain(); g3.gain.value = 0.25; o3.connect(g3); g3.connect(g); o3.start();
        var n = noise(), nl = ctx.createBiquadFilter(); nl.type = 'lowpass'; nl.frequency.value = 340; var ng = ctx.createGain(); ng.gain.value = 0.35; n.connect(nl); nl.connect(ng); ng.connect(g); n.start();
        var lfo = osc('sine', 0.13), lg = ctx.createGain(); lg.gain.value = 40; lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
        g.gain.setTargetAtTime(0.045, now(), 1.2); humNodes = { g: g, stop: [o1, o2, o3, n, lfo] }; }
      if (!on && humNodes) { humNodes.g.gain.setTargetAtTime(0, now(), 0.4); var h = humNodes; humNodes = null; setTimeout(function () { h.stop.forEach(function (o) { try { o.stop(); } catch (e) {} }); }, 1500); }
    }); },
    warp: function (v) { if (!ctx || ctx.state !== 'running') return;   // light-speed whoosh layer, 0..1
      if (!warpNodes) { var g = ctx.createGain(); g.gain.value = 0; g.connect(sfx); var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = 0.7; bp.connect(g); var n = noise(); n.connect(bp); n.start();
        var lfo = osc('sine', 0.4), lg = ctx.createGain(); lg.gain.value = 300; lfo.connect(lg); lg.connect(bp.frequency); lfo.start(); warpNodes = { g: g }; }
      warpNodes.g.gain.setTargetAtTime(0.18 * v, now(), 0.3); },
    murmur: function (on) { ready(function () {   // club crowd: many soft voices = band-limited noise with slow wobble
      if (on && !murmurNodes) { var g = ctx.createGain(); g.gain.value = 0; g.connect(sfx); var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 520; bp.Q.value = 1.1; bp.connect(g); var n = noise(); n.connect(bp); n.start();
        var lfo = osc('sine', 0.7), lg = ctx.createGain(); lg.gain.value = 160; lfo.connect(lg); lg.connect(bp.frequency); lfo.start(); g.gain.setTargetAtTime(0.09, now(), 1); murmurNodes = { g: g }; }
      if (!on && murmurNodes) murmurNodes.g.gain.setTargetAtTime(0, now(), 0.3);
    }); },
    // ── interior one-shots ──
    door: function () { ready(function () { var t = now(), n = noise(), bp = ctx.createBiquadFilter(), g = ctx.createGain(); bp.type = 'bandpass'; bp.Q.value = 1.2; bp.frequency.setValueAtTime(2400, t); bp.frequency.exponentialRampToValueAtTime(500, t + 0.55);
      n.connect(bp); bp.connect(g); env(g, t, 0.02, 0.35, 0.6); out(g); n.start(t); n.stop(t + 0.8);
      var o = osc('sine', 90), og = ctx.createGain(); o.frequency.exponentialRampToValueAtTime(45, t + 0.25); o.connect(og); env(og, t + 0.45, 0.01, 0.4, 0.3); out(og); o.start(t + 0.45); o.stop(t + 0.9); }); },
    step: function () { if (!ctx || ctx.state !== 'running') return; var t = now(), n = noise(), lp = ctx.createBiquadFilter(), g = ctx.createGain(); lp.type = 'lowpass'; lp.frequency.value = 380 + Math.random() * 120;
      n.connect(lp); lp.connect(g); env(g, t, 0.005, 0.22, 0.12); out(g); n.start(t, Math.random()); n.stop(t + 0.2); },
    beep: function (pan) { ready(function () {   // droid chatter: quick chirps and warbles
      var t = now(), k = 3 + Math.floor(Math.random() * 6);
      for (var i = 0; i < k; i++) { var o = osc(Math.random() < 0.7 ? 'sine' : 'triangle', 900 + Math.random() * 2400), g = ctx.createGain(), d = 0.04 + Math.random() * 0.09;
        if (Math.random() < 0.4) o.frequency.exponentialRampToValueAtTime(600 + Math.random() * 3000, t + d); o.connect(g); env(g, t, 0.005, 0.07, d); out(g, pan); o.start(t); o.stop(t + d + 0.05); t += d + Math.random() * 0.05; } }); },
    meow: function (pan) { ready(function () {   // a cat: sawtooth through a moving formant, pitch rising then falling
      var t = now(), f0 = 520 + Math.random() * 260, dur = 0.5 + Math.random() * 0.4, o = osc('sawtooth', f0), bp = ctx.createBiquadFilter(), bp2 = ctx.createBiquadFilter(), g = ctx.createGain();
      o.frequency.setValueAtTime(f0 * 0.85, t); o.frequency.linearRampToValueAtTime(f0 * 1.25, t + dur * 0.35); o.frequency.linearRampToValueAtTime(f0 * 0.7, t + dur);
      bp.type = 'bandpass'; bp.Q.value = 6; bp.frequency.setValueAtTime(900, t); bp.frequency.linearRampToValueAtTime(1800, t + dur * 0.4); bp.frequency.linearRampToValueAtTime(700, t + dur);
      bp2.type = 'bandpass'; bp2.Q.value = 8; bp2.frequency.value = 2900; var g2 = ctx.createGain(); g2.gain.value = 0.4;
      o.connect(bp); o.connect(bp2); bp2.connect(g2); g2.connect(g); bp.connect(g); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.06); g.gain.setValueAtTime(0.22, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      out(g, pan); o.start(t); o.stop(t + dur + 0.05); }); },
    // blaster(kind, pan, vol): sci-fi energy weapon synthesis — 'sidearm' pulse pistol, 'rifle' plasma carbine, 'baton' shock baton, 'hit' impact sizzle, 'reload' cell charge-up, 'shield' hum swell
    blaster: function (kind, pan, vol) { ready(function () {
      var t = now(), bus = ctx.createGain(); bus.gain.value = (vol == null ? 1 : vol) * 0.8; var dl = ctx.createDelay(0.3), fb = ctx.createGain(), wet = ctx.createGain(); dl.delayTime.value = 0.085; fb.gain.value = 0.32; wet.gain.value = 0.35; bus.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wet); out(bus, pan); out(wet, pan);
      function sweep(type, f0, f1, d, peak, lpf) { var o = osc(type, f0), g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lpf || 6000; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); o.connect(f); f.connect(g); env(g, t, 0.002, peak, d); g.connect(bus); o.start(t); o.stop(t + d + 0.05); }
      function crack(d, peak, hpf) { var n = noise(), h = ctx.createBiquadFilter(), g = ctx.createGain(); h.type = 'highpass'; h.frequency.value = hpf; n.connect(h); h.connect(g); env(g, t, 0.001, peak, d); g.connect(bus); n.start(t, Math.random()); n.stop(t + d + 0.05); }
      if (kind === 'sidearm') { sweep('sine', 3000, 260, 0.2, 0.5); sweep('sawtooth', 1500, 180, 0.17, 0.18, 3500); sweep('sine', 5200, 900, 0.07, 0.14); crack(0.03, 0.35, 5000); }
      else if (kind === 'rifle') { sweep('sawtooth', 1900, 110, 0.3, 0.3, 3000); sweep('sine', 2400, 150, 0.26, 0.4); sweep('square', 900, 70, 0.18, 0.12, 1800); sweep('sine', 120, 45, 0.28, 0.55); crack(0.045, 0.45, 3500); }
      else if (kind === 'scatter') { sweep('sawtooth', 700, 60, 0.28, 0.4, 2200); sweep('sine', 150, 40, 0.3, 0.7); crack(0.14, 0.7, 1200); }
      else if (kind === 'marksman') { sweep('sine', 6000, 200, 0.34, 0.45); sweep('square', 2200, 90, 0.4, 0.14, 2600); sweep('sine', 100, 38, 0.35, 0.6); crack(0.025, 0.6, 6000); }
      else if (kind === 'launcher') { sweep('sine', 90, 520, 0.18, 0.5); sweep('sawtooth', 480, 55, 0.45, 0.3, 1400); sweep('sine', 70, 30, 0.5, 0.8); crack(0.2, 0.4, 800); }
      else if (kind === 'baton') { var o = osc('sawtooth', 110), am = osc('square', 62), g = ctx.createGain(), ag = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.8; ag.gain.value = 0.5; am.connect(ag); ag.connect(g.gain); g.gain.value = 0.5; o.connect(f); f.connect(g); g.connect(bus); env(bus, t, 0.003, 1.0, 0.32); o.start(t); am.start(t); o.stop(t + 0.4); am.stop(t + 0.4); crack(0.28, 0.4, 2500); sweep('sine', 1800, 300, 0.16, 0.3); }
      else if (kind === 'hit') { var n = noise(), b = ctx.createBiquadFilter(), g2 = ctx.createGain(); b.type = 'bandpass'; b.Q.value = 1.2; b.frequency.setValueAtTime(5200, t); b.frequency.exponentialRampToValueAtTime(900, t + 0.22); n.connect(b); b.connect(g2); env(g2, t, 0.002, 0.5, 0.22); g2.connect(bus); n.start(t, Math.random()); n.stop(t + 0.3); sweep('sine', 260, 60, 0.18, 0.45); }
      else if (kind === 'reload') { sweep('sine', 260, 2000, 0.7, 0.28); sweep('triangle', 130, 1000, 0.7, 0.16, 2500); t += 0.72; crack(0.04, 0.5, 4000); sweep('sine', 900, 400, 0.08, 0.3); }
      else if (kind === 'shield') { sweep('sine', 160, 520, 0.4, 0.4); sweep('triangle', 80, 260, 0.4, 0.3); }
    }); },
    // zap(pan, vol): electrical crackle (faults)   alarm(): two-tone red-alert klaxon   chime(ok): repair success / fail
    zap: function (pan, vol) { ready(function () { var t = now(), g0 = ctx.createGain(); g0.gain.value = vol == null ? 1 : vol; out(g0, pan);
      for (var i = 0, k = 3 + Math.floor(Math.random() * 5); i < k; i++) { var n = noise(), hp = ctx.createBiquadFilter(), g = ctx.createGain(); hp.type = 'highpass'; hp.frequency.value = 1500 + Math.random() * 3000;
        n.connect(hp); hp.connect(g); env(g, t, 0.001, 0.25, 0.02 + Math.random() * 0.05); g.connect(g0); n.start(t, Math.random()); n.stop(t + 0.1); t += 0.02 + Math.random() * 0.07; } }); },
    alarm: function () { ready(function () { var t = now(); for (var i = 0; i < 2; i++) { var o = osc('sawtooth', 620), lp = ctx.createBiquadFilter(), g = ctx.createGain(); lp.type = 'lowpass'; lp.frequency.value = 1800;
      o.frequency.setValueAtTime(620, t); o.frequency.linearRampToValueAtTime(880, t + 0.45); o.connect(lp); lp.connect(g); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.05); g.gain.setValueAtTime(0.12, t + 0.42); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55); out(g); o.start(t); o.stop(t + 0.6); t += 0.7; } }); },
    chime: function (ok) { ready(function () { var t = now(); (ok ? [660, 880, 1320] : [300, 220]).forEach(function (f, i) { var o = osc('triangle', f), g = ctx.createGain(); o.connect(g); env(g, t + i * 0.09, 0.005, 0.12, ok ? 0.35 : 0.25); out(g); o.start(t + i * 0.09); o.stop(t + i * 0.09 + 0.5); }); }); },
    // SPOKEN VOICES (user, Nov 26: "any time a droid speaks over the intercom it needs a robotic voice… beep boop for robots,
    // clicking for K'Vetar"). speak(text, 'robot' | 'intercom' | 'kvetar' | 'ai'). Robots use the device's text-to-speech with the
    // most robotic voice it has (Apple's Zarvox / Trinoids / Fred / Ralph novelty voices, else a low flat pitch) wrapped in
    // chirps; 'intercom' adds a crackle + chime first. K'Vetar don't speak our language: a click/chitter per word, timed like speech.
    speak: function (text, kind, o) {
      if (muted || !text) return; o = o || {}; kind = kind || 'robot'; var pan = o.pan || 0, vol = o.vol == null ? 1 : o.vol;
      var words = String(text).split(/\s+/).filter(Boolean);
      if (kind === 'kvetar') { var K = ['click', 'chitter', 'query', 'click', 'hum']; words.slice(0, 14).forEach(function (w, i) { setTimeout(function () { S.alien(i === words.length - 1 && /\?$/.test(text) ? 'query' : K[(w.length + i) % K.length], pan, vol * 0.8); }, i * (140 + Math.min(w.length, 8) * 22)); }); return; }
      var tts = window.speechSynthesis;
      if (kind === 'intercom') { ready(function () { var t = now(), n = noise(), bp = ctx.createBiquadFilter(), g = ctx.createGain(); bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 0.8; n.connect(bp); bp.connect(g); env(g, t, 0.005, 0.18, 0.18); out(g, pan); n.start(t, Math.random()); n.stop(t + 0.25);
        [880, 1320].forEach(function (f, i) { var oo = osc('sine', f), gg = ctx.createGain(); oo.connect(gg); env(gg, t + 0.12 + i * 0.12, 0.005, 0.08, 0.16); out(gg, pan); oo.start(t + 0.12 + i * 0.12); oo.stop(t + 0.5 + i * 0.12); }); }); }
      if (kind !== 'ai') S.droid(Math.random() < 0.5 ? 'chatter' : 'whistle', pan, vol * 0.6);
      if (!tts) return;
      setTimeout(function () {
        try {
          if (kind !== 'ai') tts.cancel();
          var u = new SpeechSynthesisUtterance(String(text).replace(/[“”"✓·]/g, ' ')), vs = tts.getVoices(), pick = null;
          if (kind === 'ai') { pick = vs.filter(function (v) { return /Samantha|Karen|Moira|Serena|Ava|Google UK English Female/.test(v.name); })[0]; u.pitch = 0.92; u.rate = 1.02; }
          else { pick = vs.filter(function (v) { return /Zarvox|Trinoids|Fred|Ralph|Albert|Junior/.test(v.name); })[0]; u.pitch = pick ? 1 : 0.35; u.rate = pick ? 1 : 0.95; }
          if (pick) u.voice = pick; u.volume = Math.min(1, vol);
          u.onend = function () { if (kind !== 'ai') S.droid('affirm', pan, vol * 0.4); };
          tts.speak(u);
        } catch (e) {}
      }, kind === 'intercom' ? 520 : 260);
    },
    // ── VOICES (user, Nov 26: "more than one type of sound") ──
    // droid(kind, pan, vol): chatter · whistle · affirm · negative · ponder · servo · scan   (no kind = random)
    droid: function (kind, pan, vol) { ready(function () {
      var K = ['chatter', 'whistle', 'affirm', 'negative', 'ponder', 'servo', 'scan']; kind = kind || K[Math.floor(Math.random() * K.length)];
      var t = now(), v = vol == null ? 1 : vol, g0 = ctx.createGain(); g0.gain.value = v; out(g0, pan);
      function tone(type, f0, f1, at, d, peak) { var o = osc(type, f0), g = ctx.createGain(); o.frequency.setValueAtTime(f0, at); if (f1) o.frequency.exponentialRampToValueAtTime(f1, at + d); o.connect(g); env(g, at, 0.006, peak || 0.07, d); g.connect(g0); o.start(at); o.stop(at + d + 0.06); return o; }
      if (kind === 'chatter') { var k = 3 + Math.floor(Math.random() * 6); for (var i = 0; i < k; i++) { var d = 0.04 + Math.random() * 0.09; tone(Math.random() < 0.7 ? 'sine' : 'triangle', 900 + Math.random() * 2400, Math.random() < 0.4 ? 600 + Math.random() * 3000 : 0, t, d); t += d + Math.random() * 0.05; } }
      else if (kind === 'whistle') { var a = 1200 + Math.random() * 600; tone('sine', a, a * 1.9, t, 0.22, 0.08); tone('sine', a * 1.9, a * 0.8, t + 0.24, 0.3, 0.07); }
      else if (kind === 'affirm') { tone('triangle', 880, 0, t, 0.09, 0.08); tone('triangle', 1320, 0, t + 0.11, 0.14, 0.08); }
      else if (kind === 'negative') { tone('square', 420, 300, t, 0.16, 0.035); tone('square', 300, 210, t + 0.18, 0.22, 0.035); }
      else if (kind === 'ponder') { var o = tone('sine', 700, 0, t, 0.9, 0.06), lf = osc('sine', 7), lg = ctx.createGain(); lg.gain.value = 90; lf.connect(lg); lg.connect(o.frequency); o.frequency.linearRampToValueAtTime(1100, t + 0.5); o.frequency.linearRampToValueAtTime(820, t + 0.9); lf.start(t); lf.stop(t + 1); }
      else if (kind === 'servo') { var n = noise(), bp = ctx.createBiquadFilter(), g = ctx.createGain(); bp.type = 'bandpass'; bp.Q.value = 9; bp.frequency.setValueAtTime(600, t); bp.frequency.linearRampToValueAtTime(1500, t + 0.25); bp.frequency.linearRampToValueAtTime(900, t + 0.45); n.connect(bp); bp.connect(g); env(g, t, 0.03, 0.25, 0.45); g.connect(g0); n.start(t, Math.random()); n.stop(t + 0.55); tone('sawtooth', 110, 160, t, 0.4, 0.02); }
      else if (kind === 'scan') { var o2 = tone('triangle', 400, 2600, t, 0.55, 0.05); o2.frequency.exponentialRampToValueAtTime(400, t + 0.55); tone('sine', 2600, 0, t + 0.6, 0.05, 0.06); }
    }); },
    // cat(kind, pan, vol): meow · mew · trill · yowl · purr · chirp · chatter
    cat: function (kind, pan, vol) { ready(function () {
      var K = ['meow', 'mew', 'trill', 'yowl', 'chirp', 'chatter']; kind = kind || K[Math.floor(Math.random() * K.length)];
      var t = now(), v = vol == null ? 1 : vol, g0 = ctx.createGain(); g0.gain.value = v; out(g0, pan);
      function voice(f0, peakF, endF, dur, form, peak, am) {       // sawtooth through two moving formants, optional amplitude flutter
        var o = osc('sawtooth', f0), bp = ctx.createBiquadFilter(), bp2 = ctx.createBiquadFilter(), g = ctx.createGain(), g2 = ctx.createGain(); g2.gain.value = 0.4;
        o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(peakF, t + dur * 0.35); o.frequency.linearRampToValueAtTime(endF, t + dur);
        bp.type = 'bandpass'; bp.Q.value = 6; bp.frequency.setValueAtTime(form[0], t); bp.frequency.linearRampToValueAtTime(form[1], t + dur * 0.4); bp.frequency.linearRampToValueAtTime(form[2], t + dur);
        bp2.type = 'bandpass'; bp2.Q.value = 8; bp2.frequency.value = 2900; o.connect(bp); o.connect(bp2); bp2.connect(g2); g2.connect(g); bp.connect(g);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.05); g.gain.setValueAtTime(peak, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        if (am) { var lf = osc('square', am), lg = ctx.createGain(); lg.gain.value = peak * 0.9; lf.connect(lg); lg.connect(g.gain); lf.start(t); lf.stop(t + dur); }
        g.connect(g0); o.start(t); o.stop(t + dur + 0.05);
      }
      var f = 0.85 + Math.random() * 0.3;
      if (kind === 'meow') voice(560 * f, 700 * f, 400 * f, 0.6 + Math.random() * 0.3, [900, 1800, 700], 0.22);
      else if (kind === 'mew') voice(900 * f, 1100 * f, 800 * f, 0.22, [1400, 2400, 1500], 0.16);
      else if (kind === 'yowl') voice(380 * f, 620 * f, 300 * f, 1.3, [700, 1500, 600], 0.2);
      else if (kind === 'trill') voice(600 * f, 760 * f, 820 * f, 0.4, [1100, 1500, 1700], 0.18, 28);
      else if (kind === 'chirp') { voice(800 * f, 1000 * f, 1200 * f, 0.15, [1500, 2000, 2300], 0.15); t += 0.18; voice(850 * f, 1100 * f, 1300 * f, 0.13, [1500, 2100, 2400], 0.13); }
      else if (kind === 'chatter') { for (var i = 0; i < 7; i++) { voice(1300 * f, 1350 * f, 1250 * f, 0.05, [2000, 2400, 2100], 0.1); t += 0.07; } }
      else if (kind === 'purr') { var n = noise(), lp = ctx.createBiquadFilter(), g = ctx.createGain(), am2 = osc('sine', 24), ag = ctx.createGain(); lp.type = 'lowpass'; lp.frequency.value = 260; ag.gain.value = 0.12;
        am2.connect(ag); ag.connect(g.gain); n.connect(lp); lp.connect(g); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.14, t + 0.25); g.gain.setValueAtTime(0.14, t + 1.6); g.gain.linearRampToValueAtTime(0.0001, t + 2.1);
        g.connect(g0); n.start(t, Math.random()); n.stop(t + 2.2); am2.start(t); am2.stop(t + 2.2); }
    }); },
    // alien(kind, pan, vol): the K'Vetar — click · chitter · hum · trill · growl · query
    alien: function (kind, pan, vol) { ready(function () {
      var K = ['click', 'chitter', 'hum', 'trill', 'growl', 'query']; kind = kind || K[Math.floor(Math.random() * K.length)];
      var t = now(), v = vol == null ? 1 : vol, g0 = ctx.createGain(); g0.gain.value = v; out(g0, pan);
      function clk(at, f, q, peak) { var n = noise(), bp = ctx.createBiquadFilter(), g = ctx.createGain(); bp.type = 'bandpass'; bp.Q.value = q; bp.frequency.value = f; n.connect(bp); bp.connect(g); env(g, at, 0.001, peak, 0.03); g.connect(g0); n.start(at, Math.random()); n.stop(at + 0.06); }
      function throat(f0, f1, dur, form, peak, trem) { var o = osc('sawtooth', f0), o2 = osc('square', f0 * 1.01), bp = ctx.createBiquadFilter(), g = ctx.createGain(); o.frequency.linearRampToValueAtTime(f1, t + dur); o2.frequency.linearRampToValueAtTime(f1 * 1.01, t + dur);
        bp.type = 'bandpass'; bp.Q.value = 4; bp.frequency.setValueAtTime(form[0], t); bp.frequency.linearRampToValueAtTime(form[1], t + dur); o.connect(bp); o2.connect(bp); bp.connect(g);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.08); g.gain.setValueAtTime(peak, t + dur * 0.75); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        if (trem) { var lf = osc('sine', trem), lg = ctx.createGain(); lg.gain.value = peak * 0.8; lf.connect(lg); lg.connect(g.gain); lf.start(t); lf.stop(t + dur); }
        g.connect(g0); o.start(t); o2.start(t); o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05); }
      if (kind === 'click') { var k = 2 + Math.floor(Math.random() * 4); for (var i = 0; i < k; i++) { clk(t, 2200 + Math.random() * 1800, 6, 0.5); t += 0.06 + Math.random() * 0.08; } }
      else if (kind === 'chitter') { for (var j = 0; j < 14; j++) { clk(t, 3000 + Math.random() * 1500, 9, 0.3); t += 0.025 + Math.random() * 0.02; } t = now(); throat(260, 320, 0.4, [1200, 1700], 0.06, 30); }
      else if (kind === 'hum') throat(95 + Math.random() * 30, 120 + Math.random() * 40, 1.1, [380, 720], 0.12, 5);
      else if (kind === 'trill') { var o = osc('triangle', 900), fm = osc('sine', 46), fg = ctx.createGain(), g = ctx.createGain(); fg.gain.value = 260; fm.connect(fg); fg.connect(o.frequency); o.frequency.linearRampToValueAtTime(1300, t + 0.5); o.connect(g); env(g, t, 0.02, 0.06, 0.5); g.connect(g0); o.start(t); fm.start(t); o.stop(t + 0.6); fm.stop(t + 0.6); }
      else if (kind === 'growl') throat(70, 55, 0.8, [300, 220], 0.16, 22);
      else if (kind === 'query') { clk(t, 2600, 6, 0.45); t += 0.09; throat(180, 300, 0.45, [700, 1500], 0.09, 0); }
    }); },
    // ── Flight Mode ──
    laser: function () { if (!ctx || ctx.state !== 'running') return; var t = now(), o = osc('square', 1600), o2 = osc('sawtooth', 1210), g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3800;
      [o, o2].forEach(function (x) { x.frequency.exponentialRampToValueAtTime(220, t + 0.16); x.connect(lp); x.start(t); x.stop(t + 0.2); }); lp.connect(g); env(g, t, 0.004, 0.16, 0.16); out(g, (Math.random() - 0.5) * 0.3); },
    enemyLaser: function (pan) { if (!ctx || ctx.state !== 'running') return; var t = now(), o = osc('sawtooth', 700), g = ctx.createGain(); o.frequency.exponentialRampToValueAtTime(140, t + 0.25); o.connect(g); env(g, t, 0.005, 0.09, 0.25); out(g, pan); o.start(t); o.stop(t + 0.3); },
    boom: function (big, pan) { if (!ctx || ctx.state !== 'running') return; var t = now(), n = noise(), lp = ctx.createBiquadFilter(), g = ctx.createGain(), L = big ? 2.2 : 0.9;
      lp.type = 'lowpass'; lp.frequency.setValueAtTime(big ? 2400 : 1800, t); lp.frequency.exponentialRampToValueAtTime(120, t + L); n.connect(lp); lp.connect(g); env(g, t, 0.01, big ? 0.9 : 0.5, L); out(g, pan); n.start(t, Math.random()); n.stop(t + L + 0.1);
      var o = osc('sine', big ? 70 : 110), og = ctx.createGain(); o.frequency.exponentialRampToValueAtTime(30, t + 0.6); o.connect(og); env(og, t, 0.005, big ? 0.7 : 0.4, 0.6); out(og, pan); o.start(t); o.stop(t + 0.7); },
    flyby: function (pan, alien) { if (!ctx || ctx.state !== 'running') return;   // doppler whoosh past the ship
      var t = now(), n = noise(), bp = ctx.createBiquadFilter(), g = ctx.createGain(); bp.type = 'bandpass'; bp.Q.value = 2.5; bp.frequency.setValueAtTime(1800, t); bp.frequency.exponentialRampToValueAtTime(380, t + 0.9);
      n.connect(bp); bp.connect(g); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.0); out(g, pan); n.start(t, Math.random()); n.stop(t + 1.1);
      if (alien) { var o = osc('triangle', 420), og = ctx.createGain(); o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(210, t + 0.9); var tr = osc('sine', 18), tg = ctx.createGain(); tg.gain.value = 60; tr.connect(tg); tg.connect(o.frequency); tr.start(t); tr.stop(t + 1);
        o.connect(og); og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(0.1, t + 0.35); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.95); out(og, pan); o.start(t); o.stop(t + 1); } },
    engine: function (on) { ready(function () {
      if (on && !engineNodes) { var g = ctx.createGain(); g.gain.value = 0; g.connect(sfx); var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600; lp.connect(g);
        var n = noise(); n.connect(lp); n.start(); var o = osc('sawtooth', 62), og = ctx.createGain(); og.gain.value = 0.3; o.connect(og); og.connect(lp); o.start(); g.gain.setTargetAtTime(0.1, now(), 1); engineNodes = { g: g }; }
      if (!on && engineNodes) engineNodes.g.gain.setTargetAtTime(0, now(), 0.3); }); },
    warpRise: function () { ready(function () { var t = now(), n = noise(), bp = ctx.createBiquadFilter(), g = ctx.createGain(); bp.type = 'bandpass'; bp.Q.value = 1.5; bp.frequency.setValueAtTime(200, t); bp.frequency.exponentialRampToValueAtTime(3200, t + 2.6);
      n.connect(bp); bp.connect(g); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.45, t + 2.4); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.4); out(g); n.start(t); n.stop(t + 3.5);
      var o = osc('sawtooth', 80), og = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; o.frequency.exponentialRampToValueAtTime(640, t + 2.8); o.connect(lp); lp.connect(og); og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(0.12, t + 2.4); og.gain.exponentialRampToValueAtTime(0.0001, t + 3.2); out(og); o.start(t); o.stop(t + 3.3); }); },
    // ── MUSIC: generative space score. explore = slow pads + sparse arpeggio; combat = adds a pulsing bass and a soft beat ──
    music: function (mode) { ready(function () {
      if (!mode) { if (musicState) { var ms = musicState; musicState = null; ms.bus.gain.setTargetAtTime(0, now(), 0.8); clearInterval(ms.iv); setTimeout(function () { ms.bus.disconnect(); }, 4000); } return; }
      if (musicState) { musicState.mode = mode; return; }
      var bus = ctx.createGain(); bus.gain.value = 0; bus.connect(mus); bus.gain.setTargetAtTime(1, now(), 1.5);
      var dly = ctx.createDelay(1.0), fb = ctx.createGain(), dg = ctx.createGain(); dly.delayTime.value = 0.42; fb.gain.value = 0.35; dg.gain.value = 0.35; dly.connect(fb); fb.connect(dly); dly.connect(dg); dg.connect(bus);
      var CH = [[57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62]], BPM = 84, beat = 60 / BPM, step = 0, next = now() + 0.1;
      function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
      function pad(notes, t, d) { notes.forEach(function (m) { [-0.07, 0.07].forEach(function (dt) { var o = osc('sawtooth', hz(m - 12) * (1 + dt / 100)), lp = ctx.createBiquadFilter(), g = ctx.createGain(); lp.type = 'lowpass'; lp.frequency.value = 900; o.connect(lp); lp.connect(g); g.connect(bus);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.03, t + d * 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + d * 1.05); o.start(t); o.stop(t + d * 1.1); }); }); }
      function pluck(m, t, v) { var o = osc('triangle', hz(m)), g = ctx.createGain(); o.connect(g); g.connect(bus); g.connect(dly); env(g, t, 0.005, v, 0.5); o.start(t); o.stop(t + 0.6); }
      function bass(m, t) { var o = osc('sawtooth', hz(m - 24)), lp = ctx.createBiquadFilter(), g = ctx.createGain(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(700, t); lp.frequency.exponentialRampToValueAtTime(140, t + 0.2); o.connect(lp); lp.connect(g); g.connect(bus); env(g, t, 0.005, 0.12, 0.22); o.start(t); o.stop(t + 0.3); }
      function kick(t) { var o = osc('sine', 120), g = ctx.createGain(); o.frequency.exponentialRampToValueAtTime(42, t + 0.15); o.connect(g); g.connect(bus); env(g, t, 0.003, 0.35, 0.2); o.start(t); o.stop(t + 0.3); }
      function hat(t) { var n = noise(), hp = ctx.createBiquadFilter(), g = ctx.createGain(); hp.type = 'highpass'; hp.frequency.value = 7000; n.connect(hp); hp.connect(g); g.connect(bus); env(g, t, 0.002, 0.05, 0.05); n.start(t, Math.random()); n.stop(t + 0.08); }
      musicState = { bus: bus, mode: mode, iv: setInterval(function () {
        while (next < now() + 0.25) {                       // schedule a little ahead
          var bar = Math.floor(step / 8), ch = CH[bar % 4], s8 = step % 8, cb = musicState && musicState.mode === 'combat';
          if (s8 === 0) pad(ch, next, beat * 4);
          if (Math.random() < (cb ? 0.6 : 0.35)) pluck(ch[Math.floor(Math.random() * 3)] + 12 * (Math.random() < 0.4 ? 1 : 0), next, cb ? 0.05 : 0.04);
          if (cb) { if (s8 % 2 === 0) bass(ch[0], next); if (s8 % 4 === 0) kick(next); if (s8 % 2 === 1) hat(next); }
          next += beat / 2; step++;
        } }, 60) };
    }); },
    button: function (parent, style) {
      var b = document.createElement('b'); b.className = 'wf-snd'; b.setAttribute('aria-label', 'Sound'); b.innerHTML = icon();
      if (style) b.style.cssText = style;
      ['pointerdown', 'touchstart'].forEach(function (n) { b.addEventListener(n, function (e) { e.stopPropagation(); }, { passive: true }); });
      b.addEventListener('pointerup', function (e) { e.stopPropagation(); unlock(); S.setMute(!muted); });
      parent.appendChild(b); return b;
    }
  };
  function icon() { return '<svg viewBox="0 0 24 24" style="width:22px;height:22px;fill:none;stroke:#fff;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round"><path d="M4 9h4l5-4v14l-5-4H4z"/>' + (muted ? '<path d="M16 9l5 6M21 9l-5 6"/>' : '<path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/>') + '</svg>'; }
  addEventListener('keydown', function (e) { if (e.code === 'KeyM') { unlock(); S.setMute(!muted); } });
  window.WF_SOUND = S;
  // A-Frame interior pages: the hum starts with the first touch, and a mute button joins the controls
  document.addEventListener('DOMContentLoaded', function () {
    if (!document.querySelector('a-scene')) return;
    S.hum(true);
    setTimeout(function () { var row = document.getElementById('wf-btns');
      if (row) { var b = S.button(row); b.classList.add('wf-ctl'); }
      else S.button(document.body, 'position:fixed;z-index:15;right:136px;bottom:16px;width:46px;height:46px;border-radius:50%;display:flex;align-items:center;justify-content:center;cursor:pointer;background:linear-gradient(140deg,rgba(255,255,255,.16),rgba(255,255,255,.03) 48%,rgba(255,255,255,.07)),rgba(22,22,28,.38);-webkit-backdrop-filter:blur(22px) saturate(185%);backdrop-filter:blur(22px) saturate(185%);border:1px solid rgba(255,255,255,.24)');
    }, 500);
  });
}());
