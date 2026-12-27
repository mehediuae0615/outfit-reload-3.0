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
    const keys = ['site_branding', 'announcement', 'announcement_enabled', 'phone_media_routing_v1'];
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

  // Verified public catalog images only; originals remain the default and the fallback.
  (() => {
    const FIXED='https://outfit-reload-media.myg4183.workers.dev';
    const CLOUD='https://hhvpajotquhhatrraamx.supabase.co/storage/v1/object/public/product-images/';
    const SEL='.product-photo img, #productGallery img, #detailImage, .detail-thumb img, .related-photo img';
    const states=new WeakMap(), routes=new Map();
    let active=false;
    function pathFor(raw) {
      if(typeof raw!=='string'||!raw.startsWith(CLOUD))return '';
      const rel=raw.slice(CLOUD.length);
      if(!/^[A-Za-z0-9_/-]+\.(?:webp|jpg|jpeg|png|avif|gif)$/i.test(rel)||rel.split('/').some(p=>!p||p.startsWith('.')))return '';
      return FIXED+'/media/catalog/'+rel;
    }
    const clear=(img,state)=>{if(state?.timer)clearTimeout(state.timer);if(state)state.timer=null;visibility?.unobserve(img);};
    function fallback(img,state) {
      if(states.get(img)!==state||img.getAttribute('src')!==state.phone)return;
      clear(img,state);state.failed=true;img.setAttribute('data-or-media-source','cloud-fallback');img.src=state.original;
    }
    function startTimeout(img,state) {
      if(!state||state.failed||state.timer||img.getAttribute('src')!==state.phone)return;
      if(img.complete&&img.naturalWidth>0){clear(img,state);return;}
      state.timer=setTimeout(()=>{if(!img.complete||!img.naturalWidth)fallback(img,state);},2400);
    }
    const visibility=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
      for(const entry of entries)if(entry.isIntersecting){const img=entry.target;startTimeout(img,states.get(img));visibility.unobserve(img);}
    },{rootMargin:'160px'}):null;
    function consider(img) {
      if(!active||!(img instanceof HTMLImageElement)||!img.matches(SEL)||img.srcset||img.closest('picture'))return;
      const raw=img.getAttribute('src'),old=states.get(img);
      if(old && (raw===old.phone || (old.failed&&raw===old.original)))return;
      if(old){clear(img,old);states.delete(img);}
      if(!routes.has(raw))return;
      if(img.complete&&img.naturalWidth>0)return;
      const state={original:raw,phone:routes.get(raw),failed:false,timer:null};
      states.set(img,state);
      img.setAttribute('data-or-media-source','phone');
      img.referrerPolicy='no-referrer';
      img.src=state.phone;
      if(visibility)visibility.observe(img);else startTimeout(img,state);
    }
    function scan(node){
      if(!(node instanceof Element))return;
      if(node instanceof HTMLImageElement)consider(node);
      node.querySelectorAll(SEL).forEach(consider);
    }
    document.addEventListener('error',event=>{const img=event.target,state=states.get(img);if(state)fallback(img,state);},true);
    document.addEventListener('load',event=>{
      const img=event.target,state=states.get(img);
      if(state&&img.getAttribute('src')===state.phone&&img.naturalWidth>0)clear(img,state);
    },true);
    async function init() {
      try{
        const settings=await get(),cfg=JSON.parse(settings.phone_media_routing_v1||'{}');
        if(cfg.enabled!==true||!Array.isArray(cfg.urls))return;
        for(const u of cfg.urls.slice(0,400)){const p=pathFor(u);if(p)routes.set(u,p);}
        if(!routes.size)return;
        const c=new AbortController(),timer=setTimeout(()=>c.abort(),1800);
        let resp;try{resp=await fetch(FIXED+'/health',{cache:'no-store',signal:c.signal});}finally{clearTimeout(timer);}
        if(!resp.ok)return;const d=await resp.json();
        if(d.service!=='Outfit Reload Media'||d.status!=='online')return;
        active=true;
        const observer=new MutationObserver(records=>{
          for(const r of records){
            if(r.type==='attributes')consider(r.target);
            else r.addedNodes.forEach(scan);
          }
        });
        observer.observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['src']});
        scan(document.documentElement);
      }catch{/* Cloud-only remains the default. */}
    }
    init();
  })();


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
