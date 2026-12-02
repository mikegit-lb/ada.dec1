# Contributing — adding content, topics and features

Thank you for helping build **Luna's English Adventure**! This guide explains how to
add or change content safely. The project is fully static (no build step) so every
change is a simple file edit — then run the validator and reload the page.

---

## 1. The golden rule: keep `data.js` and `registry.js` in sync

There is **one source of truth for what topics exist**: `assets/js/registry.js`
(the `TOPICS` array). Everything else derives from it — the course map, the slide-in
drawer, the progress report, and the hero stats. If you add a topic, register it
there or it won't appear in navigation.

## 2. Add vocabulary words to an existing topic

Open `assets/js/data.js`, find the topic's array (e.g. `const FOOD = [...]`), and add
new `[emoji, word, example sentence]` triples. That's it — the word count updates
automatically.

```js
const FOOD = [
  ['🍎', 'apple', 'I like apples.'],
  ['🍌', 'banana', 'A banana is yellow.'],
  // add new rows here, same format
];
```

## 3. Add a quiz question

Add an object to the topic's `*_Q` array. The quiz engine picks a random subset each
round, so you can add as many as you like. `a` is the index of the correct answer.

```js
const FOOD_Q = [
  { q: 'I drink ___.', choices: ['milk', 'bread', 'apple'], a: 0 },
  // add new questions here
];
```

## 4. Add a brand-new topic (full recipe)

1. **Content** — in `data.js`, add the vocabulary array and a question pool
   (follow the existing naming: `MYTOPIC` and `MYTOPIC_Q`).
2. **Registry** — in `assets/js/registry.js`, add an entry to `TOPICS`:
   ```js
   { id: 'mytopic', mod: 3, icon: '🧸', title: 'My Topic' }
   ```
   `mod` is the module number (1–7). The topic then appears in the map, drawer,
   progress report and stats automatically.
3. **Section** — add a `<section id="mytopic" data-progress>` element to
   `index.html` using the same pattern as an existing topic. Two ways:
   - *Standard topic (vocab grid + quiz + idea box)*: copy the markup from e.g.
     the `Food` section and drop your container ids in.
   - *Custom activity*: add whatever HTML you need.
4. **Engine** — in `assets/js/app.js` inside `initMore()`, call the renderer.
   For a standard topic that's two lines:
   ```js
   vocabGrid('mytopicVocab', MYTOPIC);
   quiz('mytopicQuiz', MYTOPIC_Q, { count: 6, onDone: () => markDone('mytopic') });
   ```
5. **Worksheet (optional)** — to make the topic printable, add it to
   `WORKSHEET_TOPICS` in `data.js`:
   ```js
   Object.assign(WORKSHEET_TOPICS, { mytopic: { label: '🧸 My Topic', pool: MYTOPIC_Q } });
   ```

## 5. Validate before you finish

```bash
npm run check:all     # syntax checks + structural validation
```

Or just `npm run check` for the structural validator. Fix anything it flags, then
open `index.html` (or `npm run serve`) and test the new topic on the page.

## 6. Commit style

- Small, focused commits per topic/feature.
- Describe what changed for the learner, e.g. `Add "Seasons" topic with vocab + quiz + worksheet`.

## 7. Backend (parent/teacher tracking)

The optional Neon backend lives in `backend/`. It is intentionally decoupled from the
static site. See `backend/README.md` for how to create the database, run the API and
open the dashboard. Keep secrets in `backend/.env` (git-ignored); never commit them.
