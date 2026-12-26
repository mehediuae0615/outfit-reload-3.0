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
  const seen=new WeakSet(),watched=new WeakSet();
  const selector=[
    '.product-card','#shop-categories .category-card','.section-heading','.or-category-heading',
    '.customer-reviews .review-card','.standalone-related-card','#wishlistGrid .item',
    '#product:not([hidden]) .buy-panel','#product:not([hidden]) .gallery','.standalone-review-panel h2','.standalone-related-panel h2',
    '.or-recent-heading','.or-recent-grid > *','.or-look-card','.or-premium-section-heading',
    '.or-edit-intro','.or-edit-view','.collection-intro','.collection-hero','.category-links',
    '.or-collection-tools','.collection-note','.newsletter > div','.newsletter > form','.track-order-inner > *',
    'body > footer > .footer-brand','body > footer > .footer-links','.page-hero',
    '.order-card','.ca-shortcut','.ca-section-heading','.ca-section-head','.ca-promo',
    '.ca-loyalty-card','.ca-settings-row'
  ].join(',');
  const isCard=el=>el.matches('.product-card,.category-card,.standalone-related-card,.or-recent-grid > *,#wishlistGrid .item,.or-look-card,.review-card,.ca-shortcut');
  const blocked=el=>el.closest('#shop-categories[data-or-categories-state="loading"],[hidden],.checkout-backdrop,.bag-backdrop,.detail-backdrop,.ca-modal-backdrop');
  function enter(el,delay=0){
    if(seen.has(el))return;
    seen.add(el);
    if(reduce())return;
    if(el.matches('.section-heading'))el.classList.add('or-vibe-visible');
    const card=isCard(el),heading=el.matches('.section-heading,.or-category-heading,.or-recent-heading,.or-edit-intro,.or-premium-section-heading');
    animate(el,[
      {opacity:card?.20:.30,transform:card?'translate3d(0,28px,0) scale(.965)':heading?'translate3d(0,26px,0)':'translate3d(0,22px,0)'},
      {opacity:1,transform:'translate3d(0,0,0) scale(1)'}
    ],{duration:card?580:690,delay,easing:'cubic-bezier(.18,.8,.2,1)',fill:'backwards'});
  }
  const io='IntersectionObserver' in window?new IntersectionObserver(entries=>{
    const visible=entries.filter(e=>e.isIntersecting).sort((a,b)=>a.boundingClientRect.top-b.boundingClientRect.top||a.boundingClientRect.left-b.boundingClientRect.left);
    visible.forEach((entry,i)=>{
      const el=entry.target;if(blocked(el))return;
      io.unobserve(el);enter(el,isCard(el)?Math.min(i,4)*55:0);
    });
  },{threshold:.055}):null;
  function register(root,initial=false){
    if(!root||root.nodeType!==1||!io)return;
    const nodes=[...(root.matches(selector)?[root]:[]),...root.querySelectorAll(selector)];
    for(const el of nodes){
      if(watched.has(el)||blocked(el))continue;
      watched.add(el);
      const r=el.getBoundingClientRect();
      if(initial&&r.top<innerHeight&&r.bottom>0){seen.add(el);if(el.matches('.section-heading'))el.classList.add('or-vibe-visible');continue}
      io.observe(el);
    }
  }
  register(body,true);
  if(io){
    new MutationObserver(records=>{
      for(const record of records){
        if(record.type==='attributes'){register(record.target);continue}
        for(const node of record.removedNodes){if(node.nodeType!==1)continue;io.unobserve(node);watched.delete(node);for(const el of node.querySelectorAll(selector)){io.unobserve(el);watched.delete(el)}}
        for(const node of record.addedNodes)register(node);
      }
    }).observe(body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','data-or-categories-state']});
  }

  // Scroll-linked accents: no scroll hijacking, no page masking, no forced scroll speed.
  const meter=document.createElement('div');meter.className='or-scroll-meter';meter.setAttribute('aria-hidden','true');
  const line=document.createElement('i');meter.append(line);body.prepend(meter);
  const hero=$('homeHero');
  let scrollFrame=0,heroPlayed=false;
  function updateScroll(){
    scrollFrame=0;
    const height=Math.max(1,document.documentElement.scrollHeight-innerHeight);
    line.style.transform='scaleX('+Math.max(0,Math.min(1,scrollY/height))+')';
    if(hero){
      const r=hero.getBoundingClientRect();
      const progress=reduce()?0:Math.max(0,Math.min(1,-r.top/Math.max(r.height,1)));
      hero.style.setProperty('--or-hero-depth',(1+progress*.045).toFixed(3));
    }
  }
  function scheduleScroll(){if(!scrollFrame)scrollFrame=requestAnimationFrame(updateScroll)}
  window.addEventListener('scroll',scheduleScroll,{passive:true});window.addEventListener('resize',scheduleScroll,{passive:true});
  if('ResizeObserver' in window)new ResizeObserver(scheduleScroll).observe(body);
  scheduleScroll();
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
