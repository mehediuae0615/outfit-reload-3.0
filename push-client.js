(() => {
  // OneSignal Web Push for the GitHub Pages storefront only.
  if (location.hostname !== 'mehediuae0615.github.io') return;

  const APP_ID = '7d753fc1-71d5-453b-8446-78678170e893';
  const WORKER_PATH = '/outfit-reload-3.0/OneSignalSDKWorker.js';
  const WORKER_SCOPE = '/outfit-reload-3.0/';
  const SETTING_KEY = 'push_notifications_enabled';
  const SUPABASE_URL = window.SUPABASE_URL;
  const ANON_KEY = window.SUPABASE_ANON_KEY;
  let oneSignalReady = false;
  let oneSignalInstance = null;
  let panel = null;

  async function pushEnabled() {
    try {
      if (!SUPABASE_URL || !ANON_KEY) return true;
      const url = `${SUPABASE_URL}/rest/v1/store_settings?key=eq.${SETTING_KEY}&select=value`;
      const response = await fetch(url, {
        headers: { apikey: ANON_KEY, Authorization: `Bearer ${ANON_KEY}` }
      });
      if (!response.ok) return true;
      const rows = await response.json();
      return !rows.length || String(rows[0].value).toLowerCase() !== 'false';
    } catch (_) {
      return true;
    }
  }

  function showPanel(message, buttonText) {
    if (!document.body) return;
    if (!panel) {
      panel = document.createElement('div');
      panel.id = 'orOneSignalPrompt';
      panel.style.cssText = 'position:fixed;z-index:99999;left:12px;right:12px;bottom:86px;max-width:460px;margin:auto;background:#2b211b;color:#fff;padding:13px 14px;border-radius:13px;box-shadow:0 8px 30px #0004;display:flex;gap:10px;align-items:center;font:13px/1.4 Arial,sans-serif';
      panel.innerHTML = '<span style="font-size:22px">🔔</span><span id="orOneSignalMessage" style="flex:1"></span><button id="orOneSignalEnable" type="button" style="border:0;border-radius:8px;background:#fff;color:#2b211b;padding:9px 11px;font-weight:700;white-space:nowrap"></button>';
      document.body.appendChild(panel);
      panel.querySelector('#orOneSignalEnable').addEventListener('click', enablePush);
    }
    panel.querySelector('#orOneSignalMessage').textContent = message;
    const button = panel.querySelector('#orOneSignalEnable');
    button.textContent = buttonText;
    button.disabled = false;
  }

  function hidePanel() {
    if (panel) panel.remove();
    panel = null;
  }

  async function enablePush() {
    const button = panel && panel.querySelector('#orOneSignalEnable');
    if (button) { button.disabled = true; button.textContent = 'অপেক্ষা করুন…'; }
    try {
      if (!oneSignalReady || !oneSignalInstance) {
        throw new Error('OneSignal এখনো প্রস্তুত হয়নি। পেজ Refresh করে আবার চেষ্টা করুন।');
      }

      const OneSignal = oneSignalInstance;
      if (Notification.permission === 'granted') {
        // Permission was already granted on iPhone; explicitly opt in/create the SDK subscription.
        await OneSignal.User.PushSubscription.optIn();
      } else if (Notification.permission === 'default') {
        // Must be called from this real button tap (user gesture).
        await OneSignal.Slidedown.promptPush();
      } else {
        throw new Error('iPhone Settings থেকে এই সাইটের Notifications Allow করে আবার চেষ্টা করুন।');
      }

      // Give the SDK a moment to finish creating the subscription, then verify its state.
      await new Promise(resolve => setTimeout(resolve, 1800));
      const subscription = OneSignal.User.PushSubscription;
      if (subscription && subscription.optedIn && subscription.id) {
        hidePanel();
        alert('সফল! আপনার ডিভাইস OneSignal Notification-এর সঙ্গে যুক্ত হয়েছে।');
      } else {
        if (button) { button.disabled = false; button.textContent = 'আবার চেষ্টা করুন'; }
        throw new Error('Permission আছে, কিন্তু OneSignal Subscription এখনো তৈরি হয়নি। পেজ Refresh করে আবার চেষ্টা করুন।');
      }
    } catch (error) {
      if (button) { button.disabled = false; button.textContent = 'আবার চেষ্টা করুন'; }
      alert('নোটিফিকেশন চালু করা যায়নি: ' + (error && error.message ? error.message : error));
    }
  }

  window.OneSignalDeferred = window.OneSignalDeferred || [];
  window.OneSignalDeferred.push(async OneSignal => {
    try {
      await OneSignal.init({
        appId: APP_ID,
        serviceWorkerPath: WORKER_PATH,
        serviceWorkerParam: { scope: WORKER_SCOPE }
      });
      oneSignalInstance = OneSignal;
      oneSignalReady = true;

      if (OneSignal.Debug && OneSignal.Debug.setLogLevel) {
        OneSignal.Debug.setLogLevel('error');
      }

      const refreshStatus = async () => {
        const subscription = OneSignal.User && OneSignal.User.PushSubscription;
        if (subscription && subscription.optedIn && subscription.id) {
          hidePanel();
          return;
        }
        if (await pushEnabled()) {
          if (Notification.permission === 'granted') {
            showPanel('আপনার অনুমতি আছে, কিন্তু ডিভাইসটি এখনো যুক্ত হয়নি। আবার সংযোগ করুন।', 'আবার সংযোগ');
          } else if (Notification.permission === 'default') {
            showPanel('নতুন অফার ও আপডেট পেতে নোটিফিকেশন চালু করুন।', 'চালু করুন');
          }
        }
      };

      if (OneSignal.User && OneSignal.User.PushSubscription) {
        OneSignal.User.PushSubscription.addEventListener('change', refreshStatus);
      }
      await refreshStatus();
    } catch (error) {
      console.error('[Outfit Reload OneSignal] initialization failed:', error);
    }
  });
})();
