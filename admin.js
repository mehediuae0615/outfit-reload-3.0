const sb=window.supabase.createClient(window.SUPABASE_URL,window.SUPABASE_ANON_KEY);
const $=id=>document.getElementById(id);
const login=$('adminLogin'), app=$('adminApp'), msg=$('loginMessage');
let editingId=null, existingImages=[], currentBulkPercent=0, currentAdminRole='', currentAdminPermissions={};
function safe(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function splitList(v){return [...new Set(String(v||'').split(',').map(x=>x.trim()).filter(Boolean))]}

const CATEGORY_FIELDS={
 'Shirts':[{key:'fit',label:'Fit',placeholder:'Regular / Slim / Oversized'},{key:'sleeve_type',label:'Sleeve Type',placeholder:'Full Sleeve / Half Sleeve'},{key:'collar_type',label:'Collar Type',placeholder:'Oxford / Spread / Button-down'}],
 'Pants':[{key:'fit',label:'Fit',placeholder:'Slim / Regular / Relaxed'},{key:'waist_type',label:'Waist Type',placeholder:'Mid Rise / High Rise'},{key:'length',label:'Length',placeholder:'Full Length / Cropped'}],
 'Shoes':[{key:'shoe_type',label:'Shoe Type',placeholder:'Sneakers / Running / Formal'},{key:'sole_type',label:'Sole Type',placeholder:'Rubber / EVA / PU'},{key:'closure',label:'Closure',placeholder:'Lace-up / Slip-on'}],
 'Watches':[{key:'dial_size',label:'Dial Size',placeholder:'e.g. 42 mm'},{key:'strap_type',label:'Strap Type',placeholder:'Stainless Steel / Leather / Silicone'},{key:'display',label:'Display',placeholder:'Analog / Digital'},{key:'style',label:'Style',placeholder:'Luxury / Casual / Sport'}],
 'T-Shirts':[{key:'fit',label:'Fit',placeholder:'Regular / Slim / Oversized'},{key:'neck_type',label:'Neck Type',placeholder:'Crew Neck / V-Neck / Polo'},{key:'sleeve_type',label:'Sleeve Type',placeholder:'Half Sleeve / Full Sleeve'}],
 'Jeans':[{key:'fit',label:'Fit',placeholder:'Skinny / Slim / Straight / Relaxed'},{key:'waist_type',label:'Waist Type',placeholder:'Mid Rise / High Rise'},{key:'wash',label:'Wash',placeholder:'Light / Mid / Dark'}],
 'Sunglasses':[{key:'frame_shape',label:'Frame Shape',placeholder:'Aviator / Square / Round'},{key:'lens_type',label:'Lens Type',placeholder:'Polarized / UV400'},{key:'frame_material',label:'Frame Material',placeholder:'Metal / Acetate'}],
 'Perfumes':[{key:'volume',label:'Volume',placeholder:'e.g. 100 ml'},{key:'fragrance_type',label:'Fragrance Type',placeholder:'EDP / EDT / Parfum'},{key:'scent',label:'Scent',placeholder:'Woody / Fresh / Floral'}]
};
function renderCategoryFields(category,values={}){
 const fields=CATEGORY_FIELDS[category]||[];
 $('categoryAttributeFields').innerHTML=fields.map(f=>`<label>${safe(f.label)}<input type="text" data-product-attribute="${safe(f.key)}" value="${safe(values[f.key]||'')}" placeholder="${safe(f.placeholder)}"></label>`).join('');
 const watch=category==='Watches',shoes=category==='Shoes',sunglasses=category==='Sunglasses',perfumes=category==='Perfumes';
 $('sizesFieldLabel').querySelector('input').placeholder=watch?'One Size':shoes?'40, 41, 42, 43, 44, 45':sunglasses||perfumes?'One Size':'XS, S, M, L, XL, XXL';
 $('sizesFieldLabel').firstChild.textContent=watch||sunglasses||perfumes?'Size (comma separated)':'Sizes (comma separated)';
 $('colorsFieldLabel').firstChild.textContent='Colors (comma separated)';
 $('sizeGuideFieldLabel').style.display=watch||sunglasses||perfumes?'none':'flex';
 $('materialFieldLabel').firstChild.textContent=shoes?'Material':watch?'Case Material':sunglasses?'Frame Material':perfumes?'Base / Ingredients':'Material / Fabric details';
 $('pMaterial').placeholder=watch?'Stainless Steel':shoes?'Synthetic Leather / Mesh':perfumes?'Alcohol-based / Oil-based':'100% cotton';
}
function collectCategoryAttributes(){const out={};document.querySelectorAll('[data-product-attribute]').forEach(el=>{if(el.value.trim())out[el.dataset.productAttribute]=el.value.trim()});return out}
$('pCategory').addEventListener('change',()=>renderCategoryFields($('pCategory').value));

function toLocalDateTime(value){if(!value)return '';const d=new Date(value);if(Number.isNaN(d.getTime()))return '';const pad=n=>String(n).padStart(2,'0');return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`}
function adminCan(permission){return currentAdminRole==='owner'||currentAdminPermissions?.[permission]===true}
function applyStaffNavigation(){
 const links={analytics:['view_analytics'],visitorDashboard:['view_analytics'],products:['manage_products'],orders:['view_orders','update_orders','verify_payments'],coupons:['manage_coupons'],reviewsAdmin:['manage_reviews'],loyaltyAdmin:['view_loyalty'],inventory:['manage_inventory'],customers:['view_customers','manage_customers'],homepage:['manage_homepage'],websiteContent:['manage_website_content'],emailMarketingPanel:['send_marketing_email']};
 if(currentAdminRole==='owner'){
  document.querySelectorAll('.sidebar a.side-link[href^="#"]').forEach(a=>{a.hidden=false;const section=$(a.getAttribute('href').slice(1));if(section)section.hidden=false;});
  return;
 }
 document.querySelectorAll('.sidebar a.side-link[href^="#"]').forEach(a=>{const id=a.getAttribute('href').slice(1);if(id==='overview'){a.hidden=false;return}const allowed=links[id]||[];a.hidden=!allowed.some(p=>adminCan(p));});
 Object.entries(links).forEach(([id,perms])=>{const section=$(id);if(section)section.hidden=!perms.some(p=>adminCan(p));});
 ['visitorDashboard','bulkSale','maintenance','pushNotifications','purchaseNotifications','siteBranding','settings','advertisingPanel','phoneMediaPanel','wardrobe'].forEach(id=>{const el=$(id);if(el)el.hidden=true});
}
async function checkSession(){
 try{await resolveAdminSession()}
 catch(err){
  if(app.hidden){login.hidden=false;msg.textContent='Cannot check your session. Please retry.'}
  else console.warn('Admin data unavailable',err.message);
 }finally{$('sessionWait').hidden=true}
}
async function resolveAdminSession(){
 const {data:{session}}=await sb.auth.getSession();
 if(!session){login.hidden=false;app.hidden=true;return}
 const {data:admin,error}=await sb.from('admin_users').select('role,email,is_active,permissions').eq('user_id',session.user.id).maybeSingle();
 if(error){login.hidden=false;app.hidden=true;msg.textContent='Could not check admin access. Please refresh and try again.';return}
 if(!admin||admin.is_active===false){login.hidden=false;app.hidden=true;msg.textContent='This account is not authorized as an active admin.';return}
 currentAdminRole=admin.role||'staff';currentAdminPermissions=admin.permissions&&typeof admin.permissions==='object'?admin.permissions:{};
 $('staffNavLink').hidden=currentAdminRole!=='owner';$('staffManagement').hidden=currentAdminRole!=='owner';$('aiPermissionsNavLink').hidden=currentAdminRole!=='owner';$('aiPermissions').hidden=currentAdminRole!=='owner';
 applyStaffNavigation();
 if(adminCan("manage_homepage"))loadSignatureSwitch();
 login.hidden=true;$('sessionWait').hidden=true;app.hidden=false;$('adminEmail').textContent=admin.email||session.user.email;window.AdminWorkspace?.refresh(currentAdminRole,currentAdminPermissions);
 if(currentAdminRole==='owner'){
  window.ORAdsAdmin?.load(sb);
  window.ORPhoneMediaAdmin?.load(sb);
  window.RailEditor?.connect(sb);
  await loadProducts();await loadInventory();await loadAnalyticsInventory();await loadVisitorStats();await loadAnnouncement();await loadMaintenanceSettings();await loadPurchaseNotificationSettings();await loadHomepageSlides();await loadHomepageDisplaySettings();await loadPromoPopup();await loadBulkSaleStatus();await loadOrders();await loadWebsiteContent();await loadBkashSettings();await loadCheckoutPaymentOptions();await loadFreeDeliverySettings();await loadCoupons();await loadReviews();await loadCustomers();await loadLoyaltyOverview();await loadPushSettings();await loadPushStatus();await loadEmailMarketingSettings();await loadStaffAccounts();await loadAiPermissions();
 }else{
  if(adminCan('view_orders'))await loadOrders();
  if(adminCan('view_analytics')&&!adminCan('view_orders')){const m=$('analyticsMessage');if(m)m.textContent='To display sales analytics, also enable View orders for this staff account.';}
  if(adminCan('view_customers'))await loadCustomers();
  if(adminCan('view_loyalty'))await loadLoyaltyOverview();
  if(adminCan('manage_products'))await loadProducts();
  if(adminCan('manage_inventory'))await loadInventory();
  if(adminCan('manage_coupons'))await loadCoupons();
  if(adminCan('manage_reviews'))await loadReviews();
 }
}
$('loginForm').addEventListener('submit',async e=>{e.preventDefault();msg.textContent='Signing in…';const {error}=await sb.auth.signInWithPassword({email:$('loginEmail').value.trim(),password:$('loginPassword').value});if(error){msg.textContent=error.message;return}msg.textContent='';await checkSession()});
$('logoutBtn').addEventListener('click',async()=>{
 const {error}=await sb.auth.signOut();
 if(error){alert('Could not sign out. Please try again.');return}
 location.replace(location.pathname);
});
async function loadProducts(){
 const {data,error}=await sb.from('products').select('id,name,sku,price,sale_price,stock,is_active,new_arrival,best_seller,featured,trending,categories(name)').order('created_at',{ascending:false});
 if(error){$('adminProductRows').innerHTML=`<tr><td colspan="7">Could not load products: ${safe(error.message)}</td></tr>`;return}
 $('productTotal').textContent=data.length;
 $('adminProductRows').innerHTML=data.map(p=>`<tr><td><strong>${safe(p.name)}</strong><br><small>${safe(p.sku||'SKU pending')}</small></td><td>${safe(p.categories?.name||'—')}</td><td>${p.sale_price&&Number(p.sale_price)>0&&Number(p.sale_price)<Number(p.price)?`<strong>৳ ${Number(p.sale_price).toLocaleString('en-BD')}</strong><br><small><s>৳ ${Number(p.price).toLocaleString('en-BD')}</s></small>`:`৳ ${Number(p.price).toLocaleString('en-BD')}`}</td><td>${Number(p.stock)||0}</td><td><span class="pill">${p.is_active?'Active':'Hidden'}</span></td><td><button data-edit="${p.id}" class="table-action">Edit</button> <button data-delete="${p.id}" class="table-action danger">Delete</button></td></tr>`).join('')||'<tr><td colspan="7">No products yet. Add your first product.</td></tr>';
 document.querySelectorAll('[data-delete]').forEach(b=>b.addEventListener('click',async()=>{if(!confirm('Delete this product permanently?'))return;const {error}=await sb.from('products').delete().eq('id',b.dataset.delete);if(error)alert(error.message);else await loadProducts()}));
 document.querySelectorAll('[data-edit]').forEach(b=>b.addEventListener('click',()=>openEdit(b.dataset.edit)));
}
const modal=$('productModal');
function resetForm(){editingId=null;existingImages=[];$('productForm').reset();$('modalTitle').textContent='Add a product';$('saveProductBtn').textContent='SAVE PRODUCT ONLINE';$('existingImages').textContent='';$('variantRows').innerHTML='';$('pSaleStarts').value='';$('pSaleEnds').value='';$('pSalePrice').disabled=false;$('pSaleStarts').disabled=false;$('pSaleEnds').disabled=false;$('pActive').checked=true;renderCategoryFields($('pCategory').value)}
$('addProductBtn').addEventListener('click',()=>{resetForm();modal.classList.add('open')});
$('closeModal').addEventListener('click',()=>modal.classList.remove('open'));
modal.addEventListener('click',e=>{if(e.target===modal)modal.classList.remove('open')});
$('generateVariants').addEventListener('click',()=>renderVariantRows());
function renderVariantRows(existing=[]){
 const sizes=splitList($('pSizes').value), colors=splitList($('pColors').value);
 const rows=[]; (sizes.length?sizes:['One Size']).forEach(size=>(colors.length?colors:['Default']).forEach(color=>rows.push({size,color,stock:existing.find(v=>v.size===size&&v.color===color)?.stock??Number($('pVariantStock').value||0)})));
 $('variantRows').innerHTML=rows.map((v,i)=>`<div class="variant-row"><span>${safe(v.size)} · ${safe(v.color)}</span><label>Stock<input type="number" min="0" data-vstock="${i}" value="${v.stock}"></label><input type="hidden" data-vsize="${i}" value="${safe(v.size)}"><input type="hidden" data-vcolor="${i}" value="${safe(v.color)}"></div>`).join('');
}
async function openEdit(id){
 const {data:p,error}=await sb.from('products').select('*').eq('id',id).single();if(error){alert(error.message);return}
 const {data:cat}=await sb.from('categories').select('name').eq('id',p.category_id).single();
 const {data:variants, error:ve}=await sb.from('product_variants').select('size,color,stock').eq('product_id',id);
 if(ve){alert('Could not load variants: '+ve.message);return}
 editingId=id;existingImages=p.image_urls||[];
 $('modalTitle').textContent='Edit product';$('saveProductBtn').textContent='UPDATE PRODUCT';
 $('pName').value=p.name||'';$('pCategory').value=cat?.name||'Shirts';renderCategoryFields($('pCategory').value,p.attributes||{});$('pPrice').value=p.price||'';$('pSalePrice').value=p.sale_price||'';$('pSaleStarts').value=toLocalDateTime(p.sale_starts_at);$('pSaleEnds').value=toLocalDateTime(p.sale_ends_at);$('pSalePrice').disabled=currentBulkPercent>0;$('pSaleStarts').disabled=currentBulkPercent>0;$('pSaleEnds').disabled=currentBulkPercent>0;$('pStock').value=p.stock||0;$('pDescription').value=p.description||'';$('pMaterial').value=p.material||'';$('pSizeGuide').value=p.size_guide||'';
 $('pSizes').value=(p.sizes||[]).join(', ');$('pColors').value=(p.colors||[]).join(', ');
 $('pNewArrival').checked=!!p.new_arrival;$('pBestSeller').checked=!!p.best_seller;$('pFeatured').checked=!!p.featured;$('pTrending').checked=!!p.trending;$('pActive').checked=!!p.is_active;
 $('existingImages').textContent=existingImages.length?`Current images: ${existingImages.length}. New uploads will be added.`:'No current images.';
 renderVariantRows(variants||[]);modal.classList.add('open');
}
renderCategoryFields($('pCategory').value);
$('productForm').addEventListener('submit',async e=>{
 e.preventDefault();const btn=$('saveProductBtn');const wasEditing=!!editingId;btn.disabled=true;btn.textContent='SAVING…';
 try{
  const name=$('pName').value.trim(),category=$('pCategory').value,price=Number($('pPrice').value),saleRaw=$('pSalePrice').value.trim(),sale_price=saleRaw===''?null:Number(saleRaw),stock=Number($('pStock').value),startsRaw=$('pSaleStarts').value,endsRaw=$('pSaleEnds').value;
   if(sale_price!==null&&(sale_price<=0||sale_price>=price))throw new Error('Sale Price must be greater than 0 and lower than Regular Price.');
   if((startsRaw&&!endsRaw)||(!startsRaw&&endsRaw))throw new Error('For a Flash Sale, set both start and end times.');
   if((startsRaw||endsRaw)&&sale_price===null)throw new Error('Enter a Sale Price before setting Flash Sale times.');
   const sale_starts_at=startsRaw?new Date(startsRaw).toISOString():null,sale_ends_at=endsRaw?new Date(endsRaw).toISOString():null;
   if(sale_starts_at&&new Date(sale_ends_at)<=new Date(sale_starts_at))throw new Error('Flash Sale end time must be after its start time.');
  const {data:cat,error:ce}=await sb.from('categories').select('id').eq('name',category).single();if(ce)throw ce;
  const files=[...$('pImages').files], urls=[...existingImages];
  for(const file of files){const photo=await ORImageOptimize.optimize(file,{maxDimension:1440,targetBytes:250000}),filePath=`${crypto.randomUUID()}.${photo.ext}`;const {error:ue}=await sb.storage.from('product-images').upload(filePath,photo.blob,{upsert:false,contentType:photo.mime,cacheControl:'31536000'});if(ue)throw ue;const {data}=sb.storage.from('product-images').getPublicUrl(filePath);urls.push(data.publicUrl)}
  const payload={name,slug:name.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'-'+Date.now().toString().slice(-5),category_id:cat.id,price,sale_price,sale_starts_at,sale_ends_at,stock,description:$('pDescription').value.trim(),material:$('pMaterial').value.trim(),size_guide:$('pSizeGuide').value.trim(),attributes:collectCategoryAttributes(),image_urls:urls,sizes:splitList($('pSizes').value),colors:splitList($('pColors').value),new_arrival:$('pNewArrival').checked,best_seller:$('pBestSeller').checked,featured:$('pFeatured').checked,trending:$('pTrending').checked,is_active:$('pActive').checked,updated_at:new Date().toISOString()};
  if(editingId&&currentBulkPercent>0){payload.sale_price=Math.round(price*(1-currentBulkPercent/100)*100)/100;payload.sale_starts_at=null;payload.sale_ends_at=null;}
  let productId=editingId;
  if(editingId){const {error}=await sb.from('products').update(payload).eq('id',editingId);if(error)throw error;}
  else{payload.sku='OR-'+Date.now().toString().slice(-8);const {data,error}=await sb.from('products').insert(payload).select('id').single();if(error)throw error;productId=data.id;}
  const {error:delError}=await sb.from('product_variants').delete().eq('product_id',productId);if(delError)throw delError;
  const variantRows=[...document.querySelectorAll('[data-vstock]')].map((el,i)=>({product_id:productId,size:document.querySelector(`[data-vsize="${i}"]`).value,color:document.querySelector(`[data-vcolor="${i}"]`).value,stock:Number(el.value)}));
  if(variantRows.length){const {error}=await sb.from('product_variants').insert(variantRows);if(error)throw error;}
  if(!wasEditing&&payload.is_active){try{const {data:mk}=await sb.from('store_settings').select('value').in('key',['email_marketing_enabled','email_new_product_enabled']);const mks=Object.fromEntries((mk||[]).map(x=>[x.key,x.value]));if(mks.email_marketing_enabled==='true'&&mks.email_new_product_enabled==='true'){const {data:{session}}=await sb.auth.getSession();const r=await fetch(`${window.SUPABASE_URL}/functions/v1/send-marketing-email`,{method:'POST',headers:{'Content-Type':'application/json','Authorization':`Bearer ${session.access_token}`,'apikey':window.SUPABASE_ANON_KEY},body:JSON.stringify({type:'new_product',product_id:productId})});if(!r.ok)console.warn('New product email campaign was not sent:',await r.text())}}catch(marketingError){console.warn('New product email campaign error:',marketingError)}}
  e.target.reset();modal.classList.remove('open');await loadProducts();alert(wasEditing?'Product updated successfully.':'Product saved to the live store.');resetForm();
 }catch(err){alert('Could not save product: '+(err.message||err))}finally{btn.disabled=false;btn.textContent=wasEditing?'UPDATE PRODUCT':'SAVE PRODUCT ONLINE'}
});
async function loadAnnouncement(){
 const {data,error}=await sb.from('store_settings').select('key,value').in('key',['announcement','announcement_enabled']);
 const settings=Object.fromEntries((data||[]).map(x=>[x.key,x.value]));
 if(error){$('announcementMessage').textContent='Could not load announcement: '+error.message;return}
 $('announcementInput').value=settings.announcement||'WE FOCUS QUALITY, NOT QUANTITY.';
 $('announcementEnabled').checked=settings.announcement_enabled!=='false';
 $('announcementMessage').textContent=$('announcementEnabled').checked?'Announcement is ON.':'Announcement is OFF.';
}
async function saveAnnouncementSettings(){
 const button=$('saveAnnouncement'),message=$('announcementMessage'),value=$('announcementInput').value.trim(),enabled=$('announcementEnabled').checked;
 if(!value){message.textContent='Enter announcement text before saving.';return}
 button.disabled=true;button.textContent='SAVING…';message.textContent='Saving announcement…';
 try{
  const rows=[{key:'announcement',value},{key:'announcement_enabled',value:String(enabled)}];
  const {error}=await sb.from('store_settings').upsert(rows,{onConflict:'key'});if(error)throw error;
  message.textContent=enabled?'Announcement saved and is ON across the storefront.':'Announcement saved and hidden across the storefront.';
 }catch(error){message.textContent='Save failed: '+(error.message||error)}
 finally{button.disabled=false;button.textContent='SAVE ANNOUNCEMENT'}
}
$('saveAnnouncement')?.addEventListener('click',saveAnnouncementSettings);
$('announcementEnabled')?.addEventListener('change',saveAnnouncementSettings);

// Shared maintenance controls for the GitHub Pages and Blogger storefronts.
async function loadMaintenanceSettings(){
 const message=$('maintenanceSettingsMessage');
 try{
  const {data,error}=await sb.from('store_settings').select('value').eq('key','site_maintenance').maybeSingle();
  if(error)throw error;
  let cfg={};try{cfg=JSON.parse(data?.value||'{}')}catch{}
  const expired=cfg.endAt&&new Date(cfg.endAt).getTime()<=Date.now();
  const autoOff=!!(expired&&cfg.autoDisableAtEnd!==false);
  $('maintenanceWarningEnabled').checked=!autoOff&&cfg.warningEnabled===true;
  $('maintenanceFullEnabled').checked=!autoOff&&cfg.maintenanceEnabled===true;
  $('maintenanceTitle').value=cfg.title||'We’ll be back soon';
  $('maintenanceMessage').value=cfg.message||'We’re making a few improvements to give you a better shopping experience. Please check back soon.';
  $('maintenanceEndAt').value=toLocalDateTime(cfg.endAt||'');
  $('maintenanceAutoDisable').checked=cfg.autoDisableAtEnd!==false;
  message.textContent=autoOff?'Saved schedule has expired; the storefront notice is automatically hidden.':'Settings loaded. Changes apply to both storefronts.';
 }catch(error){message.textContent='Could not load maintenance settings: '+(error.message||error)}
}
$('saveMaintenanceSettings')?.addEventListener('click',async()=>{
 const button=$('saveMaintenanceSettings'),message=$('maintenanceSettingsMessage');
 const warningEnabled=$('maintenanceWarningEnabled').checked,maintenanceEnabled=$('maintenanceFullEnabled').checked;
 const title=$('maintenanceTitle').value.trim(),body=$('maintenanceMessage').value.trim(),rawEnd=$('maintenanceEndAt').value;
 if((warningEnabled||maintenanceEnabled)&&!rawEnd){message.textContent='Please set the expected completion date and time so the countdown can work.';return}
 if(!title||!body){message.textContent='Please enter both a title and a message.';return}
 let endAt=null;
 if(rawEnd){const d=new Date(rawEnd);if(Number.isNaN(d.getTime())){message.textContent='Please enter a valid completion date and time.';return}if((warningEnabled||maintenanceEnabled)&&d.getTime()<=Date.now()){message.textContent='The completion time must be in the future.';return}endAt=d.toISOString()}
 const cfg={warningEnabled,maintenanceEnabled,title,message:body,endAt,autoDisableAtEnd:$('maintenanceAutoDisable').checked,updatedAt:new Date().toISOString()};
 button.disabled=true;button.textContent='SAVING…';message.textContent='Saving shared storefront settings…';
 try{
  const {error}=await sb.from('store_settings').upsert({key:'site_maintenance',value:JSON.stringify(cfg)},{onConflict:'key'});if(error)throw error;
  message.textContent='Saved! GitHub and Blogger will use these settings. Public pages refresh the status automatically.';
 }catch(error){message.textContent='Save failed: '+(error.message||error)}
 finally{button.disabled=false;button.textContent='SAVE MAINTENANCE SETTINGS'}
});


async function loadPromoPopup(){
 const {data,error}=await sb.from('store_settings').select('value').eq('key','promotion_popup').maybeSingle();
 if(error){$('promoMessage').textContent='Could not load popup: '+error.message;return}
 let c={};try{c=JSON.parse(data?.value||'{}')}catch{}
 $('promoTitle').value=c.title||'';$('promoText').value=c.text||'';$('promoButton').value=c.button||'';$('promoLink').value=c.link||'';$('promoEnabled').checked=c.enabled===true;
 if(c.image){$('promoImagePreview').src=c.image;$('promoImagePreview').dataset.url=c.image;$('promoImagePreview').style.display='block'}
 $('promoMessage').textContent=data?'Saved popup settings loaded.':'No popup configured yet.';
}
$('savePromoPopup')?.addEventListener('click',async()=>{
 const button=$('savePromoPopup'),message=$('promoMessage');button.disabled=true;button.textContent='SAVING…';
 try{
  let image=$('promoImagePreview').dataset.url||'';const file=$('promoImageFile').files?.[0];
  if(file){if(!file.type.startsWith('image/'))throw new Error('Please choose an image file.');if(file.size>5*1024*1024)throw new Error('Image must be 5 MB or smaller.');
   const photo=await ORImageOptimize.optimize(file,{maxDimension:1200,targetBytes:180000});const path='campaign-'+crypto.randomUUID()+'.'+photo.ext;
   const {error:upErr}=await sb.storage.from('promotion-popup').upload(path,photo.blob,{upsert:false,contentType:photo.mime,cacheControl:'31536000'});if(upErr)throw upErr;
   image=sb.storage.from('promotion-popup').getPublicUrl(path).data.publicUrl;
  }
  const cfg={enabled:$('promoEnabled').checked,title:$('promoTitle').value.trim(),text:$('promoText').value.trim(),button:$('promoButton').value.trim(),link:$('promoLink').value.trim(),image};
  if(cfg.enabled&&!cfg.title&&!cfg.text&&!cfg.image)throw new Error('Add a title, message, or image before enabling the popup.');
  const {error}=await sb.from('store_settings').upsert({key:'promotion_popup',value:JSON.stringify(cfg)},{onConflict:'key'});if(error)throw error;
  if(image){$('promoImagePreview').src=image;$('promoImagePreview').dataset.url=image;$('promoImagePreview').style.display='block'}
  $('promoMessage').textContent=cfg.enabled?'Popup saved and enabled.':'Popup saved and disabled.';
 }catch(e){message.textContent='Save failed: '+(e.message||e)}finally{button.disabled=false;button.textContent='SAVE POPUP'}
});


async function loadBulkSaleStatus(){
 const {data,error}=await sb.from('store_settings').select('value').eq('key','bulk_discount_percent').maybeSingle();
 if(error){$('bulkSaleStatus').textContent='Status unavailable';$('bulkSaleMessage').textContent=error.message;return}
 currentBulkPercent=Number(data?.value||0);
 $('bulkSaleStatus').textContent=currentBulkPercent>0?`ACTIVE CAMPAIGN · ${currentBulkPercent}% OFF`:'NO ACTIVE BULK SALE';
 $('bulkSaleMessage').textContent=currentBulkPercent>0?'Bulk discount is active on all active products. End the campaign to restore previous individual sale prices and schedules.':'No bulk discount is currently active.';
}
async function applyBulkDiscount(percent){
 percent=Number(percent);
 if(!Number.isFinite(percent)||percent<1||percent>90){$('bulkSaleMessage').textContent='Discount must be between 1% and 90%.';return}
 const action= currentBulkPercent>0?'Update the active bulk discount to '+percent+'%?':'Apply '+percent+'% discount to all active products?';
 if(!confirm(action+' Existing individual sale prices will be backed up and restored when the campaign ends.'))return;
 const message=$('bulkSaleMessage');message.textContent='Applying bulk discount…';
 document.querySelectorAll('[data-bulk-percent],#applyCustomBulk,#endBulkSale').forEach(b=>b.disabled=true);
 try{
  const {data,error}=await sb.rpc('admin_set_bulk_discount',{p_percent:percent});if(error)throw error;
  const result=Array.isArray(data)?data[0]:data;
  message.textContent=result?.message||`Bulk discount ${percent}% applied.`;
  await loadBulkSaleStatus();await loadProducts();
 }catch(error){message.textContent='Could not apply bulk discount: '+(error.message||error)}
 finally{document.querySelectorAll('[data-bulk-percent],#applyCustomBulk,#endBulkSale').forEach(b=>b.disabled=false)}
}
document.querySelectorAll('[data-bulk-percent]').forEach(b=>b.addEventListener('click',()=>applyBulkDiscount(Number(b.dataset.bulkPercent))));
$('applyCustomBulk')?.addEventListener('click',()=>applyBulkDiscount($('customBulkPercent').value));
$('endBulkSale')?.addEventListener('click',async()=>{
 if(currentBulkPercent<=0){$('bulkSaleMessage').textContent='There is no active bulk sale to end.';return}
 if(!confirm('End the bulk sale and restore all backed-up individual Sale Prices and Flash Sale schedules?'))return;
 const message=$('bulkSaleMessage');message.textContent='Restoring previous prices…';
 document.querySelectorAll('[data-bulk-percent],#applyCustomBulk,#endBulkSale').forEach(b=>b.disabled=true);
 try{
  const {data,error}=await sb.rpc('admin_clear_bulk_discount');if(error)throw error;
  const result=Array.isArray(data)?data[0]:data;
  message.textContent=result?.message||'Bulk sale ended. Previous sale prices restored.';
  await loadBulkSaleStatus();await loadProducts();
 }catch(error){message.textContent='Could not end bulk sale: '+(error.message||error)}
 finally{document.querySelectorAll('[data-bulk-percent],#applyCustomBulk,#endBulkSale').forEach(b=>b.disabled=false)}
});


// HOMEPAGE IMAGE SLIDER — up to five images stored in store_settings.
let homepageSlideValues=[];
async function loadHomepageSlides(){
 const host=$('homepageSlideEditor'),message=$('homepageSlidesMessage');
 if(!host||!message)return;
 message.textContent='Loading slider settings…';
 const {data,error}=await sb.from('store_settings').select('value').eq('key','homepage_slides').maybeSingle();
 if(error){message.textContent='Could not load slider settings: '+error.message;return}
 try{homepageSlideValues=JSON.parse(data?.value||'[]');if(!Array.isArray(homepageSlideValues))homepageSlideValues=homepageSlideValues.slides||[]}catch{homepageSlideValues=[]}
 host.innerHTML=Array.from({length:5},(_,i)=>{
  const item=homepageSlideValues[i]||{};
  return `<div class="cms-group" style="padding:12px;min-width:0">
   <strong>Slide ${i+1}</strong>
   <label class="cms-field" style="margin-top:9px">Image URL<input type="url" data-slide-url="${i}" value="${safe(item.image||'')}" placeholder="https://…"></label>
   <label class="cms-field" style="margin-top:9px">Upload image<input type="file" data-slide-file="${i}" accept="image/*"></label>
   <label class="cms-field" style="margin-top:9px">Click destination (optional)<input type="text" data-slide-link="${i}" value="${safe(item.link||'collections.htm')}" placeholder="collections.htm or product.html"></label>
   <img data-slide-preview="${i}" src="${safe(item.image||'')}" alt="Slide ${i+1} preview" style="display:${item.image?'block':'none'};width:100%;height:105px;object-fit:cover;margin-top:9px;border:1px solid #e8e0d8">
   <button type="button" class="table-action danger" data-slide-remove="${i}" style="margin-top:8px">REMOVE IMAGE</button>
  </div>`;
 }).join('');
 host.querySelectorAll('[data-slide-url]').forEach(input=>input.addEventListener('input',()=>{
  const img=host.querySelector(`[data-slide-preview="${input.dataset.slideUrl}"]`);
  img.src=input.value;img.style.display=input.value?'block':'none';
 }));
 host.querySelectorAll('[data-slide-file]').forEach(input=>input.addEventListener('change',()=>{
  const file=input.files?.[0];if(!file)return;
  const img=host.querySelector(`[data-slide-preview="${input.dataset.slideFile}"]`);
  img.src=URL.createObjectURL(file);img.style.display='block';
 }));
 host.querySelectorAll('[data-slide-remove]').forEach(button=>button.addEventListener('click',()=>{
  const n=button.dataset.slideRemove;
  host.querySelector(`[data-slide-url="${n}"]`).value='';
  host.querySelector(`[data-slide-file="${n}"]`).value='';
  const img=host.querySelector(`[data-slide-preview="${n}"]`);img.removeAttribute('src');img.style.display='none';
 }));
 message.textContent='Slider settings loaded. Add at least one image, up to five.';
}
$('saveHomepageSlides')?.addEventListener('click',async()=>{
 const button=$('saveHomepageSlides'),message=$('homepageSlidesMessage'),host=$('homepageSlideEditor');
 button.disabled=true;button.textContent='SAVING…';message.textContent='Uploading images and saving…';
 try{
  const items=[];
  for(let n=0;n<5;n++){
   let image=host.querySelector(`[data-slide-url="${n}"]`).value.trim();
   const file=host.querySelector(`[data-slide-file="${n}"]`).files?.[0];
   if(file){
    if(!file.type.startsWith('image/'))throw new Error(`Slide ${n+1}: choose an image file.`);
    if(file.size>7*1024*1024)throw new Error(`Slide ${n+1}: image must be 7 MB or smaller.`);
    const photo=await ORImageOptimize.optimize(file,{maxDimension:1600,targetBytes:260000});
    const path=`homepage-slides/slide-${n+1}-${crypto.randomUUID()}.${photo.ext}`;
    const {error:uploadError}=await sb.storage.from('product-images').upload(path,photo.blob,{upsert:false,contentType:photo.mime,cacheControl:'31536000'});
    if(uploadError)throw uploadError;
    image=sb.storage.from('product-images').getPublicUrl(path).data.publicUrl;
   }
   if(image){
    let parsed;try{parsed=new URL(image)}catch{throw new Error(`Slide ${n+1}: enter a valid image URL or upload an image.`)}
    if(!['http:','https:'].includes(parsed.protocol))throw new Error(`Slide ${n+1}: image URL must start with https://`);
    const link=host.querySelector(`[data-slide-link="${n}"]`).value.trim()||'collections.htm';
    items.push({image,link,alt:`Outfit Reload featured collection ${items.length+1}`});
   }
  }
  if(!items.length)throw new Error('Upload or add at least one banner image.');
  const {error}=await sb.from('store_settings').upsert({key:'homepage_slides',value:JSON.stringify(items)},{onConflict:'key'});
  if(error)throw error;
  homepageSlideValues=items;message.textContent=`Saved ${items.length} slider image${items.length===1?'':'s'}. Refresh the homepage to view.`;
  await loadHomepageSlides();
 }catch(error){message.textContent='Save failed: '+(error.message||error)}
 finally{button.disabled=false;button.textContent='SAVE SLIDER IMAGES'}
});

