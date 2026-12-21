// отключает старую браузерную версию у тех, кто ставил её из Chrome: чистит кэш, снимает себя, показывает страницу скачивания
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())await caches.delete(k);
await self.registration.unregister();for(const c of await self.clients.matchAll({type:'window'}))c.navigate(c.url)})()));
