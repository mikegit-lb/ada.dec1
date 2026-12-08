/* sidebar.js — module navigation, one screen at a time.
 * Classic script; uses MODULES from app.js at DOMContentLoaded time.
 * Entries are real links so the browser back button works.
 */

function openSidebar() {
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebarBackdrop');
  const toggle = document.getElementById('sidebarToggle');
  if (sidebar) sidebar.classList.add('open');
  if (backdrop) backdrop.classList.add('show');
  if (toggle) toggle.setAttribute('aria-expanded', 'true');
}

function closeSidebar() {
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebarBackdrop');
  const toggle = document.getElementById('sidebarToggle');
  if (sidebar) sidebar.classList.remove('open');
  if (backdrop) backdrop.classList.remove('show');
  if (toggle) toggle.setAttribute('aria-expanded', 'false');
}

function renderSidebar() {
  const sidebar = document.getElementById('sidebar');
  if (!sidebar || typeof MODULES === 'undefined') return;

  const toggle = document.getElementById('sidebarToggle');
  if (toggle && !toggle.dataset.bound) {
    toggle.dataset.bound = '1';
    toggle.addEventListener('click', () => {
      if (sidebar.classList.contains('open')) closeSidebar(); else openSidebar();
    });
    window.addEventListener('pageshow', () => closeSidebar());
    window.addEventListener('hashchange', () => closeSidebar());
    window.addEventListener('resize', () => { if (window.innerWidth > 900) closeSidebar(); });
  }
  let backdrop = document.getElementById('sidebarBackdrop');
  if (!backdrop) {
    backdrop = document.createElement('div');
    backdrop.id = 'sidebarBackdrop';
    backdrop.className = 'sidebar-backdrop';
    backdrop.addEventListener('click', closeSidebar);
    document.body.appendChild(backdrop);
  }

  sidebar.innerHTML = '';
  const home = document.createElement('a');
  home.href = '#';
  home.className = 'sidebar-item';
  home.textContent = '🏠 Home / Map';
  home.addEventListener('click', closeSidebar);
  sidebar.appendChild(home);

  MODULES.forEach((module, index) => {
    const item = document.createElement('a');
    item.href = '#m' + (index + 1);
    item.className = 'sidebar-item';
    item.textContent = (index + 1) + '. ' + module.title;
    item.dataset.module = 'm' + (index + 1);
    item.addEventListener('click', closeSidebar);
    sidebar.appendChild(item);
  });
}
