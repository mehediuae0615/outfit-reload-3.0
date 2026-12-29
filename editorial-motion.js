/* Outfit Reload Style Studio — original, live-catalogue showroom. */
(async () => {
 'use strict';
 const root=document.getElementById('orEditorial');
 if(!root)return;
 // Hidden is the default, including while settings are being fetched or unavailable.
 root.hidden=true;
 try{
  const settings=await window.ORStoreDisplay.get();
  if(JSON.parse(settings.homepage_slider_options||'{}')?.showSignature!==true)return;
 }catch{return}
 const lang=()=>document.documentElement.lang==='bn', t=(a,b)=>lang()?b:a;
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 const clamp=(n,min=0,max=1)=>Math.min(max,Math.max(min,n));
 const photo=p=>{
  let urls=p?.image_urls||[];
  if(typeof urls==='string'){try{urls=JSON.parse(urls)}catch{urls=[urls]}}
  for(const raw of [...(Array.isArray(urls)?urls:[]),p?.image]){
   try{if(!raw)continue;const u=new URL(typeof raw==='string'?raw:raw.url||raw.src,location.href);if(/^https?:$/.test(u.protocol))return u.href}catch{}
  }return '';
 };
 const price=p=>Number(typeof window.effectivePrice==='function'?window.effectivePrice(p):window.ORShop?.price(p)??p.price);
 const money=n=>'৳ '+Number(n).toLocaleString(lang()?'bn-BD':'en-BD');
 const href=p=>'product.html?id='+encodeURIComponent(String(p.id));
 const fmt=(n)=>new Intl.NumberFormat(lang()?'bn-BD':'en-BD',{minimumIntegerDigits:2}).format(n);
 const eligible=p=>p?.id!=null&&p.is_active!==false&&Number(p.stock)>0&&Number.isFinite(price(p))&&price(p)>0&&!!photo(p);
 root.className='or-showroom';
 root.setAttribute('data-or-no-translate','');
 root.innerHTML=`
  <div class="ors-studio">
   <div class="ors-copy">
    <div class="ors-brand"><span class="ors-mark" aria-hidden="true"></span><span data-show-en="OUTFIT RELOAD · THE STYLE STUDIO" data-show-bn="OUTFIT RELOAD · স্টাইল স্টুডিও">OUTFIT RELOAD · THE STYLE STUDIO</span></div>
    <h2 class="ors-title"><span data-show-en="Find your" data-show-bn="খুঁজে নিন">Find your</span><span data-show-en="signature." data-show-bn="নিজস্ব স্টাইল।">signature.</span></h2>
    <p class="ors-description" data-show-en="Step into our latest edit. Explore every piece, discover your next look and shop the styles you love." data-show-bn="আমাদের নতুন কালেকশন ঘুরে দেখুন। আপনার পছন্দের পোশাক বেছে নিজের স্টাইল সাজান।">Step into our latest edit. Explore every piece, discover your next look and shop the styles you love.</p>
    <a class="ors-all" href="collections.htm"><span data-show-en="Explore the collection" data-show-bn="পুরো কালেকশন দেখুন">Explore the collection</span><span aria-hidden="true">↗</span></a>
    <div class="ors-current" aria-live="polite">
     <div class="ors-current-meta"><span data-show-en="NOW SHOWING" data-show-bn="এখন দেখছেন">NOW SHOWING</span><span class="ors-number"></span></div>
     <h3 class="ors-name"></h3><div class="ors-price"></div>
     <button class="ors-choose" type="button"><span data-show-en="Choose options" data-show-bn="সাইজ ও রঙ বেছে নিন">Choose options</span><span aria-hidden="true">→</span></button>
    </div>
   </div>
   <div class="ors-display">
    <div class="ors-stage" role="group" tabindex="0" aria-label="Interactive product display">
     <div class="ors-stage-light"></div><div class="ors-floor"></div><div class="ors-cards"></div>
    </div>
    <div class="ors-controls"><button type="button" data-dir="-1" aria-label="Previous product">‹</button><div class="ors-stage-info"><span data-show-en="Swipe to explore" data-show-bn="সোয়াইপ করে দেখুন">Swipe to explore</span><span class="ors-progress" aria-hidden="true"><i></i></span></div><button type="button" data-dir="1" aria-label="Next product">›</button></div>
   </div>
  </div>
  <div class="ors-rack">
   <div class="ors-rack-top"><div><h3 data-show-en="Explore the edit" data-show-bn="কালেকশন ঘুরে দেখুন">Explore the edit</h3><p data-show-en="Tap a piece to bring it into focus." data-show-bn="যেকোনো পণ্যে ট্যাপ করলে সামনে আসবে।">Tap a piece to bring it into focus.</p></div><a href="collections.htm" data-show-en="View all →" data-show-bn="সব দেখুন →">View all →</a></div>
   <div class="ors-rail" role="list"></div>
  </div>
  <div class="ors-look" hidden><div><span data-show-en="Complete the look" data-show-bn="সঙ্গে মানাবে">Complete the look</span><small data-show-en="Style it with these pieces." data-show-bn="এই পণ্যগুলোও দেখতে পারেন।">Style it with these pieces.</small></div><div class="ors-look-links"></div></div>`;
 const $=s=>root.querySelector(s), all=s=>[...root.querySelectorAll(s)];
 const stage=$('.ors-stage'),cardsHost=$('.ors-cards'),rail=$('.ors-rail'),display=$('.ors-display');
 let rows=[],catalogue=[],selected=0,stageCards=[],railCards=[],lastIds='',drag=null,ignoreClick=0,frame=0,lastPose='',lastPrice='',scrollTimer=0;
 function localized(){
  for(const el of all('[data-show-en]'))el.textContent=t(el.dataset.showEn,el.dataset.showBn);
  root.setAttribute('aria-label',t('Outfit Reload Style Studio','Outfit Reload স্টাইল স্টুডিও'));
  stage.setAttribute('aria-label',t('Browse products with arrow keys or swipe','তীর চিহ্ন বা সোয়াইপ করে পণ্য দেখুন'));
  $('[data-dir="-1"]').setAttribute('aria-label',t('Previous product','আগের পণ্য'));
  $('[data-dir="1"]').setAttribute('aria-label',t('Next product','পরের পণ্য'));
  rail.setAttribute('aria-label',t('Collection preview','কালেকশনের পণ্য'));
  if(rows.length)render(false,false);
 }
 function pick(source){
  const main=[],rest=[],seen=new Set();
  for(const p of source){const cat=String(p.category_id||p.category_name||p.category?.name||p.category||p.name);if(seen.has(cat))rest.push(p);else{main.push(p);seen.add(cat)}}
  return [...main,...rest].slice(0,8);
 }
 function imageNode(p,eager=false){
  const img=document.createElement('img');img.alt='';img.src=photo(p);img.draggable=false;
  img.loading=eager?'eager':'lazy';img.decoding='async';
  img.addEventListener('error',()=>{img.hidden=true;img.parentElement?.classList.add('ors-photo-missing')},{once:true});return img;
 }
 function build(items){
  const prior=rows[selected]?.id;rows=items;selected=Math.max(0,rows.findIndex(p=>p.id===prior));lastIds=items.map(p=>p.id+':'+photo(p)).join('|');
  cardsHost.replaceChildren();rail.replaceChildren();
  stageCards=rows.map((p,i)=>{
   const b=document.createElement('button');b.type='button';b.className='ors-stage-card';b.dataset.showCard=i;
   const media=document.createElement('div');media.className='ors-stage-photo';media.append(imageNode(p,i===selected));
   const footer=document.createElement('div');footer.className='ors-stage-caption';const name=document.createElement('strong');name.textContent=p.name;const index=document.createElement('span');index.textContent=fmt(i+1);footer.append(name,index);
   b.append(media,footer);cardsHost.append(b);return b;
  });
  railCards=rows.map((p,i)=>{
   const item=document.createElement('div');item.className='ors-rail-item';item.setAttribute('role','listitem');
   const b=document.createElement('button');b.type='button';b.className='ors-rail-card';b.dataset.showRail=i;
   const media=document.createElement('div');media.className='ors-rail-photo';media.append(imageNode(p));const name=document.createElement('strong');name.textContent=p.name;
   const cost=document.createElement('small');cost.className='ors-rail-price';cost.textContent=money(price(p));
   b.append(media,name,cost);item.append(b);rail.append(item);return b;
  });
  lastPose='';root.hidden=false;render(false,false);schedule();
 }
 function offset(i){
  const n=rows.length;let d=i-selected;if(d>n/2)d-=n;if(d< -n/2)d+=n;return d;
 }
 function position(delta=0){
  if(!rows.length||root.hidden)return;
  const r=stage.getBoundingClientRect(),vh=window.visualViewport?.height||innerHeight;
  const progress=reduced.matches?1:clamp((vh-r.top)/(vh+Math.max(1,r.height)*.38));
  const intro=progress*progress*(3-2*progress);
  const exit=reduced.matches?0:clamp((-r.top-r.height*.19)/(r.height*.6));
  const spread=(.74+intro*.28)*(1-exit*.12);
  const lift=reduced.matches?0:(1-intro)*38-exit*28;
  const frontScale=reduced.matches?1:.84+intro*.16-exit*.045;
  const key=[selected,delta,spread,lift,frontScale,stage.clientWidth].map(n=>Number(n).toFixed(3)).join(':');
  if(key===lastPose)return;lastPose=key;
  root.style.setProperty('--ors-glow-x',Math.round(40+progress*20)+'%');
  stageCards.forEach((b,i)=>{
   const d=offset(i),x=d+delta,a=Math.abs(x),far=Math.abs(d)>2;
   b.style.setProperty('--ors-x',(x*71*spread).toFixed(2)+'%');
   b.style.setProperty('--ors-y',(lift+Math.min(a,3)*18).toFixed(2)+'px');
   b.style.setProperty('--ors-rot',(reduced.matches?0:clamp(x* -12,-32,32)).toFixed(2)+'deg');
   b.style.setProperty('--ors-scale',(Math.max(.54,frontScale-a*.17)).toFixed(3));
   b.style.setProperty('--ors-alpha',far?'0':Math.max(.37,1-a*.22).toFixed(3));
   b.style.setProperty('--ors-z',String(20-Math.round(a*5)));
   b.classList.toggle('ors-off',far);
  });
 }
 function schedule(){if(frame)return;frame=requestAnimationFrame(()=>{frame=0;if(!root.hidden)position(drag?.active?drag.delta:0)})}
 function showProduct(){
  const p=rows[selected];if(!p)return;
  if(typeof window.openProduct==='function'){Promise.resolve(window.openProduct(p.id,'add')).catch(()=>{location.href=href(p)})}
  else location.href=href(p);
 }
 function render(animate=true,scrollRail=true){
  if(!rows.length)return;
  const p=rows[selected],value=price(p),regular=Number(p.price);
  $('.ors-name').textContent=p.name;$('.ors-price').replaceChildren(document.createTextNode(money(value)));
  if(regular>value){const s=document.createElement('s');s.textContent=money(regular);$('.ors-price').append(s)}
  $('.ors-number').textContent=fmt(selected+1)+' / '+fmt(rows.length);
  root.style.setProperty('--ors-progress',String((selected+1)/rows.length));
  stageCards.forEach((b,i)=>{const d=offset(i);b.classList.toggle('is-current',i===selected);b.tabIndex=i===selected?0:-1;b.setAttribute('aria-hidden',String(Math.abs(d)>2));b.setAttribute('aria-label',i===selected?t('View '+rows[i].name,'দেখুন '+rows[i].name):t('Select '+rows[i].name,'বাছুন '+rows[i].name));});
  railCards.forEach((b,i)=>{b.classList.toggle('is-current',i===selected);b.setAttribute('aria-pressed',String(i===selected));b.setAttribute('aria-label',t('Select '+rows[i].name,'বাছুন '+rows[i].name));b.querySelector('.ors-rail-price').textContent=money(price(rows[i]))});
  for(const b of all('[data-dir]'))b.disabled=rows.length<2;
  lastPose='';position();
  if(scrollRail){
   const item=railCards[selected]?.parentElement;
   if(item){const rr=rail.getBoundingClientRect(),ir=item.getBoundingClientRect();const delta=ir.left+ir.width/2-rr.left-rr.width/2; if(Math.abs(delta)>rr.width*.23)rail.scrollBy({left:delta,behavior:reduced.matches?'auto':'smooth'})}
  }
  const pairs=window.ORPremium?.buildLook(p,catalogue)?.slice(0,2)||[],host=$('.ors-look-links');host.replaceChildren();$('.ors-look').hidden=!pairs.length;
  for(const {product:q} of pairs){if(!q||!photo(q))continue;const a=document.createElement('a');a.href=href(q);a.append(imageNode(q));const span=document.createElement('span'),name=document.createElement('strong'),cost=document.createElement('small');name.textContent=q.name;cost.textContent=money(price(q));span.append(name,cost);a.append(span);host.append(a)}
  $('.ors-look').hidden=!host.children.length;
  if(animate&&!reduced.matches&&$('.ors-current').animate){$('.ors-name').animate([{opacity:.4,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:320,easing:'ease-out'})}
  lastPrice=rows.map(q=>price(q)).join('|');
 }
 function sync(){
  const source=(window.productsCache||[]).filter(eligible);if(!source.length){root.hidden=true;return}
  catalogue=source;const map=new Map(source.map(p=>[String(p.id),p]));
  const preserved=rows.map(p=>map.get(String(p.id))).filter(Boolean);
  const items=preserved.length===rows.length&&preserved.length>=Math.min(source.length,8)?preserved:pick(source);
  const ids=items.map(p=>p.id+':'+photo(p)).join('|');
  if(ids!==lastIds||!stageCards.length)build(items);
  else{rows=items;root.hidden=false;render(false,false)}
  schedule();
 }
 function select(i,scrollRail=true){if(!rows.length)return;selected=(i+rows.length)%rows.length;render(true,scrollRail)}
 $('.ors-choose').addEventListener('click',showProduct);
 root.addEventListener('click',e=>{
  const dir=e.target.closest('[data-dir]');if(dir){select(selected+Number(dir.dataset.dir));return}
  const railBtn=e.target.closest('[data-show-rail]');if(railBtn){select(Number(railBtn.dataset.showRail),false);return}
  const card=e.target.closest('[data-show-card]');if(card&&Date.now()>ignoreClick){const i=Number(card.dataset.showCard);if(i===selected)showProduct();else select(i)}
 });
 stage.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();select(selected+(e.key==='ArrowRight'?1:-1));stageCards[selected]?.focus({preventScroll:true})}});
 stage.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0||rows.length<2)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,active:false,delta:0}});
 stage.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.active){if(Math.abs(dy)>13&&Math.abs(dy)>Math.abs(dx)){drag=null;return}if(Math.abs(dx)<10)return;drag.active=true;stage.classList.add('is-dragging');try{stage.setPointerCapture(e.pointerId)}catch{}}
  drag.delta=clamp(dx/Math.max(100,stage.clientWidth*.43),-.9,.9);schedule();
 });
 function endDrag(e,cancel=false){if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,active=drag.active;drag=null;stage.classList.remove('is-dragging');if(active){ignoreClick=Date.now()+350;if(!cancel&&Math.abs(dx)>28)select(selected+(dx<0?1:-1));else {lastPose='';position()}}try{if(stage.hasPointerCapture(e.pointerId))stage.releasePointerCapture(e.pointerId)}catch{}}
 stage.addEventListener('pointerup',e=>endDrag(e));stage.addEventListener('pointercancel',e=>endDrag(e,true));stage.addEventListener('lostpointercapture',e=>endDrag(e,true));
 window.addEventListener('scroll',()=>{if(root.hidden)return;stage.classList.add('is-scrolling');clearTimeout(scrollTimer);scrollTimer=setTimeout(()=>stage.classList.remove('is-scrolling'),100);schedule()},{passive:true});
 window.addEventListener('resize',schedule,{passive:true});window.visualViewport?.addEventListener('resize',schedule,{passive:true});
 reduced.addEventListener?.('change',()=>{lastPose='';schedule()});
 window.addEventListener('outfit:products-loaded',sync);window.addEventListener('outfit:product-categories-loaded',sync);
 window.addEventListener('outfit:products-error',()=>{root.hidden=true});
 document.addEventListener('or:languagechange',localized);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule()});
 setInterval(()=>{if(!document.hidden&&!root.hidden&&rows.length&&rows.map(q=>price(q)).join('|')!==lastPrice)render(false,false)},15000);
 localized();sync();
})();
