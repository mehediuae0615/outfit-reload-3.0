// OR Photo Studio — admin only. All model output stays editable before review.
(()=>{
'use strict';
const samples=[
 ['Shirts','Harbor Oxford Shirt',1390,'Blue, White, Navy','ফুল হাতা, ভাঁজ করা কাফ। ডেনিমের সঙ্গে পরতে পারো।'],
 ['Shirts','Coast Camp Shirt',1190,'Sage, Cream','খোলা কলার আর হাফ হাতা। ছুটির দিনে চিনোর সঙ্গে মানাবে।'],
 ['T-Shirts','Echo Oversized Tee',790,'Maroon, Black, White','ঢিলেঢালা টি-শার্ট। কার্গো বা ডেনিমের সঙ্গে পরতে পারো।'],
 ['Jackets','Metro Bomber Jacket',2490,'Black, Olive','জিপ দেওয়া বোম্বার জ্যাকেট। সাদা টি-শার্টের ওপর পরতে পারো।'],
 ['Pants','Field Cargo Pants',1650,'Olive, Black, Khaki','পাশে পকেটসহ ঢিলেঢালা কার্গো প্যান্ট।'],
 ['Jeans','Stone Relaxed Jeans',1790,'Blue, Black','রিল্যাক্সড ফিট জিন্স। ক্যাজুয়াল শার্টের সঙ্গে মানাবে।'],
 ['Watches','Alba Classic Watch',1690,'Brown, Black','গোল ডায়াল আর সরু স্ট্র্যাপের ক্লাসিক ঘড়ি।'],
 ['Shoes','Court Low Sneakers',2190,'Cream, White','লো টপ স্নিকার্স। জিন্স ও চিনোর সঙ্গে পরতে পারো।'],
 ['Perfumes','Dusk Blue Perfume',1490,'Blue','চৌকো বোতল ও কালো ক্যাপের পারফিউম।'],
 ['Shirts','Pier Check Shirt',1450,'Navy, Brown','চেক প্যাটার্নের ফুল হাতা শার্ট। সাদা টি-শার্টের ওপরও পরতে পারো।'],
 ['Shirts','Dune Stripe Shirt',1290,'Beige, White','লম্বা স্ট্রাইপের হাফ হাতা শার্ট। একরঙা প্যান্টের সঙ্গে মানাবে।'],
 ['T-Shirts','Club Polo Tee',990,'Green, Black, Navy','কলারে হালকা বর্ডার দেওয়া পোলো টি-শার্ট।'],
 ['Jackets','Ridge Trucker Jacket',2690,'Brown, Black','কলার আর বুকপকেটসহ ট্রাকার জ্যাকেট।'],
 ['Pants','Avenue Pleated Trousers',1590,'Charcoal, Navy','ফরমাল শার্টের সঙ্গে পরার জন্য প্লিট দেওয়া ট্রাউজার।'],
 ['Pants','Drift Wide Chinos',1490,'Beige, Olive','চওড়া কাটের ব্যাগি চিনো। স্নিকার্সের সঙ্গে মানাবে।'],
 ['Watches','Arc Steel Watch',1990,'Silver, Black','গাঢ় ডায়ালের চেইন ঘড়ি। ফরমাল পোশাকের সঙ্গে মানাবে।'],
 ['Sunglasses','Amber Square Shades',790,'Brown, Black','চওড়া ফ্রেমের সানগ্লাস।'],
 ['Sunglasses','Noir Street Shades',890,'Black, Brown','সামান্য গোল কোণের ক্লাসিক সানগ্লাস।']
];
const groups=[
 [/টি[\s-]*শার্ট|টিশাট|পোলো|t[\s-]*shirts?|\btees?\b|polo/gi,[2,11]],
 [/সানগ্লাস|চশমা|sunglass(?:es)?|shades/gi,[16,17]],
 [/শার্ট|শাট|shirts?/gi,[0,1,9,10]],
 [/জিন্স|jeans?/gi,[5]],
 [/জ্যাকেট|জেকেট|jackets?/gi,[3,12]],
 [/প্যান্ট|পেন্ট|ট্রাউজার|pants?|trousers?|chinos?/gi,[4,13,14]],
 [/ঘড়ি|ঘড়ি|watch(?:es)?/gi,[6,15]],
 [/জুতা|স্নিকার|shoes?|sneakers?/gi,[7]],
 [/পারফিউম|পারফিউমস|perfumes?/gi,[8]]
];
const url=i=>'https://mehediuae0615.github.io/outfit-reload-3.0/catalog/studio/item-'+String(i).padStart(2,'0')+'.webp';
const digits=s=>String(s).replace(/[০-৯]/g,c=>c.charCodeAt(0)-2534).replace(/(\d),(?=\d{3}\b)/g,'$1');
const bn=n=>Number(n).toLocaleString('bn-BD');
const amount=n=>'৳'+bn(n);
const sizes=cat=>({Shoes:'40, 41, 42, 43',Jeans:'30, 32, 34, 36',Pants:'30, 32, 34, 36',Watches:'One Size',Sunglasses:'One Size',Perfumes:'One Size'}[cat]||'M, L, XL');
function parse(prompt){
 const t=digits(prompt.toLowerCase()).replace(/একটা|একটি|দুইটা|দুইটি|দুটো|তিনটা|তিনটি|চারটা|চারটি|পাঁচটা|পাঁচটি|ছয়টা|ছয়টা|দশটা/g,x=>(x.startsWith('দশ')?10:{এ:1,দ:2,ত:3,চ:4,প:5,ছ:6}[x[0]])+'টা');
 const found=[];
 for(const [pattern,ids] of groups){
  for(const m of t.matchAll(pattern)){
   if(found.some(f=>f.pos<=m.index&&f.end>m.index))continue;
   found.push({pos:m.index,end:m.index+m[0].length,ids});
  }
 }
 found.sort((a,b)=>a.pos-b.pos);
 if(!found.length)found.push({pos:t.length,end:t.length,ids:[0,1,9,10]});
 const list=[];
 let last=0;
 for(const {pos,end,ids} of found){
  const pre=t.slice(last,pos);last=end;
  const style=pre.slice(-36);
  let options=ids;
  if(ids[0]===0)options=/হাফ|half|short/.test(style)?[1,10]:/ফুল|full|long/.test(style)?[0,9]:/চেক|check/.test(style)?[9]:/স্ট্রাইপ|stripe/.test(style)?[10]:ids;
  if(ids[0]===4)options=/ফরমাল|ফর্মাল|formal/.test(style)?[13]:/ব্যাগি|ব্যাগী|baggy|চিনো/.test(style)?[14]:/কার্গো|cargo/.test(style)?[4]:ids;
  if(ids[0]===2&&/polo|পোলো/.test(t.slice(Math.max(0,pos-10),end)))options=[11];
  const counts=Array.from(pre.matchAll(/(\d+)\s*(টা|টি|খানা|pcs?\b|pieces?\b)/g));
  const after=!counts.length&&t.slice(end).match(/^\s*(\d+)\s*(?:টা|টি|pcs?\b)/);
  if(after)last+=after[0].length;
  const count=Number(counts.at(-1)?.[1]||after?.[1]||pre.match(/(?:^|\badd\s+|\bcreate\s+)(\d+)\s*(?:new |full |half |casual )?$/)?.[1]||1);
  if(count<1||list.length+count>10)throw Error('একবারে ১ থেকে ১০টি পণ্য তৈরি করা যাবে।');
  for(let i=0;i<count;i++)list.push(options[i%options.length]);
 }
 const price=t.match(/(?:দাম|প্রাইস|প্রাইজ|price|৳|bdt)\s*[:=]?\s*(\d+)/)?.[1]||t.match(/(\d+)\s*টাকা/)?.[1];
 const stock=t.match(/(?:স্টক|stock)\s*[:=]?\s*(\d+)/)?.[1];
 const days=t.match(/(\d+)\s*(?:দিন|days?)/)?.[1];
 const sale=t.match(/(?:অফার|সেল|sale|offer)\s*(?:price|দাম|প্রাইস)?\s*[:=৳]?\s*(\d+)(?!\d)(?!\s*(?:দিন|day|%))/)?.[1];
 const percent=Number(t.match(/(\d+)\s*%/)?.[1]||0);
 const colors=[[/কালো|\bblack\b/,'Black'],[/সাদা|\bwhite\b/,'White'],[/নীল|\bblue\b/,'Blue'],[/লাল|\bred\b/,'Red'],[/সবুজ|\bgreen\b/,'Green'],[/নেভি|\bnavy\b/,'Navy'],[/বাদামি|\bbrown\b/,'Brown']].filter(([r])=>r.test(t)).map(x=>x[1]);
 const fit=[...new Set((t.match(/\b(?:xs|s|m|l|xl|xxl|xxxl)\b/g)||[]).map(s=>s.toUpperCase()))];
 return {list,price,stock,days,sale,percent,colors,fit};
}
const intent=s=>/(?:[০-৯0-9]+\s*(?:টা|টি).*(?:দে|দাও|রাখ)|যোগ|অ্যাড|এড|অ্যাড্|বানাও|বানিয়ে|বানিয়ে|বানা|তৈরি|তৈরী|আপলোড|লিস্ট কর|\b(?:create|add|upload|list new|make)\b)/i.test(s)&&
 (groups.some(([r])=>new RegExp(r.source,'i').test(s))||/পণ্য|পন্য|প্রোডাক্ট|প্রডাক্ট|products?|items?/i.test(s))&&!/ক্যাটাগরি যোগ|ক্যাটাগরি অ্যাড|add category|র‍্যাক|কার্ট|to cart/i.test(s);
const text=(v,n)=>typeof v==='string'?v.replace(/[<>]/g,'').trim().slice(0,n):'';
const optionList=a=>Array.isArray(a)?a.filter(x=>typeof x==='string'||typeof x==='number').map(v=>text(String(v),40)).filter(Boolean).join(', '):'';
const val=(x,alt)=>Number.isInteger(x)&&x>=0?x:alt;
const names=['','North','Brook','Atlas','Cove','Vale','Lake','Delta','Haven','Bay'];
function plan(local,raw){
 const valid=Array.isArray(raw)&&raw.length>0&&raw.length<=10&&raw.every(d=>Number.isInteger(d?.template)&&samples[d.template]);
 const smart=valid&&(raw.length===local.list.length||local.list.length===1);
 const seq=smart?raw:local.list.map(template=>({template}));
 const seen=new Map();
 const drafts=seq.map(d=>{
  const i=d.template,[category,label,base,palette,copy]=samples[i];
  const count=seen.get(i)||0;seen.set(i,count+1);
  const name=text(d.name,150)||[names[count],label].filter(Boolean).join(' ');
  const price=val(d.price,Number(local.price||base));
  const days=val(d.days,Number(local.days||0));
  const sale=val(d.sale,Number(local.sale||0))||(local.percent||days?Math.round(price*(1-(local.percent||10)/100)):'');
  return {id:crypto.randomUUID(),template:i,category,name,description:text(d.description,800)||copy,
   price,stock:val(d.stock,Number(local.stock??[10,15,14][seq.indexOf(d)%3])),days:days||'',sale,
   sizes:optionList(d.sizes)||local.fit.join(', ')||sizes(category),colors:optionList(d.colors)||local.colors.join(', ')||palette,photos:[]};
 });
 return {smart,drafts};
}
async function photo(file){
 if(file.size>17000000||!/^image\/(jpeg|png|webp|heic|heif)$/i.test(file.type))throw Error('১৭ এমবির মধ্যে JPG, PNG বা WebP ছবি দাও।');
 const img=new Image(),src=URL.createObjectURL(file);
 try{
  img.src=src;await img.decode();
  const k=Math.min(1,1440/Math.max(img.naturalWidth,img.naturalHeight));
  const c=document.createElement('canvas');c.width=Math.max(1,Math.round(img.naturalWidth*k));c.height=Math.max(1,Math.round(img.naturalHeight*k));
  const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);
  const blob=await new Promise(done=>c.toBlob(done,'image/jpeg',.86));c.width=c.height=1;
  if(!blob)throw Error();
  return {blob,src:URL.createObjectURL(blob),path:crypto.randomUUID()+'.jpg'};
 }catch{throw Error('ছবি খোলা যায়নি। JPG বা PNG দিয়ে আবার চেষ্টা করো।')}
 finally{URL.revokeObjectURL(src)}
}
const clean=a=>a.forEach(x=>URL.revokeObjectURL(x.src));
function create(tag,txt='',cls=''){
 const el=document.createElement(tag);el.textContent=txt;if(cls)el.className=cls;return el;
}
function button(title,fn,cls=''){
 const b=create('button',title,cls);b.type='button';b.onclick=fn;return b;
}
function fields(d){
 const grid=create('div','','grid');
 for(const [key,label,type,max] of [
  ['name','নাম','text',150],['price','দাম ৳','num',10000000],['stock','মোট স্টক','num',100000],
  ['sale','অফার ৳','num',9999999],['days','সেল কত দিন','num',365],
  ['sizes','সাইজ','text',300],['colors','রং','text',300],['description','বিবরণ','textarea',800]]){
  const l=create('label',label,type==='num'?'':'wide');
  const el=create(type==='textarea'?'textarea':'input');el.value=d[key];el.name=key;
  if(type==='num'){el.inputMode='numeric';el.pattern='[0-9০-৯]+';el.placeholder=['days','sale'].includes(key)?'ঐচ্ছিক':''}
  else el.maxLength=max;
  el.required=!['sale','days','description'].includes(key);
  el.oninput=()=>d[key]=el.value;
  l.append(el);grid.append(l);
 }
 return grid;
}
function check(d){
 const data={...d};delete data.photos;delete data.template;
 for(const k of ['price','stock','sale','days']){
  data[k]=String(d[k]).trim()===''?null:Number(digits(d[k]));
  if(data[k]!==null&&(!Number.isInteger(data[k])||data[k]<0))throw Error('দাম, স্টক আর দিন পূর্ণ সংখ্যায় দাও।');
 }
 if(!data.price||data.price>10000000||data.stock===null||data.stock>100000)throw Error('দাম বা স্টক ঠিক করে দাও।');
 if((data.sale!==null&&(!data.sale||data.sale>=data.price))||data.days>365||(data.days&&!data.sale))throw Error('অফারের দাম মূল দামের চেয়ে কম দাও। মেয়াদ সর্বোচ্চ ৩৬৫ দিন।');
 for(const k of ['colors','sizes']){
  const a=d[k].split(/[,،，]/).map(s=>s.trim()).filter(Boolean);
  if(!a.length||a.some(s=>s.length>40)||a.length>(k==='sizes'?15:10)||new Set(a.map(x=>x.toLowerCase())).size!==a.length)throw Error('সাইজ ও রং কমা দিয়ে আলাদা করে দাও। একই মান দুবার লিখিস না।');
  data[k]=a;
 }
 data.name=d.name.trim();
 if(!data.name||/[<>]/.test(data.name+data.description+data.colors+data.sizes))throw Error('নাম ও বিবরণ দেখে নাও। < > ব্যবহার করো না।');
 return data;
}
let active;
function close(){active?.dispose()}
function show(panel,client,guard,done,model){
 close();
 const {drafts,smart}=model;
 const host=create('div');host.style.cssText='position:absolute;inset:0;z-index:6;border-radius:inherit;overflow:hidden;background:#f6f7fc;display:block';
 const root=host.attachShadow({mode:'open'});
 const css=create('link');css.rel='stylesheet';css.href='product-studio.css?v=2';root.append(css);
 const shell=create('section'),head=create('header'),main=create('main'),foot=create('footer'),err=create('div','','error');
 shell.setAttribute('aria-label','ছবিসহ পণ্য তৈরি');err.setAttribute('role','alert');
 const status=create('small'),title=create('strong'),heading=create('div');
 heading.append(status,title);
 let locked=false,review=false,openIndex=0,alive=true,finished=false;
 const dispose=()=>{alive=false;drafts.forEach(d=>clean(d.photos));host.remove();behind.forEach(el=>el.inert=false);active=null};
 const exit=()=>{if(!locked&&(finished||confirm('খসড়া বন্ধ করলে সেভ না করা পরিবর্তন হারাবে। বন্ধ করবে?')))dispose()};
 active={dispose};head.append(heading,button('✕',exit,'exit'));shell.append(head,main,err,foot);root.append(shell);
 const behind=Array.from(panel.children);
 behind.forEach(el=>el.inert=true);
 panel.append(host);head.querySelector('button').focus({preventScroll:true});
 function lock(yes){locked=yes;head.inert=main.inert=foot.inert=yes;shell.setAttribute('aria-busy',String(yes))}
 function fail(msg){err.textContent=msg}
 function images(d,box,editable){
  box.replaceChildren();
  const pics=d.photos.length?d.photos:[{src:url(d.template)}];
  pics.forEach((p,i)=>{
   const wrap=create('div'),img=create('img');img.alt=d.name;img.src=p.src;
   img.onerror=()=>fail('ছবি লোড হয়নি। সংযোগ দেখে আবার চেষ্টা করো অথবা নিজের ছবি দাও।');
   wrap.append(img);
   if(editable&&d.photos.length)wrap.append(button('×',()=>{clean(d.photos.splice(i,1));images(d,box,true)},'remove'));
   box.append(wrap);
  });
  box.append(create('small',d.photos.length?'নিজের ছবি · '+bn(d.photos.length):'নমুনা ছবি','source'));
 }
 function editor(d,index){
  const card=create('details');card.open=index===openIndex;
  const summary=create('summary'),thumb=create('img'),meta=create('div'),name=create('b'),line=create('small');
  function sync(){thumb.src=d.photos[0]?.src||url(d.template);name.textContent=d.name;line.textContent=d.category+' · '+amount(digits(d.price))+' · স্টক '+digits(d.stock)}
  sync();meta.append(name,line);summary.append(thumb,meta);card.append(summary);
  const body=create('div','','inside'),gallery=create('div','','gallery');
  const style=create('label','ক্যাটাগরি ও ছবির ধরন'),select=create('select');
  samples.forEach(([cat,label],i)=>select.add(new Option(cat+' · '+label,i,false,i===d.template)));
  style.append(select);
  const form=fields(d);form.oninput=()=>sync();
  select.onchange=()=>{
   const i=Number(select.value),[category,label,price,colors,description]=samples[i];
   Object.assign(d,{template:i,category,name:label,colors,description,sizes:sizes(category),price,sale:'',days:''});
   for(const el of form.querySelectorAll('input,textarea'))el.value=d[el.name];
   images(d,gallery,true);sync();fail('');
  };
  const picker=create('input');picker.type='file';picker.accept='image/jpeg,image/png,image/webp,image/heic,image/heif';picker.multiple=true;picker.hidden=true;
  picker.onchange=async()=>{
   const files=Array.from(picker.files);picker.value='';if(!files.length||locked)return;
   if(d.photos.length+files.length>6)return fail('প্রতি পণ্যে সর্বোচ্চ ৬টি ছবি দাও।');
   lock(true);fail('ছবি প্রস্তুত হচ্ছে…');
   const next=[];
   try{for(const f of files)next.push(await photo(f));if(!alive){clean(next);return}
    d.photos.push(...next);images(d,gallery,true);sync();fail('');
   }catch(e){clean(next);fail(e.message)}finally{lock(false)}
  };
  images(d,gallery,true);
  gallery.addEventListener('click',sync);
  body.append(style,gallery,picker,button('＋ নিজের ছবি দাও · সর্বোচ্চ ৬টি',()=>picker.click(),'upload'),form);
  if(drafts.length>1)body.append(button('তালিকা থেকে বাদ দাও',()=>{clean(d.photos);drafts.splice(index,1);render(0)},'drop'));
  card.append(body);card.ontoggle=()=>{if(card.open){main.querySelectorAll('details[open]').forEach(other=>{if(other!==card)other.open=false});openIndex=index}};
  return card;
 }
 function render(index){
  openIndex=index;review=false;fail('');main.replaceChildren();foot.replaceChildren();
  status.textContent=smart?'OR AI   /   PRODUCT STUDIO':'OR   /   PRODUCT STUDIO';
  title.textContent=bn(drafts.length)+'টি পণ্যের খসড়া';
  main.append(create('p',(smart?'':'নমুনা থেকে সাজানো। ')+'নাম, দাম ও স্টক মিলিয়ে নাও। সাইজ ও রং কমা দিয়ে লিখলে স্টক সমানভাবে ভাগ হবে। নিজের ছবি দিলে নমুনা বদলে যাবে।','info'));
  drafts.forEach((d,i)=>main.append(editor(d,i)));
  const add=button('＋ আরও একটি',()=>{
   const i=samples.findIndex((_,i)=>!drafts.some(d=>d.template===i));
   drafts.push(plan({...parse(''),list:[i<0?0:i]},[]).drafts[0]);render(drafts.length-1);
  });
  if(drafts.length<10)main.append(add);
  foot.append(button('ছবিসহ যাচাই করো  →',preview,'primary'));
  main.scrollTop=0;if(index)main.querySelectorAll('details')[index]?.scrollIntoView({block:'start'});
 }
 function preview(){
  const rows=[],seen=new Set();
  for(let i=0;i<drafts.length;i++){
   try{const data=check(drafts[i]);if(seen.has(data.name.toLowerCase()))throw Error('প্রতিটি পণ্যে আলাদা নাম দাও।');seen.add(data.name.toLowerCase());rows.push(data)}
   catch(e){render(i);fail(bn(i+1)+' নম্বর পণ্য · '+e.message);return}
  }
  review=true;title.textContent='প্রকাশের আগে দেখে নাও';fail('');main.replaceChildren();foot.replaceChildren();
  const hasSample=drafts.some(d=>!d.photos.length);
  main.append(create('p','প্রতি সাইজ ও রঙে মোট স্টক ভাগ হবে। অফারের সময় এখন থেকে গণনা হবে।','info'));
  rows.forEach((p,i)=>{
   const card=create('article'),gallery=create('div','','gallery');images(drafts[i],gallery,false);
   const n=p.sizes.length*p.colors.length;
   card.append(gallery,create('b',p.name),create('small',p.category+' · '+amount(p.price)+(p.sale?' → '+amount(p.sale)+(p.days?' · '+bn(p.days)+' দিন':' · মেয়াদ ছাড়া'):'')),
    create('p',p.sizes.join(', ')+'  /  '+p.colors.join(', ')),create('small','স্টক '+bn(p.stock)+' · '+bn(n)+'টি অপশন'+(p.stock<n?' · '+bn(n-p.stock)+'টিতে স্টক থাকবে না':'')),create('p',p.description));
   main.append(card);
  });
  const confirmBox=create('label','','verify'),ok=create('input');ok.type='checkbox';
  confirmBox.append(ok,document.createTextNode(hasSample?'নমুনা ছবিসহ সব তথ্য আসল পণ্যের সঙ্গে মিলিয়ে দেখেছি।':'ছবি ও তথ্য মিলিয়ে দেখেছি।'));
  ok.onchange=()=>fail('');main.append(confirmBox);main.scrollTop=0;
  foot.append(button('ফিরে যাও',()=>render(openIndex)),button('খসড়া সেভ',()=>save(rows,false)),button('প্রকাশ করো',()=>ok.checked?save(rows,true):fail('আগে নিচের বক্সে ছবি ও তথ্য নিশ্চিত করো।'),'primary'));
 }
 async function save(rows,publish){
  if(locked||!review||!alive)return;
  lock(true);fail('সেভ হচ্ছে…');
  try{
   if(!guard())throw Error('অনুমতি নেই।');
   const storage=client.storage.from('product-images');
   const items=[];
   for(const [i,d] of drafts.entries()){
    const images=[];
    if(!d.photos.length){
     const img=new Image();img.src=url(d.template);
     try{await img.decode()}catch{throw Error('নমুনা লোড হয়নি। নিজের ছবি দাও অথবা আবার চেষ্টা করো।')}
     images.push(img.src);
    }
    for(const p of d.photos){
     if(!guard()||!alive)throw Error('অনুমতি পরীক্ষা করো।');
     if(!p.uploaded){
      const {error}=await storage.upload(p.path,p.blob,{contentType:'image/jpeg',upsert:false,cacheControl:'31536000'});
      if(error)throw Error('ছবি আপলোড হয়নি। সংযোগ ও অনুমতি দেখে আবার চেষ্টা করো।');
      p.uploaded=true;
     }
     images.push(storage.getPublicUrl(p.path).data.publicUrl);
    }
    items.push({...rows[i],images});
   }
   if(!alive||!guard())throw Error('অনুমতি পরীক্ষা করো।');
   const {data,error}=await client.rpc('or_add_photo_products',{items,publish});
   if(error){
    if(/duplicate|unique/i.test(error.message))throw Error('এই নাম বা পণ্য আগেই সেভ হয়েছে। পণ্যের তালিকা দেখে নাও।');
    if(/bulk discount/.test(error.message))throw Error('স্টোরজুড়ে ছাড় চলছে। আপাতত খসড়া সেভ করো।');
    if(/permission/i.test(error.message))throw Error('AI-এর পণ্য যোগ করার অনুমতি পরীক্ষা করো।');
    throw Error('ফল নিশ্চিত করা যায়নি। পণ্যের তালিকা দেখে নাও।');
   }
   if(!Array.isArray(data)||data.length!==items.length)throw Error('পণ্যের তালিকায় সেভ হয়েছে কি না দেখে নাও।');
   if(!alive)return;
   finished=true;dispose();done(data,publish);
  }catch(e){fail(e.message||'আবার চেষ্টা করো।')}finally{lock(false)}
 }
 render(0);
}
window.ORProductStudio={intent,close,async open(panel,client,request,guard,done,quick=false){
 if(!guard())throw Error('পণ্য যোগ করার অনুমতি পরীক্ষা করো।');
 const local=parse(request);
 let raw;
 if(!quick){
  try{
   const {data}=await client.functions.invoke('or-product-planner',{body:{prompt:request},signal:AbortSignal.timeout(18000)});
   raw=data?.drafts;
  }catch{/* The local template editor also works without the model. */}
 }
 if(guard())show(panel,client,guard,done,plan(local,raw));
}};
})();
