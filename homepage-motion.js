/* Outfit Reload 3.0 — cinematic homepage motion system
   Homepage only. Respects reduced-motion preferences and leaves checkout logic untouched. */
(() => {
  const body = document.body;
  if (!body || !body.classList.contains('homepage-redesign')) return;
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) return;

  const revealSelector = [
    '.trust-strip',
    '#sale .section-heading', '#sale .product-card', '#sale .homepage-flash-section',
    '#new .section-heading', '#new .product-card',
    '#best-sellers .section-heading', '#best-sellers .product-card',
    '#featured-collection .section-heading', '#featured-collection .product-card',
    '.customer-reviews .section-heading', '.customer-reviews .review-card',
    '.newsletter > *',
    '#shop-categories .section-heading',
    '.homepage-trust > *', '.trust-section > *'
  ].join(',');

  let order = 0;
  const observed = new WeakSet();
  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('or-vibe-visible');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.13, rootMargin: '0px 0px -7% 0px' });

  function prepare(node) {
    if (!node || node.nodeType !== 1) return;
    const candidates = [];
    if (node.matches && node.matches(revealSelector)) candidates.push(node);
    if (node.querySelectorAll) candidates.push(...node.querySelectorAll(revealSelector));
    candidates.forEach(el => {
      if (observed.has(el)) return;
      // Never animate checkout UI, overlays, or the purchase notification bar.
      if (el.closest('.checkout-backdrop, .checkout-wizard, .modal, .purchase-notification, #purchaseNotification')) return;
      observed.add(el);
      el.style.setProperty('--or-vibe-order', String(order++ % 8));
      el.classList.add('or-vibe-reveal');
      // Never re-hide something that has already reached the initial viewport.
      const bounds=el.getBoundingClientRect();
      if(bounds.bottom>0&&bounds.top<window.innerHeight)el.classList.add('or-vibe-visible');
      else io.observe(el);
    });
  }

  prepare(document.body);
  // Cards gently move only while they are in/near the viewport, then settle when scrolled away.
  const cardMotionObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      const card = entry.target;
      if (entry.isIntersecting) {
        const siblings = card.parentElement ? [...card.parentElement.children] : [];
        card.style.setProperty('--or-float-delay', `${(Math.max(0, siblings.indexOf(card)) % 4) * -420}ms`);
        card.classList.add('or-card-alive');
      } else {
        card.classList.remove('or-card-alive');
      }
    });
  }, { threshold: 0.08, rootMargin: '70px 0px 70px 0px' });
  const watchedCards = new WeakSet();
  function prepareMovingCards(node) {
    if (!node || node.nodeType !== 1) return;
    const cards = [];
    if (node.matches && node.matches('.homepage-dynamic-section .product-card, #new .product-card')) cards.push(node);
    if (node.querySelectorAll) cards.push(...node.querySelectorAll('.homepage-dynamic-section .product-card, #new .product-card'));
    cards.forEach(card => { if (!watchedCards.has(card)) { watchedCards.add(card); cardMotionObserver.observe(card); } });
  }
  prepareMovingCards(document.body);

  // Enable the hidden/reveal state only after the first batch is safely registered.
  body.classList.add('or-vibe-ready');

  // Product cards are rendered asynchronously from Supabase; observe them as they arrive.
  const mutations = new MutationObserver(records => {
    records.forEach(record => record.addedNodes.forEach(node => { prepare(node); prepareMovingCards(node); }));
  });
  mutations.observe(body, { childList: true, subtree: true });
  window.setTimeout(() => mutations.disconnect(), 45000);

  // Slim scroll progress indicator.
  const progress = document.createElement('div');
  progress.className = 'or-scroll-progress';
  progress.setAttribute('aria-hidden', 'true');
  body.appendChild(progress);
  let ticking = false;
  const updateProgress = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const value = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    progress.style.transform = `scaleX(${value})`;
    ticking = false;
  };
  window.addEventListener('scroll', () => {
    if (!ticking) { window.requestAnimationFrame(updateProgress); ticking = true; }
  }, { passive: true });
  updateProgress();

  // Cart count changes get a short, noticeable bounce without replacing cart handlers.
  const count = document.getElementById('bagCount');
  const bag = document.getElementById('bagButton');
  const mobileCart = document.getElementById('mobileCartButton');
  if (count && window.MutationObserver) {
    let previous = count.textContent;
    new MutationObserver(() => {
      const next = count.textContent;
      if (next !== previous) {
        previous = next;
        [bag, mobileCart].filter(Boolean).forEach(el => {
          el.classList.remove('or-cart-bounce');
          void el.offsetWidth;
          el.classList.add('or-cart-bounce');
          window.setTimeout(() => el.classList.remove('or-cart-bounce'), 750);
        });
      }
    }).observe(count, { childList: true, characterData: true, subtree: true });
  }

  // Small tap ripple on primary shopping actions; original click listeners remain untouched.
  body.addEventListener('click', event => {
    const button = event.target.closest('.btn, .category-card, .wishlist-toggle, .mobile-nav-item');
    if (!button || button.closest('.checkout-backdrop, .checkout-wizard')) return;
    button.classList.remove('or-tap-pop');
    void button.offsetWidth;
    button.classList.add('or-tap-pop');
    window.setTimeout(() => button.classList.remove('or-tap-pop'), 420);
  }, { passive: true });
})();
