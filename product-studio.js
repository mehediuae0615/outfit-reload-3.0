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
 const data={...d};delete data.photos;delete data.template;delete data.visual;delete data.job;delete data.fabric;delete data.wall;delete data.pattern;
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

function updateStyle(d,p){
 for(const field of ['fabric','wall'])if(/^#[0-9a-f]{6}$/i.test(p[field]))d[field]=p[field];
 if(Number.isInteger(p.pattern)&&p.pattern>=0&&p.pattern<4)d.pattern=p.pattern;
}
// Local colour studies use only the built-in catalog artwork.
function instant(d,apply,fail){
 const panel=create('details','','instant'),body=create('div'),canvas=create('canvas'),control=create('div','','pair');
 const garment=[0,1,2,3,4,5,9,10,11,12,13,14].includes(d.template);
 const swatches={cream:'#f3e9d6',charcoal:'#494950',olive:'#747652',beige:'#d7be9a',white:'#f2f0e9',navy:'#233967',black:'#303034',sage:'#87977c',maroon:'#80323c',blue:'#396eab',green:'#285c48',brown:'#824f39',red:'#ae3045',grey:'#81838b',gray:'#81838b',teal:'#297678',mint:'#9bcebd',pink:'#d78fa6',yellow:'#e3b338',purple:'#634681',lavender:'#a59aca'};
 function pigment(title,value){
  const l=create('label',title),i=create('input');i.type='color';i.value=value;i.oninput=paint;l.append(i);control.append(l);return i;
 }
 const first=d.colors.split(',')[0].trim().toLowerCase();
 const cloth=pigment('কাপড়',d.fabric||swatches[first]||'#324e70'),wall=pigment('পেছনের রং',d.wall||'#efece6');
 if(!garment)cloth.parentElement.hidden=true;
 const type=create('select');type.setAttribute('aria-label','প্যাটার্ন');
 for(const label of ['আসল টেক্সচার','সরু স্ট্রাইপ','চেক','চওড়া স্ট্রাইপ'])type.add(new Option(label,label));
 type.selectedIndex=garment?d.pattern||0:0;type.onchange=paint;type.hidden=!garment;
 const pick=button('এই ছবিটা নাও',async()=>{
  if(!src||d.photos.length>=6)return fail('একটি ছবি বাদ দিয়ে চেষ্টা করো।');
  pick.disabled=true;
  try{
   const blob=await new Promise(done=>canvas.toBlob(done,'image/jpeg',.94));
   if(!blob)throw Error();
   const p=await photo(blob);p.generated=true;apply(p);
  }catch{fail('ছবি রাখা যায়নি। আবার চেষ্টা করো।')}finally{pick.disabled=false}
 },'primary');
 pick.disabled=true;
 let src,mask,mid;
 const rgb=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16));
 const clamp=x=>Math.min(1,Math.max(0,x));
 function paint(){
  if(!src)return;
  const ctx=canvas.getContext('2d'),dst=ctx.createImageData(canvas.width,canvas.height),out=dst.data;
  d.wall=wall.value;d.fabric=cloth.value;d.pattern=type.selectedIndex;
  const shade=rgb(cloth.value),bg=rgb(wall.value),style=type.selectedIndex;
  for(let j=0;j<mask.length;j++){
   const i=4*j,x=j%canvas.width,y=Math.floor(j/canvas.width);
   const luminosity=.3*src[i]+.58*src[i+1]+.12*src[i+2],blend=mask[j];
   const delta=luminosity-mid;
   const line=(v,n)=>clamp((n*.12-Math.abs((v+n*.5)%n-n*.5))*.95);
   const offset=Math.sin(y*.04)*1.5+delta*.026;
   const stripe=!style?0:style===1?line(x+offset,12)*.55:style===2?(line(x+offset,25)+line(y+offset,25))*.32:line(x+offset,40)*.7;
   for(let c=0;c<3;c++){
    const key=shade[c]+stripe*(shade[c]>156?55-shade[c]:212-shade[c]);
    const lit=delta<0?key*Math.pow(Math.max(.01,luminosity/mid),.78):key+delta*(.5+.48*(1-key/255));
    const value=garment?lit:src[i+c];
    const wallValue=bg[c]*(.99+Math.min(.03,(luminosity-225)*.0022));
    out[i+c]=blend*value+(1-blend)*wallValue;
   }
   out[i+3]=255;
  }
  ctx.putImageData(dst,0,0);
 }
 panel.ontoggle=async()=>{
  if(!panel.open||src)return;
  const img=new Image();img.crossOrigin='anonymous';img.src=url(d.template);
  try{
   await img.decode();canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
   const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0);
   src=ctx.getImageData(0,0,canvas.width,canvas.height).data;mask=new Float32Array(src.length/4);
   const hist=new Uint32Array(256),base=d.template>=9?[244,236,227]:[230,224,220];let n=0;
   for(let j=0;j<mask.length;j++){
    const i=4*j,r=src[i],g=src[i+1],b=src[i+2],diff=Math.hypot(r-base[0],g-base[1],b-base[2]);
    const limit=[1,14,10].includes(d.template)?21:garment?46:24;
    const a=clamp((diff-limit)/18);mask[j]=a*a*(3-2*a);
    if(a>.72){hist[Math.round(r*.3+g*.58+b*.12)]++;n++}
   }
   let k=0;mid=0;while(mid<254&&(k+=hist[mid])<n*.5)mid++;mid=Math.max(15,mid);
   paint();pick.disabled=false;
  }catch{src=null;fail('নমুনা লোড হয়নি। আবার চেষ্টা করো।')}
 };
 const summary=create('summary',garment?'রং ও প্যাটার্ন এখনই দেখো':'পেছনের রং এখনই দেখো');
 body.append(create('small','নমুনা ছবিতে কাজ হবে। তথ্য ও নিজের আপলোড করা ছবি বদলাবে না।'),canvas,control,type,pick);
 panel.append(summary,body);
 panel.addEventListener('refresh',()=>{
  if(d.fabric)cloth.value=d.fabric;
  if(d.wall)wall.value=d.wall;
  type.selectedIndex=garment?d.pattern||0:0;
  panel.open=true;paint();
 });
 return panel;
}


