/* profile.js — remembers the learner's name and greets them by it.
 * Classic script; uses LunaStore (with its in-memory fallback).
 */
(function () {
  function getName() {
    return (typeof LunaStore !== 'undefined') ? (LunaStore.get('lunaName', '') || '') : '';
  }

  function setName(name) {
    if (typeof LunaStore !== 'undefined') LunaStore.set('lunaName', name);
  }

  function applyName() {
    const name = getName();
    document.querySelectorAll('[data-learner-name]').forEach(el => {
      el.textContent = name || 'friend';
    });
    const pill = document.getElementById('namePill');
    if (pill) pill.title = name ? 'Change your name' : 'Set your name';
  }

  function openEditor() {
    let wrap = document.getElementById('onboarding');
    if (wrap) {
      wrap.classList.add('show');
      const existing = document.getElementById('onboardingName');
      if (existing) { existing.value = getName(); existing.focus(); }
      return;
    }
    wrap = document.createElement('div');
    wrap.className = 'modal';
    wrap.id = 'onboarding';
    wrap.innerHTML =
      '<div class="card" style="max-width:380px">' +
      '<h2 class="center">👋 Welcome!</h2>' +
      '<p class="center muted">What should Luna call you?</p>' +
      '<input id="onboardingName" class="choice" style="width:100%;text-align:center" ' +
      'maxlength="24" placeholder="Your name" autocomplete="off" aria-label="Your name">' +
      '<div class="row" style="justify-content:center;margin-top:.8rem">' +
      '<button class="btn" id="onboardingSave" type="button">Let\'s go! 🚀</button>' +
      '<button class="btn ghost" id="onboardingSkip" type="button">Skip</button>' +
      '</div></div>';
    document.body.appendChild(wrap);

    const input = wrap.querySelector('#onboardingName');
    input.value = getName();

    function close() { wrap.classList.remove('show'); }
    function save() {
      const value = input.value.trim().slice(0, 24);
      if (value) setName(value);
      applyName();
      close();
    }

    wrap.querySelector('#onboardingSave').addEventListener('click', save);
    wrap.querySelector('#onboardingSkip').addEventListener('click', close);
    input.addEventListener('keydown', event => { if (event.key === 'Enter') save(); });
    wrap.classList.add('show');
    setTimeout(() => input.focus(), 50);
  }

  document.addEventListener('DOMContentLoaded', () => {
    applyName();
    const pill = document.getElementById('namePill');
    if (pill) pill.addEventListener('click', openEditor);
    if (!getName()) setTimeout(openEditor, 600);
  });
})();
