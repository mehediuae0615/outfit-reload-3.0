/* Admin-configured promotions: compact, dismissible, never interrupt checkout. */
(() => {
 'use strict';
 const path=location.pathname.split('/').pop()||'index.html';
 if(!['index.html','collections.htm'].includes(path))return;
 const loadScript=src=>new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=src;s.onload=resolve;s.onerror=reject;document.head.appendChild(s)});
 const safeUrl=value=>{try{if(!value)return '';const u=new URL(value,location.href);return /^https?:$/.test(u.protocol)?u.href:''}catch{return ''}};
 async function start(){
  try{
   if(!window.SUPABASE_URL||!window.SUPABASE_ANON_KEY)await loadScript('config.js');
   if(!window.supabase)await loadScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2');
   const client=window.supabase.createClient(window.SUPABASE_URL,window.SUPABASE_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
   const {data,error}=await client.from('store_settings').select('value').eq('key','promotion_popup').maybeSingle();
   if(error||!data?.value)return;let cfg;try{cfg=JSON.parse(data.value)}catch{return}
   if(!cfg?.enabled)return;
   const active=()=>{const now=Date.now(),start=cfg.startsAt?Date.parse(cfg.startsAt):0,end=cfg.endsAt?Date.parse(cfg.endsAt):Infinity;return (!start||now>=start)&&now<=end};
   if(!active())return;
   const key='or_promo_closed_'+(cfg.updatedAt||cfg.title||'campaign');
   try{if(sessionStorage.getItem(key))return}catch{}
   const busy=()=>document.hidden||document.body.classList.contains('no-scroll')||!!document.querySelector('dialog[open],.checkout-backdrop.open,.detail-backdrop.open,.bag-backdrop.open,.or-search-dialog[open]');
   const panel=document.createElement('aside');panel.className='or-promo-card';panel.setAttribute('aria-label',cfg.title||'Store announcement');
   const close=document.createElement('button');close.type='button';close.className='or-promo-dismiss';close.textContent='×';close.setAttribute('aria-label','Dismiss promotion');close.onclick=()=>panel.remove();
   const imgUrl=safeUrl(cfg.image);
   if(imgUrl){const img=document.createElement('img');img.className='or-promo-thumb';img.src=imgUrl;img.alt='';img.decoding='async';img.onerror=()=>img.remove();panel.append(img)}
   const copy=document.createElement('div');copy.className='or-promo-content';
   if(cfg.title){const h=document.createElement('strong');h.textContent=cfg.title;copy.append(h)}
   if(cfg.text){const p=document.createElement('p');p.textContent=cfg.text;copy.append(p)}
   const link=safeUrl(cfg.link);
   if(cfg.button&&link){const a=document.createElement('a');a.href=link;a.textContent=cfg.button;copy.append(a)}
   if(!copy.children.length&&!imgUrl)return;
   panel.append(copy,close);
   const style=document.createElement('style');style.textContent=`
   .or-promo-card{position:fixed;right:18px;bottom:20px;z-index:88;width:min(390px,calc(100% - 32px));display:flex;align-items:start;gap:12px;padding:12px 38px 12px 12px;background:#fff;color:#292929;border:1px solid #e5dfd8;border-radius:14px;box-shadow:0 8px 30px #29292920;font:13px/1.45 Arial,sans-serif;animation:orPromoQuietIn .24s ease both}
   .or-promo-thumb{width:76px;height:90px;object-fit:cover;border-radius:8px;flex:none}.or-promo-content{min-width:0;max-height:170px;overflow:auto}.or-promo-content strong{font-size:14px;line-height:1.35;display:block;overflow-wrap:anywhere}.or-promo-content p{margin:6px 0;font-size:12px;color:#68615b;white-space:pre-line;overflow-wrap:anywhere}.or-promo-content a{display:inline-block;color:#b64e18;font-weight:700;margin-top:5px;text-decoration:underline}.or-promo-dismiss{position:absolute;right:7px;top:7px;width:29px;height:29px;border:0;border-radius:50%;background:#f4f0ec;color:#292929;font:23px/1 Arial;cursor:pointer}.or-promo-card:focus-within{z-index:91}
   body.no-scroll .or-promo-card,body:has(dialog[open]) .or-promo-card{display:none!important}
   @keyframes orPromoQuietIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
   @media(max-width:700px){.or-promo-card{right:12px;bottom:calc(70px + env(safe-area-inset-bottom));width:calc(100% - 24px)}.or-promo-thumb{width:64px;height:76px}.or-promo-content{max-height:125px}}
   @media(prefers-reduced-motion:reduce){.or-promo-card{animation:none}}`;
   document.head.append(style);
   const attempt=(tries=0)=>{
    if(!active()||tries>5)return;
    try{if(sessionStorage.getItem(key))return}catch{}
    if(busy()){setTimeout(()=>attempt(tries+1),4000);return}
    document.body.append(panel);try{sessionStorage.setItem(key,'1')}catch{}
   };
   // First let shoppers browse. Only one unobtrusive card per campaign and session.
   setTimeout(()=>attempt(),7000);
  }catch(e){console.warn('Promotional card unavailable:',e)}
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
