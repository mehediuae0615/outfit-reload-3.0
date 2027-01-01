(()=>{
 'use strict';
 const host=document.getElementById('liveTraffic'),shell=document.getElementById('adminApp');
 if(!host||!shell)return;
 const root=host.attachShadow({mode:'open'}),q=id=>root.getElementById(id);
 root.innerHTML=`<link rel="stylesheet" href="live-traffic.css?v=1">
<div class="wrap" lang="bn">
 <div class="mast"><div><span class="over">OUTFIT RELOAD &nbsp; / &nbsp; TRAFFIC</span><h2>লাইভ ভিজিটর</h2></div><button id="reload">↻ রিফ্রেশ</button></div>
 <div class="hero">
  <div class="counter"><div class="now"><i></i><b id="state" role="status">সংযোগ হচ্ছে</b></div>
  <div><strong id="current">—</strong> <span>এখন অনলাইনে</span></div><small id="updated">বাংলাদেশ সময়</small></div>
  <div class="chart"><div><b>গত ৩০ মিনিট</b><span id="sum"></span></div><div class="bars" id="bars" role="img" aria-label="প্রতি মিনিটে পেজ ভিউ"></div><div class="scale"><small id="start"></small><small>এখন</small></div></div>
 </div>
 <p id="warn" hidden role="alert"></p>
 <div class="kpis">
  <div><span>গত ৫ মিনিটে</span><strong id="recent">—</strong></div>
  <div><span>আজকের ভিজিটর</span><strong id="today">—</strong></div>
  <div><span>২৪ ঘণ্টার ভিজিটর</span><strong id="day">—</strong></div>
  <div><span>২৪ ঘণ্টার পেজ ভিউ</span><strong id="views">—</strong></div>
 </div>
 <div class="head"><h3>ট্রাফিকের বিস্তারিত</h3><div class="tabs"><button id="live" aria-pressed="true">এখন</button><button id="all" aria-pressed="false">গত ২৪ ঘণ্টা</button></div></div>
 <div class="block"><div class="line"><b id="listTitle">অনলাইন ভিজিটর</b><span id="count"></span></div><div id="rows"></div></div>
 <div id="groups"></div>
 <details class="help"><summary>ভিজিটর কীভাবে গোনা হয়?</summary>
 <p>একই ব্রাউজারের একাধিক ট্যাব একবার গোনা হয়। ট্যাব সামনে থাকলে ১৮ সেকেন্ড পরপর সংকেত আসে। ট্যাব বন্ধ হলে বা আড়ালে গেলে তালিকা থেকে সরে যায়। সংযোগ হঠাৎ কেটে গেলে সর্বোচ্চ ৪৫ সেকেন্ড পর অফলাইন ধরা হয়।</p>
 <p>চার্টে প্রতি মিনিটে নতুন পেজ খোলার সংখ্যা। নিচের হিসাবে প্রতিটি ব্রাউজারের সর্বশেষ সক্রিয় পেজ ও উৎস একবার ধরা হয়। তালিকায় সর্বশেষ ১০০টি ব্রাউজার, বিভাগে শীর্ষ ২০টি ফল। আজকের মোট আগের কাউন্টার থেকে, বিস্তারিত হিসাব নতুন ট্র্যাকার চালুর পর থেকে।</p>
 <p>দেশ, অঞ্চল ও শহর নেটওয়ার্ক থেকে পাওয়া গেলে দেখানো হয়। VPN বা মোবাইল নেটওয়ার্কে অবস্থান ভুল হতে পারে। টাইমজোন ডিভাইসের সেটিং, বর্তমান শহরের প্রমাণ নয়। উৎস না পাঠালে সরাসরি হিসেবে দেখায়। ট্র্যাকিং বন্ধ রাখা ব্রাউজার বাদ পড়তে পারে।</p>
 </details>
</div>`;
 const fmt=n=>n.toLocaleString('bn-BD');
 const clock=t=>new Date(t).toLocaleTimeString('bn-BD',{timeZone:'Asia/Dhaka',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
 const node=(tag,cls,value)=>{const e=document.createElement(tag);e.className=cls||'';if(value!=null)e.textContent=value;return e};
 const names=typeof Intl.DisplayNames==='function'?new Intl.DisplayNames(['bn'],{type:'region'}):null;
 const channels={Direct:'সরাসরি / উৎস অজানা',Search:'সার্চ',Paid:'বিজ্ঞাপন',Social:'সোশ্যাল মিডিয়া',Referral:'অন্য ওয়েবসাইট',Messaging:'মেসেজিং',Campaign:'ক্যাম্পেইন',Email:'ইমেইল'};
 const platforms={github:'GitHub Store',netlify:'Netlify',blogger:'Blogger'};
 const sections={source:'ট্রাফিকের উৎস',country:'দেশ',city:'শহর / অঞ্চল',page:'দেখছেন যে পেজ',channel:'কীভাবে এসেছেন',device:'ডিভাইস',campaign:'ক্যাম্পেইন',browser:'ব্রাউজার',os:'অপারেটিং সিস্টেম',site:'ওয়েবসাইট'};
 function label(k,v){
  if(!v||v==='Unknown')return 'অজানা';
  if(k==='country'&&/^[A-Z]{2}$/.test(v))return names?.of(v)||v;
  if(k==='site')return platforms[v]||v;
  if(k==='channel'||k==='source')return Object.hasOwn(channels,v)?channels[v]:v;
  return v;
 }
 const join=(...a)=>a.filter(Boolean).join(' · ');
 let data,live=true,active=false,epoch=0,busy=false,again=false,connected=false,sub,timer,handle,abort;
 function detail(a,b,dot){
  const el=node('div'),title=node('b',null,a);
  if(dot)title.prepend(node('i',dot));
  el.append(title,node('span','meta',b));return el;
 }
 function render(){
  q('live').setAttribute('aria-pressed',String(live));q('all').setAttribute('aria-pressed',String(!live));
  if(!data)return;
  const d=data,num=live?d.live:d.day;
  q('listTitle').textContent=live?'অনলাইন ভিজিটর':'গত ২৪ ঘণ্টার ভিজিটর';
  const list=d.rows.filter(r=>!live||r.live);
  q('count').textContent=(list.length<num?fmt(list.length)+' / ':'')+fmt(num)+' জন';
  const lines=list.map(r=>{
   const el=node('div','row'),seconds=Math.max(0,Math.floor((Date.parse(d.time)-Date.parse(r.seen))/1000));
   const stamp=seconds<60?fmt(seconds)+' সেকেন্ড আগে':seconds<3600?fmt(Math.floor(seconds/60))+' মিনিট আগে':fmt(Math.floor(seconds/3600))+' ঘণ্টা আগে';
   const place=join(r.city,r.region!==r.city?r.region:'');
   const country=r.country?label('country',r.country):'দেশ অজানা';
   const locationInfo=place|| (r.zone?'টাইমজোন · '+r.zone:'শহর অজানা');
   el.append(detail(country,locationInfo,r.live?'on':'off'),detail(r.title,join(platforms[r.site],r.device,r.os,r.browser)),detail(label('source',r.source||r.channel),join(r.source?label('channel',r.channel):'',r.medium,r.campaign)),detail(r.live?'অনলাইন':'সর্বশেষ',stamp));
   el.lastChild.className='age';return el
  });
  const scroll=q('rows').scrollTop;
  q('rows').replaceChildren(...(lines.length?lines:[node('div','empty',live?'এই মুহূর্তে কোনো সক্রিয় ভিজিটর নেই।':'এখনও কোনো ভিজিট রেকর্ড হয়নি।')]));
  q('rows').scrollTop=scroll;
  const ix=live?2:3;
  for(const [k,title] of Object.entries(sections)){
   const group=q(k+'Group'),items=d.breakdown.filter(v=>v[0]===k&&v[ix]>0).sort((a,b)=>b[ix]-a[ix]||a[1].localeCompare(b[1])).slice(0,20);
   const block=group.querySelector('.items'),top=block.scrollTop;
   group.firstChild.textContent=k==='page'&&!live?'সর্বশেষ দেখা পেজ':title;
   const frag=document.createDocumentFragment();
   for(const item of items){
    const line=node('div','barline'),track=node('div','track'),bar=node('div');
    line.append(node('span','',label(k,item[1])),node('b','',fmt(item[ix])));
    bar.style.width=Math.min(100,item[ix]/Math.max(1,num)*100)+'%';track.append(bar);frag.append(line,track);
   }
   if(!items.length)frag.append(node('div','empty',k==='campaign'?'কোনো ট্যাগ করা ক্যাম্পেইন নেই।':'তথ্য নেই'));
   block.replaceChildren(frag);block.scrollTop=top;
  }
 }
 for(const [k,title] of Object.entries(sections)){
  const el=node('div','group');el.id=k+'Group';el.append(node('h3','',title),node('div','items'));q('groups').append(el)
 }
 for(let i=0;i<30;i++)q('bars').append(node('span','zero'));
 function paint(d){
  q('warn').hidden=true;
  q('state').textContent=connected?'লাইভ':'অটো আপডেট · ৫ সেকেন্ড';
  q('state').parentElement.classList.add('ok');
  q('updated').textContent='হালনাগাদ '+clock(d.time)+' · বাংলাদেশ';
  q('current').textContent=fmt(d.live);
  for(const id of ['recent','today','day','views'])q(id).textContent=fmt(d[id]);
  const sum=fmt(d.minutes.reduce((s,n)=>s+n,0))+' পেজ ভিউ';
  q('sum').textContent=sum;q('bars').setAttribute('aria-label','গত ৩০ মিনিটে '+sum);
  const max=Math.max(1,...d.minutes),t=Date.parse(d.time);
  d.minutes.forEach((v,i)=>{
   const el=q('bars').children[i];el.className=v?'':'zero';el.style.height=v/max*100+'%';
   const at=clock(t-(29-i)*60000).slice(0,5);
   el.title=at+' · '+fmt(v);if(!i)q('start').textContent=at;
  });
  render();
 }
 async function refresh(){
  if(!active)return;
  if(busy){again=true;return}
  busy=true;q('reload').disabled=true;
  const id=epoch,ctl=abort=new AbortController(),deadline=setTimeout(()=>ctl.abort(),11000);
  try{
   const result=await sb.rpc('or_live_traffic').abortSignal(ctl.signal);
   if(id!==epoch)return;
   if(result.error||!result.data)throw Error('unavailable');
   data=result.data;paint(data)
  }catch{
   if(id!==epoch)return;
   q('state').textContent='সংযোগ নেই';q('state').parentElement.classList.remove('ok');
   q('warn').textContent=data?'সর্বশেষ পাওয়া তথ্য দেখানো হচ্ছে। আবার সংযোগের চেষ্টা চলছে।':'তথ্য আসেনি। মালিকের অ্যাকাউন্ট ও ইন্টারনেট সংযোগ যাচাই করো।';
   q('warn').hidden=false
  }finally{
   clearTimeout(deadline);
   if(id===epoch){busy=false;q('reload').disabled=false;if(again){again=false;schedule()}}
  }
 }
 function schedule(){
  if(!active||handle)return;
  handle=setTimeout(()=>{handle=null;refresh()},350);
 }
 function sync(){
  const visible=!host.hidden&&!shell.hidden&&shell.dataset.adminView==='liveTraffic'&&!document.hidden&&currentAdminRole==='owner';
  if(active===visible)return;
  active=visible;epoch++;connected=false;again=false;busy=false;
  if(!active){
   clearInterval(timer);clearTimeout(handle);handle=null;abort?.abort();
   if(sub)sb.removeChannel(sub).catch(()=>{});sub=null;
   if(shell.hidden||host.hidden||currentAdminRole!=='owner'){
    data=null;q('rows').replaceChildren();root.querySelectorAll('.items').forEach(el=>el.replaceChildren());
    for(const id of ['current','recent','today','day','views','count','sum','updated'])q(id).textContent='—';
   }
   return;
  }
  refresh();timer=setInterval(refresh,5000);
  const id=epoch;
  try{
   sub=sb.channel('owner-traffic-'+id).on('postgres_changes',{event:'UPDATE',schema:'public',table:'live_traffic_signal'},()=>{if(id===epoch)schedule()});
   sub.subscribe(status=>{if(id!==epoch)return;connected=status==='SUBSCRIBED';if(connected)schedule()})
  }catch{}
 }
 const observer=new MutationObserver(sync);
 observer.observe(shell,{attributes:true,attributeFilter:['hidden','data-admin-view']});
 observer.observe(host,{attributes:true,attributeFilter:['hidden']});
 document.addEventListener('visibilitychange',sync);
 window.addEventListener('online',schedule);
 q('reload').onclick=refresh;q('live').onclick=()=>{live=true;render()};q('all').onclick=()=>{live=false;render()};
 sync();
})();
