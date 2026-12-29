(() => {
  const auth = document.getElementById('authPanel');
  if (auth) {
    const signup = document.getElementById('signupForm');
    new MutationObserver(() => {
      if (!auth.hidden && !matchMedia("(prefers-reduced-motion: reduce)").matches) auth.dataset.switch = signup.hidden ? 'in' : 'up';
    }).observe(signup, {attributes:true, attributeFilter:['hidden']});
    auth.addEventListener('animationend', e => {
      if (e.animationName === 'or-cut') delete auth.dataset.switch;
    });
    return;
  }
  const app = document.getElementById('adminApp');
  if (!app) return;
  const paths = {
    overview:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
    analytics:'M3 3v18h18 M7 16v-5m5 5V6m5 10V9',
    visitorDashboard:'M2 12h5l3-8 4 16 3-8h5',
    orders:'M4 7h16l1 14H3z M9 10V6a3 3 0 1 1 6 0v4',
    products:'M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5 M12 12v10 M7.5 4.5l9 5',
    inventory:'M3 4h18v5H3z M5 9v12h14V9 M10 13h4',
    customers:'M15 21v-2a6 5 0 0 0-12 0v2 M9 3a4 4 0 1 0 .01 0 M16 4q6 4 0 7 M18 15q4 2 3 6',
    coupons:'M3 5h18v4a3 3 0 0 0 0 6v4H3v-4a3 3 0 0 0 0-6z M14 5v3m0 3v2m0 3v3',
    bulkSale:'M5 19L19 5 M7 4a3 3 0 1 0 .01 0 M17 14a3 3 0 1 0 .01 0',
    reviewsAdmin:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
    loyaltyAdmin:'M4 8l4 4 4-8 4 8 5-4-2 10H5z M6 21h12',
    emailMarketingPanel:'M2 5h20v14H2z M2 6l10 7L22 6',
    advertisingPanel:'M3 10l17-6v15L3 14z M6 15l2 6h3l-2-5',
    homepage:'M3 10l9-8 9 8v11H3z M10 21v-7h4v7',
    wardrobe:'M9 6a3 3 0 1 1 3 3v2L2 18v1h20v-1l-10-7',
    phoneMediaPanel:'M6 2h12v20H6z M11 18h2',
    websiteContent:'M3 4h18v16H3z M3 9h18 M10 9v11',
    siteBranding:'M4 18L17 4l3 3L6 21H3z M14 7l3 3',
    purchaseNotifications:'M4 18l2-3V9a6 6 0 0 1 12 0v6l2 3z M10 21h4',
    settings:'M2 5h20v14H2z M2 10h20 M6 15h3',
    maintenance:'M4 6h7m4 0h5 M4 12h3m4 0h9 M4 18h9m4 0h3 M11 4v4m-4 2v4m6 2v4',
    staffManagement:'M12 2l8 3v6q0 7-8 11-8-4-8-11V5z M9 12l2 2 4-5',
    aiPermissions:'M10 3l2 7 7 2-7 2-2 7-2-7-6-2 6-2z M19 2v5m-2.5-2.5h5',
    find:'M10 3a7 7 0 1 0 .01 0 M15 15l6 6',
    alert:'M12 3L2 21h20z M12 10v4m0 3v.1'
  };
  paths.pushNotifications = paths.purchaseNotifications;
  function icon(id) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 24 24');
    svg.setAttribute('aria-hidden','true');
    svg.classList.add('or-symbol');
    const line = document.createElementNS(svg.namespaceURI,'path');
    line.setAttribute('d',paths[id] || paths.overview);
    svg.append(line);
    return svg;
  }
  const links = [...app.querySelectorAll('#sidebar .side-link')];
  const idOf = a => a.hash.slice(1);
  [...links,...app.querySelectorAll('.admin-shortcut')].forEach(a => a.prepend(icon(idOf(a))));
  app.querySelectorAll('.stat-card').forEach((card,i) => {
    card.prepend(icon(['analytics','orders','products','alert'][i]));
  });

  // Use the same guarded route links as the sidebar, including on mobile.
  const finder = document.getElementById('orFinder');
  const find = document.getElementById('orFind');
  find.prepend(icon('find'));
  const input = finder.querySelector('input'), results = finder.querySelector('nav');
  const allowed = a => !app.hidden && !a.hidden && !a.hasAttribute('data-route-unavailable') &&
      document.getElementById(idOf(a))?.hidden === false;
  function matches() {
    const q = input.value.trim().toLowerCase();
    results.replaceChildren();
    links.filter(a => allowed(a) && a.textContent.toLowerCase().includes(q)).forEach(a => {
      const button = document.createElement('button');
      button.type = 'button';
      button.append(icon(idOf(a)),a.textContent);
      button.onclick = () => {
        finder.close();
        if (allowed(a)) a.click();
      };
      results.append(button);
    });
    if (!results.childElementCount) results.textContent = 'No matching sections';
    results.scrollTop = 0;
  }
  find.onclick = () => {
    input.value = '';
    matches();
    finder.showModal();
    input.focus();
  };
  finder.querySelector('button').onclick = () => finder.close();
  finder.addEventListener('click', e => {if(e.target === finder) finder.close()});
  input.oninput = matches;
  input.onkeydown = e => {
    if(e.key === 'Enter' && !e.isComposing) results.querySelector('button')?.click();
    if(e.key === 'ArrowDown') {e.preventDefault();results.querySelector('button')?.focus()}
  };
  document.addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && !app.hidden && !app.classList.contains('admin-drawer-open') && !document.querySelector('.modal-backdrop.open,dialog[open]')) {
      e.preventDefault();find.click();
    }
  });

  // Render sparse date labels. Preserve precise values from the store renderer.
  for (const chart of app.querySelectorAll('#analyticsChart,#visitorDailyChart')) {
    const detail = document.createElement('output');
    detail.className = 'or-reading';
    chart.before(detail);
    function draw() {
      const cols = [...chart.querySelectorAll('.analytics-bar-col')];
      detail.textContent = '';
      cols.forEach((col,i) => {
        col.style.setProperty('--delay',Math.round(i*420/cols.length)+'ms');
        const interval = cols.length <= 7 ? 1 : Math.ceil(cols.length/5);
        col.classList.toggle('or-tick',i%interval===0);
        const title = col.querySelector('.analytics-bar')?.title;
        if (!title) return;
        col.tabIndex = i===cols.length-1 ? 0 : -1;
        col.setAttribute('aria-label',title);
        col.setAttribute('role','button');
        const select = () => {
          chart.querySelector('.or-selected')?.classList.remove('or-selected');
          col.classList.add('or-selected');
          detail.textContent = title;
        };
        col.onpointerenter = col.onclick = col.onfocus = select;
        col.onkeydown = e => {
          if (['Enter',' '].includes(e.key)) {e.preventDefault();select()}
          if (e.key==='ArrowLeft' || e.key==='ArrowRight') {
            e.preventDefault();
            const next = cols[i+(e.key==='ArrowLeft'?-1:1)];
            if (next) {col.tabIndex=-1;next.tabIndex=0;next.focus()}
          }
        };
      });
    }
    draw();
    new MutationObserver(draw).observe(chart,{childList:true});
  }
  // Re-enter on each actual section change, including back/forward.
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let lastView;
  function enter(){
    if(app.hidden) {lastView=null;finder.close();return}
    if(!app.dataset.adminView || app.dataset.adminView===lastView) return;
    lastView = app.dataset.adminView;
    if(reduced.matches) return;
    const main = app.querySelector('.admin-main');
    const targets = [...main.querySelectorAll(':scope > section:not(.admin-route-hidden):not([hidden])')];
    const cards = targets.flatMap(section => [...section.querySelectorAll('.stat-card:not([hidden]),.admin-shortcut:not([hidden]),.analytics-kpi,.analytics-card,.panel-heading,.table-wrap,.cms-group,.cms-page-group,.settings-grid, .analytics-status')]);
    const animate = (node,delay) => {
      node.getAnimations().filter(a=>a.id==='or-arrive').forEach(a=>a.cancel());
      node.animate([{opacity:0,transform:'translateY(16px) scale(.987)'},{opacity:1,transform:'none'}],
        {id:'or-arrive',duration:390,delay,easing:'cubic-bezier(.16,.76,.28,1)',fill:'backwards'});
    };
    targets.forEach(node=>animate(node,0));
    cards.slice(0,24).forEach((node,i)=>animate(node,Math.min(i*46,340)));
  }
  new MutationObserver(enter).observe(app,{attributes:true,attributeFilter:['data-admin-view','hidden']});
  enter();
})();
