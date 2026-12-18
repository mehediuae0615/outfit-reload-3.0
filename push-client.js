/* Outfit Reload 3.0 — OneSignal production initialization.
   The temporary setup diagnostic overlay has been removed. */
(() => {
  if (location.hostname !== 'mehediuae0615.github.io') return;

  const APP_ID = '7d753fc1-71d5-453b-8446-78678170e893';
  const WORKER = '/outfit-reload-3.0/OneSignalSDKWorker.js';
  const SCOPE = '/outfit-reload-3.0/';

  window.OneSignalDeferred = window.OneSignalDeferred || [];
  window.OneSignalDeferred.push(async (OneSignal) => {
    try {
      await OneSignal.init({
        appId: APP_ID,
        serviceWorkerPath: WORKER,
        serviceWorkerParam: { scope: SCOPE }
      });
    } catch (error) {
      // Keep initialization failures out of the customer-facing storefront.
      console.error('Outfit Reload notification initialization failed:', error);
    }
  });
})();
