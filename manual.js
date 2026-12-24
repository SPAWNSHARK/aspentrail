// SS Wayfarer — THE CAPTAIN'S MANUAL (user, Nov 26: "the console in the hallway should be a manual guide that discusses all of
// the various aspects of this game and all of the hidden Easter eggs"). Opened from the corridor console (Forge's maintenance
// panel, port wall z −6) or key H anywhere. KEEP THIS CURRENT whenever a feature ships — it is the user's map of the game.
(function () {
  var S = [
    ['The Atrium', [
      'The ship’s main hall is now a split-level ATRIUM: two walkways either side of an opening that looks down onto the lower deck, with a skylight overhead.',
      'Upper deck doors: Command Bridge (bow end) · Holodeck and Captain’s Quarters (port) · Crew Lounge and Media Nexus (starboard) · the Library (aft end).',
      'Walk past either side of the Library door at the aft end onto the walkway that rings the Library, then take either curved staircase down to the lower deck. Shortcut: inside the Library, the two side doors (STAIRS · LOWER DECK, where the book wings used to be) put you at the top of each staircase.',
      'Lower deck doors: Firefly Hangar (the Pathfinder cruiser WF-01) · Medbay · Xenobiology · Mess Hall & Galley · Armory & Workshop (was Maintenance & Storage) · Engine Room (the Halcyon power core, under the Library). All open — they’re furnished blockouts for now; their jobs (landings, recovery, specimens, cooking, the reactor) are coming.',
      'Captain’s Quarters (upper deck, port): your own suite — bed (sleep), sofa, TV wall, Captain’s journal at the desk, a personal galaxy table, refreshment station, wardrobe outfits, the Orbit Match arcade machine, a discoveries case and a cat tree, with stars overhead through the open ceiling. Tap anything.',
      'Medbay (lower deck, port): biobed + scanner arch (bioscan), recovery pod (12 s recovery cycle), xeno-vet bed, lab bench, status console, supply cabinet / dispenser (a medkit goes into your cargo), privacy screen, and a chatty med droid. Ask Halcyon to “take me to the medbay / my quarters”.',
      'Room jobs — tap the furniture with a glowing amber ring: QUARTERS bunk = sleep · trophy locker = your Hiveport curios · desk = a private Captain’s log (saved on this device). MEDBAY bed = check-up with Vesper · console = your medical record. XENOBIOLOGY tanks = every planet and anomaly you’ve scanned. MESS HALL replicator = order food, or replicate cat treats (20 cr). MAINTENANCE console = open ship faults. ENGINE ROOM core console = reactor status and “spin up a light-speed jump now”. FIREFLY HANGAR (tap the cruiser or its console): BOARD HER — step into the cabin (pilot + co-pilot seats, lockers, quarantine alcove) — then take the pilot’s seat to LAUNCH: the bow jaw swings open, the gear folds up and you ride the Firefly down and out into Flight Mode, flying the Firefly itself. Leaving Flight Mode brings her back to the hangar.',
      'Deck Map has ⬆ UPPER DECK / ⬇ LOWER DECK; it opens on the deck you’re on. In a landscape window (Mac, iPad or a phone turned sideways) the map lies on its side, bow to the right, to fill the screen.',
      'The glowing HOW TO PLAY sign beside the Library door (atrium, upper deck) opens this manual: tap it.'
    ]],
    ['Droid crew (V2)', [
      'Each droid greets you in character. Talk to one for three new topics: Recent duty log (what they’ve actually been doing), Maintenance register (the live fault list) and Personal log.',
      'Talking interrupts their work — they go back to it afterwards (unless you order them back to station). On red alert they drop everything and run home; no chit-chat until it’s over.'
    ]],
    ['Crew life (cats + droids)', [
      'Cats get hungry and walk to the bowl at the Lounge feeding station to eat. They curl up and nap beside a droid at its station, and wake when it leaves.',
      'A cat that trusts you (60 %+) sometimes follows you around the room and rubs your legs. Two rested cats play chase — pounces and rolls.',
      'Droids pet the cats in passing (the cat comes right up to the droid’s hand); their bond grows each time.',
      'Red alert: every cat runs to shelter in the Lounge and crouches; droids run to their stations.'
    ]],
    ['Firefly cabin', [
      'Board through the animated rear hatch. Inside: pilot seats, three lockers, the quarantine alcove, a folding work tray and six live displays (NAV, SYSTEMS, MISSION, QUARANTINE, HATCH, COMMS) showing your real ship data — tap the cabin for the menu.'
    ]],
    ['Crew Lounge', [
      'Alien aquarium in the port wall: glowing fish, a drifting ray, swaying kelp. Star-fire hearth on the starboard wall. Brass pendants over the table, bar cabinet by the door. Alien TV on the window wall (tap to change channel), Starjack on the coffee table.'
    ]],
    ['Media Nexus', [
      'Black operations room on the starboard side: sit in the one seat and tap the big screen for the world map, globe and live public feeds (news, quakes, hazards, flights, sea, weather, the ISS, markets). Tap a country to inspect it.',
      'Offline mode: with no signal, the screens keep the last feeds saved on this device, marked CACHED or STALE with the time they were fetched. The map and country borders always work.',
      'Feeds live / Feeds off (top bar of the big screen) stops every web request until you switch it back on.'
    ]],
    ['Getting around', [
      'Phone: left glass stick walks, right stick looks. Desktop: WASD / arrows walk, drag (or click to lock the mouse) to look.',
      'Top bar: clock and credits on the left (display only); icons for Halcyon (brain) · deck map · settings. The big AGENDA button at the bottom centre opens one menu: Deck Map, Halcyon, Manual, Weapons, Ammo and Settings, plus the GOALS, CARGO, SCIENCE, OUTFIT, HUB and ORDERS tabs. The settings menu holds sound on/off, this manual (the ? row), thumbstick size (S / M / L) and opacity, VR / gyro look, level the view, and 1st / 3rd person.',
      'Doors: walk up and tap the glowing hub button, or just walk through an open one. The coloured half-round rug in front of each door matches its room.',
      'Agenda (or J): GOALS · DECK MAP (own button: upper / lower / cutaway, navigation or engineering view, pan and zoom, tap a spot to pin a destination: a route is planned over the walkable floor, via the stairs if it is on the other deck, then GO) · CARGO · SCIENCE · ORDERS.',
      'Moves: two small glass buttons above the walk stick crouch (tap again to stand) and jump. Tapping something close makes your captain reach, use or pick it up.',
      'AMMO: guns start full (500 reserve cells) every time you open the game; tap any AMMO console to reload them all. A red laser from the barrel marks where the shot lands. GUNS: tap or hold FIRE to shoot (holding never stops while you have cells). SWIPE left or right across FIRE to change gun. Double-tap FIRE to lower or raise it.',
      'Five guns: pulse sidearm, plasma carbine, scatter blaster (close, wide), marksman rifle (long, hard-hitting), arc launcher (blast hits everything nearby).',
      'Weapon view: in 1st person you see your gun and arms; long guns are held with both hands. It follows FIRE, precision aim and reload.',
      'Keys: J log · H this manual · I Halcyon · M mute · V view · C crouch · Space jump · Esc closes panels.']],
    ['Settings: Performance & Cardboard VR', [
      'Settings (gear) > Performance: Saver drops render resolution to 1x and hides dirt decals and dust. It defaults on for phones; switch to Full for sharper pictures.',
      'Settings > Cardboard VR: enters VR split view where the browser supports it (Chrome on Android with a Cardboard viewer). iPhone Safari has no WebXR, so it may refuse.',
      'Saver also turns off shadows and pauses the hall screen animation. In VR the thumbsticks hide, EXIT VR appears at the bottom, and tapping the screen (or the Cardboard button) starts or stops walking toward where you look.',
      'Settings > Glass effects: Full or Lite. Lite removes blur if the menu looks ghosted.'
    ]],
    ['Credits, rank & daily goals', [
      'One wallet for everything. Contracts, goals, repairs, scans, games and bounties pay into it; shops and bets take from it.',
      'Three DAILY GOALS every day (150 cr each, +300 for all three). They reset at local midnight. Rank rises with total credits: Ensign → Lieutenant (600) → Lt Cdr (1,800) → Commander (4,000) → Captain (8,000) → Commodore (15,000).',
      'A ration of 3 cat treats arrives every day.']],
    ['The crew', [
      'Six droids: Aster (navigation), Forge (engineering), Vesper (science), Echo (comms), Sentinel (tactical), Prism (sensors). They sit at their Bridge stations, then walk off to work at consoles around the ship and come back.',
      'Tap a droid within ~2 m to talk: status, destination, crew, their job, your last order, send them back to their station.',
      'They step aside when you walk up to them. You can’t walk through them.',
      'ORDERS (Agenda, only on the Bridge): Battle stations · Red alert (klaxons + red lights on every deck) · Shore leave (they party in the Lounge and Media Nexus) · Stand down.']],
    ['The cats', [
      'Ember (playful), Nimbus (sleepy), Orbit (observant), Pixel (independent). At least two are always in the Crew Lounge; the others wander the ship.',
      'Tap a cat: Pet · Treat · Laser (look around to steer the red dot) · Feather wand · Catnip (from the Hiveport) · Trick (once trust ≥ 70 %).',
      'Trust (the hearts) grows with petting, treats and play.']],
    ['Repairs', [
      'Every 5–11 minutes Forge reports a fault somewhere aboard: a sparking conduit, coolant leak or failing power relay in a floor hatch. ⚠ marks it on the deck map.',
      'Walk to it, tap it, and trace the circuit: tap the numbered nodes in order before the bar runs out. +80 cr.']],
    ['Holodeck', [
      'SIM LIBRARY on the centre console: TARGET RANGE (tap the drifting orbs — gold 50, violet 10, red −20, combo ×2 after five), QUICK DRAW (wait for DRAW!, tap first; early = foul; best of five), HOLO GOLF (face the flag, hold to charge, release to putt; the console in the middle is solid).',
      'The HOUSE PLANNER terminal on the port wall opens the blueprint planner.']],
    ['The Library & The Core', [
      'The Library is its own room again, now all Caterpillar orange and copper under one giant sky window: the door at the aft end of the upper hall. Tech-book banks, glass book-tube pillars with capsules riding up and down, the archive lane and terminal (its small wheeled robot drives round the deck to the centre book of different banks and puts books back a few rounds later), a giant BOOKBOT gantry riding a rail round the dome that carries books between the banks and the terminal, the glass floor over the brain tank, the dome, and the holographic open book floating over the centre of the glass floor (tap it: your view tilts up and the dome fills with a graph like Obsidian’s graph view, one dot per page or file and one line per link, coloured by group; drag to spin, pinch to zoom, tap a dot to see what it is and light up its links, ✕ to close). On the website it maps the ship’s own pages; in the Mac app it maps your vault.',
      'Vesper\u2019s console opens your Sons of Naphtali website: the live site, or the Reader tab. The two side doors lead down the twin staircases to the lower deck.',
      'THE CORE has its own room too: the aft door on the LOWER deck. A tall green hydrogel chamber holds the brain, wired up to its life-support ring, over the glowing plasma reactor. Walk the gallery ring; the rail keeps you off the pit.',
      'The Core gallery now ringed with life-support units (pump, oxygenator, filter, reservoirs, interface) joined by three separate lines: blue fluid, amber power, cyan data. Fine leads run from the chamber rings to the brain. Under the gallery floor a deep service shaft, the Core Abyss, drops away behind glass; you cannot enter it.',
      'In the Library, on the glass floor: a robotic archive. The robot fetches a codex from its shelf and loads it into a transfer capsule that rides a glass tube down to the Core, gets verified at the reader, and comes back. Two telemetry panels show its progress. Sound starts after your first tap.',
      'The brain is Halcyon, the ship\u2019s mind. Tap the eye icon or press I to talk.']],
    ['Crew Lounge card games', [
      'ALIEN TV: tap the big screen to flip channels: KNN news, Glorpo’s Kitchen, the space-whale nature hour, Cryovale weather, Bioship racing, a Mandible Mints ad, and the Talking Rock.',
      'STARJACK: tap the deck of cards on the brass coffee table. Blackjack against a droid dealer while two more droids play and quip. Starjack (21 in two cards) pays 3:2.']],
    ['The helm (Command Bridge)', [
      'The NAVIGATOR is the giant Milky Way hologram at the bow windows (a cyan pulse marks where you are). Tap it, or the captain’s chair, and you sit down first. When you navigate, the galaxy blooms and spins up.',
      'Seated menu: CRUISING (peaceful flight) · HUNTING (combat) · SHIP (inspect the Wayfarer in Ship View) · NAVIGATE (turn to the navigator and open the galactic map) · STAND.',
      'In the galactic map your ship sits at your current system. Planet emojis mark each world, and ✓ marks the ones you’ve visited. Confirm a destination and the ship jumps there.',
      'Keys while seated: N navigate · L cruise · K hunt · X / Esc stand.']],
    ['Red alert & light-speed escapes', [
      'Every 7–13 minutes the ship makes an evasive light-speed jump (pirates on sensors!). Twenty seconds before it, klaxons sound, every deck turns red, and any droid away from the Bridge sprints back to its chair.',
      'You can also call Red alert yourself from the Bridge (Agenda → ORDERS).']],
    ['Halcyon, the ship’s mind', [
      'The living brain under the Library is HALCYON, the ship’s AI. Tap the brain, the eye icon in the top bar (any deck), or press I.',
      'Ask for a status report, where everyone is, what to do next, or the next light-speed jump. Or say "take me to the Lounge" and it walks you there. It also searches this manual. The brain flickers while it talks.',
      'It speaks aloud ( to mute it). Ask it about the brain.']],
    ['Flight Mode (the captain’s chair)', [
      'Explore (peaceful — no enemies, but you can still fire the lasers for fun) or Combat. Steer with the stick / WASD. Zoom: pinch, mouse wheel, or Z / X. Leave with the round ✕ (top left) or Esc: the camera swoops back into the ship and you get up from the captain’s chair.',
      'NAV chip: ‹ › pick a destination, WARP to jump there. Fly near the Hiveport → DOCK AT HIVEPORT (F) plays the docking sequence (SKIP to cut it short).',
      'SCAN (G): fly close to a planet you haven’t scanned, or one of today’s three anomalies (glowing rings near random planets). Planets 80 cr once, anomalies 150 cr. Results: Agenda → SCIENCE, or Vesper’s console in the Library.',
      'Combat: tap an enemy to lock on and fire homing shots. Drones, Strikers, Brutes. Boss waves alternate: a BIOSHIP carrier on waves 3, 9, 15…, a RAIDER PACK on waves 6, 12, 18… — a named ace (gold crown) leads a V of Strikers; shoot the ace down and the whole pack breaks and flees (bounty paid).',
      'Traffic: twelve alien ships (two per species) run the lanes between the Hiveport and their home worlds. Tap one to hail it.',
      'Upgrades from the Hiveport shipwright: engines (+12 % speed each), shields (+1 hull bar), cannons (fire faster), hull paint (also shows in Ship View).']],
    ['The Hiveport', [
      'Resin Spire bar (tap the bartender) · Job board (contracts) · Airlock home (walk in).',
      'FINDING YOUR WAY: every doorway has a sign, the zone name drops in at the top as you walk, and a DIRECTORY map hangs on the airlock wall.',
      'TRADE LOUNGE (west): Chitin & Thrust (ship upgrades + paint), Purr & Plenty (treats, catnip), Odds & Ends (curios for your future quarters).',
      'DANCE FLOOR in front of the hologram stage: step on it → DANCE, tap on the beat. Combos make the crowd cheer.',
      'THE COMB (gaming den, east): Hive Dice and the Honey Wheel. Bets 10 / 50 / 100.',
      'BRAWLS break out every few minutes — break them up (tap as the ring meets the circle) or join in. Soldiers and generals will fight if you ask.',
      'FISTFIGHTS: PUNCH when they’re OPEN, BLOCK when they SWING.',
      'BOUNTY BROKER by the airlock: one wanted K’Vetar a day, described by crest and eye colour. Find them in the crowd, talk, take them in. 200 cr.',
      'Talk to any K’Vetar. Their crest colour is their caste: blue civilian, yellow soldier, orange commander, red general, purple matron.']],
    ['Easter eggs & secrets', [
      'Hole-in-one in Holo Golf gets its own call-out.',
      'Roll a triple in Hive Dice for a 4× payout.',
      'Catnip makes a cat do zoomies.',
      'The Bounty Broker’s sign: "wanted dead or embarrassed".',
      'Some droids get a little sassy at the card table — try losing to Forge.',
      'The planets’ scan facts each hide one oddity (Selenite hums at 41 Hz at sunrise; Mycelion may be a single organism).',
      'Red alert from the Bridge lights the whole ship.']],
    ['Coming next', [
            'More props everywhere, more varied bookshelves.',
      'BELOW DECK down the Library staircases: medbay, quarters, galley, cruiser hangar. Holodeck house builder. Busier space, new alien races, a packed Hiveport, and planet landings on foot.']]
  ];
  var css = document.createElement('style');
  css.textContent = '#wf-manual{position:fixed;inset:calc(40px + env(safe-area-inset-top,0px)) 0 0 0;margin:0 auto;z-index:66;display:none;width:min(94vw,560px);max-height:calc(100vh - 56px - env(safe-area-inset-top,0px));overflow:auto;padding:16px 16px 20px;border-radius:22px;box-sizing:border-box;height:max-content;' +
    'background:linear-gradient(140deg,rgba(255,255,255,.12),rgba(255,255,255,.03)),rgba(26,16,8,.74);-webkit-backdrop-filter:blur(24px) saturate(185%);backdrop-filter:blur(24px) saturate(185%);border:1px solid rgba(255,200,140,.32);color:#fff;font:500 13.5px -apple-system,system-ui,sans-serif;line-height:1.45}' +
    '#wf-manual h2{position:sticky;top:-16px;z-index:2;margin:-16px -16px 2px;padding:18px 40px 8px;background:rgba(16,22,32,.94);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);font:800 13px -apple-system,system-ui,sans-serif;letter-spacing:3px;color:#ffc98a;text-align:center}#wf-manual .sub{text-align:center;color:#d9c4ae;font-size:12px;margin-bottom:10px}' +
    '#wf-manual details{border:1px solid rgba(255,255,255,.12);border-radius:14px;background:rgba(255,255,255,.05);margin:7px 0;padding:0 12px}#wf-manual summary{padding:11px 0;font:700 14px -apple-system,system-ui,sans-serif;cursor:pointer;list-style:none}' +
    '#wf-manual summary::-webkit-details-marker{display:none}#wf-manual ul{margin:0 0 10px 18px;padding:0}#wf-manual li{margin:5px 0;color:#f2e4d2}#wf-manual .mgrid{display:grid;grid-template-columns:1fr 1fr;gap:10px}#wf-manual .tile{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;min-height:96px;padding:12px 8px;border-radius:16px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);color:#fff;font:700 13px -apple-system,system-ui,sans-serif;text-align:center}#wf-manual .tile svg{color:#9fe6ff}#wf-manual .mlist .row{display:flex;justify-content:space-between;align-items:center;width:100%;margin:6px 0;padding:14px;border-radius:14px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);color:#fff;font:700 14px -apple-system,system-ui,sans-serif;text-align:left}#wf-manual .mback{margin:0 0 6px;padding:8px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);color:#fff;font:700 13px -apple-system,system-ui,sans-serif}#wf-manual .mpg{display:flex;gap:10px;margin-top:8px}#wf-manual .mpg button{flex:1;padding:12px;border-radius:14px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);color:#fff;font:700 13px -apple-system,system-ui,sans-serif}#wf-manual .mpg button:disabled{opacity:.35}#wf-manual .x{position:sticky;top:0;z-index:3;float:right;background:none;border:none;color:#e8d4bf;font-size:20px;cursor:pointer}';
  document.head.appendChild(css);
  var box = null, view = { g: -1, s: -1, p: 0 };
  /* Dec 9: tile grid. 8 group tiles -> (if the group has several sections) a list of sections -> short pages of at most 4 bullets with a pager. Section text is unchanged. */
  var G = [
    ['Basics', 'M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z', ['Getting around', 'Settings: Performance & Cardboard VR', 'Credits, rank & daily goals']],
    ['The ship', 'M3 14l4-6h10l4 6-4 3H7zM9 8V5h6v3', ['The Atrium', 'The Library & The Core', 'Holodeck', 'Media Nexus', 'Firefly cabin', 'Repairs']],
    ['Command & flight', 'M12 3v4M12 17v4M3 12h4M17 12h4M12 12m-4 0a4 4 0 1 0 8 0 4 4 0 1 0-8 0', ['The helm (Command Bridge)', 'Flight Mode (the captain’s chair)', 'Red alert & light-speed escapes']],
    ['Halcyon', 'M8 6a3 3 0 1 0 0 6M16 6a3 3 0 1 1 0 6M8 12a3 3 0 1 0 0 6M16 12a3 3 0 1 1 0 6M12 5v14', ['Halcyon, the ship’s mind']],
    ['Crew & pets', 'M9 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20c0-4 3-6 6-6s6 2 6 6M17 10a2.5 2.5 0 1 0 0-5M17 14c3 0 4 2 4 5', ['The crew', 'Droid crew (V2)', 'Crew life (cats + droids)', 'The cats']],
    ['Lounge & games', 'M5 6h14v12H5zM9 10h.01M15 14h.01M12 10v4', ['Crew Lounge', 'Crew Lounge card games']],
    ['Hiveport', 'M12 3l7 4v8l-7 4-7-4V7z', ['The Hiveport']],
    ['Secrets & next', 'M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.2 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z', ['Easter eggs & secrets', 'Coming next']]
  ];
  function secOf(t) { for (var i = 0; i < S.length; i++) if (S[i][0] === t) return S[i]; return null; }
  function ico(d) { return '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="' + d + '"/></svg>'; }
  function pages(sec) { var out = [], cur = [], n = 0; sec[1].forEach(function (l) { if (cur.length && (cur.length >= 4 || n + l.length > 900)) { out.push(cur); cur = []; n = 0; } cur.push(l); n += l.length; }); if (cur.length) out.push(cur); return out; }
  function render() {
    var h = '<button class="x">✕</button><h2>CAPTAIN’S MANUAL</h2>', gr = G[view.g], sec = view.s >= 0 ? secOf(gr[2][view.s]) : null, pg = sec ? pages(sec) : null;
    if (!gr) h += '<div class="sub">How to play the SS Wayfarer · tap a topic</div><div class="mgrid">' + G.map(function (g, i) { return '<button class="tile" data-g="' + i + '">' + ico(g[1]) + '<span>' + g[0] + '</span></button>'; }).join('') + '</div>';
    else if (!sec) h += '<button class="mback" data-b="top">‹ Back</button><div class="sub">' + gr[0] + '</div><div class="mlist">' + gr[2].map(function (t, i) { return '<button class="row" data-s="' + i + '">' + t + '<i>›</i></button>'; }).join('') + '</div>';
    else h += '<button class="mback" data-b="' + (gr[2].length > 1 ? 'grp' : 'top') + '">‹ Back</button><div class="sub">' + sec[0] + (pg.length > 1 ? ' · ' + (view.p + 1) + ' / ' + pg.length : '') + '</div><ul>' + pg[view.p].map(function (l) { return '<li>' + l + '</li>'; }).join('') + '</ul>' +
      (pg.length > 1 ? '<div class="mpg"><button data-p="-1"' + (view.p === 0 ? ' disabled' : '') + '>‹ Prev</button><button data-p="1"' + (view.p === pg.length - 1 ? ' disabled' : '') + '>Next ›</button></div>' : '');
    box.innerHTML = h; box.scrollTop = 0; box.querySelector('.x').onclick = close;
  }
  function open() {
    if (!box) { box = document.createElement('div'); box.id = 'wf-manual'; document.body.appendChild(box); ['pointerdown', 'touchstart', 'mousedown', 'click', 'wheel'].forEach(function (n) { box.addEventListener(n, function (e) { e.stopPropagation(); }, { passive: true }); });
      box.addEventListener('click', function (e) { var t = e.target.closest && e.target.closest('button'); if (!t) return; var d = t.dataset;
        if (d.g != null) { view.g = +d.g; view.s = G[view.g][2].length === 1 ? 0 : -1; view.p = 0; } else if (d.s != null) { view.s = +d.s; view.p = 0; } else if (d.p != null) view.p += +d.p;
        else if (d.b) { if (d.b === 'top') { view.g = -1; view.s = -1; } else view.s = -1; view.p = 0; } else return; render(); }); }
    view = { g: -1, s: -1, p: 0 }; render(); box.style.display = 'block'; document.body.classList.add('reading'); if (window.WF_LIFE) WF_LIFE.event('manual');
  }
  function close() { if (box) box.style.display = 'none'; document.body.classList.remove('reading'); }
  addEventListener('keydown', function (e) { if (e.code === 'KeyH' && !/INPUT|TEXTAREA/.test((e.target || {}).tagName || '')) { if (box && box.style.display === 'block') close(); else open(); } if (e.code === 'Escape') close(); });
  window.WF_MANUAL = { open: open, close: close, sections: S, groups: G };
}());

