/* Owner-only advertising workspace. Pasted creatives are parsed, never previewed as executable HTML. */
(() => {
  'use strict';
  const A=window.ORAds, el=id=>document.getElementById(id);
  const panel=el('advertisingPanel');
  if(!A||!panel)return;
  let client=null,config=A.normalize(),ready=false,busy=false;
  const host=el('orAdCards'),master=el('orAdsEnabled'),networkReady=el('orAdsNetworkReady'),status=el('orAdsStatus');
  const save=el('orAdsSave'),stop=el('orAdsStop'),reload=el('orAdsReload');
  const typeName=ad=>ad?({adsense:'Google AdSense',sponsor:'Sponsor / Affiliate',iframe:'Sandboxed iframe'}[ad.type]):'No code';
  const words=(tag,text,cls)=>{const x=document.createElement(tag);x.textContent=text;if(cls)x.className=cls;return x};
  const mk=(tag,cls)=>{const x=document.createElement(tag);if(cls)x.className=cls;return x};
  function checkLabel(input,text){const l=mk('label','or-ad-check');l.append(input,document.createTextNode(text));return l}
  function card(slot){
    const state=config.slots[slot.id],wrap=mk('article','or-ad-admin-card');wrap.dataset.adCard=slot.id;
    const top=mk('div','or-ad-card-heading'),title=mk('div');
    title.append(words('h3',slot.title),words('p',slot.detail,'helper'));top.append(title);
    const edit=mk('input');edit.type='checkbox';edit.className='or-ad-active';edit.checked=state.enabled;top.append(checkLabel(edit,'চালু'));
    wrap.append(top);
    const preview=mk('div','or-ad-layout-preview');
    preview.append(words('span',slot.id==='article_end'?'Style article':slot.id==='product_end'?'Product details & recommendations':'Page content','or-ad-preview-content'),words('span','AD PLACEMENT','or-ad-preview-slot'));
    wrap.append(preview);
    const label=mk('label');label.textContent='Ad code / Affiliate link';
    const code=mk('textarea','or-ad-code');code.rows=4;code.maxLength=12000;code.spellcheck=false;code.placeholder='Responsive AdSense code, HTTPS affiliate link, banner HTML অথবা iframe';code.value=A.codeFor(state.ad);label.append(code);wrap.append(label);
    const note=words('span',typeName(state.ad),'or-ad-admin-type');
    const row=mk('div','or-ad-card-foot');row.append(note);
    const clear=words('button','Clear code','btn btn-light');clear.type='button';clear.addEventListener('click',()=>{code.value='';edit.checked=false;update()});row.append(clear);wrap.append(row);
    function update(){
      try{const parsed=A.parse(code.value);note.textContent=typeName(parsed)+(parsed?' · valid':'');note.classList.remove('invalid')}
      catch(e){note.textContent=e.message;note.classList.add('invalid')}
      count();
    }
    code.addEventListener('input',update);edit.addEventListener('change',count);update();return wrap;
  }
  function count(){const selected=host.querySelectorAll('.or-ad-active:checked').length;el('orAdsCount').textContent=selected+' / '+A.SLOTS.length+' placements selected';}
  function render(){master.checked=config.enabled;networkReady.checked=config.networkReady;host.replaceChildren();A.SLOTS.forEach(slot=>host.append(card(slot)));count()}
  function setBusy(next){busy=next;save.disabled=next||!ready;stop.disabled=next||!ready;reload.disabled=next;master.disabled=next||!ready;networkReady.disabled=next||!ready;host.querySelectorAll('input,textarea,button').forEach(x=>x.disabled=next||!ready)}
  async function load(sb){
    client=sb;ready=false;setBusy(true);status.textContent='Loading advertising settings…';
    try{
      const {data,error}=await client.from('store_settings').select('value').eq('key',A.KEY).maybeSingle();
      if(error)throw error;
      config=A.normalize(JSON.parse(data?.value||'{}'));ready=true;render();
      status.textContent=config.enabled?'Saved configuration · master switch ON':'সেভ করা সব অ্যাড বন্ধ আছে। কোড দিয়ে চালু করুন।';
    }catch(e){status.textContent='Load failed: '+(e.message||e)}
    finally{setBusy(false)}
  }
  function draft(){
    const next={enabled:master.checked,networkReady:networkReady.checked,slots:{}};
    const publishers=new Set();
    for(const slot of A.SLOTS){
      const x=host.querySelector('[data-ad-card="'+slot.id+'"]'),enabled=x.querySelector('.or-ad-active').checked;
      let ad;try{ad=A.parse(x.querySelector('textarea').value)}catch(e){throw Error(slot.title+': '+e.message)}
      if(enabled&&!ad)throw Error(slot.title+': আগে Ad code দিন।');
      if(enabled&&ad?.type==='adsense')publishers.add(ad.client);
      if(next.enabled&&enabled&&ad?.type!=='sponsor'&&!next.networkReady)throw Error('Network ads চালু করার আগে publisher approval, privacy/consent setup এবং ad policy নিশ্চিত করুন।');
      next.slots[slot.id]={enabled,ad};
    }
    if(publishers.size>1)throw Error('সব AdSense placement-এ একই publisher account ব্যবহার করুন।');
    return A.normalize(next);
  }
  async function write(next){
    if(!ready||busy||!client)return;
    setBusy(true);status.textContent='Saving…';
    try{
      const {data,error}=await client.from('store_settings').upsert({key:A.KEY,value:JSON.stringify(next)},{onConflict:'key'}).select('value').single();
      if(error)throw error;
      config=A.normalize(JSON.parse(data.value));render();
      status.textContent=config.enabled?'Saved! নতুন page load-এ নির্বাচিত অ্যাড সক্রিয় হবে।':'Saved! সমস্ত বিজ্ঞাপন বন্ধ।';
    }catch(e){status.textContent='Save failed: '+(e.message||e)}
    finally{setBusy(false)}
  }
  save.addEventListener('click',()=>{try{write(draft())}catch(e){status.textContent=e.message}});
  stop.addEventListener('click',()=>write({...config,enabled:false}));
  reload.addEventListener('click',()=>{if(client)load(client)});
  render();setBusy(false);
  window.ORAdsAdmin={load};
})();
