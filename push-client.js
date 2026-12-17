(() => {
  // OneSignal is enabled only on the GitHub Pages storefront, never Blogger.
  if (location.hostname !== 'mehediuae0615.github.io') return;

  const APP_ID = '7d753fc1-71d5-453b-8446-78678170e893';
  const SETTING_KEY = 'push_notifications_enabled';
  const SUPABASE_URL = window.SUPABASE_URL;
  const ANON_KEY = window.SUPABASE_ANON_KEY;
  const dismissedKey = 'or_onesignal_prompt_dismissed_v1';
  let oneSignalReady = false;

  async function pushEnabled() {
    try {
      if (!SUPABASE_URL || !ANON_KEY) return true;
      const response = await fetch(
        `${SUPABASE_URL}/rest/v1/store_settings?key=eq.${SETTING_KEY}&select=value`,
        { headers: { apikey: ANON_KEY, Authorization: `Bearer ${ANON_KEY}` } }
      );
      if (!response.ok) return true;
      const rows = await response.json();
      return !rows.length || String(rows[0].value).toLowerCase() !== 'false';
    } catch (_) {
      return true;
    }
  }

  function addPrompt() {
    if (localStorage.getItem(dismissedKey) === '1' ||
        document.getElementById('orOneSignalPrompt')) return;
    const box = document.createElement('div');
    box.id = 'orOneSignalPrompt';
    box.style.cssText = 'position:fixed;z-index:9998;left:12px;right:12px;bottom:18px;max-width:430px;margin:auto;background:#2b211b;color:#fff;padding:13px 14px;border-radius:13px;box-shadow:0 8px 30px #0003;display:flex;gap:10px;align-items:center;font:13px/1.4 Arial,sans-serif';
    box.innerHTML = '<span style="font-size:22px">🔔</span><span style="flex:1">নতুন অফার ও আপডেট পেতে নোটিফিকেশন চালু করুন।</span><button id="orOneSignalEnable" type="button" style="border:0;border-radius:8px;background:#fff;color:#2b211b;padding:9px 11px;font-weight:700">চালু</button><button id="orOneSignalDismiss" type="button" aria-label="Close" style="border:0;background:transparent;color:#fff;font-size:20px">×</button>';
    document.body.appendChild(box);
    box.querySelector('#orOneSignalDismiss').addEventListener('click', () => {
      localStorage.setItem(dismissedKey, '1');
      box.remove();
    });
    box.querySelector('#orOneSignalEnable').addEventListener('click', async event => {
      const button = event.currentTarget;
      button.disabled = true;
      try {
        if (!oneSignalReady) throw new Error('OneSignal এখনও লোড হয়নি। পেজ Refresh করে আবার চেষ্টা করুন।');
        // OneSignal's supported slide-down permission flow; user gesture required.
        await window.OneSignalDeferred.push(async OneSignal => {
          await OneSignal.Slidedown.promptPush();
        });
        localStorage.setItem(dismissedKey, '1');
        box.remove();
      } catch (error) {
        alert('নোটিফিকেশন চালু করা যায়নি: ' + (error.message || error));
        button.disabled = false;
      }
    });
  }

  window.OneSignalDeferred = window.OneSignalDeferred || [];
  window.OneSignalDeferred.push(async OneSignal => {
    await OneSignal.init({
      appId: APP_ID,
      serviceWorkerPath: 'OneSignalSDKWorker.js',
      serviceWorkerParam: { scope: '/outfit-reload-3.0/' }
    });
    oneSignalReady = true;
    if (await pushEnabled() && 'Notification' in window &&
        Notification.permission !== 'granted') {
      window.setTimeout(addPrompt, 4500);
    }
  });
})();
