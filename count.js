// Visit counter for the owner's private site hub (site-hub.baan-saffron.workers.dev): one beacon per page view,
// daily totals only. No cookies, no IP addresses, nothing typed. Only runs on the live site.
(function () {
  var SITE = 'velonix', HOST = 'velonixsun.vercel.app', PREFIX = '/';
  try {
    if (location.hostname !== HOST || location.pathname.indexOf(PREFIX) !== 0) return;
    if (navigator.webdriver || navigator.globalPrivacyControl || localStorage.getItem('hub-ignore')) return;
    var day = new Date(Date.now() + 252e5).toISOString().slice(0, 10);
    var seenKey = 'hub-seen-' + SITE, visitKey = 'hub-visit-' + SITE;
    var seen = localStorage.getItem(seenKey), first = !sessionStorage.getItem(visitKey);
    sessionStorage.setItem(visitKey, '1');
    if (seen !== day) localStorage.setItem(seenKey, day);
    navigator.sendBeacon('https://site-hub.baan-saffron.workers.dev/api/hit', JSON.stringify({
      s: SITE, p: location.pathname, r: first ? document.referrer : '', v: first ? 1 : 0,
      u: seen !== day ? 1 : 0, n: seen ? 0 : 1, m: matchMedia('(pointer: coarse)').matches ? 1 : 0
    }));
  } catch (e) { /* never get in the way of the page */ }
})();