// HOMEPAGE SLIDER TIMING + CATEGORY CARD CUSTOMIZATION
const defaultHomeCategories=[
 {key:'Shoes',name:'SHOE',image:'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=85',visible:true},
 {key:'Watch',name:'WATCH',image:'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=85',visible:true},
 {key:'Sweatshirt',name:'JACKET',image:'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=900&q=85',visible:true},
 {key:'T-shirt',name:'T-SHIRT',image:'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=85',visible:true},
 {key:'Shirts',name:'SHIRT',image:'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=900&q=85',visible:true},
 {key:'Pants',name:'PANT',image:'https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=900&q=85',visible:true}
];
let homepageCategories=defaultHomeCategories.map(x=>({...x}));
let heroOptions={interval:5000,animation:'fade',duration:850};
async function readStoreSetting(key){
 const {data,error}=await sb.from('store_settings').select('value').eq('key',key).maybeSingle();
 if(error)throw error;return data?.value??null;
}
async function writeStoreSetting(key,value){
 const {error}=await sb.from('store_settings').upsert({key,value:JSON.stringify(value)},{onConflict:'key'});
 if(error)throw error;
}
// The same public settings row is already fetched for the banner on first paint.
// Only patch the fields being edited. A stale slider form must not undo the switch.
const signatureSwitch=$('signatureSwitch'),signatureStatus=$('signatureStatus');
const heroKey='homepage_slider_options';
function parseHeroOptions(raw){
 const options=raw==null?{}:JSON.parse(raw);
 if(!options||typeof options!=='object'||Array.isArray(options))throw Error('Invalid slider settings');
 return options;
}
async function patchHeroOptions(fields){
 for(let attempt=0;attempt<2;attempt++){
  const raw=await readStoreSetting(heroKey);
  const next={...parseHeroOptions(raw),...fields};
  const update={value:JSON.stringify(next),updated_at:new Date().toISOString()};
  const query=raw===null?sb.from('store_settings').insert({key:heroKey,...update}):
    sb.from('store_settings').update(update).eq('key',heroKey).eq('value',raw);
  const {data,error}=await query.select('value');
  if(error&&error.code!=='23505')throw error;
  if(!error&&data?.length===1&&data[0].value===update.value)return next;
 }
 throw Error('Refresh the settings and try again.');
}
function showSignature(enabled,message,failed=false){
 signatureSwitch.setAttribute('aria-checked',String(enabled));
 signatureSwitch.querySelector('span').textContent=enabled?'ON':'OFF';
 signatureStatus.toggleAttribute('data-error',failed);
 signatureStatus.textContent=message;
}
async function loadSignatureSwitch(){
 if(!signatureSwitch)return;
 signatureSwitch.disabled=true;$('signatureRetry').hidden=true;
 signatureStatus.textContent='সেটিং লোড হচ্ছে…';
 try{
  const enabled=parseHeroOptions(await readStoreSetting(heroKey)).showSignature===true;
  showSignature(enabled,enabled?'চালু আছে। বদলালে নিজে থেকেই সেভ হবে।':'বন্ধ আছে। বদলালে নিজে থেকেই সেভ হবে।');
  signatureSwitch.disabled=false;
 }catch{
  signatureSwitch.querySelector('span').textContent='—';
  signatureStatus.textContent='সেটিং লোড হয়নি।';$('signatureRetry').hidden=false;
 }
}
$('signatureRetry')?.addEventListener('click',loadSignatureSwitch);
signatureSwitch?.addEventListener('click',async()=>{
 if(signatureSwitch.disabled||!adminCan('manage_homepage'))return;
 const was=signatureSwitch.getAttribute('aria-checked')==='true';
 signatureSwitch.disabled=true;
 signatureStatus.textContent='সেভ হচ্ছে…';
 try{
  await patchHeroOptions({showSignature:!was});
  showSignature(!was,was?'সেভ হয়েছে। সেকশনটি বন্ধ।':'সেভ হয়েছে। সেকশনটি চালু।');
  signatureSwitch.disabled=false;
 }catch{
  showSignature(was,'সেভ নিশ্চিত হয়নি। সেটিং আবার লোড করুন।',true);
  $('signatureRetry').hidden=false;
 }
});
async function loadHomepageDisplaySettings(){
 try{
  const [heroRaw,catRaw]=await Promise.all([readStoreSetting('homepage_slider_options'),readStoreSetting('homepage_categories')]);
  if(heroRaw){try{heroOptions={...heroOptions,...JSON.parse(heroRaw)}}catch{}}
  if(catRaw){try{const saved=JSON.parse(catRaw);const list=Array.isArray(saved)?saved:(saved.items||[]);if(list.length)homepageCategories=defaultHomeCategories.map(base=>({...base,...(list.find(x=>x.key===base.key)||{})}));if(!Array.isArray(saved)&&saved.layout)homepageCategories.layout=saved.layout}catch{}}
  $('heroInterval').value=String(heroOptions.interval||4800);
  $('heroAnimation').value=heroOptions.animation||'fade';
  $('heroDuration').value=String(heroOptions.duration||800);
  const layout=homepageCategories.layout||{};
  $('categoryDesktopCols').value=String(layout.desktopCols||4);
  $('categoryMobileCols').value=String(layout.mobileCols||2);
  $('categoryShape').value=String(layout.shape||.82);
  $('categoryGap').value=String(layout.gap||16);
  renderHomepageCategoryEditor();
 }catch(error){$('homepageCategoriesMessage').textContent='Could not load homepage settings: '+(error.message||error)}
}
function renderHomepageCategoryEditor(){
 const host=$('homepageCategoryEditor');if(!host)return;
 host.innerHTML=homepageCategories.map((item,i)=>`<div class="cms-group" style="padding:12px;min-width:0">
  <strong>${safe(item.key)}</strong>
  <label class="cms-field" style="margin-top:9px">Display name<input type="text" maxlength="28" data-cat-name="${i}" value="${safe(item.name||'')}" placeholder="Category name"></label>
  <label class="cms-field" style="margin-top:9px">Image URL<input type="url" data-cat-url="${i}" value="${safe(item.image||'')}" placeholder="https://…"></label>
  <label class="cms-field" style="margin-top:9px">Upload image<input type="file" data-cat-file="${i}" accept="image/*"></label>
  <img data-cat-preview="${i}" src="${safe(item.image||'')}" alt="${safe(item.name||item.key)} preview" style="display:${item.image?'block':'none'};width:100%;height:105px;object-fit:cover;margin-top:9px;border:1px solid #e8e0d8">
  <label style="display:flex;align-items:center;gap:8px;margin-top:10px;font-size:12px"><input type="checkbox" data-cat-visible="${i}" ${item.visible!==false?'checked':''}> Show this category</label>
 </div>`).join('');
 host.querySelectorAll('[data-cat-url]').forEach(input=>input.addEventListener('input',()=>{const img=host.querySelector(`[data-cat-preview="${input.dataset.catUrl}"]`);img.src=input.value;img.style.display=input.value?'block':'none'}));
 host.querySelectorAll('[data-cat-file]').forEach(input=>input.addEventListener('change',()=>{const file=input.files?.[0];if(!file)return;const img=host.querySelector(`[data-cat-preview="${input.dataset.catFile}"]`);img.src=URL.createObjectURL(file);img.style.display='block'}));
}
$('saveHeroOptions')?.addEventListener('click',async()=>{
 const b=$('saveHeroOptions'),m=$('heroOptionsMessage');b.disabled=true;m.textContent='Saving…';
 try{heroOptions={interval:Number($('heroInterval').value),animation:$('heroAnimation').value,duration:Number($('heroDuration').value)};heroOptions=await patchHeroOptions(heroOptions);m.textContent='Slider settings saved.'}
 catch(e){m.textContent='Save failed: '+(e.message||e)}finally{b.disabled=false}
});
$('saveHomepageCategories')?.addEventListener('click',async()=>{
 const b=$('saveHomepageCategories'),m=$('homepageCategoriesMessage'),host=$('homepageCategoryEditor');b.disabled=true;m.textContent='Saving categories…';
 try{
  const updated=[];
  for(let i=0;i<homepageCategories.length;i++){
   const item={...homepageCategories[i]};
   item.name=host.querySelector(`[data-cat-name="${i}"]`).value.trim()||item.key.toUpperCase();
   item.image=host.querySelector(`[data-cat-url="${i}"]`).value.trim();
   item.visible=host.querySelector(`[data-cat-visible="${i}"]`).checked;
   const file=host.querySelector(`[data-cat-file="${i}"]`).files?.[0];
   if(file){
    if(!file.type.startsWith('image/'))throw new Error(`${item.key}: choose an image file.`);
    if(file.size>7*1024*1024)throw new Error(`${item.key}: image must be 7 MB or smaller.`);
    const photo=await ORImageOptimize.optimize(file,{maxDimension:900,targetBytes:130000});
    const path=`category-images/${item.key.toLowerCase().replace(/[^a-z0-9]+/g,'-')}-${crypto.randomUUID()}.${photo.ext}`;
    const {error}=await sb.storage.from('product-images').upload(path,photo.blob,{upsert:false,contentType:photo.mime,cacheControl:'31536000'});
    if(error)throw error;
    item.image=sb.storage.from('product-images').getPublicUrl(path).data.publicUrl;
   }
   updated.push(item);
  }
  updated.layout={desktopCols:Number($('categoryDesktopCols').value),mobileCols:Number($('categoryMobileCols').value),shape:Number($('categoryShape').value),gap:Number($('categoryGap').value)};
  await writeStoreSetting('homepage_categories',{items:updated,layout:updated.layout});
  homepageCategories=updated; m.textContent='Category settings saved. Refresh homepage to view.';
 }catch(e){m.textContent='Save failed: '+(e.message||e)}finally{b.disabled=false}
});

