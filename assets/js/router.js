/* router.js — hash router with one screen at a time (no long page scroll).
 * Views: #  → course map, #m1..#m7 → module page, #<topic> → single topic.
 * Classic script (no modules, no build step). Loaded before app.js.
 */

function navigateToModule(moduleId) {
  const id = String(moduleId).trim();
  location.hash = id.charAt(0).toLowerCase() === 'm' ? id : 'm' + id;
}

function navigateToTopic(topicId) {
  location.hash = String(topicId).trim();
}

function navigateHome() {
  if (location.hash) location.hash = '';
  else applyRoute();
}

function renderModulePage(page, moduleId) {
  if (!page || page.dataset.rendered === '1') return;
  const index = Number(String(moduleId).replace(/^m/i, '')) - 1;
  const module = (typeof MODULES !== 'undefined' && MODULES[index]) || null;
  if (!module) return;
  page.innerHTML = '';
  const heading = document.createElement('h2');
  heading.textContent = module.no + ' · ' + module.title;
  page.appendChild(heading);
  const sub = document.createElement('p');
  sub.className = 'muted';
  sub.textContent = module.ids.length + ' topics — pick one to start 🚀';
  page.appendChild(sub);
  const grid = document.createElement('div');
  grid.className = 'map-grid';
  module.ids.forEach(id => {
    const topic = (typeof TOPICS !== 'undefined') ? TOPICS.find(t => t.id === id) : null;
    if (!topic) return;
    const done = (typeof isTopicDone === 'function') && isTopicDone(topic.id);
    const link = document.createElement('a');
    link.href = '#' + id;
    link.className = 'map-go' + (done ? ' done' : '');
    link.textContent = (done ? '✅ ' : '') + topic.icon + ' ' + topic.title;
    grid.appendChild(link);
  });
  page.appendChild(grid);
  page.dataset.rendered = '1';
}

function isTopicDone(id) {
  try {
    const saved = (typeof LunaStore !== 'undefined') ? LunaStore.get('lunaDone', []) : [];
    return (typeof CourseState !== 'undefined')
      ? CourseState.normalizeCompleted(saved, TOPICS).includes(id)
      : false;
  } catch (err) {
    return false;
  }
}

function _contentSections() {
  const content = document.getElementById('content');
  if (!content) return [];
  return [...content.querySelectorAll(':scope > section')];
}

function _clearActive() {
  _contentSections().forEach(section => section.classList.remove('is-active'));
  document.querySelectorAll('#content > .module-head').forEach(head => { head.style.display = 'none'; });
}

function _showSection(id) {
  const section = document.getElementById(id);
  if (!section) return null;
  _clearActive();
  section.classList.add('is-active');
  return section;
}

function _topicNav(id) {
  const nav = document.getElementById('topicNav');
  if (!nav) return;
  const topics = (typeof TOPICS !== 'undefined') ? TOPICS : [];
  const index = topics.findIndex(t => t.id === id);
  if (index < 0) { nav.hidden = true; return; }
  nav.hidden = false;
  const prev = topics[index - 1];
  const next = topics[index + 1];
  const topic = topics[index];
  nav.innerHTML = '';
  const info = document.createElement('span');
  info.className = 'topic-nav-info';
  info.textContent = 'Topic ' + (index + 1) + ' of ' + topics.length;
  const back = document.createElement('a');
  back.href = '#m' + topic.mod;
  back.className = 'btn small ghost';
  back.textContent = '🗂 Module';
  const prevLink = document.createElement(prev ? 'a' : 'span');
  prevLink.className = 'btn small ghost' + (prev ? '' : ' disabled');
  if (prev) prevLink.href = '#' + prev.id;
  prevLink.textContent = '← ' + (prev ? prev.title : 'Start');
  const nextLink = document.createElement(next ? 'a' : 'span');
  nextLink.className = 'btn small' + (next ? '' : ' disabled');
  if (next) nextLink.href = '#' + next.id;
  nextLink.textContent = (next ? next.title : 'Finish') + ' →';
  nav.append(info, back, prevLink, nextLink);
  // Move the single stepper to the end of the active section.
  const section = document.getElementById(id);
  if (section) section.appendChild(nav);
}

function applyRoute() {
  const outline = document.getElementById('outline');
  const content = document.getElementById('content');
  const pages = document.querySelectorAll('.module-page');
  const nav = document.getElementById('topicNav');
  const hash = decodeURIComponent(location.hash.replace(/^#/, '')).trim();

  pages.forEach(page => { page.style.display = 'none'; });
  if (nav) nav.hidden = true;
  if (!outline || !content) return;

  if (!hash) {
    outline.style.display = 'block';
    content.style.display = 'none';
    if (typeof renderMap === 'function') renderMap();
    window.scrollTo(0, 0);
    return;
  }

  outline.style.display = 'none';
  const page = document.getElementById('module-' + hash);
  if (page) {
    content.style.display = 'none';
    page.style.display = 'block';
    renderModulePage(page, hash);
    window.scrollTo(0, 0);
    return;
  }

  content.style.display = 'block';
  const section = _showSection(hash);
  if (section) {
    _topicNav(hash);
    window.scrollTo(0, 0);
  } else {
    if (typeof renderMap === 'function') renderMap();
    outline.style.display = 'block';
    content.style.display = 'none';
    window.scrollTo(0, 0);
  }
}

function initRouter() {
  window.addEventListener('hashchange', applyRoute);
  applyRoute();
}
