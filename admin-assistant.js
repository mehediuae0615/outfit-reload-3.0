// OUTFIT RELOAD AI ADMIN CONTROLLER
(()=>{
 const widget=$('adminAiWidget'),launcher=$('adminAiLauncher'),panel=$('adminAiPanel'),close=$('adminAiClose'),form=$('adminAiForm'),input=$('adminAiInput'),send=$('adminAiSend'),messages=$('adminAiMessages');
 if(!widget||!form)return;
 const start=$('aiStart'),reset=$('aiReset');
 const owner=()=>currentAdminRole==='owner'&&!app.hidden;
 let generation=0,inflight=0;
 function fit(){
  const v=window.visualViewport;
  panel.style.setProperty('--top',(v?.offsetTop||0)+'px');
  panel.style.setProperty('--height',(v?.height||innerHeight)+'px');
 }
 function compose(){
  input.style.height='auto';input.style.height=Math.min(112,input.scrollHeight)+'px';
  send.disabled=!!inflight||!input.value.trim();
 }
 function busy(change){
  inflight=Math.max(0,inflight+change);compose();
  reset.disabled=!!inflight;panel.setAttribute('aria-busy',String(!!inflight));
  widget.querySelectorAll('[data-ai-prompt],#aiAddShirt').forEach(b=>b.disabled=!!inflight);
 }
 function access(){
  widget.querySelectorAll('[data-owner],[data-grant]').forEach(b=>{
   b.hidden=!!(b.hasAttribute('data-owner')&&!owner()||owner()&&currentAiPermissions[b.dataset.grant]===false);
  });
 }
 function toggle(on){
  panel.hidden=!on;launcher.setAttribute('aria-expanded',String(on));
  if(on){access();fit();compose();close.focus({preventScroll:true})}
  else if(!widget.hidden)launcher.focus({preventScroll:true});
 }
 function clearConversation(){
  window.ORProductStudio?.close();generation++;messages.replaceChildren(start);start.hidden=false;input.value='';messages.scrollTop=0;compose();access();
 }
 function append(el){
  start.hidden=true;messages.appendChild(el);
  messages.scrollTop=el.offsetHeight>messages.clientHeight?messages.scrollHeight-el.offsetHeight-16:messages.scrollHeight;
  return el;
 }
 function action(text,handler){
  const b=document.createElement('button');b.type='button';b.className='action';b.textContent=text;
  b.onclick=handler;return b;
 }
 function navigate(id){
  const link=document.querySelector('.sidebar a[href="#'+id+'"]');
  if(!link||link.hidden||$(id)?.hidden){addBubble('এই অংশটি খোলার অনুমতি নেই।');return false}
  toggle(false);link.click();return true;
 }
 function editLink(id){
  return action('সম্পাদনা',async()=>{
   if(!owner()||currentAiPermissions.view_products===false)return;
   if(navigate('products'))await openEdit(id);
  });
 }
 async function audit(){
  if(!owner())throw Error('র‍্যাক পরীক্ষা শুধু মালিক করতে পারবেন।');
  const raw=await readStoreSetting('ai_permissions');
  const grants=typeof raw==='string'?JSON.parse(raw||'{}'):raw;
  if(!owner()||grants?.view_products===false||currentAiPermissions.view_products===false)throw Error('AI-কে পণ্য দেখার অনুমতি দেওয়া নেই।');
  const [{data:items,error},setting]=await Promise.all([
   sb.from('products').select('id,name,stock,is_active,image_urls,categories(name)').eq('is_active',true).order('created_at',{ascending:false}),
   readStoreSetting(RailData.key)
  ]);
  if(error)throw error;
  if(!owner()||currentAiPermissions.view_products===false)return;
  const rack=RailData.read(setting,items);
  const shirts=items.filter(p=>/^(?:(?:t[ -]?)?shirts?|pants?|jeans|trousers?)$|শার্ট|প্যান্ট/i.test(p.categories?.name||''));
  const listed=shirts.filter(p=>p.stock>0);
  const missing=listed.filter(p=>!rack.items.some(x=>p.id===x.id&&RailData.valid(p,x.front)));
  const card=document.createElement('div');card.className='audit';
  const title=document.createElement('strong');
  title.textContent='শার্ট, টি-শার্ট ও প্যান্ট · '+(rack.enabled?'র‍্যাক চালু':'র‍্যাক বন্ধ');
  const summary=document.createElement('small');
  summary.textContent='স্টকে '+listed.length+'টি পণ্য। র‍্যাকের ছবি বাকি '+missing.length+'টি। স্টক শেষ '+(shirts.length-listed.length)+'টি।';
  card.append(title,summary);
  missing.slice(0,6).forEach(p=>{
   const row=document.createElement('div'),name=document.createElement('span'),hint=document.createElement('small');
   name.textContent=p.name;hint.textContent=RailData.photos(p).length?'ছবি বেছে হ্যাঙ্গার চালু করো':'আগে পণ্যের ছবি দাও';
   name.append(hint);row.append(name,editLink(p.id));card.append(row);
  });
  card.append(action('র‍্যাক খোলো ↗',()=>{if(owner())navigate('wardrobe')}));
  append(card);
 }
 function failure(e){
  const s=String(e?.message||'');
  if(/timeout|timed out|network|fetch|35 seconds/i.test(s))return 'সংযোগে সময় লাগছে। ইন্টারনেট দেখে আবার চেষ্টা করো।';
  if(/permission|forbidden|unauthori/i.test(s))return 'এই কাজের অনুমতি বা সাইন-ইন পরীক্ষা করো।';
  if(/non-2xx|edge function|failed to send/i.test(s))return 'AI সেবা উত্তর দেয়নি। সাইন-ইন ও সংযোগ পরীক্ষা করো।';
  return s.slice(0,250)||'অনুরোধটি সম্পন্ন হয়নি।';
 }
 function addBubble(text,kind='bot'){
  const el=document.createElement('div');el.className='or-ai-bubble '+(kind==='user'?'or-ai-user':'or-ai-bot');
  el.dir='auto';el.textContent=String(text||'').replace(/\*\*/g,'');return append(el);
 }
 function addPending(pending,productDetails){
  if(!pending?.approval_token){addBubble('অনুমোদন তৈরি হয়নি। আবার অনুরোধ করো।');return}
  const box=document.createElement('div'),detail=document.createElement('div');
  box.className='or-ai-confirm';
  const info=productDetails?[productDetails.name,productDetails.category,'৳'+productDetails.price,
   productDetails.sale_price?'অফার ৳'+productDetails.sale_price:'','স্টক '+productDetails.stock,
   productDetails.sizes.join(', '),productDetails.colors.join(', ')].filter(Boolean).join(' · '):'';
  const label=[pending.summary||pending.name,info].filter(Boolean).join('\n');
  if(!label){addBubble('কী বদলাবে তার বিবরণ পাওয়া যায়নি। কোনো পরিবর্তন করা হয়নি।');return}
  detail.textContent='অনুমোদনের আগে দেখে নাও\n'+label;
  const yes=action('অনুমোদন দাও',async()=>{
   if(inflight||yes.disabled||!box.isConnected)return;
   const ticket=generation;yes.disabled=no.disabled=true;busy(1);detail.textContent=label+'\nসেভ হচ্ছে…';
   try{
    const {data,error}=await sb.functions.invoke('admin-ai-controller',{body:{approved_action:{approval_token:pending.approval_token}}});
    if(ticket!==generation)return;
    if(error||data?.error||!data||data.success===false)throw Error('অনুরোধের ফল যাচাই করা যায়নি।');
    if(data.success!==true&&!data.result&&!data.reply)throw Error();
    const p=data.result?.product;
    detail.textContent=String(data.reply||data.result?.message||(p?'পণ্য তৈরি হয়েছে · '+(p.name||info)+(p.sku?' · '+p.sku:''):'পরিবর্তন সেভ হয়েছে।'));
    if(p?.id&&owner()&&currentAiPermissions.view_products!==false)box.append(editLink(p.id));
    if(p&&adminCan('manage_products'))loadProducts().catch(()=>{});
   }catch{
    detail.textContent=label+'\nফল নিশ্চিত করা যায়নি। আবার চেষ্টা করার আগে সংশ্লিষ্ট তালিকায় দেখে নাও।';
   }finally{yes.remove();no.remove();busy(-1)}
  });
  const no=action('বাতিল',()=>{box.remove();addBubble('বাতিল করা হয়েছে।')});
  yes.className='yes';no.className='no';box.append(detail,yes,no);append(box);
 }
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
   <button class="or-ai-product-submit" type="submit">তথ্য যাচাই করো</button><p class="or-ai-form-hint">পণ্যের ছবি পরে Product Editor থেকে যোগ করতে পারবে।</p>`;
  append(box);
  const nameSelect=box.querySelector('[name="name"]'),categorySelect=box.querySelector('[name="category"]');
  const updateNames=()=>{nameSelect.innerHTML=nameSelectOptions(categorySelect.value,formData.name||'');const custom=box.querySelector('[name="custom_name"]')?.closest('label');if(custom)custom.hidden=true};
  categorySelect.addEventListener('change',updateNames);if(categorySelect.value)updateNames();
  nameSelect.addEventListener('change',()=>{const custom=box.querySelector('[name="custom_name"]')?.closest('label');if(custom)custom.hidden=nameSelect.value!=='__custom__'});
  const price=box.querySelector('[name="price"]'),stock=box.querySelector('[name="stock"]'),sale=box.querySelector('[name="sale_price"]');
  const reveal=(select,name)=>{const field=box.querySelector(`[name="${name}"]`)?.closest('label');if(field)field.hidden=select.value!=='custom'};
  price.addEventListener('change',()=>reveal(price,'custom_price'));stock.addEventListener('change',()=>reveal(stock,'custom_stock'));sale.addEventListener('change',()=>reveal(sale,'custom_sale_price'));
  box.addEventListener('submit',async e=>{e.preventDefault();const btn=box.querySelector('button[type="submit"]');const fd=new FormData(box);const chosenPrice=fd.get('price')==='custom'?fd.get('custom_price'):fd.get('price');const chosenStock=fd.get('stock')==='custom'?fd.get('custom_stock'):fd.get('stock');const chosenSale=fd.get('sale_price')==='custom'?fd.get('custom_sale_price'):fd.get('sale_price');const selectedName=String(fd.get('name')||'');const values={name:(selectedName==='__custom__'?String(fd.get('custom_name')||''):selectedName).trim(),category:String(fd.get('category')||''),price:Number(chosenPrice),stock:Number(chosenStock),sale_price:chosenSale===''||chosenSale===null?null:Number(chosenSale),sizes:fd.getAll('sizes'),colors:fd.getAll('colors')};
   if(!values.name||!values.category||!Number.isFinite(values.price)||!Number.isInteger(values.stock)){addBubble('নাম, Category, সঠিক দাম ও Stock নির্বাচন করো।');return}if(values.sale_price!==null&&(!Number.isFinite(values.sale_price)||values.sale_price<=0||values.sale_price>=values.price)){addBubble('Sale Price অবশ্যই Regular Price-এর চেয়ে কম হতে হবে।');return}
   if(inflight)return;
   busy(1);btn.disabled=true;btn.textContent='তথ্য যাচাই করছি…';
   try{
    const {data,error}=await sb.functions.invoke('admin-ai-controller',{body:{product_form:values}});
    if(!box.isConnected)return;
    if(error)throw error;
    if(data?.error||!data?.pending_action?.approval_token)throw Error('অনুমোদন তৈরি হয়নি। তথ্য দেখে চেষ্টা করো।');
    box.remove();addPending(data.pending_action,values);
   }catch(err){if(box.isConnected)addBubble(failure(err));btn.disabled=false;btn.textContent='আবার চেষ্টা করো'}
   finally{busy(-1)}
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
  append(box);
  box.addEventListener('submit',async e=>{
   e.preventDefault();const values={};const fd=new FormData(box);let invalid='';
   for(const field of fields){const key=String(field.key||'');if(field.type==='multiselect'){const picked=fd.getAll(key).map(String);if(field.required&&!picked.length)invalid=field.label||key;values[key]=picked;}else if(field.type==='checkbox'){values[key]=fd.get(key)==='true';}else{const raw=fd.get(key);if(field.required&&(raw===null||String(raw).trim()===''))invalid=field.label||key;values[key]=field.type==='number'&&raw!==null&&String(raw)!==''?Number(raw):(raw===null?'':String(raw));}}
   if(invalid){addBubble(`${invalid} নির্বাচন/পূরণ করো।`);return;}
   if(inflight)return;busy(1);const btn=box.querySelector('button[type="submit"]');btn.disabled=true;btn.textContent='জমা হচ্ছে…';addBubble('নির্বাচন জমা দেওয়া হয়েছে।','user');
   const waiting=addBubble('নির্বাচিত তথ্য অনুযায়ী কাজ প্রস্তুত করছি…');
   try{const {data,error}=await sb.functions.invoke('admin-ai-controller',{body:{form_submission:{original_request:originalRequest,values}}});if(!box.isConnected)return;if(error)throw error;if(data?.error)throw new Error(data.error);waiting.remove();if(data?.pending_form){addBubble('আরও কিছু নির্বাচন প্রয়োজন:');addSmartForm(data.pending_form,data.original_request||originalRequest);}else if(data?.product_form){addBubble('পণ্যের তথ্য নির্বাচন করো:');addProductForm(data.product_form);}else if(data?.pending_action)addPending(data.pending_action);else if(data?.reply)addBubble(data.reply);else addBubble('AI থেকে কোনো কাজের ফল পাওয়া যায়নি।');box.remove();}
   catch(err){waiting.textContent='কাজটি প্রস্তুত করা যায়নি: '+(err.message||err);btn.disabled=false;btn.textContent=formData.submit_label||'আবার চেষ্টা করো';}finally{busy(-1)}
  });
 }
 async function studio(prompt,quick=false,force=false){
  const ticket=generation;
  const guard=()=>ticket===generation&&owner()&&currentAiPermissions.add_products!==false;
  return ORProductStudio.open(panel,sb,prompt,guard,(ids,published)=>{
   if(!guard())return;
   addBubble(ids.length.toLocaleString('bn-BD')+(published?'টি পণ্য ছবিসহ প্রকাশ হয়েছে।':'টি পণ্য ছবিসহ সেভ হয়েছে। স্টোরে এখন লুকানো আছে।'));
   if(ids.length===1&&currentAiPermissions.view_products!==false)append(editLink(ids[0]));
   append(action('পণ্যের তালিকা ↗',()=>navigate('products')));
   loadProducts().catch(()=>{});
  },quick,force);
 }
 async function ask(text,shortcut=false){
  const prompt=String(text||'').trim();if(!prompt||inflight||app.hidden)return;
  const ticket=generation;
  addBubble(prompt,'user');input.value='';busy(1);
  const waiting=addBubble('তথ্য দেখছি…');waiting.classList.add('thinking');
  let timer;
  try{
   if(/^(?:র[‍্য়]*াক (?:পরীক্ষা করো|চেক করো|চেক কর)|র‍্যাক পরীক্ষা করো|check (?:the )?rack|rack check)[।.!?]*$/i.test(prompt)){
    await audit();waiting.remove();return;
   }
   if(owner()&&window.ORProductStudio&&currentAiPermissions.add_products!==false&&(!shortcut||prompt==='নতুন পণ্য যোগ করতে চাই।')){
    waiting.textContent='নির্দেশটা বুঝে নিচ্ছি…';
    if(await studio(prompt,prompt==='নতুন পণ্য যোগ করতে চাই।')){waiting.remove();return}
   }
   const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('timeout')),35000)});
   const {data,error}=await Promise.race([sb.functions.invoke('admin-ai-controller',{body:{message:prompt}}),timeout]);
   if(ticket!==generation||app.hidden)return;
   if(error)throw error;
   if(data?.error)throw Error(data.error);
   waiting.remove();
   if(data?.reply)addBubble(data.reply);
   if(data?.product_form){if(owner()&&window.ORProductStudio)await studio(prompt,false,true);else addProductForm(data.product_form)}
   else if(data?.pending_form)addSmartForm(data.pending_form,data.original_request||prompt);
   else if(data?.pending_action)addPending(data.pending_action);
   else if(!data?.reply)throw Error('উত্তর খালি এসেছে। প্রশ্নটি ছোট করে লিখে দেখো।');
  }catch(e){
   waiting.remove();
   if(ticket===generation&&!app.hidden){
    addBubble(failure(e));append(action('আবার চেষ্টা করো',ev=>{if(!inflight){ev.currentTarget.remove();ask(prompt)}}));
   }
  }finally{clearTimeout(timer);busy(-1)}
 }
 launcher.onclick=()=>toggle(true);close.onclick=()=>toggle(false);
 reset.onclick=()=>{if(!inflight)clearConversation()};
 input.oninput=compose;
 input.onkeydown=e=>{
  if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&matchMedia('(pointer:fine)').matches){
   e.preventDefault();if(!send.disabled)form.requestSubmit();
  }
 };
 panel.addEventListener('keydown',e=>{if(e.key==='Escape'&&panel.lastElementChild?.shadowRoot)return;
  if(e.key==='Escape'){e.stopPropagation();toggle(false)}});
 for(const event of ['resize','scroll'])window.visualViewport?.addEventListener(event,()=>{if(!panel.hidden)fit()});
 form.addEventListener('submit',e=>{e.preventDefault();ask(input.value)});
 widget.querySelectorAll('[data-ai-prompt]').forEach(b=>b.addEventListener('click',()=>ask(b.dataset.aiPrompt,true)));
 $('aiAddShirt').onclick=()=>{
  if(!owner()||currentAiPermissions.add_products===false)return;
  if(window.ORProductStudio){studio('',true).catch(e=>addBubble(failure(e)));return}
  if(!navigate('products'))return;
  $('addProductBtn').click();
 };
 $('aiPermissionsGo').onclick=()=>{if(owner())navigate('aiPermissions')};
 const reveal=()=>{
  widget.hidden=app.hidden||!currentAdminRole;
  if(widget.hidden){toggle(false);clearConversation();window.ProductRail?.disconnect()}
  else access();
 };
 new MutationObserver(reveal).observe(app,{attributes:true,attributeFilter:['hidden']});
 window.addEventListener('or:aiPermissions',access);
 reveal();
})();
