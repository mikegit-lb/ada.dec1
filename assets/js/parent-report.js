/* parent-report.js — a printable progress summary for a grown-up.
 * Reads the same local data the course uses; no network, no tracking.
 */
(function () {
  function read(key, fallback) {
    try {
      return (typeof LunaStore !== 'undefined') ? LunaStore.get(key, fallback) : fallback;
    } catch (err) {
      return fallback;
    }
  }

  function buildReport() {
    const name = read('lunaName', '') || 'Learner';
    const topics = (typeof TOPICS !== 'undefined') ? TOPICS : [];
    const doneIds = (typeof CourseState !== 'undefined')
      ? CourseState.normalizeCompleted(read('lunaDone', []), topics)
      : [];
    const done = new Set(doneIds);
    const known = new Set(topics.map(t => t.id));
    const mistakes = read('lunaMistakes', []);
    const mistakeList = Array.isArray(mistakes)
      ? mistakes.filter(m => m && known.has(m.topic))
      : [];
    const writing = read('lunaWriting', {});
    const writingCount = writing && typeof writing === 'object'
      ? Object.values(writing).filter(v => typeof v === 'string' && v.trim()).length
      : 0;
    const stars = Number(read('lunaStars', 0)) || 0;
    const streak = read('lunaStreak', { count: 0, lastDate: '' }) || {};

    const byModule = new Map();
    topics.forEach(t => {
      if (!byModule.has(t.mod)) byModule.set(t.mod, []);
      byModule.get(t.mod).push(t);
    });

    return {
      name,
      topics,
      done,
      byModule,
      stars,
      streak: Number(streak.count) || 0,
      lastDate: streak.lastDate || '',
      mistakes: mistakeList,
      writingCount,
      topicCount: topics.length,
      doneCount: doneIds.length
    };
  }

  function summarize(report) {
    const pct = report.topicCount ? Math.round(report.doneCount / report.topicCount * 100) : 0;
    return [
      'Luna\'s English Adventure — progress for ' + report.name,
      'Date: ' + new Date().toLocaleDateString(),
      'Topics done: ' + report.doneCount + ' / ' + report.topicCount + ' (' + pct + '%)',
      'Stars: ' + report.stars + '   Streak: ' + report.streak + ' day(s)' + (report.lastDate ? ' (last ' + report.lastDate + ')' : ''),
      'Writing saved: ' + report.writingCount + ' answer(s)',
      'Mistakes to review: ' + report.mistakes.length
    ].join('\n');
  }

  function csv(report) {
    const rows = [['module', 'topic', 'status']];
    report.byModule.forEach(list => {
      list.forEach(t => rows.push([t.mod, t.title, report.done.has(t.id) ? 'done' : 'not done']));
    });
    return rows.map(r => r.map(value => '"' + String(value).replace(/"/g, '""') + '"').join(',')).join('\n');
  }

  function show() {
    const report = buildReport();
    let modal = document.getElementById('parentReportModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.className = 'modal';
      modal.id = 'parentReportModal';
      document.body.appendChild(modal);
    }
    const pct = report.topicCount ? Math.round(report.doneCount / report.topicCount * 100) : 0;
    const modules = [...report.byModule.entries()].map(([mod, list], index) => {
      const moduleDone = list.filter(t => report.done.has(t.id)).length;
      const items = list.map(t => '<li>' + (report.done.has(t.id) ? '✅' : '⬜') + ' ' + t.icon + ' ' + t.title + '</li>').join('');
      return '<h3 style="margin:.8rem 0 .3rem">Module ' + (index + 1) + ' · ' + moduleDone + '/' + list.length + '</h3><ul style="margin:.2rem 0;padding-left:1.2rem;columns:2;-webkit-columns:2">' + items + '</ul>';
    }).join('');

    const mistakes = report.mistakes.length
      ? '<h3 style="margin:.8rem 0 .3rem">Mistakes to review (' + report.mistakes.length + ')</h3><ul style="margin:.2rem 0;padding-left:1.2rem">' +
        report.mistakes.slice(0, 20).map(m => '<li>' + m.topic + ': ' + m.q + ' — chose <b>' + m.chosen + '</b>, answer <b>' + m.answer + '</b></li>').join('') +
        '</ul>'
      : '';

    modal.innerHTML =
      '<div class="card" id="parentReport" style="max-width:720px;text-align:left;max-height:90vh;overflow:auto">' +
      '<h2 style="margin-top:0">📈 Progress report</h2>' +
      '<p class="muted" id="reportSummary" style="white-space:pre-line;margin:.2rem 0 .6rem">' + summarize(report) + '</p>' +
      '<div class="progress-bar-container"><div class="progress-bar" style="width:' + pct + '%"></div><div class="progress-label">' + pct + '%</div></div>' +
      modules +
      mistakes +
      '<div class="row" style="justify-content:center;margin-top:.8rem">' +
      '<button class="btn" id="reportPrint" type="button">🖨 Print / PDF</button>' +
      '<button class="btn ghost" id="reportCsv" type="button">📊 Copy table (CSV)</button>' +
      '<button class="btn ghost" id="reportClose" type="button">Close</button>' +
      '</div></div>';
    modal.classList.add('show');

    modal.querySelector('#reportClose').addEventListener('click', () => modal.classList.remove('show'));
    modal.querySelector('#reportPrint').addEventListener('click', () => window.print());
    modal.querySelector('#reportCsv').addEventListener('click', async event => {
      const button = event.currentTarget;
      const text = csv(report);
      try {
        await navigator.clipboard.writeText(text);
        button.textContent = '✅ Copied!';
      } catch (err) {
        const area = document.createElement('textarea');
        area.value = text;
        document.body.appendChild(area);
        area.select();
        try { document.execCommand('copy'); button.textContent = '✅ Copied!'; } catch (e) { button.textContent = 'Select manually'; }
        area.remove();
      }
      setTimeout(() => { button.textContent = '📊 Copy table (CSV)'; }, 2500);
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    // The existing in-course "Print my report" now shows the grown-up version.
    // app.js sets onclick=printReport, so replace it (not add a second handler).
    const existing = document.getElementById('printReport');
    if (existing) {
      existing.onclick = event => {
        if (event) event.preventDefault();
        if (typeof markDone === 'function') markDone('progress');
        show();
      };
    }
    const button = document.getElementById('parentReportBtn');
    if (button) button.addEventListener('click', show);
  });
})();
