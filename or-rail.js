/* Outfit Reload • The Rail. Silhouettes are matched to a specific catalog photo.
   Retire the look if its photo, variant or product is removed. */
(() => {
'use strict';
const host=document.getElementById('outfitRail');
if(!host || !host.attachShadow)return;
const done=()=>document.getElementById('rackWait')?.remove();
window.addEventListener('outfit:products-error',done);
const root=host.attachShadow({mode:'open'});
const D=window.RailData;
if(!D){done();return}
const colors={white:'সাদা',blue:'নীল',black:'কালো',green:'সবুজ','sky blue':'আকাশি',red:'লাল',cream:'ক্রিম',gray:'ধূসর',brown:'বাদামি',default:'সাধারণ'};
let rear=false;
const styles=[
 [4,2,'Black','কালো','6f898e35',10,265,'119,39 133,17 142,11 155,11 165,17 181,39 178,45 149,26 120,46 119,39 121,34 114,34 103,43 80,57 66,71 60,92 56,125 50,223 36,235 38,240 53,247 66,245 72,251 85,248 78,234 85,198 91,258 99,265 201,265 219,255 220,195 229,231 224,242 238,247 247,238 261,243 266,230 256,222 245,128 235,81 228,68 210,53 180,31 175,31 181,43 151,35 128,37'],
 [8,0,'Blue','নীল','32b0d860',52,404,'124,77 141,55 150,53 161,57 179,81 177,88 149,75 122,88 123,78 128,67 119,68 104,86 72,101 48,115 40,137 22,233 14,287 6,317 47,329 54,300 61,208 54,383 89,399 128,404 199,402 239,386 243,379 239,206 245,294 253,328 295,318 287,285 278,207 265,148 255,117 195,87 181,70 173,66 180,82 176,89 151,92 123,88'],
 [4,0,'Cream','ক্রিম','or-lite-0cec',23,282,'118,45 133,24 161,24 176,46 174,53 147,39 119,53 118,46 116,39 91,57 73,71 64,88 44,240 40,258 73,264 76,235 77,273 104,281 145,281 185,278 193,282 217,273 220,234 226,263 257,256 232,97 226,77 215,66 176,39 176,53 148,64 119,53'],
 [8,1,'Red','লাল','2c4bec5b',49,402,'122,76 133,57 144,50 154,50 165,56 175,77 171,81 148,69 122,82 122,74 125,62 106,79 73,94 51,107 41,136 24,219 14,287 7,312 17,319 46,324 57,299 59,220 54,373 61,384 84,397 194,401 211,398 234,386 241,374 237,204 242,297 250,324 270,320 289,312 281,285 274,220 256,140 243,108 228,99 191,82 170,62 175,80 149,89 122,83'],
 [4,1,'White','সাদা','530cb610',13,285,'119,37 137,17 149,14 162,18 176,39 174,44 149,31 119,45 119,35 105,43 71,64 59,82 51,117 29,239 19,252 53,261 64,254 58,249 69,218 69,268 106,282 160,285 198,281 228,269 227,211 242,248 236,252 246,263 276,256 281,245 272,242 245,111 234,74 220,61 178,30 175,45 150,47 119,45'],
 [8,2,'White','সাদা','b1eae794',54,400,'123,78 136,59 146,55 158,56 175,80 175,88 149,73 123,88 123,76 103,86 53,114 45,134 28,210 16,296 11,299 8,325 48,337 57,310 61,192 54,378 69,389 90,396 130,400 158,398 198,397 223,390 244,377 239,204 243,314 252,340 288,329 285,302 282,293 265,172 250,121 241,109 195,88 174,69 176,88 150,92 123,88']
];
const by=s=>root.querySelector(s), bn=()=>document.documentElement.lang==='bn',t=(en,bg)=>bn()?bg:en;
const count=n=>String(n).padStart(2,'0').replace(/\d/g,d=>bn()?'০১২৩৪৫৬৭৮৯'[d]:d);
const icon=path=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6" aria-hidden="true"><path d="'+path+'"/></svg>';
const arrow=icon('M4 12h16m-7-7 7 7-7 7');
const hanger=icon('M9.5 6a2.5 2.5 0 1 1 3 2.4L12 11 2 17v2h20v-2l-10-6');
const media=matchMedia('(min-width: 800px)'), reduce=matchMedia('(prefers-reduced-motion: reduce)');
let looks=[],at=0,detail=false,size='',pending=false,ready=false,revision=0,drag=null,swiped=-500;
root.innerHTML=`<link href="or-rail.css?v=4" rel="stylesheet">
<section part="showroom">
 <header><div class="label">${hanger}<span></span></div><button class="mode"></button><div class="counter"><b></b><i></i><span></span></div></header>
 <div class="stage"><div class="bar"></div><div class="line"></div><div class="floor"></div></div>
 <div class="tools"><button class="prev">${arrow}</button><div class="hint"></div><button class="flip" hidden></button><button class="next">${arrow}</button></div>
 <div class="info">
  <div class="caption" aria-live="polite"><div class="color"></div><h2></h2><div class="price"></div></div>
  <div class="choices"><div class="sizes"></div><div class="status" role="status"></div></div>
  <button class="buy"><span></span>${arrow}</button>
 </div>
</section>`;
const scene=by('section'),stage=by('.stage');
const css=by('link');css.onerror=done;css.onload=()=>{ready=true;if(looks.length){host.hidden=false;done()}};
if(css.sheet)ready=true;
const srcFor=(group,photo)=>'or-p'+group+'-'+photo+'.webp';
// Only use a rack preview for its matching catalog photo. A new upload supersedes it.
const rackPreviews=new Map(Object.entries({
 "or-lite-b7c9ddea-55c9-4cb3-ab0f-a187b417ec56.webp": "or-cut-0.webp",
 "c4b05273-3599-4089-ab1b-ed01c52feb83.webp": "or-cut-1.webp",
 "bab894ad-07b4-4418-97fb-bd8e44bdb375.webp": "or-cut-2.webp",
 "0bc9080e-3dfe-4123-a801-5aada3be99aa.webp": "or-cut-3.webp"
}));
function buildLook(entry,p,variants){
 const {type,color,front,back}=entry,group=p.id;
 const art=D.art(p,color,front),row=styles[art];
 const preview=rackPreviews.get(front.split("/").pop());
 const bg=colors[color.toLowerCase()]||color;
 const url=D.photos(p).includes(front)?front:entry.original||'';
 const el=document.createElement('button');
 el.className='look';el.type='button';
 el.innerHTML=`<span class="swing"><svg viewBox="0 0 50 66" aria-hidden="true"><path d="M10 19C10 -2 40 -3 40 17C40 31 25 28 25 43V65" fill="none" stroke="#5b5143" stroke-width="3"/></svg><span class="cut"><img draggable="false" alt=""></span><span class="tag">OR<small>03</small></span></span>`;
 const cut=el.querySelector('.cut'),img=el.querySelector('img');
 const item={el,p,url,variants,group,color:variants[0]?.color||color,bg,type,front,art,preview,back:D.valid(p,back)?back:'',first:entry.first};
 if(row){
  const [g,photo,,,,top,bottom,points]=row,h=bottom-top;
  cut.style.width=300/h*100*.915/.81+'%';
  cut.style.clipPath='polygon('+points.split(' ').map(pt=>{const [x,y]=pt.split(',');return x/3+'% '+(y-top)/h*100+'%'}).join(',')+')';
  img.style.top=-top/h*100+'%';img.src=srcFor(g,photo);
 }else{cut.classList.add('auto',type);img.src=preview||front}
 if(entry.hanger&&D.custom(front))cut.classList.add('studio');
 if(item.back){
  const other=document.createElement('span');other.className='cut auto back '+type;
  if(entry.backHanger&&D.custom(item.back))other.classList.add('studio');
  const backImg=new Image();backImg.alt='';backImg.draggable=false;
  backImg.onerror=()=>{item.back='';other.remove();if(looks[at]===item){rear=false;el.classList.remove('rear');draw()}};
  other.append(backImg);cut.after(other);backImg.src=item.back;
 }
 el.onclick=()=>{if(performance.now()-swiped<300)return;const n=looks.indexOf(item);if(n<0)return;choose(n,n===at?!detail:true)};
 img.onerror=()=>{
  if(item.preview){
   item.preview=null;img.src=front;
   if(looks[at]===item)draw();
   return;
  }
  const i=looks.indexOf(item);if(i<0)return;const before=looks[at];looks.splice(i,1);el.remove();if(!looks.length){host.hidden=true;return}choose(Math.max(0,looks.indexOf(before)),false)};
 return item;
}
function position(){
 const w=stage.clientWidth,wide=media.matches,n=looks.length,slots=Math.min(n,6);
 looks.forEach(({el},i)=>{
  let d=i-at;if(!wide||n>6){if(d>n/2)d-=n;if(d< -n/2)d+=n}
  const focus=!d,away=Math.abs(d),side=Math.sign(d);
  let x,scale,turn,opacity=1;
  if(wide){
   const step=Math.min(w/slots,w*.255);
   x=w/2+(n>6?d*.86:i-(n-1)/2)*step;
   if(n>6&&away>3)opacity=0;
   scale=Math.min(1,step/(stage.clientHeight*.71))*(focus?1:.88);
   turn=focus?0:-side*39;
   if(detail){const step=(i-at+n)%n,rel=step>n/2?step-n:step;x=focus?w*.5:w*(.5+Math.sign(rel)*(.22+Math.abs(rel)*.09));scale=focus?1:.42;turn=focus?0:-Math.sign(rel)*59;opacity=focus?1:Math.abs(rel)>3?0:.22}
  }else{
   x=w*(.5+side*(detail?.342+away*.056:.205+away*.146));
   scale=focus?1:detail?.46:away===1?.78:.66;
   turn=focus?0:-side*(detail?54:away===1?50:62);
   opacity=focus?1:away>2?0:detail?.26:1;
   if(!focus&&away>=Math.floor(n/2)&&n>3&&Math.abs(parseFloat(el.style.left)-x)>w*.8){
    el.style.transition='none';requestAnimationFrame(()=>requestAnimationFrame(()=>el.style.transition=''));
   }
  }
  Object.assign(el.style,{left:x+'px',transform:'translateX(-50%) scale('+scale+') rotateY('+turn+'deg)',zIndex:100-away,opacity,pointerEvents:opacity?'auto':'none'});
  el.tabIndex=opacity?0:-1;el.classList.toggle('on',focus);el.setAttribute('aria-pressed',String(focus));
 });
}
function available(item){return item.variants.filter(v=>Number(v.stock)>0)}
function stockFor(v){return Number(v.stock)-cart.filter(x=>x.id===looks[at].p.id&&x.size===v.size&&x.color===v.color).reduce((a,x)=>a+Number(x.qty),0)}
function updateBuy(){
 const l=looks[at],canBuy=available(l).some(v=>stockFor(v)>0);
 by('.buy span').textContent=pending?t('Checking…','যাচাই হচ্ছে…'):!detail?t('View item','পোশাক দেখুন'):!l.variants.length?t('Product details','পণ্যের বিস্তারিত'):!canBuy?t('Unavailable','স্টক নেই'):t('Add to bag','ব্যাগে রাখুন');
 by('.buy').disabled=pending||(detail&&l.variants.length>0&&(!size||!canBuy));
 by('.status').textContent=detail&&l.variants.length>0&&!size?t('Choose a size','সাইজ বাছুন'):'';
}
function price(){
 if(!looks.length)return;
 const p=looks[at].p, f=flashState(p),format=n=>'৳ '+Number(n).toLocaleString(bn()?'bn-BD':'en-BD');
 const val=format(effectivePrice(p))+(f.active?'<s>'+format(f.regular)+'</s>':'');
 if(by('.price').innerHTML!==val)by('.price').innerHTML=val;
}
function draw(){
 const l=looks[at];if(!l)return;
 scene.classList.toggle('detail',detail);
 by('.label span').textContent=t('The Rail','পোশাকের র‍্যাক');
 by('.mode').textContent=detail?t('← All styles','← সবগুলো'):t('Shop all ↗','সব পণ্য ↗');
 by('.counter b').textContent=count(at+1);by('.counter span').textContent=count(looks.length);
 const canTurn=!!l.back;
 by('.flip').hidden=!canTurn;
 by('.flip').textContent=rear?t('↻ Show front','↻ সামনে দেখুন'):t('↻ Show back','↻ পেছন দেখুন');
 by('.hint').hidden=canTurn;
 by('.hint').textContent=looks.length===1?t('Tap to explore','ট্যাপ করে দেখুন'):detail&&looks.filter(x=>x.group===l.group).length>1?t('Swipe to change colour','রঙ বদলাতে সোয়াইপ করুন'):t('Swipe to explore','সোয়াইপ করে দেখুন');
 by('.color').textContent=(bn()?l.bg:l.color)+'  /  '+(l.art>=0?(l.art%2?t('Check','চেক'):t('Solid','সলিড')):t(...D.types[l.type]))+(rear?t(' · Back',' · পেছন'):'');
 by('.prev').disabled=by('.next').disabled=looks.length<2;
 for(const look of looks)look.el.classList.toggle('rear',rear&&look===l);
 if(rear?D.isPreviewBack?.(l.p,l.back):l.preview){
  const link=document.createElement('a');
  link.href='product.html?id='+encodeURIComponent(l.p.id);
  link.style.cssText='color:inherit;letter-spacing:.06em;text-underline-offset:3px;display:inline-block;padding:4px 0';
  link.textContent=t('Photos ↗','আসল ছবি ↗');
  by('.color').append(rear
   ?t(' · AI preview, actual back may differ · ',' · এআই প্রিভিউ, আসল পেছনের নকশা ভিন্ন হতে পারে · ')
   :t(' · AI preview · ',' · এআই প্রিভিউ · '),link);
 }
 by('h2').textContent=l.p.name;price();
 for(const v of looks)v.el.setAttribute('aria-label',v.p.name+' · '+(bn()?v.bg:v.color));
 for(const dir of [-1,1])by(dir<0?'.prev':'.next').setAttribute('aria-label',dir<0?t('Previous','আগেরটি'):t('Next','পরেরটি'));
 by('.sizes').replaceChildren();
 if(detail)for(const v of l.variants){
  const b=document.createElement('button');b.textContent=v.size;b.disabled=stockFor(v)<=0;b.setAttribute('aria-pressed',String(v.size===size));
  b.onclick=()=>{size=v.size;for(const el of by('.sizes').children)el.setAttribute('aria-pressed',String(el===b));updateBuy()};
  by('.sizes').append(b);
 }
 updateBuy();position();
}
function choose(idx,zoom,dir=0){
 const was=looks[at],l=looks[idx];if(!l)return;
 const flip=dir&&zoom&&detail&&l!==was&&l.group===was?.group;
 rear=false;at=idx;detail=zoom;size='';revision++;pending=false;draw();
 if(reduce.matches||!l.el.animate)return;
 const swing=l.el.firstChild;
 if(flip){
  const ghost=was.el.firstChild.cloneNode(true);
  was.el.style.transition='none';was.el.getBoundingClientRect();was.el.style.transition='';
  l.el.style.transition='none';l.el.getBoundingClientRect();l.el.style.transition='';
  ghost.classList.add('ghost');l.el.append(ghost);
  ghost.animate([{transform:'rotateY(0)'},{transform:'rotateY('+dir*-90+'deg)'}],{duration:220,easing:'ease-in',fill:'forwards'}).onfinish=()=>ghost.remove();
  swing.animate([{transform:'rotateY('+dir*90+'deg)'},{transform:'rotateY(-6deg)'},{transform:'rotateY(0)'}],{delay:218,duration:410,easing:'ease-out',fill:'backwards'});
 }else swing.animate([{transform:'rotate('+(-dir*10||-5)+'deg)'},{transform:'rotate(4deg)'},{transform:'rotate(-2deg)'},{transform:'rotate(0deg)'}],{duration:830,easing:'ease-out'});
}
function turn(dir=1){
 const current=looks[at];if(!current?.back)return;
 const swing=current.el.firstChild,ghost=swing.cloneNode(true);
 ghost.classList.add('ghost');ghost.classList.toggle('was-back',rear);
 rear=!rear;draw();
 if(reduce.matches||!swing.animate)return;
 for(const node of current.el.querySelectorAll('.ghost'))node.remove();
 current.el.append(ghost);
 ghost.animate([{transform:'rotateY(0deg)'},{transform:'rotateY('+(-90*dir)+'deg)'}],{duration:205,easing:'ease-in',fill:'forwards'}).onfinish=()=>ghost.remove();
 swing.animate([{transform:'rotateY('+(dir*90)+'deg)'},{transform:'rotateY(0deg)'}],{duration:310,delay:200,easing:'ease-out',fill:'backwards'});
}
by('.flip').onclick=()=>turn();
function move(dir){
 const group=detail&&looks.filter(l=>l.group===looks[at].group).length>1?looks.filter(l=>l.group===looks[at].group):looks;
 if(!group.length)return;
 const next=group[(group.indexOf(looks[at])+dir+group.length)%group.length];
 choose(looks.indexOf(next),detail,dir);
}
by('.prev').onclick=()=>move(-1);by('.next').onclick=()=>move(1);
by('.mode').onclick=()=>{if(detail)choose(at,false);else location.href='collections.htm'};
stage.onpointerdown=e=>{if(e.isPrimary&&e.button===0)drag={id:e.pointerId,x:e.clientX,y:e.clientY}};
stage.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const dx=e.clientX-drag.x;
 if(Math.abs(dx)>9&&Math.abs(dx)>Math.abs(e.clientY-drag.y)){
  stage.setPointerCapture(e.pointerId);drag.moved=true;
  if(!reduce.matches)looks[at].el.firstChild.style.transform='rotate('+Math.max(-13,Math.min(13,-dx/6))+'deg)';
 }
};
stage.onpointercancel=()=>{drag=null;if(looks.length)looks[at].el.firstChild.style.transform=''};
stage.onpointerup=e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(drag.moved||Math.abs(dx)>25)swiped=performance.now();
 stage.onpointercancel();
 if(Math.abs(dx)>25&&Math.abs(dx)>Math.abs(dy))(detail&&looks[at]?.back?turn:move)(dx<0?1:-1);
};
root.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&detail)choose(at,false);
 if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();move(e.key==='ArrowLeft'?-1:1);looks[at].el.focus({preventScroll:true})}
});
by('.buy').onclick=async()=>{
 if(!detail)return choose(at,true);
 if(!looks[at].variants.length){location.href='product.html?id='+encodeURIComponent(looks[at].p.id);return}
 if(pending||!size)return;
 const l=looks[at],p=l.p,r=revision,chosen=size;
 pending=true;updateBuy();
 try{
  const {data,error}=await supabaseClient.from('product_variants').select('size,color,stock').eq('product_id',p.id).eq('color',l.color);
  if(r!==revision||size!==chosen)return;
  if(error||!Array.isArray(data))throw Error();
  const v=data.find(x=>x.size===chosen&&x.color===l.color);
  if(!v||stockFor(v)<=0){l.variants=data;size='';draw();by('.status').textContent=t('Size unavailable','এই সাইজটি এখন নেই');return}
  const key=[p.id,chosen,l.color].join('|'),found=cart.find(x=>x.key===key);
  const item={key,maxQty:Number(v.stock),id:p.id,name:p.name,size:chosen,color:l.color,selected:true,price:effectivePrice(p),regularPrice:Number(p.price),salePrice:flashState(p).active?Number(p.sale_price):null,qty:Number(found?.qty||0)+1,railImage:l.url};
  if(found)Object.assign(found,item);else cart.push(item);
  saveBag();openBag();size='';draw();
 }catch{if(r===revision)by('.status').textContent=t('Please try again','আবার চেষ্টা করুন')}
 finally{if(r===revision){const msg=by('.status').textContent;pending=false;updateBuy();if(msg)by('.status').textContent=msg}}
};
let starting=false;
const setting=window.ORStoreDisplay ? window.ORStoreDisplay.get().then(s=>({data:{value:s[D.key]}}),()=>({error:true})) : supabaseClient.from('store_settings').select('value').eq('key',D.key).maybeSingle().then(r=>r,()=>({error:true}));
async function boot(){
 if(starting||looks.length)return;
 if(!window.productsCache?.length){if(window.ORCatalogLoaded)done();return}
 starting=true;
 try{
  const prods=window.productsCache.filter(p=>p.is_active!==false&&Number(p.stock)>0);
  const cfg=await setting;
  if(cfg.error)return done();
  const config=D.read(cfg.data?.value,prods);
  if(!config.enabled||!config.items.length)return done();
  const map=new Map(prods.map(p=>[p.id,p]));
  const ids=[...new Set(config.items.map(x=>x.id).filter(id=>map.has(id)))];
  if(!ids.length)return done();
  const {data,error}=await supabaseClient.from('product_variants').select('product_id,size,color,stock').in('product_id',ids);
  if(error||!data)return done();
  for(const entry of config.items){
   const p=map.get(entry.id);
   if(!p||!D.valid(p,entry.front))continue;
   const all=data.filter(v=>v.product_id===p.id);
   const variants=all.filter(v=>D.eq(v.color,entry.color)).sort((a,b)=>(p.sizes||[]).indexOf(a.size)-(p.sizes||[]).indexOf(b.size));
   if(all.length&&!variants.some(v=>Number(v.stock)>0))continue;
   const l=buildLook(entry,p,variants);looks.push(l);by('.line').append(l.el);
  }
  if(!looks.length){done();return}
  host.hidden=!ready;if(ready)done();at=Math.max(0,looks.findIndex(l=>l.first));draw();
  new ResizeObserver(()=>position()).observe(stage);
  document.addEventListener('or:languagechange',draw);
  document.getElementById('closeBag')?.addEventListener('click',draw);
  setInterval(price,15000);
 }catch(err){host.hidden=true;done();console.warn('Rail unavailable',err.message)}
}
window.addEventListener('outfit:products-loaded',boot);boot();
})();