// bKash delivery-charge settings (stored in the existing store_settings table)
async function loadBkashSettings(){
 const message=$('bkashSettingsMessage');
 const {data,error}=await sb.from('store_settings').select('value').eq('key','bkash_delivery_payment').maybeSingle();
 if(error){message.textContent='Could not load bKash settings: '+error.message;return}
 let settings={};try{settings=JSON.parse(data?.value||'{}')}catch{}
 $('bkashDeliveryEnabled').checked=settings.enabled===true;
 $('bkashPaymentNumber').value=settings.number||'';
 message.textContent=data?'Saved settings loaded.':'bKash payment is currently OFF.';
}
$('saveBkashSettings')?.addEventListener('click',async()=>{
 const button=$('saveBkashSettings'),message=$('bkashSettingsMessage');
 const enabled=$('bkashDeliveryEnabled').checked,number=$('bkashPaymentNumber').value.trim();
 if(enabled&&!/^\+?[0-9][0-9\s-]{7,17}$/.test(number)){message.textContent='Enter a valid bKash number before enabling payment.';return}
 button.disabled=true;button.textContent='SAVING…';message.textContent='Saving payment settings…';
 try{
  const value=JSON.stringify({enabled,number});
  const {error}=await sb.from('store_settings').upsert({key:'bkash_delivery_payment',value},{onConflict:'key'});
  if(error)throw error;
  message.textContent=enabled?'bKash delivery payment is enabled.':'bKash delivery payment is disabled. Full COD remains available.';
 }catch(error){message.textContent='Save failed: '+(error.message||error)}
 finally{button.disabled=false;button.textContent='SAVE PAYMENT SETTINGS'}
});
// Full bKash/Nagad payment settings and optional QR codes.
let checkoutAdminPaymentCfg={bkash:{enabled:true,number:'',qr_enabled:false,qr_url:''},nagad:{enabled:true,number:'',qr_enabled:false,qr_url:''}};
async function loadCheckoutPaymentOptions(){const msg=$('checkoutPaymentOptionsMessage');try{const {data,error}=await sb.from('store_settings').select('value').eq('key','checkout_payment_options').maybeSingle();if(error)throw error;const cfg=data?.value?JSON.parse(data.value):{};checkoutAdminPaymentCfg={bkash:{enabled:cfg.bkash?.enabled!==false,number:cfg.bkash?.number||$('bkashPaymentNumber')?.value||'',qr_enabled:cfg.bkash?.qr_enabled===true,qr_url:cfg.bkash?.qr_url||''},nagad:{enabled:cfg.nagad?.enabled!==false,number:cfg.nagad?.number||'',qr_enabled:cfg.nagad?.qr_enabled===true,qr_url:cfg.nagad?.qr_url||''}};$('fullBkashEnabled').checked=checkoutAdminPaymentCfg.bkash.enabled;$('fullBkashNumber').value=checkoutAdminPaymentCfg.bkash.number;$('fullBkashQrEnabled').checked=checkoutAdminPaymentCfg.bkash.qr_enabled;$('fullNagadEnabled').checked=checkoutAdminPaymentCfg.nagad.enabled;$('fullNagadNumber').value=checkoutAdminPaymentCfg.nagad.number;$('fullNagadQrEnabled').checked=checkoutAdminPaymentCfg.nagad.qr_enabled;$('fullBkashQrStatus').textContent=checkoutAdminPaymentCfg.bkash.qr_url?'QR image uploaded.':'No QR image uploaded.';$('fullNagadQrStatus').textContent=checkoutAdminPaymentCfg.nagad.qr_url?'QR image uploaded.':'No QR image uploaded.';msg.textContent='Payment options loaded.';}catch(e){msg.textContent='Could not load payment options: '+(e.message||e)}}
async function uploadCheckoutQr(file,method){
 if(!file)return checkoutAdminPaymentCfg[method].qr_url;
 if(!file.type.startsWith('image/'))throw new Error('Choose an image file.');
 if(file.size>5*1024*1024)throw new Error('QR image must be 5 MB or smaller.');
 const {data:{session},error:sessionError}=await sb.auth.getSession();
 if(sessionError)throw new Error('Could not verify admin session: '+sessionError.message);
 if(!session?.user?.id)throw new Error('Admin session expired. Sign in to Admin Panel again.');
 const {data:admin,error:adminError}=await sb.from('admin_users').select('user_id').eq('user_id',session.user.id).maybeSingle();
 if(adminError||!admin)throw new Error('This signed-in account is not confirmed as an admin. Please sign in again.');
 const ext=(file.name.split('.').pop()||'png').toLowerCase().replace(/[^a-z0-9]/g,'')||'png';
 const path=`payment-qr/${method}-${crypto.randomUUID()}.${ext}`;
 const {error}=await sb.storage.from('product-images').upload(path,file,{upsert:false,contentType:file.type});
 if(error)throw new Error('QR STORAGE UPLOAD: '+error.message);
 return sb.storage.from('product-images').getPublicUrl(path).data.publicUrl;
}
$('saveCheckoutPaymentOptions')?.addEventListener('click',async()=>{
 const button=$('saveCheckoutPaymentOptions'),msg=$('checkoutPaymentOptionsMessage');
 button.disabled=true;button.textContent='SAVING…';msg.textContent='Saving payment options…';
 let stage='Checking admin session';
 try{
  const bkashNumber=$('fullBkashNumber').value.trim(),nagadNumber=$('fullNagadNumber').value.trim();
  if($('fullBkashEnabled').checked&&!/^\+?[0-9][0-9\s-]{7,17}$/.test(bkashNumber))throw new Error('Enter a valid bKash number.');
  if($('fullNagadEnabled').checked&&!/^\+?[0-9][0-9\s-]{7,17}$/.test(nagadNumber))throw new Error('Enter a valid Nagad number.');
  stage='Uploading bKash QR';
  const bkashQr=await uploadCheckoutQr($('fullBkashQrFile').files[0],'bkash');
  stage='Uploading Nagad QR';
  const nagadQr=await uploadCheckoutQr($('fullNagadQrFile').files[0],'nagad');
  const cfg={bkash:{enabled:$('fullBkashEnabled').checked,number:bkashNumber,qr_enabled:$('fullBkashQrEnabled').checked&&!!bkashQr,qr_url:bkashQr||''},nagad:{enabled:$('fullNagadEnabled').checked,number:nagadNumber,qr_enabled:$('fullNagadQrEnabled').checked&&!!nagadQr,qr_url:nagadQr||''}};
  stage='Saving QR links and payment settings';
  const {error}=await sb.from('store_settings').upsert({key:'checkout_payment_options',value:JSON.stringify(cfg)},{onConflict:'key'});
  if(error)throw new Error('STORE SETTINGS SAVE: '+error.message);
  checkoutAdminPaymentCfg=cfg;$('fullBkashQrFile').value='';$('fullNagadQrFile').value='';
  $('fullBkashQrStatus').textContent=cfg.bkash.qr_url?'QR image saved.':'No QR image uploaded.';
  $('fullNagadQrStatus').textContent=cfg.nagad.qr_url?'QR image saved.':'No QR image uploaded.';
  msg.textContent='bKash and Nagad settings saved successfully.';
 }catch(e){msg.textContent=stage+' failed: '+(e.message||e)}
 finally{button.disabled=false;button.textContent='SAVE FULL PAYMENT OPTIONS'}
});
// Free delivery promotion settings.
async function loadFreeDeliverySettings(){
 const message=$('freeDeliverySettingsMessage');
 const {data,error}=await sb.from('store_settings').select('value').eq('key','free_delivery_settings').maybeSingle();
 if(error){message.textContent='Could not load free delivery settings: '+error.message;return}
 let cfg={};try{cfg=JSON.parse(data?.value||'{}')}catch{}
 $('freeDeliveryEnabled').checked=cfg.enabled===true;
 $('freeDeliveryThreshold').value=cfg.threshold??1500;
 message.textContent=data?'Saved settings loaded.':'Free delivery is OFF by default.';
}
$('saveFreeDeliverySettings')?.addEventListener('click',async()=>{
 const button=$('saveFreeDeliverySettings'),message=$('freeDeliverySettingsMessage');
 const enabled=$('freeDeliveryEnabled').checked,threshold=Number($('freeDeliveryThreshold').value);
 if(enabled&&(!Number.isFinite(threshold)||threshold<1)){message.textContent='Enter a minimum order amount greater than zero.';return}
 if(!enabled&&$('freeDeliveryThreshold').value.trim()!==''&&(!Number.isFinite(threshold)||threshold<1)){message.textContent='Threshold must be greater than zero, or leave it blank while OFF.';return}
 button.disabled=true;button.textContent='SAVING…';message.textContent='Saving free delivery settings…';
 try{const value=JSON.stringify({enabled,threshold:threshold>0?threshold:1500});const {error}=await sb.from('store_settings').upsert({key:'free_delivery_settings',value},{onConflict:'key'});if(error)throw error;message.textContent=enabled?`Free delivery enabled for orders of ৳${threshold.toLocaleString('en-BD')} or more.`:'Free delivery is OFF. Standard delivery charges apply.'}
 catch(error){message.textContent='Save failed: '+(error.message||error)}finally{button.disabled=false;button.textContent='SAVE FREE DELIVERY SETTINGS'}
});

