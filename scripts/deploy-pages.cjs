#!/usr/bin/env node
'use strict';
/**
 * Publish the static site to a `gh-pages` branch.
 * Usage:  node scripts/deploy-pages.cjs [--remote origin]
 *
 * Only the files a browser needs are published (index.html, manifest, service
 * worker, and assets/). Development-only folders (backend, scripts, tests,
 * docs) stay off the deployed site.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const remote = process.argv.includes('--remote')
  ? process.argv[process.argv.indexOf('--remote') + 1]
  : 'origin';

const SITE_FILES = ['index.html', 'manifest.webmanifest', 'sw.js'];
const SITE_DIRS = ['assets'];

const remoteUrl = execFileSync('git', ['remote', 'get-url', remote], { cwd: ROOT })
  .toString().trim();
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const work = fs.mkdtempSync(path.join(os.tmpdir(), `luna-pages-${stamp}-`));

function copy(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    if (entry.name === '__pycache__' || entry.name.endsWith('.pyc')) continue;
    const src = path.join(from, entry.name);
    const dst = path.join(to, entry.name);
    if (entry.isDirectory()) copy(src, dst);
    else fs.copyFileSync(src, dst);
  }
}

for (const file of SITE_FILES) fs.copyFileSync(path.join(ROOT, file), path.join(work, file));
for (const dir of SITE_DIRS) copy(path.join(ROOT, dir), path.join(work, dir));
fs.writeFileSync(path.join(work, '.nojekyll'), '');

const run = (args) => execFileSync('git', args, { cwd: work, stdio: 'inherit' });
run(['init', '-q']);
run(['checkout', '-q', '-b', 'gh-pages']);
run(['add', '-A']);
run(['-c', 'user.name=Luna Deploy', '-c', 'user.email=deploy@luna.local', 'commit', '-q', '-m', 'Deploy Luna\'s English Adventure']);
run(['remote', 'add', 'origin', remoteUrl]);
run(['push', '-f', remote, 'gh-pages']);

console.log(`\nPublished to gh-pages from ${work}`);
console.log('Enable GitHub Pages: Settings → Pages → Branch: gh-pages / root');
console.log('Expected URL: https://mikegit-lb.github.io/ada.dec1/');
