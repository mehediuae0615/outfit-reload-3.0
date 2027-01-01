(() => {
 'use strict';
 const mount=document.getElementById('railOwner'),D=window.RailData;
 if(!mount||!D)return;
 const ui=mount.attachShadow({mode:'open'}),q=s=>ui.querySelector(s);
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let db,products=[],variants=[],categories=[],cfg,stamp,busy=false,idx=-1,form=null,photos={},epoch=0,loading=false;
 const product=id=>products.find(p=>p.id===id);
 const byColor=(p,c)=>variants.filter(v=>v.product_id===p?.id&&D.eq(c,v.color));
 const urls=new Set();
 let stages={};
 function resetStages(){
  for(const side of ['front','back']){
   stages[side]?.set(null);
   const host=q('#studio-'+side);
   if(host)host.hidden=true;
  }
 }
 const msg=(s,bad=false)=>{q('#message').textContent=s;q('#message').classList.toggle('error',bad)};
 function lock(on){busy=on;q('fieldset').disabled=on}
 function reset(){
  epoch++;resetStages();stages={};for(const u of urls)URL.revokeObjectURL(u);urls.clear();
  form=null;idx=-1;photos={};q('#editor').replaceChildren();q('#editor').hidden=true;
  q('#list').hidden=false;q('#actions').hidden=false;
 }
 ui.innerHTML=`<link rel="stylesheet" href="rail-editor.css?v=8">
 <div class="top"><div><small>STOREFRONT &nbsp; / &nbsp; THE RAIL</small><h2>পোশাকের র‍্যাক</h2></div><a href="index.html?v=rail3" target="_blank" rel="noopener">সাইট দেখুন ↗</a></div>
 <div id="message" role="status" aria-live="polite">র‍্যাক খুললে এখানে পণ্যের তালিকা দেখাবে।</div>
 <fieldset><div id="actions" hidden><button id="new" class="primary">＋ পোশাক যোগ করুন</button><button id="power"></button><button id="refresh">রিফ্রেশ</button></div>
 <div id="editor" hidden></div><div id="list"></div></fieldset>`;
 function typeOf(p){
  const cat=categories.find(c=>c.id===p.category_id)?.name||'';
  const name=(cat+' '+p.name).toLowerCase();
  return /pant|jean|trouser|cargo|প্যান্ট/.test(name)?'pants':/t[ -]?shirt|tee\b|drop shoulder|টি.?শার্ট/.test(name)?'tee':'shirt';
 }
 function render(){
  q('#power').textContent=cfg.enabled?'র‍্যাক লুকান':'র‍্যাক চালু করুন';
  q('#list').innerHTML=cfg.items.map((x,i)=>{
   const p=product(x.id),valid=p&&D.valid(p,x.front);
   const stored=variants.some(v=>v.product_id===x.id);
   const stock=p&&p.is_active&&p.stock>0&&(!stored||byColor(p,x.color).some(v=>v.stock>0));
   return `<article><div class="thumb">${valid?'<img loading="lazy" src="'+esc(x.front)+'" alt="">':'—'}</div>
    <div class="description"><strong>${esc(p?.name||'ক্যাটালগে নেই')}</strong>
    <div>${D.types[x.type][1]} · ${esc(x.color)}</div>
    <div class="badges">${x.first?'<em>প্রথমে</em>':''}<em>${(x.backIllustration||D.isPreviewBack?.(p,x.back))?'দুই পাশ · পেছনে আনুমানিক নকশা':x.back&&D.valid(p,x.back)?'দুই পাশ':'শুধু সামনে'}</em>${!stock||!valid?'<em class="error">লুকানো</em>':''}</div></div>
    <div class="buttons" data-i="${i}"><button data-key="up" aria-label="আগে আনুন" ${!i?'disabled':''}>↑</button><button data-key="down" aria-label="পরে নিন" ${i===cfg.items.length-1?'disabled':''}>↓</button><button data-key="edit" ${p?'':'disabled'}>সম্পাদনা</button><button data-key="remove" class="danger">সরান</button></div></article>`;
  }).join('')||'<p>র‍্যাক খালি। উপরে পোশাক যোগ করুন চাপুন।</p>';
 }
 async function load(){
  if(loading||!db||busy||form)return;
  loading=true;lock(true);msg('পোশাক ও স্টক দেখা হচ্ছে…');
  try{
   const results=await Promise.all([
    db.from('store_settings').select('value,updated_at').eq('key',D.key).maybeSingle(),
    db.from('products').select('id,name,sku,category_id,is_active,colors,stock,image_urls').order('created_at',{ascending:false}),
    db.from('product_variants').select('product_id,color,stock'),
    db.from('categories').select('id,name')
   ]);
   for(const r of results)if(r.error)throw r.error;
   const [setting,ps,vs,cs]=results.map(r=>r.data);
   stamp=setting?.updated_at||null;products=ps;variants=vs;categories=cs;
   cfg=D.read(setting?.value,products);reset();render();
   msg(cfg.enabled?'ছবি বদলাতে সম্পাদনা চাপুন। স্টক শেষ হলে পোশাক নিজে থেকেই লুকাবে।':'র‍্যাক এখন সাইটে লুকানো আছে।');
  }catch(e){
   msg('লোড হয়নি। '+e.message,true);q('#actions').hidden=false;
   q('#new').hidden=q('#power').hidden=true;
  }finally{loading=false;lock(false);if(cfg)q('#new').hidden=q('#power').hidden=false}
 }
 async function save(next){
  const patch={value:JSON.stringify(next),updated_at:new Date().toISOString()};
  const query=stamp?db.from('store_settings').update(patch).eq('key',D.key).eq('updated_at',stamp):db.from('store_settings').insert({key:D.key,...patch});
  const {data,error}=await query.select('updated_at').single();
  if(error||!data)throw Error(['23505','PGRST116'].includes(error?.code)?'অন্য জায়গায় পরিবর্তন হয়েছে। রিফ্রেশ করে আবার চেষ্টা করুন।':error?.message||'সেভ হয়নি।');
  stamp=data.updated_at;cfg=next;reset();render();
  msg(cfg.enabled?'সেভ হয়েছে। হোমপেজ রিফ্রেশ করে দেখুন।':'সেভ হয়েছে। র‍্যাক এখন লুকানো আছে।');
 }
 async function run(fn){
  if(busy)return;lock(true);msg('সেভ হচ্ছে…');
  try{await fn()}catch(e){msg('সেভ হয়নি। '+e.message,true);if(q('#notice'))q('#notice').textContent=e.message}
  finally{lock(false)}
 }
 q('#refresh').onclick=load;
 q('#power').onclick=()=>run(()=>save({...cfg,enabled:!cfg.enabled}));
 q('#new').onclick=()=>open(-1);
 q('#list').onclick=e=>{
  const btn=e.target.closest('[data-key]');if(!btn||busy)return;
  const i=Number(btn.parentElement.dataset.i),act=btn.dataset.key,items=cfg.items.slice();
  if(act==='edit')return open(i);
  if(act==='remove'){
   if(!confirm('শুধু র‍্যাক থেকে সরাবেন? দোকানের পণ্য ও ছবি থাকবে।'))return;
   items.splice(i,1);
  }else{
   const j=i+(act==='up'?-1:1);[items[i],items[j]]=[items[j],items[i]];
  }
  run(()=>save({...cfg,items}));
 };
 // Process on the owner's device. Trim transparent padding and only remove a
 // contiguous, near-uniform border. Never stretch the photo or change its aspect.
 function fit(canvas,auto){
  if(!auto)return canvas;
  const w=canvas.width,h=canvas.height,ctx=canvas.getContext('2d',{willReadFrequently:true});
  const pixels=ctx.getImageData(0,0,w,h),d=pixels.data,n=w*h;
  const samples=[0,w-1,n-w,n-1],ref=[0,1,2].map(k=>samples.reduce((v,i)=>v+d[4*i+k],0)/4);
  const distance=i=>Math.max(...ref.map((v,k)=>Math.abs(v-d[4*i+k])));
  const plain=samples.every(i=>d[i*4+3]>240&&distance(i)<19);
  const seen=new Uint8Array(n),queue=new Int32Array(n);let head=0,tail=0;
  function visit(i){
   if(seen[i])return;
   seen[i]=1;
   if(d[4*i+3]<25||(plain&&distance(i)<26))queue[tail++]=i;
  }
  for(let x=0;x<w;x++){visit(x);visit(n-1-x)}
  for(let y=0;y<h;y++){visit(y*w);visit(y*w+w-1)}
  while(head<tail){
   const i=queue[head++];if(i%w)visit(i-1);if(i%w<w-1)visit(i+1);if(i>=w)visit(i-w);if(i<n-w)visit(i+w);
  }
  if(tail<.025*n||tail>.86*n)return canvas;
  for(let i=0;i<tail;i++)d[4*queue[i]+3]=0;
  let x0=w,x1=0,y0=h,y1=0;
  for(let i=0;i<n;i++)if(d[4*i+3]>45){
   const x=i%w,y=Math.floor(i/w);x0=Math.min(x,x0);x1=Math.max(x1,x);y0=Math.min(y,y0);y1=Math.max(y1,y);
  }
  if(x1<=x0||y1<=y0)return canvas;
  const out=document.createElement('canvas');out.width=x1-x0+1;out.height=y1-y0+1;
  out.getContext('2d').putImageData(pixels,-x0,-y0);return out;
 }
 async function prepare(source,auto){
  let url=source;
  if(typeof source!=='string'){
   if(!source||!source.type.startsWith('image/')||source.type==='image/svg+xml'||source.size>25000000)throw Error('২৫ এমবির মধ্যে ছবি দিন।');
   url=URL.createObjectURL(source);urls.add(url);
  }
  const img=new Image();
  if(!url.startsWith('blob:'))img.crossOrigin='anonymous';
  img.src=url;
  try{await img.decode()}catch{throw Error('ছবিটি পড়া যায়নি। JPG, PNG বা WebP দিন।')}
  const ratio=Math.min(1,1060/Math.max(img.naturalWidth,img.naturalHeight));
  let canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(img.naturalWidth*ratio));canvas.height=Math.max(1,Math.round(img.naturalHeight*ratio));
  canvas.getContext('2d',{willReadFrequently:true}).drawImage(img,0,0,canvas.width,canvas.height);
  canvas=fit(canvas,auto);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.86));
  if(!blob||!['image/webp','image/png'].includes(blob.type))throw Error('ছবি প্রস্তুত করা যায়নি।');
  const preview=URL.createObjectURL(blob);urls.add(preview);return {blob,preview,source};
 }
 function currentSource(side){
  const p=product(form.id);
  if(stages[side]?.source)return stages[side].source;
  if(photos[side]?.source)return photos[side].source;
  if(side==='front'&&D.photos(p).includes(form.original))return form.original;
  if(D.valid(p,form[side]))return form[side];
 }
 function syncFit(side){
  const button=q('#'+side+'Fit');
  button.hidden=false;
  button.disabled=!currentSource(side);
  syncBack();
 }
 function syncBack(){
  const present=!!currentSource('back');
  q('#makeBack').hidden=q('#backHint').hidden=present;
  q('#makeBack').disabled=!currentSource('front');
 }
 function clearBack(){
  stages.back?.set(null);q('#studio-back').hidden=true;
  form.back='';form.backHanger='';form.backIllustration=false;form.generatedBack=false;
  delete photos.back;refreshPhoto('back');
 }
 async function generateBack(){
  const source=currentSource('front'),type=q('#type').value,ticket=epoch;
  if(!source||busy||currentSource('back'))return;
  lock(true);msg('কাপড়ের রং ও প্যাটার্ন থেকে পেছনের নকশা তৈরি হচ্ছে…');
  try{
   const sample=stages.front?.source?await stages.front.backSource():{basis:await RailStudio.extract(source,'auto',28,type),finish:form.hanger||'wood'};
   if(ticket!==epoch)return;
   await setPhoto('back',sample,true);
   if(ticket!==epoch)return;
   if(!stages.back?.ready){clearBack();throw Error('পেছনের নকশা তৈরি হয়নি। আরেকটি ছবি বেছে নাও।')}
   q('#studio-back').scrollIntoView({block:'center'});
  }catch(e){if(ticket===epoch){msg(e.message,true);q('#notice').textContent=e.message}}
  finally{if(ticket===epoch)lock(false)}
 }
 function thumb(side,canvas,active,failed){
  if(!active||!form)return;
  const target=q('#'+side+'View');
  const button=q('#'+side+'Fit');
  button.disabled=!canvas&&!failed;
  if(side==='back')q('#clear').hidden=false;
  if(!canvas){target.textContent=failed?'আবার চেষ্টা করো':'সাজাচ্ছি…';return}
  let mini=target.querySelector('canvas');
  if(!mini){
   mini=document.createElement('canvas');mini.width=324;mini.height=400;
   mini.setAttribute('aria-label',side==='front'?'সামনের হ্যাঙ্গার প্রিভিউ':'পেছনের হ্যাঙ্গার প্রিভিউ');
   target.replaceChildren(mini);
  }
  const g=mini.getContext('2d');
  g.clearRect(0,0,324,400);g.drawImage(canvas,0,34,324,366);
  g.strokeStyle='#594c3d';g.lineWidth=3;g.beginPath();g.moveTo(152,13);
  g.bezierCurveTo(152,-1,172,-1,172,12);g.bezierCurveTo(172,21,162,19,162,27);
  g.lineTo(162,37);g.stroke();
 }
 async function fitSide(side){
  const source=currentSource(side);
  if(!source||busy)return;
  const ticket=epoch;
  if(stages[side]?.source)await stages[side].autoFit();
  else await setPhoto(side,source,true);
  if(ticket===epoch)q('#studio-'+side).scrollIntoView({block:'center'});
 }
 async function setPhoto(side,source,forceFit=false){
  if(!source)return;
  if(side==='front'&&(stages.back?.source?.basis||form.generatedBack)&&source!==currentSource('front'))clearBack();
  if(side==='back'&&!D.custom(source))form.generatedBack=!!source.basis;
  const ticket=epoch;
  lock(true);msg('ছবিটি সাজানো হচ্ছে…');q('#notice').textContent='';
  try{
   const host=q('#studio-'+side);
   if((forceFit||q('#auto').checked)&&window.RailStudio){
    host.hidden=false;
    const stage=stages[side]??=RailStudio.stage(host,(...args)=>thumb(side,...args),side);
    delete photos[side];
    form[side]='';refreshPhoto(side);
    const baked=D.custom(source)&&!!form[side==='front'?'hanger':'backHanger'];
    await stage.set(source,false,baked,q('#type').value);
    if(epoch!==ticket)return;
    syncBack();
    if(!stage.ready)throw Error('হ্যাঙ্গারের প্রিভিউ দেখে আবার চেষ্টা করো।');
    if(side==='back'){q('#clear').hidden=false;q('#clear').textContent=D.isPreviewBack(product(form.id),source)?'পেছনের নকশা সরান':'পেছনের ছবি সরান'}
    msg('হ্যাঙ্গারের প্রিভিউ দেখে সেভ করো।');return;
   }
   const r=await prepare(source,q('#auto').checked);
   if(epoch!==ticket)return;
   if(stages[side])stages[side].set(null);
   host.hidden=true;
   photos[side]=r;form[side]=r.preview;refreshPhoto(side);msg('ছবি দেখে সেভ করুন।');
  }catch(e){msg(e.message,true);q('#notice').textContent=e.message}
  finally{lock(false)}
 }
 function refreshPhoto(side){
  syncFit(side);
  const el=q('#'+side+'View');el.replaceChildren();
  const p=product(form.id),url=form[side];
  if(url&&(photos[side]?.preview===url||D.valid(p,url))){
   const img=new Image();img.src=url;img.alt=side==='front'?'সামনে':'পেছনে';el.append(img);
  }else el.textContent='＋';
  if(side==='back'){
   q('#clear').hidden=!form.back;
   q('#clear').textContent=(form.backIllustration||D.isPreviewBack?.(p,url))?'পেছনের নকশা সরান':'পেছনের ছবি সরান';
  }
 }
 const controls=(id,label)=>`<div class="photo"><strong>${label}</strong><div class="preview" id="${id}View"></div><label class="upload">ছবি আপলোড<input type="file" id="${id}File" accept="image/*" aria-label="${label}"></label><select id="${id}Select" aria-label="${label} ক্যাটালগ"></select><button type="button" id="${id}Fit" class="fit" aria-label="${label} AI দিয়ে হ্যাঙ্গারে বসাও">✦ AI দিয়ে হ্যাঙ্গারে বসাও</button></div>`;
 function labelPicks(){
  for(const select of ui.querySelectorAll('select')){
   if(!select.parentNode.classList.contains('picker')){
    const wrap=document.createElement('span');wrap.className='picker';
    const value=document.createElement('span');value.setAttribute('aria-hidden','true');
    select.before(wrap);wrap.append(value,select);
    select.addEventListener('change',()=>queueMicrotask(labelPicks));
   }
   select.previousSibling.textContent=select.selectedOptions[0]?.textContent||'—';
  }
 }
 function changeProduct(){
  const p=product(q('#product').value);
  if(!p)return;
  resetStages();form.id=p.id;
  const options=[...new Set(variants.filter(v=>v.product_id===p.id).map(v=>v.color))];
  if(!options.length)options.push(...(p.colors||[]));
  if(!options.length)options.push('Default');
  if(idx===-1){form.type=typeOf(p);form.color=options.find(c=>!cfg.items.some(x=>x.id===p.id&&D.eq(x.color,c)))||options[0];form.front=D.photos(p)[0]||'';form.back='';photos={}}
  if(idx===-1&&options.length>1)form.front='';
  if(!options.includes(form.color))options.unshift(form.color);
  q('#color').replaceChildren(...options.map(c=>new Option(c,c)));q('#color').value=form.color;
  q('#type').value=form.type;
  for(const side of ['front','back']){
   q('#'+side+'Select').replaceChildren(new Option('ক্যাটালগ থেকে…',''),...D.photos(p).map((src,i)=>new Option('ছবি '+(i+1),src)));
   refreshPhoto(side);
  }
  if(idx<0&&options.length===1&&form.front&&D.art(p,form.color,form.front)<0&&q('#auto').checked&&window.RailStudio)setPhoto('front',form.front);
  labelPicks();q('#stock').textContent=p.is_active?'স্টক ও সাইজ ক্যাটালগ থেকে আসবে।':'এই পণ্যটি এখন নিষ্ক্রিয়।';
 }
 function open(i){
  reset();idx=i;form=i<0?{first:!cfg.items.length}:{...cfg.items[i]};msg('প্রতি রঙের জন্য একই পোশাকের সামনের ও পেছনের ছবি দিন।');
  q('#list').hidden=q('#actions').hidden=true;q('#editor').hidden=false;
  q('#editor').innerHTML=`<div class="fields">
   <label class="full">ক্যাটালগের পণ্য<select id="product" ${i>=0?'disabled':''}></select></label>
   <label>ধরন<select id="type"><option value="shirt">শার্ট</option><option value="tee">টি-শার্ট</option><option value="pants">প্যান্ট / জিন্স</option></select></label>
   <label>রঙ<select id="color" ${i>=0?'disabled':''}></select></label></div>
   <p id="stock"></p>
   <label class="check"><input type="checkbox" id="auto" checked> ছবি বাছলেই হ্যাঙ্গারে অটো ফিট</label>
   <p>পোশাকের ধরন মিলিয়ে ছবি দিন। ভাঁজ বা হাত থেকে গেলে নিচে নতুন আকৃতি বানাতে পারবেন।</p>
   <div class="images">${controls('front','সামনের ছবি')}${controls('back','পেছনের ছবি (ঐচ্ছিক)')}</div>
   <button type="button" id="makeBack" class="fit">✦ AI দিয়ে পেছনের ছবি বানাও</button>
   <p id="backHint">সামনের কাপড় থেকে আনুমানিক নকশা তৈরি হবে। আসল ছবি থাকলে উপরে সেটা দিন।</p>
   <div id="studio-front" hidden></div><div id="studio-back" hidden></div>
   <button id="clear" class="danger">পেছনের ছবি সরান</button>
   <label class="check"><input type="checkbox" id="first" ${form.first?'checked':''}> খোলার সময় এই পোশাক সামনে রাখুন</label>
   <div id="notice" role="alert"></div>
   <div class="buttons"><button id="cancel">বাতিল</button><button class="primary" id="save">সেভ করুন</button></div>`;
  const select=q('#product');
  const choices=products.filter(p=>p.id===form.id||p.is_active);
  select.replaceChildren(...choices.map(p=>new Option(p.name+' · '+(p.sku||p.id.slice(0,6)),p.id)));
  if(i>=0)select.value=form.id;
  select.onchange=changeProduct;
  q('#color').onchange=()=>{resetStages();form.color=q('#color').value;photos={};form.front='';form.back='';refreshPhoto('front');refreshPhoto('back');msg('রঙ বদলেছে। মিলিয়ে ছবিগুলো আবার বেছে নিন।')};
  q('#clear').onclick=clearBack;
  q('#makeBack').onclick=generateBack;
  for(const side of ['front','back']){
   q('#'+side+'Fit').onclick=()=>fitSide(side);
   q('#'+side+'File').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)setPhoto(side,f)};
   q('#'+side+'Select').onchange=e=>{const u=e.target.value;e.target.value='';if(u)setPhoto(side,u)};
  }
  q('#cancel').onclick=()=>{reset();render();msg('কোনো পরিবর্তন করা হয়নি।')};
  q('#save').onclick=publish;changeProduct();
  q('#auto').onchange=q('#type').onchange=async e=>{
   if(e.target===q('#type')&&(stages.back?.source?.basis||form.generatedBack))clearBack();
   for(const side of ['front','back']){
    syncFit(side);
    const src=stages[side]?.source||photos[side]?.source;
    if(src&&!src.basis)await setPhoto(side,src);
   }
  };
  mount.scrollIntoView({block:'start'});
 }
 async function upload(photo){
  if(photo.saved)return photo.saved;
  const path='rail/'+crypto.randomUUID()+(photo.blob.type==='image/webp'?'.webp':'.png');
  const store=db.storage.from('product-images');
  const {error}=await store.upload(path,photo.blob,{contentType:photo.blob.type,cacheControl:'31536000',upsert:false});
  if(error)throw error;
  photo.saved=store.getPublicUrl(path).data.publicUrl;return photo.saved;
 }
 function publish(){return run(async()=>{
  const p=product(form.id);
  if(!p)throw Error('আগে Products থেকে পণ্য যোগ করুন।');
  if(cfg.items.some((x,i)=>i!==idx&&x.id===form.id&&D.eq(x.color,form.color)))throw Error('এই রঙ আগেই আছে। সম্পাদনা থেকে পরিবর্তন করুন।');
  if(idx<0&&!stages.front?.source&&!photos.front&&D.valid(p,form.front)&&D.art(p,form.color,form.front)<0&&q('#auto').checked&&window.RailStudio){
   await setPhoto('front',form.front);
   if(stages.front?.ready)msg('প্রিভিউ তৈরি হয়েছে। দেখে সেভ করো।');
   return;
  }
  if(currentSource('front')&&currentSource('front')===currentSource('back'))throw Error('দুই পাশের জন্য আলাদা ছবি দিন।');
  for(const side of ['front','back'])if(stages[side]?.source){
   photos[side]=await stages[side].snapshot();
  }
  if(!photos.front&&!D.valid(p,form.front))throw Error('সামনের ছবিটি দিন।');
  if(idx<0&&!photos.front&&D.art(p,form.color,form.front)<0&&q('#auto').checked){
   const r=await prepare(form.front,true);
   photos.front=r;form.front=r.preview;refreshPhoto('front');
  }
  const x={...form,type:q('#type').value,first:q('#first').checked};
  for(const side of ['front','back'])if(photos[side]){
   const source=photos[side].source;
   if(side==='back')x.generatedBack=!!(photos.back.generated||form.generatedBack&&D.custom(source));
   x[side+'Illustration']=!!(photos[side].preview===true||D.isPreviewBack(p,source)||(form[side+'Illustration']&&D.custom(source)));
   x[side]=await upload(photos[side]);
   x[side==='front'?'hanger':'backHanger']=photos[side].finish||'';
   if(side==='front')x.original=D.photos(p).includes(photos.front.source)?photos.front.source:'';
  }
  const items=cfg.items.map(old=>x.first?{...old,first:false}:old);
  if(idx<0)items.push(x);else items[idx]=x;
  await save({...cfg,items});
 })}
 window.RailEditor={upload,disconnect(){db=null;reset()},connect(client){
  db=client;
  const shell=document.getElementById('adminApp');
  const show=()=>{if(!shell.hidden&&shell.dataset.adminView==='wardrobe')load()};
  if(!mount.dataset.bound){
   mount.dataset.bound='1';
   new MutationObserver(show).observe(shell,{attributes:true,attributeFilter:['data-admin-view']});
  }
  show();
 }};
})();