$('saveAnnouncement').addEventListener('click',async()=>{const value=$('announcementInput').value.trim();const {error}=await sb.from('store_settings').upsert({key:'announcement',value},{onConflict:'key'});if(error){alert('Could not save announcement: '+error.message);return}alert('Announcement updated.')});

// CENTRAL WEBSITE CONTENT MANAGER
const cmsPages=[['index','Homepage','index.html'],['about','About Us','about.html'],['contact','Contact','contact.html'],['shipping-policy','Shipping Policy','shipping-policy.html'],['return-policy','Return & Refund Policy','return-policy.html'],['privacy-policy','Privacy Policy','privacy-policy.html'],['terms','Terms & Conditions','terms.html']];
const cmsSelector='main h1,main h2,main h3,main p,main li';
function cmsNodes(doc){return Array.from(doc.querySelectorAll(cmsSelector)).filter(el=>!el.closest('a,button,label,script,style,.product-grid,.helper,[hidden]')&&!el.querySelector('a')&&!el.querySelector('button')&&el.textContent.trim())}
let cmsPageValues={};
async function loadWebsiteContent(){
 const status=$('contentManagerStatus');status.textContent='Loading saved settings and page content…';
 const {data,error}=await sb.from('store_settings').select('key,value');if(error){status.textContent='Could not load content: '+error.message;return}
 const settings=Object.fromEntries((data||[]).map(x=>[x.key,x.value]));
 try{const g=JSON.parse(settings.cms_global||'{}');$('cmsWhatsapp').value=g.whatsapp||'8801404609229';$('cmsPhone').value=g.phone||'+8801404609229';$('cmsEmail').value=g.email||'';$('cmsAddress').value=g.address||'Bangladesh';$('cmsFacebook').value=g.facebook||'https://www.facebook.com/share/1EJTjHfKdm/?mibextid=wwXIfr';$('cmsInstagram').value=g.instagram||'';$('cmsTiktok').value=g.tiktok||'';$('cmsOtherSocial').value=g.otherSocial||'';$('cmsFeeInside').value=g.deliveryInside??80;$('cmsFeeOutside').value=g.deliveryOutside??130;$('cmsTimeInside').value=g.deliveryTimeInside||'1–2 Days';$('cmsTimeOutside').value=g.deliveryTimeOutside||'2–5 Days';$('cmsReturnDays').value=g.returnDays??7}catch(e){status.textContent='Saved settings could not be parsed.';return}
 const host=$('websiteContentEditor');host.innerHTML='';
 for(const [slug,title,file] of cmsPages){
  const response=await fetch(file);if(!response.ok)continue;const html=await response.text();const doc=new DOMParser().parseFromString(html,'text/html');const nodes=cmsNodes(doc);
  let values=nodes.map(n=>n.textContent.trim());try{if(settings['cms_page_'+slug])values=JSON.parse(settings['cms_page_'+slug])}catch{}
  cmsPageValues[slug]=values;
  const group=document.createElement('details');group.className='cms-page-group';group.open=slug==='index';
  const summary=document.createElement('summary');summary.textContent=title+' · '+nodes.length+' editable text fields';group.appendChild(summary);
  const list=document.createElement('div');list.className='cms-text-list';
  nodes.forEach((node,i)=>{const wrap=document.createElement('label');wrap.className='cms-field';const tag=node.tagName.toLowerCase();const label=document.createElement('span');label.textContent=(i+1)+'. '+tag.toUpperCase()+' — '+(node.textContent.trim().slice(0,65)||'Text');const area=document.createElement('textarea');area.value=values[i]??node.textContent.trim();area.dataset.cmsPage=slug;area.dataset.cmsIndex=i;area.rows=Math.min(5,Math.max(2,Math.ceil(area.value.length/85)));wrap.append(label,area);list.appendChild(wrap)});
  group.appendChild(list);host.appendChild(group);
 }
 status.textContent='Loaded. Edit any field, then tap SAVE ALL WEBSITE CONTENT.';
}
$('saveWebsiteContent')?.addEventListener('click',async()=>{
 const btn=$('saveWebsiteContent'),status=$('contentManagerStatus');btn.disabled=true;btn.textContent='SAVING…';status.textContent='Saving website content…';
 try{
  const globals={whatsapp:$('cmsWhatsapp').value.trim(),phone:$('cmsPhone').value.trim(),email:$('cmsEmail').value.trim(),address:$('cmsAddress').value.trim(),facebook:$('cmsFacebook').value.trim(),instagram:$('cmsInstagram').value.trim(),tiktok:$('cmsTiktok').value.trim(),otherSocial:$('cmsOtherSocial').value.trim(),deliveryInside:Number($('cmsFeeInside').value),deliveryOutside:Number($('cmsFeeOutside').value),deliveryTimeInside:$('cmsTimeInside').value.trim(),deliveryTimeOutside:$('cmsTimeOutside').value.trim(),returnDays:Number($('cmsReturnDays').value)};
  if(!Number.isFinite(globals.deliveryInside)||globals.deliveryInside<0||!Number.isFinite(globals.deliveryOutside)||globals.deliveryOutside<0||!Number.isFinite(globals.returnDays)||globals.returnDays<0)throw new Error('Delivery charges and return days must be zero or greater.');
  const rows=[{key:'cms_global',value:JSON.stringify(globals)},{key:'delivery_inside',value:String(globals.deliveryInside)},{key:'delivery_outside',value:String(globals.deliveryOutside)}];
  for(const [slug] of cmsPages){const fields=[...document.querySelectorAll(`[data-cms-page="${slug}"]`)];rows.push({key:'cms_page_'+slug,value:JSON.stringify(fields.map(x=>x.value))})}
  const {error}=await sb.from('store_settings').upsert(rows,{onConflict:'key'});if(error)throw error;
  status.textContent='Saved successfully. Refresh the live website to see your changes.';alert('Website content saved successfully.');
 }catch(err){status.textContent='Save failed: '+(err.message||err);alert('Could not save website content: '+(err.message||err))}finally{btn.disabled=false;btn.textContent='SAVE ALL WEBSITE CONTENT'}
});

checkSession();


// LIVE ORDER MANAGEMENT
const orderStatuses=['pending','confirmed','processing','shipped','delivered','cancelled'];
const statusLabels={pending:'Pending',confirmed:'Confirmed',processing:'Processing',shipped:'Shipped',delivered:'Delivered',cancelled:'Cancelled'};
const bkashPaymentStatuses=['pending','verified','rejected'];
const bkashPaymentLabels={pending:'Pending',verified:'Verified',rejected:'Rejected'};
let cachedOrders=[];
function money(v){return '৳ '+Number(v||0).toLocaleString('en-BD',{maximumFractionDigits:2})}
function dateLabel(v){try{return new Date(v).toLocaleString('en-BD',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})}catch{return '—'}}
function renderOrders(){
 const filter=$('orderStatusFilter')?.value||'all';
 const rows=cachedOrders.filter(o=>filter==='all'||o.status===filter);
 $('orderCount').textContent=`${rows.length} order${rows.length===1?'':'s'}`;
 $('adminOrderRows').innerHTML=rows.map(o=>{
  const items=(o.order_items||[]).map(i=>`<li>${safe(i.product_name)} · ${safe(i.size||'—')} / ${safe(i.color||'—')} × ${Number(i.quantity)} — ${money(i.line_total)}</li>`).join('');
  const area=o.delivery_area==='inside_dhaka'?'Inside Dhaka':'Outside Dhaka';
  const options=orderStatuses.map(st=>`<option value="${st}" ${o.status===st?'selected':''}>${statusLabels[st]}</option>`).join('');
  const bkashStatus=o.bkash_payment_status||'pending';
  const isPrepaid=['bkash_delivery_cod','bkash','nagad'].includes(o.payment_method);const paymentName=o.payment_method==='nagad'?'Nagad':o.payment_method==='bkash'?'bKash':o.payment_method==='bkash_delivery_cod'?'bKash delivery charge':'Cash on Delivery';const bkashInfo=isPrepaid?`<div class="bkash-review-box"><b>${paymentName} payment: <span class="bkash-state bkash-state-${safe(bkashStatus)}">${safe(bkashPaymentLabels[bkashStatus]||bkashStatus.toUpperCase())}</span></b><br><b>Sender number:</b> ${safe(o.bkash_sender_number||'—')}<br><b>TrxID:</b> ${safe(o.bkash_trxid||'—')}<div class="bkash-review-actions"><select data-bkash-status-select="${o.id}" aria-label="Payment verification status">${bkashPaymentStatuses.map(st=>`<option value="${st}" ${bkashStatus===st?'selected':''}>${bkashPaymentLabels[st]}</option>`).join('')}</select><button type="button" class="table-action" data-save-bkash-status="${o.id}">Save payment status</button></div></div>`:'';
  const canShip=o.status!=='cancelled'&&(currentAdminRole==='owner'||currentAdminPermissions?.update_orders===true);
  const courierFields=canShip?`<div class="or-admin-shipment" data-shipment-form="${safe(o.id)}"><h4>Courier tracking</h4><label>Courier name<input data-ship-name maxlength="80" value="${safe(o.courier_name||'')}" placeholder="Courier company"></label><label>Tracking number<input data-ship-number maxlength="100" value="${safe(o.courier_tracking_number||'')}" placeholder="Consignment number"></label><label>Tracking link (HTTPS)<input type="url" data-ship-url maxlength="1000" value="${safe(o.courier_tracking_url||'')}" placeholder="https://"></label><label>Estimated delivery date<input type="date" data-ship-date value="${safe(o.estimated_delivery_date||'')}"></label><button class="table-action" type="button" data-save-shipment="${safe(o.id)}">Save courier details</button><p data-ship-message role="status" class="helper"></p></div>`:`<div class="or-admin-shipment"><h4>Courier tracking</h4><p>${safe(o.courier_name||'Not assigned')} · ${safe(o.courier_tracking_number||'—')}</p><p>Estimated: ${safe(o.estimated_delivery_date||'—')}</p></div>`;
  return `<tr class="order-main-row"><td><strong>${safe(o.order_number)}</strong><br><small>${safe(o.payment_method||'cod').toUpperCase()}</small><details class="order-details"><summary>View details</summary><div class="order-detail-box"><b>Delivery:</b> ${area}<br><b>Address:</b> ${safe(o.delivery_address)}<br><b>Phone:</b> ${safe(o.customer_phone)}<br><b>Email:</b> ${safe(o.customer_email||'Not provided')}<br><b>Note:</b> ${safe(o.customer_note||'—')}${bkashInfo}${courierFields}<br><b>Items:</b><ul>${items||'<li>No item details</li>'}</ul><div>Subtotal ${money(o.subtotal)} · Delivery ${money(o.delivery_fee)} · <b>Total ${money(o.total)}</b></div></div></details></td><td><b>${safe(o.customer_name)}</b><br><small>${safe(o.customer_phone)}</small></td><td>${dateLabel(o.created_at)}</td><td><b>${money(o.total)}</b></td><td><span class="pill status-${safe(o.status)}">${statusLabels[o.status]||safe(o.status)}</span></td><td><div class="order-action"><select data-status-select="${o.id}" aria-label="New status for ${safe(o.order_number)}">${options}</select><button class="table-action" data-save-status="${o.id}" ${o.status==='cancelled'?'disabled':''}>Save</button></div></td></tr>`;
 }).join('')||`<tr><td colspan="6">${filter==='all'?'No orders found yet.':'No '+safe(filter)+' orders.'}</td></tr>`;
 document.querySelectorAll('[data-save-status]').forEach(btn=>btn.addEventListener('click',()=>saveOrderStatus(btn.dataset.saveStatus,btn)));
 document.querySelectorAll('[data-save-bkash-status]').forEach(btn=>btn.addEventListener('click',()=>saveBkashPaymentStatus(btn.dataset.saveBkashStatus,btn)));
 document.querySelectorAll('[data-save-shipment]').forEach(btn=>btn.addEventListener('click',async()=>{
  const form=btn.closest('[data-shipment-form]'),m=form.querySelector('[data-ship-message]'),name=form.querySelector('[data-ship-name]').value.trim(),number=form.querySelector('[data-ship-number]').value.trim(),url=form.querySelector('[data-ship-url]').value.trim(),date=form.querySelector('[data-ship-date]').value;
  if((number||url)&&!name){m.textContent='Enter the courier name first.';return}if(url){try{const u=new URL(url);if(u.protocol!=='https:'||u.username||u.password)throw new Error()}catch{m.textContent='Enter a valid HTTPS tracking link.';return}}
  btn.disabled=true;m.textContent='Saving shipment information…';try{const {error}=await sb.rpc('admin_update_shipment',{p_order_id:btn.dataset.saveShipment,p_courier_name:name,p_tracking_number:number,p_tracking_url:url,p_estimated_delivery_date:date||null});if(error)throw error;const row=cachedOrders.find(o=>o.id===btn.dataset.saveShipment);if(row)Object.assign(row,{courier_name:name,courier_tracking_number:number,courier_tracking_url:url,estimated_delivery_date:date||null});m.textContent='Courier details saved. Visible in customer order tracking.';}catch(e){m.textContent='Could not save courier details: '+(e.message||e)}finally{btn.disabled=false}
 }));

}
async function loadOrders(){
 const target=$('adminOrderRows');if(!target)return;
 $('ordersMessage').textContent='Loading orders…';
 const {data,error}=await sb.from('orders').select('id,order_number,customer_name,customer_phone,customer_email,delivery_area,delivery_address,customer_note,payment_method,bkash_sender_number,bkash_trxid,bkash_payment_status,status,subtotal,delivery_fee,total,created_at,courier_name,courier_tracking_number,courier_tracking_url,estimated_delivery_date,order_items(id,product_name,unit_price,size,color,quantity,line_total)').order('created_at',{ascending:false});
 if(error){target.innerHTML=`<tr><td colspan="6">Could not load orders: ${safe(error.message)}</td></tr>`;$('ordersMessage').textContent='Check that the checkout database setup has been run and admin policies are active.';return}
 cachedOrders=data||[];renderOrders();
 const totalSales=cachedOrders.filter(o=>o.status!=='cancelled').reduce((sum,o)=>sum+Number(o.total||0),0);
 const statCards=document.querySelectorAll('#overview .stat-card');
 if(statCards[0])statCards[0].querySelector('strong').textContent=money(totalSales);
 if(statCards[1])statCards[1].querySelector('strong').textContent=String(cachedOrders.length);
 if(statCards[1])statCards[1].querySelector('small').textContent=`${cachedOrders.filter(o=>o.status==='pending').length} pending`;
 $('ordersMessage').textContent=cachedOrders.length?`Showing ${cachedOrders.length} live order(s).`:'No customer orders yet.';
 renderAnalytics();
}
async function saveOrderStatus(id,btn){
 const select=document.querySelector(`[data-status-select="${id}"]`);const status=select?.value;
 if(!orderStatuses.includes(status))return;
 if(status==='cancelled'&&!confirm('Cancel this order? Its reserved stock will be returned to inventory.'))return;
 btn.disabled=true;btn.textContent='Saving…';
 const {error}=await sb.rpc('admin_update_order_status',{p_order_id:id,p_new_status:status});
 if(error){alert('Could not update order: '+error.message);btn.disabled=false;btn.textContent='Save';return}
 let emailNotice='';try{const {data:mailResult,error:mailError}=await sb.functions.invoke('send-transactional-email',{body:{type:'order_status',order_id:id,status}});if(mailError||mailResult?.error)emailNotice=' Order updated, but email could not be sent.';else if(mailResult?.duplicate)emailNotice=' Customer email was already sent for this status.';else if(mailResult?.sent)emailNotice=' Customer notification email sent.';}catch(mailError){console.warn('Order status email failed:',mailError);emailNotice=' Order updated, but email could not be sent.';}
 $('ordersMessage').textContent='Order status updated successfully.'+emailNotice;await loadOrders();
}
async function saveBkashPaymentStatus(id,btn){
 const select=document.querySelector(`[data-bkash-status-select="${id}"]`);
 const status=select?.value;
 if(!bkashPaymentStatuses.includes(status))return;
 const order=cachedOrders.find(o=>o.id===id);
 if(!order||!['bkash_delivery_cod','bkash','nagad'].includes(order.payment_method))return;
 if(status==='verified'&&!confirm('Confirm that you checked the bKash transaction and the delivery charge was received?'))return;
 if(status==='rejected'&&!confirm('Mark this bKash payment as rejected?'))return;
 btn.disabled=true;btn.textContent='Saving…';
 const {error}=await sb.rpc('admin_update_order_payment_status',{p_order_id:id,p_new_status:status});
 if(error){alert('Could not update bKash payment status: '+error.message+'\n\nRun the bKash verification SQL setup in Supabase first.');btn.disabled=false;btn.textContent='Save payment status';return}
 $('ordersMessage').textContent=`bKash payment marked ${bkashPaymentLabels[status]}.`;
 await loadOrders();
}
$('refreshOrders')?.addEventListener('click',loadOrders);
$('orderStatusFilter')?.addEventListener('change',renderOrders);


