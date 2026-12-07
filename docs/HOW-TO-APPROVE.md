# How to approve the content and check it on a phone

Two jobs only a person can do. Both take a few minutes.

---

## 1. Native-speaker content review

The course has 633 reviewable items (603 multiple-choice, 6 true/false,
6 word-bank, 18 role plays). Each has a stable ID. A native speaker reads them,
fixes anything wrong, and records the approval.

### Read it

Open **`docs/content-review.md`**. Each item looks like:

```
- [ ] `day-02de90108e`  What do you do at 7 in the morning?
   - **wake up  ✅**
   - go to bed
   - have dinner
```

The bold ✅ answer is the one the course marks correct.

### Option A — review in the browser (easiest)

In the footer tap **🔎 Device check**. The report shows whether audio, saving and
offline work. The *content* review is the Markdown sheet above; you can read it
on GitHub: open the repo → `docs/content-review.md`.

### Option B — fix a mistake

1. Note the item ID and the corrected answer.
2. Edit `assets/js/data.js` (find the question text; fix `a` or `choices`).
3. Run `npm run check:all`. This regenerates the sheet; the changed item gets a
   **new ID**, so it must be approved again.

### Record the approval

Approve only the sections a native speaker actually read.

```bash
# one section
npm run content:approve -- --reviewer "Jane Doe" --section DAY_Q

# several sections
npm run content:approve -- --reviewer "Jane Doe" --section DAY_Q --section SIMPLE_Q

# everything (only after a full read)
npm run content:approve -- --reviewer "Jane Doe" --all

# preview without writing
npm run content:approve -- --reviewer "Jane Doe" --all --dry-run
```

Then confirm and publish:

```bash
npm run content:strict     # fails until every item is approved
npm run check:all
npm run deploy:pages
```

`docs/content-approval.json` stores the reviewer name, date and approved IDs.
Until it is filled in, the project states plainly that the content is **not**
native-speaker approved.

---

## 2. Real-phone install + offline check

1. On the phone, open **https://mikegit-lb.github.io/ada.dec1/** in Chrome
   (Android) or Safari (iPhone/iPad). Use it online once so it caches.
2. Browser menu → **Install app** / **Add to Home screen**.
3. Launch it from the home-screen icon.
4. Turn on **airplane mode**, close the app and open it again — it should load
   and still speak.
5. In the footer tap **🔎 Device check**, then **📋 Copy report**.

The report prints ✅/❌ for:

```
Saving progress (localStorage)
Recorded voice clips (725)
Audio playback
Offline service worker
Offline cache (744 files)
Installed app mode
Network
```

Send or paste that report — it is the proof the app works from the home screen
and offline on that device. The "Installed app mode" line must say
**standalone**.

---

## What "done" looks like

- `npm run content:strict` prints *Strict check passed* with a named reviewer.
- A phone device-check report shows ✅ on every line, including **Installed app
  mode — standalone**.
