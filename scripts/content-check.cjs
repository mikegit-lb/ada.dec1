#!/usr/bin/env node
'use strict';
/**
 * Content approval gate.
 * Usage:  node scripts/content-check.cjs [--strict]
 *
 * Regenerates docs/content-review.json, then checks docs/content-approval.json.
 * Any item with no approval entry is reported. Exits 0 in advisory mode (default)
 * and 1 in --strict mode (all items must be approved by a named reviewer).
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const strict = process.argv.includes('--strict');

execFileSync(process.execPath, [path.join(__dirname, 'review-sheet.cjs')], { cwd: ROOT, stdio: 'ignore' });

const review = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'content-review.json'), 'utf8'));
const approvalPath = path.join(ROOT, 'docs', 'content-approval.json');
let approval = { reviewer: '', date: '', approved: [] };
if (fs.existsSync(approvalPath)) {
  try {
    approval = JSON.parse(fs.readFileSync(approvalPath, 'utf8'));
  } catch (err) {
    console.error('docs/content-approval.json is not valid JSON: ' + err.message);
    process.exit(1);
  }
}

const approved = new Set(approval.approved || []);
const pending = review.items.filter(item => !approved.has(item.id));
const stale = [...approved].filter(id => !review.items.some(item => item.id === id));

console.log('Content items: ' + review.items.length);
console.log('Approved:      ' + (review.items.length - pending.length));
console.log('Pending:       ' + pending.length);
console.log('Reviewer:      ' + (approval.reviewer || '(none)'));
if (stale.length) console.log('Stale IDs (content changed): ' + stale.length);

if (pending.length) {
  console.log('\nPending items (first 10):');
  pending.slice(0, 10).forEach(item => console.log('  ' + item.id + '  ' + item.prompt));
  console.log('\nThis content is NOT native-speaker approved yet.');
}

if (strict) {
  if (!approval.reviewer || pending.length) {
    console.error('\nSTRICT CHECK FAILED: every item needs a named reviewer and approval.');
    process.exit(1);
  }
  console.log('\nStrict check passed: all content approved by ' + approval.reviewer + '.');
} else {
  console.log('\nAdvisory mode. Run with --strict to enforce approval.');
}
process.exit(0);
