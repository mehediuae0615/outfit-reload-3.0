// Public merchandise only. No signed-in client, private settings, or admin endpoints.
const clean = v => String(v??'').normalize('NFKC').trim();
const unique = values => [...new Set(values.filter(Boolean))];
export const money = n => '৳'+n.toLocaleString('en-BD');
const numeric = s => clean(s).replace(/[০-৯]/g,c=>'০১২৩৪৫৬৭৮৯'.indexOf(c)).replace(/(\d),(?=\d{3})/g,'$1');
const groups=[
 ['top',/shirt|shart|shrt|shrit|tee\b|polo|drop shoulder|শার্ট|সার্ট|টিশার্ট|গেঞ্জি/i],
 ['bottom',/\b(?:pants?|pent|trousers?|jeans|baggy)\b|প্যান্ট|পেন্ট|জিন্স/i],
 ['shoe',/shoe|sneaker|juta|জুতা|জুতো|স্নিকার/i],
 ['accessory',/\bwatch(?:es)?\b|ghori|ঘড়ি|ঘড়ি|sunglass/i]
];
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
  read('store_settings?select=key,value&key=in.(cms_global,free_delivery_settings)').catch(()=>null)
 ]);
 const setting=k=>{
  if(!settings)return null;
  const raw=settings.find(x=>x.key===k)?.value;
  try{return typeof raw==='string'?JSON.parse(raw||'{}'):raw||{}}catch{return null}
 };
 const cfg=setting('cms_global'),free=setting('free_delivery_settings');
 const products=rows.map(p=>{
  const category=categories.find(c=>c.id===p.category_id)?.name||'';
  const name=clean(p.name).slice(0,70);
  const group=groupNames(category)[0]||groupNames(name)[0]||'other';
  const options=variants.filter(v=>v.product_id===p.id&&v.stock>0);
  const price=Number(window.ORStoreDisplay.price(p));
  return {id:p.id,name,category,group,material:clean(p.material).slice(0,35),guide:clean(p.size_guide).slice(0,170),
   price,options,image:p.image_urls?.[0],sizes:unique(options.map(v=>v.size)),colors:unique(options.map(v=>v.color))};
 }).filter(p=>p.price>0&&p.options.length);
 products.forEach((p,i)=>p.n=i+1);
 const fees=cfg?[Number(cfg.deliveryInside??80),Number(cfg.deliveryOutside??130)]:[NaN,NaN];
 // Same rule as checkoutDeliveryFee, applied to the discounted subtotal.
 const threshold=!free?null:(free.enabled===true?Math.max(1,Number(free.threshold)||1500):0);
 cache={products,fees,threshold};last=Date.now();return cache;
}
const colours = [
 ['black',/\b(?:black|kalo|kala)\b|কালো|কালা/], ['white',/\b(?:white|sada)\b|সাদা/],
 ['red',/\b(?:red|lal)\b|লাল/], ['sky blue',/\bsky blue\b|আকাশি/],
 ['navy blue',/\bnavy(?: blue)?\b|নেভি/], ['blue',/\b(?:blue|nil|neel)\b|নীল|নিল রং/], ['cream',/\bcream\b|ক্রিম/],
 ['green',/\b(?:green|sobuj)\b|সবুজ/], ['brown',/\bbrown\b|বাদামি|বাদামী/],
 ['gray',/\bgr[ae]y\b|ধূসর|গ্রে/], ['yellow',/\byellow\b|হলুদ/], ['pink',/\bpink\b|গোলাপি/],
 ['purple',/\bpurple\b|বেগুনি/], ['beige',/\bbeige\b|বেইজ/], ['orange',/\borange\b|কমলা/]
];
const groupNames=q=>groups.filter(([,re])=>re.test(q)).map(([name])=>name);
const sizeOf=q=>q.match(/(?:^|[\s(:=\/-])(xxxl|xxl|xl|xs|s|m|l|[2-5]xl|[2-5]\d)(?=$|[\s).,!?।:;/-]|সাইজ)/i)?.[1]?.toUpperCase();
const colorOf=q=>colours.find(([,re])=>re.test(q))?.[0];
const normSize=v=>numeric(v).toUpperCase().replace('XXXL','3XL').replace('2XL','XXL');
const normColor=v=>clean(v).toLowerCase().replace(/^grey$/,'gray');
const constraints=q=>({size:sizeOf(q),color:colorOf(q)});
const isSpecific=f=>!!(f.size||f.color);
export function amountIn(text){
 const q=numeric(text).toLowerCase();
 const a=q.match(/(?:৳|tk|bdt|budget|under|below|বাজেট|দাম|total|subtotal|মোট)\s*(?:is|of|হলো|:)?\s*৳?\s*([1-9]\d{2,5})(?!\d)/)?.[1]||
 q.match(/(?:^|[^\d])([1-9]\d{2,5})\s*(?:tk|taka|bdt|টাক|৳|এর মধ্যে|এর নিচে|er moddhe)/)?.[1];
 return Number(a||0);
}

