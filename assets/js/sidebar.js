/* sidebar.js — builds the module navigation list.
 * Classic script; uses MODULES from app.js at DOMContentLoaded time.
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

  // Mobile menu toggle + backdrop (created once).
  const toggle = document.getElementById('sidebarToggle');
  if (toggle && !toggle.dataset.bound) {
    toggle.dataset.bound = '1';
    // Bind the current tab's menu state (reset after a reload's bfcache restore).
    toggle.addEventListener('click', () => {
      if (sidebar.classList.contains('open')) closeSidebar(); else openSidebar();
    });
    window.addEventListener('pageshow', () => closeSidebar());
    window.addEventListener('hashchange', () => closeSidebar());
    // Leaving the narrow layout (rotate / resize) must not leave the drawer open.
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
  const home = document.createElement('button');
  home.type = 'button';
  home.className = 'sidebar-item';
  home.textContent = '🏠 Home / Map';
  home.addEventListener('click', () => {
    closeSidebar();
    navigateHome();
  });
  sidebar.appendChild(home);

  MODULES.forEach((module, index) => {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'sidebar-item';
    item.textContent = (index + 1) + '. ' + module.title;
    item.dataset.module = 'm' + (index + 1);
    item.addEventListener('click', () => {
      closeSidebar();
      navigateToModule('m' + (index + 1));
    });
    sidebar.appendChild(item);
  });
}
