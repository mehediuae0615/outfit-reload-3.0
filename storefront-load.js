/* Public first-paint guard. No cached CMS values are displayed before today's settings arrive. */
(() => {
  'use strict';
  const root = document.documentElement;
  const script = document.currentScript;
  const page = (location.pathname.split('/').pop() || 'index.html').replace(/\.html?$/, '');
  const needsCMS = script?.hasAttribute('data-cms');
  root.setAttribute('data-or-brand-pending', '');
  if (needsCMS) root.setAttribute('data-or-cms-pending', '');

  let expired = false, settingsPromise;
  const pendingScripts = new Map();
  const release = name => root.removeAttribute('data-or-' + name + '-pending');

  function loadScript(src) {
    if (!pendingScripts.has(src)) pendingScripts.set(src, new Promise((resolve, reject) => {
      const el = document.createElement('script');
      el.src = src; el.async = true;
      el.onload = resolve;
      el.onerror = () => reject(new Error('Could not load ' + src));
      document.head.appendChild(el);
    }));
    return pendingScripts.get(src);
  }

  async function fetchSettings() {
    if (expired) throw new Error('Display settings timed out');
    if (!window.supabase || !window.SUPABASE_URL || !window.SUPABASE_ANON_KEY) {
      await Promise.all([
        window.supabase ? Promise.resolve() : loadScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2'),
        window.SUPABASE_URL && window.SUPABASE_ANON_KEY ? Promise.resolve() : loadScript('config.js?v=20261225-display')
      ]);
    }
    if (expired) throw new Error('Display settings timed out');
    const client = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);
    const keys = ['site_branding', 'announcement', 'announcement_enabled'];
    if (page === 'index') keys.push('homepage_slides', 'homepage_slider_options', 'homepage_categories');
    if (needsCMS) keys.push('cms_global', 'cms_page_' + page);
    if (script?.hasAttribute('data-ads')) keys.push('advertising_v1');
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    let query = client.from('store_settings').select('key,value').in('key', keys);
    if (controller && typeof query.abortSignal === 'function') query = query.abortSignal(controller.signal);
    const abortTimer = setTimeout(() => controller?.abort(), 7500);
    try {
      const {data, error} = await query;
      if (error) throw error;
      if (expired) throw new Error('Display settings timed out');
      return Object.fromEntries((data || []).map(row => [row.key, row.value]));
    } finally { clearTimeout(abortTimer); }
  }

  const get = () => {
    if (!settingsPromise) {
      let timer;
      settingsPromise = Promise.race([
        fetchSettings(),
        new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Display settings timed out')), 8500); })
      ]).finally(() => clearTimeout(timer));
      // The promise is shared by the hero, CMS, brand and announcement. No cross-page cache.
      settingsPromise.catch(() => {});
    }
    return settingsPromise;
  };
  window.ORStoreDisplay = {get, release};

  function clearAnnouncement(el) {
    el.hidden = true;
    el.removeAttribute('data-or-announcement-pending');
    el.removeAttribute('aria-busy');
  }
  async function announcement() {
    const bars = [...document.querySelectorAll('[data-or-announcement-pending]')];
    if (!bars.length) return;
    try {
      const settings = await get();
      const value = String(settings.announcement ?? '').trim();
      bars.forEach(el => {
        if (!value || settings.announcement_enabled === 'false') { clearAnnouncement(el); return; }
        const span = el.querySelector('#announcementText') || document.createElement('span');
        span.classList.add('announcement-marquee-text');
        span.textContent = value;
        el.replaceChildren(span);
        el.hidden = false;
        el.removeAttribute('data-or-announcement-pending');
        el.removeAttribute('aria-busy');
      });
    } catch (error) {
      bars.forEach(clearAnnouncement);
      console.warn('Announcement unavailable:', error?.message || error);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', announcement, {once: true});
  else announcement();

  // Independent watchdog: if a CDN script fails or stalls, don't leave the page masked forever.
  setTimeout(() => {
    expired = true;
    release('brand');
    release('cms');
    document.querySelectorAll('[data-or-announcement-pending]').forEach(clearAnnouncement);
    document.querySelectorAll('[data-or-hero-state="loading"]').forEach(el => {
      el.dataset.orHeroState = 'fallback'; el.removeAttribute('aria-busy');
    });
    document.querySelectorAll('[data-or-categories-state="loading"]').forEach(el => {
      el.dataset.orCategoriesState = 'fallback'; el.removeAttribute('aria-busy');
    });
  }, 14000);
})();
