# Alt Clicky

Firefox/Chromium Manifest V3 extension. `codeblocks.js` provides per-site tweaks and Alt-click removal with Alt-Shift-click undo. `npm run build` stages `firefox-dist/` and builds a Firefox XPI; `npm run install:ff` builds and opens it in Firefox Developer Edition. `npm run build:chromium` stages `chromium-dist/`: in Brave open `brave://extensions`, enable Developer mode and Load unpacked from that folder. Both builds override new tabs with the framed dashboard and hand frame navigation to the real URL. Loading the repo folder unpacked remains supported without the new-tab override. The checked-in background lists both `service_worker` (Chromium) and `scripts` (Firefox); each browser ignores the other's key.

## Where things live
- `manifest.json`: extension metadata, permissions, and content/background script wiring.
- `codeblocks.js`: DOM-ready initialization, per-site behavior (including the YouTube Shorts wheel threshold), Alt-click mode, and filtering UI.
- `jquery.min.js`: bundled jQuery loaded before the main content script.
- `clipboard.css`: content-script styles, including the pointer highlight.
- `background.js`, `tabStuff.js`, `jqGetSelector.js`: background entry point and browser/selector code.
- `newtab.html`, `newtab.js`: new tab page framing the dashboard; Firefox leaves its address bar empty and focused, unlike a redirect. Chromium behavior requires live verification.
- `dashboard-url.js`: shared dashboard URL.
- `newtab-navigation-rules.js`: frame-navigation events and dashboard-root exclusion shared by both handover paths.
- `newtab-navigation.js`: Firefox background handover using `tabs.update` with `loadReplace`.
- `newtab-chromium.js`: Chromium-only page-side handover using `location.replace`; a frame history entry can remain behind it.
- `scripts/stage-extension.js`: staging shared by the browser builds.
- `scripts/build-firefox.js`, `scripts/build-chromium.js`: build-specific manifest overrides; Firefox also runs `web-ext build`.
- `img/`: image assets; `update_ff_src.sh`: legacy Firefox source-update script.
- `package.json`, `package-lock.json`: npm dependencies and test/build/install commands.
- `test/load-content-script.js`: fresh jsdom setup, real script loading, and native event dispatch.
- `test/alt-click.test.js`: Alt-click DOM-event regression cases.
- `test/firefox-build.test.js`, `test/chromium-build.test.js`: build manifests, page and Chromium handover.
- `test/newtab-navigation.test.js`: Firefox frame-navigation handover against a stub `browser` API.
- `test/filter-panel.test.js`: filter panel query parsing, auto-scroll, filtering of newly loaded items, and live counts.
- `test/reddit-nsfw.test.js`: Reddit NSFW auto-reveal against a stub `shreddit-blurred-container`.
- `test/youtube-shorts-wheel.test.js`: YouTube Shorts wheel threshold against a stub `#shorts-container`.

## Contracts
| Caller | Path | Owner |
| --- | --- | --- |
| Browser manifest | `jquery.min.js`, `codeblocks.js`, `clipboard.css`, `background.js` | Extension runtime |
| `npm test` | `test/*.test.js` | Regression suite |
| Firefox build manifest | `newtab.html`, `dashboard-url.js`, `newtab-navigation-rules.js`, `newtab-navigation.js` | `scripts/build-firefox.js` |
| Chromium build manifest | `newtab.html`, `newtab-chromium.js`, `newtab-navigation-rules.js` | `scripts/build-chromium.js` |
| `npm run build:chromium` | `scripts/build-chromium.js`, `chromium-dist/` | Chromium build |
| `npm run install:ff` | `web-ext-artifacts/alt-clicky.xpi` | `npm run build` |

Test: `npm test` (node:test + jsdom, loads the real content scripts).