/* MANUAL KIOSK (Dec 5, user): a slim glowing sign beside the Library door in the atrium, unmistakably tappable. */
(function () {
  if (!/(\/|index\.html)$/.test(location.pathname) || !window.AFRAME) return;
  var THREE = AFRAME.THREE, X = 1.85, Z = 25.45;
  function sign() { var c = document.createElement('canvas'); c.width = 512; c.height = 384; var x = c.getContext('2d');
    x.fillStyle = '#06131d'; x.fillRect(0, 0, 512, 384); x.strokeStyle = '#9fe6ff'; x.lineWidth = 12; x.strokeRect(10, 10, 492, 364);
    x.lineWidth = 11; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#fff'; x.beginPath(); x.moveTo(256, 62); x.bezierCurveTo(220, 38, 180, 40, 160, 52); x.lineTo(160, 142); x.bezierCurveTo(190, 130, 225, 134, 256, 156); x.bezierCurveTo(287, 134, 322, 130, 352, 142); x.lineTo(352, 52); x.bezierCurveTo(332, 40, 292, 38, 256, 62); x.lineTo(256, 156); x.stroke();
    x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '800 60px -apple-system,Helvetica,Arial,sans-serif'; x.fillText('HOW TO PLAY', 256, 238); x.fillStyle = '#9fe6ff'; x.font = '600 32px -apple-system,Helvetica,Arial,sans-serif'; x.fillText('CAPTAIN’S MANUAL', 256, 284);
    x.fillStyle = '#9fe6ff'; x.beginPath(); x.roundRect ? x.roundRect(126, 306, 260, 52, 26) : x.rect(126, 306, 260, 52); x.fill(); x.fillStyle = '#04121b'; x.font = '800 32px -apple-system,Helvetica,Arial,sans-serif'; x.fillText('TAP ME', 256, 344);
    var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
  function place() {
    var sc = document.querySelector('a-scene'); if (!sc || !sc.hasLoaded || !window.WAYFARER || !WAYFARER.door) return setTimeout(place, 900);
    var g = new THREE.Group(); g.name = 'ManualKiosk'; g.position.set(X, 0, Z); g.rotation.y = Math.PI;
    var steel = new THREE.MeshStandardMaterial({ color: 0x20262c, metalness: 0.7, roughness: 0.4 }); steel.userData.v8Skip = true;
    var glow = new THREE.MeshBasicMaterial({ color: 0x8fe6ff, toneMapped: false, fog: false });
    function add(geo, mat, x, y, z) { var m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.userData.v8Skip = true; g.add(m); return m; }
    add(new THREE.CylinderGeometry(0.07, 0.1, 1.15, 10), steel, 0, 0.575, 0); add(new THREE.CylinderGeometry(0.26, 0.3, 0.06, 20), steel, 0, 0.03, 0);
    var panel = add(new THREE.PlaneGeometry(0.88, 0.66), new THREE.MeshBasicMaterial({ map: sign(), toneMapped: false, fog: false }), 0, 1.46, 0.06);
    add(new THREE.BoxGeometry(0.94, 0.72, 0.05), steel, 0, 1.46, 0.025);
    var ring = add(new THREE.TorusGeometry(0.42, 0.018, 6, 40), glow, 0, 0.07, 0); ring.rotation.x = Math.PI / 2; ring.userData.wfNoBatch = true;
    var arrow = add(new THREE.ConeGeometry(0.11, 0.2, 4), glow, 0, 2.15, 0.06); arrow.rotation.x = Math.PI; arrow.userData.wfNoBatch = true;
    g.userData.wfBody = true; sc.object3D.add(g); setTimeout(function () { try { if (window.WF_BATCH) WF_BATCH.local(g); } catch (e) {} }, 2500);   /* pedestal, sign and frame merge; ring and arrow animate, so they stay separate */
    (function bob() { var t = performance.now() / 1000; arrow.position.y = 2.12 + Math.sin(t * 3.2) * 0.07; arrow.rotation.y = t * 1.6; ring.scale.setScalar(1 + 0.12 * (0.5 + 0.5 * Math.sin(t * 3.2))); requestAnimationFrame(bob); }());
    addEventListener('pointerup', function (e) {
      if (e.target.closest && e.target.closest('#wf-btns,#wf-set,.wf-ctl,#wf-joy,#wf-stick,button') || !sc.camera) return;
      var r = sc.renderer.domElement.getBoundingClientRect(), lock = !!document.pointerLockElement, nd = new THREE.Vector2(lock ? 0 : (e.clientX - r.left) / r.width * 2 - 1, lock ? 0 : -((e.clientY - r.top) / r.height) * 2 + 1);
      var rc = new THREE.Raycaster(); rc.setFromCamera(nd, sc.camera); var h = rc.intersectObject(g, true); if (h.length && h[0].distance < 8 && window.WF_MANUAL) WF_MANUAL.open();
    }, true);
    if (WAYFARER.rescan) setTimeout(function () { WAYFARER.rescan(); }, 600);
  }
  place();
}());
