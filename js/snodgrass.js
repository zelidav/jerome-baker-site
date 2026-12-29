/* snodgrass/: the catalog is real HTML in the page and css/snodgrass.css draws the size bars.
   This adds up the estimates, opens the photos large, and sends the registration. */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);

  // ---------- the combined estimate, added up from the rows ----------
  const total = [...document.querySelectorAll('.sn-row[data-est]')].reduce((n, r) => n + Number(r.dataset.est), 0);
  $('snTotal').textContent = '$' + total.toLocaleString('en-US');
  $('snTotal').classList.remove('wait');

  // ---------- the photos, large ----------
  const box = $('snBox'), pic = $('snPic'), zoom = $('snZoom');
  let from = null;
  const setZoom = (on, x = .5, y = .5) => {
    box.classList.toggle('zoomed', on);
    zoom.setAttribute('aria-pressed', on);
    zoom.textContent = on ? 'Fit to screen' : 'Zoom in';
    if (on) { pic.scrollLeft = pic.scrollWidth * x - pic.clientWidth / 2; pic.scrollTop = pic.scrollHeight * y - pic.clientHeight / 2; }
  };
  if (box.showModal) document.querySelectorAll('a[data-zoom]').forEach((a) => a.addEventListener('click', (ev) => {
    if (ev.metaKey || ev.ctrlKey || ev.shiftKey) return;
    ev.preventDefault();
    const small = a.querySelector('img'), img = new Image();
    img.alt = small.alt;
    img.addEventListener('click', (e) => {
      const r = img.getBoundingClientRect();
      setZoom(!box.classList.contains('zoomed'), (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    });
    img.src = a.href;
    pic.replaceChildren(img);
    from = a;
    setZoom(false);
    box.showModal();
    document.documentElement.classList.add('sn-lock');
    $('snClose').focus();
  }));
  zoom.addEventListener('click', () => setZoom(!box.classList.contains('zoomed')));
  $('snClose').addEventListener('click', () => box.close());
  pic.addEventListener('click', (e) => { if (e.target === pic) box.close(); });
  box.addEventListener('close', () => {
    document.documentElement.classList.remove('sn-lock');
    pic.replaceChildren();
    if (from) from.focus({ preventScroll: true });
    from = null;
  });

  // ---------- register to bid ----------
  const form = $('snForm');
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const err = form.querySelector('.reach-err'), ok = form.querySelector('.reach-thanks');
    const fail = (id, m) => { err.textContent = m; $(id).focus(); };
    const need = [['sn-name', 'Add your name.'], ['sn-email', 'Add an email so we can send you the terms and how to bid.'], ['sn-phone', 'Add a phone number.'], ['sn-loc', 'Add your city and state or country.']];
    for (const [id, msg] of need) if (!$(id).value.trim() || !$(id).checkValidity()) return fail(id, msg);
    if (!$('sn-reserve').checked) return fail('sn-reserve', 'Tick the box about the one lot and the reserve.');
    if (!$('sn-age').checked) return fail('sn-age', 'Tick the box to confirm you are 21 or older.');
    err.textContent = '';
    if (form.elements._honey.value) return;
    const v = (n) => String((form.elements[n] && form.elements[n].value) || '').trim();
    const btn = form.querySelector('button[type=submit]'), label = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Sending\u2026';
    window.JBSend('bidder', {
      name: v('name'), email: v('email'), phone: v('phone'), location: v('location'), buying_for: v('buying_for'), note: v('note'),
      lot: 'The Snodgrass Collection', reserve_ok: '1', age_21: '1',
    }, []).then((r) => {
      [...form.children].forEach((x) => (x.hidden = x !== ok));
      if (r.ref) ok.textContent = `You're registered. Your number is ${r.ref}. We review every registration and email you the terms and how to bid.`;
      ok.focus({ preventScroll: true });
      ok.scrollIntoView({ block: 'center' });
    }).catch((why) => {
      btn.disabled = false;
      btn.textContent = label;
      err.textContent = typeof why === 'string' && why ? why : 'That did not go through. Try again, or email sales@jeromebakerny.com.';
    });
  });
})();

// Story videos: nothing loads from YouTube until a card is pressed.
document.querySelectorAll('.sn-vid[data-yt]').forEach((b) => {
  b.addEventListener('click', () => {
    const f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(b.dataset.yt) + '?autoplay=1&rel=0';
    f.title = b.querySelector('b').textContent;
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.allowFullscreen = true;
    b.replaceWith(f);
    f.focus();
  });
});