// Coupon administration
async function loadCoupons(){const host=$('couponRows');if(!host)return;const {data,error}=await sb.from('discount_coupons').select('*').order('created_at',{ascending:false});if(error){host.innerHTML=`<tr><td colspan="5">${safe(error.message)} — run the wishlist/reviews/coupons SQL upgrade.</td></tr>`;return}host.innerHTML=(data||[]).map(c=>`<tr><td><b>${safe(c.code)}</b></td><td>${c.discount_type==='percent'?Number(c.discount_value)+'%':'৳ '+Number(c.discount_value)}</td><td>${c.used_count}${c.usage_limit?'/'+c.usage_limit:''}</td><td>${c.is_active?'Active':'Disabled'}</td><td><button class="table-action" data-coupon-toggle="${c.id}" data-active="${c.is_active}">${c.is_active?'Disable':'Enable'}</button> <button class="table-action danger" data-coupon-delete="${c.id}">Delete</button></td></tr>`).join('')||'<tr><td colspan="5">No coupons created yet.</td></tr>';host.querySelectorAll('[data-coupon-toggle]').forEach(b=>b.onclick=async()=>{const {error}=await sb.from('discount_coupons').update({is_active:b.dataset.active!=='true'}).eq('id',b.dataset.couponToggle);if(error)alert(error.message);else loadCoupons()});host.querySelectorAll('[data-coupon-delete]').forEach(b=>b.onclick=async()=>{if(!confirm('Delete this coupon?'))return;const {error}=await sb.from('discount_coupons').delete().eq('id',b.dataset.couponDelete);if(error)alert(error.message);else loadCoupons()});}
$('couponForm')?.addEventListener('submit',async e=>{e.preventDefault();const msg=$('couponAdminMessage');const code=$('couponCodeAdmin').value.trim().toUpperCase();const value=Number($('couponValue').value);if(!/^[A-Z0-9_-]{3,32}$/.test(code)){msg.textContent='Use 3–32 letters, numbers, hyphens or underscores.';return}const payload={code,discount_type:$('couponType').value,discount_value:value,min_order_amount:Number($('couponMinimum').value||0),max_discount:$('couponMaximum').value===''?null:Number($('couponMaximum').value),usage_limit:$('couponLimit').value===''?null:Number($('couponLimit').value),starts_at:$('couponStarts').value?new Date($('couponStarts').value).toISOString():null,expires_at:$('couponExpires').value?new Date($('couponExpires').value).toISOString():null,is_active:true};const {error}=await sb.from('discount_coupons').insert(payload);if(error){msg.textContent='Could not save coupon: '+error.message;return}e.target.reset();msg.textContent='Coupon saved successfully.';loadCoupons()});
async function loadReviews(){const host=$('reviewAdminRows');if(!host)return;const {data,error}=await sb.from('product_reviews').select('id,customer_name,rating,review_text,image_url,is_approved,created_at,verified_purchase,orders(order_number),products(name)').order('created_at',{ascending:false});if(error){host.innerHTML=`<tr><td colspan="5">${safe(error.message)} — run LOYALTY-REVIEWS-UPGRADE.sql.</td></tr>`;return}host.innerHTML=(data||[]).map(r=>`<tr><td><b>${safe(r.products?.name||'Deleted product')}</b><br><small>${safe(r.customer_name)}${r.verified_purchase?` · <span class="loyalty-positive">Verified buyer</span>`:' · Unverified legacy review'}</small></td><td>${'★'.repeat(r.rating)}${'☆'.repeat(5-r.rating)}</td><td>${safe(r.review_text)}${typeof r.image_url==='string'&&r.image_url.length<=218500&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(r.image_url)?`<div class="or-admin-review-photo"><img src="${safe(r.image_url)}" alt="Submitted product photo" loading="lazy"><small>Review this photo before approval.</small></div>`:''}${r.orders?.order_number?`<br><small>Order: ${safe(r.orders.order_number)}</small>`:''}</td><td>${r.is_approved?'Approved':'Pending'}</td><td>${r.is_approved?`<button class="table-action" data-review-action="hide" data-review-id="${r.id}">Hide</button>`:`<button class="table-action" data-review-action="approve" data-review-id="${r.id}">Approve</button>`} <button class="table-action danger" data-review-action="delete" data-review-id="${r.id}">Delete</button></td></tr>`).join('')||'<tr><td colspan="5">No reviews submitted yet.</td></tr>';host.querySelectorAll('[data-review-action]').forEach(b=>b.onclick=async()=>{const action=b.dataset.reviewAction;if(action==='delete'&&!confirm('Delete this review?'))return;const update=action==='approve'?{is_approved:true}:action==='hide'?{is_approved:false}:null;const q=update?sb.from('product_reviews').update(update).eq('id',b.dataset.reviewId):sb.from('product_reviews').delete().eq('id',b.dataset.reviewId);const {error}=await q;if(error)alert(error.message);else loadReviews()});}
$('refreshReviews')?.addEventListener('click',loadReviews);

// CUSTOMER MANAGEMENT
let cachedCustomers=[];
function renderCustomers(){
 const host=$('adminCustomerRows');if(!host)return;
 const query=String($('customerSearch')?.value||'').trim().toLowerCase();
 const status=$('customerStatusFilter')?.value||'all';
 const rows=cachedCustomers.filter(c=>{
  const hay=[c.full_name,c.email,c.phone].join(' ').toLowerCase();
  return (!query||hay.includes(query))&&(status==='all'||(status==='enabled'?c.is_enabled:!c.is_enabled));
 });
 $('customerCount').textContent=`${rows.length} customer${rows.length===1?'':'s'}`;
 host.innerHTML=rows.map(c=>`<tr><td><b>${safe(c.full_name||'Customer')}</b><br><small>${safe(c.email||'No email')}</small></td><td>${safe(c.phone||'—')}</td><td><b>${Number(c.orders_count||0)}</b></td><td><span class="customer-status ${c.is_enabled?'':'disabled'}">${c.is_enabled?'Enabled':'Disabled'}</span></td><td>${c.is_enabled?'<span class="helper">—</span>':`<span class="customer-reason">${safe(c.disable_reason||'No reason entered')}</span>`}</td><td><div class="customer-action">${c.is_enabled?`<button class="table-action danger" data-customer-disable="${c.customer_id}">Disable</button>`:`<button class="table-action" data-customer-edit-reason="${c.customer_id}">Edit reason</button><button class="table-action" data-customer-enable="${c.customer_id}">Enable</button>`}</div></td></tr>`).join('')||'<tr><td colspan="6">No customers match this search.</td></tr>';
 host.querySelectorAll('[data-customer-disable]').forEach(b=>b.onclick=()=>changeCustomerStatus(b.dataset.customerDisable,false));
 host.querySelectorAll('[data-customer-edit-reason]').forEach(b=>b.onclick=()=>changeCustomerStatus(b.dataset.customerEditReason,false,true));
 host.querySelectorAll('[data-customer-enable]').forEach(b=>b.onclick=()=>changeCustomerStatus(b.dataset.customerEnable,true));
}
async function loadCustomers(){
 const host=$('adminCustomerRows');if(!host)return;
 host.innerHTML='<tr><td colspan="6">Loading customers…</td></tr>';
 $('customersMessage').textContent='';
 const {data,error}=await sb.rpc('admin_list_customers');
 if(error){host.innerHTML=`<tr><td colspan="6">Could not load customers: ${safe(error.message)}</td></tr>`;$('customersMessage').textContent='Run CUSTOMER-MANAGEMENT.sql in Supabase SQL Editor, then refresh this section.';return}
 cachedCustomers=data||[];renderCustomers();
 $('customersMessage').textContent=`Loaded ${cachedCustomers.length} customer account(s).`;
}
async function changeCustomerStatus(id,enabled,editingReason=false){
 const customer=cachedCustomers.find(c=>c.customer_id===id);if(!customer)return;
 let reason=null;
 if(!enabled){
  const promptText=editingReason?'Edit the reason shown to this customer:':'Enter the reason this account is being disabled. The customer will see this exact text when signing in:';
  reason=window.prompt(promptText,editingReason?(customer.disable_reason||''):'');
  if(reason===null)return;
  reason=reason.trim();
  if(reason.length<3){alert('Please enter a clear reason (at least 3 characters).');return}
 }else if(!window.confirm(`Enable ${customer.full_name||customer.email||'this customer'} account?`))return;
 $('customersMessage').textContent=enabled?'Enabling account…':'Saving account restriction…';
 const {error}=await sb.rpc('admin_set_customer_status',{p_customer_id:id,p_is_enabled:enabled,p_disable_reason:reason});
 if(error){$('customersMessage').textContent='Could not update account: '+error.message;return}
 $('customersMessage').textContent=enabled?'Customer account enabled.':'Customer account disabled and reason saved.';
 await loadCustomers();
}
$('refreshCustomers')?.addEventListener('click',loadCustomers);
$('customerSearch')?.addEventListener('input',renderCustomers);
$('customerStatusFilter')?.addEventListener('change',renderCustomers);

