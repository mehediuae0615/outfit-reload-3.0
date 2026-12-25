/* Admin workspace navigation. Presentation only — server-side permissions remain authoritative. */
(function(){
  'use strict';
  const shell=document.getElementById('adminApp');
  if(!shell)return;
  const sidebar=document.getElementById('sidebar');
  const menu=document.getElementById('adminMenu');
  const quickMenu=document.getElementById('sidebarQuickMenu');
  const backdrop=document.getElementById('adminNavBackdrop');
  const title=document.getElementById('adminPageTitle');
  const main=shell.querySelector('.admin-main');
  const date=document.getElementById('adminDate');
  const roleLabel=document.getElementById('adminRoleLabel');
  const panels=[...shell.querySelectorAll('.admin-main > section[id]')];
  const links=[...sidebar.querySelectorAll('.side-link[href^="#"]')];
  const shortcuts=[...shell.querySelectorAll('[data-admin-shortcut]')];
  const mobile=window.matchMedia('(max-width: 800px)');
  const byId=id=>document.getElementById(id);
  let currentRole='', permissions={};
  const targetId=link=>link.getAttribute('href').slice(1);
  function available(id){
    const link=links.find(l=>targetId(l)===id),panel=byId(id);
    return !!link&&!link.hidden&&!!panel&&!panel.hidden;
  }
  function drawer(open,restore=false){
    open=!!open&&mobile.matches;
    sidebar.classList.toggle('open',open);
    shell.classList.toggle('admin-drawer-open',open);
    sidebar.inert=mobile.matches&&!open;
    if(main)main.inert=open;
    [menu,quickMenu].filter(Boolean).forEach(button=>{
      button.setAttribute('aria-expanded',String(open));
      button.setAttribute('aria-label',open?'Close navigation':'Open navigation');
    });
    if(open)sidebar.querySelector('.side-link.active:not([hidden])')?.focus({preventScroll:true});
    else if(restore&&mobile.matches)menu?.focus({preventScroll:true});
  }
  function route({focus=false,scroll=false}={}){
    let wanted=location.hash.slice(1)||'overview';
    if(!available(wanted)){
      wanted='overview';
      if(location.hash&&location.hash!=='#overview')history.replaceState(history.state,'','#overview');
    }
    shell.dataset.adminView=wanted;
    for(const panel of panels){
      const visible=wanted==='overview'?
        ['overview','adminQuickActions','analytics'].includes(panel.id):panel.id===wanted;
      panel.classList.toggle('admin-route-hidden',!visible);
    }
    links.forEach(link=>{
      const id=targetId(link),enabled=available(id);
      link.toggleAttribute('data-route-unavailable',!enabled);
      link.classList.toggle('active',id===wanted);
      if(id===wanted)link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    });
    sidebar.querySelectorAll('.admin-nav-group').forEach(group=>{
      group.classList.toggle('admin-empty-group',![...group.querySelectorAll('.side-link')].some(l=>available(targetId(l))));
    });
    shortcuts.forEach(link=>{link.hidden=!available(targetId(link));});
    const quick=byId('adminQuickActions');
    if(quick)quick.hidden=!shortcuts.some(l=>!l.hidden);
    if(title){
      title.textContent=wanted==='overview'?'Store overview':links.find(l=>targetId(l)===wanted)?.textContent.trim()||'Store overview';
      if(focus){title.tabIndex=-1;title.focus({preventScroll:true});}
    }
    if(scroll)window.scrollTo({top:0,behavior:'instant'});
  }
  function navigate(event){
    if(event.defaultPrevented||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    const link=event.currentTarget,id=targetId(link);
    if(!available(id))return;
    event.preventDefault();
    if(location.hash!=='#'+id)history.pushState(null,'','#'+id);
    drawer(false);route({focus:true,scroll:true});
  }
  [...links,...shortcuts].forEach(l=>l.addEventListener('click',navigate));
  [menu,quickMenu].filter(Boolean).forEach(b=>b.addEventListener('click',()=>drawer(!sidebar.classList.contains('open'),true)));
  backdrop?.addEventListener('click',()=>drawer(false,true));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sidebar.classList.contains('open'))drawer(false,true);});
  window.addEventListener('hashchange',()=>{drawer(false);route({scroll:true});});
  window.addEventListener('popstate',()=>{drawer(false);route({scroll:true});});
  mobile.addEventListener?.('change',()=>drawer(false));
  if(date)date.textContent=new Intl.DateTimeFormat('en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Dhaka'}).format(new Date());
  // All non-owner section visibility is still set by admin.js; never reveal hidden panels.
  function refresh(role=currentRole,grants=permissions){
    currentRole=role;permissions=grants||{};
    if(roleLabel&&role)roleLabel.textContent=role==='owner'?'Owner':'Staff';
    const stats=[...shell.querySelectorAll('#overview .stat-card')];
    const requirements=['view_orders','view_orders','manage_products','manage_inventory'];
    stats.forEach((card,i)=>{card.hidden=!!role&&role!=='owner'&&permissions[requirements[i]]!==true;});
    drawer(false);route();
  }
  const tables=[...shell.querySelectorAll('.table-wrap')];
  tables.forEach((wrap,i)=>{
    wrap.tabIndex=0;
    wrap.setAttribute('aria-label','Scrollable table');
  });
  // Label the responsive product/order cards, keeping native table semantics.
  ['products','orders'].forEach(id=>{
    const table=byId(id)?.querySelector('table');if(!table)return;
    const labels=[...table.querySelectorAll('thead th')].map(th=>th.textContent.trim());
    function labelRows(){
      table.setAttribute('role','table');
      table.querySelectorAll('thead,tbody').forEach(group=>group.setAttribute('role','rowgroup'));
      table.querySelectorAll('tr').forEach(row=>row.setAttribute('role','row'));
      table.querySelectorAll('th').forEach(th=>th.setAttribute('role','columnheader'));
      table.querySelectorAll('tbody tr').forEach(row=>[...row.cells].forEach((td,i)=>{
        td.setAttribute('role','cell');td.dataset.label=labels[i]||'';
      }));
    }
    labelRows();
    const tbody=table.querySelector('tbody');
    if(tbody)new MutationObserver(labelRows).observe(tbody,{childList:true,subtree:true});
  });
  window.AdminWorkspace={refresh};
  if(!shell.hidden)refresh();
})();
