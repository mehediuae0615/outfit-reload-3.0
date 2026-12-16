(()=>{
 const host=location.hostname;
 // Never activate on the Blogger mirror or any non-GitHub host.
 if(host!=='mehediuae0615.github.io')return;
 const SUPABASE_URL=window.SUPABASE_URL;
 const ANON_KEY=window.SUPABASE_ANON_KEY;
 const dismissedKey='or_push_prompt_dismissed_v2';
 const b64ToBytes=s=>{
  const p='='.repeat((4-s.length%4)%4);
  const raw=atob((s+p).replace(/-/g,'+').replace(/_/g,'/'));
  return Uint8Array.from([...raw].map(c=>c.charCodeAt(0)));
 };
 async function invoke(payload){
  const r=await fetch(SUPABASE_URL+'/functions/v1/push-notifications',{
   method:'POST',
   headers:{'Content-Type':'application/json','apikey':ANON_KEY,'Authorization':'Bearer '+ANON_KEY},
   body:JSON.stringify(payload)
  });
  const d=await r.json().catch(()=>({}));
  if(!r.ok||d.error||d.success===false)throw new Error(d.error||'Push service unavailable');
  return d;
 }
 async function isEnabled(){
  try{
   const url=SUPABASE_URL+'/rest/v1/store_settings?key=eq.push_notifications_enabled&select=value';
   const r=await fetch(url,{headers:{apikey:ANON_KEY,Authorization:'Bearer '+ANON_KEY}});
   if(!r.ok)return false;
   const rows=await r.json();
   return !rows.length||String(rows[0].value).toLowerCase()!=='false';
  }catch(_){return false;}
 }
 function addPrompt(){
  if(localStorage.getItem(dismissedKey)==='1'||document.getElementById('orPushPrompt'))return;
  const box=document.createElement('div');
  box.id='orPushPrompt';
  box.style.cssText='position:fixed;z-index:9998;left:12px;right:12px;bottom:18px;max-width:430px;margin:auto;background:#2b211b;color:#fff;padding:13px 14px;border-radius:13px;box-shadow:0 8px 30px #0003;display:flex;gap:10px;align-items:center;font:13px/1.4 Arial,sans-serif';
  box.innerHTML='<span style="font-size:22px">🔔</span><span style="flex:1">নতুন অফার ও আপডেট পেতে নোটিফিকেশন চালু করুন।</span><button id="orPushEnable" style="border:0;border-radius:8px;background:#fff;color:#2b211b;padding:9px 11px;font-weight:700">চালু</button><button id="orPushDismiss" aria-label="Close" style="border:0;background:transparent;color:#fff;font-size:20px">×</button>';
  document.body.appendChild(box);
  box.querySelector('#orPushDismiss').onclick=()=>{localStorage.setItem(dismissedKey,'1');box.remove();};
  box.querySelector('#orPushEnable').onclick=enable;
 }
 async function enable(){
  const btn=document.getElementById('orPushEnable');
  if(!('serviceWorker'in navigator)||!('PushManager'in window)){
   alert('এই ব্রাউজারে Push Notification সমর্থিত নয়।');return;
  }
  try{
   btn.disabled=true;
   const permission=await Notification.requestPermission();
   if(permission!=='granted')throw new Error('Notification permission was not granted.');
   const keyData=await invoke({action:'public_key'});
   if(!keyData.publicKey)throw new Error('Public VAPID key পাওয়া যায়নি।');
   const reg=await navigator.serviceWorker.register('./sw.js',{scope:'./'});
   await navigator.serviceWorker.ready;
   let sub=await reg.pushManager.getSubscription();
   if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64ToBytes(keyData.publicKey)});
   await invoke({action:'subscribe',subscription:sub.toJSON()});
   localStorage.setItem(dismissedKey,'1');
   document.getElementById('orPushPrompt')?.remove();
   alert('নোটিফিকেশন চালু হয়েছে!');
  }catch(e){
   alert('নোটিফিকেশন চালু করা যায়নি: '+(e.message||e));
   if(btn)btn.disabled=false;
  }
 }
 window.addEventListener('load',async()=>{
  if(!('serviceWorker'in navigator)||!('PushManager'in window))return;
  if(await isEnabled())setTimeout(addPrompt,4500);
 });
})();