(() => {
  'use strict';
  const root = document.documentElement;
  const chrome = document.querySelector('.site-chrome');
  const menu = document.getElementById('mobileMenu');
  const toggle = document.getElementById('mobileMenuToggle');
  const searchToggle = document.getElementById('mobileSearchToggle');
  const search = document.getElementById('productSearch');
  const searchArea = chrome?.querySelector('.header-search');
  const theme = document.getElementById('darkModeToggle');
  const mobile = window.matchMedia('(max-width: 800px)');
  if (!chrome || !menu || !toggle || !search) return;
  let scrollFrame = 0;
  let focusFrame = 0;

  function updateExpandedHeight() {
    if (!chrome.classList.contains('is-compact')) {
      root.style.setProperty('--header-expanded-height', `${Math.ceil(chrome.getBoundingClientRect().height)}px`);
    }
  }

  function updateCompact() {
    scrollFrame = 0;
    // Fixing the body for any dialog can report scrollY=0 on Safari.
    if (document.querySelector('dialog[open]')) return;
    const y = Math.max(0, window.scrollY);
    const compact = chrome.classList.contains('is-compact');
    if (!compact && y > 140) {
      updateExpandedHeight();
      chrome.classList.add('is-compact');
    } else if (compact && y < 24) {
      chrome.classList.remove('is-compact');
      updateExpandedHeight();
    }
  }
  function requestCompact() {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(updateCompact);
  }
  window.addEventListener('scroll', requestCompact, {passive: true});
  window.addEventListener('pageshow', () => { updateExpandedHeight(); requestCompact(); });
  window.addEventListener('resize', () => { updateExpandedHeight(); requestCompact(); }, {passive: true});
  if (window.ResizeObserver) new ResizeObserver(updateExpandedHeight).observe(chrome);

  function updateTheme() {
    const dark = root.classList.contains('dark');
    const control = menu.querySelector('[data-menu-theme]');
    if (!control) return;
    control.setAttribute('aria-pressed', String(dark));
    control.querySelector('i').className = `fas fa-${dark ? 'sun' : 'moon'}`;
    control.querySelector('span').textContent = dark ? 'Modo claro' : 'Modo escuro';
  }

  function closeMenu(restoreFocus = true) {
    if (!menu.open) return;
    menu.close();
    toggle.setAttribute('aria-expanded', 'false');
    if (restoreFocus && mobile.matches) toggle.focus({preventScroll: true});
  }
  toggle.addEventListener('click', () => {
    if (!mobile.matches) return;
    if (menu.open) return closeMenu();
    updateTheme();
    menu.showModal();
    toggle.setAttribute('aria-expanded', 'true');
    menu.querySelector('[data-menu-close]').focus({preventScroll: true});
  });
  menu.querySelector('[data-menu-close]').addEventListener('click', () => closeMenu());
  menu.addEventListener('cancel', event => { event.preventDefault(); closeMenu(); });
  menu.addEventListener('close', () => {
    toggle.setAttribute('aria-expanded', 'false');
  });
  let backdropPress = false;
  function outsideMenu(event) {
    const box = menu.getBoundingClientRect();
    return event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom;
  }
  menu.addEventListener('pointerdown', event => { backdropPress = event.target === menu && outsideMenu(event); });
  menu.addEventListener('click', event => {
    if (backdropPress && event.target === menu && outsideMenu(event)) closeMenu();
    backdropPress = false;
    if (event.target.closest('a')) closeMenu(false);
  });
  menu.querySelector('[data-menu-theme]').addEventListener('click', () => {
    theme?.click();
    updateTheme();
  });

  function setSearchOpen(open, focus = false) {
    chrome.classList.toggle('is-search-open', open);
    searchToggle?.setAttribute('aria-expanded', String(open));
    searchToggle?.setAttribute('aria-label', open ? 'Fechar pesquisa' : 'Abrir pesquisa');
    if (open && focus) {
      cancelAnimationFrame(focusFrame);
      focusFrame = requestAnimationFrame(() => search.focus({preventScroll: true}));
    }
  }
  searchToggle?.addEventListener('click', () => {
    const open = !chrome.classList.contains('is-search-open');
    if (!open) search.blur();
    setSearchOpen(open, open);
  });
  searchArea?.addEventListener('focusin', () => {
    if (mobile.matches && chrome.classList.contains('is-compact')) setSearchOpen(true);
  });
  searchArea?.addEventListener('focusout', () => {
    requestAnimationFrame(() => {
      if (!searchArea.contains(document.activeElement) && document.activeElement !== searchToggle) setSearchOpen(false);
    });
  });
  search.addEventListener('keydown', event => {
    if (event.key === 'Escape' && mobile.matches && chrome.classList.contains('is-compact')) {
      search.blur();
      setSearchOpen(false);
      searchToggle?.focus({preventScroll: true});
    }
  });
  function breakpointChanged() {
    if (!mobile.matches) closeMenu(false);
    setSearchOpen(false);
    updateExpandedHeight();
    requestCompact();
  }
  if (mobile.addEventListener) mobile.addEventListener('change', breakpointChanged);
  else mobile.addListener(breakpointChanged);
  updateTheme();
  updateExpandedHeight();
  requestCompact();
})();
