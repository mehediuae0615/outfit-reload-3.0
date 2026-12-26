/* OneSignal: preserve subscriptions and worker; ask only after a shopper chooses updates. */
(() => {
 if(location.hostname!=='mehediuae0615.github.io')return;
 const APP_ID='7d753fc1-71d5-453b-8446-78678170e893',WORKER='/outfit-reload-3.0/OneSignalSDKWorker.js',SCOPE='/outfit-reload-3.0/';
 window.OneSignalDeferred=window.OneSignalDeferred||[];
 window.OneSignalDeferred.push(async OneSignal=>{
  try{
   await OneSignal.init({appId:APP_ID,serviceWorkerPath:WORKER,serviceWorkerParam:{scope:SCOPE},promptOptions:{slidedown:{prompts:[{type:'push',autoPrompt:false,text:{actionMessage:'Get Outfit Reload offers and new collection alerts.',acceptButton:'Allow',cancelButton:'Not now'}}]}}});
   const button=document.getElementById('orPushSubscribe');if(!button)return;
   const refresh=()=>{button.hidden=!OneSignal.Notifications.isPushSupported()||!!OneSignal.User.PushSubscription.optedIn||OneSignal.Notifications.permissionNative==='denied'};
   refresh();OneSignal.User.PushSubscription.addEventListener('change',refresh);
   button.addEventListener('click',async()=>{try{await OneSignal.Slidedown.promptPush();refresh()}catch(e){console.warn('Notification prompt unavailable',e)}});
  }catch(e){console.error('Outfit Reload notification initialization failed:',e)}
 });
})();
