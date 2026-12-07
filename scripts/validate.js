#!/usr/bin/env node
/**
 * Content & registry validator for Luna's English Adventure.
 * Run:  npm run check        (or: node scripts/validate.js)
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const dataFile = path.join(ROOT, 'assets', 'js', 'data.js');
const regFile = path.join(ROOT, 'assets', 'js', 'registry.js');
const htmlFile = path.join(ROOT, 'index.html');

const problems = [];
const ok = msg => console.log('  \u2714 ' + msg);
const bad = msg => { problems.push(msg); console.error('  \u2718 ' + msg); };

/**
 * Evaluate a JS file in a sandboxed context, then extract named bindings.
 * Top-level `const/let` are lexical in the context (not on the global
 * object), so we read them via a second run in the same context.
 */
function loadBindings(file, names) {
  const code = fs.readFileSync(file, 'utf8');
  const ctx = vm.createContext({});
  vm.runInContext(code, ctx, { filename: file });
  return vm.runInContext(`({ ${names.join(', ')} })`, ctx);
}

const KIND = {
  vocab: ['DAY','SCHOOL','HOUSE','HOBBIES','FOOD','ANIMALS','FAMILY','CLOTHES','WEATHER','TRANSPORT','PLACES','FEELINGS','NUM','DAYS','SUBJECTS','SPORTS','MUSICART','TRAVEL','NATURE','SHOPPING','BODY','FESTIVALS','TECHNOLOGY','SHAPES','JOBS','TOYS','VERBS','ROOMS','MONTHS','TIMES','PAST_VERBS','HEALTH','ORDINALS'],
  // special vocab shapes handled by dedicated renderers
  vocab2: ['ADJS','COLORS'],        // [word, emoji]
  vocab4: ['COUNTRIES'],             // [flag, country, nationality, capital]
  quiz: ['DAY_Q','SIMPLE_Q','CONT_Q','ADJ_Q','SCHOOL_Q','HOUSE_Q','COUNTRY_Q','HOBBY_Q','READ1_Q','READ2_Q','READ3_Q','READ4_Q','READ5_Q','READ6_Q','READ7_Q','GAME_Q','ODD_Q','REVIEW_Q','REVIEW2_Q','FOOD_Q','ANIMAL_Q','FAMILY_Q','CLOTHES_Q','WEATHER_Q','TRANSPORT_Q','PLACES_Q','FEELINGS_Q','NUM_Q','COLOR_Q','ALPHABET_Q','CLASSROOM_Q','SUBJECTS_Q','SPORTS_Q','MUSICART_Q','TRAVEL_Q','NATURE_Q','SHOPPING_Q','BODY_Q','FESTIVALS_Q','TECHNOLOGY_Q','G1_Q','G2_Q','G3_Q','G4_Q','G5_Q','G6_Q','G7_Q','G8_Q','G9_Q','G10_Q','G11_Q','G12_Q','G13_Q','G14_Q','G15_Q','G16_Q','G17_Q','G18_Q','G19_Q','SHAPES_Q','JOBS_Q','TOYS_Q','VERBS_Q','ROOMS_Q','MONTHS_Q','TIMES_Q','PAST_Q','PAST_BE_Q','HEALTH_Q','ORDINALS_Q','G20_Q','G21_Q','G22_Q'],
  bank: ['BANK_Q'],
  tf: ['TRUE_Q'],
  pairs: ['ADJ_PAIRS','COUNTRY_PAIRS','HOBBY_PAIRS','QA_PAIRS','MEMORY_PAIRS'],
  sort: ['SCHOOL_SORT','HOUSE_SORT'],
  sents: ['BUILDER_SENTS','BUILDER_SENTS2'],
  spell: ['SPELL_ITEMS','SCRAMBLE_WORDS'],
  words: ['DICTATE'],
  breaks: ['BREAKS','BREAKS2','BREAKS3'],
  speak: ['SPEAK_QS','SPEAK_QS2','SPEAK_QS3','SPEAK_QS4'],
  roleplay: ['ROLEPLAYS','ROLEPLAYS2','ROLEPLAYS3','ROLEPLAYS4'],
  alphabet: ['ALPHABET'],
  classroom: ['CLASSROOM'],
  routine: ['ROUTINE']
};

