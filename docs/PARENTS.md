# 👨‍👩‍👧 For grown-ups: using Luna's English Adventure

A short guide for parents, carers and teachers. The course is designed for a
young A1 learner (roughly 9–11) who finds it hard to stay focused.

## Starting a session

1. Open `index.html` (or the installed app). If you want the install/offline
   features, serve the folder first: `npm run serve`, then
   `http://localhost:8000`.
2. On first visit the learner is asked for a name — it personalizes the welcome
   and the certificate. Tap the 👋 name button in the top bar to change it.
3. Tap **▶ Start the course**. The 🗺 map and 📚 course outline let them jump to
   any module; the sidebar (☰ on phones) does the same.

## A good 10-minute rhythm

- **Today's Adventure** on the home card gives 5 small tasks (3 new + 2 review).
  Finishing it keeps the 🔥 streak alive.
- One topic at a time. Each is a short vocabulary grid + a quiz; most finish in
  3–6 minutes.
- Use the **⏱ focus timer** and take the **🧘 brain break** when it offers one.
- End with something fun: a game, a role play, or the listen-and-spell.

## Audio

Every word and phrase has a recorded, natural-sounding voice. Use the
**🐇 1×** button to slow speech to 0.75× or 0.5× when something is hard to
catch. Encourage repeating aloud — the “I said it!” buttons count toward the
speaking goal.

## What gets saved

Progress, stars, streak, daily tasks, mistakes and writing are stored in the
browser on this device. Nothing is sent anywhere. Installing the app keeps the
same storage. The **🔁 Reset** button in the footer clears everything for a fresh
start.

## Printing

- **🖨 Worksheet** builds a printable practice sheet (choose topic, 5/10/15
  questions, with answer key).
- **🏆 Review** ends with a printable certificate.

## If something looks wrong

Run `npm run check:all` from the project folder — it validates the course
content (missing/blank answers, duplicate words, broken characters) and the
structure, and prints exactly what to fix.

## Optional: class tracking

`backend/README.md` describes the optional Postgres/Neon dashboard. It is
**not** enabled by default and is not production-ready; leave it alone unless you
are comfortable running a server and handling student data.
