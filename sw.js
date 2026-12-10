/* Service worker de Ñam Ñam: funciona sin conexión.
   La página y su código se piden siempre a la red primero (con la copia guardada solo sin conexión),
   para que nunca se mezcle una página nueva con un código antiguo.
   Comparte dominio con Ex Libris y Farma·Lab: solo toca cachés que empiezan por «namnam-». */
const VERSION='namnam-v0.5.0';
const SHELL=['./','index.html','app.js','config.js','menu.js','compra.js','despensa.js','novedades.js','importar.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/maskable-512.png','icons/favicon.svg','icons/favicon-48.png'];
const FRESH=/(\/|\.html|\.js|\.json|\.webmanifest)$/;

self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})))))});
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith('namnam-')&&k!==VERSION)await caches.delete(k);
  await self.clients.claim()})())});
self.addEventListener('fetch',e=>{const req=e.request;if(req.method!=='GET')return;const url=new URL(req.url);
  if(url.origin===location.origin){
    if(!url.pathname.startsWith(new URL(self.registration.scope).pathname))return;
    if(req.mode==='navigate'){e.respondWith(networkFirst(req,new URL('index.html',self.registration.scope).href));return}
    if(FRESH.test(url.pathname)){e.respondWith(networkFirst(req,url.origin+url.pathname));return}
    e.respondWith(staleWhileRevalidate(req));return}
  if(url.hostname==='fonts.googleapis.com'||url.hostname==='fonts.gstatic.com')e.respondWith(staleWhileRevalidate(req))});
async function networkFirst(req,key){const c=await caches.open(VERSION);
  try{const r=await fetch(req,{cache:'no-cache'});if(r.ok)c.put(key,r.clone());return r}
  catch(err){return (await c.match(key,{ignoreSearch:true}))||(await c.match(new URL('index.html',self.registration.scope).href))||Response.error()}}
async function staleWhileRevalidate(req){const c=await caches.open(VERSION);const hit=await c.match(req,{ignoreSearch:true});
  const net=fetch(req).then(r=>{if(r.ok||r.type==='opaque')c.put(req,r.clone());return r}).catch(()=>null);
  return hit||(await net)||Response.error()}
/* Al tocar el aviso de un temporizador, vuelve a la app */
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil((async()=>{
  const all=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  const mine=all.find(c=>c.url.startsWith(self.registration.scope));if(mine)return mine.focus();return self.clients.openWindow('./')})())});
