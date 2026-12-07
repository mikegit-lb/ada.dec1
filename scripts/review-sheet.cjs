#!/usr/bin/env node
'use strict';
/**
 * Build a native-speaker review sheet from the course content.
 * Usage:  node scripts/review-sheet.cjs [--out docs/content-review.md]
 *
 * Lists every quiz question with its marked answer, every true/false item, the
 * word-bank pool and every role play, so a teacher can approve or correct them.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const outArg = process.argv.indexOf('--out');
const OUT = path.join(ROOT, outArg >= 0 ? process.argv[outArg + 1] : 'docs/content-review.md');

const ctx = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(ROOT, 'assets/js/data.js'), 'utf8'), ctx);
const names = vm.runInContext('Object.keys({DAY_Q,SIMPLE_Q,CONT_Q,ADJ_Q,SCHOOL_Q,HOUSE_Q,COUNTRY_Q,HOBBY_Q,READ1_Q,READ2_Q,READ3_Q,READ4_Q,READ5_Q,READ6_Q,READ7_Q,GAME_Q,ODD_Q,REVIEW_Q,REVIEW2_Q,FOOD_Q,ANIMAL_Q,FAMILY_Q,CLOTHES_Q,WEATHER_Q,TRANSPORT_Q,PLACES_Q,FEELINGS_Q,NUM_Q,COLOR_Q,ALPHABET_Q,CLASSROOM_Q,SUBJECTS_Q,SPORTS_Q,MUSICART_Q,TRAVEL_Q,NATURE_Q,SHOPPING_Q,BODY_Q,FESTIVALS_Q,TECHNOLOGY_Q,G1_Q,G2_Q,G3_Q,G4_Q,G5_Q,G6_Q,G7_Q,G8_Q,G9_Q,G10_Q,G11_Q,G12_Q,G13_Q,G14_Q,G15_Q,G16_Q,G17_Q,G18_Q,G19_Q,SHAPES_Q,JOBS_Q,TOYS_Q,VERBS_Q,ROOMS_Q,MONTHS_Q,TIMES_Q,PAST_Q,PAST_BE_Q,HEALTH_Q,ORDINALS_Q,G20_Q,G21_Q,G22_Q,BANK_Q,TRUE_Q,ROLEPLAYS,ROLEPLAYS2,ROLEPLAYS3,ROLEPLAYS4})', ctx);
const get = n => vm.runInContext(n, ctx);

const lines = [];
const total = { quiz: 0, tf: 0, bank: 0, roleplay: 0 };
lines.push('# Content review sheet — Luna\'s English Adventure');
lines.push('');
lines.push('For a teacher or native speaker. Tick each item, or fix it in');
lines.push('`assets/js/data.js` (then run `npm run check:all`).');
lines.push('');
lines.push('| Section | Rows |');
lines.push('| --- | --- |');

const quizSections = [];
for (const name of names) {
  const value = get(name);
  if (!Array.isArray(value) || !value.length) continue;
  if (name.endsWith('_Q') && value[0] && value[0].choices) quizSections.push([name, value]);
}
let bank = null, tf = null;
const roleplays = [];
for (const name of names) {
  const value = get(name);
  if (!Array.isArray(value) || !value.length) continue;
  if (name === 'BANK_Q') bank = [name, value];
  else if (name === 'TRUE_Q') tf = [name, value];
  else if (name.startsWith('ROLEPLAY')) roleplays.push([name, value]);
}

const quizRows = quizSections.reduce((a, [, v]) => a + v.length, 0);
lines.push(`| Multiple choice | ${quizRows} |`);
lines.push(`| True / false | ${tf ? tf[1].length : 0} |`);
lines.push(`| Word bank | ${bank ? bank[1].length : 0} |`);
lines.push(`| Role plays | ${roleplays.reduce((a, [, v]) => a + v.length, 0)} |`);
lines.push('');

for (const [name, items] of quizSections) {
  lines.push(`## ${name} (${items.length})`);
  lines.push('');
  items.forEach((item, i) => {
    total.quiz++;
    lines.push(`${i + 1}. ${item.q}`);
    item.choices.forEach((choice, ci) => {
      const mark = ci === item.a ? '**' : '';
      lines.push(`   - ${mark}${choice}${mark}${ci === item.a ? '  ✅' : ''}`);
    });
  });
  lines.push('');
}

if (tf) {
  lines.push(`## ${tf[0]} (${tf[1].length})`);
  lines.push('');
  tf[1].forEach((item, i) => {
    total.tf++;
    lines.push(`${i + 1}. ${item.q} — **${item.a ? 'True' : 'False'}** ✅`);
  });
  lines.push('');
}

if (bank) {
  lines.push(`## ${bank[0]} (${bank[1].length})`);
  lines.push('');
  bank[1].forEach((item, i) => {
    total.bank++;
    lines.push(`${i + 1}. ${item.q} — **${item.bank[item.a]}** ✅  _(choices: ${item.bank.join(', ')})_`);
  });
  lines.push('');
}

for (const [name, items] of roleplays) {
  lines.push(`## ${name} (${items.length})`);
  lines.push('');
  for (const item of items) {
    total.roleplay++;
    lines.push(`### ${item.em} ${item.title}`);
    lines.push(`- Scene: ${item.scene}`);
    lines.push(`- Roles: ${item.roles}`);
    lines.push(`- Goal: ${item.goal}`);
    lines.push('- Phrases:');
    item.phrases.forEach(p => lines.push(`  - ${p}`));
    lines.push('');
  }
}

lines.push('---');
lines.push(`Total items to review: ${total.quiz} multiple choice, ${total.tf} true/false, ${total.bank} word-bank, ${total.roleplay} role plays.`);
lines.push('');

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, lines.join('\n'), 'utf8');
console.log(`Wrote ${OUT}`);
console.log(`Review items: ${JSON.stringify(total)}`);
