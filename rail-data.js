// Only published, non-sensitive merchandising data belongs in this setting.
(() => {
 'use strict';
 const key='outfit_rail_v2';
 const black='7f1ce4c6-4768-4112-bae3-15579586cfd1',check='b348e67b-3ce2-46ad-830c-a7e53be5231c';
 const presets=[
  [black,'Black','6f898e35'],[check,'Blue','32b0d860'],[black,'cream','or-lite-0cec'],
  [check,'Red','2c4bec5b'],[black,'white','530cb610'],[check,'white','b1eae794']
 ];
 const types={shirt:['Shirt','শার্ট'],pants:['Pants','প্যান্ট'],tee:['T-shirt','টি-শার্ট']};
 const eq=(a,b)=>String(a).trim().toLowerCase()===String(b).trim().toLowerCase();
 const photos=p=>(Array.isArray(p?.image_urls)?p.image_urls:[]).filter(u=>typeof u==='string'&&/^https:\/\//i.test(u));
 const art=(p,color,front)=>presets.findIndex(([id,c,part])=>id===p.id&&eq(c,color)&&front?.split('/').pop().startsWith(part));
 function read(raw,products){
  if(raw==null)return {enabled:true,items:presets.flatMap(([id,color,part])=>{
   const p=products.find(x=>x.id===id),front=photos(p).find(u=>u.split('/').pop().startsWith(part));
   return front?[{id,color,front,back:'',type:'shirt',first:color==='Red'}]:[];
  })};
  const obj=JSON.parse(raw);
  if(!Array.isArray(obj.items)||obj.items.some(x=>!x||!Object.hasOwn(types,x.type)||typeof x.id!=='string'||typeof x.color!=='string'||typeof x.front!=='string'||typeof x.back!=='string'))throw Error('র‍্যাকের তথ্য পড়া যাচ্ছে না।');
  return obj;
 }
 function custom(src){
  const prefix=window.SUPABASE_URL+'/storage/v1/object/public/product-images/rail/';
  return typeof src==='string'&&src.startsWith(prefix)&&/^[a-f0-9-]+\.(webp|png|jpg)$/i.test(src.slice(prefix.length));
 }
 const valid=(p,url)=>custom(url)||photos(p).includes(url);
 window.RailData={key,read,types,eq,photos,art,custom,valid};
})();
