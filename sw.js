// Keeps the whole app on the phone, so it opens without internet.
// With internet the newest files win; if the network is missing or slow, the kept copy answers.
const CACHE='teal-film',FILES=['./','engine.js','art.js','sky.js','light.js','pick.js','save.js','sample.jpg','manifest.webmanifest','icon-180.png','icon-512.png'],WAIT=3000;
addEventListener('install',e=>{skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))))});
addEventListener('activate',e=>e.waitUntil(clients.claim()));
addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url),font=/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if(r.method!=='GET'||u.origin!==location.origin&&!font)return;
  e.respondWith((async()=>{const c=await caches.open(CACHE),kept=await c.match(r.mode==='navigate'?'./':r,{ignoreSearch:!font});
    if(kept&&font)return kept;
    const fresh=fetch(r,font?{}:{cache:'no-cache'}).then(a=>{if(a.ok||a.type==='opaque')e.waitUntil(c.put(r.mode==='navigate'?'./':r,a.clone()));return a});
    if(!kept)return fresh;
    return Promise.race([fresh.then(a=>a.ok?a:kept).catch(()=>kept),new Promise(ok=>setTimeout(ok,WAIT,kept))])})())});
