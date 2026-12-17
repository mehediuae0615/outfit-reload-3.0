(() => {
  if (location.hostname !== 'mehediuae0615.github.io') return;
  const APP_ID = '7d753fc1-71d5-453b-8446-78678170e893';
  const WORKER = '/outfit-reload-3.0/OneSignalSDKWorker.js';
  const SCOPE = '/outfit-reload-3.0/';
  let OS = null;
  const lines = [];
  function log(k,v){ lines.push(k+': '+v); render(); }
  function render(){
    let el=document.getElementById('orPushDiag'); if(!el){el=document.createElement('pre');el.id='orPushDiag';el.style.cssText='position:fixed;z-index:100000;left:8px;right:8px;bottom:8px;max-height:48vh;overflow:auto;white-space:pre-wrap;background:#171717;color:#fff;padding:12px;border-radius:10px;font:12px/1.45 monospace;';document.body.appendChild(el);}
    el.textContent='OneSignal Setup Check\n'+lines.join('\n');
  }
  async function check(){
    log('Page',location.href);
    log('Secure context',String(window.isSecureContext));
    log('Notification permission',('Notification' in window)?Notification.permission:'API unavailable');
    if(!('serviceWorker' in navigator)){log('Service Worker API','UNAVAILABLE');return;}
    try {
      const r=await fetch(WORKER,{cache:'no-store'});
      log('Worker file HTTP',r.status+' '+r.statusText);
      const regs=await navigator.serviceWorker.getRegistrations();
      log('Existing registrations',regs.length);
      regs.forEach((x,i)=>log('Registration '+(i+1),x.scope+' | '+(x.active?'active':x.installing?'installing':x.waiting?'waiting':'no worker')));
    } catch(e){log('Worker check error',e.message||e);}
  }
  window.OneSignalDeferred=window.OneSignalDeferred||[];
  window.OneSignalDeferred.push(async OneSignal=>{
    try {
      log('SDK callback','started');
      await OneSignal.init({appId:APP_ID,serviceWorkerPath:WORKER,serviceWorkerParam:{scope:SCOPE}});
      OS=OneSignal; log('OneSignal init','SUCCESS');
      await new Promise(r=>setTimeout(r,5000));
      await check();
      const p=OneSignal.User && OneSignal.User.PushSubscription;
      log('Opted In',p?String(p.optedIn):'PushSubscription unavailable');
      log('Subscription ID',p&&p.id?p.id:'EMPTY');
      log('Token',p&&p.token?'PRESENT':'EMPTY');
    } catch(e){
      log('OneSignal init ERROR',(e&&e.message)?e.message:String(e));
      if(e&&e.stack) log('Error detail',e.stack.slice(0,500));
      await check();
    }
  });
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(check,1000));else setTimeout(check,1000);
})();
