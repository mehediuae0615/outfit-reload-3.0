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
    try { const b=externalBase(origin.value);health.href=b+'/health';health.hidden=false; }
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
      const {data,error}=await client.from('products').select('id,name,image_urls').limit(100);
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
    ++attempt;try{localStorage.removeItem(key)}catch{} origin.value=FIXED;file.value='test.jpg';syncLink();clearPhoto();result.textContent='—';displayStatus('idle','পরীক্ষার সেটিংস মুছে গেছে। মূল স্টোর অপরিবর্তিত।')
  });
  origin.addEventListener('input',()=>{++attempt;syncLink();clearPhoto();result.textContent='—';displayStatus('idle','নতুন লিংক · পরীক্ষা করুন।')});
  
  // The stable named tunnel is used only for verified public catalog photos.
  const FIXED='https://outfit-reload-media.myg4183.workers.dev';
  const CLOUD='https://hhvpajotquhhatrraamx.supabase.co/storage/v1/object/public/product-images/';
  const ROUTING_KEY='phone_media_routing_v1';
  let catalog=[], production={enabled:false,urls:[]}, ready=false;
  function catalogPath(raw){
    if(typeof raw!=='string'||!raw.startsWith(CLOUD))return '';
    const rel=raw.slice(CLOUD.length);
    if(!/^[A-Za-z0-9_/-]+\.(?:webp|jpg|jpeg|png|avif|gif)$/i.test(rel)||rel.split('/').some(p=>!p||p.startsWith('.')))return '';
    return '/media/catalog/'+rel;
  }
  const prodBox=document.createElement('div');
  prodBox.className='or-phone-box';prodBox.style.marginTop='16px';
  prodBox.innerHTML='<h3>Live catalog routing</h3><p class="helper">ফোনে ক্যাটালগ কপি করার পরে ছবিগুলো যাচাই করে চালু করো। ফোন বন্ধ থাকলে আগের ক্লাউড ছবি দেখাবে।</p><div class="or-phone-summary" style="margin:12px 0"><div><small>PHONE GATEWAY</small><strong id="orPhoneLiveStatus">Checking…</strong></div><div><small>VERIFIED CATALOG</small><strong id="orPhoneVerifiedCount">0 / 0</strong></div><div><small>LIVE DELIVERY</small><strong id="orPhoneProductionMode">Cloud only</strong></div></div><div class="or-phone-actions"><button id="orPhoneEnable" class="btn btn-dark" type="button" disabled>VERIFY &amp; ENABLE</button><button id="orPhoneDisable" class="btn btn-light" type="button" disabled>CLOUD ONLY</button></div><p id="orPhoneProductionMessage" class="helper" role="status" aria-live="polite">No changes until verified.</p>';
  const notice=panel.querySelector('.or-phone-notice');panel.insertBefore(prodBox,notice||null);
  if(notice)notice.textContent='Only verified public catalog images can use the phone. Original cloud URLs and customer data stay unchanged. Cloudflare free beta has usage limits.';
  function showProduction(){
    $('orPhoneVerifiedCount').textContent=production.urls.filter(u=>catalog.includes(u)).length+' / '+catalog.length;
    $('orPhoneProductionMode').textContent=production.enabled?'Phone + cloud fallback':'Cloud only';
  }
  async function gatewayHealth(){
    const c=new AbortController(),timer=setTimeout(()=>c.abort(),4000);
    try{const response=await fetch(FIXED+'/health?check='+Date.now(),{cache:'no-store',signal:c.signal});const d=await response.json();return response.ok&&d.service==='Outfit Reload Media'&&d.status==='online';}catch{return false;}finally{clearTimeout(timer);}
  }
  async function loadProduction(){
    try{
      const {data,error}=await client.from('products').select('image_urls').eq('is_active',true).limit(200);if(error)throw error;
      catalog=[...new Set((data||[]).flatMap(p=>Array.isArray(p.image_urls)?p.image_urls:[]).filter(catalogPath))].slice(0,400);
      const {data:row,error:err}=await client.from('store_settings').select('value').eq('key',ROUTING_KEY).maybeSingle();if(err)throw err;
      const cfg=JSON.parse(row?.value||'{}');production={enabled:cfg.enabled===true,urls:Array.isArray(cfg.urls)?cfg.urls.filter(catalogPath).slice(0,400):[]};
      showProduction();ready=true;$('orPhoneEnable').disabled=$('orPhoneDisable').disabled=false;
    }catch(e){$('orPhoneProductionMessage').textContent='Configuration unavailable: '+e.message;}
    $('orPhoneLiveStatus').textContent=(await gatewayHealth())?'ONLINE':'OFFLINE';
  }
  async function setProduction(enabled,urls){
    const next={enabled,urls,updatedAt:new Date().toISOString()};
    const {error}=await client.from('store_settings').upsert({key:ROUTING_KEY,value:JSON.stringify(next)},{onConflict:'key'});if(error)throw error;
    production=next;showProduction();
  }
  $('orPhoneEnable').addEventListener('click',async()=>{
    if(!ready)return;const a=$('orPhoneEnable'),b=$('orPhoneDisable'),m=$('orPhoneProductionMessage');a.disabled=b.disabled=true;
    try{
      m.textContent='Checking stable gateway…';if(!await gatewayHealth())throw Error('Phone offline. Cloud routing remains unchanged.');
      $('orPhoneLiveStatus').textContent='ONLINE';if(!catalog.length)throw Error('No eligible catalog images.');const verified=[];
      for(let i=0;i<catalog.length;i+=4){await Promise.all(catalog.slice(i,i+4).map(async u=>{try{await probe(FIXED+catalogPath(u)+'?verify='+Date.now(),5000);verified.push(u);}catch{}}));m.textContent='Verified '+verified.length+' / '+Math.min(i+4,catalog.length)+' photos…';}
      if(!verified.length)throw Error('No catalog photos found. Run the catalog sync file first.');
      await setProduction(true,verified);m.textContent=verified.length+' / '+catalog.length+' verified photos enabled. Others stay on cloud. Originals unchanged.';
    }catch(e){m.textContent=e.message||'Verification failed';}finally{a.disabled=b.disabled=false;}
  });
  $('orPhoneDisable').addEventListener('click',async()=>{
    if(!ready)return;const a=$('orPhoneEnable'),b=$('orPhoneDisable'),m=$('orPhoneProductionMessage');a.disabled=b.disabled=true;
    try{await setProduction(false,production.urls);m.textContent='Cloud-only mode saved.';}catch(e){m.textContent='Save failed: '+e.message;}finally{a.disabled=b.disabled=false;}
  });

  window.ORPhoneMediaAdmin={load:async(sb)=>{await load(sb);origin.value=FIXED;syncLink();health.textContent='Open live gateway status ↗';await loadProduction();}};
})();
