(() => {
  const track=document.getElementById('heroSlides');
  const dots=document.getElementById('heroDots');
  const root=document.getElementById('homeHero');
  if(!track||!dots||!root)return;
  if(!root.dataset.orHeroState)root.dataset.orHeroState='loading';
  const initialCategories=document.getElementById('shop-categories');
  if(initialCategories&&!initialCategories.dataset.orCategoriesState)initialCategories.dataset.orCategoriesState='loading';
  let slides=[],index=0,timer=null,transitionTimer=null,interval=5000,animation='fade',duration=850;
  const safeUrl=(v)=>{if(!v)return '';try{const u=new URL(v,location.href);return ['http:','https:'].includes(u.protocol)?u.href:''}catch{return ''}};
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function render(){
    root.dataset.animation=animation;
    root.style.setProperty('--or-hero-duration',`${duration}ms`);
    track.innerHTML=slides.map((s,n)=>`<a class="or-hero-slide${n===index?' is-active':''}" href="${esc(safeUrl(s.link||'collections.htm')||'collections.htm')}" aria-label="${esc(s.alt||'Explore collection')}" tabindex="${n===index?0:-1}" aria-hidden="${n!==index}"><img src="${esc(safeUrl(s.image))}" alt="${esc(s.alt||'Featured fashion')}" ${n===0?'fetchpriority="high" decoding="async"':'loading="eager" decoding="async"'}></a>`).join('');
    dots.innerHTML=slides.map((s,n)=>`<button type="button" class="or-hero-dot${n===index?' is-active':''}" aria-label="Go to slide ${n+1}" data-slide="${n}"></button>`).join('');
    dots.querySelectorAll('[data-slide]').forEach(b=>b.addEventListener('click',()=>{show(Number(b.dataset.slide));restart()}));
  }
  function show(n){
    if(!slides.length)return;
    const images=track.querySelectorAll('.or-hero-slide img'),step=n<index?-1:1;
    let next=(n+slides.length)%slides.length;
    for(let i=0;i<slides.length;i++){
      if(images[next]?.complete&&images[next].naturalWidth)break;
      next=(next+step+slides.length)%slides.length;
    }
    if(!images[next]?.naturalWidth)return;
    const old=index;if(next===old)return;index=next;
    track.querySelectorAll('.or-hero-slide').forEach((el,k)=>{el.classList.toggle('is-active',k===index);el.classList.toggle('was-active',k===old&&old!==index);el.tabIndex=k===index?0:-1;el.setAttribute('aria-hidden',String(k!==index))});
    dots.querySelectorAll('.or-hero-dot').forEach((el,k)=>el.classList.toggle('is-active',k===index));
    clearTimeout(transitionTimer);transitionTimer=window.setTimeout(()=>track.querySelectorAll('.was-active').forEach(el=>el.classList.remove('was-active')),duration+40);
  }
  function restart(){clearInterval(timer);if(!document.hidden&&!root.contains(document.activeElement)&&slides.length>1&&!matchMedia('(prefers-reduced-motion: reduce)').matches)timer=setInterval(()=>show(index+1),interval)}
  root.querySelector('.or-hero-prev')?.addEventListener('click',()=>{show(index-1);restart()});
  root.querySelector('.or-hero-next')?.addEventListener('click',()=>{show(index+1);restart()});
  root.addEventListener('mouseenter',()=>clearInterval(timer));
  root.addEventListener('mouseleave',restart);
  root.addEventListener('touchstart',()=>clearInterval(timer),{passive:true});
  root.addEventListener('touchend',restart,{passive:true});
  root.addEventListener('focusin',()=>clearInterval(timer));
  root.addEventListener('focusout',()=>setTimeout(restart,0));
  document.addEventListener('visibilitychange',restart);
  let swipe=null,suppressClickUntil=0;
  track.addEventListener('touchstart',e=>{if(e.touches.length===1)swipe={x:e.touches[0].clientX,y:e.touches[0].clientY}},{passive:true});
  track.addEventListener('touchcancel',()=>{swipe=null;restart()},{passive:true});
  track.addEventListener('touchend',e=>{
    if(!swipe||!e.changedTouches.length)return;
    const dx=e.changedTouches[0].clientX-swipe.x,dy=e.changedTouches[0].clientY-swipe.y;swipe=null;
    if(Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy)*1.4){suppressClickUntil=Date.now()+350;show(index+(dx<0?1:-1))}
  },{passive:true});
  track.addEventListener('click',e=>{if(Date.now()<suppressClickUntil){e.preventDefault();e.stopPropagation()}},true);
  const categories=document.getElementById('shop-categories');
  const parse=(value,fallback)=>{try{return value?JSON.parse(value):fallback}catch{return fallback}};
  function categoryState(state){
    if(!categories)return;
    categories.dataset.orCategoriesState=state;
    categories.removeAttribute('aria-busy');
    categories.querySelector('.or-category-viewport')?.removeAttribute('inert');
    if(state==='ready')window.dispatchEvent(new CustomEvent('outfit:categories-ready'));
  }
  function heroState(state){
    root.dataset.orHeroState=state;
    root.removeAttribute('aria-busy');
    if(state==='ready')restart();
  }
  function applyCategories(settings){
    const grid=categories?.querySelector('.category-grid');
    if(!grid)return;
    const cfg=parse(settings.homepage_categories,{});
    const items=Array.isArray(cfg)?cfg:(Array.isArray(cfg?.items)?cfg.items:[]);
    const layout=cfg?.layout||{};
    const cols=Math.max(2,Math.min(4,Number(layout.desktopCols)||4)),mobile=Math.max(1,Math.min(2,Number(layout.mobileCols)||2));
    const shape=Math.max(.65,Math.min(1.4,Number(layout.shape)||.82)),gap=Math.max(6,Math.min(28,Number(layout.gap)||16));
    grid.style.setProperty('--or-category-cols',cols);grid.style.setProperty('--or-category-mobile-cols',mobile);grid.style.setProperty('--or-category-shape',shape);grid.style.setProperty('--or-category-gap',`${gap}px`);
    const byKey=new Map(items.filter(Boolean).map(x=>[x.key,x]));
    grid.querySelectorAll('.category-card').forEach(card=>{
      const item=byKey.get(card.dataset.category);
      if(item?.visible===false){card.hidden=true;return}
      card.hidden=false;
      const title=card.querySelector('b'),img=card.querySelector('img');
      if(title&&item)title.textContent=String(item.name||item.key).toUpperCase();
      if(img){
        // Never fetch the static samples before settings are known.
        const next=safeUrl(item?.image||img.dataset.defaultSrc||img.getAttribute('src')||'');
        if(next){img.src=next;img.alt=String(item?.name||item?.key||img.alt)}
        img.removeAttribute('data-default-src');
        img.addEventListener('error',()=>{img.hidden=true},{once:true});
      }
    });
    categoryState('ready');
  }
  function imageReady(img){
    if(!img)return Promise.resolve(false);
    if(img.complete)return Promise.resolve(img.naturalWidth>0);
    return new Promise(resolve=>{
      let settled=false, timer;
      const finish=ok=>{if(settled)return;settled=true;clearTimeout(timer);img.removeEventListener('load',loaded);img.removeEventListener('error',failed);resolve(ok)};
      const loaded=()=>finish(img.naturalWidth>0),failed=()=>finish(false);
      img.addEventListener('load',loaded,{once:true});img.addEventListener('error',failed,{once:true});
      timer=setTimeout(failed,5500);
      if(img.complete)loaded();
    });
  }
  async function load(){
    try{
      const settings=window.ORStoreDisplay ? await window.ORStoreDisplay.get() : await (async()=>{const client=window.supabase.createClient(window.SUPABASE_URL,window.SUPABASE_ANON_KEY);const {data,error}=await client.from('store_settings').select('key,value').in('key',['homepage_slides','homepage_slider_options','homepage_categories']);if(error)throw error;return Object.fromEntries((data||[]).map(x=>[x.key,x.value]));})();
      // Reveal category content independently of the much larger hero image.
      if(categories?.dataset.orCategoriesState==='loading')applyCategories(settings);
      if(root.dataset.orHeroState!=='loading')return;
      const parsed=parse(settings.homepage_slides,[]);
      slides=(Array.isArray(parsed)?parsed:(Array.isArray(parsed?.slides)?parsed.slides:[]))
        .filter(x=>x&&x.image&&safeUrl(x.image)).slice(0,5);
      const opts=parse(settings.homepage_slider_options,{})||{};
      interval=Math.max(1500,Math.min(15000,Number(opts.interval)||5000));
      animation=opts.animation==='slide'?'slide':'fade';
      duration=Math.max(200,Math.min(1500,Number(opts.duration)||850));
      if(!slides.length){heroState('fallback');return}
      render();
      const images=[...track.querySelectorAll('img')];
      const ready=images.map((img,i)=>imageReady(img).then(ok=>{
        if(!ok)dots.children[i]?.setAttribute('hidden','');
        return ok;
      }));
      // Prefer the configured first slide. Skip broken assets without losing the whole banner.
      if(!await ready[0]){
        const first=await Promise.any(ready.map(async(result,i)=>{
          if(await result)return i;
          throw new Error('Slide unavailable');
        })).catch(()=>-1);
        if(first<0){track.replaceChildren();slides=[];heroState('fallback');return}
        show(first);
      }
      if(root.dataset.orHeroState==='loading')heroState('ready');
    }catch(e){
      console.warn('Homepage display settings could not be loaded:',e?.message||e);
      if(categories?.dataset.orCategoriesState==='loading')categoryState('fallback');
      if(root.dataset.orHeroState==='loading')heroState('fallback');
    }
  }
  load();
})();