// SALES ANALYTICS — calculated from live orders and product inventory
function renderAnalytics(){
 const days=Number($('analyticsRange')?.value||30),now=new Date(),start=new Date(now);start.setHours(0,0,0,0);start.setDate(start.getDate()-days+1);
 const periodOrders=cachedOrders.filter(o=>o.status!=='cancelled'&&new Date(o.created_at)>=start&&new Date(o.created_at)<=now);
 const revenue=periodOrders.reduce((sum,o)=>sum+Number(o.total||0),0);
 $('analyticsRevenue').textContent=money(revenue);$('analyticsOrders').textContent=String(periodOrders.length);$('analyticsAverage').textContent=money(periodOrders.length?revenue/periodOrders.length:0);
 const deliveredRevenue=periodOrders.filter(o=>o.status==='delivered').reduce((sum,o)=>sum+Number(o.total||0),0);
 const openValue=periodOrders.filter(o=>['pending','confirmed','processing','shipped'].includes(o.status)).reduce((sum,o)=>sum+Number(o.total||0),0);
 const unitsSold=periodOrders.reduce((sum,o)=>sum+(o.order_items||[]).reduce((n,i)=>n+Number(i.quantity||0),0),0);
 const customerOrders={};periodOrders.forEach(o=>{const phone=String(o.customer_phone||'').replace(/\D/g,'');if(phone)customerOrders[phone]=(customerOrders[phone]||0)+1;});
 const repeatCustomers=Object.values(customerOrders).filter(count=>count>1).length;
 $('analyticsDeliveredRevenue').textContent=money(deliveredRevenue);$('analyticsOpenValue').textContent=money(openValue);$('analyticsUnitsSold').textContent=String(unitsSold);$('analyticsRepeatCustomers').textContent=String(repeatCustomers);
 const counts={};orderStatuses.forEach(s=>counts[s]=cachedOrders.filter(o=>o.status===s).length);
 $('analyticsStatuses').innerHTML=orderStatuses.map(s=>`<span>${statusLabels[s]}: <b>${counts[s]}</b></span>`).join('');
 const buckets=[];for(let i=days-1;i>=0;i--){const d=new Date(now);d.setHours(0,0,0,0);d.setDate(d.getDate()-i);buckets.push({date:d,label:days===7?d.toLocaleDateString('en',{weekday:'short'}):d.toLocaleDateString('en',{day:'numeric',month:'short'}),value:0})}
 periodOrders.forEach(o=>{const d=new Date(o.created_at);d.setHours(0,0,0,0);const b=buckets.find(x=>x.date.getTime()===d.getTime());if(b)b.value+=Number(o.total||0)});
 const max=Math.max(...buckets.map(b=>b.value),1);$('analyticsChartCaption').textContent=`Daily order value · ${days} days`;
 $('analyticsChart').innerHTML=buckets.map(b=>`<div class="analytics-bar-col"><span class="analytics-bar-value">${b.value?Math.round(b.value).toLocaleString('en-BD'):''}</span><div class="analytics-bar" title="${dateLabel(b.date)} · ${money(b.value)}" style="height:${Math.max(2,b.value/max*72)}%"></div><span class="analytics-bar-label">${safe(b.label)}</span></div>`).join('');
 const best={};periodOrders.forEach(o=>(o.order_items||[]).forEach(i=>{const name=i.product_name||'Unknown product';best[name]=(best[name]||0)+Number(i.quantity||0)}));
 const bestRows=Object.entries(best).sort((a,b)=>b[1]-a[1]).slice(0,6),bestMax=Math.max(...bestRows.map(x=>x[1]),1);
 $('analyticsBestSellers').innerHTML=bestRows.map(([name,qty])=>`<div><div class="analytics-list-row"><span>${safe(name)}</span><b>${qty} sold</b></div><div class="analytics-track"><span style="width:${qty/bestMax*100}%"></span></div></div>`).join('')||'<p class="helper">No sales data yet.</p>';
 $('analyticsOrderSummary').innerHTML=`<table class="analytics-table"><tbody>${orderStatuses.map(s=>`<tr><td>${statusLabels[s]}</td><td>${counts[s]}</td></tr>`).join('')}<tr><td><b>Total orders</b></td><td>${cachedOrders.length}</td></tr></tbody></table>`;
 $('analyticsMessage').textContent=`Based on ${cachedOrders.length} orders currently available to your admin account.`;
 window.ORAdminPremium?.render(cachedOrders,days);
}
let inventoryConfig={enabled:true,threshold:5};let inventoryCache=[];
async function readInventoryConfig(){const {data,error}=await sb.from('store_settings').select('value').eq('key','inventory_settings').maybeSingle();if(error)throw error;try{const v=JSON.parse(data?.value||'{}');inventoryConfig={enabled:v.enabled!==false,threshold:Math.max(0,Math.min(9999,Number(v.threshold??5)||0))}}catch{inventoryConfig={enabled:true,threshold:5}}}
async function loadInventory(){const host=$('inventoryRows');if(!host)return;try{await readInventoryConfig();$('inventoryAlertsEnabled').checked=inventoryConfig.enabled;$('inventoryThreshold').value=String(inventoryConfig.threshold);const {data:products,error}=await sb.from('products').select('id,name,sku,stock,is_active').order('stock',{ascending:true}).limit(500);if(error)throw error;const active=(products||[]).filter(p=>p.is_active!==false);const ids=active.map(p=>p.id);let variants=[];if(ids.length){const {data:vdata,error:ve}=await sb.from('product_variants').select('product_id,size,color,stock').in('product_id',ids);if(ve)throw ve;variants=vdata||[]}const byProduct={};variants.forEach(v=>(byProduct[v.product_id]??=[]).push(v));inventoryCache=active.map(p=>{const vs=byProduct[p.id]||[];const variantTotal=vs.length?vs.reduce((n,v)=>n+Math.max(0,Number(v.stock)||0),0):null;const total=variantTotal===null?Math.max(0,Number(p.stock)||0):variantTotal;return {...p,variants:vs,total}});const low=inventoryCache.filter(p=>p.total>0&&p.total<=inventoryConfig.threshold),out=inventoryCache.filter(p=>p.total<=0);$('inventoryActiveCount').textContent=String(active.length);$('inventoryLowCount').textContent=String(low.length);$('inventoryOutCount').textContent=String(out.length);const rows=inventoryCache.filter(p=>p.total<=inventoryConfig.threshold).sort((a,b)=>a.total-b.total);host.innerHTML=rows.map(p=>{const variantText=p.variants.length?p.variants.map(v=>`${safe(v.size||'One Size')} / ${safe(v.color||'Default')}: ${Number(v.stock)||0}`).join('<br>'):'—';const status=p.total<=0?'<span class="pill" style="background:#fde9e7;color:#a12820">OUT OF STOCK</span>':'<span class="pill" style="background:#fff3d6;color:#805500">LOW STOCK</span>';return `<tr><td><strong>${safe(p.name)}</strong></td><td>${safe(p.sku||'—')}</td><td><strong>${p.total}</strong></td><td>${variantText}</td><td>${status}</td></tr>`}).join('')||'<tr><td colspan="5">No low-stock products. Inventory looks healthy.</td></tr>';$('inventoryMessage').textContent=`Loaded ${active.length} active products. Variant totals are used where variants exist.`;await loadAnalyticsInventory();}catch(e){host.innerHTML=`<tr><td colspan="5">Could not load inventory: ${safe(e.message||e)}</td></tr>`;$('inventoryMessage').textContent='Inventory could not be loaded.'}}
$('refreshInventory')?.addEventListener('click',loadInventory);
$('saveInventorySettings')?.addEventListener('click',async()=>{const b=$('saveInventorySettings'),m=$('inventoryMessage'),threshold=Number($('inventoryThreshold').value);if(!Number.isInteger(threshold)||threshold<0||threshold>9999){m.textContent='Enter a whole number between 0 and 9999.';return}b.disabled=true;m.textContent='Saving…';try{const cfg={enabled:$('inventoryAlertsEnabled').checked,threshold,updatedAt:new Date().toISOString()};const {error}=await sb.from('store_settings').upsert({key:'inventory_settings',value:JSON.stringify(cfg)},{onConflict:'key'});if(error)throw error;inventoryConfig=cfg;m.textContent='Inventory settings saved.';await loadInventory()}catch(e){m.textContent='Save failed: '+(e.message||e)}finally{b.disabled=false}});
async function loadAnalyticsInventory(){const host=$('analyticsLowStock');if(!host)return;let rows=inventoryCache;if(!rows.length){const {data,error}=await sb.from('products').select('id,name,stock,is_active').order('stock',{ascending:true}).limit(500);if(error){host.innerHTML=`<p class="helper">Could not load inventory: ${safe(error.message)}</p>`;return}rows=(data||[]).filter(p=>p.is_active!==false).map(p=>({...p,total:Math.max(0,Number(p.stock)||0)}))}const threshold=inventoryConfig.threshold??5;const low=rows.filter(p=>p.total>0&&p.total<=threshold),out=rows.filter(p=>p.total<=0);const stat=document.querySelectorAll('#overview .stat-card')[3];if(stat){stat.querySelector('strong').textContent=String(low.length+out.length);stat.querySelector('small').textContent=`${threshold} or fewer units`}$('overviewLowStockCaption').textContent=`${threshold} or fewer units`;$('analyticsLowStockCaption').textContent=`Products at or below ${threshold} units`;host.innerHTML=[...out,...low].map(p=>`<div class="analytics-list-row" style="padding:8px 0;border-bottom:1px solid #eee7e1"><span>${safe(p.name)}</span><b>${p.total<=0?'OUT OF STOCK':Number(p.total)+' left'}</b></div>`).join('')||'<p class="helper">No low-stock products. Inventory looks healthy.</p>'}
$('analyticsRange')?.addEventListener('change',renderAnalytics);
$('refreshAnalytics')?.addEventListener('click',async()=>{await loadOrders();await loadAnalyticsInventory();renderAnalytics()});

async function loadLoyaltyOverview(){
 const host=$('loyaltyAdminRows');if(!host)return;
 $('loyaltyAdminMessage').textContent='Loading loyalty data…';
 const {data,error}=await sb.rpc('admin_get_loyalty_overview');
 if(error){host.innerHTML=`<tr><td colspan="4">${safe(error.message)} — run LOYALTY-REVIEWS-UPGRADE.sql.</td></tr>`;$('loyaltyAdminMessage').textContent='Loyalty data is not available yet.';return;}
 const d=(Array.isArray(data)?data[0]:data)||{};
 $('loyaltyAdminMembers').textContent=String(d.members||0);$('loyaltyAdminPoints').textContent=Number(d.points_outstanding||0).toLocaleString('en-BD');
 const rows=Array.isArray(d.recent)?d.recent:[];
 host.innerHTML=rows.map(x=>`<tr><td>${safe(x.customer_name||'Customer')}</td><td>${safe(x.description||x.transaction_type)}</td><td><b class="${Number(x.points_change)<0?'loyalty-negative':'loyalty-positive'}">${Number(x.points_change)>0?'+':''}${Number(x.points_change)}</b></td><td>${dateLabel(x.created_at)}</td></tr>`).join('')||'<tr><td colspan="4">No loyalty activity yet. Points are added after delivery.</td></tr>';
 $('loyaltyAdminMessage').textContent='Showing the latest '+rows.length+' loyalty transactions.';
}
$('refreshLoyaltyAdmin')?.addEventListener('click',loadLoyaltyOverview);



// WEBSITE VISITOR ANALYTICS — shared by GitHub Pages and Blogger.
async function loadVisitorStats(){
 const message=$('visitorStatsMessage');
 if(message)message.textContent='Loading visitor statistics…';
 const {data,error}=await sb.rpc('get_site_visitor_stats');
 if(error){
  if(message)message.textContent='Visitor stats unavailable. Run VISITOR-COUNTER-SETUP.sql in Supabase first. ('+error.message+')';
  return;
 }
 const set=(id,value)=>{const el=$(id);if(el)el.textContent=Number(value||0).toLocaleString('en-BD')};
 set('visitorToday',data.today);set('visitorYesterday',data.yesterday);
 set('visitorMonth',data.month);set('visitorLast7',data.last7);set('visitorLast30',data.last30);
 set('visitorTodayGithub',data.today_github);set('visitorTodayBlogger',data.today_blogger);
 set('visitorMonthGithub',data.month_github);set('visitorMonthBlogger',data.month_blogger);
 // Keep legacy site rows and include the main Netlify storefront in the same analytics cards.
 function addNetlifyRow(anchor,id,value){
  const existing=$(id);if(existing){set(id,value);return;}
  const base=$(anchor)?.closest('.analytics-list-row');if(!base)return;
  const row=document.createElement('div');row.className='analytics-list-row';
  const label=document.createElement('span');label.textContent='Netlify Store';
  const count=document.createElement('b');count.id=id;
  row.append(label,count);base.parentElement.prepend(row);set(id,value);
 }
 addNetlifyRow('visitorTodayGithub','visitorTodayNetlify',data.today_netlify);
 addNetlifyRow('visitorMonthGithub','visitorMonthNetlify',data.month_netlify);

 const chart=$('visitorDailyChart');
 if(chart){
  const rows=Array.isArray(data.daily)?data.daily:[];
  const max=Math.max(1,...rows.map(x=>Number(x.visitors||0)));
  chart.innerHTML=rows.map(x=>{
   const day=new Date(x.date+'T12:00:00').toLocaleDateString('en',{weekday:'short'});
   const value=Number(x.visitors||0);
   return `<div class="analytics-bar-col"><span class="analytics-bar-value">${value||''}</span><div class="analytics-bar" title="${x.date}: ${value} visitors" style="height:${Math.max(2,value/max*72)}%"></div><span class="analytics-bar-label">${day}</span></div>`;
  }).join('');
 }
 if(message)message.textContent='Updated just now · Netlify + GitHub + Blogger · Visitor dates use Bangladesh time.';
}
$('refreshVisitorStats')?.addEventListener('click',loadVisitorStats);


// LIVE PURCHASE NOTIFICATIONS — shared settings for GitHub Pages and Blogger.
async function loadPurchaseNotificationSettings(){
 const message=$('purchaseNotificationsMessage');
 try{
  const {data,error}=await sb.from('store_settings').select('value').eq('key','purchase_notifications').maybeSingle();
  if(error)throw error;
  let cfg={};try{cfg=JSON.parse(data?.value||'{}')}catch(e){}
  $('purchaseNotificationsEnabled').checked=cfg.enabled!==false;
  $('purchaseNotificationsLanguage').value=cfg.language==='en'?'en':'bn';
  $('purchaseNotificationsInterval').value=String([5,7,10,15].includes(Number(cfg.intervalSeconds))?Number(cfg.intervalSeconds):7);
  if(message)message.textContent='Settings loaded · applies to GitHub + Blogger.';
 }catch(e){if(message)message.textContent='Could not load settings: '+e.message;}
}
$('savePurchaseNotifications')?.addEventListener('click',async()=>{
 const button=$('savePurchaseNotifications'),message=$('purchaseNotificationsMessage');button.disabled=true;message.textContent='Saving…';
 const cfg={enabled:$('purchaseNotificationsEnabled').checked,language:$('purchaseNotificationsLanguage').value==='en'?'en':'bn',intervalSeconds:Number($('purchaseNotificationsInterval').value)||7};
 try{const {error}=await sb.from('store_settings').upsert({key:'purchase_notifications',value:JSON.stringify(cfg)},{onConflict:'key'});if(error)throw error;message.textContent='Saved successfully · both storefronts updated.';}
 catch(e){message.textContent='Could not save: '+e.message;}
 finally{button.disabled=false;}
});

// GLOBAL WEBSITE BRANDING — name, square logo text and optional uploaded logo image.
let currentSiteBranding={name:'Outfit Reload 3.0',logoText:'OR',logoUrl:''};
function renderAdminLogoPreview(){
 const box=$('siteLogoPreview');if(!box)return;
 const url=currentSiteBranding.logoUrl;
 if(url){box.innerHTML=`<img src="${url}" alt="Logo preview" style="width:100%;height:100%;object-fit:contain;padding:5px">`;}
 else box.textContent=$('siteLogoText')?.value.trim()||'OR';
}
async function loadSiteBranding(){
 const message=$('siteBrandingMessage');
 try{
  const {data,error}=await sb.from('store_settings').select('value').eq('key','site_branding').maybeSingle();
  if(error)throw error;
  let cfg={};try{cfg=JSON.parse(data?.value||'{}')}catch(e){}
  currentSiteBranding={name:String(cfg.name||'Outfit Reload 3.0'),logoText:String(cfg.logoText||'OR'),logoUrl:String(cfg.logoUrl||'')};
  $('siteBrandName').value=currentSiteBranding.name;
  $('siteLogoText').value=currentSiteBranding.logoText;
  renderAdminLogoPreview();
  if(message)message.textContent='Current website branding loaded.';
 }catch(e){if(message)message.textContent='Could not load website branding: '+(e.message||e);}
}
$('siteLogoText')?.addEventListener('input',()=>{if(!currentSiteBranding.logoUrl)renderAdminLogoPreview()});
$('siteLogoFile')?.addEventListener('change',()=>{
 const file=$('siteLogoFile').files?.[0];if(!file)return;
 if(file.size>2*1024*1024){$('siteBrandingMessage').textContent='Logo image must be 2 MB or smaller.';$('siteLogoFile').value='';return;}
 if(!/^image\/(png|jpeg|webp|svg\+xml)$/.test(file.type)){ $('siteBrandingMessage').textContent='Use PNG, JPG, WEBP or SVG image.';$('siteLogoFile').value='';return; }
 const previewUrl=URL.createObjectURL(file);$('siteLogoPreview').innerHTML=`<img src="${previewUrl}" alt="New logo preview" style="width:100%;height:100%;object-fit:contain;padding:5px">`;
});
$('removeSiteLogo')?.addEventListener('click',()=>{currentSiteBranding.logoUrl='';$('siteLogoFile').value='';renderAdminLogoPreview();$('siteBrandingMessage').textContent='Image removed from the preview. Save branding to apply.';});
function requestBrandSecurityCode(){
 return new Promise(resolve=>{
  const overlay=document.createElement('div');overlay.style.cssText='position:fixed;inset:0;z-index:99999;background:rgba(15,12,10,.72);display:grid;place-items:center;padding:20px';
  overlay.innerHTML=`<form style="width:min(420px,100%);background:#fff;padding:24px;border-radius:16px;box-shadow:0 20px 70px #0005;color:#292929"><h2 style="margin:0 0 8px;font-size:21px">Brand Security Verification</h2><p style="margin:0 0 16px;color:#6b625b;font-size:14px">নাম বা লোগো পরিবর্তন করতে Secret Code দিন।</p><input type="password" autocomplete="current-password" required maxlength="128" placeholder="Enter secret code" style="box-sizing:border-box;width:100%;padding:14px;border:1px solid #cfc7bf;border-radius:9px;font-size:16px;margin-bottom:16px"><div style="display:flex;gap:10px;justify-content:flex-end"><button type="button" data-cancel style="padding:11px 16px;border:1px solid #bbb;border-radius:8px;background:#fff">CANCEL</button><button type="submit" style="padding:11px 18px;border:0;border-radius:8px;background:#292929;color:white;font-weight:700">VERIFY & SAVE</button></div><p data-error style="color:#b42318;font-size:13px;margin:12px 0 0;display:none"></p></form>`;
  document.body.appendChild(overlay);const form=overlay.querySelector('form'),input=form.querySelector('input');input.focus();
  const finish=value=>{overlay.remove();resolve(value)};
  overlay.addEventListener('click',e=>{if(e.target===overlay)finish(null)});
  form.querySelector('[data-cancel]').addEventListener('click',()=>finish(null));
  form.addEventListener('submit',e=>{e.preventDefault();const code=input.value.trim();if(!code){input.focus();return}finish(code)});
 });
}
$('saveSiteBranding')?.addEventListener('click',async()=>{
 const button=$('saveSiteBranding'),message=$('siteBrandingMessage');
 const name=$('siteBrandName').value.trim(),logoText=$('siteLogoText').value.trim()||'OR',file=$('siteLogoFile').files?.[0];
 if(!name){message.textContent='Enter a website name first.';$('siteBrandName').focus();return;}
 if(name.length>60){message.textContent='Website name must be 60 characters or fewer.';return;}
 if(logoText.length>6){message.textContent='Logo text must be 6 characters or fewer.';return;}
 const secretCode=await requestBrandSecurityCode();if(!secretCode)return;
 button.disabled=true;button.textContent='VERIFYING…';message.textContent='Checking brand security code…';
 let saveStage='Preparing branding';
 try{
  let logoUrl=currentSiteBranding.logoUrl;
  if(file){
   saveStage='Admin session verification';
   const {data:{session},error:sessionError}=await sb.auth.getSession();
   if(sessionError)throw new Error('Could not verify admin session: '+sessionError.message);
   if(!session?.user?.id)throw new Error('Admin session expired. Sign in to Admin Panel again.');
   const {data:admin,error:adminError}=await sb.from('admin_users').select('user_id').eq('user_id',session.user.id).maybeSingle();
   if(adminError||!admin)throw new Error('Signed-in account is not confirmed as an admin. Please sign in again.');
   saveStage='Logo image upload';
   const ext=(file.name.split('.').pop()||'png').toLowerCase().replace(/[^a-z0-9]/g,'');
   const path=`branding/site-logo-${Date.now()}.${ext}`;
   const {error:uploadError}=await sb.storage.from('product-images').upload(path,file,{upsert:false,contentType:file.type||'image/png',cacheControl:'3600'});
   if(uploadError)throw uploadError;
   logoUrl=sb.storage.from('product-images').getPublicUrl(path).data.publicUrl;
  }
  const cfg={name,logoText,logoUrl,updatedAt:new Date().toISOString()};
  saveStage='Secure branding RPC';
  const {data:verified,error}=await sb.rpc('save_site_branding_secure',{p_name:name,p_logo_text:logoText,p_logo_url:logoUrl,p_secret_code:secretCode});
  if(error)throw error;
  if(verified!==true)throw new Error('ভুল Secret Code অথবা সাময়িকভাবে Lock হয়েছে। আবার চেষ্টা করো।');
  currentSiteBranding=cfg;
  if(window.applySiteBranding)window.applySiteBranding(name,cfg);
  $('siteLogoFile').value='';renderAdminLogoPreview();
  message.textContent='Verified and saved! Header and footer branding updated.';
 }catch(e){
  const details=[e?.message||String(e),e?.code?`Code: ${e.code}`:'',e?.details?`Details: ${e.details}`:'',e?.hint?`Hint: ${e.hint}`:''].filter(Boolean).join(' | ');
  message.textContent=`Save failed during ${saveStage}: ${details}`;
  console.error('Site branding save failed', {stage:saveStage,error:e});
 }
 finally{button.disabled=false;button.textContent='SAVE BRANDING';}
});
loadSiteBranding();



