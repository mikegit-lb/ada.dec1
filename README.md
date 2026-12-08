# 🐱 Luna's English Adventure — A1 Course

A fun, focus-friendly **interactive A1 English course** for a **10-year-old** learner.
Built as a small static project (HTML + CSS + JS) — no build step, no dependencies, works offline.

> Made for a learner who finds it hard to stay focused: short steps, lots of choices,
> stars and rewards, brain breaks, and a clear course map.

---

## ▶ How to open

Just open **`index.html`** in a browser (Chrome, Edge or Firefox). That's it!

Optional: serve the folder if you prefer:

```bash
npx serve .
# or
python -m http.server 8000
```

Then visit `http://localhost:8000`.

---

## 📁 Project structure

```
.
├── index.html              # course page: shell, map, all topics, drawer
├── manifest.webmanifest    # PWA metadata (installable, icons, theme)
├── sw.js                   # service worker: offline cache
├── assets/
│   ├── css/
│   │   └── styles.css      # design, course layout, responsive rules, print styles
│   ├── icons/              # installable app icons (192 / 512 / maskable)
│   ├── audio/              # generated neural voice MP3s + manifest.js
│   └── js/
│       ├── data.js         # all course content (vocabulary, questions, games)
│       ├── registry.js     # TOPICS + modules (source of truth for navigation)
│       ├── course-state.js # pure progress/streak/daily rules (unit-tested)
│       ├── storage.js      # localStorage with in-memory fallback
│       ├── router.js       # hash router: map, module pages, topic views
│       ├── map-view.js     # renders the course map
│       ├── sidebar.js      # module navigation
│       ├── audio.js        # plays recorded audio, browser-voice fallback
│       └── app.js          # engines, rendering, timers, progress, worksheet
└── scripts/
    ├── validate.js         # content + structure validator
    └── build-audio.py      # pre-renders every phrase with Piper
```

- **`data.js`** — the content file. Add words, questions or games here.
- **`app.js`** — the behaviour file. Quiz/matching/sorting/builder engines + rendering.
- **`styles.css`** — the design file. Background, layout, mobile rules and print rules.
- **`build-audio.py`** — regenerate `assets/audio/` and its manifest from `data.js`.

---

## 🗺 The course

A **course page** with a hero landing, a **Course Map** (7 modules) and a slide-in
**Course Outline** (tap 📚 *Course*). Each module groups related topics and shows live progress.

| Module | Topics |
|---|---|
| **1 · Me & Everyday English** | Daily activities · Present Simple · Present Continuous · Adjectives & Colours |
| **2 · Home, School & Activities** | School objects · House objects · Rooms · School subjects · Sports · Music & Art |
| **3 · My World** | Countries · Hobbies · Food · Animals · Family · Clothes · Weather · Transport · Places · Feelings · Travel · Nature · Shopping · Body · Festivals · Technology · Shapes · Jobs · Toys · Action verbs |
| **4 · Time, Letters & Classroom** | Numbers, days & time · Months · Parts of the day · The alphabet · Classroom language |
| **5 · Grammar Lab** | Plural nouns · A / An / The · There is / are · Have got · Can / Can't · Possessive · Prepositions · Wh- questions · Like + -ing · Imperatives · This / These / That / Those · Adverbs of frequency · Present Simple questions · Prepositions of time · Comparatives · Some / Any · Object pronouns · Possessive 's · And / But / Or |
| **6 · Practice & Fun** | Reading · Speaking · Role plays · Game zone · Idea bank |
| **7 · Finish & Celebrate** | My progress · Printable worksheet · Review & certificate |

**69 topics · 506 vocabulary entries · 603 questions** across the whole course.

### Skills & activities
- Grammar boxes with examples and tap-to-hear audio 🔊
- Vocabulary cards (emoji + word + example + audio)
- 7 reading texts with comprehension quizzes
- 80 speaking questions with model answers
- 18 role plays with scenes, roles and useful phrases
- 13 games: quizzes, matching, sorting, sentence builder, spelling bee, odd-one-out,
  question→answer match, put-in-order, true/false, word-bank fill, word scramble,
  memory match, listen & spell (dictation)
- 24 brain-break activities with a random picker
- ✍️ Writing corner with guided prompts (starters + text boxes)
- 🧠 Mistake review: wrong answers are remembered, and she can practise them again
- 📅 Today's Adventure: a 5-task daily quest (3 new topics + 2 review) with a finish line
- 🔥 Daily streak: learn a little every day and keep the streak going
- Focus timer, star rewards, progress bar, saved progress (localStorage)

