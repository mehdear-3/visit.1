// کار کردن بدون اینترنت: اول شبکه (برای آپدیت)، اگر نبود از حافظه
const C='visit-v4';
const F=['./','index.html','style.css','theme.css','anim.css','ui.js','db.js','products.js','cart.js','customers.js','catalog.js','order.js','invoice.js','crm.js','home.js','fx.js','app.js'].map(f=>f==='./'||f==='index.html'?f:f+'?v=4').concat(['manifest.json','icon-192.png','icon-512.png']);
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>Promise.allSettled(F.map(f=>c.add(f)))))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(C).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match('index.html'))))});
