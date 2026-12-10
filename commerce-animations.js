/* Lightweight storefront interaction polish. No checkout or order logic is replaced. */
(()=>{
 const $=id=>document.getElementById(id);
 const reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 // Wishlist pop: delegated so it also works after product grids are refreshed.
 document.addEventListener('click',e=>{
  const heart=e.target.closest('[data-wishlist]');
  if(heart){heart.classList.remove('or-heart-pop');void heart.offsetWidth;heart.classList.add('or-heart-pop');setTimeout(()=>heart.classList.remove('or-heart-pop'),420);}
 },true);
 // Fly the selected product thumbnail toward the header bag before the existing add handler runs.
 document.addEventListener('click',e=>{
  const add=e.target.closest('#addToBag');if(!add||add.disabled||reduced)return;
  const source=$('detailImage'),target=$('bagButton');if(!source||!target)return;
  const a=source.getBoundingClientRect(),b=target.getBoundingClientRect();if(!a.width||!b.width)return;
  const flyer=source.cloneNode();flyer.removeAttribute('id');flyer.className='or-flying-product';
  Object.assign(flyer.style,{position:'fixed',left:a.left+'px',top:a.top+'px',width:Math.min(a.width,150)+'px',height:Math.min(a.height,180)+'px',objectFit:'cover',zIndex:99999,pointerEvents:'none',borderRadius:'10px',margin:0});
  document.body.appendChild(flyer);const dx=b.left+b.width/2-(a.left+a.width/2),dy=b.top+b.height/2-(a.top+a.height/2);
  flyer.animate([{transform:'translate(0,0) scale(1)',opacity:1},{transform:`translate(${dx}px,${dy}px) scale(.12)`,opacity:.25}],{duration:420,easing:'cubic-bezier(.2,.75,.25,1)'}).finished.catch(()=>{}).finally(()=>flyer.remove());
  setTimeout(()=>{target.classList.remove('or-bag-bounce');void target.offsetWidth;target.classList.add('or-bag-bounce');setTimeout(()=>target.classList.remove('or-bag-bounce'),500)},380);
 },true);
 // Skeleton shimmer for review loading and bKash loading state.
 const reviews=[$('productReviews'),$('homepageReviews')].filter(Boolean),bkash=$('bkashPayNumber');
 reviews.forEach(review=>{const mo=new MutationObserver(()=>{if(/Loading reviews|Loading customer reviews/i.test(review.textContent||'')){review.innerHTML='<div class="or-skeleton review-skeleton"></div><div class="or-skeleton review-skeleton"></div>';}});mo.observe(review,{childList:true,subtree:true,characterData:true});});
 if(bkash){const update=()=>bkash.classList.toggle('or-loading-shimmer',/Loading/i.test(bkash.textContent||''));new MutationObserver(update).observe(bkash,{childList:true,subtree:true,characterData:true});update();}
 // Smoothly animate totals whenever the existing checkout code changes their values.
 ['checkoutTotal','reviewTotal','bagCount'].forEach(id=>{const el=$(id);if(!el)return;new MutationObserver(()=>{el.classList.remove('or-value-pop');void el.offsetWidth;el.classList.add('or-value-pop');setTimeout(()=>el.classList.remove('or-value-pop'),380)}).observe(el,{childList:true,characterData:true,subtree:true});});
 // Celebration only after the existing success panel is shown (i.e. after server success).
 const success=$('orderSuccess');if(success&&!reduced){let wasHidden=true;new MutationObserver(()=>{const hidden=success.hidden;if(wasHidden&&!hidden)celebrate();wasHidden=hidden;}).observe(success,{attributes:true,attributeFilter:['hidden']});}
 function celebrate(){const layer=document.createElement('div');layer.className='or-confetti-layer';layer.setAttribute('aria-hidden','true');for(let i=0;i<34;i++){const bit=document.createElement('i');bit.style.left=(Math.random()*100)+'%';bit.style.setProperty('--fall', (420+Math.random()*520)+'px');bit.style.setProperty('--delay',(Math.random()*180)+'ms');bit.style.setProperty('--spin',(Math.random()*540-270)+'deg');layer.appendChild(bit);}document.body.appendChild(layer);setTimeout(()=>layer.remove(),1500);}
})();
