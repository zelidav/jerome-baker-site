/* 21+ age gate for jeromebaker.com. Loaded synchronously in <head> on every page (tools/build_analytics.py adds the tag,
   netlify/build.sh runs it on every deploy) so the gate covers the page before anything paints.
   Static and conventional on purpose (design toolbox: the buy path and age gate stay boring).
   - Remembered for 30 days (localStorage + cookie, so it survives either being cleared).
   - Legal and help pages stay open: privacy, terms, returns, contact, 404.
   - The page stays in the DOM under the overlay; Google treats a legal age interstitial as allowed. */
(function () {
  // The old staging host (jeromebaker.cannacrypted.com, still served by GitHub Pages) sends everyone to the real site.
  if (location.hostname === 'jeromebaker.cannacrypted.com') {
    location.replace('https://jeromebaker.com' + location.pathname + location.search + location.hash);
    return;
  }
  var KEY = 'jb21', DAYS = 30, now = Date.now();
  var path = location.pathname;
  if (/^\/(privacy|terms|returns|contact)(\/|$)|^\/404(\.html)?$/.test(path)) return;
  var ok = false;
  try { ok = +localStorage.getItem(KEY) > now; } catch (e) {}
  if (!ok && /(?:^|;\s*)jb21=1/.test(document.cookie)) ok = true;
  if (ok) return;

  var doc = document.documentElement;
  doc.className += ' jb-gate';
  var css = 'html.jb-gate,html.jb-gate body{overflow:hidden!important}' +
    'html.jb-gate::before{content:"";position:fixed;inset:0;background:#233671;z-index:2147483646}' +
    '#jbGate{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:24px;background:#233671;color:#fff;' +
      'font-family:Nexa,Montserrat,Helvetica,Arial,sans-serif;text-align:center}' +
    '#jbGate .g-box{max-width:440px;width:100%}' +
    '#jbGate .g-mark{margin:0 0 24px;font-weight:800;font-size:32px;line-height:1.1;letter-spacing:.02em;color:#FCD804}' +
    '#jbGate h1{margin:0 0 8px;font-size:24px;line-height:1.25;font-weight:800;color:#fff}' +
    '#jbGate p{margin:0 0 24px;font-family:Montserrat,Helvetica,Arial,sans-serif;font-size:16px;line-height:1.5;color:#fff}' +
    '#jbGate .g-row{display:flex;gap:16px;justify-content:center;flex-wrap:wrap}' +
    '#jbGate button{min-height:48px;min-width:160px;padding:12px 24px;border:0;border-radius:0;font:800 18px Nexa,Montserrat,Helvetica,Arial,sans-serif;cursor:pointer}' +
    '#jbGate .g-yes{background:#EC1F28;color:#fff}' +
    '#jbGate .g-no{background:#fff;color:#233671}' +
    '#jbGate button:focus-visible{outline:3px solid #FCD804;outline-offset:3px}' +
    '#jbGate .g-fine{margin:24px 0 0;font-size:14px}' +
    '#jbGate a{color:#FCD804}';
  var st = document.createElement('style');
  st.textContent = css;
  (document.head || doc).appendChild(st);

  function pass() {
    var until = now + DAYS * 864e5;
    try { localStorage.setItem(KEY, String(until)); sessionStorage.setItem('jbMatch21', '1'); } catch (e) {}
    document.cookie = 'jb21=1; Max-Age=' + DAYS * 86400 + '; Path=/; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : '');
    var g = document.getElementById('jbGate');
    if (g) g.parentNode.removeChild(g);
    doc.className = doc.className.replace(/\s*\bjb-gate\b/g, '');
    if (document.body) document.body.removeAttribute('aria-hidden');
  }

  function build() {
    if (document.getElementById('jbGate')) return;
    var g = document.createElement('div');
    g.id = 'jbGate';
    g.setAttribute('role', 'dialog');
    g.setAttribute('aria-modal', 'true');
    g.setAttribute('aria-labelledby', 'jbGateT');
    g.innerHTML = '<div class="g-box"><p class="g-mark">JEROME BAKER</p>' +
      '<h1 id="jbGateT">Are you 21 or older?</h1>' +
      '<p>This site is for adults 21 and over.</p>' +
      '<div class="g-row"><button type="button" class="g-yes">Yes, I’m 21+</button>' +
      '<button type="button" class="g-no">No</button></div>' +
      '<p class="g-fine">By entering you agree to our <a href="/terms/">Terms</a> and <a href="/privacy/">Privacy Policy</a>.</p></div>';
    document.body.appendChild(g);
    var yes = g.querySelector('.g-yes'), no = g.querySelector('.g-no');
    yes.addEventListener('click', pass);
    no.addEventListener('click', function () {
      g.querySelector('.g-box').innerHTML = '<p class="g-mark">JEROME BAKER</p>' +
        '<h1 id="jbGateT" tabindex="-1">Sorry, you have to be 21 to come in.</h1>' +
        '<p>Come back when you are.</p>';
      g.querySelector('h1').focus();
    });
    // keep keyboard focus inside the dialog
    g.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var f = g.querySelectorAll('button,a[href],[tabindex="-1"]');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    yes.focus();
  }

  if (document.body) build();
  else document.addEventListener('DOMContentLoaded', build);
})();
