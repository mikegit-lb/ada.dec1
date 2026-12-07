#!/usr/bin/env node
'use strict';
/**
 * Record a native speaker's approval of reviewed content.
 *
 * Usage:
 *   node scripts/approve-content.cjs --reviewer "Jane Doe" --all
 *   node scripts/approve-content.cjs --reviewer "Jane Doe" --section DAY_Q --section SIMPLE_Q
 *   node scripts/approve-content.cjs --reviewer "Jane Doe" --all --dry-run
 *
 * Only approve a section after a native speaker has actually read it.
 * Then run: npm run content:strict
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const args = process.argv.slice(2);
const flag = name => args.includes(name);
const value = name => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const sections = [];
args.forEach((arg, i) => { if (arg === '--section') sections.push(args[i + 1]); });

const reviewer = (value('--reviewer') || '').trim();
const date = (value('--date') || new Date().toISOString().slice(0, 10)).trim();
const dryRun = flag('--dry-run');

if (!reviewer) {
  console.error('Missing --reviewer "Name". Approval must name the person who reviewed it.');
  process.exit(1);
}
if (!flag('--all') && !sections.length) {
  console.error('Pass --all, or one or more --section NAME (e.g. --section DAY_Q).');
  process.exit(1);
}

execFileSync(process.execPath, [path.join(__dirname, 'review-sheet.cjs')], { cwd: ROOT, stdio: 'ignore' });
const review = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'content-review.json'), 'utf8'));

const wanted = new Set(sections.map(s => s.toUpperCase()));
const selected = review.items.filter(item =>
  flag('--all') || wanted.has(item.section.toUpperCase()) || wanted.has(item.prompt.toUpperCase())
);

if (!selected.length) {
  console.error('No items matched ' + JSON.stringify(sections) + '. Check the section names in docs/content-review.md.');
  process.exit(1);
}

const approvalPath = path.join(ROOT, 'docs', 'content-approval.json');
let approval = { reviewer: '', date: '', approved: [] };
if (fs.existsSync(approvalPath)) {
  approval = JSON.parse(fs.readFileSync(approvalPath, 'utf8'));
}
const approved = new Set(approval.approved || []);
selected.forEach(item => approved.add(item.id));

approval = {
  reviewer,
  date,
  notes: approval.notes || '',
  approved: [...approved].sort()
};

const remaining = review.items.filter(item => !approved.has(item.id)).length;
console.log(`Approved ${selected.length} item(s) for ${reviewer} on ${date}.`);
console.log(`Total approved: ${approved.size} / ${review.items.length}; remaining: ${remaining}.`);

if (dryRun) {
  console.log('Dry run — docs/content-approval.json not changed.');
} else {
  fs.writeFileSync(approvalPath, JSON.stringify(approval, null, 2) + '\n', 'utf8');
  console.log('Wrote docs/content-approval.json.');
  console.log(remaining === 0
    ? 'All items approved. Run: npm run content:strict && npm run check:all && npm run deploy:pages'
    : 'Review the remaining sections, then approve them too.');
}