/* Category rail controls only. Intentionally independent from the Hero Slider. */
(()=>{
 const viewport=document.querySelector('#shop-categories .or-category-viewport');
 if(!viewport)return;
 document.querySelectorAll('#shop-categories [data-category-scroll]').forEach(button=>{
  button.addEventListener('click',()=>{
   const card=viewport.querySelector('.category-card:not([hidden])');
   const step=card?card.getBoundingClientRect().width+11:127;
   const dir=Number(button.dataset.categoryScroll)||1;
   viewport.scrollBy({left:dir*step*2,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  });
 });
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cards=()=>Array.from(viewport.querySelectorAll('.category-card:not([hidden])'));
  let raf=0;
  function updateCenter(){
   raf=0;const list=cards();if(!list.length)return;
   const box=viewport.getBoundingClientRect(),center=box.left+box.width/2;
   let best=null,bestDistance=Infinity;
   list.forEach(card=>{const r=card.getBoundingClientRect(),d=Math.abs((r.left+r.width/2)-center);if(d<bestDistance){bestDistance=d;best=card;}});
   list.forEach(card=>card.classList.toggle('or-category-center',card===best));
  }
  function scheduleCenter(){if(!raf)raf=requestAnimationFrame(updateCenter);}
  viewport.addEventListener('scroll',scheduleCenter,{passive:true});
  window.addEventListener('resize',scheduleCenter,{passive:true});
  window.addEventListener('outfit:categories-ready',scheduleCenter);
  scheduleCenter();
})();
