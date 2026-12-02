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
├── index.html              # course page: hero, course map, all topics, drawer
├── assets/
│   ├── css/
│   │   └── styles.css      # design, course layout, responsive rules, print styles
│   └── js/
│       ├── data.js         # all course content (vocabulary, questions, games)
│       └── app.js          # engines, rendering, timers, progress, worksheet
└── README.md
```

- **`data.js`** — the content file. Add words, questions or games here.
- **`app.js`** — the behaviour file. Quiz/matching/sorting/builder engines + rendering.
- **`styles.css`** — the design file. Background, layout, mobile rules and print rules.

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

**65 sections · 474 vocabulary words · 547 questions** across the whole course.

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
- 🖨 Printable worksheet generator (49 topics, 5/10/15 questions, answer key)
- 🏆 Printable certificate
- 💡 Idea bank (36 quick activities)
- 🌐 Optional parent/teacher tracking dashboard (see `backend/` — Neon Postgres)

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

Made with 💜 · Luna's English Adventure
