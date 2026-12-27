/* Owner-only media diagnostics. The customer's media stays on its existing storage. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const panel = $('phoneMediaPanel');
  if (!panel) return;
  const key = 'or_phone_media_diagnostics_v1';
  let client = null, backupOptions = [], attempt = 0, loaded = false;
  const origin = $('phoneMediaOrigin'), file = $('phoneMediaFile'), backup = $('phoneMediaBackup');
  const status = $('phoneMediaStatus'), photo = $('phoneMediaImage'), placeholder = $('phoneMediaPlaceholder');
  const badge = $('phoneMediaBadge'), result = $('phoneMediaResult'), view = $('phoneMediaSource'), time = $('phoneMediaTime');
  const health = $('phoneMediaHealth');
  const allowed = /\.(?:jpg|jpeg|png|webp|avif|gif)$/i;
  function externalBase(raw) {
    const url = new URL(raw.trim());
    if (url.protocol !== 'https:' || url.username || url.password || url.port || url.search || url.hash ||
        url.pathname !== '/' || !/^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(url.hostname) ||
        /^(?:\d+\.){3}\d+$/.test(url.hostname) || /\.(?:local|internal|localhost|test|invalid)$/i.test(url.hostname))
      throw Error('শুধু HTTPS সার্ভারের মূল লিংক দিন, যেমন https://example.com');
    return url.origin;
  }
  function relativePhoto(raw) {
    const parts = raw.trim().split('/');
    if (!parts.length || parts.length > 8 || !allowed.test(parts.at(-1)) ||
        parts.some(p => !p || p.startsWith('.') || /[\\?#\u0000-\u001f]/.test(p) || p.length > 160))
      throw Error('সঠিক ছবির নাম দিন, যেমন test.jpg অথবা shoes/black.webp');
    return parts.map(encodeURIComponent).join('/');
  }
  function publicImage(raw) {
    try {const u = new URL(typeof raw === 'string' ? raw : raw?.url || '');
      return u.protocol === 'https:' && !u.username && !u.password ? u.href : '';
    } catch { return ''; }
  }
  function getPhoto(p) {
    let xs = p.image_urls;
    if (typeof xs === 'string') {try {xs = JSON.parse(xs)}catch{xs = [xs]}}
    return [...(Array.isArray(xs)?xs:[]),p.image].map(publicImage).find(Boolean) || '';
  }
  function save() {
    try {localStorage.setItem(key, JSON.stringify({origin:externalBase(origin.value), file:file.value.trim(), backup:backup.value}));return true} catch {return false}
  }
  function displayStatus(kind, message) {
    badge.dataset.state = kind;
    badge.textContent = {online:'PHOTO VERIFIED',fallback:'CLOUD FALLBACK',checking:'CHECKING',idle:'NOT TESTED',error:'CHECK CONNECTION'}[kind] || 'NOT TESTED';
    status.textContent = message;
  }
  function showPhoto(img, source) {
    photo.src = img.src;
    photo.hidden = false;
    placeholder.hidden = true;
    view.textContent = source;
  }
  function clearPhoto() {
    photo.hidden = true;photo.removeAttribute('src');
    placeholder.hidden = false;view.textContent = '—';time.textContent='—';
  }
  function probe(url, limit) {
    return new Promise((resolve,reject) => {
      const image = new Image();
      let complete = false;
      const finish = (passed) => {if(complete)return;complete=true;clearTimeout(timer);image.onload=null;image.onerror=null;
        if(passed && image.naturalWidth)resolve(image);else{image.removeAttribute('src');reject(Error('Image unavailable or timed out'))}};
      const timer = setTimeout(()=>finish(false),limit);
      image.referrerPolicy='no-referrer';
      image.onload=()=>finish(true);image.onerror=()=>finish(false);
      image.src=url;
    });
  }
  function syncLink() {
    try { const b=externalBase(origin.value);health.href=b+'/';health.hidden=false; }
    catch {health.hidden=true;health.removeAttribute('href')}
  }
  async function run(simulate = false) {
    const id = ++attempt;
    const sample = backupOptions.find(p => p.id === backup.value);
    clearPhoto();
    try {
      const base = externalBase(origin.value), path = relativePhoto(file.value);
      save();syncLink();
      if (!simulate) {
        displayStatus('checking','ফোনের ছবি বাইরের সংযোগ দিয়ে পরীক্ষা হচ্ছে…');
        const started = performance.now();
        try {
          // A cache-busting query checks fresh connectivity; the production catalog is untouched.
          const img = await probe(base+'/media/'+path+'?or_test='+Date.now(),6500);
          if(id!==attempt)return;
          showPhoto(img,'Honor phone');
          time.textContent = Math.round(performance.now()-started)+' ms';
          result.textContent = img.naturalWidth+' × '+img.naturalHeight+' px';
          displayStatus('online','ফোন থেকে ছবিটি সফলভাবে লোড হয়েছে।');
          return;
        } catch { if(id!==attempt)return; }
      }
      if (!sample) {
        result.textContent = 'Cloud backup not selected';
        displayStatus('error','ফোনের ছবিটি পাওয়া যায়নি বা সময় শেষ হয়েছে। ব্যাকআপ ছবি বেছে নিন।');
        return;
      }
      displayStatus('checking','মূল অনলাইন স্টোরেজের ছবি লোড হচ্ছে…');
      const start = performance.now();
      const img = await probe(sample.url,8000);
      if(id!==attempt)return;
      showPhoto(img,'Existing cloud storage');
      time.textContent = Math.round(performance.now()-start)+' ms';
      result.textContent = simulate?'Offline simulation passed':'Fallback image loaded';
      displayStatus('fallback',simulate?'পরীক্ষায় ফোনকে অফলাইন ধরে ক্লাউডের ছবি দেখানো হয়েছে।':'ফোনের ছবি পাওয়া যায়নি; মূল অনলাইন ছবি ঠিকমতো লোড হয়েছে।');
    } catch(e) {
      if(id!==attempt)return;
      result.textContent='Check failed';
      displayStatus('error',e.message || 'Unable to test');
    }
  }
  async function load(sb) {
    client=sb;loaded=true;
    let saved={};try{saved=JSON.parse(localStorage.getItem(key)||'{}')}catch{}
    origin.value=typeof saved.origin==='string'?saved.origin:'';
    file.value=typeof saved.file==='string'?saved.file:'test.jpg';
    syncLink();
    backup.replaceChildren(new Option('Select existing product photo',''));
    try{
      const {data,error}=await client.from('products').select('id,name,image,image_urls').limit(100);
      if(error)throw error;
      backupOptions=(data||[]).map(p=>({id:String(p.id),name:p.name,url:getPhoto(p)})).filter(p=>p.url);
      backupOptions.forEach(p=>backup.append(new Option(p.name,p.id)));
      if(backupOptions.some(p=>p.id===saved.backup))backup.value=saved.backup;
      else if(backupOptions.length)backup.value=backupOptions[0].id;
      displayStatus('idle','পরীক্ষার জন্য ফোনের লিংক ও ছবির নাম দিন।');
    }catch(e){displayStatus('error','পণ্যের ব্যাকআপ তালিকা পাওয়া যায়নি। ফোনের লিংক আলাদাভাবে পরীক্ষা করা যাবে।')}
  }
  $('phoneMediaTest').addEventListener('click',()=>{if(loaded)run(false)});
  $('phoneMediaSimulate').addEventListener('click',()=>{if(loaded)run(true)});
  $('phoneMediaSave').addEventListener('click',()=>{
    try{externalBase(origin.value);relativePhoto(file.value);if(!save())throw Error('এই ব্রাউজারে সেটিংস সেভ করা যায়নি।');syncLink();displayStatus('idle','সেটিংস শুধু এই ব্রাউজারে সেভ হয়েছে। লাইভ স্টোর অপরিবর্তিত।')}
    catch(e){displayStatus('error',e.message)}
  });
  $('phoneMediaReset').addEventListener('click',()=>{
    ++attempt;try{localStorage.removeItem(key)}catch{} origin.value='';file.value='test.jpg';syncLink();clearPhoto();result.textContent='—';displayStatus('idle','পরীক্ষার সেটিংস মুছে গেছে। মূল স্টোর অপরিবর্তিত।')
  });
  origin.addEventListener('input',()=>{++attempt;syncLink();clearPhoto();result.textContent='—';displayStatus('idle','নতুন লিংক · পরীক্ষা করুন।')});
  window.ORPhoneMediaAdmin={load};
})();
