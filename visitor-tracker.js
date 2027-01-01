(function () {
  'use strict';
  if (window.__orVisitorCounterStarted) return;
  window.__orVisitorCounterStarted = true;

  const SUPABASE_URL = 'https://hhvpajotquhhatrraamx.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_p89OyWNamcMqf70A-dTeIw_TLzev2ZE';
  const scriptUrl = document.currentScript && document.currentScript.src;
  const scriptSite = scriptUrl ? new URL(scriptUrl).searchParams.get('or-site') : null;
  const site = scriptSite || (location.hostname.includes('blogspot.') ? 'blogger' : 'github');
  const KEY = 'or_visitor_id_v1';
  function visitorId() {
    let id = localStorage.getItem(KEY);
    if (!id) {
      id = (window.crypto && crypto.randomUUID)
        ? crypto.randomUUID()
        : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
            const r = Math.random() * 16 | 0;
            return (c === 'x' ? r : (r & 3 | 8)).toString(16);
          });
      localStorage.setItem(KEY, id);
    }
    return id;
  }

  async function rpc(name, body) {
    const response = await fetch(SUPABASE_URL + '/rest/v1/rpc/' + name, {
      method: 'POST', referrerPolicy:'no-referrer',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': 'Bearer ' + SUPABASE_KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body || {})
    });
    if (!response.ok) throw new Error('Visit tracking request failed: ' + response.status);
    return response.status === 204 ? null : response.json();
  }

  // Keep attribution through internal navigation, discarding raw URLs, search
  // terms and ad click IDs. Use only the public product UUID to label a page.
  function contextInfo() {
    const file=location.pathname.split('/').pop().toLowerCase();
    const pages={'':'Home','index.html':'Home','collections.htm':'Collections','account.html':'Account',
      'my-orders.html':'Orders','wishlist.html':'Wishlist','product.html':'Product','contact.html':'Contact',
      'about.html':'About','blog.html':'Blog','terms.html':'Terms','shipping-policy.html':'Shipping',
      'privacy-policy.html':'Privacy','return-policy.html':'Returns'};
    const page=pages[file]||(file.startsWith('blog-')?'Article':'Other');
    const q=new URLSearchParams(location.search);
    const clean=(key,max=30)=>{
      const v=(q.get(key)||'').trim().toLowerCase();
      return v.length<=max && /^[a-z0-9_. -]+$/.test(v)&&!/[0-9]{7}/.test(v)?v.replace(/ +/g,'-'):'';
    };
    let host='',internal=false;
    try{
      const ref=new URL(document.referrer);
      internal=ref.origin===location.origin;
      if(!internal&&/^https?:$/.test(ref.protocol))host=ref.hostname.toLowerCase().replace(/^www\./,'');
    }catch{}
    if(!/^[a-z0-9.-]{2,64}$/.test(host)||/^[0-9.]+$|[0-9]{7}/.test(host))host='';
    const medium=clean('utm_medium'),campaign=clean('utm_campaign',60);
    const tagged=clean('utm_source',48);
    let source=tagged||(q.has('gclid')?'google':q.has('fbclid')?'facebook':q.has('ttclid')?'tiktok':host);
    const match=source.match(/(?:^|\.)(facebook|fb|instagram|tiktok|linkedin|twitter|pinterest|youtube|bing|yahoo|duckduckgo|whatsapp|google)(?:\.(?:com|co|net|org)(?:\.[a-z]{2})?|\.[a-z]{2})?$/);
    if(match)source=match[1];
    if(['t.co','x.com'].includes(source))source='x';
    if(['wa.me','whatsapp.com'].includes(source))source='whatsapp';
    if(['t.me','telegram.me'].includes(source))source='telegram';
    if(['l.messenger.com','messenger.com'].includes(source))source='messenger';
    let channel='Direct';
    if(q.has('gclid')||q.has('ttclid')||/^(paid|cpc|ppc|display|cpm|ads)/.test(medium))channel='Paid';
    else if(/email|newsletter/.test(medium))channel='Email';
    else if(['telegram','whatsapp','messenger'].includes(source))channel='Messaging';
    else if(/^(fb|facebook|ig|instagram|linkedin|tiktok|pinterest|twitter|x|youtube)$/.test(source)||medium==='social')channel='Social';
    else if(/^(google|bing|yahoo|duckduckgo)$/.test(source))channel='Search';
    else if(tagged||campaign||medium)channel='Campaign';
    else if(source)channel='Referral';
    let attr={source,channel,medium,campaign};
    try{
      const prev=JSON.parse(sessionStorage.getItem('or_entry_v1')||'null');
      if(prev&&(internal||!document.referrer)&&channel==='Direct'&&Date.now()-prev.at<1800000)attr=prev.attr;
      sessionStorage.setItem('or_entry_v1',JSON.stringify({at:Date.now(),attr}));
    }catch{}
    const ua=navigator.userAgent,ipad=/iPad/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1);
    const device=ipad||/Tablet|Android(?!.*Mobile)/i.test(ua)?'Tablet':/Mobile|iPhone|Android/i.test(ua)?'Mobile':'Desktop';
    const os=ipad||/iPhone|iPod/.test(ua)?'iOS':/Android/.test(ua)?'Android':/Windows/.test(ua)?'Windows':/Mac OS/.test(ua)?'macOS':/CrOS/.test(ua)?'ChromeOS':/Linux/.test(ua)?'Linux':'Other';
    const browser=/Instagram/i.test(ua)?'Instagram':/FBAN|FBAV/.test(ua)?'Facebook':/SamsungBrowser/.test(ua)?'Samsung':/Edg/.test(ua)?'Edge':/Firefox|FxiOS/.test(ua)?'Firefox':/OPR/.test(ua)?'Opera':/Chrome|CriOS/.test(ua)?'Chrome':/Safari/.test(ua)?'Safari':'Other';
    const id=q.get('id');
    return {...attr,site,page,product:page==='Product'&&/^[0-9a-f-]{36}$/i.test(id||'')?id:null,
      device,os,browser,zone:Intl.DateTimeFormat().resolvedOptions().timeZone||''};
  }

  function watchPage(visitor){
    if(/bot\b|crawler|spider|headless|preview|facebookexternalhit/i.test(navigator.userAgent))return;
    const view=crypto.randomUUID(),info=contextInfo();
    let timer,shown=false,started=false;
    function send(state){
      const ctl=new AbortController(),expiry=setTimeout(()=>ctl.abort(),10000);
      fetch(SUPABASE_URL+'/rest/v1/rpc/or_visit_ping',{
        method:'POST',referrerPolicy:'no-referrer',credentials:'omit',keepalive:state==='hide',
        headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},
        signal:ctl.signal,
        body:JSON.stringify({p_visitor:visitor,p_view:view,p_state:state,p_info:state==='hide'?null:info})
      }).catch(()=>{}).finally(()=>clearTimeout(expiry));
    }
    function change(){
      const visible=document.visibilityState!=='hidden';
      if(visible===shown)return;
      shown=visible;clearInterval(timer);
      if(!shown){send('hide');return}
      send(started?'ping':'open');started=true;
      timer=setInterval(()=>{if(shown&&navigator.onLine!==false)send('ping')},18000);
    }
    document.addEventListener('visibilitychange',change);
    window.addEventListener('pagehide',()=>{if(shown){shown=false;clearInterval(timer);send('hide')}});
    window.addEventListener('pageshow',change);
    window.addEventListener('online',()=>{if(shown)send('ping')});
    change();
  }

  async function start() {
    try {
      if(navigator.doNotTrack!=='1'&&navigator.globalPrivacyControl!==true){
        let visitor;
        try{visitor=visitorId()}catch{visitor=crypto.randomUUID()}
        try{watchPage(visitor)}catch{}
        await rpc('track_site_visit', { p_visitor_id:visitor, p_site:site });
      }
    } catch (error) {
      console.warn('Outfit Reload visit tracking:', error);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
