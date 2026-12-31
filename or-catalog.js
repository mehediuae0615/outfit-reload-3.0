// Public merchandise only. No signed-in client, private settings, or admin endpoints.
const clean = v => String(v??'').normalize('NFKC').trim();
const unique = values => [...new Set(values.filter(Boolean))];
export const money = n => '৳'+n.toLocaleString('en-BD');
const numeric = s => clean(s).replace(/[০-৯]/g,c=>'০১২৩৪৫৬৭৮৯'.indexOf(c)).replace(/(\d),(?=\d{3})/g,'$1');
const groups=[
 ['top',/shirt|shart|shrt|shrit|tee\b|polo|drop shoulder|শার্ট|টিশার্ট|গেঞ্জি/i],
 ['bottom',/pant|pent|trouser|jeans|baggy|প্যান্ট|পেন্ট|জিন্স/i],
 ['shoe',/shoe|sneaker|juta|জুতা|জুতো|স্নিকার/i],
 ['accessory',/watch|ghori|ঘড়ি|ঘড়ি|sunglass/i]
];
const colors=[['black',/black|kalo|kala|কালো/],['white',/white|sada|সাদা/],['red',/red|lal|লাল/],['blue',/blue|nil\b|নীল/],['cream',/cream|ক্রিম/],['green',/green|sobuj|সবুজ/],['brown',/brown|বাদামি/]];
async function read(path){
 const c=new AbortController(),timer=setTimeout(()=>c.abort(),7500);
 try{
  const r=await fetch(window.SUPABASE_URL+'/rest/v1/'+path,{headers:{apikey:window.SUPABASE_ANON_KEY},signal:c.signal,credentials:'omit',cache:'no-store'});
  if(!r.ok)throw Error('Unavailable');
  return await r.json();
 }finally{clearTimeout(timer)}
}
let cache,last=0;
export async function catalog(force=false){
 if(!force&&cache&&Date.now()-last<60000)return cache;
 const [rows,categories,variants,settings]=await Promise.all([
  read('products?select=id,name,price,sale_price,sale_starts_at,sale_ends_at,image_urls,sizes,colors,category_id,stock,material,size_guide&is_active=eq.true&stock=gt.0&order=name.asc&limit=100'),
  read('categories?select=id,name').catch(()=>[]),
  read('product_variants?select=product_id,size,color,stock&stock=gt.0&limit=1000'),
  read('store_settings?select=key,value&key=in.(cms_global,free_delivery_settings)').catch(()=>[])
 ]);
 const setting=k=>{try{return JSON.parse(settings.find(x=>x.key===k).value)||{}}catch{return {}}};
 const cfg=setting('cms_global'),free=setting('free_delivery_settings');
 const products=rows.map(p=>{
  const category=categories.find(c=>c.id===p.category_id)?.name||'';
  const name=clean(p.name).slice(0,70);
  const group=groups.find(([,re])=>re.test(category||name))?.[0]||'other';
  const options=variants.filter(v=>v.product_id===p.id&&v.stock>0);
  const price=window.ORStoreDisplay.price(p);
  return {id:p.id,name,category,group,material:clean(p.material).slice(0,35),guide:clean(p.size_guide).slice(0,170),
   price,options,image:p.image_urls?.[0],sizes:unique(options.map(v=>v.size)),colors:unique(options.map(v=>v.color))};
 }).filter(p=>p.price>0&&p.options.length);
 products.forEach((p,i)=>p.n=i+1);
 const fees=[Number(cfg.deliveryInside),Number(cfg.deliveryOutside)];
 const threshold=free.enabled&&Number(free.threshold)>0?Number(free.threshold):0;
 cache={products,fees,threshold};last=Date.now();return cache;
}
export function match(text,products){
 const q=numeric(text).toLowerCase(),wanted=groups.filter(([,r])=>r.test(q)).map(([g])=>g);
 const outfit=wanted.length>1||(/সেট|\bset\b/.test(q)&&/টাক|taka|bdt|৳|budget|বাজেট/.test(q))||/outfit|পোশাকের সেট|আউটফিট|মিলিয়ে|মিলিয়ে|কম্বো|full set|miliye|milaye|পুরো সেট|complete look/.test(q);
 const shopping=outfit||wanted.length||/shop|budget|product|stock|delivery|return policy|ডেলিভারি|বাজেট|পণ্য|সাইজ|শপিং/.test(q);
 const amount=q.match(/(?:৳|tk|bdt|budget|under|below|বাজেট|দাম)\s*(?:is|of|হলো)?\s*([1-9]\d{2,5})(?!\d)/)?.[1]||q.match(/(?:^|[^\d])([1-9]\d{2,5})\s*(?:tk|taka|bdt|টাক|৳|এর মধ্যে|এর নিচে|er moddhe)/)?.[1];
 const budget=shopping?Number(amount||0):0;
 const size=q.match(/(?:^|\s)(xxl|xl|xs|s|m|l|3xl|[34]\d)(?=\s|$)/i)?.[1].toUpperCase();
 const color=colors.find(([,r])=>r.test(q))?.[0];
 const matches=p=>p.options.some(v=>(!size||clean(v.size).toUpperCase()===size)&&(!color||clean(v.color).toLowerCase()===color));
 const relevant=products.filter(p=>!budget||p.price<=budget);
 const list=relevant.filter(p=>(!wanted.length||wanted.includes(p.group))&&matches(p)).sort((a,b)=>a.price-b.price);
 let picks=[];
 if(outfit){
  const need=wanted.length>1?wanted:['top','bottom'];
  const pool=need.map(g=>relevant.filter(p=>p.group===g&&(!size||g==='shoe'||g==='accessory'||p.sizes.includes(size))).sort((a,b)=>Number(matches(b))-Number(matches(a))||a.price-b.price).slice(0,12));
  let best=-1;
  function fit(i,set,sum,score){
   if(budget&&sum>budget)return;
   if(i===pool.length){if(score>best){picks=set;best=score}return}
   for(const p of pool[i])fit(i+1,[...set,p],sum+p.price,score+(matches(p)?100:0)+(budget?p.price/budget:-p.price/100000));
  }
  fit(0,[],0,0);
 }
 return {outfit,budget,wanted,list,picks};
}
export function reference(store,selection){
 const {products,fees,threshold}=store;
 let text='Bangladesh. Cash on delivery. Final fees at checkout. Contact store for returns within 7 days of receipt. Order tracking via My Orders. No personal details in chat.';
 if(fees.every(Number.isFinite))text+=' Dhaka/outside delivery BDT '+fees.join('/')+'.';
 if(threshold)text+=' Free delivery for subtotal after discounts >= '+threshold+'.';
 const here=new URL(location.href).searchParams.get('id');
 const current=products.find(p=>p.id===here);
 if(current)text+=' Product being viewed #'+current.n+'.';
 if(selection.picks.length)text+=' Budget picks '+selection.picks.map(p=>p.n).join(',')+' total BDT '+selection.picks.reduce((s,p)=>s+p.price,0)+' before delivery.';
 if(selection.outfit&&!selection.picks.length)text+=' No full set matched local filters, ask to adjust.';
 text+='\nPublic catalog: number|title|category|BDT|size:colors in stock|material|size chart. Do not infer exact fit if missing.\n';
 const pool=selection.picks.length&&selection.budget?selection.picks:products;
 if(pool!==products)text+='Only this set is selected. Use these exact names, prices and total. End with [[items:'+pool.map(p=>p.n).join(',')+']].\n';
 for(const p of pool){
  const combos=p.sizes.map(s=>s+':'+p.options.filter(v=>v.size===s).map(v=>v.color).join(',')).join(';');
  const line=[p.n,p.name,p.category,p.price,combos,p.material,p.guide].join('|')+'\n';
  if(text.length+line.length>4800)break;
  text+=line;
 }
 return text;
}
export function addSet(items){
 let cart;
 try{cart=JSON.parse(sessionStorage.getItem('or_cart')||'[]')}catch{return false}
 if(!Array.isArray(cart))return false;
 for(const {p,v} of items){
  const size=v.size==='One Size'?'':v.size,color=v.color==='Default'?'':v.color;
  const key=[p.id,size,color].join('|'),old=cart.find(x=>x?.key===key);
  const qty=Number(old?.qty||0)+1;
  if(!Number.isSafeInteger(qty)||qty>v.stock)return false;
  const row={key,id:p.id,name:p.name,size,color,qty,price:p.price,image:p.image,maxQty:v.stock,selected:true};
  if(old)Object.assign(old,row);else cart.push(row);
 }
 try{sessionStorage.setItem('or_cart',JSON.stringify(cart));return true}catch{return false}
}
