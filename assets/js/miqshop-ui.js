(() => {
  'use strict';
  const root = document.documentElement;
  const chrome = document.querySelector('.site-chrome');
  const dialogs = [...document.querySelectorAll('dialog')];
  let locked = false;
  let savedScroll = 0;
  let previousBodyStyle;

  function updateViewport() {
    const viewport = window.visualViewport;
    root.style.setProperty('--visual-height', `${Math.round(viewport?.height || window.innerHeight)}px`);
    root.style.setProperty('--visual-offset', `${Math.round(viewport?.offsetTop || 0)}px`);
    if (chrome) root.style.setProperty('--header-height', `${Math.ceil(chrome.getBoundingClientRect().height)}px`);
  }
  if (window.ResizeObserver && chrome) new ResizeObserver(updateViewport).observe(chrome);
  window.addEventListener('resize', updateViewport, {passive: true});
  window.addEventListener('orientationchange', updateViewport, {passive: true});
  window.visualViewport?.addEventListener('resize', updateViewport, {passive: true});
  window.visualViewport?.addEventListener('scroll', updateViewport, {passive: true});
  window.addEventListener('pageshow', updateViewport);
  updateViewport();

  function syncDialogScroll() {
    const open = dialogs.some(dialog => dialog.open);
    if (open === locked) return;
    locked = open;
    document.body.classList.toggle('has-open-dialog', open);
    if (open) {
      savedScroll = window.scrollY;
      previousBodyStyle = {
        position: document.body.style.position,
        top: document.body.style.top,
        left: document.body.style.left,
        right: document.body.style.right,
        width: document.body.style.width,
      };
      Object.assign(document.body.style, {position: 'fixed', top: `-${savedScroll}px`, left: '0', right: '0', width: '100%'});
    } else {
      Object.assign(document.body.style, previousBodyStyle);
      const previous = root.style.scrollBehavior;
      root.style.scrollBehavior = 'auto';
      window.scrollTo(0, savedScroll);
      root.style.scrollBehavior = previous;
    }
  }
  const observer = new MutationObserver(syncDialogScroll);
  dialogs.forEach(dialog => {
    observer.observe(dialog, {attributes: true, attributeFilter: ['open']});
    dialog.addEventListener('close', syncDialogScroll);
  });
})();
