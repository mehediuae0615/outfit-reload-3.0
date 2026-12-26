/* Controlled advertising: never execute pasted HTML or JavaScript. */
(() => {
  'use strict';
  const KEY = 'advertising_v1';
  const SLOTS = Object.freeze([
    {id:'home_new', title:'Homepage · New arrivals-এর পরে', page:'index.html', detail:'নতুন পণ্য দেখার পর'},
    {id:'collection_end', title:'Collections · পণ্য তালিকার পরে', page:'collections.htm', detail:'সংগ্রহ ব্রাউজ করার পর'},
    {id:'product_end', title:'Product · Recommendations-এর পরে', page:'product.html', detail:'পণ্যের বিস্তারিত ও রিভিউয়ের পরে'},
    {id:'journal_end', title:'Style Journal · গাইড তালিকার পরে', page:'blog.html', detail:'ফ্যাশন গাইডের তালিকার শেষে'},
    {id:'article_end', title:'Blog article · লেখার শেষে', page:'blog-wardrobe-basics.html', detail:'তিনটি ফ্যাশন গাইডে'}
  ]);
  const clean = (v,n=180) => String(v??'').trim().slice(0,n);
  const https = v => {try {const u=new URL(String(v??'').trim());return u.protocol==='https:'&&!u.username&&!u.password&&u.href.length<=1800?u.href:''}catch{return ''}};
  const publisher = v => /^ca-pub-\d{16}$/.test(v);
  const adSlot = v => /^\d{5,20}$/.test(v);
  function normalizeAd(value) {
    if(!value||typeof value!=='object')return null;
    if(value.type==='adsense'&&publisher(value.client)&&adSlot(value.slot))return {type:'adsense',client:value.client,slot:value.slot};
    if(value.type==='sponsor'&&https(value.link))return {type:'sponsor',link:https(value.link),image:https(value.image),label:clean(value.label)||'Sponsored link'};
    if(value.type==='iframe'&&https(value.src))return {type:'iframe',src:https(value.src),height:Math.min(320,Math.max(90,Number(value.height)||160))};
    return null;
  }
  function normalize(value) {
    value=value&&typeof value==='object'?value:{};
    const slots={};
    for(const {id} of SLOTS) {
      const row=value.slots?.[id], ad=normalizeAd(row?.ad);
      slots[id]={enabled:row?.enabled===true&&!!ad,ad};
    }
    return {enabled:value.enabled===true,networkReady:value.networkReady===true,slots};
  }
  function parse(code) {
    code=String(code??'').trim();
    if(!code)return null;
    if(code.length>12000)throw Error('কোডটি খুব বড় (সর্বোচ্চ 12 KB)।');
    if(https(code))return {type:'sponsor',link:https(code),image:'',label:'Sponsored link'};
    // Template content is inert. Only read specific attributes; never attach pasted nodes.
    const t=document.createElement('template');t.innerHTML=code;
    const units=t.content.querySelectorAll('ins.adsbygoogle');
    if(units.length) {
      if(units.length!==1)throw Error('একটি নির্দিষ্ট responsive Display ad unit-এর কোড দিন।');
      const unit=units[0], client=unit.getAttribute('data-ad-client'), slot=unit.getAttribute('data-ad-slot');
      if(!publisher(client)||!adSlot(slot)||unit.getAttribute('data-ad-format')!=='auto'||unit.getAttribute('data-full-width-responsive')!=='true')
        throw Error('Google AdSense-এর Responsive Display ad unit কোড দিন (publisher ID ও slot ID সহ)।');
      return {type:'adsense',client,slot};
    }
    const anchors=t.content.querySelectorAll('a[href]'), frames=t.content.querySelectorAll('iframe[src]');
    if(frames.length===1&&!anchors.length) {
      const frame=frames[0],src=https(frame.getAttribute('src'));
      if(!src||frame.hasAttribute('srcdoc'))throw Error('শুধু HTTPS iframe embed সমর্থিত।');
      return normalizeAd({type:'iframe',src,height:frame.getAttribute('height')});
    }
    if(anchors.length===1&&!frames.length) {
      const a=anchors[0],link=https(a.getAttribute('href')),img=a.querySelector('img');
      const image=img?https(img.getAttribute('src')):'';
      if(!link||(img&&!image))throw Error('বিজ্ঞাপনের link এবং image অবশ্যই HTTPS হতে হবে।');
      return normalizeAd({type:'sponsor',link,image,label:img?.getAttribute('alt')||a.textContent||'Sponsored link'});
    }
    throw Error('Responsive AdSense code, একটি HTTPS affiliate link, banner link (<a><img>) অথবা HTTPS iframe দিন। Arbitrary script সমর্থিত নয়।');
  }
  const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function codeFor(value) {
    const ad=normalizeAd(value);
    if(!ad)return '';
    if(ad.type==='adsense')return '<ins class="adsbygoogle" style="display:block" data-ad-client="'+ad.client+'" data-ad-slot="'+ad.slot+'" data-ad-format="auto" data-full-width-responsive="true"></ins>';
    if(ad.type==='iframe')return '<iframe src="'+esc(ad.src)+'" height="'+ad.height+'"></iframe>';
    return '<a href="'+esc(ad.link)+'">'+(ad.image?'<img src="'+esc(ad.image)+'" alt="'+esc(ad.label)+'">':esc(ad.label))+'</a>';
  }
  window.ORAds={KEY,SLOTS,normalize,normalizeAd,parse,codeFor,https};
  const mounts=[...document.querySelectorAll('[data-or-ad-slot]')];
  if(!mounts.length)return; // Admin/checkout/private screens must never load ad networks.
  let config,googleClient='';
  const lang=()=>document.documentElement.lang==='bn';
  const label=ad=>ad.type==='sponsor'?(lang()?'স্পনসরড লিংক':'Sponsored links'):(lang()?'বিজ্ঞাপন':'Advertisements');
  function node(tag,cls){const e=document.createElement(tag);if(cls)e.className=cls;return e;}
  function loadGoogle(client){
    if(googleClient&&googleClient!==client)throw Error('Only one AdSense publisher account is supported.');
    googleClient=client;
    if(!document.querySelector('script[data-or-google-ads]')){
      const s=node('script');s.async=true;s.crossOrigin='anonymous';s.dataset.orGoogleAds='true';
      s.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+client;
      document.head.appendChild(s);
    }
  }
  const visibleContent=host=>{
    if(host.closest('[hidden]:not([data-or-ad-slot])'))return false;
    if(['home_new','collection_end'].includes(host.dataset.orAdSlot)){
      const grid=document.getElementById('productGrid');
      if(!grid?.querySelector('[data-product]'))return false;
    }
    return true;
  };
  function render(host,ad){
    const title=node('span','or-ad-label');title.textContent=label(ad);
    const box=node('div','or-ad-body');host.replaceChildren(title,box);
    host.setAttribute('aria-label',title.textContent);host.dataset.orAdType=ad.type;
    host.hidden=false;
    document.addEventListener('or:languagechange',()=>{title.textContent=label(ad);host.setAttribute('aria-label',title.textContent)});
    let started=false;
    function fill(){
      if(started||host.hidden||!visibleContent(host))return;
      started=true;
      if(ad.type==='sponsor'){
        const a=node('a','or-ad-sponsor');a.href=ad.link;a.target='_blank';a.rel='sponsored noopener noreferrer';a.setAttribute('aria-label',ad.label);
        if(ad.image){const img=node('img');img.src=ad.image;img.alt=ad.label;img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';img.onerror=()=>{a.replaceChildren(document.createTextNode(ad.label));a.classList.add('or-ad-text')};a.append(img)}
        else {a.textContent=ad.label;a.classList.add('or-ad-text')}
        box.append(a);
      } else if(ad.type==='iframe'){
        const frame=node('iframe');frame.title=title.textContent;frame.setAttribute('sandbox','allow-scripts allow-popups');frame.referrerPolicy='strict-origin-when-cross-origin';frame.loading='lazy';frame.height=String(ad.height);frame.src=ad.src;box.append(frame);
      } else {
        const ins=node('ins','adsbygoogle');ins.style.display='block';ins.dataset.adClient=ad.client;ins.dataset.adSlot=ad.slot;ins.dataset.adFormat='auto';ins.dataset.fullWidthResponsive='true';box.append(ins);
        try {loadGoogle(ad.client);(window.adsbygoogle=window.adsbygoogle||[]).push({});}catch{host.hidden=true;}
        // Unfilled units do not leave an empty ad card.
        new MutationObserver(()=>{if(ins.dataset.adStatus==='unfilled'){host.hidden=true;host.dataset.orAdUnfilled='true'}}).observe(ins,{attributes:true,attributeFilter:['data-ad-status']});
      }
    }
    if('IntersectionObserver' in window){
      const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){fill();if(started)observer.disconnect()}},{rootMargin:'180px 0px'});
      observer.observe(host);
    }else fill();
  }
  async function init(){
    try{
      if(!window.ORStoreDisplay)return;
      const data=await window.ORStoreDisplay.get();
      config=normalize(JSON.parse(data[KEY]||'{}'));
      if(!config.enabled)return;
      for(const host of mounts){
        const row=config.slots[host.dataset.orAdSlot],ad=row?.ad;
        if(!row?.enabled||!ad||(ad.type!=='sponsor'&&!config.networkReady))continue;
        let rendered=false;
        const check=()=>{
          const visible=visibleContent(host);
          if(visible&&!rendered){rendered=true;render(host,ad)}
          else if(rendered&&host.dataset.orAdUnfilled!=='true')host.hidden=!visible;
        };
        check();
        const parent=host.closest('#productExtras'),grid=['home_new','collection_end'].includes(host.dataset.orAdSlot)?document.getElementById('productGrid'):null;
        if(parent||grid){const observer=new MutationObserver(check);if(parent)observer.observe(parent,{attributes:true,attributeFilter:['hidden']});if(grid)observer.observe(grid,{childList:true,subtree:true})}
      }
    }catch(e){console.warn('Advertising settings unavailable:',e?.message||e)}
  }
  init();
})();
