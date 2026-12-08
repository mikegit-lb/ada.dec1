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

Every word, reading passage and phrase has a natural recorded voice in two
options: **👧 Girl** and **👦 Boy** (switch in the top bar). Use **🚶 0.9×** to slow
speech to 0.75× when something is hard to catch. Encourage repeating aloud — the
“I said it!” buttons count toward the speaking goal.

The course shows **one topic per screen**: the map opens a module, a module opens
a topic, and each topic ends with Module / previous / next buttons. No endless
scrolling; the Back button returns to where you were.

## Progress report for a grown-up

In **📊 My Progress**, **🖨 Print my report** opens a grown-up summary: topics
done, stars and streak, writing saved, mistakes to review, and a per-module
checklist. **🖨 Print / PDF** saves it, and **📊 Copy table (CSV)** copies the
topic list for a spreadsheet.

## What gets saved

Progress, stars, streak, daily tasks, mistakes and writing are stored in the
browser on this device. Nothing is sent anywhere. Installing the app keeps the
same storage. The **🔁 Reset** button in the footer clears everything for a fresh
start.

## Printing

- **🖨 Worksheet** builds a printable practice sheet (choose topic, 5/10/15
  questions, with answer key).
- **🏆 Review** ends with a printable certificate.

## Check it on your own phone or tablet

1. Open **https://mikegit-lb.github.io/ada.dec1/** in Chrome (Android) or Safari
   (iPhone/iPad). Use it online once so it caches.
2. Tap the browser menu → **Install app** / **Add to Home screen**.
3. Launch it from the home-screen icon, turn on airplane mode, and open it again —
   it should still load and speak.
4. In the footer tap **🔎 Device check** and **📋 Copy report**. It prints ✅/❌ for
   saving, recorded clips, audio playback, the offline service worker, the offline
   cache, install (standalone) mode and network. Send that report to confirm it
   works on your device.

## If something looks wrong

Run `npm run check:all` from the project folder — it validates the course
content (missing/blank answers, duplicate words, broken characters) and the
structure, and prints exactly what to fix.

## Optional: class tracking

`backend/README.md` describes the optional Postgres/Neon dashboard. It is
**not** enabled by default and is not production-ready; leave it alone unless you
are comfortable running a server and handling student data.
