/* Actual product photography, no separate catalogue or inventory. */
(() => {
 'use strict';
 const root=document.getElementById('orEditorial');
 if(!root)return;
 const $=s=>root.querySelector(s), all=s=>[...root.querySelectorAll(s)];
 const reduce=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const en=(a,b)=>document.documentElement.lang==='bn'?b:a;
 
 const image=p=>{let urls=p?.image_urls||[];if(typeof urls==='string'){try{urls=JSON.parse(urls)}catch{urls=[urls]}}for(const raw of [...(Array.isArray(urls)?urls:[]),p?.image]){try{if(!raw)continue;const u=new URL(typeof raw==='string'?raw:raw.url||raw.src,location.href);if(/^https?:$/.test(u.protocol))return u.href}catch{}}return ''};
 const price=p=>typeof window.effectivePrice==='function'?Number(window.effectivePrice(p)):Number(window.ORShop?.price(p)??p.price);
 const money=n=>'৳ '+Number(n).toLocaleString(document.documentElement.lang==='bn'?'bn-BD':'en-BD');
 const href=p=>'product.html?id='+encodeURIComponent(String(p.id));
 const stage=$('.or-edit-stage'),cardHost=$('.or-edit-cards'),prev=$('[data-prev]'),next=$('[data-next]'),shuffle=$('.or-edit-shuffle'),pair=$('.or-edit-pair');
 let rows=[],catalogue=[],selected=0,cards=[],drag=null,suppressClick=false,first=true;
 const localize=()=>{
  all('[data-edit-en]').forEach(e=>{e.textContent=en(e.dataset.editEn,e.dataset.editBn)});
  stage.setAttribute('aria-label',en('Product carousel. Use arrow keys or swipe.','পণ্য ঘুরিয়ে দেখুন। তীর চিহ্ন ব্যবহার করুন বা সোয়াইপ করুন।'));
  prev.setAttribute('aria-label',en('Previous product','আগের পণ্য'));next.setAttribute('aria-label',en('Next product','পরের পণ্য'));
  root.setAttribute('aria-label',en('The Outfit Reload edit','Outfit Reload-এর বাছাই'));
 };
 function eligible(p){return p?.id!=null&&p.is_active!==false&&Number(p.stock)>0&&price(p)>0&&!!image(p)}
 function pick(source){ // Mix categories where possible, without changing the live catalogue.
  const seen=new Set(),front=[],rest=[];
  source.forEach(p=>{const key=p.category_id||p.category?.name||p.name;if(!seen.has(key)){seen.add(key);front.push(p)}else rest.push(p)});
  return [...front,...rest].slice(0,7);
 }
 function install(items,reset=true){
  if(!items.length){root.hidden=true;return}
  const previous=rows[selected]?.id;
  rows=items;selected=reset?0:Math.max(0,rows.findIndex(p=>String(p.id)===String(previous)));
  cardHost.replaceChildren();cards=rows.map((p,i)=>{
   const b=document.createElement('button');b.className='or-edit-card';b.type='button';b.dataset.editCard=String(i);
   const img=document.createElement('img');img.alt='';img.src=image(p);img.loading='lazy';img.decoding='async';img.draggable=false;
   img.addEventListener('error',()=>{b.style.background='#d9d3ca';img.hidden=true},{once:true});
   b.append(img);cardHost.append(b);return b;
  });
  root.hidden=false;render(false);
 }
 function distance(i){let offset=i-selected;const n=rows.length;if(offset>n/2)offset-=n;if(offset<-n/2)offset+=n;return offset}
 function position(delta=0,updateState=true){
  cards.forEach((b,i)=>{
   const d=distance(i),x=d+delta,a=Math.abs(x),off=Math.abs(d)>2;
   b.style.setProperty('--x',(x*73)+'%');b.style.setProperty('--y',(Math.min(a,3)*13)+'px');b.style.setProperty('--r',(Math.max(-3,Math.min(3,x))*7)+'deg');
   b.style.setProperty('--s',String(Math.max(.62,1-a*.17)));b.style.setProperty('--a',String(off?0:Math.max(.26,1-a*.29)));b.style.setProperty('--z',String(12-Math.round(a*3)));
   if(updateState){b.classList.toggle('is-current',i===selected);b.tabIndex=i===selected?0:-1;b.setAttribute('aria-hidden',String(off));b.setAttribute('aria-current',String(i===selected));b.setAttribute('aria-label',i===selected?en('View '+rows[i].name,'দেখুন '+rows[i].name):en('Select '+rows[i].name,'বাছুন '+rows[i].name));}
  });
 }
 function render(animate=true){
  if(!rows.length)return;const p=rows[selected];position();
  const name=$('.or-edit-product-name'),amount=$('.or-edit-price'),info=$('.or-edit-info');
  name.textContent=p.name;const value=price(p),regular=Number(p.price);root.dataset.editPrice=String(value);amount.replaceChildren(document.createTextNode(money(value)));
  if(regular>value){const strike=document.createElement('s');strike.textContent=money(regular);amount.append(strike)}
  $('.or-edit-details').href=href(p);$('.or-edit-count').textContent=new Intl.NumberFormat(document.documentElement.lang==='bn'?'bn-BD':'en-BD',{minimumIntegerDigits:2}).format(selected+1)+' / '+new Intl.NumberFormat(document.documentElement.lang==='bn'?'bn-BD':'en-BD',{minimumIntegerDigits:2}).format(rows.length);
  root.style.setProperty('--edit-progress',(selected+1)/rows.length);prev.disabled=next.disabled=rows.length<2;shuffle.hidden=catalogue.length<3;
  const companions=window.ORPremium?.buildLook(p,catalogue)?.slice(0,2)||[];
  const host=$('.or-edit-pair-links');host.replaceChildren();pair.hidden=!companions.length;$('.or-edit-extras').hidden=!companions.length&&shuffle.hidden;
  for(const {product:q} of companions){
   const a=document.createElement('a');a.href=href(q);a.setAttribute('aria-label',en('View '+q.name,'দেখুন '+q.name));
   const img=document.createElement('img');img.src=image(q);img.alt='';img.loading='lazy';img.decoding='async';
   const span=document.createElement('span'),b=document.createElement('strong'),s=document.createElement('small');b.textContent=q.name;s.textContent=money(price(q));span.append(b,s);a.append(img,span);host.append(a);
  }
  if(animate&&!reduce()&&info.animate)info.animate([{opacity:.45,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:320,easing:'cubic-bezier(.2,.7,.2,1)'});
 }
 function move(n){if(rows.length<2)return;selected=(selected+n+rows.length)%rows.length;render()}
 function sync(){
  const source=(window.productsCache||[]).filter(eligible);
  if(source.length<2){root.hidden=true;return}
  catalogue=source;
  if(first){first=false;install(pick(source));return}
  const map=new Map(source.map(p=>[String(p.id),p])),updated=rows.map(p=>map.get(String(p.id))).filter(Boolean);
  if(updated.length===rows.length&&updated.length){rows=updated;render(false)}
  else install(pick(source),false);
 }
 prev.addEventListener('click',()=>move(-1));next.addEventListener('click',()=>move(1));
 stage.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();const focusCard=e.target.closest('.or-edit-card');move(e.key==='ArrowRight'?1:-1);if(focusCard)cards[selected]?.focus({preventScroll:true})}});
 stage.addEventListener('click',e=>{
  if(suppressClick){e.preventDefault();e.stopPropagation();return}
  const b=e.target.closest('[data-edit-card]');if(!b)return;const i=Number(b.dataset.editCard);
  if(i===selected){location.href=href(rows[i]);return}selected=i;render();
 });
 stage.addEventListener('pointerdown',e=>{if(e.button!==0||!e.isPrimary||rows.length<2)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,active:false}});
 stage.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.active){if(Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx)){drag=null;return}if(Math.abs(dx)<9)return;drag.active=true;stage.classList.add('is-dragging');try{stage.setPointerCapture(e.pointerId)}catch{}}
  if(!reduce())position(Math.max(-.95,Math.min(.95,dx/(stage.clientWidth*.45))),false);});
 function finish(e,cancel=false){if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,active=drag.active;drag=null;stage.classList.remove('is-dragging');if(active){suppressClick=true;setTimeout(()=>suppressClick=false,280);if(!cancel&&Math.abs(dx)>27)move(dx<0?1:-1);else position()}try{if(stage.hasPointerCapture(e.pointerId))stage.releasePointerCapture(e.pointerId)}catch{}}
 stage.addEventListener('pointerup',e=>finish(e));stage.addEventListener('pointercancel',e=>finish(e,true));stage.addEventListener('lostpointercapture',e=>finish(e,true));
 shuffle.addEventListener('click',()=>{
  const previous=rows[selected]?.id,arr=[...catalogue];for(let i=arr.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]]}
  if(arr.length>1&&String(arr[0].id)===String(previous))arr.push(arr.shift());install(pick(arr));
  if(!reduce()&&stage.animate)stage.animate([{opacity:.4,transform:'scale(.98)'},{opacity:1,transform:'none'}],{duration:380,easing:'ease-out'});
 });
 document.addEventListener('or:languagechange',()=>{localize();render(false)});
 window.addEventListener('outfit:products-loaded',sync);window.addEventListener('outfit:product-categories-loaded',sync);
 window.addEventListener('outfit:products-error',()=>{root.hidden=true});
 // Update live scheduled sale prices without continuously recreating card images.
 setInterval(()=>{if(!root.hidden&&rows.length&&!document.hidden){const p=rows[selected],current=price(p);if(current!==Number(root.dataset.editPrice)){root.dataset.editPrice=String(current);render(false)}}},15000);
 localize();sync();
})();
