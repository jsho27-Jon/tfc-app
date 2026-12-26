/* The workout app moved into The Fit Company. Anything saved on this phone stays: both apps share the same storage,
   so the new app uploads whatever is still waiting here. */
(async()=>{
  const to='../cut-tracker/'+location.search+location.hash;
  try{
    for(const r of await navigator.serviceWorker?.getRegistrations()??[])if(new URL(r.scope).pathname.endsWith('/tfc-app/'))await r.unregister();
    for(const n of await caches.keys())if(n.startsWith('tfc-app-'))await caches.delete(n);
  }catch{/* an old copy that stays behind does no harm */}
  (window.top||window).location.replace(to);
})();
