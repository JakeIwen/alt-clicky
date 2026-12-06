const fs = require('node:fs');
const path = require('node:path');
const { stageExtension } = require('./stage-extension');

function chromiumManifest(manifest) {
  const { scripts, ...background } = manifest.background;
  return {
    ...manifest,
    permissions: [...manifest.permissions, 'webNavigation'],
    background,
    chrome_url_overrides: { newtab: 'newtab.html' },
  };
}

function build() {
  const stage = stageExtension('chromium-dist', chromiumManifest);
  const page = path.join(stage, 'newtab.html');
  const html = fs.readFileSync(page, 'utf8');
  const marker = '    <script src="newtab.js"></script>';
  if (!html.includes(marker)) throw new Error('newtab.js script marker missing');
  fs.writeFileSync(page, html.replace(marker, `    <script src="newtab-chromium.js"></script>\n${marker}`));
}

if (require.main === module) build();
module.exports = { chromiumManifest };