// Keep each size and colour tied to its garment. A generic introduction
// ("shirt and pants ...") may precede the specific requests.
function filtersFor(q,need){
 const filters=new Map(need.map(g=>[g,{}]));
 const parts=q.replace(/(shirts?|pants?|tees?|শার্ট|প্যান্ট)\s+(?=(?:[2-5]\d|xxl|xl|xs|s|m|l)\s+(?:size|সাইজ|blue|black|white|red|নীল|কালো|সাদা|লাল))/g,'$1,').split(/\s+(?:and|with|আর|ও|এবং|সাথে|ar|ebong)\s+|[,।;!?+&\n]|[.](?=\s|$)/);
 let active,leading={};
 for(const part of parts){
  const targets=groupNames(part).filter(g=>filters.has(g));
  const f=constraints(part);
  if(targets.length>1){active=null;continue}
  if(targets.length===1){
   active=targets[0];
   Object.assign(filters.get(active),leading);leading={};
  }
  const target=active|| (need.length===1?need[0]:null);
  const dest=target?filters.get(target):leading;
  if(f.size)dest.size=f.size;
  if(f.color)dest.color=f.color;
 }
 if(isSpecific(leading)){
  const g=need.includes('top')&&(!leading.size||isNaN(leading.size))?'top':need.includes('bottom')?'bottom':need[0];
  if(g)Object.assign(filters.get(g),leading);
 }
 return filters;
}

export function match(text,products){
 const q=numeric(text).toLowerCase().replace(/\boutfit reload\b/g,'').replace(/(\d{2})\s*ইঞ্চি/g,'$1 ');
 const exact=products.filter(p=>p.name.length>=5&&q.includes(clean(p.name).toLowerCase()));
 const wanted=unique([...groupNames(q),...exact.map(p=>p.group)]),budget=amountIn(q);
 const outfit=wanted.length>1||(/সেট|\bset\b/.test(q)&&!!budget)||/outfit|পোশাকের সেট|আউটফিট|মিলিয়ে|মিলিয়ে|কম্বো|full set|miliye|milaye|পুরো সেট|complete look/.test(q);
 const need=outfit&&wanted.length<2?unique(['top','bottom',...wanted]):wanted;
 const filters=filtersFor(q,need);
 const list=[];
 for(const p of products){
  if((budget&&p.price>budget)||(need.length&&!filters.has(p.group)))continue;
  if(exact.some(x=>x.group===p.group)&&!exact.includes(p))continue;
  const f=filters.get(p.group)||{};
  const options=p.options.filter(v=>(!f.size||normSize(v.size)===normSize(f.size))&&(!f.color||normColor(v.color)===f.color));
  if(!options.length)continue;
  list.push({...p,options,sizes:unique(options.map(v=>v.size)),colors:unique(options.map(v=>v.color))});
 }
 list.sort((a,b)=>a.price-b.price);
 // Only complete sets of in-stock variants qualify. For a fixed budget,
 // preserve the original closest-total ranking without dropping dearer items.
 let picks=[];
 if(outfit){
  const pools=need.map(g=>list.filter(p=>p.group===g));
  let best=-1;
  function fit(i,set,sum){
   if(i===pools.length){
    if(sum>best){best=sum;picks=set}
    return;
   }
   for(const p of pools[i]){
    if(budget&&sum+p.price>budget)break;
    fit(i+1,[...set,p],sum+p.price);
    if(best===budget||(!budget&&best>=0))return;
   }
  }
  if(pools.every(pool=>pool.length))fit(0,[],0);
 }
 return {outfit,budget,wanted,list,picks,specific:[...filters.values()].some(isSpecific),named:!!exact.length};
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
 text+='\nPrivate formatting for public items. Never repeat catalog rows or internal numbers. Use natural language. Never infer missing sizes or stock.\n';
 const pool=selection.picks.length&&selection.budget?selection.picks:products;
 if(pool!==products)text+='Only this set is selected. Use these exact names, prices and total. End with [[items:'+pool.map(p=>p.n).join(',')+']].\n';
 for(const p of pool){
  const combos=p.sizes.map(s=>s+':'+p.options.filter(v=>v.size===s).map(v=>v.color).join(',')).join(';');
  const line=['#'+p.n,p.name,p.category,'BDT '+p.price,combos,p.material,p.guide].filter(Boolean).join(' — ')+'\n';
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
