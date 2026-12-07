/* router.js — tiny hash router for the sidebar / map / module views.
 * Classic script (no modules, no build step). Loaded before app.js.
 * Global functions: navigateToModule, navigateToTopic, navigateHome, initRouter.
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
    const topic = (typeof TOPICS !== 'undefined')
      ? TOPICS.find(t => t.id === id) : null;
    if (!topic) return;
    const link = document.createElement('a');
    link.href = '#' + id;
    link.className = 'map-go';
    link.textContent = topic.icon + ' ' + topic.title;
    grid.appendChild(link);
  });
  page.appendChild(grid);
  page.dataset.rendered = '1';
}

function applyRoute() {
  const outline = document.getElementById('outline');
  const content = document.getElementById('content');
  const pages = document.querySelectorAll('.module-page');
  const hash = decodeURIComponent(location.hash.replace(/^#/, '')).trim();

  pages.forEach(page => { page.style.display = 'none'; });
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
  const target = document.getElementById(hash);
  if (target) {
    requestAnimationFrame(() => target.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  } else {
    window.scrollTo(0, 0);
  }
}

function initRouter() {
  window.addEventListener('hashchange', applyRoute);
  applyRoute();
}
