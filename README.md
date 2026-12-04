# SS Wayfarer

A personal dashboard built as a walkable 3D spaceship. Walk the atrium, enter rooms, and use each room as a workspace. A working personal project, still in progress.

**Live:** https://spawnshark.github.io/aspentrail

## Stack
Plain HTML and JavaScript, no build step. A-Frame 1.5.0 for the rooms; three.js r128 for Flight Mode (`minigame.html`) and Ship View (`hangar.html`). Libraries load from a CDN. Saved data stays in the browser (`localStorage`, through `store.js`).

## Run locally
```sh
git clone https://github.com/SPAWNSHARK/aspentrail.git
cd aspentrail
git checkout claude/hello-mssbj4
python3 -m http.server 8765
```
Open http://127.0.0.1:8765/

## Controls
- **Phone:** left stick walks, right stick looks. Buttons above the walk stick crouch and jump.
- **Desktop:** WASD or arrows walk, drag to look. `C` crouch, `Space` jump, `V` view, `H` in-game manual.

## Test
```sh
git config core.hooksPath .githooks            # once per clone: secret scan before each commit
node --test tests/*.test.mjs
node tools/secret-scan.mjs --tree
```
The tests do not replace a check in the browser and on a phone.

## Deploy
GitHub Pages serves the `claude/hello-mssbj4` branch. Scripts are loaded as `file.js?v=tag`; when a script changes, bump its tag in every page that loads it.

## Contributing rules
- This repository and the site are public. Never commit keys, tokens or private notes.
- Every change has to hold up on a phone.
- Access browser storage only through `WF_STORE` (`store.js`), and register new keys there.

## Docs
| File | What it covers |
|---|---|
| `docs/ARCHITECTURE.md` | Layout, shared scripts, collision, storage, tests |
| `docs/DESIGN.md` | Visual style and approved designs |
| `docs/BACKLOG.md` | Open work |
| `docs/KNOWN_ISSUES.md` | Bugs, limits and unverified items |
| `docs/CHANGELOG.md` | History |

## License
No license file yet.
