/* Shared customer navigation. Keep the original link/button nodes and cart handlers. */
(() => {
  'use strict';
  const dock = document.querySelector('body:not(.admin-body) :is(.ca-mobile-nav,.mobile-bottom-nav)');
  if (!dock || dock.classList.contains('or-dock')) return;
  // Some browsers skip the native transition (for instance on a slow navigation).
  const main = document.querySelector('body > main');
  if (main) {
    const arrive = () => {
      if (!document.activeViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches)
        main.classList.add('or-page-enter');
    };
    // A deferred script can run after pagereveal when the document paints early.
    arrive();
    window.addEventListener('pagereveal',e=>{
      if (e.viewTransition) main.classList.remove('or-page-enter');
      else arrive();
    });
    window.addEventListener('pagehide',()=>main.classList.remove('or-page-enter'));
  }
  const account = dock.classList.contains('ca-mobile-nav');
  const items = [...dock.querySelectorAll('a,button')];
  if (account ? items.length !== 5 : items.length !== 4) return;
  if (!account) {
    const orders = document.createElement('a');
    orders.href = items[3].href.split('#')[0] + '#ordersSection';
    items.splice(3,0,orders);
    [items[1],items[2]] = [items[2],items[1]];
  } else {
    items[2].id = 'mobileCartButton';
  }
  const tabs = [
    ['Home','হোম','M3 10 12 3l9 7v10h-6v-6H9v6H3z'],
    ['Wishlist','উইশলিস্ট','M12 21C10 19 2 14 2 8.5A5.5 5.5 0 0 1 12 5.5 5.5 5.5 0 0 1 22 8.5C22 14 14 19 12 21Z'],
    ['Cart','কার্ট','M2 4h3l2.2 11h11l2-8H6M10 20a1 1 0 1 1-2 0 1 1 0 1 1 2 0M19 20a1 1 0 1 1-2 0 1 1 0 1 1 2 0'],
    ['Orders','অর্ডার','M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5'],
    ['Profile','প্রোফাইল','M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0']
  ];
  const saved = items.findIndex(a=>a.hasAttribute('aria-current'));
  const track = document.createElement('div');
  track.className = 'or-track';
  track.dataset.orNoTranslate = '1';
  track.innerHTML = '<i class="or-cursor" aria-hidden="true"></i>';
  items.forEach((el,i)=>{
    el.classList.remove('active');
    el.classList.add('or-stop');
    el.removeAttribute('aria-label');
    el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+tabs[i][2]+'"/></svg><span class="or-caption"></span>';
    track.append(el);
  });
  dock.replaceChildren(track);
  dock.classList.add('or-dock');
  function translate() {
    const bn = document.documentElement.lang === 'bn';
    items.forEach((el,i)=>el.querySelector('.or-caption').textContent=tabs[i][bn ? 1 : 0]);
  }
  translate();
  document.addEventListener('or:languagechange',translate);
  const cart = items[2];
  function select(index) {
    track.style.setProperty('--slot',index);
    items.forEach((el,i)=>el.classList.toggle('or-current',i===index));
  }
  const dashboard = document.getElementById('dashboardPanel');
  function sync() {
    const index = account ? (location.hash === '#ordersSection' ? 3 : location.hash === '#wishlistSection' ? 1 : 4) : saved;
    items.forEach((el,i)=>i===index ? el.setAttribute('aria-current','page') : el.removeAttribute('aria-current'));
    select(cart.getAttribute('aria-expanded')==='true' ? 2 : Math.max(0,index));
  }
  sync();
  new MutationObserver(sync).observe(cart,{attributes:true,attributeFilter:['aria-expanded']});
  window.addEventListener('pageshow',sync);
  window.addEventListener('hashchange',sync);
  dock.addEventListener('click',e=>{
    const i = items.indexOf(e.target.closest('.or-stop'));
    if(i<0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    if(account && dashboard?.hidden && i>=3) {
      if(location.hash !== items[i].hash) history.replaceState(history.state,'',items[i].hash);
      sync();
    } else if (!e.defaultPrevented) select(i);
  });
  if (dashboard) {
    // The orders panel may still be hidden when an incoming deep link resolves.
    const revealOrders = () => {
      if(!dashboard.hidden && location.hash==='#ordersSection')
        requestAnimationFrame(()=>document.getElementById('ordersSection')?.scrollIntoView({behavior:'instant'}));
    };
    new MutationObserver(revealOrders).observe(dashboard,{attributes:true,attributeFilter:['hidden']});
    revealOrders();
  }
  if(!account) return;
  const panel=document.getElementById('authPanel');
  if(!panel) return;
  const eyes=[];
  panel.querySelectorAll('input[type=password]').forEach(input=>{
    const label=input.closest('label');
    const row=document.createElement('div');
    row.className='or-secret';
    input.id='or-'+input.autocomplete+'-'+input.name;
    label.htmlFor=input.id;
    label.after(row);
    row.append(input);
    const button=document.createElement('button');
    button.type='button';
    button.setAttribute('aria-controls',input.id);
    button.dataset.orNoTranslate='1';
    button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12S5 5 12 5s10 7 10 7-3 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/><path class="or-slash" d="m3 3 18 18"/></svg>';
    row.append(button);
    const update=()=>{
      const hidden=input.type==='password';
      button.setAttribute('aria-label',document.documentElement.lang==='bn' ? (hidden?'পাসওয়ার্ড দেখুন':'পাসওয়ার্ড লুকান') : (hidden?'Show password':'Hide password'));
    };
    button.onclick=()=>{input.type=input.type==='password'?'text':'password'; update()};
    eyes.push(()=>{input.type='password';update()});
    document.addEventListener('or:languagechange',update);
    update();
  });
  const forms = [...panel.querySelectorAll('form')];
  const tabsUI = [...panel.querySelectorAll('.ca-tabs button')];
  function reflect() {
    eyes.forEach(reset=>reset());
    tabsUI.forEach((b,i)=>b.setAttribute('aria-pressed',String(!forms[i].hidden)));
  }
  reflect();
  const observer=new MutationObserver(reflect);
  [panel,...forms].forEach(f=>observer.observe(f,{attributes:true,attributeFilter:['hidden']}));
  window.addEventListener('pagehide',reflect);
})();
/* Outfit Reload — shared, non-blocking storefront motion. */
(() => {
  'use strict';
  const body=document.body;
  if(!body||body.classList.contains('admin-body'))return;
  const $=id=>document.getElementById(id);
  const reduce=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const animate=(el,frames,options)=>{
    if(!el||reduce()||typeof el.animate!=='function')return null;
    try{return el.animate(frames,options)}catch{return null}
  };
  const ease='cubic-bezier(.22,.72,.23,1)';
  // Let the browser find new cards. Scrolling never needs a grid-wide layout pass.
  const selector=[
    '.product-card','#shop-categories .category-card','.section-heading','.or-category-heading',
    '.customer-reviews .review-card','.standalone-related-card','#wishlistGrid .item',
    '.standalone-review-panel h2','.standalone-related-panel h2',
    '.or-recent-heading','.or-recent-grid > *','.or-look-card','.or-premium-section-heading',
    '.or-edit-intro','.or-edit-view','.collection-intro','.collection-hero',
    '.or-collection-tools','.collection-note','.page-hero'
  ].join(',');
  const seen=new WeakSet();
  const reveal='IntersectionObserver' in window ? new IntersectionObserver(entries=>{
    for(const entry of entries){
      const el=entry.target;
      if(!entry.isIntersecting||!el.isConnected||seen.has(el))continue;
      reveal.unobserve(el);
      seen.add(el);
      // Keep the initial viewport, restored scroll positions and keyboard focus stable.
      if(!entry.rootBounds||entry.boundingClientRect.top<entry.rootBounds.bottom-96||
         el.matches(':focus-within')||reduce())continue;
      animate(el,[
        {translate:'0 10px',opacity:.80},
        {translate:'0 0',opacity:1}
      ],{duration:230,easing:ease});
    }
  }):null;
  function watch(root,adding){
    if(root.nodeType!==1)return;
    function visit(el){
      if(!adding){reveal?.unobserve(el);return}
      if(el.matches('.section-heading'))el.classList.add('or-vibe-visible');
      if(!reveal||seen.has(el)||el.parentElement?.closest(selector))return;
      reveal.observe(el);
    }
    if(root.matches(selector))visit(root);
    if(root.childElementCount)root.querySelectorAll(selector).forEach(visit);
  }
  watch(body,true);
  new MutationObserver(records=>{
    for(const record of records){
      for(const node of record.removedNodes)if(!node.isConnected)watch(node,false);
      for(const node of record.addedNodes)if(node.isConnected)watch(node,true);
    }
  }).observe(body,{childList:true,subtree:true});

  // Native scroll progress where supported. No JavaScript scroll listener.
  if(window.CSS?.supports('animation-timeline: scroll(root block)')){
    const meter=document.createElement('div');
    meter.className='or-scroll-meter';
    meter.setAttribute('aria-hidden','true');
    meter.append(document.createElement('i'));
    body.prepend(meter);
  }
  const hero=$('homeHero');
  let heroPlayed=false;
  if(hero){
    function heroReady(){
      if(heroPlayed||hero.dataset.orHeroState!=='ready')return;
      heroPlayed=true;const image=hero.querySelector('.is-active img');
      if(image&&!reduce())animate(image,[{opacity:.4,scale:'1.045'},{opacity:1,scale:'1'}],{duration:750,easing:ease});
    }
    new MutationObserver(heroReady).observe(hero,{attributes:true,attributeFilter:['data-or-hero-state']});heroReady();
  }

  // A small, truthful confirmation after cart storage has succeeded.
  let toastTimer,toast;
  function announce(message){
    if(!toast){
      toast=document.createElement('div');toast.className='or-shop-toast';toast.setAttribute('role','status');
      toast.innerHTML='<span class="or-toast-check" aria-hidden="true">✓</span><span class="or-toast-text"></span>';
      body.appendChild(toast);
    }
    toast.querySelector('.or-toast-text').textContent=message;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('is-visible'),2200);
  }
  function pulse(el){animate(el,[{transform:'scale(1)'},{transform:'scale(1.16)',offset:.4},{transform:'scale(1)'}],{duration:320,easing:ease})}
  function cartTarget(){
    const mobile=$('mobileCartButton'),header=$('bagButton');
    return [mobile,header].find(el=>el&&el.getBoundingClientRect().width>0);
  }
  function addedToBag(source){
    const target=cartTarget();
    announce(document.documentElement.lang==='bn'?'ব্যাগে যোগ হয়েছে':'Added to bag');
    if(!target)return;
    const a=source?.getBoundingClientRect(),b=target.getBoundingClientRect();
    if(reduce()||!a?.width||!a.height||!source?.currentSrc||!a.bottom||a.bottom<0||a.top>innerHeight){pulse(target);return}
    const flyer=document.createElement('img');flyer.src=source.currentSrc;flyer.alt='';flyer.setAttribute('aria-hidden','true');flyer.className='or-cart-flyer';
    const w=Math.min(90,a.width),h=Math.min(112,a.height),x=a.left+(a.width-w)/2,y=Math.max(0,Math.min(innerHeight-h,a.top+(a.height-h)/2));
    Object.assign(flyer.style,{width:w+'px',height:h+'px',left:x+'px',top:y+'px'});
    body.appendChild(flyer);
    const dx=b.left+b.width/2-x-w/2,dy=b.top+b.height/2-y-h/2;
    const motion=animate(flyer,[{transform:'translate3d(0,0,0) scale(1)',opacity:.94},{transform:`translate3d(${dx}px,${dy}px,0) scale(.12)`,opacity:.12}],{duration:420,easing:ease});
    if(motion)motion.finished.catch(()=>{}).finally(()=>{flyer.remove();pulse(target)});
    else{flyer.remove();pulse(target)}
  }
  window.ORMotion={addedToBag};
  try{if(sessionStorage.getItem('or_added_to_bag')==='1'){sessionStorage.removeItem('or_added_to_bag');announce(document.documentElement.lang==='bn'?'ব্যাগে যোগ হয়েছে':'Added to bag');pulse(cartTarget())}}catch{}

  body.addEventListener('click',event=>{
    const heart=event.target.closest?.('[data-wishlist]');
    if(heart){
      // Read the actual state after the existing app handler, not before validation.
      requestAnimationFrame(()=>{
        if(heart.isConnected&&heart.classList.contains('active'))pulse(heart);
        else if(heart.isConnected)animate(heart,[{transform:'scale(.87)'},{transform:'scale(1)'}],{duration:220,easing:ease});
      });
    }
  },true);

  const bagCount=$('bagCount'),mobileCart=$('mobileCartButton'),drawer=$('bagDrawer');
  if(mobileCart){
    let badge=mobileCart.querySelector('.or-mobile-cart-count');
    if(!badge){badge=document.createElement('span');badge.className='or-mobile-cart-count';badge.setAttribute('aria-hidden','true');badge.hidden=true;mobileCart.appendChild(badge)}
    const update=()=>{
      let count=Number(bagCount?.textContent||0);
      if(!bagCount){try{count=JSON.parse(sessionStorage.getItem('or_cart')||'[]').reduce((n,x)=>n+Number(x.qty||0),0)}catch{}}
      badge.textContent=count>99?'99+':String(count);badge.hidden=!count;
      mobileCart.setAttribute('aria-label',count?`Open cart, ${count} items`:'Open cart');
    };
    update();if(bagCount)new MutationObserver(update).observe(bagCount,{childList:true,characterData:true,subtree:true});
    if(drawer){
      const sync=()=>mobileCart.setAttribute('aria-expanded',String(drawer.classList.contains('open')));
      mobileCart.setAttribute('aria-controls','bagDrawer');sync();
      new MutationObserver(sync).observe(drawer,{attributes:true,attributeFilter:['class']});
    }
  }
  // The subtotal animates only when its numerical value changes.
  const subtotal=$('bagSubtotal');
  if(subtotal){
    let previous=subtotal.textContent;
    new MutationObserver(()=>{const next=subtotal.textContent;if(next!==previous){previous=next;if(drawer?.classList.contains('open'))animate(subtotal,[{opacity:.6,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:220,easing:ease})}}).observe(subtotal,{subtree:true,childList:true,characterData:true});
  }
  // Only animate an already loaded image in the quick-view gallery.
  $('detailImage')?.addEventListener('load',event=>animate(event.currentTarget,[{opacity:.66},{opacity:1}],{duration:220,easing:'ease-out'}));
})();