const fallbackVisual=d=>'Studio product photograph of a single '+d.colors.split(',')[0].trim()+' '+d.name+', centered, whole item visible, fine detail, soft lighting, neutral background, no lettering.';
const describe=d=>({template:d.template,fabric:d.fabric,wall:d.wall,pattern:d.pattern,name:d.name,category:d.category,price:d.price,sale:d.sale,days:d.days,stock:d.stock,sizes:d.sizes,colors:d.colors,description:d.description,visual:d.visual||fallbackVisual(d)});
const timeout=async(client,body)=>{
 const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),29000);
 try{
  const {data,error}=await client.functions.invoke('or-studio-chat',{body,signal:abort.signal});
  if(error||!data)throw Error('সংযোগ পাওয়া যায়নি। আবার চেষ্টা করো।');
  return data;
 }finally{clearTimeout(timer)}
};
function updateDrafts(current,patches){
 if(!Array.isArray(patches)||!patches.length)throw Error('কোন পরিবর্তনটি চাও আরেকটু বুঝিয়ে বলো।');
 const next=current.map(d=>({...d})),modified=new Set();
 let focus=null;
 for(const p of patches){
  const idx=p.row-1,isNew=p.row===0;
  if(!Number.isInteger(p.row)||(!isNew&&(!current[idx]||modified.has(idx))))throw Error('কোন পণ্যটা বোঝাচ্ছো? খসড়ার নম্বর দিয়ে বলো।');
  if(!isNew)modified.add(idx);
  if(p.remove===true){if(!isNew)next[idx]=null;continue}
  const valid=Number.isInteger(p.template)&&!!samples[p.template];
  if(isNew&&!valid)throw Error('কোন ক্যাটাগরির পণ্য তৈরি করব?');
  const d=isNew?plan({...parse(''),list:[p.template]},[]).drafts[0]:next[idx];
  if(isNew)next.push(d);
  if(valid){d.template=p.template;d.category=samples[p.template][0]}
  if(!focus)focus=d;
  updateStyle(d,p);
  for(const key of ['name','description','visual']){
   const v=text(p[key],key==='name'?150:key==='visual'?600:800);if(v)d[key]=v;
  }
  for(const key of ['sizes','colors']){
   const v=optionList(p[key]);if(v)d[key]=v;
  }
  for(const key of ['price','stock','sale','days']){
   if(Number.isInteger(p[key])&&p[key]>=0)d[key]=p[key]||(['days','sale'].includes(key)?'':0);
  }
  if(p.sale===0)d.days='';
 }
 const rows=next.filter(Boolean);
 if(!rows.length||rows.length>10)throw Error('একবারে ১–১০টি খসড়া রাখা যায়। বড় তালিকা কয়েক ধাপে তৈরি করো।');
 return {rows,index:Math.max(0,rows.indexOf(focus))};
}
const offline='AI এখন সাড়া দিচ্ছে না। আগের তথ্য ঠিক আছে। আবার বলো অথবা হাতে বদলে নাও।';
function chatTools(env){
 const {drafts,client,guard,main,foot,title,lock,fail,render,history}=env;
 const remember=(q,a)=>{history.push(q.slice(0,800),a.slice(0,450));if(history.length>4)history.splice(0,2)};
 function chat(idx){
  const form=create('form','','brief'),q=create('textarea'),send=create('button','পাঠাও');
  q.placeholder=drafts.length?'কী বদলাব? যেমন, দ্বিতীয়টার হাতা গুটিয়ে দাও…':'কী বানাব? নিজের ভাষায় বলো…';
  q.maxLength=3000;q.rows=1;q.setAttribute('aria-label','খসড়ার নির্দেশ');
  q.oninput=()=>{q.style.height='auto';q.style.height=Math.min(q.scrollHeight,104)+'px'};
  form.append(q,send);
  form.onsubmit=async e=>{
   e.preventDefault();const msg=q.value.trim();if(!msg||!guard()||env.busy())return;
   lock(true);fail('খসড়া সাজাচ্ছি…');
   try{
    const selected=env.index()+1;
    const r=await timeout(client,{prompt:msg,current:drafts.map(describe),selected,history});
    if(!guard()||!env.alive())return;
    if(r.issue)throw Error(offline);
    if(r.mode==='other')throw Error('এখানে খসড়ার কাজ করা যায়। স্টোরের অন্য কাজের জন্য মূল চ্যাটে বলো।');
    const response=text(r.reply,480);
    if(r.mode==='ask'){remember(msg,response);env.note(response);render(idx);return}
    if(r.mode!=='draft')throw Error(offline);
    const {rows,index}=updateDrafts(drafts,r.changes);
    const removed=drafts.filter(d=>!rows.some(n=>n.id===d.id));
    if(removed.length&&!confirm(removed.map(x=>x.name).join(', ')+' খসড়া থেকে বাদ দেব?')){fail('');return}
    removed.forEach(d=>clean(d.photos));
    drafts.splice(0,drafts.length,...rows);
    remember(msg,response);env.note(response||'খসড়া বদলানো হয়েছে।');render(index);
   }catch(e){fail(e.message||offline)}finally{lock(false)}
  };
  return form;
 }
 function lab(d,index){
  foot.classList.remove('withChat');title.textContent='নতুন ছবি · '+bn(index+1);fail('');main.replaceChildren();foot.replaceChildren();
  const input=create('textarea'),copy=create('div','','intro'),thumb=create('img'),details=create('div');
  thumb.src=d.photos[0]?.src||url(d.template);thumb.alt=d.name;
  details.append(create('b',d.name),create('small','আগের ছবি থাকবে। নতুনটা দেখে তারপর বেছে নাও।'));
  copy.append(thumb,details);input.maxLength=600;input.rows=5;input.value=d.visual||fallbackVisual(d);
  input.setAttribute('aria-label','ছবির বর্ণনা');input.oninput=()=>{d.visual=input.value;accept.checked=false};
  const change=create('textarea');change.rows=2;change.maxLength=1200;change.placeholder='যেমন, কালো কাঠের হ্যাঙ্গারে, পেছনে সাদা ইটের দেয়াল…';change.setAttribute('aria-label','ছবি কেমন হবে');
  const translate=button('বর্ণনা সাজিয়ে দাও',async()=>{
   if(!change.value.trim()||env.busy()||!guard())return;
   lock(true);fail('বর্ণনা তৈরি হচ্ছে…');
   try{
    const r=await timeout(client,{current:[{...describe(d),visual:input.value}],selected:1,prompt:'Only revise the photo prompt of this draft. Return mode draft, row 1, visual plus fabric, wall, pattern only. Details: '+change.value});
    if(!env.alive()||!guard())return;
    const visual=text(r.changes?.[0]?.visual,600);if(!visual)throw Error(text(r.reply,260)||offline);
    d.visual=input.value=visual;updateStyle(d,r.changes[0]);quick.dispatchEvent(new Event('refresh'));change.value='';accept.checked=false;fail('');
    quick.scrollIntoView({block:'start'});
   }catch(e){fail(e.message||offline)}finally{lock(false)}
  },'upload');
  const note=create('label','','verify'),accept=create('input');accept.type='checkbox';
  note.append(accept,document.createTextNode('এই বর্ণনা ফ্রি AI Horde-এ পাঠাতে রাজি। বর্ণনা ও তৈরি ছবি LAION-এর সঙ্গে শেয়ার হয়। ব্যক্তিগত তথ্য দিও না।'));
  const status=create('p','','info'),out=create('div','','result'),back=button('ফিরে যাও',()=>{if(candidate)clean([candidate]);render(index)}),generate=button('ছবি বানাও',run,'primary');
  const link=create('a','AI Horde-এর শর্ত ↗');link.href='https://aihorde.net/terms/';link.target='_blank';link.rel='noopener noreferrer';
  const guide=create('p','শুধু নিচের বর্ণনা যাবে। নিজের ছবি পাঠানো হবে না। ফ্রি সেবায় সময় লাগতে পারে।','info');
  change.placeholder='যেমন, নেভি শার্টে সরু স্ট্রাইপ, পেছনে হালকা বেইজ…';
  const wrap=create('div','','lab');const quick=instant(d,p=>{if(!env.alive()||!guard()||!main.contains(wrap)||env.busy()){clean([p]);return}if(candidate)clean([candidate]);candidate=p;apply(true)},fail);
  wrap.append(copy,create('b','ছবি কেমন হবে?'),change,translate,quick,guide,input,note,link);
  main.append(wrap,status,out);foot.append(back,generate);main.scrollTop=0;
  if(d.fabric||d.wall)quick.open=true;
  let candidate=null,task=null;
  const recover=button('আগের ছবির কিউ দেখো',()=>run(true),'upload');

  function rememberJob(job){
   d.job=job||null;recover.hidden=!job;
  }
  rememberJob(d.job);wrap.append(recover);
  const leave=button('অপেক্ষা না করে ফিরি',()=>{
   if(!task||!task.job)return;
   task.pause=true;env.photoBusy(false);render(index);
  });
  const stop=button('থামাও',()=>{
   if(!task)return;
   task.cancel=true;if(task.job)timeout(client,{action:'stop',job:task.job}).catch(()=>{});
   status.textContent='অনুরোধ থামানো হচ্ছে…';stop.disabled=true;
  },'drop');
  function apply(first){
   if(!candidate||d.photos.length>=6)return fail('একটি ছবি বাদ দিয়ে আবার চেষ্টা করো।');
   if(first)d.photos.unshift(candidate);else d.photos.push(candidate);
   candidate=null;render(index);
  }
  async function run(resume=false){
   resume=resume===true&&!!d.job;
   if(task||!guard())return;
   if(!resume&&(!accept.checked||input.value.trim().length<8))return fail('বর্ণনা দেখে সম্মতির ঘরে টিক দাও।');
   if(!resume&&d.job)return fail('আগের কিউটি আগে দেখে নাও অথবা থামাও।');
   if(d.photos.length>=6)return fail('আগে একটি ছবি বাদ দাও।');
   fail('');task={cancel:false};wrap.inert=true;env.photoBusy(true);out.replaceChildren();
   if(candidate){clean([candidate]);candidate=null}
   status.textContent='ছবির অনুরোধ পাঠাচ্ছি…';foot.replaceChildren(stop);stop.disabled=false;
   status.scrollIntoView({block:'nearest'});
   try{
    const data=resume?{job:d.job}:await timeout(client,{action:'generate',share:true,visual:input.value.trim()});
    if(!data.job)throw Error(data.issue==='prompt'?'ব্যক্তিগত তথ্য ছাড়া শুধু পণ্যের বর্ণনা দাও।':'ছবির ফ্রি সেবা এখন ব্যস্ত বা অনুপলব্ধ। পরে চেষ্টা করো।');
    task.job=data.job;rememberJob(task.job);foot.prepend(leave);
    if(task.cancel||!env.alive()){timeout(client,{action:'stop',job:task.job}).catch(()=>{});return}
    const start=Date.now();let delay=3200;
    while(env.alive()&&guard()&&!task.cancel&&!task.pause){
     await new Promise(done=>setTimeout(done,delay));
     if(task.pause||task.cancel||!env.alive()||!guard())return;
     if(Date.now()-start>300000){throw Error('কিউয়ে ভিড়। আগের ছবির কিউ দেখো চাপলে অপেক্ষা চালু হবে।')}
     const result=await timeout(client,{action:'check',job:task.job});
     if(task.pause||task.cancel||!env.alive()||!guard())return;
     if(result.waiting||result.issue==='wait'){
      const pos=Number(result.position);
      status.textContent=pos>0?'কিউতে অবস্থান '+bn(pos)+' · অপেক্ষা করছি…':'ছবি তৈরি হচ্ছে…';
      delay=pos>100?22000:result.issue==='wait'?13000:Math.min(11000,delay+1600);continue;
     }
     if(result.image||['expired','failed','format'].includes(result.issue))rememberJob(null);
     if(!result.image)throw Error('ছবি পাওয়া যায়নি। অন্য বর্ণনা দিয়ে চেষ্টা করো।');
     const bytes=Uint8Array.from(atob(result.image),c=>c.charCodeAt(0));
     const type=bytes[0]===255?'image/jpeg':bytes[0]===137?'image/png':'image/webp';
     candidate=await photo(new Blob([bytes],{type}));candidate.generated=true;
     if(task.pause||task.cancel||!env.alive()){clean([candidate]);candidate=null;return}
     const img=create('img');img.alt='তৈরি ছবি';img.src=candidate.src;
     status.textContent='ছবি মিলিয়ে দেখো। এখনও সেভ হয়নি।';
     out.append(img,button('প্রথম ছবি করো',()=>apply(true),'primary'));
     if(d.photos.length)out.append(button('শেষে যোগ করো',()=>apply(false)));
     out.scrollIntoView({block:'end'});generate.textContent='আবার বানাও';break;
    }
   }catch(e){status.textContent=e.message||'আবার চেষ্টা করো।'}
   finally{if(task.pause)return;if(task.cancel)rememberJob(null);if(task.cancel)status.textContent='থামানো হয়েছে।';task=null;wrap.inert=false;env.photoBusy(false);accept.checked=false;foot.replaceChildren(back,generate)}
  }
 }
 return {chat,lab};
}

