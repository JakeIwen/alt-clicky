# Alt Clicky

Firefox/Chromium extension for Alt-click element removal (Alt-Shift-click
undoes), list filtering and per-site tweaks. Builds, layout and tests are in
[AGENTS.md](AGENTS.md).

## Brave new tab

Run `npm run build:chromium`, open `brave://extensions`, enable Developer mode,
then choose **Load unpacked** and select `chromium-dist/`. This build adds the
van dashboard as the new tab page. Loading the repository folder itself still
works without changing the browser's new tab.
