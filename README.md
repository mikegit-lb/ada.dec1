# 🐱 Luna's English Adventure — A1 Mega Lesson

A fun, focus-friendly **interactive ESL lesson webpage** for a **10-year-old, A1-level** learner.
Built as a small static project (HTML + CSS + JS) — no build step, no dependencies, works offline.

> Made for a learner who finds it hard to stay focused: short steps, lots of choices,
> stars and rewards, brain breaks, and an easy lesson map.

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
├── index.html              # page structure (all sections + lesson map)
├── assets/
│   ├── css/
│   │   └── styles.css      # all styling, responsive layout, print styles
│   └── js/
│       ├── data.js         # all lesson content (vocabulary, questions, games)
│       └── app.js          # engines, rendering, timers, progress, worksheet
└── README.md
```

- **`data.js`** is the content file — add words, questions or games here.
- **`app.js`** is the behaviour file — quiz/matching/sorting/builder engines and rendering.
- **`styles.css`** is the design file — colours, layout, mobile rules and print rules.

---

## 🎯 What's inside

**28 sections** covering: daily activities, present simple, present continuous, adjectives,
colours, school & house objects, countries, hobbies, food, animals, family, clothes, weather,
transport, places, feelings, numbers/days/time, the alphabet, classroom language, reading,
speaking, role plays, a game zone, an idea bank, a progress report, a printable worksheet
generator, and a final review with a certificate.

**Skills & activities**

- Grammar boxes with examples and tap-to-hear audio 🔊
- Vocabulary cards (emoji + word + example + audio)
- Reading texts with comprehension quizzes
- Speaking phrases and 40 practice questions with model answers
- Role plays with scenes, roles and useful phrases
- 10 games: quizzes, matching, sorting, sentence builder, spelling bee, odd-one-out,
  question→answer match, put-in-order, true/false, word-bank fill
- 16 brain-break activities with a random picker
- Focus timer, star rewards, progress bar, saved progress (localStorage)

**Tools for parents/teachers**

- 🗺 Lesson map for easy navigation
- 📊 My Progress report (stars, sections done, phrases said) + print
- 🖨 Printable worksheet generator (14 topics, 5/10/15 questions, answer key)
- 🏆 Printable certificate
- 💡 Idea bank (30 quick activities)

---

## 🧩 How to add content

1. Open `assets/js/data.js`.
2. Add your words/questions in the same format, e.g.

```js
const MY_TOPIC = [
  ['🍎', 'apple', 'I like apples.'],
  ['🍌', 'banana', 'A banana is yellow.']
];

const MY_TOPIC_Q = [
  { q: 'I drink ___.', choices: ['milk', 'bread', 'apple'], a: 0 }
];
```

3. Add a container in `index.html` and a render call in `assets/js/app.js`
   (see how the existing sections are done).

---

## 📜 The prompt that made this lesson

```
Create a fun, focus-friendly ESL lesson webpage for a 10-year-old A1-level girl who finds
it hard to stay focused. Cover adjectives, present simple, present continuous, school
objects, house objects, countries, hobbies and daily activities. Include grammar
explanations, reading texts, vocabulary, speaking practice and lots of interactive
exercises (quizzes, matching, sorting, sentence building, spelling). Keep activities
short, use bright colours, stars and rewards, add brain breaks, and end with a review
and a certificate.
```

---

Made with 💜 · Luna's English Adventure
