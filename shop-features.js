/* Outfit Reload • shopping discovery. Public catalog reads only; no payment/order writes. */
(() => {
 'use strict';
 const $=id=>document.getElementById(id), clean=v=>String(v??'').trim();
 const norm=v=>clean(v).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}\p{M}]+/gu,' ').trim();
 const compact=v=>norm(v).replace(/ /g,'');
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function list(v){if(Array.isArray(v))return v.map(x=>clean(x?.name??x)).filter(Boolean);if(typeof v==='string'){try{const x=JSON.parse(v);if(Array.isArray(x))return list(x)}catch{}return v.split(',').map(clean).filter(Boolean)}return []}
 const category=p=>clean(p?.category?.name||p?.categories?.name||(typeof p?.category==='string'?p.category:''));
 const uniq=values=>[...new Map(values.filter(Boolean).map(v=>[norm(v),v])).values()].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
 const price=p=>{const regular=Number(p.price)||0,sale=Number(p.sale_price),now=Date.now(),start=p.sale_starts_at?Date.parse(p.sale_starts_at):0,end=p.sale_ends_at?Date.parse(p.sale_ends_at):0;return sale>0&&sale<regular&&(!start||now>=start)&&(!end||now<end)?sale:regular};
 const money=v=>'৳ '+Number(v||0).toLocaleString('en-BD');
 function image(p){let imgs=p.image_urls;if(typeof imgs==='string'){try{imgs=JSON.parse(imgs)}catch{imgs=[imgs]}}const raw=(Array.isArray(imgs)?imgs[0]:null)||p.image;const v=typeof raw==='string'?raw:raw?.url||raw?.src;try{if(!v)return '';const u=new URL(v,location.href);return /^https?:$/.test(u.protocol)?u.href:''}catch{return ''}}
 const aliases={shirts:['shirt','shirts','formalshirt','casualshirt'],tshirts:['tshirt','tshirts','tee','tees'],pants:['pant','pants','trouser','trousers'],jeans:['jean','jeans','denim'],shoes:['shoe','shoes','footwear'],watches:['watch','watches'],accessories:['accessory','accessories','belt','wallet','sunglasses','perfume']};
 function categoryMatches(p,c){if(!c)return true;const actual=compact(category(p)),wanted=aliases[compact(c)]||[compact(c)];return actual?wanted.includes(actual):wanted.some(v=>compact(p.name).includes(v))}
 function searchMatches(p,q){const tokens=norm(q).split(' ').filter(Boolean);if(!tokens.length)return true;const keys=[p.name,category(p),p.material,...list(p.sizes),...list(p.colors)].filter(Boolean),translated=keys.map(v=>window.ORLanguage?.translate(v,'bn')||v);const hay=norm([...keys,...translated].join(' ')),flat=hay.replace(/ /g,'');return tokens.every(t=>hay.includes(t)||flat.includes(t))||flat.includes(tokens.join(''))}
 function matches(p,f={},variants=null){
  if(p.is_active===false||!searchMatches(p,f.q)||!categoryMatches(p,f.cat))return false;
  const amount=price(p);if(f.min!==''&&f.min!=null&&amount<Number(f.min))return false;if(f.max!==''&&f.max!=null&&amount>Number(f.max))return false;
  const size=norm(f.size),color=norm(f.color),hasFilters=size||color||f.stock;
  if(!hasFilters)return true;
  const rows=variants?.get(String(p.id));
  if(rows?.length)return rows.some(v=>(!size||norm(v.size)===size)&&(!color||norm(v.color)===color)&&(!f.stock||Number(v.stock)>0));
  return (!size||list(p.sizes).some(v=>norm(v)===size))&&(!color||list(p.colors).some(v=>norm(v)===color))&&(!f.stock||Number(p.stock)>0);
 }
 let client,remoteCatalog=null,loaded=false,failed=false,variantRequest=null,variantMap=null;
 function useClient(next){client=next}
 function getClient(){if(client)return client;if(!window.supabase||!window.SUPABASE_URL||!window.SUPABASE_ANON_KEY)throw new Error('Catalog unavailable');return client=window.supabase.createClient(window.SUPABASE_URL,window.SUPABASE_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})}
 window.addEventListener('outfit:products-loaded',()=>{loaded=true;failed=false;renderRecent();refreshSearch()});
 window.addEventListener('outfit:product-categories-loaded',()=>{refreshSearch()});
 window.addEventListener('outfit:products-error',()=>{failed=true;refreshSearch()});
 async function catalog(){
  if(Array.isArray(window.productsCache)){
   if(loaded||window.productsCache.length)return window.productsCache;
   if(failed)throw new Error('Catalog could not load');
   return new Promise((resolve,reject)=>{
    const done=()=>{cleanup();resolve(window.productsCache||[])},bad=()=>{cleanup();reject(new Error('Catalog could not load'))},timer=setTimeout(bad,12500);
    function cleanup(){clearTimeout(timer);window.removeEventListener('outfit:products-loaded',done);window.removeEventListener('outfit:products-error',bad)}
    window.addEventListener('outfit:products-loaded',done,{once:true});window.addEventListener('outfit:products-error',bad,{once:true});
   });
  }
  if(!remoteCatalog)remoteCatalog=(async()=>{
    const c=getClient(),result=await c.from('products').select('*,categories(name)').eq('is_active',true);
    if(result.error){const fallback=await c.from('products').select('*').eq('is_active',true);if(fallback.error)throw fallback.error;return fallback.data||[]}
    return result.data||[];
  })().catch(e=>{remoteCatalog=null;throw e});
  return remoteCatalog;
 }
 async function loadVariants(products){
  if(variantMap)return variantMap;if(variantRequest)return variantRequest;
  variantRequest=(async()=>{
    const ids=products.map(p=>p.id).filter(Boolean),map=new Map(),c=getClient();
    for(let i=0;i<ids.length;i+=80){
      // Explicit pagination prevents a silent partial variant result.
      for(let from=0;;from+=500){
       const {data,error}=await c.from('product_variants').select('product_id,size,color,stock').in('product_id',ids.slice(i,i+80)).order('product_id').order('size').order('color').range(from,from+499);
       if(error)throw error;for(const v of data||[]){const id=String(v.product_id);if(!map.has(id))map.set(id,[]);map.get(id).push(v)}
       if((data||[]).length<500)break;
      }
    }
    return variantMap=map;
  })().catch(e=>{console.warn('Variant filter unavailable',e);return null}).finally(()=>{variantRequest=null});
  return variantRequest;
 }

 function itemMarkup(p,kind='mini'){
  const src=image(p),pprice=price(p),regular=Number(p.price);
  return `<a class="or-${kind}-item" href="product.html?id=${encodeURIComponent(p.id)}"><span class="or-${kind}-image">${src?`<img src="${esc(src)}" alt="" loading="lazy" decoding="async">`:'<span>Image unavailable</span>'}</span><span class="or-${kind}-copy"><strong data-or-no-translate>${esc(p.name)}</strong>${kind==='search'&&category(p)?`<small>${esc(category(p))}</small>`:''}<span class="or-mini-price">${money(pprice)} ${pprice<regular?`<s>${money(regular)}</s>`:''}</span></span></a>`;
 }
 let searchDialog,searchInput,searchResults,searchVersion=0,searchReturn;
 function makeSearch(){
  if(searchDialog)return;
  searchDialog=document.createElement('dialog');searchDialog.className='or-shop-dialog or-search-dialog';searchDialog.id='orSearchDialog';searchDialog.setAttribute('aria-labelledby','orSearchTitle');
  searchDialog.innerHTML=`<div class="or-dialog-bar"><h2 id="orSearchTitle">Search products</h2><button type="button" class="or-dialog-close" aria-label="Close search">×</button></div><form class="or-search-form" action="collections.htm"><label class="or-search-field"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg><input type="search" name="q" placeholder="Search shirts, shoes, watches…" autocomplete="off" aria-label="Search products" maxlength="100"></label><button class="or-dark-action" type="submit">Search</button></form><p class="or-search-status" role="status"></p><div class="or-search-results"></div><a class="or-search-all" href="collections.htm">View all products →</a>`;
  document.body.append(searchDialog);searchInput=searchDialog.querySelector('input');searchResults=searchDialog.querySelector('.or-search-results');
  searchDialog.querySelector('.or-dialog-close').onclick=()=>searchDialog.close();
  searchDialog.addEventListener('click',e=>{if(e.target===searchDialog){const r=searchDialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)searchDialog.close()}});
  searchDialog.addEventListener('close',()=>searchReturn?.focus());
  let timer;searchInput.addEventListener('input',()=>{clearTimeout(timer);searchVersion++;timer=setTimeout(refreshSearch,100)});
 }
 async function refreshSearch(){
  if(!searchDialog?.open)return;const version=++searchVersion,q=clean(searchInput.value),status=searchDialog.querySelector('.or-search-status'),allLink=searchDialog.querySelector('.or-search-all');
  allLink.href='collections.htm'+(q?'?q='+encodeURIComponent(q):'');
  searchResults.replaceChildren();status.textContent='Loading products…';
  try{
    const all=await catalog();if(version!==searchVersion||!searchDialog.open)return;
    const found=all.filter(p=>p.is_active!==false&&searchMatches(p,q));
    status.textContent=q?(found.length?found.length+' matching product'+(found.length===1?'':'s'):'No products match your search. Try a different keyword.'):'Popular picks';
    searchResults.innerHTML=found.slice(0,8).map(p=>itemMarkup(p,'search')).join('');
    allLink.textContent=q?'View all results →':'View all products →';
  }catch(e){if(version===searchVersion)status.textContent='Search is temporarily unavailable. Try opening the collection.'}
 }
 document.addEventListener('click',e=>{
  const trigger=e.target.closest?.('[data-or-search]');if(!trigger)return;
  makeSearch();if(typeof searchDialog.showModal!=='function')return;e.preventDefault();searchReturn=trigger;searchInput.value=trigger.dataset.query||'';searchDialog.showModal();searchInput.focus();refreshSearch();
 });

 const historyKey='or_recent_product_ids_v1';let currentProduct='',recentVersion=0;
 function recentIds(){try{const a=JSON.parse(localStorage.getItem(historyKey)||'[]');return Array.isArray(a)?a.filter(x=>typeof x==='string').slice(0,8):[]}catch{return []}}
 function recordView(id,standalone=false){id=clean(id);if(!id)return;if(standalone)currentProduct=id;try{localStorage.setItem(historyKey,JSON.stringify([id,...recentIds().filter(x=>x!==id)].slice(0,8)))}catch{}renderRecent()}
 async function renderRecent(){
  const section=$('orRecentlyViewed'),host=$('orRecentGrid');if(!section||!host)return;const version=++recentVersion,ids=recentIds().filter(id=>id!==currentProduct);
  if(!ids.length){section.hidden=true;host.replaceChildren();return;}
  try{
   let all;if(Array.isArray(window.productsCache))all=await catalog();else{const {data,error}=await getClient().from('products').select('id,name,price,sale_price,sale_starts_at,sale_ends_at,image_urls,is_active').eq('is_active',true).in('id',ids);if(error)throw error;all=data||[]}
   if(version!==recentVersion)return;const rows=ids.map(id=>all.find(p=>String(p.id)===id&&p.is_active!==false)).filter(Boolean);
   host.innerHTML=rows.map(p=>itemMarkup(p)).join('');section.hidden=!rows.length;
  }catch{if(version===recentVersion)section.hidden=true}
 }
 function initRecent(){const b=$('orClearRecent');if(b)b.onclick=()=>{try{localStorage.removeItem(historyKey)}catch{}renderRecent()};if($('orRecentlyViewed')&&(!$('product')||currentProduct))renderRecent()}

 function sizeGuide(host,p,variants=[]){
  if(!host)return;const cat=compact(category(p)),sizes=uniq([...list(p.sizes),...variants.map(v=>clean(v.size)).filter(v=>v&&norm(v)!=='one size')]),guide=clean(p.size_guide);
  const shoe=/shoe|footwear|sneaker/.test(cat),bottom=/pant|jean|trouser|short/.test(cat),top=/shirt|tee|hoodie|jacket|sweat/.test(cat);
  host.replaceChildren();host.hidden=!(guide||sizes.length||shoe||bottom||top);if(host.hidden)return;
  const details=document.createElement('details');details.className='or-size-guide';const summary=document.createElement('summary');summary.textContent='Size guide';details.append(summary);
  if(sizes.length){const row=document.createElement('div');row.className='or-size-list';row.innerHTML='<strong>Available sizes</strong>'+sizes.map(v=>`<span>${esc(v)}</span>`).join('');details.append(row)}
  if(guide){const copy=document.createElement('p');copy.className='or-size-copy';copy.textContent=guide;details.append(copy)}
  const help=document.createElement('p');help.className='or-size-help';help.textContent=shoe?'Measure your foot from heel to longest toe and compare with the product’s size guide.':bottom?'Measure the waist and inseam of a well-fitting pair of trousers.':top?'Measure the chest and length of a well-fitting shirt or top.': 'Check the product’s size information before ordering.';
  if(!guide)help.textContent+=' Exact measurements have not been supplied for this item.';details.append(help);host.append(details);
 }

 function collectionControls({getProducts,onChange}){
  const dialog=$('orFilterDialog'),form=$('orFilterForm'),q=$('orCollectionSearch'),filterBtn=$('orFilterButton'),clear=$('orClearFilters'),status=$('orFilterStatus');
  if(!dialog||!form)return null;
  const url=new URLSearchParams(location.search);
  const state={q:clean(url.get('q')).slice(0,100),cat:clean(url.get('cat')),size:clean(url.get('size')),color:clean(url.get('color')),min:clean(url.get('min')),max:clean(url.get('max')),stock:url.get('stock')==='1'};
  for(const k of ['min','max'])if(state[k]&&(!Number.isFinite(Number(state[k]))||Number(state[k])<0))state[k]='';
  if(state.min&&state.max&&Number(state.min)>Number(state.max)){state.min='';state.max=''}
  let rows=null,variantStatus='';
  const syncUrl=()=>{const u=new URL(location.href);for(const k of ['q','cat','size','color','min','max','stock']){const value=state[k];if(value)u.searchParams.set(k,k==='stock'?'1':value);else u.searchParams.delete(k)}history.replaceState(null,'',u)};
  const updateSummary=()=>{const n=['cat','size','color','min','max','stock'].filter(k=>!!state[k]).length;filterBtn.disabled=!getProducts().length;filterBtn.querySelector('[data-count]').textContent=n?String(n):'';clear.hidden=!n&&!state.q;status.textContent=variantStatus;const notice=$('orVariantNotice');if(notice)notice.textContent=variantStatus};
  function writeOptions(select,values,chosen,label){const opts=uniq(values);if(chosen&&!opts.some(x=>norm(x)===norm(chosen)))opts.push(chosen);select.replaceChildren(new Option(label,''),...opts.map(x=>new Option(x,x)));select.value=opts.find(x=>norm(x)===norm(chosen))||''}
  function options(){
    const all=getProducts(),variants=rows?[...rows.values()].flat():[];
    writeOptions(form.elements.cat,all.map(category),state.cat,'All categories');
    writeOptions(form.elements.size,[...all.flatMap(p=>list(p.sizes)),...variants.map(x=>clean(x.size)).filter(x=>norm(x)!=='one size')],state.size,'All sizes');
    writeOptions(form.elements.color,[...all.flatMap(p=>list(p.colors)),...variants.map(x=>clean(x.color)).filter(x=>norm(x)!=='default')],state.color,'All colours');
    form.elements.min.value=state.min;form.elements.max.value=state.max;form.elements.stock.checked=state.stock;
  }
  const changed=()=>{syncUrl();updateSummary();onChange()};
  const clearAll=()=>{Object.assign(state,{q:'',cat:'',size:'',color:'',min:'',max:'',stock:false});q.value='';variantStatus='';options();changed()};
  q.value=state.q;let timer;q.addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(()=>{state.q=clean(q.value).slice(0,100);changed()},140)});
  $('orCollectionFind').addEventListener('submit',e=>{e.preventDefault();clearTimeout(timer);state.q=clean(q.value);changed()});
  clear.onclick=clearAll;
  filterBtn.onclick=async()=>{
    options();if(typeof dialog.showModal!=='function'){dialog.setAttribute('open','')}else dialog.showModal();if(!rows){
     const apply=form.querySelector('[type="submit"]');apply.disabled=true;const fields=[...form.querySelectorAll('select,input')];fields.forEach(el=>el.disabled=true);status.textContent='Checking current size and colour options…';
     const result=await loadVariants(getProducts());rows=result;if(rows)options();
     variantStatus=rows?'':'Variant stock could not be checked. Product stock will be used; confirm availability on the item page.';status.textContent=variantStatus;fields.forEach(el=>el.disabled=false);apply.disabled=false;
    }
  };
  const closeDialog=()=>typeof dialog.close==='function'?dialog.close():dialog.removeAttribute('open');dialog.querySelector('.or-dialog-close').onclick=closeDialog;
  $('orFilterReset').onclick=()=>{clearAll();closeDialog()};
  form.addEventListener('submit',e=>{
    e.preventDefault();const v=new FormData(form),min=clean(v.get('min')),max=clean(v.get('max'));
    if(min&&max&&Number(min)>Number(max)){form.elements.max.setCustomValidity('Maximum price must be at least the minimum price.');form.reportValidity();form.elements.max.setCustomValidity('');return}
    for(const k of ['cat','size','color'])state[k]=clean(v.get(k));state.min=min;state.max=max;state.stock=v.has('stock');closeDialog();changed();
  });
  async function ready(){
    updateSummary();if((state.size||state.color||state.stock)&&!rows){rows=await loadVariants(getProducts());if(!rows)variantStatus='Variant stock unavailable; confirm on the product page.';updateSummary()}
  }
  function setCategory(cat){state.cat=cat;changed()}
  updateSummary();return {state,get variants(){return rows},setCategory,ready};
 }
 function init(){initRecent();const trigger=document.querySelector('[data-or-search]');if(trigger&&typeof document.createElement('dialog').showModal!=='function')trigger.href='collections.htm'}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
 window.ORShop={useClient,recordView,renderRecent,sizeGuide,collectionControls,price,category,searchMatches,matches,loadVariants};
})();
