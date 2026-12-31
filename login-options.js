(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const key = 'account_portrait_v1';
  const bucket = 'product-images';
  const providers = {google:'Google',facebook:'Facebook'};
  const fallback = {path:'', y:18};
  const approved = /^branding\/login-[0-9a-f-]{36}\.(webp|jpg)$/;
  const bn = () => document.documentElement.lang === 'bn';
  const icons = {
    google:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.57c2.09-1.92 3.27-4.75 3.27-8.09Z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.76c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"/><path fill="#FBBC05" d="M5.84 14.09a6.6 6.6 0 0 1 0-4.18V7.07H2.18a11.03 11.03 0 0 0 0 9.86Z"/><path fill="#EA4335" d="M12 5.36c1.62 0 3.06.56 4.2 1.64l3.15-3.15A10.55 10.55 0 0 0 12 1a11 11 0 0 0-9.82 6.07l3.66 2.84C6.71 7.29 9.14 5.36 12 5.36Z"/></svg>',
    facebook:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11.5" fill="#0866ff"/><path fill="#fff" d="M14 23.4v-9h3l.5-3.5H14V9c0-1.2.5-1.8 1.9-1.8H18V4a19 19 0 0 0-3-.3c-3 0-5 1.8-5 5.1v2.1H7v3.5h3v9z"/></svg>'
  };

  async function settings(){
    const controller = new AbortController();
    const timeout = setTimeout(()=>controller.abort(),6500);
    try {
      const res = await fetch(window.SUPABASE_URL+'/auth/v1/settings',{
        headers:{apikey:window.SUPABASE_ANON_KEY},cache:'no-store',signal:controller.signal
      });
      if(!res.ok) throw Error();
      const {external} = await res.json();
      return external || null;
    } catch { return null }
    finally { clearTimeout(timeout) }
  }
  async function read(client){
    const {data,error} = await client.from('store_settings').select('value').eq('key',key).maybeSingle();
    if(error) throw error;
    if(!data) return {raw:null,photo:fallback};
    const value = JSON.parse(data.value);
    if(typeof value.path!=='string' || (value.path && !approved.test(value.path)) ||
       !Number.isInteger(value.y) || value.y<0 || value.y>100) throw Error('Invalid portrait');
    return {raw:data.value,photo:value};
  }
  function url(client,path){
    return path ? client.storage.from(bucket).getPublicUrl(path).data.publicUrl : 'account-look.webp';
  }
  function paint(node,src,y){
    node.style.setProperty('--portrait-image','url("'+src+'")');
    node.style.setProperty('--portrait-y',y+'%');
  }
  function load(src){
    return new Promise((resolve,reject)=>{
      const img = new Image();
      img.onload=()=>resolve(img);
      img.onerror=()=>reject(Error('Image unavailable'));
      img.src=src;
    });
  }
  async function customerPhoto(client){
    const node=byId('authPanel');
    const timer=setTimeout(()=>paint(node,'account-look.webp',18),1800);
    try{
      const {photo}=await read(client);
      const src=url(client,photo.path);
      if(photo.path) await load(src);
      paint(node,src,photo.y);
    }catch{paint(node,'account-look.webp',18)}
    finally{clearTimeout(timer)}
  }
  // Meta enforces app roles. This flag controls storefront visibility only.
  const fbKey='facebook_login_published';
  async function facebookMode(client){
    try{
      const {data,error}=await client.from('store_settings').select('value').eq('key',fbKey).maybeSingle();
      if(!error){
        // The previous Netlify build reads "true" as visible. Keep that value
        // scoped to Netlify test access until the owner confirms Meta approval.
        if(data?.value==='true' && location.hostname==='outfit-reload-3-0.netlify.app') return 'test';
        return data?.value==='public';
      }
    }catch{}
    return null;
  }
  function customer(client){
    customerPhoto(client);
    const notice=byId('socialNotice'), row=byId('socialButtons');
    function failed(){
      notice.textContent=bn()?'সাইন ইন হয়নি। আবার চেষ্টা করুন বা ইমেইল ব্যবহার করুন।':'Sign-in was not completed. Try again or use email.';
    }
    const hash = new URLSearchParams(location.hash.slice(1));
    if(hash.has('error') || new URLSearchParams(location.search).has('error')) failed();
    const unlock=()=>row.querySelectorAll('button').forEach(b=>b.disabled=false);
    window.addEventListener('pageshow',event=>{unlock();if(event.persisted)notice.textContent=''});
    settings().then(async external=>{
      for(const [provider,label] of Object.entries(providers)){
        if(external?.[provider]!==true) continue;
        const mode=provider==='facebook' ? await facebookMode(client) : true;
        const preview=new URLSearchParams(location.search).get('facebook')==='test';
        if(!mode && !preview) continue;
        const b=document.createElement('button');
        b.type='button';
        b.innerHTML=icons[provider];
        b.append(mode===true ? label : (bn()?'Facebook (টেস্ট)':'Facebook (Test)'));
        b.onclick=async()=>{
          if(mode!==true && !preview && !confirm(bn()
            ? 'এখন শুধু Outfit Reload-এর অনুমোদিত টেস্টাররা Facebook দিয়ে ঢুকতে পারবেন। অন্যরা Cancel চেপে Google বা ইমেইল ব্যবহার করুন। টেস্ট চালিয়ে যাবেন?'
            : 'Facebook sign-in is currently limited to Outfit Reload app testers. Other customers can cancel and use Google or email. Continue testing?')) return;
          row.querySelectorAll('button').forEach(btn=>btn.disabled=true);
          notice.textContent=bn()?label+' খুলছে…':'Opening '+label+'…';
          try{
            const {data,error}=await client.auth.signInWithOAuth({
              provider, options:{redirectTo:location.origin+location.pathname,skipBrowserRedirect:true}
            });
            if(error || !data?.url || new URL(data.url).origin!==new URL(window.SUPABASE_URL).origin)throw Error();
            location.assign(data.url);
          }catch{unlock();failed()}
        };
        row.append(b);
        byId('socialLogin').hidden=false;
      }
      byId('socialLogin').hidden=!row.childElementCount;
    });
  }

  // Re-encode locally to downsize large photos and strip camera metadata.
  async function prepare(file){
    if(!/^image\/(png|jpeg|webp)$/.test(file.type) || !file.size || file.size>12*1024*1024)throw Error();
    const src=URL.createObjectURL(file);
    try {
      const img=await load(src);
      const scale=Math.min(1,1440/Math.max(img.naturalWidth,img.naturalHeight));
      const canvas=document.createElement('canvas');
      canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
      canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
      const ctx=canvas.getContext('2d');
      ctx.fillStyle='#1c1b20';
      ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(img,0,0,canvas.width,canvas.height);
      const encode=(type,quality)=>new Promise(resolve=>canvas.toBlob(resolve,type,quality));
      let blob=await encode('image/webp',.84);
      if(blob?.type!=='image/webp') blob=await encode('image/jpeg',.83);
      if(blob?.size>450000)blob=await encode(blob.type,.69);
      if(!blob || !blob.size || !['image/jpeg','image/webp'].includes(blob.type))throw Error();
      return blob;
    }finally{URL.revokeObjectURL(src)}
  }

  async function editor(client){
    const box=byId('portraitEditor'), preview=box.querySelector('.or-login-preview');
    const file=byId('portraitFile'),crop=byId('portraitCrop'),save=byId('portraitSave'),reset=byId('portraitReset');
    const note=byId('portraitNote'),status=byId('providerStatus'),refresh=byId('recheckProviders');
    let saved, draft, blob=null, local='', busy=false;
    function message(text,error=false){note.textContent=text;note.dataset.error=String(error)}
    function update(){
      for(const el of [file,crop,reset])el.disabled=busy||!saved;
      save.disabled=busy||!saved||(!blob && draft.path===saved.photo.path && draft.y===saved.photo.y);
    }
    function release(){if(local)URL.revokeObjectURL(local);local='';blob=null;file.value=''}
    function display(photo){
      draft={...photo};crop.value=photo.y;
      paint(preview,local||url(client,photo.path),photo.y);
      update();
    }
    const help=status.parentElement.querySelector('.helper');
    if(help)help.textContent='Facebook stays in test mode until you show it on the sign-in page. Publish the app in Meta first.';
    const previewLink=document.createElement('a'), publish=document.createElement('button');
    previewLink.href='account.html?facebook=test';
    previewLink.target='_blank';previewLink.rel='noopener';
    previewLink.className=publish.className=refresh.className;
    previewLink.textContent='Test Facebook';publish.type='button';
    previewLink.hidden=publish.hidden=true;
    refresh.after(previewLink,publish);
    let shown=null;
    publish.onclick=async()=>{
      if(shown===null||publish.disabled)return;
      if(!shown&&!confirm('Only continue if Meta has published Outfit Reload and Facebook Login works for customers. Show Facebook on the sign-in page?'))return;
      publish.disabled=true;
      const value=shown?'false':'public';
      try{
        const {error,data}=await client.from('store_settings').upsert({key:fbKey,value},{onConflict:'key'}).select('value').single();
        if(error||data?.value!==value)throw Error();
      }catch{message('Could not save Facebook visibility. Check the setting and retry.',true)}
      await check();
    };
    async function check(){
      refresh.disabled=true;
      status.textContent='Checking…';
      const config=await settings();
      shown=config?.facebook===true?await facebookMode(client):null;
      previewLink.hidden=config?.facebook!==true;
      publish.disabled=publish.hidden=shown===null;
      publish.textContent=shown==='test'?'Hide Facebook test':shown?'Hide Facebook':'Show Facebook';
      if(help)help.textContent=shown==='test'
        ? 'Netlify shows Facebook (Test) for app testers. Hide the test before switching to public sign-in after Meta approval.'
        : 'Only show public Facebook sign-in after Meta approval.';
      status.replaceChildren();
      for(const [id,name] of Object.entries({...providers,apple:'Apple'})){
        const badge=document.createElement('span');
        const enabled=id!=='apple' && config?.[id]===true;
        badge.dataset.ready=String(enabled);
        badge.textContent=name+' · '+(id==='apple'?'Off':!config?'Unknown':enabled?'Enabled':'Setup needed');
        if(id==='facebook'&&enabled&&shown!==true){
          badge.textContent='Facebook · '+(shown==='test'?'Netlify test':shown===null?'Visibility unknown':'Test only');
          badge.dataset.ready='false';
        }
        status.append(badge);
      }
      refresh.disabled=false;
    }
    refresh.onclick=check;
    box.hidden=false;
    update();
    check();
    try { saved=await read(client);display(saved.photo) }
    catch {message('Could not load the current photo. Reload this page to retry.',true);return}
    file.onchange=async()=>{
      const selected=file.files[0];
      if(!selected)return;
      busy=true;update();message('Preparing photo…');
      try{
        const next=await prepare(selected);
        if(local)URL.revokeObjectURL(local);blob=next;local=URL.createObjectURL(blob);
        display({path:'',y:35});
        message('Preview · '+Math.ceil(blob.size/1024)+' KB. Save photo to publish.');
      }catch{release();display(saved.photo);message('Choose a readable JPG, PNG or WebP up to 12 MB.',true)}
      finally{busy=false;update()}
    };
    crop.oninput=()=>{display({...draft,y:Number(crop.value)});message('Save photo to apply this position.')};
    reset.onclick=()=>{release();display(fallback);message(save.disabled?'Original photo is in use.':'Save photo to restore the original.')};
    save.onclick=async()=>{
      if(save.disabled)return;
      busy=true;update();message('Saving…');
      try {
        if(blob){
          const path='branding/login-'+crypto.randomUUID()+(blob.type==='image/webp'?'.webp':'.jpg');
          const {error}=await client.storage.from(bucket).upload(path,blob,{contentType:blob.type,cacheControl:'31536000',upsert:false});
          if(error)throw error;
          draft.path=path;
          blob=null;
        }
        if(draft.path)await load(url(client,draft.path));
        const value=JSON.stringify(draft);
        const table=client.from('store_settings');
        const write=saved.raw===null?table.insert({key,value}):table.update({value}).eq('key',key).eq('value',saved.raw);
        const {data,error}=await write.select('value').single();
        if(error||data?.value!==value)throw Error();
        saved={raw:value,photo:{...draft}};
        release();display(saved.photo);
        message('Saved. The login and sign-up photo is live.');
      }catch{message('Could not confirm the change. Reload to check the saved photo before retrying.',true)}
      finally{busy=false;update()}
    };
  }
  window.ORLoginOptions={customer};
  const app=byId('adminApp');
  if(app && byId('portraitEditor') && typeof sb!=='undefined'){
    function open(){
      if(app.hidden||app.dataset.adminView!=='siteBranding'||byId('siteBranding').hidden)return;
      observer.disconnect();
      editor(sb);
    }
    const observer=new MutationObserver(open);
    observer.observe(app,{attributes:true,attributeFilter:['hidden','data-admin-view']});
    open();
  }
})();
