const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const EXCLUDED = new Set([
  '.git', 'node_modules', 'firefox-dist', 'chromium-dist', 'web-ext-artifacts', 'scripts', 'test', 'img',
  'package.json', 'package-lock.json', 'README.md', 'AGENTS.md', 'update_ff_src.sh',
]);

function stageExtension(directory, transformManifest) {
  const stage = path.join(ROOT, directory);
  fs.rmSync(stage, { recursive: true, force: true });
  for (const entry of fs.readdirSync(ROOT)) {
    if (EXCLUDED.has(entry) || entry.startsWith('.')) continue;
    fs.cpSync(path.join(ROOT, entry), path.join(stage, entry), { recursive: true });
  }
  const manifestPath = path.join(stage, 'manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  fs.writeFileSync(manifestPath, JSON.stringify(transformManifest(manifest), null, 2));
  return stage;
}

module.exports = { ROOT, stageExtension };
