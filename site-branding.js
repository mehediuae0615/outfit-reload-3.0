(function(){
 'use strict';
 const DEFAULT_NAME='Outfit Reload 3.0';
 const LEGACY_PATTERNS=[/Outfit\s+Reload\s+3\.0/gi,/Outfit\s+Reload/gi];
 function replaceBrand(value,name){
  let out=String(value??'');
  LEGACY_PATTERNS.forEach((re)=>{out=out.replace(re,name)});
  return out;
 }
 function apply(name){
  name=String(name||'').trim();if(!name)return;
  const walker=document.createTreeWalker(document.body||document.documentElement,NodeFilter.SHOW_TEXT);
  const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
  nodes.forEach(node=>{
   const parent=node.parentElement;
   if(!parent||/^(SCRIPT|STYLE|TEXTAREA|INPUT|NOSCRIPT)$/.test(parent.tagName))return;
   const next=replaceBrand(node.nodeValue,name);if(next!==node.nodeValue)node.nodeValue=next;
  });
  document.querySelectorAll('title,meta[content], [alt], [title], [aria-label]').forEach(el=>{
   if(el.tagName==='TITLE'){el.textContent=replaceBrand(el.textContent,name);return;}
   ['content','alt','title','aria-label'].forEach(attr=>{if(el.hasAttribute(attr)){const v=el.getAttribute(attr),n=replaceBrand(v,name);if(n!==v)el.setAttribute(attr,n)}});
  });
  document.querySelectorAll('script[type="application/ld+json"]').forEach(el=>{el.textContent=replaceBrand(el.textContent,name)});
  document.documentElement.setAttribute('data-store-brand',name);
 }
 window.applySiteBranding=apply;
 function loadScript(src){return new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=src;s.onload=resolve;s.onerror=reject;document.head.appendChild(s)})}
 async function init(){
  try{
   if(!window.supabase)await loadScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2');
   if(!window.SUPABASE_URL||!window.SUPABASE_ANON_KEY)await loadScript('config.js?v=branding-1');
   if(!window.supabase||!window.SUPABASE_URL||!window.SUPABASE_ANON_KEY)return;
   const client=window.supabase.createClient(window.SUPABASE_URL,window.SUPABASE_ANON_KEY);
   const {data,error}=await client.from('store_settings').select('value').eq('key','site_branding').maybeSingle();
   if(error)throw error;
   let cfg={};try{cfg=JSON.parse(data?.value||'{}')}catch(e){}
   if(cfg.name)apply(cfg.name);
  }catch(e){console.warn('Store branding could not be loaded:',e.message||e)}
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
