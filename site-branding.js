(function(){
 'use strict';
 const DEFAULT_NAME='Outfit Reload 3.0';
 const LEGACY_PATTERN=/Outfit\s+Reload(?:\s+3\.0)?/gi;
 function replaceBrand(value,name){
  return String(value??'').replace(LEGACY_PATTERN,()=>name);
 }
 function apply(name,config={}){
  name=String(name||'').trim();if(!name)return;
  const logoText=String(config.logoText||'OR').slice(0,6);
  const logoUrl=String(config.logoUrl||'').trim();
  const walker=document.createTreeWalker(document.body||document.documentElement,NodeFilter.SHOW_TEXT);
  const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
  nodes.forEach(node=>{
   const parent=node.parentElement;
   if(!parent||/^(SCRIPT|STYLE|TEXTAREA|INPUT|NOSCRIPT)$/.test(parent.tagName))return;
   const next=replaceBrand(node.nodeValue,name);if(next!==node.nodeValue)node.nodeValue=next;
  });
  // Keep the small collection descriptor, but remove the old hard-coded version
  // because the configured store name may already contain its own version.
  document.querySelectorAll('.brand small, .ca-brand small').forEach(el=>{
   el.textContent=el.textContent.replace(/^\s*\d+(?:\.\d+)?\s*[·|—-]\s*/,'');
  });
  document.querySelectorAll('title,meta[content], [alt], [title], [aria-label]').forEach(el=>{
   if(el.tagName==='TITLE'){el.textContent=replaceBrand(el.textContent,name);return;}
   ['content','alt','title','aria-label'].forEach(attr=>{if(el.hasAttribute(attr)){const v=el.getAttribute(attr),n=replaceBrand(v,name);if(n!==v)el.setAttribute(attr,n)}});
  });
  document.querySelectorAll('script[type="application/ld+json"]').forEach(el=>{el.textContent=replaceBrand(el.textContent,name)});
  // Store logo locations vary slightly between older storefront pages.
  // Never replace the bKash payment-guide mark: that belongs to bKash, not the store.
  const logoTasks=[];
  document.querySelectorAll('.brand-mark, .ca-mark, .mark').forEach(mark=>{
   if(mark.closest('.topbar'))return;
   if(logoUrl){
    const img=document.createElement('img');
    img.alt=name+' logo';img.loading='eager';img.decoding='async';
    img.style.cssText='display:block;width:100%;height:100%;max-width:100%;max-height:100%;object-fit:contain;padding:4px';
    mark.replaceChildren(img);
    const ready=new Promise(resolve=>{
     let finished=false,timer;
     const finish=ok=>{if(finished)return;finished=true;clearTimeout(timer);if(!ok)mark.textContent=logoText;resolve()};
     img.addEventListener('load',()=>finish(true),{once:true});
     img.addEventListener('error',()=>finish(false),{once:true});
     timer=setTimeout(()=>finish(false),3500);
     img.src=logoUrl;
     if(img.complete)finish(img.naturalWidth>0);
    });
    logoTasks.push(ready);
    mark.setAttribute('aria-label',name+' logo');
   }else{
    mark.textContent=logoText;
    mark.setAttribute('aria-label',name+' logo');
   }
  });
  document.documentElement.setAttribute('data-store-brand',name);
  return Promise.all(logoTasks);
 }
 window.applySiteBranding=apply;
 function loadScript(src){return new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=src;s.onload=resolve;s.onerror=reject;document.head.appendChild(s)})}
 async function init(){
  try{
   let raw;
   if(window.ORStoreDisplay){
    raw=(await window.ORStoreDisplay.get()).site_branding;
   }else{
    // Keep compatibility with the admin workspace and older cached pages.
    if(!window.supabase)await loadScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2');
    if(!window.SUPABASE_URL||!window.SUPABASE_ANON_KEY)await loadScript('config.js?v=branding-1');
    if(!window.supabase||!window.SUPABASE_URL||!window.SUPABASE_ANON_KEY)return;
    const client=window.supabase.createClient(window.SUPABASE_URL,window.SUPABASE_ANON_KEY);
    const {data,error}=await client.from('store_settings').select('value').eq('key','site_branding').maybeSingle();
    if(error)throw error;
    raw=data?.value;
   }
   let cfg={};try{cfg=JSON.parse(raw||'{}')}catch(e){}
   if(cfg.name)await apply(cfg.name,cfg);
  }catch(e){console.warn('Store branding could not be loaded:',e.message||e)}
  finally{window.ORStoreDisplay?.release('brand')}
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
