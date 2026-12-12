/* The ONE place to bump the version on every deploy. The page and the service worker both load this
   file, and the browser re-checks it, so a new value makes every installed copy update itself. */
self.TFC_VERSION = 'tfc-v6';
