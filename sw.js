const SCOPE = self.registration.scope;
const PREFIX = `study-notebook:${SCOPE}:`;
const CACHE = PREFIX + '1.0.0-layout1';
const FILES = ['index.html','manifest.json','icon-192.png','icon-512.png'].map(p => new URL(p,SCOPE).href);
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(u => new Request(u,{cache:'reload'}))))));
// Activate naturally after existing app windows close; never force a page reload.
self.addEventListener('activate', e => e.waitUntil((async()=>{
  for(const k of await caches.keys()){
    if(k.startsWith(PREFIX)&&k!==CACHE) await caches.delete(k);
    else if(/^study-notebook-v\d+$/.test(k)){
      const old=await caches.open(k);
      for(const r of await old.keys()) if(FILES.includes(r.url)) await old.delete(r);
      if(!(await old.keys()).length) await caches.delete(k);
    }
  }
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  if(e.request.method!=='GET'||!e.request.url.startsWith(SCOPE)) return;
  if(e.request.mode!=='navigate'&&!FILES.includes(e.request.url)) return;
  e.respondWith((async()=>{
    const c=await caches.open(CACHE);
    try {const r=await fetch(e.request); if(r.ok&&FILES.includes(e.request.url)) {try{await c.put(e.request,r.clone())}catch{}} return r;}
    catch {return await c.match(e.request)|| (e.request.mode==='navigate'?await c.match(FILES[0]):null)||Response.error();}
  })());
});
