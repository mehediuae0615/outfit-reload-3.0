import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const cors = {'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS'};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,'Content-Type':'application/json'}});
const esc=(v:string)=>v.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
function b64url(bytes:Uint8Array){return btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
async function sign(value:string,secret:string){const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);return b64url(new Uint8Array(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(value))))}
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers:cors});if(req.method!=='POST')return json({error:'Method not allowed'},405);
 try{
  const url=Deno.env.get('SUPABASE_URL')!,service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,anon=Deno.env.get('SUPABASE_ANON_KEY')!,brevo=Deno.env.get('BREVO_API_KEY')!,sender=Deno.env.get('BREVO_SENDER_EMAIL')!,senderName=Deno.env.get('BREVO_SENDER_NAME')||'Outfit Reload',unsubSecret=Deno.env.get('UNSUBSCRIBE_SECRET')!;
  if(!url||!service||!brevo||!sender||!unsubSecret)throw new Error('Missing function secrets. Configure BREVO_API_KEY, BREVO_SENDER_EMAIL and UNSUBSCRIBE_SECRET.');
  const body=await req.json();const admin=createClient(url,service,{auth:{persistSession:false}});
  if(body.type==='unsubscribe'){
   const token=String(body.token||'');const [encoded,signature]=token.split('.');if(!encoded||!signature)return json({error:'Invalid unsubscribe link.'},400);
   const email=atob(encoded.replace(/-/g,'+').replace(/_/g,'/'));if(await sign(email,unsubSecret)!==signature)return json({error:'Invalid unsubscribe link.'},400);
   const {error}=await admin.from('or_email_subscribers').update({status:'unsubscribed',unsubscribed_at:new Date().toISOString()}).eq('email',email);if(error)throw error;return json({success:true,message:'You have been unsubscribed.'});
  }
  const auth=req.headers.get('Authorization')||'';const token=auth.replace(/^Bearer\s+/i,'');if(!token)return json({error:'Sign in as an admin first.'},401);
  const {data:userData,error:userError}=await admin.auth.getUser(token);if(userError||!userData.user)return json({error:'Invalid admin session.'},401);
  const {data:adminRow,error:adminError}=await admin.from('admin_users').select('user_id,role,is_active,permissions').eq('user_id',userData.user.id).maybeSingle();
  if(adminError||!adminRow||adminRow.is_active===false||!['owner','staff'].includes(adminRow.role))return json({error:'Active Admin access required.'},403);
  const isOwner=adminRow.role==='owner'&&adminRow.user_id==='21ec9ed4-6bbf-4306-b46d-d69881a93f4b';
  const hasPermission=(key:string)=>isOwner||(adminRow.role==='staff'&&adminRow.permissions?.[key]===true);
  let subject='',headline='',message='',link='',campaignKey='',type=String(body.type||'');
  if(type==='new_product'&&(!hasPermission('manage_products')||!hasPermission('send_marketing_email')))return json({error:'Product management and email marketing permissions are required for automatic product campaigns.'},403);
  if(type==='offer'&&!hasPermission('send_marketing_email'))return json({error:'Email marketing permission required.'},403);
  if(type!=='new_product'&&type!=='offer')return json({error:'Unsupported campaign type.'},400);
  const {data:settings,error:settingsError}=await admin.from('store_settings').select('key,value').in('key',['email_marketing_enabled','email_new_product_enabled','email_offer_enabled']);if(settingsError)throw settingsError;
  const cfg=Object.fromEntries((settings||[]).map(x=>[x.key,x.value]));if(cfg.email_marketing_enabled!=='true')return json({error:'Email marketing is disabled.'},403);
  if(type==='new_product'){
   if(cfg.email_new_product_enabled!=='true')return json({error:'Automatic new-product emails are disabled.'},403);
   const {data:p,error}=await admin.from('products').select('id,name,price,sale_price,description,image_urls,is_active').eq('id',body.product_id).single();if(error||!p||!p.is_active)return json({error:'Active product not found.'},404);
   subject=`New arrival: ${p.name} | Outfit Reload`;headline=p.name;message=p.description||'Discover our latest addition.';link=`https://mehediuae0615.github.io/outfit-reload-3.0/product.html?id=${encodeURIComponent(p.id)}`;campaignKey=`new-product:${p.id}`;
  }else if(type==='offer'){
   if(cfg.email_offer_enabled!=='true')return json({error:'Offer email campaigns are disabled.'},403);
   subject=String(body.subject||'').trim().slice(0,120);headline=subject;message=String(body.message||'').trim().slice(0,1500);link=String(body.link||'').trim();campaignKey=`offer:${String(body.campaign_id||'').replace(/[^a-zA-Z0-9-]/g,'').slice(0,80)}`;
   if(!subject||!message||campaignKey==='offer:')return json({error:'Offer subject, message and campaign ID are required.'},400);
  }else return json({error:'Unsupported campaign type.'},400);
  const {data:existing}=await admin.from('or_email_campaigns').select('id').eq('campaign_key',campaignKey).maybeSingle();if(existing)return json({error:'This campaign was already processed.'},409);
  const {data:campaign,error:campaignError}=await admin.from('or_email_campaigns').insert({campaign_key:campaignKey,campaign_type:type,subject,status:'sending',product_id:type==='new_product'?body.product_id:null,created_by:userData.user.id}).select('id').single();if(campaignError)throw campaignError;
  const {data:subs,error:subsError}=await admin.from('or_email_subscribers').select('email').eq('status','subscribed').eq('consent',true);if(subsError)throw subsError;
  let sent=0,failed=0;for(const sub of (subs||[])){
   const encoded=btoa(sub.email).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');const unsubToken=`${encoded}.${await sign(sub.email,unsubSecret)}`;const unsubUrl=`https://mehediuae0615.github.io/outfit-reload-3.0/unsubscribe.html?t=${encodeURIComponent(unsubToken)}`;
   const html=`<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#30241d"><h2>${esc(headline)}</h2><p style="white-space:pre-line">${esc(message)}</p>${link?`<p><a href="${esc(link)}" style="display:inline-block;background:#30241d;color:#fff;padding:12px 20px;text-decoration:none">SHOP NOW</a></p>`:''}<hr><p style="font-size:12px;color:#777">You received this because you subscribed to Outfit Reload updates. <a href="${unsubUrl}">Unsubscribe</a></p></div>`;
   try{const resp=await fetch('https://api.brevo.com/v3/smtp/email',{method:'POST',headers:{'api-key':brevo,'accept':'application/json','content-type':'application/json'},body:JSON.stringify({sender:{name:senderName,email:sender},to:[{email:sub.email}],subject,htmlContent:html,headers:{'List-Unsubscribe':`<${unsubUrl}>`}})});if(resp.ok)sent++;else{failed++;console.error('Brevo send failed',resp.status,await resp.text())}}catch(e){failed++;console.error('Brevo request failed',e)}
  }
  await admin.from('or_email_campaigns').update({status:failed?'completed_with_errors':'sent',sent_at:new Date().toISOString(),recipient_count:subs?.length||0,sent_count:sent,failed_count:failed}).eq('id',campaign.id);
  return json({success:true,sent,failed,total:subs?.length||0});
 }catch(e){console.error(e);return json({error:e instanceof Error?e.message:'Unexpected error'},500)}
});
