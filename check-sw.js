// Optional offline access to the checklist only. Nothing is cached on install.
const CACHE='beizhong-field-public-v1'
const packed=new URL('check-offline.html',self.location.href)
const main=new URL('check.html',self.location.href)
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',event=>{
  const req=event.request
  if(req.method!=='GET'||req.mode!=='navigate')return
  const url=new URL(req.url)
  if(url.origin!==self.location.origin||![main.pathname,packed.pathname].includes(url.pathname))return
  event.respondWith((async()=>{
    let res
    try{
      res=await fetch(req)
      if(res.status<500)return res
    }catch{}
    const copy=await caches.match(packed.href,{cacheName:CACHE})
    return copy||res||Response.error()
  })())
})
