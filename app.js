const supabaseClient = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);
window.ORShop?.useClient(supabaseClient);
const fallbackProducts = [
{name:"The Oxford Essential",category:"Shirts",price:1450,stock:18,image:"https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=700&q=80",tag:"NEW"}
];
const $=id=>document.getElementById(id);
function escapeHtml(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function savedList(storage,key){
 try{const data=JSON.parse(window[storage].getItem(key));if(Array.isArray(data))return data}catch{}
 return [];
}
let productsCache=[], activeProduct=null, activeVariants=[], selectedSize='', selectedColor='', activePurchaseMode='add', activeCategoryFilter='', pendingMagicBagImage=null, cart=savedList('sessionStorage','or_cart')
 .filter(x=>x?.id&&x.key&&Number.isFinite(Number(x.price))&&Number.isSafeInteger(Number(x.qty))&&Number(x.qty)>0)
 .map(x=>({...x,qty:Number(x.qty)}));
let wishlist=new Set(savedList('localStorage','or_wishlist').filter(x=>typeof x==='string')), appliedCoupon=null;
// Expose read-only storefront data and product actions for the standalone Collections page.
Object.defineProperty(window,'productsCache',{configurable:true,get:()=>productsCache});
window.card=card;window.openProduct=openProduct;window.toggleWishlist=toggleWishlist;
function isCartItemSelected(item){return item.selected!==false}
function selectedCartItems(){return cart.filter(isCartItemSelected)}
function selectionAvailable(){
 return selectedCartItems().every(item=>productsCache.some(p=>p.id===item.id&&Number(p.stock)>0)&&!(item.qty>item.maxQty));
}
function selectedCartSubtotal(){return selectedCartItems().reduce((n,x)=>n+Number(x.price)*Number(x.qty),0)}
function updateCart(){ const count=cart.reduce((n,x)=>n+Number(x.qty||0),0),selected=selectedCartItems(),selectedCount=selected.reduce((n,x)=>n+Number(x.qty||0),0); $('bagCount').textContent=count;$('bagCount').setAttribute('aria-label',count+' items in bag'); const checkout=$('bagCheckout'); if(checkout){checkout.disabled=selectedCount===0;checkout.classList.toggle('is-ready',selectedCount>0);checkout.textContent=selectedCount?'CHECKOUT SELECTED ('+selectedCount+') ':'SELECT ITEMS TO CHECKOUT';} }
function flashState(p,now=Date.now()){
 const sale=Number(p.sale_price),regular=Number(p.price),start=p.sale_starts_at?new Date(p.sale_starts_at).getTime():null,end=p.sale_ends_at?new Date(p.sale_ends_at).getTime():null;
 const valid=sale>0&&sale<regular,scheduled=!!(start&&end);
 const active=valid&&(!start||now>=start)&&(!end||now<end);
 return {active,valid,scheduled,start,end,sale,regular};
}
function effectivePrice(p){const f=flashState(p);return f.active?f.sale:f.regular}
function countdownText(ms){if(ms<=0)return '00:00:00';const sec=Math.floor(ms/1000),d=Math.floor(sec/86400),h=Math.floor(sec%86400/3600),m=Math.floor(sec%3600/60),s=sec%60;return d?`${d}d ${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`:`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`}
function priceMarkup(p){const f=flashState(p);if(f.active)return `<span class="sale-price">৳ ${f.sale.toLocaleString('en-BD')}</span> <s class="regular-price">৳ ${f.regular.toLocaleString('en-BD')}</s> <em class="discount-badge">${Math.round((f.regular-f.sale)/f.regular*100)}% OFF</em>${f.scheduled?`<small class="flash-countdown" data-flash-end="${f.end}">ENDS IN ${countdownText(f.end-Date.now())}</small>`:''}`;if(f.valid&&f.scheduled&&Date.now()<f.start)return `<span>৳ ${f.regular.toLocaleString('en-BD')}</span><small class="flash-start-countdown" data-flash-start="${f.start}">FLASH SALE STARTS IN ${countdownText(f.start-Date.now())}</small>`;return `<span>৳ ${f.regular.toLocaleString('en-BD')}</span>`}
function card(p){const img=(p.image_urls&&p.image_urls[0])||p.image||"https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=700&q=80";return `<article class="product-card" tabindex="0" data-product="${p.id||''}"><button class="wishlist-toggle ${wishlist.has(p.id)?'active':''}" data-wishlist="${p.id}" aria-label="${wishlist.has(p.id)?'Remove from wishlist':'Add to wishlist'}" aria-pressed="${wishlist.has(p.id)}" type="button">${wishlist.has(p.id)?'♥':'♡'}</button><div class="product-photo"><img src="${escapeHtml(img)}" alt="${escapeHtml(p.name)}" loading="lazy" decoding="async"><span class="product-tag">${p.new_arrival?"NEW ARRIVAL":p.best_seller?"BEST SELLER":p.featured?"FEATURED":p.trending?"TRENDING":"CURATED"}</span><span class="quick-view">VIEW DETAILS </span></div><div class="product-info"><h3 data-or-no-translate>${escapeHtml(p.name)}</h3><p class="product-prices">${priceMarkup(p)}</p><div class="product-card-actions"><button type="button" class="card-add-btn" data-card-action="add" data-product-id="${p.id}">ADD TO BAG</button><button type="button" class="card-buy-btn" data-card-action="buy" data-product-id="${p.id}">BUY NOW</button></div></div></article>`}
async function renderProducts(){
 const grid=$('productGrid');
 if(!grid)return;
 grid.innerHTML='<p class="helper or-grid-loading" role="status">Loading collection…</p>';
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
  window.ORCatalogLoaded=true;
  if(cart.length){
   for(const item of cart){
    const p=productsCache.find(p=>p.id===item.id);
    if(p)Object.assign(item,{name:p.name,image:p.image_urls?.[0]||p.image||'',price:effectivePrice(p),regularPrice:Number(p.price),salePrice:flashState(p).active?Number(p.sale_price):null});
   }
   saveBag();
  }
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
  window.ORCatalogLoaded=true;
  grid.innerHTML='<p class="helper">Could not load products. <button type="button">Try again</button></p>';
  grid.querySelector('button').onclick=()=>{catalogReady=renderProducts()};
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
async function openProduct(id,mode='add'){const p=productsCache.find(x=>x.id===id);if(!p)return;if(activeProduct?.id!==id)$('reviewForm')?.reset();activeProduct=p;activePurchaseMode=mode==='buy'?'buy':'add';selectedSize='';selectedColor='';$('detailName').textContent=p.name;$('detailPrice').innerHTML=priceMarkup(p);$('detailDescription').textContent=p.description||'A carefully selected piece from Outfit Reload 3.0.';$('detailMaterial').textContent=p.material||'Premium quality';const imgs=p.image_urls?.length?p.image_urls:[];$('detailImage').src=imgs[0]||'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=900&q=85';$('detailThumbs').innerHTML=imgs.map((u,i)=>`<button class="detail-thumb ${i===0?'active':''}" data-img="${escapeHtml(u)}"><img src="${escapeHtml(u)}" alt="Product image ${i+1}"></button>`).join('');$('detailThumbs').querySelectorAll('[data-img]').forEach(b=>b.onclick=()=>{$('detailImage').src=b.dataset.img;$('detailThumbs').querySelectorAll('button').forEach(x=>x.classList.remove('active'));b.classList.add('active')});
const {data,error}=await supabaseClient.from('product_variants').select('size,color,stock').eq('product_id',id);if(activeProduct?.id!==id)return;if(error){activeProduct=null;alert('Unable to check availability. Please try again.');return}activeVariants=data||[];const sizes=[...new Set(activeVariants.map(v=>v.size).filter(x=>x!=='One Size'))];const colors=[...new Set(activeVariants.map(v=>v.color).filter(x=>x!=='Default'))];const finalSizes=sizes.length?sizes:(p.sizes||[]);const finalColors=colors.length?colors:(p.colors||[]);$('detailSizes').innerHTML=finalSizes.length?finalSizes.map(s=>`<button class="choice" data-size="${escapeHtml(s)}">${escapeHtml(s)}</button>`).join(''):'<span class="helper">One size</span>';$('detailColors').innerHTML=finalColors.length?finalColors.map(c=>`<button class="choice" data-color="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join(''):'<span class="helper">Standard</span>';
$('detailSizes').querySelectorAll('[data-size]').forEach(b=>b.onclick=()=>{selectedSize=b.dataset.size;$('detailSizes').querySelectorAll('button').forEach(x=>x.classList.toggle('selected',x===b));updateAvailability()});$('detailColors').querySelectorAll('[data-color]').forEach(b=>b.onclick=()=>{selectedColor=b.dataset.color;if(p.sku?.startsWith('OR-EDIT27-')&&p.colors?.length===imgs.length){const index=p.colors.indexOf(selectedColor);if(index>=0)$('detailThumbs').children[index]?.click()}$('detailColors').querySelectorAll('button').forEach(x=>x.classList.toggle('selected',x===b));updateAvailability()});
$('detailQty').value=1;$('detailAvailability').textContent='Select size and colour to check availability.';$('addToBag').textContent=activePurchaseMode==='buy'?'BUY NOW · CONTINUE TO CHECKOUT ':'ADD TO BAG ';$('addToBag').classList.toggle('buy-now-mode',activePurchaseMode==='buy');$('addToBag').disabled=false;$('productDetail').classList.add('open');document.body.classList.add('no-scroll');window.ORShop?.recordView(p.id);window.ORShop?.sizeGuide($('orQuickSizeGuide'),p,activeVariants);window.ORPremium?.fitGuide($('orQuickSizeGuide'),p,activeVariants,$('detailSizes'));window.ORPremium?.zoomGallery(p,$('detailImage'),$('detailImage').closest('.detail-gallery'));loadProductReviews(id);renderRelatedProducts(p);window.ORPremium?.renderLook($('orQuickCompleteLook'),p,productsCache);window.ORPremium?.deliveryInfo($('orQuickSizeGuide')?.parentElement,window.OUTFIT_RELOAD_SETTINGS);}
function updateAvailability(){if(!activeProduct)return;const needSize=$('detailSizes').querySelector('[data-size]'),needColor=$('detailColors').querySelector('[data-color]');if((needSize&&!selectedSize)||(needColor&&!selectedColor)){$('detailAvailability').textContent='Please select '+(!selectedSize&&needSize?'a size':'')+(!selectedColor&&needColor?' a colour':'')+'.';return}const v=activeVariants.find(x=>(!needSize||x.size===selectedSize)&&(!needColor||x.color===selectedColor));const stock=v?Number(v.stock):(activeVariants.length?0:Number(activeProduct.stock||0));$('detailAvailability').textContent=stock>0?`In stock · ${stock} available`:'Currently out of stock';$('addToBag').disabled=stock<=0;}
function closeDetail(){$('productDetail').classList.remove('open');document.body.classList.remove('no-scroll')}
$('closeDetail').onclick=closeDetail;$('productDetail').addEventListener('click',e=>{if(e.target===$('productDetail'))closeDetail()});
function flyProductToBag(){
 const source=$('detailImage');
 pendingMagicBagImage=null;
 try{window.ORMotion?.addedToBag(source)}catch(e){console.warn("Cart animation unavailable",e)}
 return Promise.resolve();
}
$('addToBag').onclick=async()=>{if(!activeProduct)return;const needSize=$('detailSizes').querySelector('[data-size]'),needColor=$('detailColors').querySelector('[data-color]');if((needSize&&!selectedSize)||(needColor&&!selectedColor)){alert('Please select size and colour first.');return}const variant=activeVariants.find(x=>(!needSize||x.size===selectedSize)&&(!needColor||x.color===selectedColor));const stock=variant?Number(variant.stock):(activeVariants.length?0:Number(activeProduct.stock||0));const qty=Math.max(1,Math.floor(Number($('detailQty').value)||1));if(qty>stock){alert('Only '+stock+' item(s) available.');return}const key=[activeProduct.id,selectedSize,selectedColor].join('|');const found=cart.find(x=>x.key===key);if(found){if(Number(found.qty)+qty>stock){alert("The bag would exceed available stock.");return}found.qty+=qty;found.selected=true}else cart.push({key,id:activeProduct.id,selected:true,name:activeProduct.name,image:$('detailImage').src,price:effectivePrice(activeProduct),regularPrice:Number(activeProduct.price),salePrice:flashState(activeProduct).active?Number(activeProduct.sale_price):null,size:selectedSize,color:selectedColor,qty});
 cart.find(x=>x.key===key).maxQty=stock;
 const mode=activePurchaseMode;
 if(mode==='buy')cart.forEach(item=>item.selected=item.key===key);
 saveBag();
 if(mode==='buy'){closeDetail();openCheckout();return;}
 flyProductToBag();closeDetail();/* Visual feedback never delays shopping. */};
// Product-card actions work on both the homepage and Collections page.
document.addEventListener('click',e=>{const action=e.target.closest('[data-card-action]');if(!action)return;e.preventDefault();e.stopPropagation();const id=action.dataset.productId,mode=action.dataset.cardAction;if(!id)return;pendingMagicBagImage=action.closest('.product-card')?.querySelector('.product-photo img')||action.closest('[data-product]')?.querySelector('.product-photo img')||null;openProduct(id,mode);});
function money(n){return '৳ '+Number(n||0).toLocaleString('en-BD')}
function renderBag(){
 const host=$('bagItems');if(!host)return;
 if(!cart.length){host.innerHTML='<div class="bag-empty"><span>◇</span><h3>Your bag is empty</h3><p>Discover something you love.</p></div>';$('bagSubtotal').textContent=money(0);updateCart();return}
 host.innerHTML=cart.map((x,i)=>{const p=productsCache.find(v=>v.id===x.id),img=(x.railImage&&p?.image_urls?.includes(x.railImage)?x.railImage:null)||p?.image_urls?.[0]||p?.image||x.image||'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';return `<article class="bag-item ${isCartItemSelected(x)?'is-selected':''}"><label class="bag-select"><input type="checkbox" data-bag-select="${i}" ${isCartItemSelected(x)?'checked':''} aria-label="Select ${escapeHtml(x.name)} for checkout"><span></span></label><img src="${escapeHtml(img)}" alt="${escapeHtml(x.name)}"><div class="bag-item-info"><h3 data-or-no-translate>${escapeHtml(x.name)}</h3><p>${escapeHtml(x.size||'One size')} · ${escapeHtml(x.color||'Standard')}</p><strong>${money(x.price)}${x.regularPrice&&x.regularPrice>x.price?` <s class="regular-price">${money(x.regularPrice)}</s>`:''}</strong><div class="bag-controls"><button data-minus="${i}" aria-label="Decrease quantity">−</button><span>${x.qty}</span><button data-plus="${i}" aria-label="Increase quantity">+</button><button class="bag-remove" data-remove="${i}">Remove</button></div></div></article>`}).join('');
 $('bagSubtotal').textContent=money(selectedCartSubtotal());
 const summaryLabel=$('bagSubtotal')?.parentElement?.querySelector('span');if(summaryLabel)summaryLabel.textContent='Selected subtotal';
 host.querySelectorAll('[data-bag-select]').forEach(b=>b.onchange=()=>{cart[Number(b.dataset.bagSelect)].selected=b.checked;saveBag()});
 host.querySelectorAll('[data-minus]').forEach(b=>b.onclick=()=>changeBagQty(+b.dataset.minus,-1));host.querySelectorAll('[data-plus]').forEach(b=>b.onclick=()=>changeBagQty(+b.dataset.plus,1));host.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{cart.splice(+b.dataset.remove,1);saveBag()});
}
function saveBag(){sessionStorage.setItem('or_cart',JSON.stringify(cart));updateCart();renderBag()}
function changeBagQty(i,delta){if(!cart[i])return;
 if(delta>0&&cart[i].qty+delta>cart[i].maxQty){alert('The bag would exceed available stock.');return}
 cart[i].qty+=delta;if(cart[i].qty<=0)cart.splice(i,1);saveBag()}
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
 document.querySelectorAll('[data-payment-method]').forEach(card=>{const method=card.dataset.paymentMethod;const cfg=method==='bkash'?checkoutPaymentConfig.bkash:method==='nagad'?checkoutPaymentConfig.nagad:null;const unavailable=!!cfg&&(!cfg.enabled||!String(cfg.number||'').trim());card.disabled=unavailable;card.classList.toggle('payment-unavailable',unavailable);if(unavailable)card.setAttribute('aria-label',method==='bkash'?'bKash payment not configured':'Nagad payment not configured');else card.removeAttribute('aria-label');const state=card.querySelector('.payment-status');if(state){state.hidden=!unavailable;state.textContent=unavailable?'Unavailable':'';}const active=method===selectedPaymentMethod;card.classList.toggle('selected',active);card.setAttribute('aria-checked',active?'true':'false');const radio=card.querySelector('.payment-radio');if(radio)radio.textContent=active?'✓':'';});
 const cfg=selectedPaymentMethod==='nagad'?checkoutPaymentConfig.nagad:checkoutPaymentConfig.bkash;
 const amount=needsDeliveryPrepay?fee:total;
 const method=selectedPaymentMethod==='nagad'?'Nagad':'bKash';
 if(needsDetails){$('paymentDetailsEyebrow').textContent=needsDeliveryPrepay?'DELIVERY PAYMENT':'FULL ORDER PAYMENT';$('paymentDetailsTitle').textContent=needsDeliveryPrepay?'Pay delivery charge by bKash':`Pay full amount by ${method}`;$('paymentInstructions').textContent=`Send ${money(amount)} via ${needsDeliveryPrepay?'bKash':method} (Send Money) to this number:`;$('paymentAccountNumber').textContent=(needsDeliveryPrepay?bkashDeliveryConfig.number:cfg.number)||'Payment number not configured';
  const qrUrl=cfg.qr_enabled?cfg.qr_url:'';const qrWrap=$('paymentQrWrap'),qr=$('paymentQrImage');qrWrap.hidden=!qrUrl;if(qrUrl){qr.src=qrUrl;qr.alt=method+' QR code';}else qr.removeAttribute('src');
 }
 const sender=$('bkashSenderNumber'),trx=$('bkashTrxId');if(sender){sender.required=needsDetails;sender.disabled=!needsDetails;sender.placeholder='01XXXXXXXXX';}if(trx){trx.required=needsDetails;trx.disabled=!needsDetails;trx.placeholder='Enter transaction ID';}
 const label=$('paymentSenderLabel');if(label)label.firstChild.textContent=(selectedPaymentMethod==='nagad'?'Nagad':'bKash')+' sender mobile number';
 const cod=document.querySelector('[data-payment-method=cod] .payment-copy small');if(cod)cod.textContent=bkashDeliveryConfig.enabled&&fee>0?'Pay the delivery charge now via bKash; pay the product amount on arrival.':'Pay the full amount when your parcel arrives.';
 const button=$('placeOrderButton');if(button){button.textContent=selectedPaymentMethod==='cod'?(needsDeliveryPrepay?'Place order · Delivery paid by bKash':'Place order · Cash on Delivery'):selectedPaymentMethod==='bkash'?'Place order · Paid by bKash':'Place order · Paid by Nagad';}
}
function renderBkashCheckout(){renderPaymentCheckout()}
function renderCheckoutCart(){
 const host=$('checkoutCartItems');if(!host)return;
 host.innerHTML=cart.length?cart.map((x,i)=>{const p=productsCache.find(v=>v.id===x.id),img=(x.railImage&&p?.image_urls?.includes(x.railImage)?x.railImage:null)||p?.image_urls?.[0]||p?.image||x.image||'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';return `<article class="checkout-cart-item ${isCartItemSelected(x)?'is-selected':''}"><label class="checkout-item-select"><input type="checkbox" data-checkout-select="${i}" ${isCartItemSelected(x)?'checked':''} aria-label="Select ${escapeHtml(x.name)} for this order"><span></span></label><img src="${escapeHtml(img)}" alt="${escapeHtml(x.name)}"><div class="checkout-cart-item-info"><b data-or-no-translate>${escapeHtml(x.name)}</b><small>${escapeHtml(x.size||'One Size')} · ${escapeHtml(x.color||'Standard')}</small><strong>${money(Number(x.price)*Number(x.qty))}</strong><div class="checkout-item-controls"><button type="button" data-checkout-minus="${i}" aria-label="Decrease quantity">−</button><span>Qty ${Number(x.qty)}</span><button type="button" data-checkout-plus="${i}" aria-label="Increase quantity">+</button><button type="button" class="checkout-item-remove" data-checkout-remove="${i}">Remove</button></div></div></article>`}).join(''):'<p class="checkout-empty-cart">Your cart is empty. Add a product to continue shopping.</p>';
 const chosen=selectedCartItems();$('checkoutItemCount').textContent=chosen.reduce((n,x)=>n+Number(x.qty),0)+' selected';$('checkoutCartSubtotal').textContent=money(selectedCartSubtotal());
 host.querySelectorAll('[data-checkout-select]').forEach(b=>b.onchange=()=>{cart[Number(b.dataset.checkoutSelect)].selected=b.checked;saveBag();renderCheckoutCart();updateCheckoutTotals()});
 host.querySelectorAll('[data-checkout-minus]').forEach(b=>b.onclick=()=>{changeBagQty(Number(b.dataset.checkoutMinus),-1);renderCheckoutCart();updateCheckoutTotals()});
 host.querySelectorAll('[data-checkout-plus]').forEach(b=>b.onclick=()=>{changeBagQty(Number(b.dataset.checkoutPlus),1);renderCheckoutCart();updateCheckoutTotals()});
 host.querySelectorAll('[data-checkout-remove]').forEach(b=>b.onclick=()=>{cart.splice(Number(b.dataset.checkoutRemove),1);saveBag();renderCheckoutCart();updateCheckoutTotals()});
 const next=$('checkoutToShipping');if(next)next.disabled=!chosen.length;
}
function renderCheckoutReview(){
 const chosen=selectedCartItems(),host=$('checkoutReviewItems');if(host)host.innerHTML=chosen.map(x=>`<div><span><span data-or-no-translate>${escapeHtml(x.name)}</span> × ${Number(x.qty)}<small class="or-review-variant">${escapeHtml(x.size||'One size')} · ${escapeHtml(x.color||'Standard')}</small></span><b>${money(Number(x.price)*Number(x.qty))}</b></div>`).join('');
 const subtotal=selectedCartSubtotal(),discount=Number(appliedCoupon?.discount_amount||0),fee=checkoutDeliveryFee(subtotal,discount),total=Math.max(0,subtotal-discount)+fee;updateFreeDeliveryMessage(subtotal,discount);
 $('reviewSubtotal').textContent=money(subtotal);$('reviewDelivery').textContent=money(fee);$('reviewDiscountRow').hidden=!appliedCoupon;$('reviewDiscount').textContent='−'+money(discount);
 const deliveryLabel=$('reviewDeliveryLabel');if(deliveryLabel)deliveryLabel.textContent='Delivery';
 let due=total,label='Total payable on delivery';
 if(selectedPaymentMethod==='cod'&&bkashDeliveryConfig.enabled&&fee>0){due=Math.max(0,total-fee);label='Remaining Cash on Delivery';}
 else if(selectedPaymentMethod==='bkash'||selectedPaymentMethod==='nagad'){label='Total to pay now';}
 $('reviewTotalLabel').textContent=label;$('reviewTotal').textContent=money(due);
}
function setCheckoutStep(step){
 checkoutStep=step;
 document.querySelectorAll('[data-checkout-stage]').forEach(el=>el.hidden=Number(el.dataset.checkoutStage)!==step);
 document.querySelectorAll('[data-progress]').forEach(el=>{const n=Number(el.dataset.progress);el.classList.toggle('active',n===step);el.classList.toggle('complete',n<step);if(n===step)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current')});
 if(step===1)renderCheckoutCart();if(step===3)renderCheckoutReview();
 const panel=$('checkoutModal').querySelector('.checkout-wizard'); panel.scrollTop=0;
 if($('checkoutModal').classList.contains('open'))document.querySelector('[data-checkout-stage="'+step+'"] h3')?.focus({preventScroll:true});
}
async function loadCheckoutDeliverySettings(){
 // Collections used to omit the CMS delivery charges: share the same configured fees.
 if(window.OUTFIT_RELOAD_SETTINGS)return;
 try{const {data,error}=await supabaseClient.from('store_settings').select('value').eq('key','cms_global').maybeSingle();if(error)throw error;const cfg=JSON.parse(data?.value||'{}');window.OUTFIT_RELOAD_SETTINGS={...cfg,deliveryInside:Number(cfg.deliveryInside??80),deliveryOutside:Number(cfg.deliveryOutside??130)};const area=$('deliveryArea');area.querySelector('[value=inside_dhaka]').textContent='Inside Dhaka · ৳'+window.OUTFIT_RELOAD_SETTINGS.deliveryInside.toLocaleString('en-BD');area.querySelector('[value=outside_dhaka]').textContent='Outside Dhaka · ৳'+window.OUTFIT_RELOAD_SETTINGS.deliveryOutside.toLocaleString('en-BD');}catch(err){console.warn('Delivery settings unavailable:',err);}
}
async function openCheckout(){
 await catalogReady;
 if(orOrderSubmitting)return;
 if(!selectionAvailable()){
  openBag();alert(window.ORLanguage?.get()==='bn'?'কিছু পণ্য এখন পাওয়া যাচ্ছে না। রিফ্রেশ করুন বা সেগুলো বাদ দিন।':'Some selected items are unavailable. Refresh the page or uncheck those items.');return;
 }
 if($('placeOrderButton'))$('placeOrderButton').disabled=false;if(!selectedCartItems().length)return;closeBag();couponRequest++;$('checkoutForm').reset();document.dispatchEvent(new Event('or:checkout-reset'));appliedCoupon=null;if($('couponMessage'))$('couponMessage').textContent='';$('checkoutError').textContent='';if($('checkoutShippingError'))$('checkoutShippingError').textContent='';$('checkoutFormWrap').hidden=false;$('orderSuccess').hidden=true;$('checkoutModal').querySelector('.checkout-wizard').classList.remove('or-checkout-complete');delete $('checkoutTitle').dataset.orEn;delete $('checkoutTitle').dataset.orBn;$('checkoutTitle').textContent='Checkout';/* Always load the latest admin bKash setting before deciding which payment options to show. Direct Buy can reach checkout before the page's background settings request finishes. */await Promise.all([loadCheckoutDeliverySettings(),loadBkashDeliveryConfig()]);await loadCheckoutPaymentConfig();selectedPaymentMethod='cod';updateCheckoutTotals();setCheckoutStep(1);$('checkoutModal').classList.add('open');$('checkoutModal').setAttribute('aria-hidden','false');document.body.classList.add('no-scroll');$('checkoutModal').querySelector('.checkout-wizard').scrollTop=0;$('closeCheckout').focus({preventScroll:true})}
function closeCheckout(){if(orOrderSubmitting)return;$('checkoutModal').classList.remove('open');$('checkoutModal').setAttribute('aria-hidden','true');document.body.classList.remove('no-scroll')}
function updateCheckoutTotals(){
 const subtotal=selectedCartSubtotal();
 if(appliedCoupon&&appliedCoupon.subtotal!==subtotal){
  appliedCoupon=null;
  $('couponMessage').textContent='Your bag changed. Apply your coupon again.';
 }
 const discount=Number(appliedCoupon?.discount_amount||0),fee=checkoutDeliveryFee(subtotal,discount);updateFreeDeliveryMessage(subtotal,discount);$('checkoutSubtotal').textContent=money(subtotal);$('checkoutDelivery').textContent=money(fee);$('checkoutTotal').textContent=money(subtotal+fee-discount);$('couponDiscountRow').hidden=!appliedCoupon;$('checkoutDiscount').textContent='−'+money(appliedCoupon?.discount_amount||0);renderBkashCheckout();if(checkoutStep===3)renderCheckoutReview()}
// Order receipt: only render after the database confirms the order. Shared by Home and Collections.
const orReceiptLabel=(en,bn,tag='span')=>`<${tag} data-or-en="${escapeHtml(en)}" data-or-bn="${escapeHtml(bn)}">${escapeHtml(en)}</${tag}>`;
const orReceiptIcons={
 check:'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="m8 16 5 5 11-12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
 copy:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>',
 box:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 9 5v8l-9 5-9-5V8l9-5Z"/><path d="m3 8 9 5 9-5M12 13v8M7.5 5.5l9 5"/></svg>',
 truck:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h12v11H3zM15 10h3l3 3v4h-6"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="2"/></svg>',
 arrow:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>'
};
const orReceiptCSS=`
#checkoutModal .or-checkout-complete .or-checkout-header{background:#faf8f4;border-bottom:1px solid #e9e2d8}
#checkoutModal #orderSuccess.or-receipt{--receipt-ink:#242a26;--receipt-muted:#686f68;--receipt-green:#28623f;--receipt-line:#e2e4dc;max-width:680px;margin:auto;padding:24px 25px 30px;text-align:left;color:var(--receipt-ink);font-family:'DM Sans',system-ui,sans-serif}
#checkoutModal .or-receipt *{box-sizing:border-box}
#checkoutModal .or-receipt svg{width:20px;height:20px;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;fill:none;display:block;flex:none}
#checkoutModal .or-receipt-hero{position:relative;overflow:hidden;text-align:center;background:#ebf3e9;border:1px solid #dae7d7;border-radius:22px;padding:27px 15px 23px;color:#234a34;isolation:isolate}
#checkoutModal .or-receipt-hero::before,#checkoutModal .or-receipt-hero::after{content:"";z-index:-1;position:absolute;width:220px;height:220px;border:1px solid #d4e4d3;border-radius:50%;right:-128px;top:-107px}
#checkoutModal .or-receipt-hero::after{width:275px;height:275px;right:-157px;top:-134px}
#checkoutModal .or-receipt-check{width:68px;height:68px;display:grid;place-items:center;border-radius:50%;margin:0 auto 15px;background:#28623f;color:#fff;box-shadow:0 0 0 7px #d8e9d6,0 6px 20px #28623f20;animation:orReceiptPop .48s cubic-bezier(.2,.85,.3,1.4) both}
#checkoutModal .or-receipt-check svg{width:37px;height:37px}
#checkoutModal .or-receipt-hero h2{font:750 clamp(24px,5vw,35px)/1.18 'DM Sans',system-ui,sans-serif;letter-spacing:-.8px;margin:6px 0 9px;color:#183a29}
#checkoutModal .or-receipt-hero .or-receipt-status{display:inline-flex;align-items:center;gap:6px;font-weight:700;font-size:11px;letter-spacing:.6px;text-transform:uppercase;color:#316947}
#checkoutModal .or-receipt-status:before{content:"";width:7px;height:7px;border-radius:50%;background:#388254}
#checkoutModal .or-receipt-hero p{max-width:430px;margin:0 auto;color:#47674f;font-size:13px;line-height:1.6}
#checkoutModal .or-receipt-card{background:#fff;border:1px solid var(--receipt-line);border-radius:16px;margin-top:14px;padding:17px;box-shadow:0 3px 13px #302b2010}
#checkoutModal .or-receipt-reference{display:flex;align-items:center;gap:12px;justify-content:space-between}
#checkoutModal .or-receipt-label{font-size:12px;font-weight:650;color:var(--receipt-muted);margin:0 0 5px;display:block}
#checkoutModal #successOrderNumber{font-size:clamp(18px,4.4vw,23px);font-weight:800;line-height:1.3;letter-spacing:.35px;color:var(--receipt-ink);display:block;overflow-wrap:anywhere;user-select:all}
#checkoutModal .or-receipt-ref-main{min-width:0}
#checkoutModal .or-receipt-copy{display:inline-flex;align-items:center;justify-content:center;gap:7px;border:1px solid #d9e3d7;background:#f5f8f3;color:#28623f;border-radius:10px;padding:0 12px;min-height:44px;font-weight:750;font-size:12px;cursor:pointer;white-space:nowrap}
#checkoutModal .or-receipt-copy:focus-visible,#checkoutModal .or-receipt-actions button:focus-visible{outline:3px solid #c98a4c;outline-offset:3px}
#checkoutModal .or-receipt-copy-status{font-size:12px;margin:8px 0 0;color:#28623f}
#checkoutModal .or-receipt-copy-status:empty{display:none}
#checkoutModal .or-receipt-heading{font:750 17px/1.35 'DM Sans',system-ui,sans-serif;margin:0 0 12px;color:var(--receipt-ink)}
#checkoutModal .or-receipt-steps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));margin:5px 0 2px;gap:0;text-align:center}
#checkoutModal .or-receipt-step{position:relative;display:flex;flex-direction:column;align-items:center;gap:7px;min-width:0;font-size:11px;font-weight:650;color:#727a73}
#checkoutModal .or-receipt-step:not(:last-child)::after{position:absolute;top:19px;left:calc(50% + 25px);width:calc(100% - 50px);border-top:1px dashed #cbd3c9;content:""}
#checkoutModal .or-receipt-step-icon{width:39px;height:39px;background:#f3f5f1;border:1px solid #e0e5dc;color:#67766b;border-radius:12px;display:grid;place-items:center}
#checkoutModal .or-receipt-step.active{color:#28623f;font-weight:800}
#checkoutModal .or-receipt-step.active .or-receipt-step-icon{background:#28623f;border-color:#28623f;color:white}
#checkoutModal .or-receipt-next-note{font-size:12px;line-height:1.55;color:var(--receipt-muted);margin:13px 0 0}
#checkoutModal .or-receipt-items{display:grid;gap:0}
#checkoutModal .or-receipt-item{display:grid;grid-template-columns:56px minmax(0,1fr) auto;align-items:center;gap:12px;padding:10px 0;border-top:1px solid #edf0e9}
#checkoutModal .or-receipt-item:first-child{border-top:0;padding-top:0}
#checkoutModal .or-receipt-item:last-child{padding-bottom:0}
#checkoutModal .or-receipt-photo{height:66px;width:56px;object-fit:cover;background:#f2f2ed;border-radius:8px;display:grid;place-items:center;color:#819081;overflow:hidden}
#checkoutModal .or-receipt-photo svg{width:24px;height:24px}
#checkoutModal .or-receipt-item strong{display:block;font-size:13px;font-weight:750;line-height:1.4;color:var(--receipt-ink);overflow-wrap:anywhere}
#checkoutModal .or-receipt-item small{display:block;color:var(--receipt-muted);font-size:11px;line-height:1.35;margin-top:4px;overflow-wrap:anywhere}
#checkoutModal .or-receipt-qty{color:#49594b;font-size:12px;font-weight:750;white-space:nowrap}
#checkoutModal .or-receipt-payment{display:grid;gap:11px}
#checkoutModal .or-receipt-pay-row{display:flex;gap:12px;align-items:center;justify-content:space-between}
#checkoutModal .or-receipt-pay-row strong{font-size:13px;text-align:right;color:var(--receipt-ink);line-height:1.4}
#checkoutModal .or-receipt-amount{padding-top:13px;border-top:1px solid #e6e9e1;display:flex;gap:10px;align-items:center;justify-content:space-between}
#checkoutModal .or-receipt-amount strong{font-size:24px;font-weight:850;letter-spacing:-.6px;color:#234a34;white-space:nowrap}
#checkoutModal .or-receipt-payment-note{margin:0;background:#f7f5ee;color:#69572e;border-radius:9px;padding:10px 12px;font-size:12px;line-height:1.5}
#checkoutModal .or-receipt-actions{display:grid;gap:9px;margin-top:17px}
#checkoutModal .or-receipt-actions .or-receipt-btn{border:0;border-radius:12px;padding:13px 16px;min-height:49px;display:flex;justify-content:center;align-items:center;gap:9px;width:100%;font:750 14px/1.3 'DM Sans',system-ui,sans-serif;cursor:pointer;text-decoration:none}
#checkoutModal .or-receipt-actions .or-receipt-primary{background:#262b26;color:white}
#checkoutModal .or-receipt-actions .or-receipt-primary:hover{background:#28623f}
#checkoutModal .or-receipt-actions .or-receipt-secondary{background:white;color:#262b26;border:1px solid #d9ddd5}
#checkoutModal .or-receipt-support{text-align:center;font-size:12px;color:var(--receipt-muted);padding:14px 0 0}
#checkoutModal .or-receipt-support a{color:#28623f;font-weight:750;text-decoration:underline;text-underline-offset:3px}
#checkoutModal .or-receipt-card,#checkoutModal .or-receipt-actions{animation:orReceiptRise .36s ease-out both}
@keyframes orReceiptPop{0%{transform:scale(.72);opacity:0}100%{transform:scale(1);opacity:1}}
@keyframes orReceiptRise{0%{opacity:0;transform:translateY(7px)}100%{opacity:1;transform:translateY(0)}}
@media(min-width:580px){#checkoutModal .or-receipt-actions{grid-template-columns:1fr 1fr}}
@media(max-width:640px){#checkoutModal #orderSuccess.or-receipt{padding:16px 15px max(25px,env(safe-area-inset-bottom));width:100%}#checkoutModal .or-receipt-card{padding:14px}#checkoutModal .or-receipt-hero{padding:22px 14px 19px}#checkoutModal .or-receipt-check{width:58px;height:58px}}
html[lang=bn] #checkoutModal .or-receipt,html[lang=bn] #checkoutModal .or-receipt :is(h2,h3,button){font-family:'Noto Sans Bengali','Hind Siliguri','DM Sans',sans-serif;letter-spacing:0}
@media(prefers-reduced-motion:reduce){#checkoutModal .or-receipt *{animation:none!important;transition:none!important}}
`;
function initOrderReceipt(){
 const host=$('orderSuccess');if(!host||host.dataset.orReceiptReady)return;
 const style=document.createElement('style');style.id='or-order-receipt-style';style.textContent=orReceiptCSS;document.head.append(style);
 const l=orReceiptLabel,i=orReceiptIcons;
 host.classList.add('or-receipt');
 host.innerHTML=`
 <section class="or-receipt-hero" aria-labelledby="orReceiptHeading">
   <div class="or-receipt-check">${i.check}</div>
   <div class="or-receipt-status">${l('Order received','অর্ডার গ্রহণ করা হয়েছে')}</div>
   <h2 id="orReceiptHeading" tabindex="-1">${l('Thank you for your order!','আপনার অর্ডারের জন্য ধন্যবাদ!')}</h2>
   <p>${l('We have received your order. Our team will review it and prepare it for delivery.','আমরা আপনার অর্ডার পেয়েছি। আমাদের টিম যাচাই করে ডেলিভারির জন্য প্রস্তুত করবে।')}</p>
 </section>
 <section class="or-receipt-card" aria-label="Order reference">
   <div class="or-receipt-reference"><div class="or-receipt-ref-main"><p class="or-receipt-label">${l('Your order number','আপনার অর্ডার নম্বর')}</p><strong id="successOrderNumber" data-or-no-translate></strong></div><button id="orReceiptCopy" type="button" class="or-receipt-copy">${i.copy}${l('Copy','কপি করুন')}</button></div>
   <p id="orReceiptCopyStatus" class="or-receipt-copy-status" aria-live="polite"></p>
 </section>
 <section class="or-receipt-card" aria-labelledby="orReceiptStepsHeading">
   <h3 class="or-receipt-heading" id="orReceiptStepsHeading">${l('What happens next?','এরপর কী হবে?')}</h3>
   <div class="or-receipt-steps" role="list">
     <div class="or-receipt-step active" role="listitem" aria-current="step"><div class="or-receipt-step-icon">${i.check}</div>${l('Received','গৃহীত')}</div>
     <div class="or-receipt-step" role="listitem"><div class="or-receipt-step-icon">${i.box}</div>${l('Processing','প্রস্তুত হচ্ছে')}</div>
     <div class="or-receipt-step" role="listitem"><div class="or-receipt-step-icon">${i.truck}</div>${l('Delivery','ডেলিভারি')}</div>
   </div>
   <p class="or-receipt-next-note">${l('Track updates using your order number and the phone number used at checkout.','অর্ডার নম্বর ও চেকআউটে দেওয়া ফোন নম্বর দিয়ে আপডেট দেখুন।')}</p>
 </section>
 <section class="or-receipt-card" id="orReceiptItemsCard">
   <h3 class="or-receipt-heading">${l('Your items','আপনার পণ্য')}</h3><div id="orReceiptItems" class="or-receipt-items"></div>
 </section>
 <section class="or-receipt-card or-receipt-payment" aria-label="Payment summary">
   <div class="or-receipt-pay-row"><span class="or-receipt-label">${l('Payment method','পেমেন্ট পদ্ধতি')}</span><strong id="successPaymentMethod"></strong></div>
   <div class="or-receipt-amount"><span>${l('Order total','অর্ডারের মোট মূল্য')}</span><strong id="successOrderTotal" data-or-no-translate></strong></div>
   <p id="orReceiptPaymentNote" class="or-receipt-payment-note"></p>
 </section>
 <div class="or-receipt-actions"><button type="button" class="or-receipt-btn or-receipt-primary" id="trackSuccessOrder">${l('Track my order','আমার অর্ডার ট্র্যাক করুন')}${i.arrow}</button><button type="button" class="or-receipt-btn or-receipt-secondary" id="continueShopping">${l('Continue shopping','কেনাকাটা চালিয়ে যান')}</button></div>
 <p class="or-receipt-support">${l('Need help?','সাহায্য লাগবে?')} <a href="contact.html">${l('Contact us','যোগাযোগ করুন')}</a></p>`;
 host.dataset.orReceiptReady='1';
 $('orReceiptCopy').addEventListener('click',async()=>{
  const ref=$('successOrderNumber').textContent.trim();if(!ref)return;
  const status=$('orReceiptCopyStatus');let ok=false;
  try{await navigator.clipboard.writeText(ref);ok=true}catch(_){
   try{const selection=window.getSelection(),range=document.createRange();range.selectNodeContents($('successOrderNumber'));selection.removeAllRanges();selection.addRange(range);ok=document.execCommand('copy');if(ok)selection.removeAllRanges()}catch(_){}
  }
  status.innerHTML=ok?l('Order number copied.','অর্ডার নম্বর কপি হয়েছে।'):l('Select the order number to copy it.','কপি করতে অর্ডার নম্বরটি নির্বাচন করুন।');
  window.ORLanguage?.refresh();
 });
}
function showOrderReceipt(result,items,method,needsPrepay){
 initOrderReceipt();
 const l=orReceiptLabel,host=$('orderSuccess'),panel=$('checkoutModal').querySelector('.checkout-wizard');
 $('successOrderNumber').textContent=String(result.order_number);
 const amount=Number(result.order_total);$('successOrderTotal').textContent=result.order_total!=null&&Number.isFinite(amount)?money(amount):'—';
 const payment=method==='bkash'?l('bKash','বিকাশ'):method==='nagad'?l('Nagad','নগদ'):needsPrepay?l('Cash on delivery + bKash delivery fee','ক্যাশ অন ডেলিভারি + বিকাশে ডেলিভারি চার্জ'):l('Cash on delivery','ক্যাশ অন ডেলিভারি');
 $('successPaymentMethod').innerHTML=payment;
 $('orReceiptPaymentNote').innerHTML=needsPrepay?l('Payment details received. Our team will verify the transaction before confirming payment.','পেমেন্টের তথ্য পাওয়া গেছে। আমাদের টিম লেনদেন যাচাই করে পেমেন্ট নিশ্চিত করবে।'):l('Pay when your order is delivered.','অর্ডার হাতে পেয়ে মূল্য পরিশোধ করুন।');
 $('orReceiptCopyStatus').textContent='';
 const list=$('orReceiptItems');list.replaceChildren();
 for(const item of items){
  const row=document.createElement('div');row.className='or-receipt-item';
  let photo=document.createElement('div');photo.className='or-receipt-photo';photo.innerHTML=orReceiptIcons.box;
  if(item.image){try{const url=new URL(item.image,location.href);if(['https:','http:'].includes(url.protocol)){const img=document.createElement('img');img.className='or-receipt-photo';img.alt='';img.loading='lazy';img.src=url.href;img.addEventListener('error',()=>img.replaceWith(photo),{once:true});row.append(img)}else row.append(photo)}catch(_){row.append(photo)}}else row.append(photo);
  const info=document.createElement('div'),title=document.createElement('strong'),variant=document.createElement('small');
  title.dataset.orNoTranslate='1';title.textContent=item.name||'Product';variant.dataset.orNoTranslate='1';variant.textContent=[item.size,item.color].filter(Boolean).join(' · ');info.append(title);if(variant.textContent)info.append(variant);
  const qty=document.createElement('span');qty.className='or-receipt-qty';qty.dataset.orNoTranslate='1';qty.textContent='× '+item.qty;row.append(info,qty);list.append(row);
 }
 $('orReceiptItemsCard').hidden=!items.length;
 $('checkoutFormWrap').hidden=true;host.hidden=false;panel.classList.add('or-checkout-complete');
 const checkoutTitle=$('checkoutTitle');checkoutTitle.textContent='Order received';checkoutTitle.dataset.orEn='Order received';checkoutTitle.dataset.orBn='অর্ডার গ্রহণ করা হয়েছে';
 $('checkoutModal').classList.add('open');$('checkoutModal').setAttribute('aria-hidden','false');document.body.classList.add('no-scroll');
 panel.scrollTop=0;window.ORLanguage?.refresh();$('orReceiptHeading')?.focus({preventScroll:true});
}
initOrderReceipt();

$('trackSuccessOrder')?.addEventListener('click',()=>{const orderInput=document.querySelector('#trackingForm input[name="order_number"]');if(orderInput)orderInput.value=$('successOrderNumber').textContent.trim();closeCheckout();const section=$('track-order');section?.scrollIntoView({behavior:'smooth',block:'start'});document.querySelector('#trackingForm input[name="phone"]')?.focus({preventScroll:true});});
$('bagCheckout').onclick=openCheckout;$('closeCheckout').onclick=closeCheckout;$('checkoutModal').addEventListener('click',e=>{if(e.target===$('checkoutModal'))closeCheckout()});$('deliveryArea').addEventListener('change',updateCheckoutTotals);$('continueShopping').onclick=()=>{closeCheckout();window.scrollTo({top:0,behavior:'smooth'})};
$('checkoutToShipping').onclick=()=>{
 if(!selectionAvailable()){alert(window.ORLanguage?.get()==='bn'?'কিছু পণ্য এখন পাওয়া যাচ্ছে না। রিফ্রেশ করুন বা সেগুলো বাদ দিন।':'Some selected items are unavailable. Refresh the page or uncheck those items.');return}
 setCheckoutStep(2);
};
$('checkoutToPayment').onclick=()=>{
 const form=$('checkoutForm'), error=$('checkoutShippingError');error.textContent='';
 for(const field of form.querySelectorAll('[data-checkout-stage="2"] input,[data-checkout-stage="2"] select,[data-checkout-stage="2"] textarea')){
  if(field.closest('[hidden]')||field.type==='hidden'||field.id==='deliveryAddressValue'||field.disabled)continue;
  field.removeAttribute('aria-invalid');
  if(!field.checkValidity()){field.setAttribute('aria-invalid','true');error.textContent=field.validity.typeMismatch?'Please enter a valid email address.':'Please complete all required delivery fields.';field.focus({preventScroll:true});field.scrollIntoView({block:'center',behavior:'auto'});return}
 }
 const address=window.buildBangladeshDeliveryAddress?.();if(!address){error.textContent='Please complete your delivery address.';error.scrollIntoView({block:'center'});return}
 $('deliveryAddressValue').value=address;setCheckoutStep(3)
};
$('checkoutForm').addEventListener('input',e=>{e.target.removeAttribute('aria-invalid');if($('checkoutShippingError'))$('checkoutShippingError').textContent='';});
document.querySelectorAll('[data-payment-method]').forEach(card=>card.addEventListener('click',()=>{if(card.disabled)return;selectedPaymentMethod=card.dataset.paymentMethod;renderPaymentCheckout();if(checkoutStep===3)renderCheckoutReview()}));
document.querySelectorAll('[data-checkout-back]').forEach(b=>b.addEventListener('click',()=>setCheckoutStep(Number(b.dataset.checkoutBack))));
let orOrderSubmitting=false;
$('checkoutForm').addEventListener('submit',async e=>{
 e.preventDefault();
 if(checkoutStep!==3||orOrderSubmitting||$('checkoutFormWrap').hidden)return;
 if(!selectedCartItems().length||!selectionAvailable()){$('checkoutError').textContent='Please select at least one product to place your order.';return}
 const form=e.currentTarget,values=Object.fromEntries(new FormData(form).entries()),button=$('placeOrderButton');
 const orderItems=selectedCartItems().map(x=>{const product=productsCache.find(p=>p.id===x.id);return {...x,image:(x.railImage&&product?.image_urls?.includes(x.railImage)?x.railImage:null)||product?.image_urls?.[0]||product?.image||x.image||''}});
 const method=selectedPaymentMethod,coupon=appliedCoupon?.code||null;
 const feeNow=checkoutDeliveryFee(selectedCartSubtotal(),Number(appliedCoupon?.discount_amount||0));
 const needsPrepay=(method==='cod'&&bkashDeliveryConfig.enabled&&feeNow>0)||method==='bkash'||method==='nagad';
 if(needsPrepay){const sender=String(values.bkash_sender_number||'').trim(),trx=String(values.bkash_trxid||'').trim();if(sender.replace(/\D/g,'').length<10){$('checkoutError').textContent='Enter the sender mobile number used to make the payment.';return}if(trx.length<6||trx.length>40){$('checkoutError').textContent='Enter a valid Transaction ID (at least 6 characters).';return}}
 orOrderSubmitting=true;button.disabled=true;button.textContent='SUBMITTING YOUR ORDER…';$('checkoutError').textContent='';
 let result,checkoutEmail;
 try{
  const {data:{user:checkoutUser}}=await supabaseClient.auth.getUser();
  checkoutEmail=String(values.customer_email||checkoutUser?.email||'').trim().toLowerCase()||null;
  const items=orderItems.map(x=>({product_id:x.id,quantity:Number(x.qty),size:x.size||'One Size',color:x.color||'Default'}));
  const {data,error}=await supabaseClient.rpc('place_cod_order',{
   p_customer_name:values.customer_name,p_customer_phone:values.customer_phone,p_customer_email:checkoutEmail,
   p_delivery_area:values.delivery_area,p_delivery_address:values.delivery_address,p_customer_note:values.customer_note||null,
   p_items:items,p_coupon_code:coupon,p_bkash_sender_number:needsPrepay?String(values.bkash_sender_number||'').trim():null,
   p_bkash_trxid:needsPrepay?String(values.bkash_trxid||'').trim():null,p_payment_method:method
  });
  if(error)throw error;
  result=Array.isArray(data)?data[0]:data;
  if(!result?.order_number)throw new Error('Order response was incomplete. Please contact the store before trying again.');
 }catch(err){
  console.error('Checkout error:',err);
  $('checkoutError').textContent=err.message||'Your order could not be submitted. Please check your details and try again.';
  orOrderSubmitting=false;button.disabled=false;renderPaymentCheckout();return;
 }
 // Once a receipt exists, never report that the order failed because a local UI or email request failed.
 try{
  const submitted=new Map(orderItems.map(x=>[x.key,Number(x.qty)]));
  cart=cart.map(x=>submitted.has(x.key)?{...x,qty:Math.max(0,Number(x.qty)-submitted.get(x.key))}:x).filter(x=>Number(x.qty)>0);
  saveBag();
 }catch(err){console.warn('Order saved; cart could not be refreshed:',err)}
 try{saveMyOrder(result.order_number,values.customer_phone)}catch(err){console.warn('Order saved; local order history unavailable:',err)}
 try{showOrderReceipt(result,orderItems,method,needsPrepay)}catch(err){
  console.error('Order saved; receipt layout fallback:',err);
  $('checkoutFormWrap').hidden=true;$('orderSuccess').hidden=false;
  $('checkoutModal').querySelector('.checkout-wizard').classList.add('or-checkout-complete');
  $('checkoutTitle').textContent='Order received';$('successOrderNumber').textContent=String(result.order_number);
  $('checkoutModal').classList.add('open');$('checkoutModal').setAttribute('aria-hidden','false');document.body.classList.add('no-scroll');
 }
 orOrderSubmitting=false; // Keep the hidden submit button disabled until a new checkout starts.
 // Dispatch the existing transactional-email request without holding up the customer's receipt.
 try{Promise.resolve(supabaseClient.functions.invoke('send-transactional-email',{body:{type:'order_confirmation',order_number:result.order_number,customer_phone:values.customer_phone}})).then(({data,error})=>{if(error||data?.error||data?.skipped)console.warn('Order confirmation email unavailable:',error||data)}).catch(err=>console.warn('Order confirmation email request failed:',err))}
 catch(err){console.warn('Order confirmation email request failed:',err)}
});
// Only tick nearby countdowns, including quick view and dynamically filtered grids.
const saleTimers=(()=>{
 const selector='[data-flash-end],[data-flash-start]';
 const nearby=new Set();
 function paint(el,now){
  const ending=el.hasAttribute('data-flash-end');
  const at=Number(ending?el.dataset.flashEnd:el.dataset.flashStart);
  el.textContent=(ending?'ENDS IN ':'FLASH SALE STARTS IN ')+countdownText(at-now);
 }
 if(!('IntersectionObserver' in window))return now=>document.querySelectorAll(selector).forEach(el=>paint(el,now));
 const observer=new IntersectionObserver(entries=>{
  const now=Date.now();
  for(const {target,isIntersecting} of entries){
   if(isIntersecting&&target.isConnected){nearby.add(target);paint(target,now)}
   else nearby.delete(target);
  }
 },{rootMargin:'220px 0px'});
 function track(node,add){
  if(node.nodeType!==1)return;
  function visit(el){
   if(add)observer.observe(el);
   else{observer.unobserve(el);nearby.delete(el)}
  }
  if(node.matches(selector))visit(node);
  if(node.childElementCount)node.querySelectorAll(selector).forEach(visit);
 }
 track(document.body,true);
 new MutationObserver(records=>{
  for(const record of records){
   for(const node of record.removedNodes)if(!node.isConnected)track(node,false);
   for(const node of record.addedNodes)if(node.isConnected)track(node,true);
  }
 }).observe(document.body,{childList:true,subtree:true});
 return now=>nearby.forEach(el=>paint(el,now));
})();
let lastFlashSignature='';
function refreshFlashSales(){
 if(document.hidden)return;
 const now=Date.now();
 saleTimers(now);
 const signature=productsCache.map(p=>{const f=flashState(p,now);return `${p.id}:${f.active}:${f.active?f.sale:f.regular}`}).join('|');
 if(signature!==lastFlashSignature&&lastFlashSignature){
  cart.forEach(item=>{const p=productsCache.find(x=>x.id===item.id);if(p){item.price=effectivePrice(p);item.regularPrice=Number(p.price);item.salePrice=flashState(p).active?Number(p.sale_price):null}});
  sessionStorage.setItem('or_cart',JSON.stringify(cart));renderBag();updateCheckoutTotals();
  if(checkoutStep===1&&$('checkoutModal').classList.contains('open'))renderCheckoutCart();
  const detail=$('productDetail');if(detail?.classList.contains('open')&&activeProduct){$('detailPrice').innerHTML=priceMarkup(activeProduct);renderRelatedProducts(activeProduct)}
 }
 lastFlashSignature=signature;
}
document.addEventListener('visibilitychange',refreshFlashSales);
setInterval(refreshFlashSales,1000);
let catalogReady=renderProducts();updateCart();renderBag();ensureMyOrdersUI();renderMyOrders();
// Category tiles filter the live Supabase product list without changing checkout/admin flows.
function applyCategoryFilter(category){
 activeCategoryFilter=category||'';
 const grid=$('productGrid');if(!grid)return;
 const normalize=v=>String(v||'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const aliases={shoe:['shoe','shoes','footwear'],watch:['watch','watches','accessories'],sweatshirt:['sweatshirt','sweepshirt','sweatshirts','hoodie','jacket','jackets'],tshirt:['tshirt','tshirts','tee','tees'],shirts:['shirt','shirts'],pants:['pant','pants','jeans','trousers']};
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
   window.scrollTo({top:end,behavior:reduce?'instant':'smooth'});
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
  resultBox.hidden=false;window.ORPremium?.shipment(resultBox,data);window.ORPremium?.receipt(resultBox,data);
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
function toggleWishlist(id){if(wishlist.has(id))wishlist.delete(id);else wishlist.add(id);localStorage.setItem('or_wishlist',JSON.stringify([...wishlist]));document.querySelectorAll(`[data-wishlist="${CSS.escape(id)}"]`).forEach(b=>{const on=wishlist.has(id);b.classList.toggle('active',on);b.textContent=on?'♥':'♡';b.setAttribute('aria-label',on?'Remove from wishlist':'Add to wishlist');b.setAttribute('aria-pressed',String(on))});}
document.addEventListener('click',e=>{const heart=e.target.closest('[data-wishlist]');if(heart){e.preventDefault();e.stopPropagation();toggleWishlist(heart.dataset.wishlist);}});
document.querySelector('.header-heart')?.addEventListener('click',()=>{const ids=[...wishlist];if(!ids.length){alert('Your wishlist is empty. Tap the heart on a product to save it.');return}const names=ids.map(id=>productsCache.find(p=>p.id===id)).filter(Boolean).map(p=>'• '+p.name);alert('YOUR WISHLIST\n\n'+(names.join('\n')||'Saved products are currently unavailable.'));});
async function loadProductReviews(id){
 const host=$('productReviews'),summary=$('productReviewSummary');if(!host)return;
 host.innerHTML='<p class="helper">Loading reviews…</p>';
 const {data,error}=await supabaseClient.from('product_reviews').select('customer_name,rating,review_text,created_at,verified_purchase,image_url').eq('product_id',id).eq('is_approved',true).eq('verified_purchase',true).order('created_at',{ascending:false}).limit(20);
 if(error){host.innerHTML='<p class="helper">Reviews are temporarily unavailable.</p>';if(summary)summary.textContent='';return}
 if(activeProduct&&activeProduct.id!==id)return;
 if(window.ORPremium){window.ORPremium.reviewPanel(host,summary,data||[]);return;}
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
window.ORPremium?.attachReviewPhoto($('reviewForm'));
$('reviewForm')?.addEventListener('submit',async e=>{
 e.preventDefault();if(!activeProduct)return;
 const f=e.currentTarget,v=Object.fromEntries(new FormData(f).entries()),status=$('reviewMessage'),button=f.querySelector('button[type="submit"]');
 status.textContent='Verifying your delivered order…';if(button){button.disabled=true;button.textContent='VERIFYING…'}
 try{
  const args={p_order_number:String(v.order_number||'').trim(),p_phone:String(v.phone||'').trim(),p_product_id:activeProduct.id,p_rating:Number(v.rating),p_review_text:String(v.review_text||'').trim()};
  const {data,error}=await (window.ORPremium?window.ORPremium.submitReview(supabaseClient,args,f):supabaseClient.rpc('submit_verified_product_review',args));
  if(error)throw error;
  const result=Array.isArray(data)?data[0]:data;
  f.reset();status.textContent=result?.message||'Thank you! Your verified review has been sent for admin approval.';
  await loadProductReviews(activeProduct.id);
 }catch(err){status.textContent=err.message||'Could not submit your review. Please check the order details.';}
 finally{if(button){button.disabled=false;button.textContent='SUBMIT REVIEW'}}
});
async function loadHomepageReviews(){const host=$('homepageReviews');if(!host)return;const {data,error}=await supabaseClient.from('product_reviews').select('customer_name,rating,review_text,verified_purchase,products(name)').eq('is_approved',true).eq('verified_purchase',true).order('created_at',{ascending:false}).limit(6);if(error){host.innerHTML='<p class="helper">Customer reviews will appear here.</p>';return}host.innerHTML=(data||[]).map(r=>`<article class="review-card"><div class="review-stars">${'★'.repeat(r.rating)}${'☆'.repeat(5-r.rating)}</div><p>${escapeHtml(r.review_text)}</p><b>${escapeHtml(r.customer_name)}</b> ${r.verified_purchase?'<span class="verified-review">✓ Verified buyer</span>':''}<br><small>${escapeHtml(r.products?.name||'Outfit Reload customer')}</small></article>`).join('')||'<p class="helper">Be the first to share your experience with Outfit Reload.</p>';}
let couponRequest=0;
$('couponCode')?.addEventListener('input',()=>{
 couponRequest++;appliedCoupon=null;$('couponMessage').textContent='';updateCheckoutTotals();
});
$('applyCoupon')?.addEventListener('click',async()=>{const request=++couponRequest;const code=$('couponCode').value.trim(),msg=$('couponMessage'),subtotal=selectedCartSubtotal();if(!code){msg.textContent='Enter a coupon code first.';return}msg.textContent='Checking coupon…';const {data,error}=await supabaseClient.rpc('validate_discount_coupon',{p_code:code,p_subtotal:subtotal});
 if(request!==couponRequest||subtotal!==selectedCartSubtotal()||code!==$('couponCode').value.trim()){
  if(request===couponRequest)msg.textContent='Your bag changed. Apply your coupon again.';
  return;
 }
 const r=Array.isArray(data)?data[0]:data;if(error||!r?.valid){appliedCoupon=null;msg.textContent=error?.message||r?.message||'Coupon could not be applied.';updateCheckoutTotals();return}appliedCoupon={subtotal,code:r.code,discount_amount:Number(r.discount_amount)};msg.textContent=r.message+' You saved '+money(appliedCoupon.discount_amount)+'.';updateCheckoutTotals();});
loadHomepageReviews();


// Open the existing shopping bag when a standalone product page sends a customer back here.
catalogReady.then(()=>{
 const params=new URLSearchParams(window.location.search);
 if(params.get('openBag')==='1'||params.get('openCheckout')==='1'){
  const direct=params.get('openCheckout')==='1';params.delete('openBag');params.delete('openCheckout');
  const cleanUrl=window.location.pathname+(params.toString()?'?'+params.toString():'')+window.location.hash;
  window.history.replaceState({},'',cleanUrl);
  if(direct&&selectedCartItems().length)openCheckout().catch(err=>{console.warn('Checkout could not open',err);openBag()});else openBag();
 }
});
