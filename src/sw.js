/* Newest version when online; the last saved copy when offline or the network is slow. */
const CACHE='rigside';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.add(new Request('./',{cache:'reload'}))))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  if(e.request.mode!=='navigate')return;
  e.respondWith((async()=>{
    const c=await caches.open(CACHE),saved=await c.match('./');
    const live=fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok)c.put('./',r.clone());return r});
    if(!saved)return live;
    live.catch(()=>{});
    return Promise.race([live.catch(()=>saved),new Promise(r=>setTimeout(()=>r(saved),4000))]);
  })());
});