function NAME_CATALOG() {
  return [
    ...Object.values(KIND).flat(),
    'SPEAK_PHRASES', 'WORKSHEET_TOPICS'
  ];
}

console.log('\n\u2500\u2500 data.js \u2500\u2500');
let D;
try {
  D = loadBindings(dataFile, NAME_CATALOG());
  ok('data.js evaluates cleanly');
} catch (e) {
  console.error('FATAL: data.js threw:\n' + e.stack);
  process.exit(1);
}



function checkArray(name, kind) {
  const a = D[name];
  if (!Array.isArray(a)) { bad(`${name} missing or not an array`); return; }
  let issues = 0;
  a.forEach((item, i) => {
    const here = `${name}[${i}]`;
    switch (kind) {
      case 'vocab':
        if (!Array.isArray(item) || item.length !== 3 || item.some(x => typeof x !== 'string'))
          { bad(`${here} should be [emoji, word, example]`); issues++; }
        break;
      case 'vocab2':
        if (!Array.isArray(item) || item.length !== 2 || item.some(x => typeof x !== 'string'))
          { bad(`${here} should be [word, emoji]`); issues++; }
        break;
      case 'vocab4':
        if (!Array.isArray(item) || item.length !== 4 || item.some(x => typeof x !== 'string'))
          { bad(`${here} should be [flag, country, nationality, capital]`); issues++; }
        break;
      case 'quiz':
        if (!item || typeof item.q !== 'string' || !Array.isArray(item.choices) || item.choices.length < 2 ||
            typeof item.a !== 'number' || item.a < 0 || item.a >= item.choices.length)
          { bad(`${here} invalid quiz item (q/choices/a)`); issues++; }
        break;
      case 'bank':
        if (!item || typeof item.q !== 'string' || !Array.isArray(item.bank) || item.bank.length < 2 ||
            typeof item.a !== 'number' || item.a < 0 || item.a >= item.bank.length)
          { bad(`${here} invalid bank item (q/bank/a)`); issues++; }
        break;
      case 'tf':
        if (!item || typeof item.q !== 'string' || typeof item.a !== 'boolean')
          { bad(`${here} invalid true/false item`); issues++; }
        break;
      case 'pairs':
        if (!Array.isArray(item) || item.length !== 2 || item.some(x => typeof x !== 'string'))
          { bad(`${here} invalid pair`); issues++; }
        break;
      case 'sort':
        if (!item || typeof item.v !== 'string' || typeof item.cat !== 'string')
          { bad(`${here} invalid sort item`); issues++; }
        break;
      case 'sents':
        if (!item || !Array.isArray(item.words) || !item.words.length || typeof item.text !== 'string' || typeof item.hint !== 'string')
          { bad(`${here} invalid sentence builder item`); issues++; }
        break;
      case 'spell':
        if (!item || typeof item.em !== 'string' || typeof item.hint !== 'string' ||
            (typeof item.a !== 'string' && typeof item.w !== 'string'))
          { bad(`${here} invalid spell/scramble item`); issues++; }
        break;
      case 'breaks':
        if (!item || typeof item.em !== 'string' || typeof item.text !== 'string' || typeof item.t !== 'number')
          { bad(`${here} invalid brain-break item`); issues++; }
        break;
      case 'speak':
        if (!item || typeof item.q !== 'string' || typeof item.a !== 'string')
          { bad(`${here} invalid speaking item`); issues++; }
        break;
      case 'roleplay':
        if (!item || typeof item.em !== 'string' || typeof item.title !== 'string' || typeof item.scene !== 'string' ||
            typeof item.roles !== 'string' || !Array.isArray(item.phrases) || !item.phrases.length || typeof item.goal !== 'string')
          { bad(`${here} invalid roleplay item`); issues++; }
        break;
      case 'alphabet':
        if (!Array.isArray(item) || item.length !== 3 || item.some(x => typeof x !== 'string'))
          { bad(`${here} should be [letter, word, emoji]`); issues++; }
        break;
      case 'classroom':
        if (!Array.isArray(item) || item.length !== 2 || item.some(x => typeof x !== 'string'))
          { bad(`${here} should be [emoji, phrase]`); issues++; }
        break;
      case 'routine':
        if (typeof item !== 'string') { bad(`${here} should be a string`); issues++; }
        break;
      case 'words':
        if (typeof item !== 'string') { bad(`${here} should be a word string`); issues++; }
        break;
    }
  });
  if (!issues) ok(`${name} (${a.length})`);
}

