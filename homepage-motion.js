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
  // Reversible viewport-linked choreography — every frame is a function of position,
  // never a one-shot animation. Layout positions are measured before visual transforms.
  const items=new Map();
  const selector=[
    '.product-card','#shop-categories .category-card','.section-heading','.or-category-heading',
    '.customer-reviews .review-card','.standalone-related-card','#wishlistGrid .item',
    '.standalone-review-panel h2','.standalone-related-panel h2',
    '.or-recent-heading','.or-recent-grid > *','.or-look-card','.or-premium-section-heading',
    '.or-edit-intro','.or-edit-view','.collection-intro','.collection-hero',
    '.or-collection-tools','.collection-note','.page-hero'
  ].join(',');
  const isCard=el=>el.matches('.product-card,.category-card,.standalone-related-card,.or-recent-grid > *,#wishlistGrid .item,.or-look-card,.review-card');
  const blocked=el=>el.closest('#shop-categories[data-or-categories-state="loading"],[hidden],.checkout-backdrop,.bag-backdrop,.detail-backdrop,.ca-modal-backdrop');
  const clamp=n=>Math.max(0,Math.min(1,n));
  const smooth=n=>n*n*(3-2*n);
  const motionMedia=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const header=body.querySelector('.site-header'),bottomNav=body.querySelector('.mobile-bottom-nav');
  let sequence=0;
  function register(root){
    if(!root||root.nodeType!==1)return;
    const nodes=[...(root.matches(selector)?[root]:[]),...root.querySelectorAll(selector)];
    for(const el of nodes){
      if(items.has(el))continue;
      // Don't compound transforms when a grid's item is itself a selected card.
      if(el.parentElement?.closest(selector))continue;
      const card=isCard(el),index=sequence++;
      items.set(el,{card,index,key:''});
      el.classList.add('or-flow-item');
      if(card)el.classList.add('or-flow-card');
      if(el.matches('.section-heading'))el.classList.add('or-vibe-visible');
    }
  }
  function unregister(root){
    if(!root||root.nodeType!==1||root.isConnected)return;
    for(const el of [root,...root.querySelectorAll('.or-flow-item')])items.delete(el);
  }
  function layoutTop(el){
    let y=0;
    for(let node=el;node;node=node.offsetParent)y+=node.offsetTop;
    return y;
  }
  function viewport(){
    const vv=window.visualViewport;
    const top=vv?.pageTop??scrollY;
    const offset=vv?.offsetTop??0;
    let lo=offset,hi=offset+(vv?.height??innerHeight);
    // Motion starts at the actual visible edge, not behind sticky navigation.
    if(header){const b=header.getBoundingClientRect();if(b.height&&b.top<=lo+4&&b.bottom>lo)lo=Math.min(hi-100,b.bottom)}
    if(bottomNav){const b=bottomNav.getBoundingClientRect();if(b.height&&b.bottom>=hi-4&&b.top<hi)hi=Math.max(lo+100,b.top)}
    return {top:top+lo-offset,bottom:top+hi-offset,height:Math.max(100,hi-lo)};
  }
  function pose(top,height,view,card,index){
    const side=index%2===0?-1:1,variant=index%3;
    // A small column stagger lets each card bloom individually.
    const travel=Math.max(card?105:64,Math.min(view.height*(card?.65:.33),height*(card?.90:1.4)+(card?side*22:0)));
    const fromBottom=clamp((view.bottom-top)/travel);
    const fromTop=clamp((top+height-view.top)/travel);
    const edge=1-smooth(Math.min(fromBottom,fromTop));
    if(edge<.002)return null;
    const direction=fromBottom<fromTop?1:-1;
    if(!card)return {y:direction*26*edge,x:0,scale:1-.035*edge,rotate:0,alpha:1-.15*edge,zoom:1};
    // Three related movements: bloom, float/tilt and a soft sideways sweep.
    return {
      y:direction*[48,68,41][variant]*edge,
      x:side*[3,5,10][variant]*edge,
      scale:1-[.26,.18,.22][variant]*edge,
      rotate:side*[1.7,3.6,2.5][variant]*edge,
      alpha:1-.43*edge,
      zoom:1+.16*edge
    };
  }
  function applyPose(el,state,p){
    const key=p?[p.x,p.y,p.scale,p.rotate,p.alpha,p.zoom].map(n=>n.toFixed(3)).join('|'):'rest';
    if(state.key===key)return;
    state.key=key;
    if(!p){el.classList.remove('or-flow-active');return}
    el.style.setProperty('--or-flow-x',p.x.toFixed(2)+'px');
    el.style.setProperty('--or-flow-y',p.y.toFixed(2)+'px');
    el.style.setProperty('--or-flow-scale',p.scale.toFixed(4));
    el.style.setProperty('--or-flow-rotate',p.rotate.toFixed(2)+'deg');
    el.style.setProperty('--or-flow-alpha',p.alpha.toFixed(3));
    el.style.setProperty('--or-flow-zoom',p.zoom.toFixed(3));
    el.classList.add('or-flow-active');
  }
  function updateProducts(){
    const view=viewport(),updates=[],off=motionMedia?.matches;
    for(const [el,state] of items){
      if(!el.isConnected){items.delete(el);continue}
      if(off||blocked(el)||!el.offsetHeight){updates.push([el,state,null]);continue}
      const top=layoutTop(el),h=el.offsetHeight;
      if(top+h<view.top-100||top>view.bottom+100){updates.push([el,state,null]);continue}
      const focused=el.matches(':focus-visible')||!!el.querySelector(':focus-visible');
      updates.push([el,state,focused?null:pose(top,h,view,state.card,state.index)]);
    }
    // Batch reads above and writes below; the transforms cannot change grid layout.
    for(const [el,state,p] of updates)applyPose(el,state,p);
  }
  register(body);
  new MutationObserver(records=>{
    for(const record of records){
      if(record.type==='attributes'){register(record.target);continue}
      for(const node of record.removedNodes)unregister(node);
      for(const node of record.addedNodes)register(node);
    }
    scheduleScroll();
  }).observe(body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','data-or-categories-state']});

  // Scroll-linked accents: no scroll hijacking, no page masking, no forced scroll speed.
  const meter=document.createElement('div');meter.className='or-scroll-meter';meter.setAttribute('aria-hidden','true');
  const line=document.createElement('i');meter.append(line);body.prepend(meter);
  const hero=$('homeHero');
  let scrollFrame=0,heroPlayed=false;
  function updateScroll(){
    scrollFrame=0;
    updateProducts();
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
  window.visualViewport?.addEventListener('resize',scheduleScroll,{passive:true});
  window.visualViewport?.addEventListener('scroll',scheduleScroll,{passive:true});
  motionMedia?.addEventListener?.('change',scheduleScroll);
  body.addEventListener('focusin',scheduleScroll);body.addEventListener('focusout',scheduleScroll);
  window.addEventListener('load',scheduleScroll);
  document.fonts?.ready.then(scheduleScroll).catch(()=>{});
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
