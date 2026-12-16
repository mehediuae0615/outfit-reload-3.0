importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');
firebase.initializeApp({apiKey:'AIzaSyBQw7C-CntmK7V0_YmtSlhbBOaRBCpYSbo',authDomain:'outfit-reload-3.firebaseapp.com',projectId:'outfit-reload-3',storageBucket:'outfit-reload-3.firebasestorage.app',messagingSenderId:'305655904782',appId:'1:305655904782:web:6e2cdee6b7b66d2b1ada5f'});
const messaging=firebase.messaging();
messaging.onBackgroundMessage(payload=>{const n=payload.notification||{},d=payload.data||{};self.registration.showNotification(n.title||d.title||'Outfit Reload 3.0',{body:n.body||d.body||'নতুন আপডেট এসেছে।',icon:'./favicon.png',data:{url:d.url||'./'}});});
self.addEventListener('notificationclick',event=>{event.notification.close();const target=new URL(event.notification.data?.url||'./',self.registration.scope).href;event.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>{for(const c of list){if(c.url.startsWith(self.registration.scope)&&'focus'in c){c.navigate(target);return c.focus();}}return clients.openWindow(target);}));});