for (const [kind, names] of Object.entries(KIND)) names.forEach(n => checkArray(n, kind));

if (!Array.isArray(D.SPEAK_PHRASES) || D.SPEAK_PHRASES.some(x => typeof x !== 'string'))
  bad('SPEAK_PHRASES should be an array of strings');
else ok(`SPEAK_PHRASES (${D.SPEAK_PHRASES.length})`);

/* ---------- registry ---------- */
console.log('\n\u2500\u2500 registry.js \u2500\u2500');
let R;
try {
  R = loadBindings(regFile, ['TOPICS']).TOPICS;
  if (!Array.isArray(R)) throw new Error('TOPICS not exported as array');
  ok('TOPICS array present');
} catch (e) {
  console.error('FATAL: registry.js problem: ' + e.message);
  process.exit(1);
}

const html = fs.readFileSync(htmlFile, 'utf8');
const secIds = [...html.matchAll(/<section id="([^"]+)"/g)].map(m => m[1]);
const nonUnique = secIds.filter((id, i) => secIds.indexOf(id) !== i);
if (nonUnique.length) bad(`duplicate section ids: ${[...new Set(nonUnique)].join(', ')}`);
else ok(`index.html has ${secIds.length} unique <section> ids`);

R.forEach((t, i) => {
  if (!t || typeof t.id !== 'string' || typeof t.title !== 'string' || typeof t.icon !== 'string' ||
      typeof t.mod !== 'number' || t.mod < 1 || t.mod > 7)
    bad(`TOPICS[${i}] invalid entry (needs id/title/icon/mod 1-7)`);
});