let active;
function close(){active?.dispose()}
function show(panel,client,guard,done,model){
 close();
 const {drafts,smart}=model;let note=model.note;
 const host=create('div');host.style.cssText='position:absolute;inset:0;z-index:6;border-radius:inherit;overflow:hidden;background:#f6f7fc;display:block';
 const root=host.attachShadow({mode:'open'});
 const css=create('link');css.rel='stylesheet';css.href='product-studio.css?v=4';root.append(css);
 const shell=create('section'),head=create('header'),main=create('main'),foot=create('footer'),err=create('div','','error');
 shell.setAttribute('aria-label','ছবিসহ পণ্য তৈরি');err.setAttribute('role','alert');
 const status=create('small'),title=create('strong'),heading=create('div');
 heading.append(status,title);
 let fbEnabled=true,locked=false,review=false,openIndex=0,alive=true,finished=false;
 const dispose=()=>{alive=false;drafts.forEach(d=>clean(d.photos));host.remove();behind.forEach(el=>el.inert=false);active=null};
 const exit=()=>{if(!locked&&(finished||!drafts.length||confirm('খসড়া বন্ধ করলে সেভ না করা পরিবর্তন হারাবে। বন্ধ করবে?')))dispose()};
 active={dispose};head.append(heading,button('✕',exit,'exit'));shell.append(head,main,err,foot);root.append(shell);
 const behind=Array.from(panel.children);
 behind.forEach(el=>el.inert=true);
 panel.append(host);head.querySelector('button').focus({preventScroll:true});
 function lock(yes){locked=yes;head.inert=main.inert=foot.inert=yes;shell.setAttribute('aria-busy',String(yes))}
 function fail(msg){err.textContent=msg}
 const tools=chatTools({drafts,client,guard,main,foot,title,lock,fail,render,history:model.history||[],index:()=>openIndex,alive:()=>alive,busy:()=>locked,note:v=>note=v,photoBusy:v=>{locked=v;head.inert=v}});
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
  box.append(create('small',d.photos.length?(d.photos.some(p=>p.generated)?'নির্বাচিত ছবি · ':'নিজের ছবি · ')+bn(d.photos.length):'নমুনা ছবি','source'));
 }
 function editor(d,index){
  const card=create('details');card.open=index===openIndex;
  const summary=create('summary'),thumb=create('img'),meta=create('div'),name=create('b'),line=create('small');
  function sync(){thumb.src=d.photos[0]?.src||url(d.template);name.textContent=bn(index+1)+' · '+d.name;line.textContent=d.category+' · '+amount(digits(d.price))+' · স্টক '+digits(d.stock)}
  sync();meta.append(name,line);summary.append(thumb,meta);card.append(summary);
  const body=create('div','','inside'),gallery=create('div','','gallery');
  const style=create('label','ক্যাটাগরি ও নমুনা বদলালে তথ্যও বদলাবে'),select=create('select');
  samples.forEach(([cat,label],i)=>select.add(new Option(cat+' · '+label,i,false,i===d.template)));
  style.append(select);
  const form=fields(d);form.oninput=()=>sync();
  select.onchange=()=>{
   const i=Number(select.value),[category,label,price,colors,description]=samples[i];
   Object.assign(d,{visual:null,wall:null,pattern:0,fabric:null,template:i,category,name:label,colors,description,sizes:sizes(category),price,sale:'',days:''});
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
  const actions=create('div','','pair');
  actions.append(button(d.job?'ছবির কিউ দেখো':'✦ নতুন ছবি',()=>tools.lab(d,index),'primary'),button('＋ নিজের ছবি',()=>picker.click(),'upload'));
  body.append(gallery,picker,actions,create('small','সর্বোচ্চ ৬টি ছবি · প্রথমটি কভার'),style,form);
  if(drafts.length>1)body.append(button('তালিকা থেকে বাদ দাও',()=>{clean(d.photos);drafts.splice(index,1);render(0)},'drop'));
  card.append(body);card.ontoggle=()=>{if(card.open){main.querySelectorAll('details[open]').forEach(other=>{if(other!==card)other.open=false});openIndex=index}};
  return card;
 }
 function render(index){
  openIndex=index;review=false;fail('');main.replaceChildren();foot.replaceChildren();
  status.textContent=smart?'OR AI   /   PRODUCT STUDIO':'OR   /   PRODUCT STUDIO';
  title.textContent=drafts.length?bn(drafts.length)+'টি পণ্যের খসড়া':'পছন্দমতো পণ্য তৈরি';
  if(!drafts.length){
   const welcome=create('div','','welcome');
   welcome.append(create('small','OUTFIT RELOAD  /  STUDIO'),create('strong','কেমন পণ্য ভাবছো?'),create('p','নিজের ভাষায় বলো। পরে যেকোনো খসড়ার দাম, রং, ছবি বা অন্য তথ্য বদলাতে পারবে।'));
   const strip=create('div','','strip');[0,14,6].forEach(i=>{const img=create('img');img.src=url(i);img.alt=samples[i][1];strip.append(img)});welcome.append(strip);main.append(welcome);
  }
  if(note)main.append(create('p',note,'answer'));
  if(drafts.length)main.append(create('p','ছবি মেলেনি? নতুন ছবি চাপো। সাইজ ও রং কমা দিয়ে দাও।','info'));
  drafts.forEach((d,i)=>main.append(editor(d,i)));
  const add=button(drafts.length?'＋ আরও একটি':'নমুনা থেকে শুরু করো',()=>{
   const i=samples.findIndex((_,i)=>!drafts.some(d=>d.template===i));
   drafts.push(plan({...parse(''),list:[i<0?0:i]},[]).drafts[0]);render(drafts.length-1);
  });
  if(drafts.length<10)main.append(add);
  foot.classList.add('withChat');foot.append(tools.chat(index));
  if(drafts.length)foot.append(button('ছবিসহ যাচাই করো  →',preview,'primary'));
  main.scrollTop=0;if(index&&!note)main.querySelectorAll('details')[index]?.scrollIntoView({block:'start'});
 }
 function preview(){
  if(!drafts.length)return;
  const rows=[],seen=new Set();
  for(let i=0;i<drafts.length;i++){
   try{const data=check(drafts[i]);if(seen.has(data.name.toLowerCase()))throw Error('প্রতিটি পণ্যে আলাদা নাম দাও।');seen.add(data.name.toLowerCase());rows.push(data)}
   catch(e){render(i);fail(bn(i+1)+' নম্বর পণ্য · '+e.message);return}
  }
  foot.classList.remove('withChat');review=true;title.textContent='প্রকাশের আগে দেখে নাও';fail('');main.replaceChildren();foot.replaceChildren();
  const hasSample=drafts.some(d=>!d.photos.length);
  main.append(create('p','প্রতি সাইজ ও রঙে মোট স্টক ভাগ হবে। অফারের সময় এখন থেকে গণনা হবে।','info'));
  rows.forEach((p,i)=>{
   const card=create('article'),gallery=create('div','','gallery');images(drafts[i],gallery,false);
   const n=p.sizes.length*p.colors.length;
   card.append(gallery,create('b',p.name),create('small',p.category+' · '+amount(p.price)+(p.sale?' → '+amount(p.sale)+(p.days?' · '+bn(p.days)+' দিন':' · মেয়াদ ছাড়া'):'')),
    create('p',p.sizes.join(', ')+'  /  '+p.colors.join(', ')),create('small','স্টক '+bn(p.stock)+' · '+bn(n)+'টি অপশন'+(p.stock<n?' · '+bn(n-p.stock)+'টিতে স্টক থাকবে না':'')),create('p',p.description));
   main.append(card);
  });
  const fbBox=create('label','','verify'),fb=create('input');
  fb.type='checkbox';fb.checked=fbEnabled;fb.onchange=()=>{fbEnabled=fb.checked};
  fbBox.append(fb,document.createTextNode('Facebook-এ অটোপোস্ট · ঘণ্টায় একবার চেক হবে। খসড়া প্রকাশ না করা পর্যন্ত পোস্ট হবে না।'));
  main.append(fbBox);
  const confirmBox=create('label','','verify'),ok=create('input');ok.type='checkbox';
  confirmBox.append(ok,document.createTextNode(hasSample?'নমুনা ছবিসহ সব তথ্য আসল পণ্যের সঙ্গে মিলিয়ে দেখেছি।':'ছবি ও তথ্য মিলিয়ে দেখেছি।'));
  ok.onchange=()=>fail('');main.append(confirmBox);main.scrollTop=0;
  const saveBatch=publish=>save(rows.map(row=>({...row,facebook_autopost:fb.checked})),publish);
  foot.append(button('ফিরে যাও',()=>render(openIndex)),button('খসড়া সেভ',()=>saveBatch(false)),button('প্রকাশ করো',()=>ok.checked?saveBatch(true):fail('আগে নিচের বক্সে ছবি ও তথ্য নিশ্চিত করো।'),'primary'));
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
window.ORProductStudio={close,async open(panel,client,request,guard,done,quick=false,force=false){
 if(!guard())return false;
 if(quick){show(panel,client,guard,done,{drafts:[],smart:true});return true}
 let r;
 try{r=await timeout(client,{prompt:request})}catch{}
 if(!guard())return true;
 if(r?.mode==='other'&&!force)return false;
 const note=text(r?.reply,450),history=[request.slice(0,800),note];
 if(r?.mode==='ask'){show(panel,client,guard,done,{drafts:[],smart:true,note,history});return true}
 if(r?.mode==='draft'){
  const {rows}=updateDrafts([],r.changes);
  show(panel,client,guard,done,{drafts:rows,smart:true,note,history});return true;
 }
 if(!intent(request)&&!force)return false;
 const model=plan(parse(request),[]);
 show(panel,client,guard,done,{...model,note:'AI ব্যস্ত, নমুনা থেকে সাজিয়েছি। তথ্য মিলিয়ে নাও।',history});return true;
}};
})();
