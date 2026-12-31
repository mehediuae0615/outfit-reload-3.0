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
 // Only these four product-specific, local back illustrations are permitted.
 const rearArt=new Map(Object.entries({
  "ff8b0899-9bd5-45ac-8cca-e10c3da09490": "or-back-0.webp",
  "476f09c6-7a0a-4bd9-abf0-f5cf19f0a805": "or-back-1.webp",
  "316c01e0-0b6e-4449-8e18-6a91dfb846a5": "or-back-2.webp",
  "0a2bff1d-48e0-483a-ab05-0cb6ad673b90": "or-back-3.webp"
}));
 const isPreviewBack=(p,url)=>!!url&&rearArt.get(p?.id)===url;
 const valid=(p,url)=>custom(url)||photos(p).includes(url)||isPreviewBack(p,url);
// Only use a rack preview for its matching catalog photo. A new upload supersedes it.
const rackPreviews=new Map(Object.entries({
 "or-lite-b7c9ddea-55c9-4cb3-ab0f-a187b417ec56.webp": "or-cut-0.webp",
 "c4b05273-3599-4089-ab1b-ed01c52feb83.webp": "or-cut-1.webp",
 "bab894ad-07b4-4418-97fb-bd8e44bdb375.webp": "or-cut-2.webp",
 "0bc9080e-3dfe-4123-a801-5aada3be99aa.webp": "or-cut-3.webp"
}));
 const frontArt=url=>rackPreviews.get(url?.split('/').pop());
 const isArtwork=url=>[...rearArt.values()].includes(url);
 window.RailData={frontArt,isArtwork,key,read,types,eq,photos,art,custom,valid,isPreviewBack};
})();
