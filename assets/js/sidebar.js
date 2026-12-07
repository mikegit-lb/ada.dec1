/* sidebar.js — builds the module navigation list.
 * Classic script; uses MODULES from app.js at DOMContentLoaded time.
 */

function renderSidebar() {
  const sidebar = document.getElementById('sidebar');
  if (!sidebar || typeof MODULES === 'undefined') return;

  sidebar.innerHTML = '';
  const home = document.createElement('button');
  home.type = 'button';
  home.className = 'sidebar-item';
  home.textContent = '🏠 Home / Map';
  home.addEventListener('click', navigateHome);
  sidebar.appendChild(home);

  MODULES.forEach((module, index) => {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'sidebar-item';
    item.textContent = (index + 1) + '. ' + module.title;
    item.dataset.module = 'm' + (index + 1);
    item.addEventListener('click', () => navigateToModule('m' + (index + 1)));
    sidebar.appendChild(item);
  });
}
