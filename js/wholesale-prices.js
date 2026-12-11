/* Lineup prices on /wholesale/, live from the app's pricing section. The glass-feed job (tools/wholesale_prices.py)
   writes retail prices only to the glass-feed data branch; the cells in the HTML are the fallback. */
(function () {
  var URL = 'https://raw.githubusercontent.com/zelidav/jerome-baker-site/glass-feed/wholesale-prices.json';
  fetch(URL, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (p) {
    if (!p) return;
    Object.keys(p).forEach(function (item) {
      var row = document.querySelector('tr[data-item="' + CSS.escape(item) + '"] .rp');
      if (row && typeof p[item] === 'string' && /^[$0-9 ,./a-z]+$/i.test(p[item])) row.textContent = p[item];
    });
  }).catch(function () {});
})();
