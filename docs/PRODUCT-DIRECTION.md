# Product direction and engineering context (Dec 22, 2026)

Read after CLAUDE.md when working on the Mac app, the vault, saves or Halcyon. This repo is public: keep business plans, vault notes and personal data out of it.

## Goal
SS Wayfarer becomes an offline-first Mac app: the ship is the interface to the user's own second brain (an Obsidian vault). The web version stays live and keeps working.

**First milestone:** Wi-Fi off, open the app, read one book and its cover from a local folder, quit, relaunch, land back on the bookmark. Nothing later starts before this works.

The task list is the user's own tracker (IDs PR-, ST-, HA-, UP-, LO-, EX-, LA-). Use those IDs in commits. Only the user changes a task's status.

## Settled
- **Shell: Tauri v2**, branch `claude/tauri-shell` (docs/DESKTOP-APP.md there). User's choice Dec 22. An older brief says Electron; ignore that. Revisit only if a room fails in WKWebView, works in Chrome and cannot be fixed.
- **Targets:** Apple. Linux maybe later. No Windows or Android.
- **Data:** works with no network, no account and no AI subscription. A vault is read-only until edits have a preview and a recoverable copy.
- **Budget:** $0.
- **Keep:** two-deck layout, crew, gameplay, Brain Core, glass sightline. The eels were removed at the user's request (Dec 9); do not restore them unless he asks.

## Not to do without a yes from the user
Change repo visibility (on GitHub Free this takes the live site down) · delete existing work · start the roadmap out of order · add paid services.

## Rules the code forces
1. Every room is a separate page, so each door reloads everything. The vault index, search and any local model belong in the native process (Rust side), never in page scripts.
2. Lock down content (CSP, minimal Tauri capabilities) before the app can read any folder. Render note text as text, never as HTML.
3. File access is limited to folders the user picked. Test with a sample vault, not the real one.
4. Saves: `WF_STORE.export()` / `import()` exist but have no button. Real saves need a file plus a rotating backup.
5. Macs and iPhones allow 16 textures per surface; the headless test browser allows 32. Lighting changes need a sampler count or a real Mac check.
6. Search by exact words works before any AI is added.

## Reusable parts
`vault.js` on `claude/vault-loader` (reverted from live Dec 16): Markdown parsing, tags, aliases, links and backlinks, room mapping, encrypted notes. Reuse its parser for the folder reader; its zip import is phone-only.

## Order
Open the app on the user's Mac → private repo for Mac work → bundle the last web font, lock down content → read-only folder picker with a sample vault → one book in the Library, its cover in Media Nexus → save room and bookmark → shared index → exact search → Holodeck graph → local AI.
