/* map-view.js — renders the module → topic map into #outline.
 * Classic script; uses TOPICS / MODULES / CourseState from the other scripts.
 */

function getDoneSet() {
  let saved = [];
  try {
    const raw = (typeof LunaStore !== 'undefined') ? LunaStore.get('lunaDone', []) : [];
    saved = Array.isArray(raw) ? raw : [];
  } catch (err) {
    saved = [];
  }
  if (typeof CourseState !== 'undefined') {
    saved = CourseState.normalizeCompleted(saved, TOPICS);
  }
  return new Set(saved);
}

function renderMap() {
  const container = document.getElementById('outline');
  if (!container || typeof MODULES === 'undefined') return;

  container.innerHTML = '';
  const done = getDoneSet();

  const progressWrap = document.createElement('div');
  progressWrap.className = 'progress-bar-container';
  const bar = document.createElement('div');
  bar.className = 'progress-bar';
  const label = document.createElement('div');
  label.className = 'progress-label';
  progressWrap.appendChild(bar);
  progressWrap.appendChild(label);
  container.appendChild(progressWrap);

  MODULES.forEach((module, index) => {
    const moduleDiv = document.createElement('div');
    moduleDiv.className = 'module-grid';
    moduleDiv.dataset.moduleId = 'm' + (index + 1);

    const header = document.createElement('h3');
    const open = document.createElement('button');
    open.type = 'button';
    open.className = 'btn small ghost module-open';
    open.textContent = 'Open module ▶';
    open.addEventListener('click', () => navigateToModule('m' + (index + 1)));
    header.textContent = module.no + ' · ' + module.title + '  ';
    header.appendChild(open);
    moduleDiv.appendChild(header);

    module.ids.forEach(topicId => {
      const topic = TOPICS.find(t => t.id === topicId);
      if (!topic) return;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'topic-card';
      card.dataset.topicId = topic.id;

      const icon = document.createElement('span');
      icon.className = 'topic-icon';
      icon.textContent = topic.icon;
      card.appendChild(icon);

      const title = document.createElement('span');
      title.textContent = ' ' + topic.title;
      card.appendChild(title);

      const status = document.createElement('span');
      status.className = 'status-badge ' + (done.has(topic.id) ? 'done' : 'todo');
      status.textContent = done.has(topic.id) ? '✔️ Done' : '⏳ Start';
      card.appendChild(status);

      card.addEventListener('click', () => navigateToTopic(topic.id));
      moduleDiv.appendChild(card);
    });
    container.appendChild(moduleDiv);
  });

  const completed = TOPICS.filter(t => done.has(t.id)).length;
  const percent = TOPICS.length ? Math.round((completed / TOPICS.length) * 100) : 0;
  bar.style.width = percent + '%';
  label.textContent = completed + '/' + TOPICS.length + ' topics completed (' + percent + '%)';
}
