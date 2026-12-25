const cache="richang-9881dc7ca48a",files=["./", "192.png", "512.png", "app.js", "common.gz", "core.js", "food.js", "index.html", "manifest.webmanifest", "meals.js", "reports.js", "settings.js", "style.css", "training.js"]
self.oninstall=e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(files)).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil((async()=>{for(let k of await caches.keys())if(k.startsWith('richang-')&&k!==cache&&!await (await caches.open(k)).match('./foods.gz'))await caches.delete(k);await clients.claim()})())
self.onfetch=e=>{if(new URL(e.request.url).origin===location.origin)e.respondWith(caches.open(cache).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))}
