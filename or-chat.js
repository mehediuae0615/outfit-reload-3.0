import {catalog,match,reference,money,addSet} from './or-catalog.js';

const endpoint='https://outfit-reload-chat.myg4183.workers.dev/';
const bn=()=>document.documentElement.lang==='bn';
const t=(en,bangla)=>bn()?bangla:en;
const host=document.createElement('div');
host.id='or-conversation';
host.dataset.orNoTranslate='1';
const root=host.attachShadow({mode:'open'});
const icon='<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M10.2 3c1.1 6.1 2.7 7.8 8.7 9.1-6 1-7.6 3-8.7 9-1.3-6-3-8-9-9C7.2 10.8 9 9.1 10.2 3Z"/><path d="M19 0q.6 4 4.8 4.8Q19.6 5.4 19 10q-.6-4.6-5-5.2Q18.4 4 19 0Z"/></svg>';
root.innerHTML=`<style>:host{display:none}</style>
<link rel="stylesheet" href="${new URL('./or-chat.css',import.meta.url)}">
<button class="launcher" aria-haspopup="dialog">${icon}<span>OR AI</span></button>
<dialog aria-label="OR AI">
 <header><span class="avatar">${icon}</span><div><strong>OR AI</strong><small>OUTFIT RELOAD</small></div>
  <button class="reset"></button><button class="close"><svg viewBox="0 0 24 24" width="21" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m5 5 14 14M19 5 5 19"/></svg></button>
 </header>
 <main><section class="start"><span class="star">${icon}</span><h2></h2><p></p><div class="ideas"></div></section>
 <section class="history" role="log" aria-live="polite" aria-relevant="additions"></section></main>
 <footer><div class="notice"></div>
 <form><textarea maxlength="1200" rows="1" dir="auto"></textarea>
 <button class="send" type="submit" disabled><svg viewBox="0 0 24 24" width="22" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2" aria-hidden="true"><path d="M12 20V4M5 11l7-7 7 7"/></svg></button></form>
 <div class="fine"><span></span> · <a href="privacy-policy.html#or-chat-privacy"></a></div></footer>
</dialog>`;
document.body.append(host);
const $=s=>root.querySelector(s);
const log=$('.history'),input=$('textarea'),dialog=$('dialog'),main=$('main'),send=$('.send'),launch=$('.launcher');
function node(parent,type,text,cls){
 const el=document.createElement(type);
 if(text)el.textContent=text;
 if(cls)el.className=cls;
 parent.append(el);return el;
}
function link(parent,label,href){
 const a=node(parent,'a',label);a.href=href;return a;
}
function bubble(text,user=false){
 const el=node(log,'div',text,user?'user':'answer');el.dir='auto';return el;
}
function bottom(){main.scrollTop=main.scrollHeight}
let turns=[],pending=null,previous='',idle;
function reset(){
 pending?.abort();pending=null;turns=[];previous='';log.replaceChildren();
 $('.start').hidden=false;input.value='';resize();clearTimeout(idle);
}
function locale(){
 launch.setAttribute('aria-label',t('Chat with OR AI','OR AI-এর সঙ্গে কথা বলুন'));
 $('.reset').textContent=t('Clear chat','চ্যাট মুছুন');
 $('.close').setAttribute('aria-label',t('Close','বন্ধ করুন'));
 $('h2').textContent=t('What’s on your mind?','কী নিয়ে কথা বলবে?');
 $('.start p').textContent=t('Tell me about your day, ask a question or put a look together.','দিনটা কেমন গেল বলো, যেকোনো প্রশ্ন করো বা একসঙ্গে একটা লুক সাজাই।');
 const ideas=$('.ideas');ideas.replaceChildren();
 for(const q of [t('Let’s talk about my day','আজ একটু গল্প করি'),t('An outfit under ৳2,000','২,০০০ টাকায় একটা সেট চাই'),t('Help me find my size','সাইজ বাছতে সাহায্য করো'),t('How does delivery work?','ডেলিভারি কীভাবে হয়?')]){
  const chip=node(ideas,'button',q);
  chip.onclick=()=>{input.value=q;resize();input.focus()};
 }
 input.placeholder=t('Ask me anything…','যা ইচ্ছা লিখো…');input.setAttribute('aria-label',input.placeholder);
 send.setAttribute('aria-label',t('Send','পাঠান'));
 $('.notice').textContent=t('Sending shares recent messages with Cloudflare Workers AI. Leave out private details, passwords and codes.','পাঠালে সাম্প্রতিক কথাগুলো Cloudflare Workers AI-এ যাবে। ব্যক্তিগত তথ্য, পাসওয়ার্ড বা কোড লিখো না।');
 $('.fine span').textContent=t('AI can make mistakes','AI ভুল করতে পারে');
 $('.fine a').textContent=t('Privacy','গোপনীয়তা');
}
function resize(){
 input.style.height='auto';input.style.height=Math.min(120,input.scrollHeight)+'px';
 send.disabled=!input.value.trim()||!!pending;
}
function place(){
 if(!dialog.open)return;
 const v=window.visualViewport;
 host.style.setProperty('--height',(v?.height||innerHeight)+'px');
 host.style.setProperty('--offset',(v?.offsetTop||0)+'px');
}
locale();new MutationObserver(locale).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
window.visualViewport?.addEventListener('resize',place);
window.visualViewport?.addEventListener('scroll',place);
launch.onclick=()=>{dialog.showModal();place();resize();bottom()};
$('.close').onclick=()=>dialog.close();
$('.reset').onclick=()=>{reset();input.focus()};
dialog.onclose=()=>{launch.focus({preventScroll:true})};
dialog.onclick=e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}};
window.addEventListener('pagehide',()=>{if(dialog.open)dialog.close();reset()});
input.oninput=resize;
input.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&!matchMedia('(pointer: coarse)').matches){e.preventDefault();if(!send.disabled)$('form').requestSubmit()}};
function support(){
 const row=node(log,'div','','links');
 for(const [name,url] of [[t('Delivery','ডেলিভারি'),'shipping-policy.html'],[t('Returns','রিটার্ন'),'return-policy.html'],[t('My orders','আমার অর্ডার'),'my-orders.html'],[t('Contact us','যোগাযোগ'),'contact.html']])link(row,name,url);
}
function cards(items,asSet,parent=log){
 const box=node(parent,'div','','cards'),controls=[];
 for(const p of items){
  const row=node(box,'article'),url='product.html?id='+encodeURIComponent(p.id);
  const photo=link(row,'',url);photo.setAttribute('aria-label',p.name);
  if(typeof p.image==='string'&&p.image.startsWith('https://')){
   const img=node(photo,'img');img.alt=p.name;img.src=p.image;
  }
  const body=node(row,'div');link(body,p.name+' ↗',url);node(body,'strong',money(p.price));
  const select=node(body,'select');select.setAttribute('aria-label',p.name+' '+t('size and color','সাইজ ও রং'));
  select.add(new Option(t('Size & colour','সাইজ ও রং'),''));
  p.options.forEach((v,i)=>select.add(new Option([v.size,v.color].filter(Boolean).join(' · '),String(i))));
  controls.push({p,select});
 }
 const button=node(box,'button','','add'),status=node(box,'div','','info');status.setAttribute('role','status');
 const chosen=()=>controls.filter(c=>c.select.value!=='');
 const update=()=>{
  const selected=chosen(),all=asSet&&selected.length===items.length;
  button.disabled=!selected.length;
  const total=selected.reduce((n,x)=>n+x.p.price,0);
  button.textContent=selected.length?(all?t('Add set to bag','সেটটি ব্যাগে নাও'):t('Add to bag','ব্যাগে নাও'))+' · '+money(total):
   (asSet?t('Choose options · Set ','সাইজ বেছে নাও · সেট ')+money(items.reduce((n,p)=>n+p.price,0)):t('Choose size & colour','সাইজ আর রং বেছে নাও'));
 };
 controls.forEach(c=>c.select.onchange=update);update();
 button.onclick=async()=>{
  const selected=chosen();button.disabled=true;controls.forEach(c=>c.select.disabled=true);
  status.textContent=t('Checking stock…','স্টক দেখছি…');
  try{
   const fresh=await catalog(true);if(!box.isConnected||!dialog.open)return;
   const items=selected.map(({p,select})=>{
    const old=p.options[Number(select.value)],item=fresh.products.find(r=>r.id===p.id);
    const v=item?.options.find(o=>o.size===old.size&&o.color===old.color);
    if(!v||item.price!==p.price)throw Error();
    return {p:item,v};
   });
   if(!addSet(items))throw Error();
   location.assign('index.html?openBag=1');return;
  }catch{status.textContent=t('Check current price, stock and bag quantity on the product page.','পণ্যের পেজে বর্তমান দাম, স্টক ও ব্যাগের পরিমাণ দেখে নাও।')}
  finally{controls.forEach(c=>c.select.disabled=false);update()}
 };
}
function sizeFinder(products){
 const box=node(log,'div','','fit');
 node(box,'strong',t('Find your usual size','তোমার পরিচিত সাইজ খুঁজে দেখো'));
 node(box,'p',t('Sizes vary by cut. Check the measurements before ordering.','কাটিং অনুযায়ী মাপ বদলায়। অর্ডারের আগে মাপ মিলিয়ে নিও।'));
 const group=node(box,'select'),size=node(box,'select'),results=node(box,'div');
 group.setAttribute('aria-label',t('Category','ক্যাটাগরি'));
 size.setAttribute('aria-label',t('Your usual size','তোমার সাইজ'));
 for(const [val,label] of [['top',t('Shirts & tees','শার্ট ও টি-শার্ট')],['bottom',t('Pants','প্যান্ট')],['shoe',t('Shoes','জুতা')]]){
  if(products.some(p=>p.group===val))group.add(new Option(label,val));
 }
 group.onchange=()=>{
  results.replaceChildren();size.replaceChildren(new Option(t('Choose size','সাইজ বাছো'),''));
  const choices=products.filter(p=>p.group===group.value).flatMap(p=>p.sizes);
  for(const label of new Set(choices))size.add(new Option(label,label));
 };
 group.onchange();
 size.onchange=()=>{
  results.replaceChildren();
  const matches=products.filter(p=>p.group===group.value&&p.sizes.includes(size.value));
  if(matches.length)cards(matches.slice(0,4).map(p=>({...p,options:p.options.filter(v=>v.size===size.value)})),false,results);
  box.scrollIntoView({block:'start'});
 };
}
function sensitive(s){
 const q=s.replace(/[০-৯]/g,c=>'০১২৩৪৫৬৭৮৯'.indexOf(c));
 return /[\w.+-]+@[\w.-]+\.\w+|(?:\d[ .()-]*){9,}|(?:otp|pin|password|পাসওয়ার্ড|ওটিপি)\s*[:=]?\s*\d{3,}|\bOR-[A-Za-z0-9]{6,}/i.test(q);
}
function forget(){clearTimeout(idle);idle=setTimeout(reset,15*60*1000)}
async function ask(q){
 if(!q||pending)return;
 $('.start').hidden=true;
 if(sensitive(q)){forget();bubble(t('Remove contact details, codes and order IDs first. This message was not sent.','ফোন, ইমেইল, কোড বা অর্ডার নম্বর বাদ দাও। এই বার্তাটি পাঠানো হয়নি।'));support();bottom();return}
 forget();const ctrl=new AbortController();pending=ctrl;
 input.value='';resize();bubble(q,true);
 const wait=node(log,'div',t('Thinking…','ভাবছি…'),'wait');bottom();
 let store,query,answer,timeout;
 try{
  store=await catalog().catch(()=>null);
  if(ctrl.signal.aborted)return;
  const all=store?.products||[];
  const follow=/আরও|আরো|এর মধ্যে|এটার|ওটার|cheaper|instead|another|কম দামে|অন্যটা/i.test(q);
  query=match(follow?q+' '+previous:q,all);
  let shop=store?reference(store,query):'Catalog unavailable. Do not quote prices, stock or sizes. Refer store questions to support.';
  const context=[...turns,q];
  while(context.length>11||context.join('').length>5100)context.splice(0,2);
  timeout=setTimeout(()=>ctrl.abort(),42000);
  const r=await fetch(endpoint,{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',signal:ctrl.signal,
    headers:{'Content-Type':'application/json'},body:JSON.stringify({turns:context,shop})});
  if(!r.ok)throw Error();
  answer=(await r.json()).answer;
  if(!answer?.trim())throw Error();
 }catch{answer=''}finally{clearTimeout(timeout)}
 if(pending!==ctrl)return;
 const waitBefore=wait.previousElementSibling;wait.remove();pending=null;resize();forget();
 const all=store?.products||[],ids=[];
 const text=answer.replace(/\[\[\s*items\s*:\s*([\d,\s]+)\]\]/gi,(_,numbers)=>{ids.push(...numbers.split(',').map(Number));return ''}).replace(/\*\*/g,'').trim();
 const isSupport=/refund|deliver|shipping|exchange|return policy|order status|track order|support|contact|ডেলিভারি|ফেরত|রিটার্ন|যোগাযোগ|অর্ডার|কুরিয়ার|কুরিয়ার/i.test(q);
 let picks=[...new Set(ids)].map(i=>all[i-1]).filter(p=>p&&(!query?.budget||p.price<=query.budget)).slice(0,5);
 let set=false;
 if(query?.outfit&&(picks.length||!text||query.wanted.length||/বাজেট|টাকা|৳|budget|outfit/i.test(q))){
  if(query.picks.length){
   if(picks.length<2||query.budget)picks=query.picks;
   set=true;
  }else if(query.budget)picks=[];
 }else if(!picks.length&&query?.wanted.length&&(!text||/খুঁজ|দেখাও|দাম|show|find|stock|price|lagbe/i.test(q)))picks=query.list.slice(0,4);
 if(text||answer&&picks.length){
  const reply=text||t('Here are the options.','এগুলো দেখতে পারো।');
  bubble(reply);turns.push(q,reply.slice(0,1100));turns=turns.slice(-10);previous=q;
 }else{
  bubble(t('AI is temporarily unavailable. You can retry or browse the store.','AI এখন সাড়া দিচ্ছে না। আবার চেষ্টা করো বা দোকানে দেখে নাও।'));
  const row=node(log,'div','','links');
  node(row,'button',t('Retry','আবার চেষ্টা')).onclick=()=>{if(!pending){row.remove();ask(q)}};
  link(row,t('Browse','পণ্য দেখো'),'collections.htm');
  if(picks.length)bubble(t('Store matches','স্টোরে মিলেছে'));
  if(store&&isSupport&&store.fees.every(Number.isFinite))bubble(t('Delivery in Dhaka / elsewhere','ঢাকায় / ঢাকার বাইরে ডেলিভারি')+' · '+store.fees.map(money).join(' / ')+(store.threshold?t(' · Free from ',' · ফ্রি ডেলিভারি শুরু ')+money(store.threshold):''));
 }
 const firstNew=waitBefore?.nextElementSibling||log.firstElementChild;
 if(picks.length)cards(picks,set);
 if(all.length&&/সাইজ|মাপ বাছ|মাপ ঠিক|\bsize\b|sizing|ফিটিং/i.test(q))sizeFinder(all);
 if(isSupport||!answer)support();
 while(log.children.length>55)log.firstElementChild.remove();
 bottom();
 if(firstNew?.isConnected&&firstNew.getBoundingClientRect().top<main.getBoundingClientRect().top)firstNew.scrollIntoView({block:'start'});
}
$('form').onsubmit=e=>{e.preventDefault();ask(input.value.trim())};
