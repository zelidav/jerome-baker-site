/* Featured, rotating: a strip on the home page that mixes the glass (our one-of-ones and the jeromebaker.com studio
   store pieces) with the merch (Ritual Merch and the jeromebaker.com merch). It drifts one card every few seconds,
   swipes, and stops while someone is touching, hovering or focused on it, when it's off screen, or with reduced
   motion. The two catalogs (js/glass-data.js, js/shop-data.js) only load when the strip gets near the screen. */
(() => {
  const anchor = document.getElementById('glass');
  if (!anchor || document.getElementById('featured-strip')) return;
  const base = document.documentElement.dataset.base || '';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const money = (n) => '$' + (Number.isInteger(n) ? n.toLocaleString('en-US') : n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
  const blurb = (d) => {   // first sentence or two of the copy, about 110 characters (lead #36)
    const t = String(d).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    let out = '';
    for (const m of t.match(/[^.!?]+[.!?]+(\s|$)/g) || [t]) { if (out && (out + m).length > 120) break; out += m; if (out.length > 70) break; }
    out = out.trim() || t;
    return out.length > 130 ? out.slice(0, 127).replace(/\s+\S*$/, '') + '…' : out;
  };
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  const css = document.createElement('style');
  css.textContent = `
.fx-sec{background:#FFF100;border-top:4px solid #0A0A0A;border-bottom:4px solid #0A0A0A;padding-top:48px;padding-bottom:40px;overflow:hidden}
.fx-head{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;flex-wrap:wrap;max-width:1344px;margin:0 auto 18px}
.fx-head h2{margin:0;font:900 clamp(34px,6vw,64px)/.95 Montserrat,Helvetica,Arial,sans-serif;color:#0A0A0A;letter-spacing:-.02em}
.fx-head p{margin:6px 0 0;font:600 15px/1.4 Montserrat,Helvetica,Arial,sans-serif;color:#0A0A0A;max-width:46ch}
.fx-btns{display:flex;gap:10px}
.fx-btns button{width:48px;height:48px;border:3px solid #0A0A0A;background:#fff;color:#0A0A0A;font:900 22px/1 Montserrat,Helvetica,Arial,sans-serif;cursor:pointer;box-shadow:4px 4px 0 #0A0A0A}
.fx-track{display:flex;gap:18px;overflow-x:auto;scroll-snap-type:x mandatory;scroll-padding:0 16px;padding:8px 16px 22px;margin:0 -16px;scrollbar-width:none;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain}
.fx-track::-webkit-scrollbar{display:none}
@media (hover:hover) and (pointer:fine){.fx-track{cursor:grab}}
.fx-track.dragging{cursor:grabbing;scroll-snap-type:none;user-select:none}
.fx-track.dragging .fx-card{pointer-events:none}
.fx-card{flex:0 0 clamp(200px,24vw,280px);scroll-snap-align:start;display:flex;flex-direction:column;background:#fff;border:3px solid #0A0A0A;color:#0A0A0A;text-decoration:none;box-shadow:6px 6px 0 #0A0A0A;rotate:var(--t,0deg);transition:rotate .25s,translate .25s}
.fx-card:hover,.fx-card:focus-visible{rotate:0deg;translate:0 -4px}
.fx-pic{position:relative;aspect-ratio:4/5;display:flex;align-items:flex-end;justify-content:center;background:radial-gradient(ellipse at 50% 40%,#fff 0,#eef0f6 60%,#dfe2ec 100%);border-bottom:3px solid #0A0A0A;overflow:hidden}
.fx-pic img{max-height:88%;max-width:84%;width:auto;height:auto;margin-bottom:6%;object-fit:contain;filter:drop-shadow(0 10px 12px rgba(20,24,60,.18))}
.fx-card.merch .fx-pic img{max-height:100%;max-width:100%;margin:0;width:100%;height:100%;object-fit:cover;filter:none}
.fx-tag{position:absolute;left:10px;top:10px;z-index:1;padding:4px 8px;background:#0A0A0A;color:#FFF100;font:800 11px/1 "JetBrains Mono",monospace;letter-spacing:.08em;text-transform:uppercase}
.fx-meta{padding:12px 14px 14px}
.fx-bnpl{position:absolute;left:10px;bottom:10px;z-index:1;padding:5px 9px;background:#2A3B8E;color:#FFF100;font:800 11px/1 Montserrat,Helvetica,Arial,sans-serif;letter-spacing:.04em;text-transform:uppercase}
.fx-meta b{display:block;font:800 16px/1.2 Montserrat,Helvetica,Arial,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fx-meta span{display:block;margin-top:2px;font:500 13px/1.3 Montserrat,Helvetica,Arial,sans-serif;color:#4a4f60}
.fx-meta em{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;margin-top:6px;font:500 13px/1.4 Montserrat,Helvetica,Arial,sans-serif;font-style:normal;color:#2a2a2a;min-height:3.9em}
.fx-meta i{display:flex;justify-content:space-between;align-items:baseline;margin-top:8px;font:900 18px/1 Montserrat,Helvetica,Arial,sans-serif;font-style:normal;color:#2A3B8E}
.fx-meta i small{font:800 11px "JetBrains Mono",monospace;letter-spacing:.1em;color:#DA2342}
.fx-dots{display:flex;justify-content:center;flex-wrap:wrap;gap:2px;margin-top:4px}
.fx-dots[hidden]{display:none}
.fx-dots button{width:24px;height:24px;padding:0;border:0;background:none;cursor:pointer;display:grid;place-items:center}
.fx-dots button::before{content:"";width:9px;height:9px;border-radius:50%;background:rgba(10,10,10,.25);transition:background .15s,scale .15s}
.fx-dots button:hover::before{background:rgba(10,10,10,.55);scale:1.25}
.fx-dots button[aria-current]::before{background:#0A0A0A;scale:1.2}
.fx-dots button:focus-visible{outline:3px solid #2A3B8E;outline-offset:1px;border-radius:50%}
@media (max-width:560px){.fx-card{flex-basis:72vw}.fx-btns{display:none}}`;
  document.head.append(css);

  const sec = document.createElement('section');
  sec.className = 'fx-sec pad';
  sec.id = 'featured-strip';
  sec.setAttribute('aria-label', 'Featured right now');
  sec.innerHTML = `<div class="fx-head"><div><h2>On the shelf now.</h2><p>One-of-one glass, studio store pieces and the merch the crew wears. It turns over, so look twice.</p></div>
<div class="fx-btns"><button type="button" data-d="-1" aria-label="Previous">←</button><button type="button" data-d="1" aria-label="Next">→</button></div></div>
<div class="fx-track" tabindex="0" aria-label="Featured products"></div><div class="fx-dots" role="group" aria-label="Jump along the strip"></div>`;
  anchor.before(sec);
  const track = sec.querySelector('.fx-track'), dots = sec.querySelector('.fx-dots');

  const load = (src, ready) => new Promise((go) => {
    if (ready()) return go();
    const s = document.createElement('script');
    s.src = base + src;
    s.onload = s.onerror = () => go();
    document.head.append(s);
  });

  const gimg = (p, s) => (window.JBGlassImg || ((q, x, b) => b + 'assets/glass/' + q.id + x + '.webp'))(p, s, base);
  const build = () => {
    const G = window.JB_GLASS || { pieces: [] }, S = window.JBShop || { items: [], featured: [] };
    const live = G.pieces.filter((p) => p.online !== false && p.status === 'available');
    const take = (f, n) => shuffle(live.filter(f)).slice(0, n);
    const glass = [
      ...take((p) => p.shelf === 'giant', 2), ...take((p) => p.shelf === 'le', 3), ...take((p) => p.shelf === 'og', 1),
      ...take((p) => p.shop === 'shopify' && p.shelf === 'studio', 3), ...take((p) => p.shelf === 'creatures', 2),
      ...take((p) => p.shop === 'shopify' && p.shelf === 'daily', 1),
    ].map((p) => ({
      href: `${base}glass/#p=${encodeURIComponent(p.id)}`, img: gimg(p, '_t'), name: p.name,
      sub: p.shop === 'shopify' ? 'Studio store' : (p.series || 'Glass'), price: p.price, tag: p.edition || (p.shop ? 'In stock' : '1 of 1'), kind: 'glass', blurb: p.desc, bnpl: p.status === 'available' && p.online && /^https:\/\/jbcustomer\.cannacrypted\.com\/buy\//.test(p.buy || '') && p.price >= 1 && p.price <= 2200,
    }));
    const byId = new Map(S.items.map((p) => [p.id, p]));
    const ours = shuffle((S.featured || []).map((id) => byId.get(id)).filter((p) => p && p.inStock)).slice(0, 4);
    const theirs = shuffle(S.items.filter((p) => p.shop === 'shopify' && p.inStock && !/gift card/i.test(p.name))).slice(0, 4);
    const merch = [...ours, ...theirs].map((p) => ({
      href: `${base}shop/#p=${encodeURIComponent(p.slug)}`, img: base + p.imgs[0].replace(/\.webp$/, '_t.webp'), full: base + p.imgs[0],
      name: p.name.split(/\s+[–—-]\s+/)[0], sub: p.shop === 'shopify' ? 'Studio store merch' : (p.name.split(/\s+[–—-]\s+/)[1] || 'Ritual Merch'), price: p.price, tag: 'Merch', kind: 'merch', blurb: p.desc,
    }));
    const mix = [];
    shuffle(glass);
    shuffle(merch);
    // glass, merch, glass, merch... with the extra glass doubled up near the end
    while (glass.length || merch.length) { if (glass.length) mix.push(glass.shift()); if (merch.length) mix.push(merch.shift()); }
    // David 2026-11-12: the Jason Harris Maui Originals lead the strip while they're on the shelf
    const maui = live.filter((p) => p.shelf === 'maui').map((p) => ({
      href: `${base}glass/#p=${encodeURIComponent(p.id)}`, img: gimg(p, '_t'), name: p.name,
      sub: 'New from Maui', price: p.price, tag: 'New · 1 of 1', kind: 'glass', blurb: p.desc, bnpl: p.status === 'available' && p.online && /^https:\/\/jbcustomer\.cannacrypted\.com\/buy\//.test(p.buy || '') && p.price >= 1 && p.price <= 2200,
    }));
    // pieces added in the app since the last site build (js/glass-feed.js) lead the strip too
    const fresh = live.filter((p) => p.img && p.shelf !== 'maui').map((p) => ({
      href: `${base}glass/#p=${encodeURIComponent(p.id)}`, img: gimg(p, '_t'), name: p.name,
      sub: p.series || 'New glass', price: p.price, tag: 'New · ' + (p.edition || '1 of 1'), kind: 'glass', blurb: p.desc, bnpl: p.status === 'available' && p.online && /^https:\/\/jbcustomer\.cannacrypted\.com\/buy\//.test(p.buy || '') && p.price >= 1 && p.price <= 2200,
    }));
    mix.unshift(...fresh, ...maui);
    const T = ['-1.5deg', '1deg', '-.5deg', '1.5deg', '-1deg', '.5deg'];
    track.innerHTML = mix.map((c, i) => `<a class="fx-card ${c.kind}" href="${c.href}" style="--t:${T[i % T.length]}">
<span class="fx-pic"><span class="fx-tag">${esc(c.tag)}</span>${c.bnpl ? '<span class="fx-bnpl">Buy now, pay later</span>' : ''}<img src="${esc(c.img)}" alt="" loading="lazy" decoding="async"${c.full ? ` onerror="this.onerror=null;this.src='${esc(c.full)}'"` : ''}></span>
<span class="fx-meta"><b>${esc(c.name)}</b><span>${esc(c.sub)}</span>${c.blurb ? `<em>${esc(blurb(c.blurb))}</em>` : ''}<i>${money(c.price)}<small>${c.kind === 'glass' ? 'SEE IT →' : 'GET IT →'}</small></i></span></a>`).join('');
    rotate(mix.length);
  };

  // ---------- the drift ----------
  function rotate(n) {
    const step = () => { const c = track.children[0], c2 = track.children[1]; return c && c2 ? c2.offsetLeft - c.offsetLeft : track.clientWidth * .8; };
    // one dot per place the strip can actually stop (feedback 11/17: the dots did nothing). On a wide screen several
    // cards show at once and the strip runs out of scroll before the last card reaches the left edge, so there are
    // fewer stops than cards; the last dot is the end of the strip.
    // one dot per place the strip can actually stop (feedback 11/17: the dots did nothing). Stops are the real card
    // positions (cards are not all the same width), and on a wide screen the strip runs out of scroll before the last
    // cards reach the left edge, so the last dot is simply the end of the strip.
    const maxL = () => track.scrollWidth - track.clientWidth;
    const spots = () => {
      const cs = [...track.children], m = maxL(), out = [];
      if (!cs.length || m < 8) return [0];
      for (const c of cs) { const x = c.offsetLeft - cs[0].offsetLeft; if (x >= m - 24) break; out.push(x); }
      out.push(m);
      return out;
    };
    let pos = [0], sig = '';
    const mark = () => {
      pos = spots();
      const key = pos.join();
      if (key !== sig) {
        const rebuild = pos.length !== dots.children.length;
        sig = key;
        dots.hidden = pos.length < 2;
        if (rebuild) dots.innerHTML = pos.map((_, i) => `<button type="button" data-i="${i}" aria-label="Go to stop ${i + 1} of ${pos.length}"></button>`).join('');
      }
      let k = 0;
      pos.forEach((x, i) => { if (Math.abs(x - track.scrollLeft) < Math.abs(pos[k] - track.scrollLeft)) k = i; });
      [...dots.children].forEach((d, i) => (i === k ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current')));
    };
    let pauseUntil = 0;
    const hold = (ms) => { pauseUntil = performance.now() + ms; };
    dots.addEventListener('click', (e) => {
      const b = e.target.closest('[data-i]');
      if (!b) return;
      track.scrollTo({ left: pos[+b.dataset.i] ?? 0, behavior: reduce ? 'auto' : 'smooth' });
      hold(8000);
    });
    addEventListener('resize', () => requestAnimationFrame(mark), { passive: true });
    const go = (d) => {
      const end = track.scrollWidth - track.clientWidth - 4;
      if (d > 0 && track.scrollLeft >= end) track.scrollTo({ left: 0, behavior: reduce ? 'auto' : 'smooth' });
      else if (d < 0 && track.scrollLeft <= 4) track.scrollTo({ left: end, behavior: reduce ? 'auto' : 'smooth' });
      else track.scrollBy({ left: d * step(), behavior: reduce ? 'auto' : 'smooth' });
    };
    sec.querySelector('.fx-btns').addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (b) { go(+b.dataset.d); hold(6000); } });
    track.addEventListener('scroll', () => requestAnimationFrame(mark), { passive: true });
    mark();
    // Lite mode (js/litemode.js): the strip holds still, swipe and arrows still work
    if (reduce || n < 2 || (() => { try { return localStorage.getItem('jb-lite') === '1'; } catch (e) { return false; } })()) return;
    let held = false, seen = false;
    // grab and drag it with a mouse (touch already swipes natively). A real drag swallows the click so the
    // card under the pointer doesn't open; snapping is off while dragging and comes back on release.
    let drag = null;
    track.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      drag = { x: e.clientX, left: track.scrollLeft, moved: false, id: e.pointerId };
    });
    addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) < 6) return;
      if (!drag.moved) { drag.moved = true; track.classList.add('dragging'); try { track.setPointerCapture(drag.id); } catch (_) {} }
      track.scrollLeft = drag.left - dx;
      e.preventDefault();
    });
    const drop = () => {
      if (!drag) return;
      const was = drag.moved;
      drag = null;
      if (!was) return;
      track.classList.remove('dragging');
      // let the snap settle on the nearest card
      const s = step(), to = Math.round(track.scrollLeft / s) * s;
      track.scrollTo({ left: to, behavior: reduce ? 'auto' : 'smooth' });
      // the click that ends a drag (if the browser sends one) doesn't open a card; a later real click still does
      const eat = (ev) => { ev.preventDefault(); ev.stopPropagation(); };
      track.addEventListener('click', eat, { capture: true, once: true });
      setTimeout(() => track.removeEventListener('click', eat, { capture: true }), 60);
      hold(4000);
    };
    addEventListener('pointerup', drop);
    addEventListener('pointercancel', drop);
    track.addEventListener('dragstart', (e) => e.preventDefault()); // no ghost-image drag of the card links/images
    track.addEventListener('pointerenter', () => (held = true));
    track.addEventListener('pointerleave', () => { held = false; hold(2500); });
    track.addEventListener('touchstart', () => { held = true; }, { passive: true });
    track.addEventListener('touchend', () => { held = false; hold(5000); }, { passive: true });
    track.addEventListener('focusin', () => (held = true));
    track.addEventListener('focusout', () => { held = false; hold(2500); });
    new IntersectionObserver((es) => es.forEach((e) => (seen = e.isIntersecting)), { threshold: .3 }).observe(track);
    setInterval(() => { if (seen && !held && !document.hidden && performance.now() > pauseUntil) go(1); }, 3800);
  }

  // only fetch the catalogs once the strip is close
  const io = new IntersectionObserver((es) => {
    if (!es.some((e) => e.isIntersecting)) return;
    io.disconnect();
    Promise.all([load('js/glass-data.js', () => window.JB_GLASS).then(() => load('js/glass-feed.js', () => window.JBGlassFeed)).then(() => (window.JBGlassFeed ? window.JBGlassFeed.ready : null)), load('js/shop-data.js', () => window.JBShop)]).then(build);
  }, { rootMargin: '600px 0px' });
  io.observe(sec);
})();
