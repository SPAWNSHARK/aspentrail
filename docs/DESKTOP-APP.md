# Desktop app (Tauri, macOS first)

Roadmap A1 / PR-01, PR-04, PR-05 (Tauri instead of Electron, user's pick Dec 22), PR-07 (partly).
Target: macOS (Apple Silicon + Intel). Linux maybe later. No Windows.

## Baseline (A1 / PR-01)
- Live GitHub Pages branch: `claude/hello-mssbj4`.
- Baseline commit: `23a0004` (2026-12-22 ET, "docs: Media Nexus offline mode").
- Tag `baseline-2026-12-22` was made on that commit, but the Claude cloud session cannot push tags (GitHub answered 403). To publish it from the Mac:
  `git fetch origin && git tag -a baseline-2026-12-22 23a0004 -m "Live build baseline" && git push origin baseline-2026-12-22`
  (or GitHub > Releases > Draft a new release > tag `baseline-2026-12-22`, target commit `23a0004`).
- Reproduce the baseline from a private checkout: `git clone https://github.com/spawnshark/aspentrail && cd aspentrail && git checkout 23a0004 && python3 -m http.server 8765`, then open http://localhost:8765/ (opens at the Atrium).

## Layout
- `app/package.json` + `package-lock.json`: pinned tools. `@tauri-apps/cli` 2.13.1, `aframe` 1.5.0, `three` 0.128.0, `playwright` 1.57.0 (smoke test only).
- `app/src-tauri/`: the Rust shell. `tauri` =2.13.1 (Cargo.lock pins all crates), Rust 1.97.0 (`rust-toolchain.toml`). One window, 1280×800, loads `index.html` from inside the app. No native commands; capability = `core:default`. Asset compression is off (assets are mostly already compressed; faster builds). Devtools on (right-click > Inspect Element) for debugging rooms in WKWebView.
- `app/prepare-site.mjs`: copies the site into `app/dist/` (skips .git, docs, tests, tools, app, dotfiles, root .md files, unsafe file names), copies A-Frame/three.js from `node_modules` into `dist/vendor/`, rewrites the 4 CDN `<script>` URLs in the copied pages. The live web pages are not changed.
- `app/smoke.mjs`: serves `dist/` on 127.0.0.1 with every other host blocked, opens every page in headless Chromium (and index + library in WebKit), writes `app/smoke-out/report.json` + screenshots. Fails if the Atrium scene does not load or any page loads a remote script/stylesheet.
- `.github/workflows/desktop-app.yml`: on every push to `claude/tauri-shell` (and manual run), builds `SS-Wayfarer-macOS-AppleSilicon` and `SS-Wayfarer-macOS-Intel` .dmg artifacts on `macos-15`, plus the Linux offline smoke test. No secrets, no signing certificate, no notarization (bundle is ad-hoc signed, `signingIdentity: "-"`).

## Build on the Mac (optional; CI does it)
1. Install Xcode Command Line Tools (`xcode-select --install`), Node 22, and Rust via rustup.
2. `cd app && npm ci && npm run build`
3. The .dmg is in `app/src-tauri/target/release/bundle/dmg/`. `npm run dev` opens the app without packaging.

## Open the downloaded app (unsigned)
1. GitHub > Actions > "Desktop app" > latest run > Artifacts > download the Apple Silicon (M-series) or Intel zip. Unzip, open the .dmg, drag SS Wayfarer to Applications.
2. First launch: right-click (Control-click) the app > Open > Open. On macOS 15+, if it is blocked: System Settings > Privacy & Security > "Open Anyway".
3. If macOS says the app is damaged: `xattr -cr "/Applications/SS Wayfarer.app"` in Terminal, then open again.

## Known limits (see docs/KNOWN_ISSUES.md)
- Still remote by design: Media Nexus live feeds (offline mode shows saved data), the WordPress console, the Lounge crew-terminal browser.
- A-Frame `<a-text>` labels in the Lounge load their font from cdn.aframe.io, so those labels are blank offline (PR-08: bundle the font, set `window.AFRAME_CDN_ROOT`).
- The service worker does not run inside the app (custom `tauri://` scheme); not needed, all files are local.
- WebXR / Cardboard does not apply on the Mac.
