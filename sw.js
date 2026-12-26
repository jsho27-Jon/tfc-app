// The old app is gone. This removes the copy it kept for offline use, then removes itself.
// Phone storage is not touched: unsent workouts stay there for the new app.
importScripts('./version.js');
// Only for the release check: what must be live.
const files={
  "fitness.html": "c42771d21aea3d025f4d8314aba217ee4cda1a970b65c341975f8ff0e90ad349",
  "index.html": "c42771d21aea3d025f4d8314aba217ee4cda1a970b65c341975f8ff0e90ad349",
  "move.js": "58e76382877f0f8179ef5d26495f5fb304930994bc294790cebfd9b116268a27",
  "version.js": "d067a458b770e9018a5aa2237141f67f4ec53c2b79d029729164286e5177e848"
};
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const n of await caches.keys())if(n.startsWith('tfc-app-'))await caches.delete(n);
  await self.clients.claim();
  await self.registration.unregister();
  // Somebody in the middle of a workout is left alone until they leave the app; their sets are saved on every tap.
  for(const c of await self.clients.matchAll({type:'window'}))if(c.visibilityState!=='visible')await c.navigate('../cut-tracker/').catch(()=>{});
})()));
