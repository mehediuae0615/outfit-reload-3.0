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
  const selector='.product-card, #shop-categories .category-card, .section-heading, .customer-reviews .review-card, .standalone-related-card, #wishlistGrid .item, #product:not([hidden]), .standalone-review-panel';
  const enter=(el)=>{
    if(seen.has(el))return;
    seen.add(el);
    // Content remains visible even if JS, the animation API, or reduced motion is active.
    animate(el,[{opacity:.78,transform:'translate3d(0,10px,0)'},{opacity:1,transform:'translate3d(0,0,0)'}],{duration:340, easing:ease});
  };
  const io='IntersectionObserver' in window?new IntersectionObserver(entries=>{
    for(const entry of entries){if(entry.isIntersecting){io.unobserve(entry.target);enter(entry.target)}}
  },{threshold:.05}):null;
  function register(root,initial=false){
    if(!root||root.nodeType!==1||!io)return;
    const nodes=[...(root.matches(selector)?[root]:[]),...root.querySelectorAll(selector)];
    for(const el of nodes){
      if(watched.has(el)||el.closest('#shop-categories[data-or-categories-state="loading"],[hidden],.checkout-backdrop,.bag-backdrop,.detail-backdrop'))continue;
      watched.add(el);
      const r=el.getBoundingClientRect();
      if(initial&&r.top<innerHeight&&r.bottom>0){seen.add(el);continue}
      io.observe(el);
    }
  }
  register(body,true);
  if(io){
    new MutationObserver(records=>{
      for(const record of records){
        if(record.type==='attributes'){register(record.target);continue}
        for(const node of record.removedNodes){if(node.nodeType!==1)continue;io.unobserve(node);for(const el of node.querySelectorAll(selector))io.unobserve(el)}
        for(const node of record.addedNodes)register(node);
      }
    }).observe(body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','data-or-categories-state']});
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
    announce('Added to bag');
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
  try{if(sessionStorage.getItem('or_added_to_bag')==='1'){sessionStorage.removeItem('or_added_to_bag');announce('Added to bag');pulse(cartTarget())}}catch{}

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
