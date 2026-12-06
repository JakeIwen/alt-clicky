// Builds the Firefox XPI from a staged copy with the dashboard new tab.
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const { ROOT, stageExtension } = require('./stage-extension');

function firefoxManifest(manifest) {
  // Firefox ignores Chrome's service_worker key; leaving it out keeps the
  // Firefox manifest lint-clean.
  const { service_worker, ...background } = manifest.background;
  return {
    ...manifest,
    permissions: [...manifest.permissions, 'webNavigation'],
    background: {
      ...background,
      scripts: ['dashboard-url.js', 'newtab-navigation-rules.js', 'newtab-navigation.js', ...background.scripts],
    },
    chrome_url_overrides: { newtab: 'newtab.html' },
    // Firefox's MV3 default adds upgrade-insecure-requests, which would turn
    // the dashboard's http:// iframe into a failing https:// load.
    content_security_policy: { extension_pages: "script-src 'self'" },
  };
}

function build() {
  const stage = stageExtension('firefox-dist', firefoxManifest);
  execFileSync('web-ext', [
    'build', '--overwrite-dest', '--filename', 'alt-clicky.xpi',
    '--source-dir', stage, '--artifacts-dir', path.join(ROOT, 'web-ext-artifacts'),
  ], { stdio: 'inherit' });
}

module.exports = { firefoxManifest };

if (require.main === module) build();
