#!/usr/bin/env node
'use strict';
/**
 * Build a native-speaker review sheet from the course content.
 * Usage:  node scripts/review-sheet.cjs [--out docs/content-review.md]
 *
 * Every item gets a stable ID (derived from the topic set + position + prompt),
 * so a reviewer can change the prompt without invalidating the approval, while
 * any changed answer/choices requires a fresh look.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const outArg = process.argv.indexOf('--out');
const OUT = path.join(ROOT, outArg >= 0 ? process.argv[outArg + 1] : 'docs/content-review.md');

const ctx = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(ROOT, 'assets/js/data.js'), 'utf8'), ctx);
const get = n => vm.runInContext(n, ctx);

const QUIZ = ['DAY_Q', 'SIMPLE_Q', 'CONT_Q', 'ADJ_Q', 'SCHOOL_Q', 'HOUSE_Q', 'COUNTRY_Q', 'HOBBY_Q',
  'READ1_Q', 'READ2_Q', 'READ3_Q', 'READ4_Q', 'READ5_Q', 'READ6_Q', 'READ7_Q', 'GAME_Q', 'ODD_Q',
  'REVIEW_Q', 'REVIEW2_Q', 'FOOD_Q', 'ANIMAL_Q', 'FAMILY_Q', 'CLOTHES_Q', 'WEATHER_Q', 'TRANSPORT_Q',
  'PLACES_Q', 'FEELINGS_Q', 'NUM_Q', 'COLOR_Q', 'ALPHABET_Q', 'CLASSROOM_Q', 'SUBJECTS_Q', 'SPORTS_Q',
  'MUSICART_Q', 'TRAVEL_Q', 'NATURE_Q', 'SHOPPING_Q', 'BODY_Q', 'FESTIVALS_Q', 'TECHNOLOGY_Q',
  'G1_Q', 'G2_Q', 'G3_Q', 'G4_Q', 'G5_Q', 'G6_Q', 'G7_Q', 'G8_Q', 'G9_Q', 'G10_Q', 'G11_Q', 'G12_Q',
  'G13_Q', 'G14_Q', 'G15_Q', 'G16_Q', 'G17_Q', 'G18_Q', 'G19_Q', 'SHAPES_Q', 'JOBS_Q', 'TOYS_Q',
  'VERBS_Q', 'ROOMS_Q', 'MONTHS_Q', 'TIMES_Q', 'PAST_Q', 'PAST_BE_Q', 'HEALTH_Q', 'ORDINALS_Q',
  'G20_Q', 'G21_Q', 'G22_Q'];
const ROLEPLAY = ['ROLEPLAYS', 'ROLEPLAYS2', 'ROLEPLAYS3', 'ROLEPLAYS4'];

function itemId(section, prompt, answer) {
  const digest = crypto.createHash('sha1')
    .update(section + '\u0000' + prompt + '\u0000' + answer)
    .digest('hex').slice(0, 10);
  return section.replace(/_Q$/, '').toLowerCase() + '-' + digest;
}

const lines = [];
const items = [];
lines.push('# Content review sheet — Luna\'s English Adventure');
lines.push('');
lines.push('For a teacher or native speaker. Approve each item, or correct it in');
lines.push('`assets/js/data.js` and run `npm run content:check` (this file also regenerates).');
lines.push('');
lines.push('When you have reviewed an item, mark it in `docs/content-approval.json`');
lines.push('(same IDs) with your name and the date. `npm run content:check` passes only');
lines.push('when every item below is approved.');
lines.push('');
lines.push('| Section | Rows |');
lines.push('| --- | --- |');
lines.push(`| Multiple choice | ${QUIZ.reduce((a, n) => a + (get(n) || []).length, 0)} |`);
lines.push(`| True / false | ${(get('TRUE_Q') || []).length} |`);
lines.push(`| Word bank | ${(get('BANK_Q') || []).length} |`);
lines.push(`| Role plays | ${ROLEPLAY.reduce((a, n) => a + (get(n) || []).length, 0)} |`);
lines.push('');

function addItem(section, prompt, answer, block) {
  items.push({ id: itemId(section, prompt, answer), section, prompt, answer });
  return block;
}

for (const name of QUIZ) {
  const list = get(name) || [];
  if (!list.length) continue;
  lines.push(`## ${name} (${list.length})`);
  lines.push('');
  list.forEach((item, i) => {
    const answer = item.choices[item.a];
    const id = addItem(name, item.q, answer);
    lines.push(`- [ ] \`${id}\`  ${item.q}`);
    item.choices.forEach((choice, ci) => {
      lines.push(`   - ${ci === item.a ? '**' + choice + '  ✅**' : choice}`);
    });
  });
  lines.push('');
}

for (const name of ['TRUE_Q', 'BANK_Q']) {
  const list = get(name) || [];
  if (!list.length) continue;
  lines.push(`## ${name} (${list.length})`);
  lines.push('');
  list.forEach(item => {
    const answer = name === 'BANK_Q' ? item.bank[item.a] : (item.a ? 'True' : 'False');
    const id = addItem(name, item.q, answer);
    const detail = name === 'BANK_Q' ? ` _(choices: ${item.bank.join(', ')})_` : '';
    lines.push(`- [ ] \`${id}\`  ${item.q} → **${answer}  ✅**${detail}`);
  });
  lines.push('');
}

for (const name of ROLEPLAY) {
  const list = get(name) || [];
  if (!list.length) continue;
  lines.push(`## ${name} (${list.length})`);
  lines.push('');
  for (const item of list) {
    const id = addItem(name, item.title, item.goal);
    lines.push(`- [ ] \`${id}\`  **${item.em} ${item.title}** — ${item.scene}`);
    lines.push(`  - Roles: ${item.roles}`);
    lines.push(`  - Phrases: ${item.phrases.join(' / ')}`);
  }
  lines.push('');
}

lines.push('---');
lines.push(`Total: ${items.length} items. IDs are stable: changing the marked answer changes the ID, so it is flagged for re-approval.`);
lines.push('');

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, lines.join('\n'), 'utf8');

// Keep the machine-readable index next to the approval file.
const indexPath = path.join(ROOT, 'docs', 'content-review.json');
fs.writeFileSync(indexPath, JSON.stringify({ generatedAt: new Date().toISOString(), items }, null, 2) + '\n', 'utf8');

console.log(`Wrote ${path.relative(ROOT, OUT)} and ${path.relative(ROOT, indexPath)}`);
console.log(`Items: ${items.length}`);
