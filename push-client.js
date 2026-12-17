(() => {
  // Outfit Reload 3.0 — OneSignal diagnostic + opt-in flow (GitHub Pages only).
  if (location.hostname !== 'mehediuae0615.github.io') return;

  const APP_ID = '7d753fc1-71d5-453b-8446-78678170e893';
  const WORKER_PATH = '/outfit-reload-3.0/OneSignalSDKWorker.js';
  const WORKER_SCOPE = '/outfit-reload-3.0/';
  const SETTING_KEY = 'push_notifications_enabled';
  const SUPABASE_URL = window.SUPABASE_URL;
  const ANON_KEY = window.SUPABASE_ANON_KEY;
  let sdk = null;
  let panel = null;
  let statusLine = 'OneSignal প্রস্তুত হচ্ছে…';

  async function pushEnabled() {
    try {
      if (!SUPABASE_URL || !ANON_KEY) return true;
      const r = await fetch(`${SUPABASE_URL}/rest/v1/store_settings?key=eq.${SETTING_KEY}&select=value`, {
        headers: { apikey: ANON_KEY, Authorization: `Bearer ${ANON_KEY}` }
      });
      if (!r.ok) return true;
      const rows = await r.json();
      return !rows.length || String(rows[0].value).toLowerCase() !== 'false';
    } catch (_) { return true; }
  }

  function subscriptionInfo() {
    const sub = sdk && sdk.User && sdk.User.PushSubscription;
    return {
      permission: ('Notification' in window) ? Notification.permission : 'unsupported',
      optedIn: sub ? String(!!sub.optedIn) : 'SDK subscription object unavailable',
      subscriptionId: sub && sub.id ? sub.id : 'EMPTY',
      token: sub && sub.token ? 'PRESENT' : 'EMPTY'
    };
  }

  async function workerInfo() {
    try {
      if (!('serviceWorker' in navigator)) return 'Service Worker unsupported';
      const regs = await navigator.serviceWorker.getRegistrations();
      return regs.map(r => `scope=${r.scope}; active=${r.active ? r.active.scriptURL : 'none'}`).join('\n') || 'No Service Worker registrations';
    } catch (e) { return `Service Worker check failed: ${e.message}`; }
  }

  function showPanel(message, buttonText = 'আবার সংযোগ') {
    if (!document.body) return;
    if (!panel) {
      panel = document.createElement('div');
      panel.id = 'orOneSignalPrompt';
      panel.style.cssText = 'position:fixed;z-index:99999;left:12px;right:12px;bottom:86px;max-width:460px;margin:auto;background:#2b211b;color:#fff;padding:13px 14px;border-radius:13px;box-shadow:0 8px 30px #0004;font:13px/1.45 Arial,sans-serif';
      panel.innerHTML = '<div style="display:flex;gap:10px;align-items:center"><span style="font-size:22px">🔔</span><span id="orOneSignalMessage" style="flex:1"></span><button id="orOneSignalEnable" type="button" style="border:0;border-radius:8px;background:#fff;color:#2b211b;padding:9px 11px;font-weight:700;white-space:nowrap"></button></div><div id="orOneSignalStatus" style="font-size:11px;opacity:.8;margin-top:7px"></div>';
      document.body.appendChild(panel);
      panel.querySelector('#orOneSignalEnable').addEventListener('click', enablePush);
    }
    panel.querySelector('#orOneSignalMessage').textContent = message;
    panel.querySelector('#orOneSignalStatus').textContent = statusLine;
    const b = panel.querySelector('#orOneSignalEnable'); b.textContent = buttonText; b.disabled = false;
  }

  function hidePanel() { if (panel) panel.remove(); panel = null; }

  async function enablePush() {
    const b = panel && panel.querySelector('#orOneSignalEnable');
    if (b) { b.disabled = true; b.textContent = 'অপেক্ষা করুন…'; }
    try {
      if (!sdk) throw new Error('SDK_INIT_NOT_READY');
      if (Notification.permission === 'default') await sdk.Slidedown.promptPush();
      else if (Notification.permission === 'granted') await sdk.User.PushSubscription.optIn();
      else throw new Error('BROWSER_PERMISSION_DENIED');

      // Wait up to 15 seconds for the SDK subscription-change event / ID.
      const started = Date.now();
      while (Date.now() - started < 15000) {
        const info = subscriptionInfo();
        if (info.subscriptionId !== 'EMPTY' && info.optedIn === 'true') {
          statusLine = 'Subscription ID পাওয়া গেছে।';
          alert('সফল! OneSignal Subscription তৈরি হয়েছে।\nID: ' + info.subscriptionId);
          hidePanel(); return;
        }
        await new Promise(resolve => setTimeout(resolve, 500));
      }
      const info = subscriptionInfo();
      const worker = await workerInfo();
      alert('OneSignal Diagnostic\nPermission: ' + info.permission + '\nOpted In: ' + info.optedIn + '\nSubscription ID: ' + info.subscriptionId + '\nToken: ' + info.token + '\n\nWorker:\n' + worker);
      if (b) { b.disabled = false; b.textContent = 'আবার পরীক্ষা'; }
    } catch (e) {
      const worker = await workerInfo();
      alert('OneSignal Error: ' + (e && e.message ? e.message : e) + '\n\nPermission: ' + (('Notification' in window) ? Notification.permission : 'unsupported') + '\n\nWorker:\n' + worker);
      if (b) { b.disabled = false; b.textContent = 'আবার চেষ্টা'; }
    }
  }

  window.OneSignalDeferred = window.OneSignalDeferred || [];
  window.OneSignalDeferred.push(async OneSignal => {
    try {
      await OneSignal.init({ appId: APP_ID, serviceWorkerPath: WORKER_PATH, serviceWorkerParam: { scope: WORKER_SCOPE } });
      sdk = OneSignal;
      const sub = OneSignal.User && OneSignal.User.PushSubscription;
      if (sub && sub.addEventListener) sub.addEventListener('change', () => {
        const info = subscriptionInfo();
        statusLine = `Permission: ${info.permission} | Opted In: ${info.optedIn} | ID: ${info.subscriptionId}`;
      });
      if (!(await pushEnabled())) return;
      const info = subscriptionInfo();
      if (info.subscriptionId !== 'EMPTY' && info.optedIn === 'true') return;
      if (Notification.permission === 'granted') showPanel('অনুমতি দেওয়া আছে। OneSignal Subscription পরীক্ষা করতে আবার সংযোগ চাপুন।');
      else if (Notification.permission === 'default') showPanel('নতুন অফার ও আপডেট পেতে নোটিফিকেশন চালু করুন।', 'চালু করুন');
      else showPanel('iPhone Settings-এ Notifications বন্ধ আছে। সেটিংস থেকে Allow করুন।', 'আবার পরীক্ষা');
    } catch (e) {
      console.error('[Outfit Reload OneSignal] init failed:', e);
      statusLine = 'SDK initialization failed: ' + (e.message || e);
    }
  });
})();