// GitHub-only Firebase Cloud Messaging admin controls.
async function callPushFunction(body){
 const {data,error}=await sb.functions.invoke('firebase-push',{body});
 if(error)throw error;
 if(data?.error||data?.success===false)throw new Error(data.error||'Firebase push request failed');
 return data||{};
}
async function loadPushSettings(){
 const message=$('pushSettingsMessage');if(!message)return;
 try{const {data,error}=await sb.from('store_settings').select('value').eq('key','push_notifications_enabled').maybeSingle();if(error)throw error;$('pushNotificationsEnabled').checked=data?.value!=='false';message.textContent=$('pushNotificationsEnabled').checked?'Firebase Push is ON for GitHub Pages.':'Firebase Push is OFF for GitHub Pages.';}
 catch(e){message.textContent='Could not load Push settings: '+(e.message||e);}
}
$('savePushSettings')?.addEventListener('click',async()=>{
 const button=$('savePushSettings'),message=$('pushSettingsMessage'),enabled=$('pushNotificationsEnabled').checked;button.disabled=true;button.textContent='SAVING…';
 try{const {error}=await sb.from('store_settings').upsert({key:'push_notifications_enabled',value:String(enabled)},{onConflict:'key'});if(error)throw error;message.textContent=enabled?'Firebase Push enabled on GitHub Pages.':'Firebase Push disabled on GitHub Pages.';}
 catch(e){message.textContent='Save failed: '+(e.message||e);}finally{button.disabled=false;button.textContent='SAVE PUSH SETTINGS';}
});
async function loadPushStatus(){const message=$('pushAdminMessage');if(!message)return;try{$('pushServiceStatus').textContent='Ready';$('pushSubscriberCount').textContent='—';message.textContent='Firebase sender connected. Subscriber count is not exposed yet.';}catch(e){$('pushServiceStatus').textContent='Not connected';message.textContent=e.message||String(e);}}
$('refreshPushStatus')?.addEventListener('click',loadPushStatus);
$('sendPushNotification')?.addEventListener('click',async()=>{
 const button=$('sendPushNotification'),message=$('pushAdminMessage'),title=$('pushTitle').value.trim(),body=$('pushBody').value.trim(),url=$('pushUrl').value.trim()||'./';
 if(!$('pushNotificationsEnabled')?.checked){message.textContent='Push Notifications are OFF. Turn them ON and save settings first.';return;}if(!title||!body){message.textContent='Enter both a title and message first.';return;}
 button.disabled=true;button.textContent='SENDING…';message.textContent='Sending Firebase notification…';
 try{const data=await callPushFunction({action:'send',title,body,url});message.textContent=`Sent: ${data.sent||0} · Failed: ${data.failed||0}`;}
 catch(e){message.textContent='Could not send: '+(e.message||e);}finally{button.disabled=false;button.textContent='SEND TO SUBSCRIBERS';}
});


// Subscriber email marketing controls. Campaign delivery is handled by a separate protected Edge Function.
async function loadEmailMarketingSettings(){
 const msg=$('emailMarketingMessage');if(!msg)return;
 try{const keys=['email_marketing_enabled','email_new_product_enabled','email_offer_enabled'];const {data,error}=await sb.from('store_settings').select('key,value').in('key',keys);if(error)throw error;const v=Object.fromEntries((data||[]).map(x=>[x.key,x.value]));$('emailMarketingEnabled').checked=v.email_marketing_enabled==='true';$('emailNewProductEnabled').checked=v.email_new_product_enabled==='true';$('emailOfferEnabled').checked=v.email_offer_enabled==='true';msg.textContent='Settings loaded.'}catch(e){msg.textContent='Could not load email settings: '+(e.message||e)}
}
$('saveEmailMarketingSettings')?.addEventListener('click',async()=>{const b=$('saveEmailMarketingSettings'),m=$('emailMarketingMessage');b.disabled=true;b.textContent='SAVING…';try{const rows=[{key:'email_marketing_enabled',value:String($('emailMarketingEnabled').checked)},{key:'email_new_product_enabled',value:String($('emailNewProductEnabled').checked)},{key:'email_offer_enabled',value:String($('emailOfferEnabled').checked)}];const {error}=await sb.from('store_settings').upsert(rows,{onConflict:'key'});if(error)throw error;m.textContent='Email settings saved.'}catch(e){m.textContent='Save failed: '+(e.message||e)}finally{b.disabled=false;b.textContent='SAVE EMAIL SETTINGS'}});
$('sendEmailOffer')?.addEventListener('click',async()=>{const b=$('sendEmailOffer'),m=$('emailMarketingMessage'),subject=$('emailOfferSubject').value.trim(),message=$('emailOfferMessage').value.trim(),link=$('emailOfferLink').value.trim();if(!$('emailMarketingEnabled').checked||!$('emailOfferEnabled').checked){m.textContent='Enable email marketing and offer campaigns first.';return}if(!subject||!message){m.textContent='Enter an offer subject and message first.';return}if(!confirm('Send this offer email to all subscribed customers?'))return;b.disabled=true;b.textContent='SENDING…';try{const {data:{session}}=await sb.auth.getSession();const r=await fetch(`${window.SUPABASE_URL}/functions/v1/send-marketing-email`,{method:'POST',headers:{'Content-Type':'application/json','Authorization':`Bearer ${session.access_token}`,'apikey':window.SUPABASE_ANON_KEY},body:JSON.stringify({type:'offer',subject,message,link,campaign_id:crypto.randomUUID()})});const out=await r.json();if(!r.ok)throw new Error(out.error||'Campaign failed');m.textContent=`Offer campaign completed. Sent: ${out.sent||0}; failed: ${out.failed||0}.`}catch(e){m.textContent='Campaign failed: '+(e.message||e)}finally{b.disabled=false;b.textContent='SEND OFFER EMAIL'}});


// Owner-only staff account and granular permission management.
const STAFF_PERMISSIONS=[
 ['view_orders','View orders'],['update_orders','Update order status'],['verify_payments','Verify payments'],
 ['manage_products','Manage products'],['view_customers','View customers'],['manage_customers','Manage customer accounts'],
 ['manage_coupons','Manage coupons'],['manage_reviews','Manage reviews'],['manage_bulk_sale','Manage bulk discounts'],
 ['view_analytics','View analytics'],['view_loyalty','View loyalty'],['manage_inventory','Manage inventory'],
 ['manage_homepage','Manage homepage'],['manage_website_content','Manage website content'],['send_marketing_email','Send marketing emails']
];
function staffPermissionMarkup(userId,permissions={}){return STAFF_PERMISSIONS.map(([key,label])=>`<label style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:500"><input type="checkbox" data-staff-perm="${key}" ${permissions?.[key]===true?'checked':''} style="width:auto">${label}</label>`).join('')}
async function loadStaffAccounts(){
 const host=$('staffList'),message=$('staffMessage');if(!host||currentAdminRole!=='owner')return;
 host.innerHTML='<p class="helper">Loading staff…</p>';
 try{const {data,error}=await sb.rpc('admin_staff_list');if(error)throw error;const rows=Array.isArray(data)?data:[];
 host.innerHTML=rows.filter(x=>!x.role||x.role==='staff').map(x=>`<article class="cms-page-group" data-staff-id="${safe(x.user_id)}"><div style="display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap"><div style="min-width:0;flex:1"><button type="button" class="staff-email-toggle" data-staff-toggle aria-expanded="false">${safe(x.email||'Staff account')} <span aria-hidden="true">▾</span></button><p class="helper" style="margin:4px 0">${x.is_active===false?'<span class="customer-status disabled">DISABLED</span>':'<span class="customer-status">ACTIVE</span>'}</p></div><button type="button" class="btn btn-light" data-staff-active="${safe(x.user_id)}" data-active="${x.is_active===false?'false':'true'}">${x.is_active===false?'ENABLE ACCESS':'DISABLE ACCESS'}</button></div><div data-staff-permissions-panel hidden><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:9px;margin:14px 0">${staffPermissionMarkup(x.user_id,x.permissions||{})}</div><button type="button" class="btn btn-dark" data-staff-save="${safe(x.user_id)}">SAVE PERMISSIONS</button><p class="helper" data-staff-status></p></div></article>`).join('')||'<p class="helper">No staff accounts added yet.</p>';
 host.querySelectorAll('[data-staff-toggle]').forEach(toggle=>toggle.addEventListener('click',()=>{const panel=toggle.closest('[data-staff-id]').querySelector('[data-staff-permissions-panel]');const open=panel.hidden;panel.hidden=!open;toggle.setAttribute('aria-expanded',String(open));toggle.querySelector('span').textContent=open?'▴':'▾'}));
 host.querySelectorAll('[data-staff-save]').forEach(button=>button.addEventListener('click',async()=>{const card=button.closest('[data-staff-id]'),permissions={};card.querySelectorAll('[data-staff-perm]').forEach(c=>permissions[c.dataset.staffPerm]=c.checked);if(permissions.update_orders||permissions.verify_payments)permissions.view_orders=true;const status=card.querySelector('[data-staff-status]');button.disabled=true;status.textContent='Saving permissions…';try{const {error}=await sb.rpc('admin_staff_update',{p_user_id:button.dataset.staffSave,p_permissions:permissions});if(error)throw error;status.textContent='Permissions saved successfully.'}catch(e){status.textContent='Save failed: '+(e.message||e)}finally{button.disabled=false}}));
 host.querySelectorAll('[data-staff-active]').forEach(button=>button.addEventListener('click',async()=>{const active=button.dataset.active!=='true';if(!confirm(active?'Enable this staff account?':'Disable this staff account?'))return;button.disabled=true;try{const {error}=await sb.rpc('admin_staff_set_active',{p_user_id:button.dataset.staffActive,p_is_active:active});if(error)throw error;await loadStaffAccounts()}catch(e){message.textContent='Could not change staff access: '+(e.message||e);button.disabled=false}}));
 }catch(e){host.innerHTML=`<p class="helper">Could not load staff: ${safe(e.message||e)}</p>`;if(message)message.textContent='Check that Staff Permissions SQL setup is deployed.'}
}
const AI_PERMISSION_GROUPS=[
 ['READ ACCESS','view_store_overview','view_orders','view_products','view_customers','view_staff'],
 ['STORE ACTIONS','change_order_status','add_products','change_product_stock','change_product_price','change_product_visibility','manage_customer_access','manage_staff_permissions','manage_bulk_discount','manage_store_settings']
];
const AI_PERMISSION_LABELS={view_store_overview:'View store overview',view_orders:'View orders',change_order_status:'Change order status',view_products:'View products',add_products:'Add new products',change_product_stock:'Change product stock',change_product_price:'Change product prices',change_product_visibility:'Change product visibility',view_customers:'View customers',manage_customer_access:'Manage customer access',view_staff:'View staff',manage_staff_permissions:'Manage staff permissions',manage_bulk_discount:'Manage bulk discounts',manage_store_settings:'Manage store settings'};
let currentAiPermissions={};
async function loadAiPermissions(){
 const host=$('aiPermissionGroups'),message=$('aiPermissionsMessage');if(!host||currentAdminRole!=='owner')return;
 host.innerHTML='<p class="helper">Loading AI permissions…</p>';message.textContent='';
 try{const raw=await readStoreSetting('ai_permissions');let saved={};if(raw){try{saved=typeof raw==='string'?JSON.parse(raw):raw}catch{saved={}}}currentAiPermissions=saved&&typeof saved==='object'&&!Array.isArray(saved)?{...saved}:{};Object.keys(AI_PERMISSION_LABELS).forEach(key=>currentAiPermissions[key]=typeof currentAiPermissions[key]==='boolean'?currentAiPermissions[key]:true);
 host.innerHTML=AI_PERMISSION_GROUPS.map(([heading,...keys])=>`<div class="ai-permission-group"><h3>${heading}</h3>${keys.map(key=>`<label class="ai-permission-item"><span><strong>${AI_PERMISSION_LABELS[key]}</strong><small>${key}</small></span><input type="checkbox" data-ai-permission="${key}" ${currentAiPermissions[key]?'checked':''}></label>`).join('')}</div>`).join('');message.textContent='Current AI access loaded.';
 }catch(e){host.innerHTML='<p class="helper">Could not load AI permissions.</p>';message.textContent='Load failed: '+(e.message||e)}
}
$('refreshAiPermissions')?.addEventListener('click',loadAiPermissions);
$('saveAiPermissions')?.addEventListener('click',async()=>{const button=$('saveAiPermissions'),message=$('aiPermissionsMessage');if(currentAdminRole!=='owner'){message.textContent='Only the owner can change AI permissions.';return}const next={...currentAiPermissions};document.querySelectorAll('[data-ai-permission]').forEach(input=>next[input.dataset.aiPermission]=input.checked);button.disabled=true;button.textContent='SAVING…';message.textContent='Saving permissions…';try{await writeStoreSetting('ai_permissions',next);currentAiPermissions=next;message.textContent='AI permissions saved. Disabled actions are blocked by the controller.'}catch(e){message.textContent='Save failed: '+(e.message||e)}finally{button.disabled=false;button.textContent='SAVE AI PERMISSIONS'}});
$('refreshStaff')?.addEventListener('click',loadStaffAccounts);
$('addStaff')?.addEventListener('click',async()=>{const button=$('addStaff'),message=$('staffMessage'),email=$('staffEmail').value.trim().toLowerCase();if(!email||!/^\S+@\S+\.\S+$/.test(email)){message.textContent='Enter a valid email address.';return}if(currentAdminRole!=='owner'){message.textContent='Only the owner can add staff.';return}button.disabled=true;button.textContent='ADDING…';message.textContent='Checking verified account and adding staff…';try{const {data,error}=await sb.rpc('admin_staff_add',{p_email:email,p_permissions:{}});if(error)throw error;message.textContent='Staff account added. Now choose permissions below.';$('staffEmail').value='';await loadStaffAccounts()}catch(e){message.textContent='Could not add staff: '+(e.message||e)}finally{button.disabled=false;button.textContent='ADD STAFF ACCOUNT'}});


