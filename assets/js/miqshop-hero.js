(() => {
  'use strict';
  const carousel = document.getElementById('heroCarousel');
  if (!carousel) return;
  const slides = [...carousel.querySelectorAll('.hero-slide')];
  const tabs = [...carousel.querySelectorAll('[data-slide]')];
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  let current = 0;
  let timer;
  let swipe;
  const note = document.createElement('p');
  note.className = 'motion-note hero-motion-note';
  note.id = 'heroMotionNote';
  note.textContent = 'Movimento reduzido activo no dispositivo. Escolha um produto pelos nomes abaixo das fotografias.';
  (carousel.closest('.hero-layout') || carousel).after(note);

  function selectSlide(index) {
    current = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => { slide.hidden = i !== current; });
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === current));
      tab.tabIndex = i === current ? 0 : -1;
    });
    carousel.dataset.currentSlide = String(current);
    const activeTab = tabs[current];
    const tablist = activeTab.closest('[role="tablist"]');
    if (tablist) {
      const tabBounds = activeTab.getBoundingClientRect();
      const listBounds = tablist.getBoundingClientRect();
      if (tabBounds.left < listBounds.left || tabBounds.right > listBounds.right) {
        tablist.scrollLeft += tabBounds.left - listBounds.left - (tablist.clientWidth - activeTab.offsetWidth) / 2;
      }
    }
    // Preload the next real product photograph without changing its composition.
    const nextImage = slides[(current + 1) % slides.length].querySelector('img');
    if (nextImage) nextImage.loading = 'eager';
  }
  function schedule() {
    clearTimeout(timer);
    const paused = preference.matches;
    carousel.dataset.paused = String(paused);
    note.hidden = !paused;
    if (!paused && !document.hidden) {
      timer = setTimeout(() => { selectSlide(current + 1); schedule(); }, 8000);
    }
  }
  tabs.forEach((tab, index) => tab.addEventListener('click', () => { selectSlide(index); schedule(); }));
  carousel.addEventListener('keydown', event => {
    if (!event.target.closest('[role="tablist"]')) return;
    const target = event.key === 'Home' ? 0 : event.key === 'End' ? slides.length - 1 :
      event.key === 'ArrowRight' ? current + 1 : event.key === 'ArrowLeft' ? current - 1 : null;
    if (target === null) return;
    event.preventDefault();
    selectSlide(target);
    tabs[current].focus();
    schedule();
  });
  carousel.addEventListener('pointerdown', event => {
    if (event.pointerType === 'mouse' || event.target.closest('a, button, input')) return;
    swipe = {id: event.pointerId, x: event.clientX, y: event.clientY};
  }, {passive: true});
  window.addEventListener('pointerup', event => {
    if (!swipe || swipe.id !== event.pointerId) return;
    const dx = event.clientX - swipe.x;
    const dy = event.clientY - swipe.y;
    swipe = null;
    if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy) * 1.35) {
      selectSlide(current + (dx < 0 ? 1 : -1));
      schedule();
    }
  }, {passive: true});
  window.addEventListener('pointercancel', () => { swipe = null; }, {passive: true});
  document.addEventListener('visibilitychange', schedule);
  window.addEventListener('pagehide', () => { clearTimeout(timer); swipe = null; });
  window.addEventListener('pageshow', schedule);
  if (preference.addEventListener) preference.addEventListener('change', schedule);
  else preference.addListener(schedule);
  selectSlide(0);
  schedule();
})();
