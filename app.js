const supabaseClient = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);
const fallbackProducts = [
{name:"The Oxford Essential",category:"Shirts",price:1450,stock:18,image:"https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=700&q=80",tag:"NEW"}
];
const $=id=>document.getElementById(id);
function escapeHtml(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
let productsCache=[], activeProduct=null, activeVariants=[], selectedSize='', selectedColor='', activePurchaseMode='add', activeCategoryFilter='', pendingMagicBagImage=null, cart=JSON.parse(sessionStorage.getItem('or_cart')||'[]');
let wishlist=new Set(JSON.parse(localStorage.getItem('or_wishlist')||'[]')), appliedCoupon=null;
// Expose read-only storefront data and product actions for the standalone Collections page.
Object.defineProperty(window,'productsCache',{configurable:true,get:()=>productsCache});
window.card=card;window.openProduct=openProduct;window.toggleWishlist=toggleWishlist;
function isCartItemSelected(item){return item.selected!==false}
function selectedCartItems(){return cart.filter(isCartItemSelected)}
function selectedCartSubtotal(){return selectedCartItems().reduce((n,x)=>n+Number(x.price)*Number(x.qty),0)}
function updateCart(){ const count=cart.reduce((n,x)=>n+Number(x.qty||0),0),selected=selectedCartItems(),selectedCount=selected.reduce((n,x)=>n+Number(x.qty||0),0); $('bagCount').textContent=count; const checkout=$('bagCheckout'); if(checkout){checkout.disabled=selectedCount===0;checkout.classList.toggle('is-ready',selectedCount>0);checkout.textContent=selectedCount?'CHECKOUT SELECTED ('+selectedCount+') ':'SELECT ITEMS TO CHECKOUT';} }
function flashState(p,now=Date.now()){
 const sale=Number(p.sale_price),regular=Number(p.price),start=p.sale_starts_at?new Date(p.sale_starts_at).getTime():null,end=p.sale_ends_at?new Date(p.sale_ends_at).getTime():null;
 const valid=sale>0&&sale<regular,scheduled=!!(start&&end);
 const active=valid&&(!scheduled||(now>=start&&now<end));
 return {active,valid,scheduled,start,end,sale,regular};
}
function effectivePrice(p){const f=flashState(p);return f.active?f.sale:f.regular}
function countdownText(ms){if(ms<=0)return '00:00:00';const sec=Math.floor(ms/1000),d=Math.floor(sec/86400),h=Math.floor(sec%86400/3600),m=Math.floor(sec%3600/60),s=sec%60;return d?`${d}d ${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`:`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`}
function priceMarkup(p){const f=flashState(p);if(f.active)return `<span class="sale-price">৳ ${f.sale.toLocaleString('en-BD')}</span> <s class="regular-price">৳ ${f.regular.toLocaleString('en-BD')}</s> <em class="discount-badge">${Math.round((f.regular-f.sale)/f.regular*100)}% OFF</em>${f.scheduled?`<small class="flash-countdown" data-flash-end="${f.end}">ENDS IN ${countdownText(f.end-Date.now())}</small>`:''}`;if(f.valid&&f.scheduled&&Date.now()<f.start)return `<span>৳ ${f.regular.toLocaleString('en-BD')}</span><small class="flash-start-countdown" data-flash-start="${f.start}">FLASH SALE STARTS IN ${countdownText(f.start-Date.now())}</small>`;return `<span>৳ ${f.regular.toLocaleString('en-BD')}</span>`}
function card(p){const img=(p.image_urls&&p.image_urls[0])||p.image||"https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=700&q=80";return `<article class="product-card" tabindex="0" data-product="${p.id||''}"><button class="wishlist-toggle ${wishlist.has(p.id)?'active':''}" data-wishlist="${p.id}" aria-label="${wishlist.has(p.id)?'Remove from wishlist':'Add to wishlist'}" type="button">${wishlist.has(p.id)?'♥':'♡'}</button><div class="product-photo"><img src="${escapeHtml(img)}" alt="${escapeHtml(p.name)}" loading="lazy" decoding="async"><span class="product-tag">${p.new_arrival?"NEW ARRIVAL":p.best_seller?"BEST SELLER":p.featured?"FEATURED":p.trending?"TRENDING":"CURATED"}</span><span class="quick-view">VIEW DETAILS </span></div><div class="product-info"><h3>${escapeHtml(p.name)}</h3><p class="product-prices">${priceMarkup(p)}</p><div class="product-card-actions"><button type="button" class="card-add-btn" data-card-action="add" data-product-id="${p.id}">ADD TO BAG</button><button type="button" class="card-buy-btn" data-card-action="buy" data-product-id="${p.id}">BUY NOW</button></div></div></article>`}
async function renderProducts(){
 const grid=$('productGrid');
 if(!grid)return;
 grid.innerHTML='<p class="helper">Loading collection…</p>';
 try{
  // Load and render products first. Category lookup must never block the product grid.
  const productRequest=supabaseClient.from('products').select('*').eq('is_active',true);
  const productResult=await Promise.race([
   productRequest,
   new Promise((_,reject)=>setTimeout(()=>reject(new Error('Products request timed out after 12 seconds.')),12000))
  ]);
  const {data,error}=productResult;
  if(error)throw error;
  productsCache=Array.isArray(data)?data:[];
  productsCache.sort((a,b)=>new Date(b.created_at||0)-new Date(a.created_at||0));
  renderProductGrids();
  window.dispatchEvent(new CustomEvent('outfit:products-loaded'));

  // Resolve category names in the background. If this fails, products stay visible.
  const categoryIds=[...new Set(productsCache.map(p=>p.category_id).filter(Boolean))];
  if(categoryIds.length){
   supabaseClient.from('categories').select('id,name').in('id',categoryIds)
    .then(({data:categories,error:categoryError})=>{
     if(categoryError){console.warn('Category lookup failed; product grid remains available:',categoryError);return;}
     const categoryMap=new Map((categories||[]).map(c=>[String(c.id),c.name]));
     productsCache=productsCache.map(p=>({...p,category:{name:categoryMap.get(String(p.category_id))||p.category?.name||''}}));
     if(activeCategoryFilter)applyCategoryFilter(activeCategoryFilter);
     window.dispatchEvent(new CustomEvent('outfit:product-categories-loaded'));
    })
    .catch(categoryError=>console.warn('Category lookup failed; product grid remains available:',categoryError));
  }
 }catch(err){
  console.error('Supabase product query failed:',err);
  const message=String(err?.message||err||'Unknown error');
  grid.innerHTML='<p class="helper">Products could not be loaded: '+escapeHtml(message)+'. Please check the Supabase products table and public SELECT policy.</p>';
  window.dispatchEvent(new CustomEvent('outfit:products-error',{detail:{message}}));
 }
}
function renderProductGrids(){
 const grid=$('productGrid');
 if(grid){
  grid.innerHTML=productsCache.length?productsCache.map(card).join(''):'<p class="helper">Our new collection is being prepared. Check back soon.</p>';
  grid.querySelectorAll('[data-product]').forEach(el=>{
   if(el.dataset.productBound)return;el.dataset.productBound='1';
   const open=()=>openProduct(el.dataset.product);
   el.addEventListener('click',e=>{if(e.target.closest('[data-wishlist],[data-card-action]'))return;open();});
   el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open();}});
  });
  grid.querySelectorAll('[data-wishlist]').forEach(b=>{if(b.dataset.wishBound)return;b.dataset.wishBound='1';b.addEventListener('click',e=>{e.stopPropagation();toggleWishlist(b.dataset.wishlist);});});
 }
 const dynamicGrids=[
  ['flashSaleGrid',p=>flashState(p).active,'sale'],
  ['bestSellerGrid',p=>!!p.best_seller,'best-sellers'],
  ['featuredGrid',p=>!!p.featured,'featured-collection']
 ];
 dynamicGrids.forEach(([id,test,sectionId])=>{
  const el=$(id);if(!el)return;
  const items=productsCache.filter(test);
  el.innerHTML=items.length?items.map(card).join(''):'<p class="helper">New selections coming soon.</p>';
  const section=el.closest('.homepage-dynamic-section');
  if(section)section.hidden=!items.length;
  el.querySelectorAll('[data-product]').forEach(item=>{
   if(item.dataset.productBound)return;item.dataset.productBound='1';
   const open=()=>openProduct(item.dataset.product);
   item.addEventListener('click',e=>{if(e.target.closest('[data-wishlist],[data-card-action]'))return;open();});
   item.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open();}});
  });
  el.querySelectorAll('[data-wishlist]').forEach(button=>{
   if(button.dataset.wishBound)return;button.dataset.wishBound='1';
   button.addEventListener('click',e=>{e.stopPropagation();toggleWishlist(button.dataset.wishlist);});
  });
 });
 if(typeof activeCategoryFilter!=='undefined'&&activeCategoryFilter&&typeof applyCategoryFilter==='function')applyCategoryFilter(activeCategoryFilter);
}
window.renderProducts=renderProducts;
async function openProduct(id,mode='add'){const p=productsCache.find(x=>x.id===id);if(!p)return;activeProduct=p;activePurchaseMode=mode==='buy'?'buy':'add';selectedSize='';selectedColor='';$('detailName').textContent=p.name;$('detailPrice').innerHTML=priceMarkup(p);$('detailDescription').textContent=p.description||'A carefully selected piece from Outfit Reload 3.0.';$('detailMaterial').textContent=p.material||'Premium quality';$('detailSizeGuide').textContent=p.size_guide||'Choose your usual size.';const imgs=p.image_urls?.length?p.image_urls:[];$('detailImage').src=imgs[0]||'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=900&q=85';$('detailThumbs').innerHTML=imgs.map((u,i)=>`<button class="detail-thumb ${i===0?'active':''}" data-img="${escapeHtml(u)}"><img src="${escapeHtml(u)}" alt="Product image ${i+1}"></button>`).join('');$('detailThumbs').querySelectorAll('[data-img]').forEach(b=>b.onclick=()=>{$('detailImage').src=b.dataset.img;$('detailThumbs').querySelectorAll('button').forEach(x=>x.classList.remove('active'));b.classList.add('active')});
const {data,error}=await supabaseClient.from('product_variants').select('size,color,stock').eq('product_id',id);activeVariants=error?[]:(data||[]);const sizes=[...new Set(activeVariants.map(v=>v.size).filter(x=>x!=='One Size'))];const colors=[...new Set(activeVariants.map(v=>v.color).filter(x=>x!=='Default'))];const finalSizes=sizes.length?sizes:(p.sizes||[]);const finalColors=colors.length?colors:(p.colors||[]);$('detailSizes').innerHTML=finalSizes.length?finalSizes.map(s=>`<button class="choice" data-size="${escapeHtml(s)}">${escapeHtml(s)}</button>`).join(''):'<span class="helper">One size</span>';$('detailColors').innerHTML=finalColors.length?finalColors.map(c=>`<button class="choice" data-color="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join(''):'<span class="helper">Standard</span>';
$('detailSizes').querySelectorAll('[data-size]').forEach(b=>b.onclick=()=>{selectedSize=b.dataset.size;$('detailSizes').querySelectorAll('button').forEach(x=>x.classList.toggle('selected',x===b));updateAvailability()});$('detailColors').querySelectorAll('[data-color]').forEach(b=>b.onclick=()=>{selectedColor=b.dataset.color;$('detailColors').querySelectorAll('button').forEach(x=>x.classList.toggle('selected',x===b));updateAvailability()});
$('detailQty').value=1;$('detailAvailability').textContent='Select size and colour to check availability.';$('addToBag').textContent=activePurchaseMode==='buy'?'BUY NOW · CONTINUE TO CHECKOUT ':'ADD TO BAG ';$('addToBag').classList.toggle('buy-now-mode',activePurchaseMode==='buy');$('addToBag').disabled=false;$('productDetail').classList.add('open');document.body.classList.add('no-scroll');loadProductReviews(id);renderRelatedProducts(p);}
function updateAvailability(){if(!activeProduct)return;const needSize=$('detailSizes').querySelector('[data-size]'),needColor=$('detailColors').querySelector('[data-color]');if((needSize&&!selectedSize)||(needColor&&!selectedColor)){$('detailAvailability').textContent='Please select '+(!selectedSize&&needSize?'a size':'')+(!selectedColor&&needColor?' a colour':'')+'.';return}const v=activeVariants.find(x=>(!needSize||x.size===selectedSize)&&(!needColor||x.color===selectedColor));const stock=v?Number(v.stock):Number(activeProduct.stock||0);$('detailAvailability').textContent=stock>0?`In stock · ${stock} available`:'Currently out of stock';$('addToBag').disabled=stock<=0;}
function closeDetail(){$('productDetail').classList.remove('open');document.body.classList.remove('no-scroll')}
$('closeDetail').onclick=closeDetail;$('productDetail').addEventListener('click',e=>{if(e.target===$('productDetail'))closeDetail()});
function flyProductToBag(){
 const target=$('bagButton');
 const source=(pendingMagicBagImage&&pendingMagicBagImage.isConnected)?pendingMagicBagImage:$('detailImage');
 pendingMagicBagImage=null;
 if(!source||!target||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return Promise.resolve();
 const a=source.getBoundingClientRect(),b=target.getBoundingClientRect();
 if(!a.width||!b.width)return Promise.resolve();
 const bag=document.createElement('div');bag.className='or-magic-bag';bag.setAttribute('aria-hidden','true');
 Object.assign(bag.style,{position:'fixed',left:'50%',top:'calc(100% + 155px)',width:'116px',height:'132px',zIndex:'10060',pointerEvents:'none',transform:'translate(-50%,0)',filter:'drop-shadow(0 16px 20px rgba(0,0,0,.24))',willChange:'transform,top,opacity'});
 bag.innerHTML='<div class="or-magic-bag-handle"></div><div class="or-magic-bag-body"><span>OUTFIT<br>RELOAD</span><i>✦</i></div>';
 const style=document.createElement('style');style.textContent='.or-magic-bag-body{position:absolute;left:5px;right:5px;top:31px;bottom:0;background:linear-gradient(145deg,#292929 0%,#090909 72%);clip-path:polygon(8% 0,92% 0,100% 100%,0 100%);border-radius:5px 5px 13px 13px;display:flex;align-items:center;justify-content:center;flex-direction:column;color:#f7f2e9;font:800 12px/1.25 Arial,sans-serif;letter-spacing:1.6px;text-align:center;border-top:3px solid #d0ad70;box-shadow:inset 0 0 0 1px #ffffff16}.or-magic-bag-body i{font-style:normal;color:#d0ad70;font-size:15px;margin-top:5px}.or-magic-bag-handle{position:absolute;left:34px;top:3px;width:48px;height:43px;border:5px solid #d0ad70;border-bottom:0;border-radius:26px 26px 0 0}.or-magic-product{position:fixed;z-index:10061;object-fit:cover;border-radius:11px;pointer-events:none;box-shadow:0 14px 32px #0004;will-change:transform,left,top,opacity}';
 document.head.appendChild(style);document.body.appendChild(bag);
 const flyer=document.createElement('img');flyer.className='or-magic-product';flyer.src=source.currentSrc||source.src;flyer.alt='';flyer.setAttribute('aria-hidden','true');
 const fw=Math.min(a.width,132),fh=Math.min(a.height,152);Object.assign(flyer.style,{left:a.left+'px',top:a.top+'px',width:fw+'px',height:fh+'px'});document.body.appendChild(flyer);
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 const run=async()=>{
  // The branded bag rises from the bottom while the card image remains at its exact origin.
  await bag.animate([{top:'calc(100% + 155px)',transform:'translate(-50%,0) scale(.72) rotate(-5deg)',opacity:0},{top:'calc(100% - 178px)',transform:'translate(-50%,0) scale(1.04) rotate(2deg)',opacity:1},{top:'calc(100% - 170px)',transform:'translate(-50%,0) scale(1) rotate(0deg)',opacity:1}],{duration:680,easing:'cubic-bezier(.16,1,.3,1)',fill:'forwards'}).finished;
  const br=bag.getBoundingClientRect(),fx=br.left+br.width/2-fw/2,fy=br.top+66-fh/2;
  await flyer.animate([{left:a.left+'px',top:a.top+'px',transform:'translate3d(0,0,0) scale(1) rotate(0deg)',opacity:1,borderRadius:'11px'},{left:(a.left+(fx-a.left)*.48)+'px',top:(a.top+(fy-a.top)*.48-34)+'px',transform:'translate3d(0,0,0) scale(.72) rotate(7deg)',opacity:1,borderRadius:'13px',offset:.58},{left:fx+'px',top:fy+'px',transform:'translate3d(0,0,0) scale(.12) rotate(-8deg)',opacity:.08,borderRadius:'18px'}],{duration:760,easing:'cubic-bezier(.22,.75,.25,1)',fill:'forwards'}).finished;
  flyer.remove();
  await bag.animate([{transform:'translate(-50%,0) scale(1)',opacity:1},{transform:'translate(-50%,0) scale(1.07, .94)',opacity:1,offset:.35},{transform:'translate(-50%,0) scale(1)',opacity:1}],{duration:260,easing:'ease-out',fill:'forwards'}).finished;
  await wait(100);
  const now=bag.getBoundingClientRect(),dx=b.left+b.width/2-(now.left+now.width/2),dy=b.top+b.height/2-(now.top+now.height/2);
  await bag.animate([{transform:'translate(-50%,0) scale(1) rotate(0deg)',opacity:1},{transform:`translate(calc(-50% + ${dx}px),${dy}px) scale(.12) rotate(12deg)`,opacity:0}],{duration:620,easing:'cubic-bezier(.2,.75,.25,1)',fill:'forwards'}).finished;
 };
 return run().catch(()=>{}).finally(()=>{bag.remove();flyer.remove();style.remove();target.classList.remove('bag-arrival-pop');void target.offsetWidth;target.classList.add('bag-arrival-pop');setTimeout(()=>target.classList.remove('bag-arrival-pop'),500)});
}
$('addToBag').onclick=async()=>{if(!activeProduct)return;const needSize=$('detailSizes').querySelector('[data-size]'),needColor=$('detailColors').querySelector('[data-color]');if((needSize&&!selectedSize)||(needColor&&!selectedColor)){alert('Please select size and colour first.');return}const variant=activeVariants.find(x=>(!needSize||x.size===selectedSize)&&(!needColor||x.color===selectedColor));const stock=variant?Number(variant.stock):Number(activeProduct.stock||0);const qty=Math.max(1,Number($('detailQty').value||1));if(qty>stock){alert('Only '+stock+' item(s) available.');return}const key=[activeProduct.id,selectedSize,selectedColor].join('|');const found=cart.find(x=>x.key===key);if(found){found.qty+=qty;found.selected=true}else cart.push({key,id:activeProduct.id,selected:true,name:activeProduct.name,price:effectivePrice(activeProduct),regularPrice:Number(activeProduct.price),salePrice:flashState(activeProduct).active?Number(activeProduct.sale_price):null,size:selectedSize,color:selectedColor,qty});
 const mode=activePurchaseMode;saveBag();
 if(mode==='buy'){closeDetail();openCheckout();return;}
 const flyPromise=flyProductToBag();closeDetail();await flyPromise;/* Keep the bag closed so the customer can enjoy the add-to-bag animation. */};
// Product-card actions work on both the homepage and Collections page.
document.addEventListener('click',e=>{const action=e.target.closest('[data-card-action]');if(!action)return;e.preventDefault();e.stopPropagation();const id=action.dataset.productId,mode=action.dataset.cardAction;if(!id)return;pendingMagicBagImage=action.closest('.product-card')?.querySelector('.product-photo img')||action.closest('[data-product]')?.querySelector('.product-photo img')||null;openProduct(id,mode);});
function money(n){return '৳ '+Number(n||0).toLocaleString('en-BD')}
function renderBag(){
 const host=$('bagItems');if(!host)return;
 if(!cart.length){host.innerHTML='<div class="bag-empty"><span>◇</span><h3>Your bag is empty</h3><p>Discover something you love.</p></div>';$('bagSubtotal').textContent=money(0);updateCart();return}
 host.innerHTML=cart.map((x,i)=>{const p=productsCache.find(v=>v.id===x.id),img=p?.image_urls?.[0]||p?.image||'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=300&q=80';return `<article class="bag-item ${isCartItemSelected(x)?'is-selected':''}"><label class="bag-select"><input type="checkbox" data-bag-select="${i}" ${isCartItemSelected(x)?'checked':''} aria-label="Select ${escapeHtml(x.name)} for checkout"><span></span></label><img src="${escapeHtml(img)}" alt="${escapeHtml(x.name)}"><div class="bag-item-info"><h3>${escapeHtml(x.name)}</h3><p>${escapeHtml(x.size||'One size')} · ${escapeHtml(x.color||'Standard')}</p><strong>${money(x.price)}${x.regularPrice&&x.regularPrice>x.price?` <s class="regular-price">${money(x.regularPrice)}</s>`:''}</strong><div class="bag-controls"><button data-minus="${i}" aria-label="Decrease quantity">−</button><span>${x.qty}</span><button data-plus="${i}" aria-label="Increase quantity">+</button><button class="bag-remove" data-remove="${i}">Remove</button></div></div></article>`}).join('');
 $('bagSubtotal').textContent=money(selectedCartSubtotal());
 const summaryLabel=$('bagSubtotal')?.parentElement?.querySelector('span');if(summaryLabel)summaryLabel.textContent='Selected subtotal';
 host.querySelectorAll('[data-bag-select]').forEach(b=>b.onchange=()=>{cart[Number(b.dataset.bagSelect)].selected=b.checked;saveBag()});
 host.querySelectorAll('[data-minus]').forEach(b=>b.onclick=()=>changeBagQty(+b.dataset.minus,-1));host.querySelectorAll('[data-plus]').forEach(b=>b.onclick=()=>changeBagQty(+b.dataset.plus,1));host.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{cart.splice(+b.dataset.remove,1);saveBag()});
}
function saveBag(){sessionStorage.setItem('or_cart',JSON.stringify(cart));updateCart();renderBag()}
function changeBagQty(i,delta){if(!cart[i])return;cart[i].qty+=delta;if(cart[i].qty<=0)cart.splice(i,1);saveBag()}
function openBag(){$('bagDrawer').classList.add('open');$('bagDrawer').setAttribute('aria-hidden','false');document.body.classList.add('no-scroll');renderBag()}
function closeBag(){$('bagDrawer').classList.remove('open');$('bagDrawer').setAttribute('aria-hidden','true');document.body.classList.remove('no-scroll')}
$('bagButton').onclick=openBag;$('closeBag').onclick=closeBag;$('bagDrawer').addEventListener('click',e=>{if(e.target===$('bagDrawer'))closeBag()});
let checkoutStep=1;
let bkashDeliveryConfig={enabled:false,number:''};
let checkoutPaymentConfig={bkash:{enabled:true,number:'',qr_enabled:false,qr_url:''},nagad:{enabled:true,number:'',qr_enabled:false,qr_url:''}};
let selectedPaymentMethod='cod';
let freeDeliveryConfig={enabled:false,threshold:1500};
async function loadFreeDeliveryConfig(){try{const {data,error}=await supabaseClient.from('store_settings').select('value').eq('key','free_delivery_settings').maybeSingle();if(error)throw error;const cfg=data?.value?JSON.parse(data.value):{};freeDeliveryConfig={enabled:cfg.enabled===true,threshold:Math.max(1,Number(cfg.threshold)||1500)};}catch(e){console.warn('Free delivery settings unavailable; standard charges remain active.',e);freeDeliveryConfig={enabled:false,threshold:1500};}updateCheckoutTotals();}
function checkoutDeliveryFee(subtotal,discount=0){const normal=$('deliveryArea')?.value==='inside_dhaka'?Number((window.OUTFIT_RELOAD_SETTINGS||{}).deliveryInside??80):Number((window.OUTFIT_RELOAD_SETTINGS||{}).deliveryOutside??130);return freeDeliveryConfig.enabled&&Math.max(0,subtotal-discount)>=freeDeliveryConfig.threshold?0:normal;}
function updateFreeDeliveryMessage(subtotal,discount=0){const el=$('freeDeliveryProgress');if(!el)return;if(!freeDeliveryConfig.enabled){el.hidden=true;return;}el.hidden=false;const remaining=Math.max(0,freeDeliveryConfig.threshold-Math.max(0,subtotal-discount));el.textContent=remaining===0?'🎉 You unlocked FREE delivery!':'Add '+money(remaining)+' more to unlock FREE delivery (৳'+freeDeliveryConfig.threshold.toLocaleString('en-BD')+' minimum).';}
async function loadBkashDeliveryConfig(){
 try{const {data,error}=await supabaseClient.from('store_settings').select('value').eq('key','bkash_delivery_payment').maybeSingle();if(error)throw error;const raw=data?.value;bkashDeliveryConfig=raw?JSON.parse(raw):{enabled:false,number:''};if(typeof bkashDeliveryConfig.enabled!=='boolean')bkashDeliveryConfig.enabled=false;if(!bkashDeliveryConfig.enabled)bkashDeliveryConfig.number='';renderBkashCheckout();}catch(error){console.error('Could not load bKash settings:',error);bkashDeliveryConfig={enabled:false,number:''};renderBkashCheckout();}
}
async function loadCheckoutPaymentConfig(){
 try{const {data,error}=await supabaseClient.from('store_settings').select('value').eq('key','checkout_payment_options').maybeSingle();if(error)throw error;const cfg=data?.value?JSON.parse(data.value):{};checkoutPaymentConfig={bkash:{enabled:cfg.bkash?.enabled!==false,number:cfg.bkash?.number||bkashDeliveryConfig.number||'',qr_enabled:cfg.bkash?.qr_enabled===true,qr_url:cfg.bkash?.qr_url||''},nagad:{enabled:cfg.nagad?.enabled!==false,number:cfg.nagad?.number||'',qr_enabled:cfg.nagad?.qr_enabled===true,qr_url:cfg.nagad?.qr_url||''}};
 }catch(error){console.warn('Payment options settings unavailable:',error);checkoutPaymentConfig={bkash:{enabled:true,number:bkashDeliveryConfig.number||'',qr_enabled:false,qr_url:''},nagad:{enabled:true,number:'',qr_enabled:false,qr_url:''}};}
 renderPaymentCheckout();
}
function renderPaymentCheckout(){
 const panel=$('paymentDetailsPanel');if(!panel)return;
 const fee=checkoutDeliveryFee(selectedCartSubtotal(),Number(appliedCoupon?.discount_amount||0));
 const total=Math.max(0,selectedCartSubtotal()-Number(appliedCoupon?.discount_amount||0))+fee;
 const needsDeliveryPrepay=selectedPaymentMethod==='cod'&&bkashDeliveryConfig.enabled&&fee>0;
 const fullPrepay=selectedPaymentMethod==='bkash'||selectedPaymentMethod==='nagad';
 const needsDetails=needsDeliveryPrepay||fullPrepay;
 panel.hidden=!needsDetails;
 document.querySelectorAll('[data-payment-method]').forEach(card=>{const method=card.dataset.paymentMethod;const cfg=method==='bkash'?checkoutPaymentConfig.bkash:method==='nagad'?checkoutPaymentConfig.nagad:null;const unavailable=!!cfg&&(!cfg.enabled||!String(cfg.number||'').trim());card.disabled=unavailable;card.classList.toggle('payment-unavailable',unavailable);if(unavailable)card.setAttribute('aria-label',method==='bkash'?'bKash payment not configured':'Nagad payment not configured');const active=method===selectedPaymentMethod;card.classList.toggle('selected',active);card.setAttribute('aria-checked',active?'true':'false');const radio=card.querySelector('.payment-radio');if(radio)radio.textContent=active?'✓':'';});
 const cfg=selectedPaymentMethod==='nagad'?checkoutPaymentConfig.nagad:checkoutPaymentConfig.bkash;
 const amount=needsDeliveryPrepay?fee:total;
 const method=selectedPaymentMethod==='nagad'?'Nagad':'bKash';
 if(needsDetails){$('paymentDetailsEyebrow').textContent=needsDeliveryPrepay?'DELIVERY PAYMENT':'FULL ORDER PAYMENT';$('paymentDetailsTitle').textContent=needsDeliveryPrepay?'Pay delivery charge by bKash':`Pay full amount by ${method}`;$('paymentInstructions').innerHTML=needsDeliveryPrepay?`Send <b>${money(amount)}</b> via bKash (Send Money) to this number:`:`Send <b>${money(amount)}</b> via ${method} (Send Money) to this number:`;$('paymentAccountNumber').textContent=(needsDeliveryPrepay?bkashDeliveryConfig.number:cfg.number)||'Payment number not configured';
  const qrUrl=cfg.qr_enabled?cfg.qr_url:'';const qrWrap=$('paymentQrWrap'),qr=$('paymentQrImage');qrWrap.hidden=!qrUrl;if(qrUrl){qr.src=qrUrl;qr.alt=method+' QR code';}else qr.removeAttribute('src');
 }
 const sender=$('bkashSenderNumber'),trx=$('bkashTrxId');if(sender){sender.required=needsDetails;sender.disabled=!needsDetails;sender.placeholder='01XXXXXXXXX';}if(trx){trx.required=needsDetails;trx.disabled=!needsDetails;trx.placeholder='Enter transaction ID';}
 const label=$('paymentSenderLabel');if(label)label.firstChild.textContent=(selectedPaymentMethod==='nagad'?'Nagad':'bKash')+' sender mobile number';
 const cod=$('codPaymentChoice');
 const button=$('placeOrderButton');if(button){button.textContent=selectedPaymentMethod==='cod'?(needsDeliveryPrepay?'PLACE ORDER · DELIVERY PAID BY BKASH':'PLACE ORDER · CASH ON DELIVERY'):selectedPaymentMethod==='bkash'?'PLACE ORDER · PAID BY BKASH':'PLACE ORDER · PAID BY NAGAD';}
}
function renderBkashCheckout(){renderPaymentCheckout()}
function renderCheckoutCart(){
 const host=$('checkoutCartItems');if(!host)return;
 host.innerHTML=cart.length?cart.map((x,i)=>{const p=productsCache.find(v=>v.id===x.id),img=p?.image_urls?.[0]||p?.image||'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=220&q=80';return `<article class="checkout-cart-item ${isCartItemSelected(x)?'is-selected':''}"><label class="checkout-item-select"><input type="checkbox" data-checkout-select="${i}" ${isCartItemSelected(x)?'checked':''} aria-label="Select ${escapeHtml(x.name)} for this order"><span></span></label><img src="${escapeHtml(img)}" alt="${escapeHtml(x.name)}"><div class="checkout-cart-item-info"><b>${escapeHtml(x.name)}</b><small>${escapeHtml(x.size||'One Size')} · ${escapeHtml(x.color||'Standard')}</small><strong>${money(Number(x.price)*Number(x.qty))}</strong><div class="checkout-item-controls"><button type="button" data-checkout-minus="${i}" aria-label="Decrease quantity">−</button><span>Qty ${Number(x.qty)}</span><button type="button" data-checkout-plus="${i}" aria-label="Increase quantity">+</button><button type="button" class="checkout-item-remove" data-checkout-remove="${i}">Remove</button></div></div></article>`}).join(''):'<p class="checkout-empty-cart">Your cart is empty. Add a product to continue shopping.</p>';
 const chosen=selectedCartItems();$('checkoutItemCount').textContent=chosen.reduce((n,x)=>n+Number(x.qty),0)+' selected';$('checkoutCartSubtotal').textContent=money(selectedCartSubtotal());
 host.querySelectorAll('[data-checkout-select]').forEach(b=>b.onchange=()=>{cart[Number(b.dataset.checkoutSelect)].selected=b.checked;saveBag();renderCheckoutCart();updateCheckoutTotals()});
 host.querySelectorAll('[data-checkout-minus]').forEach(b=>b.onclick=()=>{changeBagQty(Number(b.dataset.checkoutMinus),-1);renderCheckoutCart();updateCheckoutTotals()});
 host.querySelectorAll('[data-checkout-plus]').forEach(b=>b.onclick=()=>{changeBagQty(Number(b.dataset.checkoutPlus),1);renderCheckoutCart();updateCheckoutTotals()});
 host.querySelectorAll('[data-checkout-remove]').forEach(b=>b.onclick=()=>{cart.splice(Number(b.dataset.checkoutRemove),1);saveBag();renderCheckoutCart();updateCheckoutTotals()});
 const next=$('checkoutToShipping');if(next)next.disabled=!chosen.length;
}
function renderCheckoutReview(){
 const chosen=selectedCartItems(),host=$('checkoutReviewItems');if(host)host.innerHTML=chosen.map(x=>`<div><span>${escapeHtml(x.name)} × ${Number(x.qty)}</span><b>${money(Number(x.price)*Number(x.qty))}</b></div>`).join('');
 const subtotal=selectedCartSubtotal(),discount=Number(appliedCoupon?.discount_amount||0),fee=checkoutDeliveryFee(subtotal,discount),total=Math.max(0,subtotal-discount)+fee;updateFreeDeliveryMessage(subtotal,discount);
 $('reviewSubtotal').textContent=money(subtotal);$('reviewDelivery').textContent=money(fee);$('reviewDiscountRow').hidden=!appliedCoupon;$('reviewDiscount').textContent='−'+money(discount);
 const deliveryLabel=$('reviewDeliveryLabel');if(deliveryLabel)deliveryLabel.textContent='Delivery';
 let due=total,label='Total payable on delivery';
 if(selectedPaymentMethod==='cod'&&bkashDeliveryConfig.enabled&&fee>0){due=Math.max(0,total-fee);label='Remaining Cash on Delivery';}
 else if(selectedPaymentMethod==='bkash'||selectedPaymentMethod==='nagad'){label='Total to pay now';}
 $('reviewTotalLabel').textContent=label;$('reviewTotal').textContent=money(due);
}
function setCheckoutStep(step){checkoutStep=step;document.querySelectorAll('[data-checkout-stage]').forEach(el=>el.hidden=Number(el.dataset.checkoutStage)!==step);document.querySelectorAll('[data-progress]').forEach(el=>{const n=Number(el.dataset.progress);el.classList.toggle('active',n===step);el.classList.toggle('complete',n<step)});if(step===1)renderCheckoutCart();if(step===3)renderCheckoutReview();$('checkoutTitle').textContent=step===1?'Your cart':step===2?'Shipping details':'Payment & review';}
async function openCheckout(){if(!selectedCartItems().length)return;closeBag();$('checkoutForm').reset();appliedCoupon=null;if($('couponMessage'))$('couponMessage').textContent='';$('checkoutError').textContent='';$('checkoutFormWrap').hidden=false;$('orderSuccess').hidden=true;/* Always load the latest admin bKash setting before deciding which payment options to show. Direct Buy can reach checkout before the page's background settings request finishes. */await loadBkashDeliveryConfig();await loadCheckoutPaymentConfig();selectedPaymentMethod='cod';updateCheckoutTotals();setCheckoutStep(1);$('checkoutModal').classList.add('open');$('checkoutModal').setAttribute('aria-hidden','false');document.body.classList.add('no-scroll')}
function closeCheckout(){$('checkoutModal').classList.remove('open');$('checkoutModal').setAttribute('aria-hidden','true');document.body.classList.remove('no-scroll')}
function updateCheckoutTotals(){const subtotal=selectedCartSubtotal(),discount=Number(appliedCoupon?.discount_amount||0),fee=checkoutDeliveryFee(subtotal,discount);updateFreeDeliveryMessage(subtotal,discount);$('checkoutSubtotal').textContent=money(subtotal);$('checkoutDelivery').textContent=money(fee);$('checkoutTotal').textContent=money(subtotal+fee-discount);$('couponDiscountRow').hidden=!appliedCoupon;$('checkoutDiscount').textContent='−'+money(appliedCoupon?.discount_amount||0);renderBkashCheckout();if(checkoutStep===3)renderCheckoutReview()}
$('trackSuccessOrder')?.addEventListener('click',()=>{const orderInput=document.querySelector('#trackingForm input[name="order_number"]');if(orderInput)orderInput.value=$('successOrderNumber').textContent.trim();closeCheckout();const section=$('track-order');section?.scrollIntoView({behavior:'smooth',block:'start'});document.querySelector('#trackingForm input[name="phone"]')?.focus({preventScroll:true});});
$('bagCheckout').onclick=openCheckout;$('closeCheckout').onclick=closeCheckout;$('checkoutModal').addEventListener('click',e=>{if(e.target===$('checkoutModal'))closeCheckout()});$('deliveryArea').addEventListener('change',updateCheckoutTotals);$('continueShopping').onclick=()=>{closeCheckout();window.scrollTo({top:0,behavior:'smooth'})};
$('checkoutToShipping').onclick=()=>setCheckoutStep(2);
$('checkoutToPayment').onclick=()=>{const form=$('checkoutForm');for(const field of form.querySelectorAll('[data-checkout-stage="2"] input,[data-checkout-stage="2"] select,[data-checkout-stage="2"] textarea')){if(field.closest('[hidden]')||field.type==='hidden'||field.id==='deliveryAddressValue')continue;if(!field.checkValidity()){field.reportValidity();return}}const address=window.buildBangladeshDeliveryAddress?.();if(!address){$('checkoutError').textContent='Please complete your delivery address.';return}$('deliveryAddressValue').value=address;setCheckoutStep(3)};
document.querySelectorAll('[data-payment-method]').forEach(card=>card.addEventListener('click',()=>{if(card.disabled)return;selectedPaymentMethod=card.dataset.paymentMethod;renderPaymentCheckout();if(checkoutStep===3)renderCheckoutReview()}));
document.querySelectorAll('[data-checkout-back]').forEach(b=>b.addEventListener('click',()=>setCheckoutStep(Number(b.dataset.checkoutBack))));
$('checkoutForm').addEventListener('submit',async e=>{
 e.preventDefault();
 if(!selectedCartItems().length){$('checkoutError').textContent='Please select at least one product to place your order.';return}
 const form=e.currentTarget;
 const values=Object.fromEntries(new FormData(form).entries());
 const button=$('placeOrderButton');
 const feeNow=checkoutDeliveryFee(selectedCartSubtotal(),Number(appliedCoupon?.discount_amount||0));const needsPrepay=(selectedPaymentMethod==='cod'&&bkashDeliveryConfig.enabled&&feeNow>0)||selectedPaymentMethod==='bkash'||selectedPaymentMethod==='nagad';if(needsPrepay){const sender=String(values.bkash_sender_number||'').trim(),trx=String(values.bkash_trxid||'').trim();if(sender.replace(/\D/g,'').length<10){$('checkoutError').textContent='Enter the sender mobile number used to make the payment.';return}if(trx.length<6||trx.length>40){$('checkoutError').textContent='Enter a valid Transaction ID (at least 6 characters).';return}}
 button.disabled=true;button.textContent='SUBMITTING YOUR ORDER…';$('checkoutError').textContent='';
 try{
  const {data:{user:checkoutUser}}=await supabaseClient.auth.getUser();
  const checkoutEmail=String(values.customer_email||checkoutUser?.email||'').trim().toLowerCase()||null;
  const items=selectedCartItems().map(x=>({product_id:x.id,quantity:Number(x.qty),size:x.size||'One Size',color:x.color||'Default'}));
  const {data,error}=await supabaseClient.rpc('place_cod_order',{
   p_customer_name:values.customer_name,
   p_customer_phone:values.customer_phone,
   p_customer_email:checkoutEmail,
   p_delivery_area:values.delivery_area,
   p_delivery_address:values.delivery_address,
   p_customer_note:values.customer_note||null,
   p_items:items,
   p_coupon_code:appliedCoupon?.code||null,
   p_bkash_sender_number:needsPrepay?String(values.bkash_sender_number||'').trim():null,
   p_bkash_trxid:needsPrepay?String(values.bkash_trxid||'').trim():null,
   p_payment_method:selectedPaymentMethod
  });
  if(error)throw error;
  const result=Array.isArray(data)?data[0]:data;
  if(!result?.order_number)throw new Error('Order response was incomplete. Please contact the store before trying again.');
  // Send confirmation after the order is safely created; email failure must not undo the order.
  try{
   const {data:confirmation,error:confirmationError}=await supabaseClient.functions.invoke('send-transactional-email',{body:{type:'order_confirmation',order_number:result.order_number,customer_phone:values.customer_phone}});
   if(confirmationError||confirmation?.error||confirmation?.skipped)console.warn('Order confirmation email was not sent:',confirmationError||confirmation);
  }catch(mailError){console.warn('Order confirmation email request failed:',mailError)}
  const total=result.order_total;
  const finalDeliveryFee=checkoutDeliveryFee(selectedCartSubtotal(),Number(appliedCoupon?.discount_amount||0));
  cart=cart.filter(x=>!isCartItemSelected(x));saveBag();
  $('checkoutFormWrap').hidden=true;
  $('orderSuccess').hidden=false;
  $('successOrderNumber').textContent=result.order_number;
  saveMyOrder(result.order_number, values.customer_phone);
  const deliveryFee=finalDeliveryFee;
  $('successPaymentMethod').textContent=selectedPaymentMethod==='bkash'?'bKash · Full payment':selectedPaymentMethod==='nagad'?'Nagad · Full payment':(bkashDeliveryConfig.enabled&&deliveryFee>0?'Cash on Delivery · Delivery paid by bKash':'Cash on Delivery');$('successOrderTotal').textContent=selectedPaymentMethod==='bkash'?'Paid by bKash: '+money(total):selectedPaymentMethod==='nagad'?'Paid by Nagad: '+money(total):(bkashDeliveryConfig.enabled&&deliveryFee>0?'Delivery charge paid by bKash: '+money(deliveryFee)+' · Remaining COD: '+money(Math.max(0,Number(total)-deliveryFee)):'Total payable on delivery: '+money(total));
 }catch(err){
  console.error('Checkout error:',err);
  $('checkoutError').textContent=err.message||'Your order could not be submitted. Please check your details and try again.';
 }finally{
  button.disabled=false;button.textContent=selectedPaymentMethod==='bkash'?'PLACE ORDER · PAID BY BKASH':selectedPaymentMethod==='nagad'?'PLACE ORDER · PAID BY NAGAD':'PLACE ORDER · CASH ON DELIVERY';
 }
});
let lastFlashSignature='';
function refreshFlashSales(){
 const now=Date.now();
 document.querySelectorAll('[data-flash-end]').forEach(el=>{const end=Number(el.dataset.flashEnd);el.textContent='ENDS IN '+countdownText(end-now)});
 document.querySelectorAll('[data-flash-start]').forEach(el=>{const start=Number(el.dataset.flashStart);el.textContent='FLASH SALE STARTS IN '+countdownText(start-now)});
 const signature=productsCache.map(p=>{const f=flashState(p,now);return `${p.id}:${f.active}:${f.active?f.sale:f.regular}`}).join('|');
 if(signature!==lastFlashSignature&&lastFlashSignature){
  cart.forEach(item=>{const p=productsCache.find(x=>x.id===item.id);if(p){item.price=effectivePrice(p);item.regularPrice=Number(p.price);item.salePrice=flashState(p).active?Number(p.sale_price):null}});
  sessionStorage.setItem('or_cart',JSON.stringify(cart));renderBag();updateCheckoutTotals();
  const detail=$('productDetail');if(detail?.classList.contains('open')&&activeProduct){$('detailPrice').innerHTML=priceMarkup(activeProduct);renderRelatedProducts(activeProduct)}
 }
 lastFlashSignature=signature;
}
setInterval(refreshFlashSales,1000);
renderProducts();updateCart();renderBag();ensureMyOrdersUI();renderMyOrders();
// Category tiles filter the live Supabase product list without changing checkout/admin flows.
function applyCategoryFilter(category){
 activeCategoryFilter=category||'';
 const grid=$('productGrid');if(!grid)return;
 const normalize=v=>String(v||'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const aliases={shoe:['shoe','shoes','footwear'],watch:['watch','watches','accessories'],sweatshirt:['sweatshirt','sweepshirt','sweatshirts','hoodie'],tshirt:['tshirt','tshirts','tee','tees'],shirts:['shirt','shirts'],pants:['pant','pants','jeans','trousers']};
 const wanted=aliases[normalize(category)]||[normalize(category)];
 const filtered=productsCache.filter(p=>{const c=normalize(p.category?.name||p.category||'');return wanted.some(w=>c===w||c.includes(w)||normalize(p.name).includes(w));});
 grid.innerHTML=filtered.length?filtered.map(card).join(''):'<p class="helper">No products found in this category yet.</p>';
 grid.querySelectorAll('[data-product]').forEach(el=>{if(el.dataset.productBound)return;el.dataset.productBound='1';const open=()=>openProduct(el.dataset.product);el.addEventListener('click',e=>{if(e.target.closest('[data-wishlist],[data-card-action]'))return;open()});el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}})});grid.querySelectorAll('[data-wishlist]').forEach(b=>{if(b.dataset.wishBound)return;b.dataset.wishBound='1';b.addEventListener('click',e=>{e.stopPropagation();toggleWishlist(b.dataset.wishlist)})});
 const heading=document.querySelector('#new .section-heading h2');if(heading)heading.innerHTML=activeCategoryFilter?escapeHtml(category)+'<span>.</span>':'New arrivals<span>.</span>';
 document.querySelectorAll('.product-grid').forEach(el=>{if(el.id!=='productGrid')el.closest('.section')?.classList.toggle('category-filter-hidden',!!activeCategoryFilter)});
 if(activeCategoryFilter){
  const target=$('new');
  if(target){
   const reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
   const header=document.querySelector('.site-header');
   const offset=(header?header.getBoundingClientRect().height:0)+12;
   const start=window.scrollY;
   const end=Math.max(0,target.getBoundingClientRect().top+start-offset);
   if(window.__orCategoryScrollFrame)cancelAnimationFrame(window.__orCategoryScrollFrame);
   if(reduce){window.scrollTo(0,end);}
   else{
    const duration=Math.min(1250,Math.max(850,Math.abs(end-start)*0.55));
    const began=performance.now();
    const root=document.documentElement,oldBehavior=root.style.scrollBehavior;
    root.style.scrollBehavior='auto';
    const step=(now)=>{
     const p=Math.min(1,(now-began)/duration);
     const eased=p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2;
     window.scrollTo(0,start+(end-start)*eased);
     if(p<1)window.__orCategoryScrollFrame=requestAnimationFrame(step);
     else{root.style.scrollBehavior=oldBehavior;window.__orCategoryScrollFrame=0;}
    };
    window.__orCategoryScrollFrame=requestAnimationFrame(step);
   }
  }
 }
}
document.querySelectorAll('.category-card[data-category]').forEach(tile=>tile.addEventListener('click',e=>{e.preventDefault();applyCategoryFilter(tile.dataset.category);}));

const nav=$('mainNav');const menuToggle=$('menuToggle');if(!document.querySelector('.category-links')&&nav&&menuToggle){menuToggle.addEventListener('click',()=>{const open=nav.classList.toggle('open');menuToggle.setAttribute('aria-expanded',String(open));menuToggle.setAttribute('aria-label',open?'Close menu':'Open menu')});nav.querySelectorAll('a').forEach(link=>link.addEventListener('click',()=>{nav.classList.remove('open');menuToggle.setAttribute('aria-expanded','false')}));}
$('newsletterForm')?.addEventListener('submit',async e=>{
 e.preventDefault();const form=e.currentTarget,button=form.querySelector('button'),message=$('newsletterMessage'),email=$('newsletterEmail')?.value.trim().toLowerCase();
 if(!$('newsletterConsent')?.checked){message.textContent='Please agree to receive email updates.';return}
 if(!email){message.textContent='Enter a valid email address.';return}
 button.disabled=true;button.textContent='SUBSCRIBING…';message.textContent='';
 try{const {error}=await supabaseClient.from('or_email_subscribers').insert({email,consent:true,source:'website-newsletter',status:'subscribed'});
  if(error&&error.code==='23505')message.textContent='This email is already subscribed.';else if(error)throw error;else{message.textContent='You’re subscribed! Watch your inbox for new arrivals and offers.';form.reset()}
 }catch(err){message.textContent='Subscription failed. Please try again later.';console.error('Newsletter subscription:',err)}finally{button.disabled=false;button.textContent='SUBSCRIBE '}
});
document.addEventListener('outfit:content-loaded',()=>{if($('deliveryArea'))updateCheckoutTotals()});
// The new loader owns the announcement. Keep only a fallback for previously cached HTML.
if(!window.ORStoreDisplay)(async()=>{const {data}=await supabaseClient.from('store_settings').select('value').eq('key','announcement').maybeSingle();const target=$('announcementText')||$('announcement');if(data?.value&&target)target.textContent=data.value;})();
loadBkashDeliveryConfig();
loadFreeDeliveryConfig();


// Privacy-preserving customer order lookup: server verifies order number + phone.
const trackingForm=$('trackingForm');
function orderTimelineMarkup(status){const steps=[['pending','Order placed'],['confirmed','Confirmed'],['processing','Preparing'],['shipped','Shipped'],['delivered','Delivered']];const current=steps.findIndex(x=>x[0]===status);if(status==='cancelled')return '<div class="or-order-timeline cancelled"><strong>Order cancelled</strong><p>This order has been cancelled.</p></div>';return '<div class="or-order-timeline">'+steps.map((x,i)=>'<div class="or-timeline-step '+(i<current?'done':i===current?'active':'')+'"><span class="or-timeline-dot">'+(i<current?'✓':i+1)+'</span><span>'+x[1]+'</span></div>').join('')+'</div>';}
trackingForm?.addEventListener('submit',async e=>{
 e.preventDefault();
 const values=Object.fromEntries(new FormData(trackingForm).entries());
 const button=$('trackOrderButton');
 const errorBox=$('trackingError');
 const resultBox=$('trackingResult');
 button.disabled=true;button.textContent='LOOKING UP…';errorBox.textContent='';resultBox.hidden=true;resultBox.innerHTML='';
 try{
  const {data,error}=await supabaseClient.rpc('track_customer_order',{
   p_order_number:String(values.order_number||'').trim().toUpperCase(),
   p_phone:String(values.phone||'').trim()
  });
  if(error)throw error;
  if(!data||data.found!==true)throw new Error('We could not find an order matching those details. Check the order number and phone number, then try again.');
  const statusLabels={pending:'Pending',confirmed:'Confirmed',processing:'Processing',shipped:'Shipped',delivered:'Delivered',cancelled:'Cancelled'};
  const items=Array.isArray(data.items)?data.items:[];
  const {data:paymentInfo,error:paymentError}=await supabaseClient.rpc('track_customer_bkash_payment',{
   p_order_number:String(values.order_number||'').trim().toUpperCase(),
   p_phone:String(values.phone||'').trim()
  });
  if(paymentError)throw paymentError;
  const bkashStatus=paymentInfo?.bkash_payment_status||'not_required';
  const bkashLabels={pending:'Pending · Payment is being reviewed',verified:'Verified · Payment confirmed',rejected:'Rejected · Payment was not accepted',not_required:'Not required · Cash on Delivery'};
  const showBkash=paymentInfo?.payment_method==='bkash_delivery_cod';
  const paymentPanel=showBkash?`<div class="tracking-meta"><div><span>bKash delivery payment</span><strong>${escapeHtml(bkashLabels[bkashStatus]||'Status unavailable')}</strong><small>Delivery fee: ${money(paymentInfo.delivery_fee)}</small></div></div>`:'';
  resultBox.innerHTML=`<h3>Order ${escapeHtml(data.order_number)}</h3><span class="tracking-status">${escapeHtml(statusLabels[data.status]||data.status)}</span>${orderTimelineMarkup(data.status)}${paymentPanel}<div class="tracking-meta"><div><span>Order date</span><strong>${escapeHtml(new Date(data.created_at).toLocaleDateString('en-GB'))}</strong></div><div><span>Order status</span><strong>${escapeHtml(statusLabels[data.status]||data.status)}</strong></div><div><span>Delivery area</span><strong>${data.delivery_area==='inside_dhaka'?'Inside Dhaka':'Outside Dhaka'}</strong></div><div><span>Total payable</span><strong>${money(data.total)}</strong></div></div><div class="tracking-items"><b>Order items</b>${items.map(item=>`<div class="tracking-item"><span>${escapeHtml(item.product_name)} · ${escapeHtml(item.size||'One Size')} / ${escapeHtml(item.color||'Default')} × ${Number(item.quantity)}</span><strong>${money(item.line_total)}</strong></div>`).join('')}</div>`;
  resultBox.hidden=false;
 }catch(err){console.error('Order tracking error:',err);errorBox.textContent=err.message||'Unable to look up this order right now.';}
 finally{button.disabled=false;button.textContent='TRACK ORDER ';}
});


// My Orders: keep recent order references on this device only. The existing
// secure Supabase RPCs still verify each order using its order number + phone.
const MY_ORDERS_KEY='or_my_orders_v1';
function getMyOrders(){try{const v=JSON.parse(localStorage.getItem(MY_ORDERS_KEY)||'[]');return Array.isArray(v)?v.filter(x=>x&&x.order_number&&x.phone).slice(0,10):[]}catch(_){return []}}
function saveMyOrder(orderNumber,phone){
 const order={order_number:String(orderNumber||'').trim().toUpperCase(),phone:String(phone||'').trim(),saved_at:new Date().toISOString()};
 if(!order.order_number||!order.phone)return;
 const all=getMyOrders().filter(x=>x.order_number!==order.order_number);
 all.unshift(order);
 try{localStorage.setItem(MY_ORDERS_KEY,JSON.stringify(all.slice(0,10)))}catch(err){console.warn('Could not save this order on this device:',err)}
 renderMyOrders();
}
function ensureMyOrdersUI(){ return; }

async function getSavedOrderStatus(order){
 const args={p_order_number:order.order_number,p_phone:order.phone};
 const [{data,error},{data:paymentInfo,error:paymentError}]=await Promise.all([
  supabaseClient.rpc('track_customer_order',args),
  supabaseClient.rpc('track_customer_bkash_payment',args)
 ]);
 if(error)throw error;if(paymentError)throw paymentError;
 if(!data||data.found!==true)throw new Error('Order could not be verified.');
 return {data,paymentInfo};
}
async function renderMyOrders(refresh=false){
 ensureMyOrdersUI();const list=$('myOrdersList');if(!list)return;
 const orders=getMyOrders();
 if(!orders.length){list.innerHTML='<p class="my-orders-empty">No saved orders yet. After you place an order on this device, it will appear here automatically.</p>';return}
 const statusLabels={pending:'Pending',confirmed:'Confirmed',processing:'Processing',shipped:'Shipped',delivered:'Delivered',cancelled:'Cancelled'};
 const bkashLabels={pending:'bKash · Pending',verified:'bKash · Verified',rejected:'bKash · Rejected',not_required:'Cash on Delivery'};
 list.innerHTML=orders.map((o,i)=>`<article class="my-order-card" data-my-order="${i}"><div class="my-order-main"><strong>${escapeHtml(o.order_number)}</strong><small>Saved ${escapeHtml(new Date(o.saved_at||Date.now()).toLocaleDateString('en-GB'))}</small><span class="my-order-state" data-order-status>Loading latest status…</span><small data-payment-status></small></div><div class="my-order-actions"><button type="button" class="my-order-action" data-refresh-order="${i}">REFRESH ↻</button><button type="button" class="my-order-action remove" data-remove-order="${i}">REMOVE</button></div></article>`).join('');
 list.querySelectorAll('[data-remove-order]').forEach(btn=>btn.addEventListener('click',()=>{const next=getMyOrders();next.splice(Number(btn.dataset.removeOrder),1);localStorage.setItem(MY_ORDERS_KEY,JSON.stringify(next));renderMyOrders()}));
 list.querySelectorAll('[data-refresh-order]').forEach(btn=>btn.addEventListener('click',()=>refreshOne(Number(btn.dataset.refreshOrder),btn)));
 const jobs=orders.map((order,i)=>refreshOne(i,null));
 await Promise.allSettled(jobs);
 async function refreshOne(index,button){
  const order=orders[index],card=list.querySelector(`[data-my-order="${index}"]`);if(!card)return;
  const status=card.querySelector('[data-order-status]'),payment=card.querySelector('[data-payment-status]');
  if(button){button.disabled=true;button.textContent='CHECKING…'}
  try{
   const {data,paymentInfo}=await getSavedOrderStatus(order);
   status.textContent=statusLabels[data.status]||String(data.status||'Status unavailable');
   const bkashStatus=paymentInfo?.bkash_payment_status||'not_required';
   payment.textContent=paymentInfo?.payment_method==='bkash_delivery_cod'?(bkashLabels[bkashStatus]||'bKash · Status unavailable'):'Cash on Delivery';
  }catch(err){status.textContent='Could not refresh';payment.textContent='Check your connection or use Track Order below.';console.warn('My Orders refresh:',err)}
  finally{if(button){button.disabled=false;button.textContent='REFRESH ↻'}}
 }
}


// Wishlist is stored locally on this device; it does not require customer accounts.
function toggleWishlist(id){if(wishlist.has(id))wishlist.delete(id);else wishlist.add(id);localStorage.setItem('or_wishlist',JSON.stringify([...wishlist]));document.querySelectorAll(`[data-wishlist="${CSS.escape(id)}"]`).forEach(b=>{const on=wishlist.has(id);b.classList.toggle('active',on);b.textContent=on?'♥':'♡';b.setAttribute('aria-label',on?'Remove from wishlist':'Add to wishlist')});}
document.addEventListener('click',e=>{const heart=e.target.closest('[data-wishlist]');if(heart){e.preventDefault();e.stopPropagation();toggleWishlist(heart.dataset.wishlist);}});
document.querySelector('.header-heart')?.addEventListener('click',()=>{const ids=[...wishlist];if(!ids.length){alert('Your wishlist is empty. Tap the heart on a product to save it.');return}const names=ids.map(id=>productsCache.find(p=>p.id===id)).filter(Boolean).map(p=>'• '+p.name);alert('YOUR WISHLIST\n\n'+(names.join('\n')||'Saved products are currently unavailable.'));});
async function loadProductReviews(id){
 const host=$('productReviews'),summary=$('productReviewSummary');if(!host)return;
 host.innerHTML='<p class="helper">Loading reviews…</p>';
 const {data,error}=await supabaseClient.from('product_reviews').select('customer_name,rating,review_text,created_at,verified_purchase').eq('product_id',id).eq('is_approved',true).eq('verified_purchase',true).order('created_at',{ascending:false}).limit(20);
 if(error){host.innerHTML='<p class="helper">Reviews are temporarily unavailable.</p>';if(summary)summary.textContent='';return}
 if(activeProduct&&activeProduct.id!==id)return;
 const rows=data||[],average=rows.length?rows.reduce((n,r)=>n+Number(r.rating||0),0)/rows.length:0;
 if(summary)summary.innerHTML=rows.length?`<strong>${average.toFixed(1)} / 5</strong><span class="review-stars">${'★'.repeat(Math.round(average))}${'☆'.repeat(5-Math.round(average))}</span><small>${rows.length} approved review${rows.length===1?'':'s'}</small>`:'<small>No approved ratings yet.</small>';
 host.innerHTML=rows.map(r=>`<article class="product-review-card"><div class="review-stars">${'★'.repeat(r.rating)}${'☆'.repeat(5-r.rating)}</div><p>${escapeHtml(r.review_text)}</p><small>${escapeHtml(r.customer_name)} · ${new Date(r.created_at).toLocaleDateString()} ${r.verified_purchase?'<span class="verified-review">✓ Verified buyer</span>':''}</small></article>`).join('')||'<p class="helper">No approved reviews yet. Be the first verified buyer to review this product.</p>';
}
function renderRelatedProducts(product){
 const host=$('relatedProducts');if(!host)return;
 const panel=host.closest('.related-products-panel');
 // Only recommend real, active products from the same category.
 const items=productsCache.filter(p=>p.id!==product.id&&p.is_active!==false&&product.category_id&&String(p.category_id)===String(product.category_id))
  .sort((a,b)=>Number(Number(b.stock)>0)-Number(Number(a.stock)>0)||Number(!!b.best_seller)-Number(!!a.best_seller)).slice(0,8);
 if(panel)panel.hidden=!items.length;
 const offset=host.dataset.relatedFor===String(product.id)?host.scrollLeft:0;host.dataset.relatedFor=String(product.id);host.setAttribute('aria-label','Related products. Scroll to see more.');
 host.innerHTML=items.map(p=>{
  const img=p.image_urls?.[0]||p.image||'',f=flashState(p);
  const badge=f.active?`<span class="related-discount">-${Math.round((f.regular-f.sale)/f.regular*100)}%</span>`:'';
  return `<button type="button" class="related-product-card" data-recommend-product="${escapeHtml(p.id)}"><span class="related-photo">${img?`<img src="${escapeHtml(img)}" alt="" loading="lazy" decoding="async">`:'<span class="related-no-image">Image unavailable</span>'}${badge}</span><span class="related-info"><b>${escapeHtml(p.name)}</b><span class="related-price"><span class="${f.active?'related-sale-price':''}">৳ ${effectivePrice(p).toLocaleString('en-BD')}</span>${f.active?`<s>৳ ${f.regular.toLocaleString('en-BD')}</s>`:''}</span></span></button>`;
 }).join('');
 host.scrollLeft=offset;
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-recommend-product]');if(!b)return;
 e.preventDefault();e.stopPropagation();
 await openProduct(b.dataset.recommendProduct);
 $('relatedProducts').scrollLeft=0;
 const detailPanel=$('productDetail')?.querySelector('.detail-panel');if(detailPanel)detailPanel.scrollTop=0;
});
$('reviewForm')?.addEventListener('submit',async e=>{
 e.preventDefault();if(!activeProduct)return;
 const f=e.currentTarget,v=Object.fromEntries(new FormData(f).entries()),status=$('reviewMessage'),button=f.querySelector('button[type="submit"]');
 status.textContent='Verifying your delivered order…';if(button){button.disabled=true;button.textContent='VERIFYING…'}
 try{
  const {data,error}=await supabaseClient.rpc('submit_verified_product_review',{
   p_order_number:String(v.order_number||'').trim(),p_phone:String(v.phone||'').trim(),
   p_product_id:activeProduct.id,p_rating:Number(v.rating),p_review_text:String(v.review_text||'').trim()
  });
  if(error)throw error;
  const result=Array.isArray(data)?data[0]:data;
  f.reset();status.textContent=result?.message||'Thank you! Your verified review has been sent for admin approval.';
  await loadProductReviews(activeProduct.id);
 }catch(err){status.textContent=err.message||'Could not submit your review. Please check the order details.';}
 finally{if(button){button.disabled=false;button.textContent='SUBMIT REVIEW'}}
});
async function loadHomepageReviews(){const host=$('homepageReviews');if(!host)return;const {data,error}=await supabaseClient.from('product_reviews').select('customer_name,rating,review_text,verified_purchase,products(name)').eq('is_approved',true).eq('verified_purchase',true).order('created_at',{ascending:false}).limit(6);if(error){host.innerHTML='<p class="helper">Customer reviews will appear here.</p>';return}host.innerHTML=(data||[]).map(r=>`<article class="review-card"><div class="review-stars">${'★'.repeat(r.rating)}${'☆'.repeat(5-r.rating)}</div><p>${escapeHtml(r.review_text)}</p><b>${escapeHtml(r.customer_name)}</b> ${r.verified_purchase?'<span class="verified-review">✓ Verified buyer</span>':''}<br><small>${escapeHtml(r.products?.name||'Outfit Reload customer')}</small></article>`).join('')||'<p class="helper">Be the first to share your experience with Outfit Reload.</p>';}
$('applyCoupon')?.addEventListener('click',async()=>{const code=$('couponCode').value.trim(),msg=$('couponMessage'),subtotal=selectedCartSubtotal();if(!code){msg.textContent='Enter a coupon code first.';return}msg.textContent='Checking coupon…';const {data,error}=await supabaseClient.rpc('validate_discount_coupon',{p_code:code,p_subtotal:subtotal});const r=Array.isArray(data)?data[0]:data;if(error||!r?.valid){appliedCoupon=null;msg.textContent=error?.message||r?.message||'Coupon could not be applied.';updateCheckoutTotals();return}appliedCoupon={code:r.code,discount_amount:Number(r.discount_amount)};msg.textContent=r.message+' You saved '+money(appliedCoupon.discount_amount)+'.';updateCheckoutTotals();});
loadHomepageReviews();


// Open the existing shopping bag when a standalone product page sends a customer back here.
window.addEventListener('load',()=>{
 const params=new URLSearchParams(window.location.search);
 if(params.get('openBag')==='1'){
  params.delete('openBag');
  const cleanUrl=window.location.pathname+(params.toString()?'?'+params.toString():'')+window.location.hash;
  window.history.replaceState({},'',cleanUrl);
  openBag();
 }
});
