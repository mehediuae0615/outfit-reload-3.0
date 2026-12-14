(() => {
  const sb = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);
  const $ = id => document.getElementById(id);
  const authPanel = $('authPanel'), dashboardPanel = $('dashboardPanel'), authLoading = $('authLoading');
  let currentUser = null, currentOrders = [], wishlistBusy = false, activeOrderId = null;
  let accountLoadPromise = null, accountLoadUserId = null;
  let authReady = false, recoveryMode = false, suppressNextSignedOut = false;
  const AVATAR_BUCKET = 'customer-avatars';
  function message(id, text, type = '') { const el=$(id); if(el){el.textContent=text||'';el.className='ca-message'+(type?' '+type:'');} }
  function setBusy(button,busy,label){if(!button)return;if(busy){if(!button.dataset.originalLabel)button.dataset.originalLabel=button.textContent;button.disabled=true;button.textContent=label;}else{button.disabled=false;button.textContent=button.dataset.originalLabel||label;}}
  function showAuth(mode='login', options={}){
    authLoading.hidden=true;authPanel.hidden=false;dashboardPanel.hidden=true;$('passwordResetPanel').hidden=true;
    $('loginForm').hidden=mode==='signup';$('signupForm').hidden=mode!=='signup';
    $('loginTab').classList.toggle('active',mode!=='signup');$('signupTab').classList.toggle('active',mode==='signup');
    $('loginTab').hidden=mode==='reset';$('signupTab').hidden=mode==='reset';
    $('authTitle').textContent=mode==='signup'?'Create your account.':'Welcome back.';
    $('authIntro').textContent=mode==='signup'?'Create a free account to keep your orders together.':'Sign in to view your orders and manage your details.';
    if(options.clearMessage!==false)message('authMessage','');
  }
  function showPasswordReset(){
    authLoading.hidden=true;dashboardPanel.hidden=true;authPanel.hidden=false;
    $('loginForm').hidden=true;$('signupForm').hidden=true;$('loginTab').hidden=true;$('signupTab').hidden=true;
    $('passwordResetPanel').hidden=false;$('authTitle').textContent='Reset your password.';
    $('authIntro').textContent='Create a new password to secure your account.';
    message('authMessage','');
  }
  function showDashboard(){authLoading.hidden=true;authPanel.hidden=true;dashboardPanel.hidden=false;}
  function authError(error, fallback){
    const raw=String(error?.message||error||'');const s=raw.toLowerCase();
    if(s.includes('invalid login credentials'))return 'The email address or password is incorrect. Please try again.';
    if(s.includes('email not confirmed'))return 'Please confirm your email address using the link we sent, then sign in.';
    if(s.includes('user already registered')||s.includes('already been registered'))return 'An account already exists with this email. Please sign in instead.';
    if(s.includes('password should be at least')||s.includes('password is too short'))return 'Your password must contain at least 8 characters.';
    if(s.includes('rate limit')||s.includes('too many requests'))return 'Too many attempts. Please wait a little and try again.';
    if(s.includes('fetch')||s.includes('network'))return 'Connection problem. Check your internet connection and try again.';
    return raw||fallback;
  }
  function safe(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  function money(value){return '৳ '+Number(value||0).toLocaleString('en-BD');}
  function initials(name){return String(name||'OR').trim().split(/\s+/).slice(0,2).map(x=>x[0]||'').join('').toUpperCase()||'OR';}
  function updateAvatar(url,name){$('customerAvatarInitials').textContent=initials(name);const img=$('customerAvatarImage');if(url){img.src=url;img.hidden=false;$('customerAvatarInitials').hidden=true;}else{img.removeAttribute('src');img.hidden=true;$('customerAvatarInitials').hidden=false;}}
  document.querySelectorAll('[data-password-toggle]').forEach(button=>button.addEventListener('click',()=>{
    const input=$(button.dataset.passwordToggle);if(!input)return;const reveal=input.type==='password';input.type=reveal?'text':'password';button.textContent=reveal?'HIDE':'SHOW';button.setAttribute('aria-pressed',String(reveal));button.setAttribute('aria-label',(reveal?'Hide ':'Show ')+(input.id.toLowerCase().includes('confirm')?'confirm password':'password'));
  }));
  $('loginTab').addEventListener('click',()=>showAuth('login'));$('signupTab').addEventListener('click',()=>showAuth('signup'));
  $('signupForm').addEventListener('submit',async event=>{
    event.preventDefault();const form=event.currentTarget,v=Object.fromEntries(new FormData(form).entries()),button=$('signupButton');
    if(v.password!==v.confirm_password){message('authMessage','Your passwords do not match.','error');return;}
    if(v.password.length<8){message('authMessage','Use a password with at least 8 characters.','error');return;}
    setBusy(button,true,'CREATING ACCOUNT…');message('authMessage','');
    try{
      const {data,error}=await sb.auth.signUp({email:v.email.trim(),password:v.password,options:{emailRedirectTo:window.location.href,data:{full_name:v.full_name.trim()}}});
      if(error)throw error;
      if(data.user&&data.session){
        const {error:e}=await sb.from('customer_profiles').update({full_name:v.full_name.trim()}).eq('id',data.user.id);if(e)throw e;
        await loadAccount(data.user);
      }else{form.reset();showAuth('login');message('authMessage','Account created. Please confirm your email, then sign in.','success');}
    }catch(e){message('authMessage',authError(e,'Could not create your account.'),'error');}
    finally{setBusy(button,false,'CREATE ACCOUNT ↗');}
  });
  $('loginForm').addEventListener('submit',async event=>{
    event.preventDefault();const v=Object.fromEntries(new FormData(event.currentTarget).entries()),button=$('loginButton');
    setBusy(button,true,'SIGNING IN…');message('authMessage','');
    try{const {data,error}=await sb.auth.signInWithPassword({email:v.email.trim(),password:v.password});if(error)throw error;await loadAccount(data.user);}
    catch(e){message('authMessage',authError(e,'Could not sign in.'),'error');}
    finally{setBusy(button,false,'SIGN IN ↗');}
  });
  $('forgotButton').addEventListener('click',async()=>{
    const email=$('loginForm').elements.email.value.trim();if(!email){message('authMessage','Enter your email address first, then choose Forgot password.','error');$('loginForm').elements.email.focus();return;}
    const button=$('forgotButton');setBusy(button,true,'SENDING…');
    try{const redirectTo=window.location.origin+window.location.pathname;const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo});if(error)throw error;message('authMessage','If an account exists for this email, a password reset link has been sent. Check your inbox and spam folder.','success');}
    catch(e){message('authMessage',authError(e,'Could not send the reset email.'),'error');}
    finally{setBusy(button,false,'Forgot password?');}
  });
  $('passwordResetForm').addEventListener('submit',async event=>{
    event.preventDefault();const form=event.currentTarget,v=Object.fromEntries(new FormData(form).entries()),button=$('resetPasswordButton');
    if(v.password.length<8){message('authMessage','Use a password with at least 8 characters.','error');return;}
    if(v.password!==v.confirm_password){message('authMessage','Your passwords do not match.','error');return;}
    setBusy(button,true,'UPDATING…');message('authMessage','');
    try{
      const {error}=await sb.auth.updateUser({password:v.password});if(error)throw error;
      suppressNextSignedOut=true;const {error:signOutError}=await sb.auth.signOut();if(signOutError){suppressNextSignedOut=false;throw signOutError;}
      recoveryMode=false;form.reset();history.replaceState({},document.title,window.location.pathname);
      showAuth('login');message('authMessage','Your password has been updated successfully. Please sign in with your new password.','success');
    }catch(e){message('authMessage',authError(e,'Could not update your password.'),'error');}
    finally{setBusy(button,false,'UPDATE PASSWORD');}
  });
  $('cancelPasswordReset').addEventListener('click',async()=>{
    suppressNextSignedOut=true;try{await sb.auth.signOut();}finally{recoveryMode=false;showAuth('login');}
  });
  async function loadAccount(user){
    if(!user?.id)throw new Error('Your session could not be verified. Please sign in again.');
    if(currentUser?.id===user.id&&!dashboardPanel.hidden)return;
    if(accountLoadPromise&&accountLoadUserId===user.id)return accountLoadPromise;
    accountLoadUserId=user.id;
    accountLoadPromise=(async()=>{
      const {data:profile,error}=await sb.from('customer_profiles').select('id,email,full_name,phone,address,is_enabled,disable_reason').eq('id',user.id).maybeSingle();
      if(error)throw error;
      if(profile&&profile.is_enabled===false){
        const disabledMessage=profile.disable_reason?'Your account has been disabled.\nReason: '+profile.disable_reason:'This customer account is currently disabled. Please contact the store.';
        currentUser=null;suppressNextSignedOut=true;await sb.auth.signOut();showAuth('login');message('authMessage',disabledMessage,'error');$('authMessage').style.whiteSpace='pre-wrap';return;
      }
      if(!profile)throw new Error('Your customer profile is not ready yet. Please contact the store for help.');
      currentUser=user;const name=profile.full_name||user.user_metadata?.full_name||user.email||'Customer';
      showDashboard();$('welcomeName').textContent='Welcome back, '+name.split(' ')[0]+'.';$('accountEmail').textContent=user.email||'';updateAvatar(user.user_metadata?.avatar_url,name);
      const f=$('profileForm');f.elements.full_name.value=profile.full_name||user.user_metadata?.full_name||'';f.elements.phone.value=profile.phone||'';f.elements.address.value=profile.address||'';
      await Promise.all([loadOrders(),loadWishlist(),loadLoyalty()]);
    })();
    try{return await accountLoadPromise;}finally{accountLoadPromise=null;accountLoadUserId=null;}
  }
  $('profileForm').addEventListener('submit',async event=>{event.preventDefault();if(!currentUser)return;const f=event.currentTarget,v=Object.fromEntries(new FormData(f).entries()),b=$('saveProfileButton');setBusy(b,true,'SAVING…');message('profileMessage','');try{const {error}=await sb.from('customer_profiles').update({full_name:v.full_name.trim(),phone:v.phone.trim()||null,address:v.address.trim()||null}).eq('id',currentUser.id);if(error)throw error;const {error:metaError}=await sb.auth.updateUser({data:{full_name:v.full_name.trim()}});if(metaError)console.warn('Could not update auth display metadata:',metaError);message('profileMessage','Your details have been saved.','success');$('welcomeName').textContent='Welcome, '+v.full_name.trim().split(' ')[0]+'.';updateAvatar(currentUser.user_metadata?.avatar_url,v.full_name);}catch(e){message('profileMessage',e.message||'Could not save your details.','error');}finally{setBusy(b,false,'SAVE DETAILS');}});
  // Personal Details accordion: closed by default; only opens after a deliberate click.
  $('personalDetailsToggle').addEventListener('click',()=>{const content=$('personalDetailsContent'),open=content.hidden;content.hidden=!open;$('personalDetailsToggle').setAttribute('aria-expanded',String(open));$('personalDetailsPanel').classList.toggle('is-open',open);});
  document.querySelectorAll('.ca-open-profile').forEach(link=>link.addEventListener('click',()=>{const panel=$('personalDetailsPanel'),content=$('personalDetailsContent');panel.hidden=false;if(content.hidden){content.hidden=false;$('personalDetailsToggle').setAttribute('aria-expanded','true');panel.classList.add('is-open');}setTimeout(()=>panel.scrollIntoView({behavior:'smooth',block:'center'}),30);}));
  $('customerAvatarButton').addEventListener('click',()=>$('avatarFileInput').click());
  $('avatarFileInput').addEventListener('change',async event=>{const file=event.target.files?.[0];if(!file||!currentUser)return;if(!/^image\/(jpeg|png|webp)$/.test(file.type)){message('profileMessage','Choose a JPG, PNG or WEBP image.','error');event.target.value='';return;}if(file.size>5*1024*1024){message('profileMessage','Profile photo must be 5 MB or smaller.','error');event.target.value='';return;}const ext=file.type==='image/png'?'png':file.type==='image/webp'?'webp':'jpg',path=currentUser.id+'/avatar.'+ext;$('customerAvatarButton').disabled=true;message('profileMessage','Uploading profile photo…');try{const {error}=await sb.storage.from(AVATAR_BUCKET).upload(path,file,{upsert:true,contentType:file.type,cacheControl:'3600'});if(error)throw error;const {data}=sb.storage.from(AVATAR_BUCKET).getPublicUrl(path);const url=data.publicUrl+'?v='+Date.now();const {error:metaError}=await sb.auth.updateUser({data:{avatar_url:url}});if(metaError)throw metaError;currentUser.user_metadata={...(currentUser.user_metadata||{}),avatar_url:url};updateAvatar(url,$('profileForm').elements.full_name.value);message('profileMessage','Profile photo updated successfully.','success');}catch(e){message('profileMessage',e.message||'Could not upload photo. Check the customer-avatars storage bucket and its policies.','error');}finally{$('customerAvatarButton').disabled=false;event.target.value='';}});
  async function loadLoyalty(){
    const host=$('loyaltyTransactions');if(!host||!currentUser)return;
    host.innerHTML='<p class="ca-muted">Loading points activity…</p>';
    const {data,error}=await sb.rpc('get_my_loyalty_summary');
    if(error){host.innerHTML='<p class="ca-error">Loyalty points are unavailable. Please ask the store to complete the loyalty setup.</p>';if($('redeemLoyaltyButton'))$('redeemLoyaltyButton').disabled=true;if($('loyaltyRedeemPoints'))$('loyaltyRedeemPoints').disabled=true;return;}
    const d=Array.isArray(data)?data[0]:data||{};
    const balance=Number(d.balance||0);$('loyaltyBalance').textContent=balance.toLocaleString('en-BD');$('loyaltyEarned').textContent=Number(d.lifetime_earned||0).toLocaleString('en-BD');$('loyaltyRedeemed').textContent=Number(d.lifetime_redeemed||0).toLocaleString('en-BD');
    $('loyaltyRedeemPoints').max=Math.max(100,balance);$('loyaltyRedeemPoints').value=balance>=100?Math.floor(balance/100)*100:100;$('loyaltyRedeemPoints').disabled=balance<100;$('redeemLoyaltyButton').disabled=balance<100;if(balance<100)message('loyaltyRedeemMessage','Earn at least 100 points from delivered orders to create a voucher.','');
    const rows=Array.isArray(d.transactions)?d.transactions:[];
    host.innerHTML=rows.map(x=>`<div class="ca-loyalty-transaction"><span><b>${safe(x.description||x.transaction_type)}</b><small>${safe(x.created_at?new Date(x.created_at).toLocaleDateString('en-GB'):'')}</small></span><strong class="${Number(x.points_change)<0?'is-negative':'is-positive'}">${Number(x.points_change)>0?'+':''}${Number(x.points_change)} pts</strong></div>`).join('')||'<div class="ca-empty"><b>No points activity yet.</b><p>Your points will appear here after an eligible order is delivered.</p></div>';
  }
  $('loyaltyRedeemForm')?.addEventListener('submit',async event=>{
    event.preventDefault();if(!currentUser)return;
    const points=Math.floor(Number($('loyaltyRedeemPoints').value||0)),button=$('redeemLoyaltyButton'),msg=$('loyaltyRedeemMessage');
    if(points<100||points%100!==0){message('loyaltyRedeemMessage','Redeem points in multiples of 100. Minimum 100 points.','error');return;}
    setBusy(button,true,'CREATING VOUCHER…');message('loyaltyRedeemMessage','');$('loyaltyVoucherBox').hidden=true;
    try{
      const {data,error}=await sb.rpc('create_loyalty_coupon',{p_points:points});if(error)throw error;
      const d=Array.isArray(data)?data[0]:data||{};
      if(!d.coupon_code)throw new Error('Voucher response was incomplete. Please refresh your account.');
      $('loyaltyVoucherCode').textContent=d.coupon_code;$('loyaltyVoucherValue').textContent='Save '+money(d.discount_amount)+' · '+Number(d.points_spent).toLocaleString('en-BD')+' points used';
      $('loyaltyVoucherExpiry').textContent='Expires '+new Date(d.expires_at).toLocaleDateString('en-GB');$('loyaltyVoucherBox').hidden=false;
      await loadLoyalty();message('loyaltyRedeemMessage','Voucher created. Copy the code and apply it at checkout.','success');
    }catch(e){message('loyaltyRedeemMessage',e.message||'Could not create a voucher.','error');}
    finally{setBusy(button,false,'CREATE DISCOUNT VOUCHER');const balance=Number(String($('loyaltyBalance')?.textContent||'0').replace(/,/g,''));$('redeemLoyaltyButton').disabled=balance<100;$('loyaltyRedeemPoints').disabled=balance<100;}
  });
  $('copyLoyaltyVoucher')?.addEventListener('click',async()=>{const code=$('loyaltyVoucherCode')?.textContent||'';if(!code)return;try{await navigator.clipboard.writeText(code);message('loyaltyRedeemMessage','Voucher code copied.','success');}catch(_){message('loyaltyRedeemMessage','Select and copy the voucher code above.','error');}});
  $('refreshLoyaltyButton')?.addEventListener('click',loadLoyalty);
  async function loadOrders(){if(!currentUser)return;const host=$('accountOrders');host.innerHTML='<p class="ca-muted">Loading your orders…</p>';const {data,error}=await sb.from('orders').select('id,order_number,status,created_at,delivery_area,subtotal,delivery_fee,total').eq('customer_id',currentUser.id).order('created_at',{ascending:false}).limit(50);if(error){host.innerHTML='<p class="ca-error">Orders could not be loaded: '+safe(error.message)+'</p>';return;}currentOrders=data||[];if(!currentOrders.length){host.innerHTML='<div class="ca-empty"><b>No account orders yet.</b><p>Your next order, placed while signed in, will appear here.</p><a href="index.html">Explore the collection ↗</a></div>';return;}const labels={pending:'Pending',confirmed:'Confirmed',processing:'Processing',shipped:'Shipped',delivered:'Delivered',cancelled:'Cancelled'};host.innerHTML=currentOrders.map((o,i)=>`<button type="button" class="ca-order" data-order-index="${i}"><span class="ca-order-top"><span><b>${safe(o.order_number)}</b><small>${safe(o.created_at?new Date(o.created_at).toLocaleDateString('en-GB'):'')}</small></span><span class="ca-status">${safe(labels[o.status]||o.status||'Pending')}</span></span><span class="ca-order-bottom"><span>${o.delivery_area==='inside_dhaka'?'Inside Dhaka':'Outside Dhaka'} · View details ↗</span><b>${money(o.total)}</b></span></button>`).join('');host.querySelectorAll('[data-order-index]').forEach(btn=>btn.addEventListener('click',()=>openOrderDetails(currentOrders[Number(btn.dataset.orderIndex)])));if(activeOrderId&&!$('orderDetailModal').hidden){const latest=currentOrders.find(x=>x.id===activeOrderId);if(latest)renderOrderDetails(latest);}}
  function orderTimeline(status,createdAt){
    const steps=[['Order placed','We received your order.'],['Confirmed','Your order has been confirmed.'],['Preparing','Your items are being prepared.'],['Shipped','Your order is on its way.'],['Delivered','Your order has been delivered.']];
    const index={pending:0,confirmed:1,processing:2,shipped:3,delivered:4};
    if(status==='cancelled')return `<section class="ca-live-timeline is-cancelled"><div class="ca-timeline-heading"><span class="ca-timeline-symbol">×</span><span><b>Order cancelled</b><small>This order will not move through delivery.</small></span></div></section>`;
    const active=Math.max(0,index[status]??0);
    return `<section class="ca-live-timeline"><div class="ca-timeline-title"><span>LIVE ORDER TIMELINE</span><small>${safe(status||'pending').toUpperCase()}</small></div><ol class="ca-timeline-steps">${steps.map((step,i)=>`<li class="${i<active?'is-done':i===active?'is-current':'is-upcoming'}"><span class="ca-timeline-dot">${i<active?'✓':i===active?'•':''}</span><span class="ca-timeline-copy"><b>${step[0]}</b><small>${step[1]}</small>${i===0&&createdAt?`<em>${safe(new Date(createdAt).toLocaleString('en-GB'))}</em>`:''}</span></li>`).join('')}</ol><p class="ca-timeline-refresh">Status updates automatically while this page is open.</p></section>`;
  }
  function renderOrderDetails(o){
    if(!o)return;
    const labels={pending:'Pending',confirmed:'Confirmed',processing:'Preparing',shipped:'Shipped',delivered:'Delivered',cancelled:'Cancelled'};
    $('orderDetailTitle').textContent='Order '+(o.order_number||'');
    const cancelAction=o.status==='pending'?`<section class="ca-cancel-order-box"><p>Changed your mind? You can cancel this order while it is still pending.</p><button type="button" class="ca-cancel-order-button" id="cancelMyOrderButton">CANCEL ORDER</button><p class="ca-cancel-order-message" id="cancelMyOrderMessage" role="status" aria-live="polite"></p></section>`:'';
    $('orderDetailContent').innerHTML=orderTimeline(o.status,o.created_at)+`<dl class="ca-order-detail-list"><div><dt>Order number</dt><dd>${safe(o.order_number||'—')}</dd></div><div><dt>Date</dt><dd>${safe(o.created_at?new Date(o.created_at).toLocaleString('en-GB'):'—')}</dd></div><div><dt>Status</dt><dd>${safe(labels[o.status]||o.status||'Pending')}</dd></div><div><dt>Delivery area</dt><dd>${o.delivery_area==='inside_dhaka'?'Inside Dhaka':'Outside Dhaka'}</dd></div><div><dt>Subtotal</dt><dd>${money(o.subtotal)}</dd></div><div><dt>Delivery fee</dt><dd>${money(o.delivery_fee)}</dd></div><div class="total"><dt>Total</dt><dd>${money(o.total)}</dd></div></dl>`+cancelAction;
    const cancelButton=$('cancelMyOrderButton');
    if(cancelButton)cancelButton.addEventListener('click',()=>cancelPendingOrder(o,cancelButton));
  }
  async function cancelPendingOrder(order,button){
    if(!currentUser||!order?.id||order.status!=='pending')return;
    if(!window.confirm('Are you sure you want to cancel order '+(order.order_number||'')+'? This cannot be undone.'))return;
    const result=$('cancelMyOrderMessage');
    button.disabled=true;button.textContent='CANCELLING…';if(result)result.textContent='';
    try{
      const {error}=await sb.rpc('customer_cancel_my_pending_order',{p_order_id:order.id});
      if(error)throw error;
      if(result){result.textContent='Your order has been cancelled successfully.';result.classList.add('is-success');}
      await loadOrders();
    }catch(e){
      if(result)result.textContent=e.message||'Could not cancel this order. Please refresh and try again.';
      button.disabled=false;button.textContent='CANCEL ORDER';
    }
  }
  function openOrderDetails(o){if(!o)return;activeOrderId=o.id;renderOrderDetails(o);$('orderDetailModal').hidden=false;document.body.classList.add('ca-modal-open');}
  function closeOrderDetails(){activeOrderId=null;$('orderDetailModal').hidden=true;document.body.classList.remove('ca-modal-open');}
  $('closeOrderDetail').addEventListener('click',closeOrderDetails);$('orderDetailModal').addEventListener('click',e=>{if(e.target===$('orderDetailModal'))closeOrderDetails();});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('orderDetailModal').hidden)closeOrderDetails();});
  async function loadWishlist(){if(!currentUser||wishlistBusy)return;wishlistBusy=true;const host=$('accountWishlist');host.innerHTML='<p class="ca-muted">Loading your wishlist…</p>';try{const ids=JSON.parse(localStorage.getItem('or_wishlist')||'[]').map(String);if(!ids.length){host.innerHTML='<div class="ca-empty"><b>Your wishlist is empty.</b><p>Tap the heart on any product to save it here.</p><a href="index.html#new">Explore the collection ↗</a></div>';return;}const {data,error}=await sb.from('products').select('*').in('id',ids);if(error)throw error;const products=(data||[]).filter(p=>p.is_active!==false);if(!products.length){host.innerHTML='<div class="ca-empty"><b>Your wishlist is empty.</b><p>Saved products may no longer be available.</p><a href="index.html#new">Explore the collection ↗</a></div>';return;}host.innerHTML='<div class="ca-wishlist-grid">'+products.map(p=>{const img=p.image_urls?.[0]||p.image||'';return `<article class="ca-wishlist-card"><a href="product.html?id=${encodeURIComponent(p.id)}"><img src="${safe(img)}" alt="${safe(p.name)}" loading="lazy"><span><b>${safe(p.name)}</b><small>${money(p.sale_price&&Number(p.sale_price)>0?Math.min(Number(p.sale_price),Number(p.price)):p.price)}</small></span></a><button type="button" data-remove-wish="${safe(p.id)}" aria-label="Remove ${safe(p.name)} from wishlist">×</button></article>`;}).join('')+'</div>';host.querySelectorAll('[data-remove-wish]').forEach(b=>b.addEventListener('click',()=>{const id=b.dataset.removeWish;const next=JSON.parse(localStorage.getItem('or_wishlist')||'[]').map(String).filter(x=>x!==id);localStorage.setItem('or_wishlist',JSON.stringify(next));loadWishlist();}));}catch(e){host.innerHTML='<p class="ca-error">Wishlist could not be loaded: '+safe(e.message||e)+'</p>';}finally{wishlistBusy=false;}}
  $('refreshOrdersButton').addEventListener('click',loadOrders);window.setInterval(()=>{if(currentUser)loadOrders();},60000);$('refreshWishlistButton').addEventListener('click',loadWishlist);window.addEventListener('storage',e=>{if(e.key==='or_wishlist')loadWishlist();});
  document.querySelector('.ca-mobile-nav').addEventListener('click',e=>{const a=e.target.closest('a');if(!a)return;if((a.hash==='#ordersSection'||a.hash==='#profileSection'||a.hash==='#wishlistSection')&&!currentUser){e.preventDefault();showAuth('login');window.scrollTo({top:0,behavior:'smooth'});message('authMessage','Please sign in to view your account.','error');}});
  $('signOutButton').addEventListener('click',async()=>{const button=$('signOutButton');button.disabled=true;try{suppressNextSignedOut=true;const {error}=await sb.auth.signOut();if(error){suppressNextSignedOut=false;throw error;}currentUser=null;showAuth('login');}catch(e){message('profileMessage',authError(e,'Could not sign out.'),'error');}finally{button.disabled=false;}});
  sb.auth.onAuthStateChange((event,session)=>{
    if(event==='PASSWORD_RECOVERY'){recoveryMode=true;setTimeout(showPasswordReset,0);return;}
    if(event==='SIGNED_OUT'){
      currentUser=null;
      if(suppressNextSignedOut){suppressNextSignedOut=false;return;}
      if(authReady&&!recoveryMode)setTimeout(()=>showAuth('login'),0);
      return;
    }
    if(event==='SIGNED_IN'&&session?.user&&authReady&&!recoveryMode){
      setTimeout(()=>loadAccount(session.user).catch(e=>{showAuth('login');message('authMessage',authError(e,'Could not load your account.'),'error');}),0);
    }
  });
  sb.auth.getSession().then(async({data,error})=>{
    authReady=true;
    if(recoveryMode){showPasswordReset();return;}
    if(error){showAuth('login');message('authMessage',authError(error,'Could not restore your session.'),'error');return;}
    if(data.session?.user){try{await loadAccount(data.session.user);}catch(e){showAuth('login');message('authMessage',authError(e,'Could not load your account.'),'error');}}
    else showAuth('login');
  }).catch(e=>{authReady=true;showAuth('login');message('authMessage',authError(e,'Could not restore your session.'),'error');});
})();