// OUTFIT RELOAD AI ADMIN CONTROLLER
(()=>{
 const widget=$('adminAiWidget'),launcher=$('adminAiLauncher'),panel=$('adminAiPanel'),close=$('adminAiClose'),form=$('adminAiForm'),input=$('adminAiInput'),send=$('adminAiSend'),messages=$('adminAiMessages');
 if(!widget||!form)return;
 function addBubble(text,kind='bot'){const el=document.createElement('div');el.className='or-ai-bubble '+(kind==='user'?'or-ai-user':'or-ai-bot');el.textContent=String(text||'');messages.appendChild(el);messages.scrollTop=messages.scrollHeight;return el;}
 function addPending(action){const box=document.createElement('div');box.className='or-ai-confirm';const detail=document.createElement('div');detail.textContent='AI এই পরিবর্তনটি করতে চায়:\n'+(action.summary||action.name);box.appendChild(detail);const yes=document.createElement('button');yes.type='button';yes.className='yes';yes.textContent='হ্যাঁ, কাজটি করো';const no=document.createElement('button');no.type='button';no.className='no';no.textContent='না, বাতিল';box.append(yes,no);messages.appendChild(box);messages.scrollTop=messages.scrollHeight;yes.onclick=async()=>{yes.disabled=true;no.disabled=true;detail.textContent='কাজ চলছে…';try{const {data,error}=await sb.functions.invoke('admin-ai-controller',{body:{approved_action:{approval_token:action.approval_token}}});if(error)throw error;if(data?.error)throw new Error(data.error);detail.textContent='সম্পন্ন: '+JSON.stringify(data?.result||{});addBubble('কাজটি সম্পন্ন হয়েছে।');}catch(e){detail.textContent='কাজটি করা যায়নি: '+(e.message||e);} };no.onclick=()=>{box.remove();addBubble('ঠিক আছে, কাজটি বাতিল করা হয়েছে।');};}
 function addProductForm(formData){
  const categories=Array.isArray(formData.categories)?formData.categories:[];
  if(!categories.length){addBubble('পণ্যের Category পাওয়া যায়নি। আগে Product Editor-এ Category যোগ করো।');return}
  const box=document.createElement('form');box.className='or-ai-product-form';
  const sizes=['XS','S','M','L','XL','XXL','3XL','40','41','42','43','44','45','One Size'];
  const colors=['Black','White','Navy','Blue','Grey','Beige','Brown','Green','Red','Maroon','Olive','Cream'];
  const priceOptions=[500,800,1000,1200,1500,1800,2000,2500,3000,3500,4000,5000];
  const stockOptions=[0,1,5,10,20,30,50,100];
  const nameChoices={Shirts:['Oxford Shirt','Casual Shirt','Formal Shirt','Linen Shirt','Denim Shirt'],Pants:['Chino Pants','Cargo Pants','Formal Trousers','Joggers','Jeans'],Shoes:['Sneakers','Running Shoes','Loafers','Formal Shoes','Sandals'],Watches:['Analog Watch','Digital Watch','Chronograph Watch','Smart Watch'], 'T-Shirts':['Basic T-Shirt','Oversized T-Shirt','Polo T-Shirt','Graphic T-Shirt','Plain T-Shirt'],Jeans:['Slim Fit Jeans','Straight Fit Jeans','Relaxed Fit Jeans','Skinny Jeans'],Sunglasses:['Aviator Sunglasses','Square Sunglasses','Round Sunglasses'],Perfumes:['Eau de Parfum','Eau de Toilette','Fresh Perfume','Woody Perfume'],Sweatshirt:['Basic Sweatshirt','Oversized Sweatshirt','Hoodie','Zip-up Hoodie']};
  const nameSelectOptions=(category,preferred='')=>{const list=nameChoices[category]||[`New ${category} Product`];if(preferred&&!list.includes(preferred))list.unshift(preferred);return list.map(v=>`<option value="${safe(v)}" ${v===preferred?'selected':''}>${safe(v)}</option>`).join('')+'<option value="__custom__">নিজের নাম লিখব</option>'};
  box.innerHTML=`<div class="or-ai-form-title">নতুন পণ্য যোগ করো</div>
   <label>পণ্যের নাম<select name="name" required><option value="">আগে Category নির্বাচন করো</option></select></label><label class="or-ai-custom-value" hidden>নিজের পণ্যের নাম<input name="custom_name" maxlength="160" placeholder="পণ্যের নাম"></label>
   <label>Category<select name="category" required><option value="">Category নির্বাচন করো</option>${categories.map(c=>`<option value="${safe(c)}">${safe(c)}</option>`).join('')}</select></label>
   <div class="or-ai-form-grid"><label>Regular Price<select name="price" required><option value="">দাম নির্বাচন</option>${priceOptions.map(v=>`<option value="${v}">৳ ${v.toLocaleString('en-BD')}</option>`).join('')}<option value="custom">নিজে নির্ধারণ</option></select></label><label class="or-ai-custom-value" hidden>Custom price<input name="custom_price" type="number" min="1" step="1" inputmode="numeric" placeholder="৳"></label></div>
   <div class="or-ai-form-grid"><label>Stock<select name="stock" required>${stockOptions.map(v=>`<option value="${v}" ${v===10?'selected':''}>${v}</option>`).join('')}<option value="custom">নিজে নির্ধারণ</option></select></label><label class="or-ai-custom-value" hidden>Custom stock<input name="custom_stock" type="number" min="0" step="1" inputmode="numeric" placeholder="Quantity"></label></div>
   <label>Sale Price (ঐচ্ছিক)<select name="sale_price"><option value="">No Sale Price</option>${[300,400,500,600,700,800,900,1000,1200,1500,1800,2000,2500,3000,3500,4000].map(v=>`<option value="${v}">৳ ${v.toLocaleString('en-BD')}</option>`).join('')}<option value="custom">নিজে নির্ধারণ</option></select></label>
   <fieldset><legend>Sizes (একাধিক নির্বাচন করা যাবে)</legend><div class="or-ai-choice-grid">${sizes.map(v=>`<label><input type="checkbox" name="sizes" value="${v}"><span>${v}</span></label>`).join('')}</div></fieldset>
   <fieldset><legend>Colors (একাধিক নির্বাচন করা যাবে)</legend><div class="or-ai-choice-grid">${colors.map(v=>`<label><input type="checkbox" name="colors" value="${v}"><span>${v}</span></label>`).join('')}</div></fieldset>
   <label class="or-ai-custom-value" hidden>Custom sale price<input name="custom_sale_price" type="number" min="1" step="1" inputmode="numeric" placeholder="৳"></label>
   <button class="or-ai-product-submit" type="submit">নির্বাচন সম্পন্ন — Submit</button><p class="or-ai-form-hint">পণ্যের ছবি পরে Product Editor থেকে যোগ করতে পারবে।</p>`;
  messages.appendChild(box);messages.scrollTop=messages.scrollHeight;
  const nameSelect=box.querySelector('[name="name"]'),categorySelect=box.querySelector('[name="category"]');
  const updateNames=()=>{nameSelect.innerHTML=nameSelectOptions(categorySelect.value,formData.name||'');const custom=box.querySelector('[name="custom_name"]')?.closest('label');if(custom)custom.hidden=true};
  categorySelect.addEventListener('change',updateNames);if(categorySelect.value)updateNames();
  nameSelect.addEventListener('change',()=>{const custom=box.querySelector('[name="custom_name"]')?.closest('label');if(custom)custom.hidden=nameSelect.value!=='__custom__'});
  const price=box.querySelector('[name="price"]'),stock=box.querySelector('[name="stock"]'),sale=box.querySelector('[name="sale_price"]');
  const reveal=(select,name)=>{const field=box.querySelector(`[name="${name}"]`)?.closest('label');if(field)field.hidden=select.value!=='custom'};
  price.addEventListener('change',()=>reveal(price,'custom_price'));stock.addEventListener('change',()=>reveal(stock,'custom_stock'));sale.addEventListener('change',()=>reveal(sale,'custom_sale_price'));
  box.addEventListener('submit',async e=>{e.preventDefault();const btn=box.querySelector('button[type="submit"]');const fd=new FormData(box);const chosenPrice=fd.get('price')==='custom'?fd.get('custom_price'):fd.get('price');const chosenStock=fd.get('stock')==='custom'?fd.get('custom_stock'):fd.get('stock');const chosenSale=fd.get('sale_price')==='custom'?fd.get('custom_sale_price'):fd.get('sale_price');const selectedName=String(fd.get('name')||'');const values={name:(selectedName==='__custom__'?String(fd.get('custom_name')||''):selectedName).trim(),category:String(fd.get('category')||''),price:Number(chosenPrice),stock:Number(chosenStock),sale_price:chosenSale===''||chosenSale===null?null:Number(chosenSale),sizes:fd.getAll('sizes'),colors:fd.getAll('colors')};
   if(!values.name||!values.category||!Number.isFinite(values.price)||!Number.isInteger(values.stock)){addBubble('নাম, Category, সঠিক দাম ও Stock নির্বাচন করো।');return}if(values.sale_price!==null&&(!Number.isFinite(values.sale_price)||values.sale_price<=0||values.sale_price>=values.price)){addBubble('Sale Price অবশ্যই Regular Price-এর চেয়ে কম হতে হবে।');return}
   btn.disabled=true;btn.textContent='পণ্য যোগ হচ্ছে…';try{const {data,error}=await sb.functions.invoke('admin-ai-controller',{body:{product_form:values}});if(error)throw error;if(data?.error)throw new Error(data.error);if(!data?.pending_action?.approval_token)throw new Error('পণ্যের অনুমোদন তৈরি হয়নি। আবার চেষ্টা করো।');const {data:done,error:approveError}=await sb.functions.invoke('admin-ai-controller',{body:{approved_action:{approval_token:data.pending_action.approval_token}}});if(approveError)throw approveError;if(done?.error)throw new Error(done.error);if(!done?.success)throw new Error('পণ্য তৈরি সম্পন্ন হয়েছে কি না নিশ্চিত করা যায়নি।');box.remove();const product=done.result?.product||{};addBubble(`পণ্য তৈরি হয়েছে: ${product.name||values.name} · SKU: ${product.sku||'—'} · ছবি পরে Product Editor থেকে যোগ করতে পারবে।`);}catch(err){addBubble('পণ্য যোগ করা যায়নি: '+(err.message||err));btn.disabled=false;btn.textContent='আবার Submit করো'}
  });
 }
 function addSmartForm(formData,originalRequest){
  const fields=Array.isArray(formData.fields)?formData.fields:[];
  if(!fields.length||fields.length>12){addBubble('AI ফর্মটি সঠিকভাবে তৈরি করতে পারেনি। আবার নির্দেশ দাও।');return}
  const box=document.createElement('form');box.className='or-ai-product-form or-ai-smart-form';
  const esc=safe;
  const fieldMarkup=fields.map(f=>{
   const key=String(f.key||'');const label=esc(f.label||key);const type=String(f.type||'text');const required=f.required?'required':'';const options=Array.isArray(f.options)?f.options:[];
   if(type==='select')return `<label>${label}<select name="${esc(key)}" ${required}><option value="">${esc(f.placeholder||'একটি নির্বাচন করো')}</option>${options.map(o=>`<option value="${esc(o.value)}" ${String(f.default_value)===String(o.value)?'selected':''}>${esc(o.label)}</option>`).join('')}</select></label>`;
   if(type==='multiselect')return `<fieldset data-multi="${esc(key)}"><legend>${label}${f.required?' *':''}</legend><div class="or-ai-choice-grid">${options.map(o=>`<label><input type="checkbox" name="${esc(key)}" value="${esc(o.value)}" ${String(f.default_value).split(',').includes(String(o.value))?'checked':''}><span>${esc(o.label)}</span></label>`).join('')}</div></fieldset>`;
   if(type==='checkbox')return `<label class="or-ai-smart-check"><input type="checkbox" name="${esc(key)}" value="true" ${String(f.default_value)==='true'?'checked':''}><span>${label}</span></label>`;
   if(type==='textarea')return `<label>${label}<textarea name="${esc(key)}" rows="3" ${required} placeholder="${esc(f.placeholder||'')}">${esc(f.default_value||'')}</textarea></label>`;
   if(type==='number')return `<label>${label}<input name="${esc(key)}" type="number" ${required} ${f.min!==undefined?`min="${Number(f.min)}"`:''} ${f.max!==undefined?`max="${Number(f.max)}"`:''} ${f.step!==undefined?`step="${Number(f.step)}"`:'step="1"'} inputmode="decimal" value="${esc(f.default_value||'')}" placeholder="${esc(f.placeholder||'')}"></label>`;
   return `<label>${label}<input name="${esc(key)}" type="text" ${required} maxlength="500" value="${esc(f.default_value||'')}" placeholder="${esc(f.placeholder||'')}"></label>`;
  }).join('');
  box.innerHTML=`<div class="or-ai-form-title">${esc(formData.title||'তথ্য নির্বাচন করো')}</div>${formData.description?`<p class="or-ai-form-hint">${esc(formData.description)}</p>`:''}${fieldMarkup}<button class="or-ai-product-submit" type="submit">${esc(formData.submit_label||'Submit')}</button>`;
  messages.appendChild(box);messages.scrollTop=messages.scrollHeight;
  box.addEventListener('submit',async e=>{
   e.preventDefault();const values={};const fd=new FormData(box);let invalid='';
   for(const field of fields){const key=String(field.key||'');if(field.type==='multiselect'){const picked=fd.getAll(key).map(String);if(field.required&&!picked.length)invalid=field.label||key;values[key]=picked;}else if(field.type==='checkbox'){values[key]=fd.get(key)==='true';}else{const raw=fd.get(key);if(field.required&&(raw===null||String(raw).trim()===''))invalid=field.label||key;values[key]=field.type==='number'&&raw!==null&&String(raw)!==''?Number(raw):(raw===null?'':String(raw));}}
   if(invalid){addBubble(`${invalid} নির্বাচন/পূরণ করো।`);return;}
   const btn=box.querySelector('button[type="submit"]');btn.disabled=true;btn.textContent='জমা হচ্ছে…';addBubble('নির্বাচন জমা দেওয়া হয়েছে।','user');
   const waiting=addBubble('নির্বাচিত তথ্য অনুযায়ী কাজ প্রস্তুত করছি…');
   try{const {data,error}=await sb.functions.invoke('admin-ai-controller',{body:{form_submission:{original_request:originalRequest,values}}});if(error)throw error;if(data?.error)throw new Error(data.error);waiting.remove();if(data?.pending_form){addBubble('আরও কিছু নির্বাচন প্রয়োজন:');addSmartForm(data.pending_form,data.original_request||originalRequest);}else if(data?.product_form){addBubble('পণ্যের তথ্য নির্বাচন করো:');addProductForm(data.product_form);}else if(data?.pending_action)addPending(data.pending_action);else if(data?.reply)addBubble(data.reply);else addBubble('AI থেকে কোনো কাজের ফল পাওয়া যায়নি।');box.remove();}
   catch(err){waiting.textContent='কাজটি প্রস্তুত করা যায়নি: '+(err.message||err);btn.disabled=false;btn.textContent=formData.submit_label||'আবার Submit করো';}
  });
 }
 async function ask(text){
  const prompt=String(text||'').trim();if(!prompt||send.disabled)return;
  addBubble(prompt,'user');input.value='';send.disabled=true;send.textContent='…';
  const waiting=addBubble('ভাবছি…');
  let finished=false;
  const timeout=new Promise((_,reject)=>setTimeout(()=>reject(new Error('AI উত্তর দিতে ৩৫ সেকেন্ডের বেশি সময় নিয়েছে। Edge Function/Gemini response পরীক্ষা করতে হবে।')),35000));
  try{
   const request=sb.functions.invoke('admin-ai-controller',{body:{message:prompt}});
   const {data,error}=await Promise.race([request,timeout]);
   if(error)throw error;
   if(data?.error)throw new Error(data.error);
   if(data?.product_form){waiting.remove();addBubble('নিচের অপশনগুলো শুধু সিলেক্ট করে Submit করো।');addProductForm(data.product_form);finished=true;}
   if(data?.pending_form){waiting.remove();addSmartForm(data.pending_form,data.original_request||prompt);finished=true;}
   if(data?.reply){waiting.textContent=String(data.reply);finished=true;}
   if(data?.pending_action){waiting.remove();addPending(data.pending_action);finished=true;}
   if(!finished){waiting.textContent='AI থেকে খালি উত্তর এসেছে। আবার চেষ্টা করো; সমস্যা থাকলে Supabase Edge Function Logs পরীক্ষা করতে হবে.';}
  }catch(e){
   waiting.textContent='দুঃখিত, AI কাজ করতে পারেনি: '+(e?.message||String(e));
  }finally{
   send.disabled=false;send.textContent='Send';
  }
 }
 launcher.addEventListener('click',()=>{panel.hidden=!panel.hidden;if(!panel.hidden)input.focus()});close.addEventListener('click',()=>panel.hidden=true);
 form.addEventListener('submit',e=>{e.preventDefault();ask(input.value)});
 widget.querySelectorAll('[data-ai-prompt]').forEach(b=>b.addEventListener('click',()=>ask(b.dataset.aiPrompt)));
 const reveal=()=>{if(!app.hidden&&currentAdminRole)widget.hidden=false;else widget.hidden=true;};
 const observer=new MutationObserver(reveal);observer.observe(app,{attributes:true,attributeFilter:['hidden']});reveal();
})();