const STRUCTURAL_SECTIONS = ['welcome', 'coursemap', 'outline', 'module-m1', 'module-m2', 'module-m3', 'module-m4', 'module-m5', 'module-m6', 'module-m7'];
const regIds = new Set(R.map(t => t.id));
const duplicateRegIds = R.map(t => t.id).filter((id, i, all) => all.indexOf(id) !== i);
if (duplicateRegIds.length) bad(`duplicate registry ids: ${[...new Set(duplicateRegIds)].join(', ')}`);
const expectedSectionOrder = R.map(t => t.id);
const contentSections = secIds.filter(id => !STRUCTURAL_SECTIONS.includes(id));
if (contentSections.join('|') !== expectedSectionOrder.join('|')) bad('index.html section order does not follow TOPICS');
const appSource = fs.readFileSync(path.join(ROOT, 'assets', 'js', 'app.js'), 'utf8');
const completionIds = new Set([...appSource.matchAll(/markDone\('([^']+)'\)/g)].map(m => m[1]));
const missingCompletion = R.filter(t => !completionIds.has(t.id)).map(t => t.id);
if (missingCompletion.length) bad(`topics without completion paths: ${missingCompletion.join(', ')}`);
const missingSections = R.filter(t => !secIds.includes(t.id)).map(t => t.id);
if (missingSections.length) bad(`registry ids missing a section in index.html: ${missingSections.join(', ')}`);
else ok('every registry id has a matching section');

const unregistered = secIds.filter(id => !STRUCTURAL_SECTIONS.includes(id) && !regIds.has(id));
if (unregistered.length) bad(`sections not in registry: ${unregistered.join(', ')}`);
else ok('every section is registered');

R.forEach(t => { if (t.mod < 1 || t.mod > 7) bad(`TOPICS.${t.id}: mod out of 1-7`); });

/* ---------- worksheet pools ---------- */
console.log('\n\u2500\u2500 worksheet pools \u2500\u2500');
let W = D.WORKSHEET_TOPICS;
if (!W || typeof W !== 'object') bad('WORKSHEET_TOPICS missing');
else {
  let n = 0;
  for (const [k, v] of Object.entries(W)) {
    n++;
    if (!v || typeof v.label !== 'string' || !Array.isArray(v.pool)) bad(`WORKSHEET_TOPICS.${k}: needs label + pool`);
  }
  ok(`${n} worksheet topics defined`);
}

/* ---------- content quality ---------- */
console.log('\n\u2500\u2500 content quality \u2500\u2500');

const stringsFound = [];
function walkStrings(value, label) {
  if (typeof value === 'string') stringsFound.push([label, value]);
  else if (Array.isArray(value)) value.forEach((entry, i) => walkStrings(entry, `${label}[${i}]`));
  else if (value && typeof value === 'object') Object.entries(value).forEach(([k, v]) => walkStrings(v, `${label}.${k}`));
}
Object.entries(D).forEach(([name, value]) => walkStrings(value, name));

const broken = stringsFound.filter(([, s]) => s.includes('\uFFFD'));
if (broken.length) bad(`replacement characters in: ${[...new Set(broken.map(([l]) => l))].slice(0, 6).join(', ')}`);
else ok(`no replacement characters in ${stringsFound.length} strings`);

const placeholders = stringsFound.filter(([, s]) => /^(undefined|NaN|null)$/.test(s.trim()));
if (placeholders.length) bad(`placeholder strings in: ${placeholders.slice(0, 6).map(([l]) => l).join(', ')}`);
else ok('no undefined/NaN placeholder values');

let quizIssues = 0;
for (const name of KIND.quiz) {
  for (const [i, item] of (D[name] || []).entries()) {
    if (!item) continue;
    if (!String(item.q || '').trim()) { bad(`${name}[${i}] has an empty question`); quizIssues++; }
    const seen = new Set();
    for (const raw of item.choices || []) {
      const choice = String(raw).trim().toLowerCase();
      if (!choice) { bad(`${name}[${i}] has an empty choice`); quizIssues++; }
      if (seen.has(choice)) { bad(`${name}[${i}] repeats choice ${JSON.stringify(choice)}`); quizIssues++; }
      seen.add(choice);
    }
  }
}
if (!quizIssues) ok('quiz answer keys have unique, non-empty choices');

let vocabIssues = 0;
for (const name of [...KIND.vocab, ...KIND.alphabet]) {
  const seen = new Set();
  for (const item of (D[name] || [])) {
    const word = String(Array.isArray(item) ? item[1] : '').trim().toLowerCase();
    if (!word) continue;
    if (seen.has(word)) { bad(`${name} repeats word ${JSON.stringify(word)}`); vocabIssues++; }
    seen.add(word);
  }
}
if (!vocabIssues) ok('vocabulary lists contain no duplicate words');

let speakIssues = 0;
for (const name of KIND.speak) {
  for (const [i, item] of (D[name] || []).entries()) {
    if (!String(item.q || '').trim() || !String(item.a || '').trim()) {
      bad(`${name}[${i}] has an empty speaking prompt or answer`);
      speakIssues++;
    }
  }
}
if (!speakIssues) ok('speaking prompts have a question and model answer');

const letters = new Set((D.ALPHABET || []).map(x => x[0]));
const missingLetters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').filter(l => !letters.has(l));
if (missingLetters.length) bad(`ALPHABET missing letters: ${missingLetters.join('')}`);
else ok('alphabet covers A\u2013Z');

/* ---------- summary ---------- */
console.log('');
if (problems.length) {
  console.error(`\u2718 ${problems.length} problem(s) found.`);
  process.exit(1);
} else {
  console.log('\u2714 All checks passed.');
  process.exit(0);
}


