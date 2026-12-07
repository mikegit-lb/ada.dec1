// Debug helper: compare index.html section order with the topic registry.
// Run from the project root: node debug-sections.cjs
const fs = require('fs');
const vm = require('vm');

const html = fs.readFileSync('index.html', 'utf8');
const ids = [...html.matchAll(/<section id="([^"]+)"/g)].map(m => m[1]);
const structural = new Set(['welcome', 'coursemap', 'outline', 'module-m1', 'module-m2', 'module-m3', 'module-m4', 'module-m5', 'module-m6', 'module-m7']);
const content = ids.filter(id => !structural.has(id));

const ctx = vm.createContext({});
vm.runInContext(fs.readFileSync('assets/js/registry.js', 'utf8'), ctx);
const topics = vm.runInContext('TOPICS', ctx);
const expected = topics.map(t => t.id);
console.log('Sections:', ids.length, '| content:', content.length, '| topics:', expected.length);
console.log('Match:', content.join(',') === expected.join(','));
if (content.join(',') !== expected.join(',')) {
  console.log('Expected:', expected.join(', '));
  console.log('Actual:  ', content.join(', '));
}