### Tools for parents & teachers
- 🗺 Course map with module cards and live progress bars
- 📚 Slide-in course outline (completed topics turn green)
- 🔍 Topic search inside the course outline
- 🎨 Module accent colours & coursebook-style layout
- 📊 My Progress report + print
- 🖨 Printable worksheet generator (55 topics, 5/10/15 questions, answer key)
- 🏆 Printable certificate
- 💡 Idea bank (36 quick activities)
- 🌐 Optional parent/teacher tracking dashboard (see `backend/` — Neon Postgres)

---

## 🌐 Live site

**https://mikegit-lb.github.io/ada.dec1/** (GitHub Pages, deployed from the
`gh-pages` branch). Re-deploy with `npm run deploy:pages`.

## 📲 Install it like an app

The course is an installable **PWA**:

1. Serve the folder over HTTP (`npm run serve`, or any static host) — service
   workers don't run from `file://`.
2. Open it in Chrome/Edge and click **📲 Install app** in the footer (or the
   install icon in the address bar). On a phone use *Add to Home screen*.

Once installed it launches full-screen and works **offline** — the service
worker (`sw.js`) caches the app shell and all audio on first visit. Progress is
stored with a `localStorage` fallback to memory, so it still runs if storage is
blocked.

### 🔊 Real voice audio

The course ships with **natural neural audio** (Microsoft Edge voices) in two
options — 👧 Girl (`en-US-AvaNeural`) and 👦 Boy (`en-US-AndrewNeural`) — for every
spoken phrase: vocabulary, reading passages, speaking prompts, classroom
language, role-play lines and dictation (830 phrases × 2 voices). The **👧/👦**
button switches voice and **🚶 0.9×** slows playback. Phrases with no recording
fall back to the browser voice.

```bash
python scripts/build-audio.py --voice en-US-AvaNeural      # default
python scripts/build-audio.py --voice en-US-AndrewNeural
npm run audio:build                                        # default voice
# offline/local fallback (Piper):
python scripts/build-audio.py --engine piper --voice en_US-amy-medium
```

Phrases come from `assets/js/data.js` and every `data-say` in `index.html`.
Clips are written to `assets/audio/<voice>/`, and `assets/audio/manifest.json`
(plus `manifest.js` and the service-worker `files.js`) is regenerated.

### 🧭 One screen at a time

Navigation is a hash router, not one long page: `#` is the course map,
`#m1`–`#m7` are module pages, and `#<topic>` shows a **single topic** with a
stepper (Module · previous · next) at the end. The browser Back button works.

---

## 🧩 How to add content

1. Open `assets/js/data.js`.
2. Add words / questions in the same format, e.g.

```js
const MY_TOPIC = [
  ['🍎', 'apple', 'I like apples.'],
  ['🍌', 'banana', 'A banana is yellow.']
];

const MY_TOPIC_Q = [
  { q: 'I drink ___.', choices: ['milk', 'bread', 'apple'], a: 0 }
];
```

3. Add a container in `index.html` (and a module group if you want), then add render
   calls in `assets/js/app.js` — copy how an existing topic does it.
4. To add it to a module, add its section id to `MODULES` in `app.js`.

---

## 📜 The prompt that made this course

```
Create a fun, focus-friendly ESL course webpage for a 10-year-old A1-level girl who finds
it hard to stay focused. Cover adjectives, present simple, present continuous, school
objects, house objects, countries, hobbies and daily activities. Include grammar
explanations, reading texts, vocabulary, speaking practice and lots of interactive
exercises (quizzes, matching, sorting, sentence building, spelling). Keep activities
short, use bright colours, stars and rewards, add brain breaks, and end with a review
and a certificate.
```

---

New to the course? Read **[the grown-ups guide](docs/PARENTS.md)** for a 10-minute
session plan, how saving works and what the checks cover.

Before paid use, a native speaker should approve the content and it should be
checked on a real phone. Step-by-step instructions:
**[docs/HOW-TO-APPROVE.md](docs/HOW-TO-APPROVE.md)**. In short:
`npm run content:approve -- --reviewer "Name" --all`, then `npm run content:strict`;
and on the phone tap **🔎 Device check → Copy report** after installing offline.

---

Made with 💜 · Luna's English Adventure
