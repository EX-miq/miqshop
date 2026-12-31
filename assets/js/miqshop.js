(() => {
  'use strict';
  const products = JSON.parse(document.getElementById('miq-product-data').textContent);
  const WHATSAPP = '258878372764';
  const CART_KEY = 'miqshop_cart';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const normalise = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const whatsappURL = message => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(message)}`;
  const quoteMessage = product => `Olá MIQSHOP! Gostaria de pedir uma cotação para o produto: ${product.name}.\n${product.description ? 'Especificações: ' + product.description + '\n' : ''}Por favor, informem o preço, a disponibilidade, a garantia e o prazo de entrega. Obrigado/a!`;
  let toastTimer;
  function toast(message) {
    const node = $('#miqToast'); node.textContent = message; node.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { node.hidden = true; }, 3600);
  }
  function stored(key) { try { return localStorage.getItem(key); } catch { return null; } }
  function save(key, value) { try { localStorage.setItem(key, value); return true; } catch { return false; } }
  function getCart() {
    try {
      const raw = JSON.parse(stored(CART_KEY) || '[]');
      if (!Array.isArray(raw)) return [];
      return raw.filter(item => item && typeof item.name === 'string').slice(0, 100).map(item => ({id: String(item.id || item.name), name: item.name.slice(0, 180), quantity: Math.max(1, Math.min(999, Math.floor(Number(item.quantity) || 1))), icon: typeof item.icon === 'string' ? item.icon : ''}));
    } catch { return []; }
  }
  let cart = getCart();
  if (stored(CART_KEY)) save(CART_KEY, JSON.stringify(cart));
  function updateBadge() { $('#cartCount').textContent = String(cart.reduce((sum, item) => sum + item.quantity, 0)); }
  function persistCart() { if (!save(CART_KEY, JSON.stringify(cart))) toast('A lista ficará disponível nesta página. O navegador não permite guardá-la neste dispositivo.'); updateBadge(); }
  function addToQuote(id, name) {
    const product = products.find(item => String(item.id) === String(id));
    const productName = product?.name || String(name || 'Produto');
    const item = cart.find(item => String(item.id) === String(id) && item.name === productName);
    if (item) item.quantity = Math.min(999, item.quantity + 1);
    else if (cart.length < 100) cart.push({id: String(id), name: productName, quantity: 1, icon: ''});
    else { toast('A lista atingiu o limite de produtos. Envie a cotação ou remova um item.'); return; }
    persistCart(); toast('Produto adicionado à lista de cotação.');
    if ($('#cartModal').open) renderCart();
  }
  // Compatibility with previous product pages. Legacy price arguments are deliberately ignored.
  window.addToCartSync = (id, name) => addToQuote(id, name);
  window.addToCart = window.addToCartSync;
  function renderCart() {
    const container = $('#cartItems');
    if (!cart.length) container.innerHTML = '<div class="quote-empty"><i class="fas fa-bag-shopping" aria-hidden="true"></i>A sua lista de cotação está vazia.<br>Adicione produtos pelo botão + do catálogo.</div>';
    else container.innerHTML = cart.map((item, index) => `<div class="quote-item"><div><strong>${escapeHTML(item.name)}</strong><small>Preço e disponibilidade sob consulta</small><br><button class="remove-item" data-remove="${index}">Remover produto</button></div><div class="quantity-controls"><button data-change="${index}" data-delta="-1" aria-label="Diminuir quantidade de ${escapeHTML(item.name)}">−</button><span aria-label="Quantidade">${item.quantity}</span><button data-change="${index}" data-delta="1" aria-label="Aumentar quantidade de ${escapeHTML(item.name)}">+</button></div></div>`).join('');
    $('#sendQuote').disabled = !cart.length;
    $('#quoteSummary').textContent = cart.length ? `${cart.reduce((sum, item) => sum + item.quantity, 0)} unidade(s) na lista. A equipa confirma os preços e os prazos no WhatsApp.` : 'Não é necessário iniciar sessão para pedir uma cotação.';
  }
  const dialogs = $$('dialog');
  const returnFocus = new WeakMap();
  function openDialog(id) {
    const dialog = document.getElementById(id); returnFocus.set(dialog, document.activeElement);
    if (id === 'cartModal') renderCart();
    if (!dialog.open) dialog.showModal();
  }
  dialogs.forEach(dialog => {
    dialog.addEventListener('click', event => { if (event.target === dialog) { const rect = dialog.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close(); } });
    dialog.addEventListener('close', () => returnFocus.get(dialog)?.focus());
  });
  document.addEventListener('click', event => {
    const open = event.target.closest('[data-dialog]'); if (open) { event.preventDefault(); openDialog(open.dataset.dialog); }
    const close = event.target.closest('[data-close]'); if (close) close.closest('dialog').close();
    const add = event.target.closest('[data-add-quote]'); if (add) addToQuote(add.dataset.addQuote);
    const remove = event.target.closest('[data-remove]'); if (remove) { cart.splice(Number(remove.dataset.remove), 1); persistCart(); renderCart(); }
    const change = event.target.closest('[data-change]'); if (change) { const item = cart[Number(change.dataset.change)]; if (item) { item.quantity = Math.max(1, Math.min(999, item.quantity + Number(change.dataset.delta))); persistCart(); renderCart(); } }
  });
  $('#sendQuote').addEventListener('click', () => {
    if (!cart.length) return;
    const message = 'Olá MIQSHOP! Gostaria de receber uma cotação para os seguintes produtos:\n\n' + cart.map((item, index) => `${index + 1}. ${item.name} — Quantidade: ${item.quantity}`).join('\n') + '\n\nPor favor, confirmem os preços, a disponibilidade, a garantia e os prazos de entrega. Obrigado/a!';
    window.open(whatsappURL(message), '_blank', 'noopener,noreferrer');
  });
  window.showCartModal = () => openDialog('cartModal');
  window.openLogin = event => { event?.preventDefault(); openDialog('loginModal'); };
  window.openPolicyModal = () => openDialog('policyModal');
  window.addEventListener('storage', event => { if (event.key === CART_KEY) { cart = getCart(); updateBadge(); if ($('#cartModal').open) renderCart(); } });
  updateBadge();
  // Search works independently of all carousel and modal initialisation.
  const isCatalog = document.body.dataset.page === 'catalog';
  const params = new URLSearchParams(location.search);
  let activeCategory = normalise(params.get('category') || 'all');
  const categoryNames = Object.fromEntries(products.map(product => [product.category, product.categoryLabel]));
  if (!(activeCategory in categoryNames)) activeCategory = 'all';
  let activeQuery = params.get('search') || '';
  const searchInput = $('#productSearch');
  const suggestions = $('#searchSuggestions');
  searchInput.value = activeQuery;
  function matches(product, query) { return normalise(product.name + ' ' + product.description + ' ' + product.categoryLabel).includes(normalise(query)); }
  function applyFilters() {
    if (!isCatalog) return;
    let count = 0;
    $$('.product-card').forEach(card => {
      const product = products.find(product => String(product.id) === card.dataset.productId);
      const visible = product && (activeCategory === 'all' || product.category === activeCategory) && matches(product, activeQuery);
      card.hidden = !visible; if (visible) count++;
    });
    $('#resultCount').textContent = `${count} produto(s)${activeQuery ? ' para “' + activeQuery + '”' : ''}${activeCategory !== 'all' ? ' · ' + categoryNames[activeCategory] : ''}`;
    $('#emptyResults').hidden = count > 0;
    $$('.catalog-filter').forEach(button => { button.classList.toggle('active', button.dataset.category === activeCategory); button.setAttribute('aria-pressed', String(button.dataset.category === activeCategory)); });
  }
  $('.search-form').addEventListener('submit', event => {
    event.preventDefault(); const query = searchInput.value.trim(); suggestions.hidden = true; searchInput.setAttribute('aria-expanded', 'false');
    if (isCatalog) {
      activeQuery = query; applyFilters();
      const url = new URL(location.href); query ? url.searchParams.set('search', query) : url.searchParams.delete('search'); history.replaceState(null, '', url); $('#catalogProducts').scrollIntoView({behavior:'smooth',block:'start'});
    } else location.href = `produtos.html${query ? '?search=' + encodeURIComponent(query) : ''}`;
  });
  searchInput.addEventListener('input', () => {
    const query = searchInput.value.trim();
    if (isCatalog) { activeQuery = query; applyFilters(); }
    if (!query) { suggestions.hidden = true; searchInput.setAttribute('aria-expanded', 'false'); return; }
    const results = products.filter(product => matches(product, query)).slice(0, 5);
    suggestions.innerHTML = results.length ? results.map(product => `<a href="produtos.html?search=${encodeURIComponent(product.name)}#produto-${encodeURIComponent(product.id)}">${escapeHTML(product.name)} <small class="text-muted">· ${escapeHTML(product.categoryLabel)}</small></a>`).join('') : '<a href="index.html#encomendas">Não encontrou? Peça uma encomenda personalizada →</a>';
    suggestions.hidden = false; searchInput.setAttribute('aria-expanded', 'true');
  });
  searchInput.addEventListener('keydown', event => { if (event.key === 'Escape') { suggestions.hidden = true; searchInput.setAttribute('aria-expanded', 'false'); } if (event.key === 'ArrowDown' && !suggestions.hidden) { event.preventDefault(); $('a', suggestions)?.focus(); } });
  document.addEventListener('click', event => { if (!event.target.closest('.header-search')) { suggestions.hidden = true; searchInput.setAttribute('aria-expanded', 'false'); } });
  $$('.catalog-filter').forEach(button => button.addEventListener('click', () => { activeCategory = button.dataset.category; applyFilters(); const url = new URL(location.href); activeCategory === 'all' ? url.searchParams.delete('category') : url.searchParams.set('category', activeCategory); history.replaceState(null, '', url); }));
  $('#clearSearch')?.addEventListener('click', () => { activeQuery = ''; activeCategory = 'all'; searchInput.value = ''; history.replaceState(null, '', location.pathname); applyFilters(); });
  applyFilters();
  $$('.home-filter').forEach(button => button.addEventListener('click', () => { $$('.home-filter').forEach(item => { item.classList.toggle('active', item === button); item.setAttribute('aria-pressed', String(item === button)); }); $$('.product-card').forEach(card => { card.hidden = button.dataset.category !== 'all' && card.dataset.category !== button.dataset.category; }); }));
  $('#procurementForm')?.addEventListener('submit', event => {
    event.preventDefault(); const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const message = 'Olá MIQSHOP! Gostaria de pedir uma cotação para uma encomenda personalizada.\n\n' + 'Produto procurado: ' + String(data.get('product')).trim() + '\nQuantidade: ' + data.get('quantity') + '\nDestino: ' + data.get('destination') + (String(data.get('details')).trim() ? '\nEspecificações ou referência: ' + String(data.get('details')).trim() : '') + '\n\nPodem ajudar a encontrar e fornecer este produto através do vosso procurement especializado? Aguardo a cotação e o prazo de entrega. Obrigado/a!';
    window.open(whatsappURL(message), '_blank', 'noopener,noreferrer');
  });
  const loginMessage = $('#loginMessage');
  const explainLogin = message => { loginMessage.textContent = message; loginMessage.hidden = false; };
  $('#loginForm').addEventListener('submit', event => { event.preventDefault(); if (event.currentTarget.reportValidity()) explainLogin('A autenticação ainda não está ligada a um serviço de contas. Não foram enviados nem guardados os seus dados. Pode pedir a sua cotação diretamente no WhatsApp, sem iniciar sessão.'); });
  $('#googleLogin').addEventListener('click', () => explainLogin('O início de sessão Google necessita de uma integração segura de autenticação. Nesta versão, peça a sua cotação no WhatsApp sem criar conta.'));
  $('#forgotPassword').addEventListener('click', () => explainLogin('Para recuperar o acesso a uma conta existente, contacte a equipa pelo WhatsApp +258 87 837 2764. Esta página não envia mensagens de recuperação.'));
  $('#registerAccount').addEventListener('click', () => explainLogin('O registo de contas ainda não está disponível nesta versão. Para encomendas e cotações, pode falar com a MIQSHOP sem criar conta.'));
  // Theme, persisted safely; no passwords or account data are stored.
  function setTheme(dark) { document.documentElement.classList.toggle('dark', dark); $('#darkModeToggle').setAttribute('aria-label', dark ? 'Ativar modo claro' : 'Ativar modo escuro'); $('#darkModeToggle').setAttribute('aria-pressed', String(dark)); $('#darkModeToggle i').className = dark ? 'fas fa-sun' : 'fas fa-moon'; }
  setTheme(stored('miqshop_theme') === 'dark');
  $('#darkModeToggle').addEventListener('click', () => { const dark = !document.documentElement.classList.contains('dark'); setTheme(dark); save('miqshop_theme', dark ? 'dark' : 'light'); });
  $('#backTop').addEventListener('click', () => window.scrollTo({top:0,behavior:'smooth'}));
  function updateTopButton() { $('#backTop').hidden = window.scrollY < 500; }
  window.addEventListener('scroll', updateTopButton, {passive:true}); updateTopButton();
})();
