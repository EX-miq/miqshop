(() => {
  'use strict';
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  let keyboardNavigation = true;
  document.addEventListener('keydown', event => {
    if (['Tab', 'ArrowLeft', 'ArrowRight'].includes(event.key)) keyboardNavigation = true;
  });
  document.addEventListener('pointerdown', () => { keyboardNavigation = false; }, {passive: true});

  document.querySelectorAll('[data-logo-marquee]').forEach(section => {
    const viewport = section.querySelector('.logo-viewport');
    const track = section.querySelector('.logo-track');
    const original = section.querySelector('.logo-set');
    if (!viewport || !track || !original) return;

    const duplicate = original.cloneNode(true);
    duplicate.classList.add('logo-set-clone');
    duplicate.setAttribute('aria-hidden', 'true');
    duplicate.querySelectorAll('[tabindex]').forEach(item => item.setAttribute('tabindex', '-1'));
    duplicate.querySelectorAll('img').forEach(image => image.alt = '');
    track.appendChild(duplicate);

    const note = document.createElement('p');
    note.className = 'motion-note';
    note.id = section.id + '-motion-note';
    note.textContent = 'Movimento reduzido activo no dispositivo. Deslize a faixa para explorar os logótipos.';
    viewport.after(note);
    viewport.setAttribute('aria-describedby', note.id);
    let staticMode = motionPreference.matches;
    let colourTimer;

    function renderState() {
      section.classList.toggle('is-static', staticMode);
      section.dataset.paused = String(staticMode);
      note.hidden = !motionPreference.matches;
    }

    function releaseKeyboard() {
      section.dataset.keyboardFocus = 'false';
      staticMode = motionPreference.matches;
      if (!staticMode) viewport.scrollLeft = 0;
      renderState();
    }

    // Safari can keep :hover and focus after a tap. Neither is a pause reason on touch.
    viewport.addEventListener('pointerdown', event => {
      keyboardNavigation = false;
      releaseKeyboard();
      if (event.pointerType !== 'mouse') {
        section.dataset.touching = 'true';
        clearTimeout(colourTimer);
        section.querySelectorAll('.is-touched').forEach(item => item.classList.remove('is-touched'));
        event.target.closest('.logo-item')?.classList.add('is-touched');
      }
    }, {passive: true});

    function endTouch() {
      section.dataset.touching = 'false';
      clearTimeout(colourTimer);
      colourTimer = setTimeout(() => {
        section.querySelectorAll('.is-touched').forEach(item => item.classList.remove('is-touched'));
      }, 1000);
    }
    window.addEventListener('pointerup', endTouch, {passive: true});
    window.addEventListener('pointercancel', endTouch, {passive: true});

    viewport.addEventListener('focusin', event => {
      if (!keyboardNavigation) return;
      section.dataset.keyboardFocus = 'true';
      const item = event.target.closest('.logo-item');
      if (!item || !original.contains(item)) return;
      const bounds = item.getBoundingClientRect();
      const visible = viewport.getBoundingClientRect();
      if (bounds.left < visible.left || bounds.right > visible.right) {
        staticMode = true;
        renderState();
        const restored = item.getBoundingClientRect();
        viewport.scrollLeft += restored.left - visible.left - (viewport.clientWidth - item.offsetWidth) / 2;
      }
    });
    viewport.addEventListener('focusout', event => {
      if (!viewport.contains(event.relatedTarget)) releaseKeyboard();
    });

    function restore() {
      section.dataset.touching = 'false';
      section.dataset.suspended = String(document.hidden);
      if (!keyboardNavigation || !viewport.contains(document.activeElement)) releaseKeyboard();
    }
    document.addEventListener('visibilitychange', restore);
    window.addEventListener('pageshow', restore);
    window.addEventListener('blur', endTouch);

    function preferenceChanged(event) {
      staticMode = event.matches;
      viewport.scrollLeft = 0;
      renderState();
    }
    if (motionPreference.addEventListener) motionPreference.addEventListener('change', preferenceChanged);
    else motionPreference.addListener(preferenceChanged);
    renderState();
    restore();
  });
})();
