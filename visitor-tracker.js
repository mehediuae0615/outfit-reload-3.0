(function () {
  'use strict';
  if (window.__orVisitorCounterStarted) return;
  window.__orVisitorCounterStarted = true;

  const SUPABASE_URL = 'https://hhvpajotquhhatrraamx.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_p89OyWNamcMqf70A-dTeIw_TLzev2ZE';
  const scriptUrl = document.currentScript && document.currentScript.src;
  const scriptSite = scriptUrl ? new URL(scriptUrl).searchParams.get('or-site') : null;
  const site = scriptSite || (location.hostname.includes('blogspot.') ? 'blogger' : 'github');
  const KEY = 'or_visitor_id_v1';
  const number = (value,locale) => Number(value || 0).toLocaleString(locale);
  function showNumber(el,value){if(!el)return;el.dataset.orEn=number(value,'en-BD');el.dataset.orBn=number(value,'bn-BD');el.textContent=document.documentElement.lang==='bn'?el.dataset.orBn:el.dataset.orEn;}

  function visitorId() {
    let id = localStorage.getItem(KEY);
    if (!id) {
      id = (window.crypto && crypto.randomUUID)
        ? crypto.randomUUID()
        : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
            const r = Math.random() * 16 | 0;
            return (c === 'x' ? r : (r & 3 | 8)).toString(16);
          });
      localStorage.setItem(KEY, id);
    }
    return id;
  }

  function mountCounter() {
    if (document.getElementById('or-visitor-counter')) return;
    const box = document.createElement('div');
    box.id = 'or-visitor-counter';
    box.innerHTML =
      '<div class="or-visitor-inner">' +
        '<span class="or-visitor-title">OUTFIT RELOAD VISITORS</span>' +
        '<span class="or-visitor-item"><b id="or-visitors-today">—</b><small>Today\'s visitors</small></span>' +
        '<span class="or-visitor-divider"></span>' +
        '<span class="or-visitor-item"><b id="or-visitors-month">—</b><small>This month\'s visitors</small></span>' +
      '</div>';
    const style = document.createElement('style');
    style.textContent = `
      #or-visitor-counter{width:100%;box-sizing:border-box;padding:17px 12px 20px;background:#f8f6f3;border-top:1px solid #e9e2da;color:#34291f;text-align:center;font-family:inherit}
      #or-visitor-counter .or-visitor-inner{max-width:520px;margin:0 auto;display:flex;align-items:center;justify-content:center;gap:24px;flex-wrap:wrap}
      #or-visitor-counter .or-visitor-title{width:100%;font-size:9px;letter-spacing:2px;font-weight:800;color:#9a755d}
      #or-visitor-counter .or-visitor-item{display:flex;flex-direction:column;gap:3px;min-width:95px}
      #or-visitor-counter .or-visitor-item b{font-size:22px;line-height:1.2;font-weight:800;font-variant-numeric:tabular-nums;color:#30251e}
      #or-visitor-counter .or-visitor-item small{font-size:10px;color:#81756b}
      #or-visitor-counter .or-visitor-divider{height:30px;width:1px;background:#ded5cc}
      @media(max-width:380px){#or-visitor-counter .or-visitor-inner{gap:14px}#or-visitor-counter .or-visitor-item{min-width:88px}}
    `;
    document.head.appendChild(style);
    const footer = document.querySelector('footer');
    if (footer) footer.insertAdjacentElement('beforeend', box);
    else document.body.appendChild(box);
  }

  async function rpc(name, body) {
    const response = await fetch(SUPABASE_URL + '/rest/v1/rpc/' + name, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': 'Bearer ' + SUPABASE_KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body || {})
    });
    if (!response.ok) throw new Error('Visitor counter request failed: ' + response.status);
    return response.status === 204 ? null : response.json();
  }

  async function start() {
    mountCounter();
    try {
      await rpc('track_site_visit', { p_visitor_id: visitorId(), p_site: site });
      const stats = await rpc('get_public_site_visitor_stats');
      const today = document.getElementById('or-visitors-today');
      const month = document.getElementById('or-visitors-month');
      showNumber(today,stats.today);
      showNumber(month,stats.month);
    } catch (error) {
      console.warn('Outfit Reload visitor counter:', error);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
