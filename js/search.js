/* Site search (css/search.css). Loaded on every page by js/dock.js. A magnifier in the top bar (and "/" on a keyboard)
   opens a search over the whole site: the glass (js/glass-data.js + the live feed), the merch (js/shop-data.js), the
   crew (js/crew-data.js) and the pages and categories below. The catalogs load the first time search opens.
   Every word typed has to match; the site spells some words b0ng / p!pe / d@b, so both sides fold to plain letters. */
(() => {
  if (window.JBSearch) return;
  const base = document.documentElement.dataset.base || '';
  const PAGES = [{"u":"glass/","t":"The Glass","s":"Every piece, one of one, with its provenance","k":"Page","w":"The Glass"},{"u":"shop/","t":"Ritual Merch","s":"Streetwear, hats, bags and home","k":"Page","w":"Ritual Merch"},{"u":"crew/","t":"The JB Crew","s":"The characters","k":"Page","w":"The JB Crew"},{"u":"crew/match/","t":"Find Your Crew","s":"Which one are you","k":"Page","w":"Find Your Crew"},{"u":"comics/","t":"The Hot Shop","s":"The comic","k":"Page","w":"The Hot Shop"},{"u":"story/","t":"The Story","s":"Jerome Baker, since 1991","k":"Page","w":"The Story"},{"u":"travel/","t":"Travel Guide","s":"Start your trip here","k":"Page","w":"Travel Guide"},{"u":"wholesale/","t":"Wholesale","s":"Stores and the NY program","k":"Page","w":"Wholesale"},{"u":"contact/","t":"Contact","s":"Phone, inbox and customer service","k":"Page","w":"Contact"},{"u":"join/","t":"Join the JB Fam","s":"Drops and news first","k":"Page","w":"Join the JB Fam"},{"u":"returns/","t":"Returns and refunds","s":"","k":"Page","w":"Returns and refunds"},{"u":"privacy/","t":"Privacy policy","s":"","k":"Page","w":"Privacy policy"},{"u":"terms/","t":"Terms of service","s":"","k":"Page","w":"Terms of service"},{"u":"glass/bongs/","t":"B0ngs","s":"Glass category","k":"Glass category","w":"Bongs"},{"u":"glass/keikis/","t":"Keikis","s":"Glass category","k":"Glass category","w":"Keikis"},{"u":"glass/studio/","t":"Studio one-offs","s":"Glass category","k":"Glass category","w":"Studio one-offs"},{"u":"glass/dab-rigs/","t":"D@b rigs","s":"Glass category","k":"Glass category","w":"Dab rigs"},{"u":"glass/calumets/","t":"Calumets","s":"Glass category","k":"Glass category","w":"Calumets"},{"u":"glass/sculpture/","t":"Sculpture","s":"Glass category","k":"Glass category","w":"Sculpture"},{"u":"glass/limited-edition/","t":"Limited Edition","s":"Glass category","k":"Glass category","w":"Limited Edition"},{"u":"glass/original-series/","t":"Original Series","s":"Glass category","k":"Glass category","w":"Original Series"},{"u":"glass/tommy-chong/","t":"The Chong B0ng","s":"Glass category","k":"Glass category","w":"The Chong Bong"},{"u":"glass/everyday/","t":"Everyday glass","s":"Glass category","k":"Glass category","w":"Everyday glass"},{"u":"glass/spirit-creatures/","t":"Spirit Creatures","s":"Glass category","k":"Glass category","w":"Spirit Creatures"},{"u":"glass/tubes/","t":"Tubes","s":"Glass category","k":"Glass category","w":"Tubes"},{"u":"glass/pipes/","t":"P!pes","s":"Glass category","k":"Glass category","w":"Pipes"},{"u":"glass/collectible-jars/","t":"Collectible Jars","s":"Glass category","k":"Glass category","w":"Collectible Jars"},{"u":"glass/second-life/","t":"Second Life","s":"Glass category","k":"Glass category","w":"Second Life"},{"u":"glass/accessories/","t":"Glass accessories","s":"Glass category","k":"Glass category","w":"Glass accessories"},{"u":"shop/accessories/","t":"Accessories","s":"Merch category","k":"Merch category","w":"Accessories"},{"u":"shop/bags-backpacks/","t":"Bags & Backpacks","s":"Merch category","k":"Merch category","w":"Bags & Backpacks"},{"u":"shop/collections/","t":"Collections","s":"Merch category","k":"Merch category","w":"Collections"},{"u":"shop/flip-flops-collection/","t":"Flip Flops","s":"Merch category","k":"Merch category","w":"Flip Flops"},{"u":"shop/footwear/","t":"Footwear","s":"Merch category","k":"Merch category","w":"Footwear"},{"u":"shop/gift-cards/","t":"Gift Cards","s":"Merch category","k":"Merch category","w":"Gift Cards"},{"u":"shop/hats/","t":"Hats","s":"Merch category","k":"Merch category","w":"Hats"},{"u":"shop/home-kitchen/","t":"Home & Kitchen","s":"Merch category","k":"Merch category","w":"Home & Kitchen"},{"u":"shop/hoodies-sweatshirts/","t":"Hoodies & Sweatshirts","s":"Merch category","k":"Merch category","w":"Hoodies & Sweatshirts"},{"u":"shop/jb-signature/","t":"JB Signature","s":"Merch category","k":"Merch category","w":"JB Signature"},{"u":"shop/mens-sneakers/","t":"Men’s Sneakers","s":"Merch category","k":"Merch category","w":"Men’s Sneakers"},{"u":"shop/ny-drop-1/","t":"NY Drop 1","s":"Merch category","k":"Merch category","w":"NY Drop 1"},{"u":"shop/pajamas-dresses-slacks/","t":"Pajamas, Dresses & Slacks","s":"Merch category","k":"Merch category","w":"Pajamas, Dresses & Slacks"},{"u":"shop/polos/","t":"Polos","s":"Merch category","k":"Merch category","w":"Polos"},{"u":"shop/prints-paintings/","t":"Prints & Paintings","s":"Merch category","k":"Merch category","w":"Prints & Paintings"},{"u":"shop/stickers/","t":"Stickers","s":"Merch category","k":"Merch category","w":"Stickers"},{"u":"shop/studio-store/","t":"Studio Store","s":"Merch category","k":"Merch category","w":"Studio Store"},{"u":"shop/t-shirts/","t":"T-Shirts","s":"Merch category","k":"Merch category","w":"T-Shirts"},{"u":"shop/tops/","t":"Tops","s":"Merch category","k":"Merch category","w":"Tops"},{"u":"shop/womens-sneakers/","t":"Women’s Sneakers","s":"Merch category","k":"Merch category","w":"Women’s Sneakers"}];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fold = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/0/g, 'o').replace(/!/g, 'i').replace(/@/g, 'a').replace(/\$/g, 's').replace(/[’']/g, '');
  const words = (t) => ' ' + fold(t).replace(/[^a-z0-9#]+/g, ' ').trim() + ' ';
  const money = (n) => '$' + Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: n % 1 ? 2 : 0 });
  const load = (src, ok) => (ok() ? Promise.resolve() : new Promise((res) => {
    const s = document.createElement('script');
    s.src = base + src; s.onload = s.onerror = () => res(); document.head.appendChild(s);
  }));

  let index = null;
  const build = async () => {
    await Promise.all([load('js/glass-data.js', () => window.JB_GLASS), load('js/shop-data.js', () => window.JBShop),
      load('js/shop-paths.js', () => window.JBShopPaths), load('js/crew-data.js', () => window.JB_CREW)]);
    if (window.JB_GLASS) {
      await load('js/glass-feed.js', () => window.JBGlassFeed);
      if (window.JBGlassFeed) await Promise.race([window.JBGlassFeed.ready, new Promise((r) => setTimeout(r, 2500))]);
    }
    const out = [];
    const G = window.JB_GLASS;
    if (G) {
      const title = Object.fromEntries((G.shelves || []).map((s) => [s.key, s.title]));
      const img = window.JBGlassImg || ((p, s, b) => b + 'assets/glass/' + p.id + s + '.webp');
      G.pieces.forEach((p) => out.push({
        k: 'Glass', t: p.name, u: base + 'glass/#p=' + encodeURIComponent(p.id), i: img(p, '_t', base),
        s: [title[p.shelf] || p.series, money(p.price), p.status === 'sold' ? 'Sold' : p.status === 'collected' ? 'In a collection' : ''].filter(Boolean).join(' · '),
        h: words([p.name, p.series, p.shape, p.edition, title[p.shelf], p.desc, p.status === 'sold' ? 'sold' : '', 'glass'].join(' ')),
        r: p.status === 'available' ? 0 : 1,
      }));
    }
    const S = window.JBShop;
    if (S) {
      const paths = window.JBShopPaths || {};
      S.items.forEach((p) => out.push({
        k: 'Merch', t: p.name, u: base + 'shop/' + (paths[p.slug] || p.slug.replace(/^shp-/, '')) + '/', i: p.imgs && p.imgs[0] ? (/^https?:/.test(p.imgs[0]) ? p.imgs[0] : base + p.imgs[0]) : '',
        s: [p.cats.filter((c) => c !== 'Collections').slice(-1)[0], money(p.price), p.inStock === false ? 'Sold out' : ''].filter(Boolean).join(' · '),
        h: words([p.name, p.cats.join(' '), p.desc, 'merch'].join(' ')), r: p.inStock === false ? 1 : 0,
      }));
    }
    (window.JB_CREW || []).forEach((c) => out.push({
      k: 'Crew', t: c.name, u: base + 'crew/' + c.slug + '/', i: base + 'assets/crew/' + c.img + '_s.webp', s: c.title || '',
      h: words([c.name, c.title, c.doing, 'crew character'].join(' ')), r: 0,
    }));
    PAGES.forEach((p) => out.push({ k: p.k === 'Page' ? 'Pages' : p.k === 'Glass category' ? 'Glass categories' : 'Merch categories', t: p.t, u: base + p.u, i: '', s: p.s, h: words([p.t, p.w, p.s, p.k].join(' ')), r: 0 }));
    return out;
  };

  const ORDER = ['Glass categories', 'Glass', 'Merch categories', 'Merch', 'Crew', 'Pages'];
  const PER = { Glass: 8, Merch: 6, Crew: 4 };
  const search = (q) => {
    const ws = fold(q).split(/[^a-z0-9#]+/).filter(Boolean);
    if (!ws.length || !index) return [];
    const hits = [];
    index.forEach((x) => {
      if (!ws.every((w) => x.h.includes(' ' + w))) return;
      const t = words(x.t), w0 = ' ' + ws.join(' ');
      const score = (t.trim() === w0.trim() ? 0 : t.startsWith(w0) ? 1 : ws.every((w) => t.includes(' ' + w)) ? 2 : 3) * 2 + x.r;
      hits.push([score, x]);
    });
    hits.sort((a, b) => a[0] - b[0] || a[1].t.localeCompare(b[1].t));
    return hits.map((h) => h[1]);
  };

  // ---------- UI ----------
  const css = document.createElement('link');
  css.rel = 'stylesheet'; css.href = base + 'css/search.css';
  document.head.appendChild(css);

  const box = document.createElement('div');
  box.className = 'jbsrch'; box.hidden = true;
  box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Search the site');
  box.innerHTML = `<div class="jbsrch-panel">
<div class="jbsrch-bar"><input type="search" class="jbsrch-in" placeholder="Search glass, merch, the crew…" aria-label="Search the site" autocomplete="off" spellcheck="false" aria-controls="jbsrch-res"><button type="button" class="jbsrch-x" aria-label="Close search">Close</button></div>
<div class="jbsrch-res" id="jbsrch-res" role="listbox" aria-label="Results"></div></div>`;
  const input = box.querySelector('.jbsrch-in'), res = box.querySelector('.jbsrch-res');
  let last = null, sel = -1;

  const hint = () => {
    res.innerHTML = `<p class="jbsrch-hint">Try <button type="button" data-q="keiki">keiki</button> <button type="button" data-q="second life">second life</button> <button type="button" data-q="limited edition">limited edition</button> <button type="button" data-q="hoodie">hoodie</button> <button type="button" data-q="hat">hat</button></p>`;
  };
  const draw = () => {
    const q = input.value.trim();
    sel = -1;
    if (!q) { hint(); return; }
    if (!index) { res.innerHTML = '<p class="jbsrch-hint">Loading…</p>'; return; }
    const hits = search(q);
    if (!hits.length) { res.innerHTML = `<p class="jbsrch-hint">Nothing matches “${esc(q)}”. Try fewer words.</p>`; return; }
    const by = {};
    hits.forEach((x) => (by[x.k] = by[x.k] || []).push(x));
    // the group with the best match goes first ("hat" puts Hats and the hats above any glass)
    const best = (k) => hits.indexOf(by[k][0]);
    res.innerHTML = ORDER.filter((k) => by[k]).sort((a, b) => best(a) - best(b) || ORDER.indexOf(a) - ORDER.indexOf(b)).map((k) => {
      const all = by[k], show = all.slice(0, PER[k] || 6);
      const more = all.length > show.length
        ? (k === 'Glass' ? `<a class="jbsrch-more" href="${base}glass/?q=${encodeURIComponent(q)}">See all ${all.length} glass results</a>`
          : k === 'Merch' ? `<a class="jbsrch-more" href="${base}shop/?q=${encodeURIComponent(q)}#collection">See all ${all.length} merch results</a>` : '')
        : '';
      return `<section><h3>${esc(k)}<span>${all.length}</span></h3><ul>${show.map((x) => `<li><a class="jbsrch-hit" role="option" href="${esc(x.u)}">${x.i ? `<img src="${esc(x.i)}" alt="" loading="lazy" decoding="async">` : `<i aria-hidden="true">→</i>`}<span><b>${esc(x.t)}</b>${x.s ? `<small>${esc(x.s)}</small>` : ''}</span></a></li>`).join('')}</ul>${more}</section>`;
    }).join('');
  };
  let t = 0;
  input.addEventListener('input', () => { clearTimeout(t); t = setTimeout(draw, 80); });
  res.addEventListener('click', (e) => {
    const b = e.target.closest('[data-q]');
    if (b) { input.value = b.dataset.q; draw(); input.focus(); return; }
    const a = e.target.closest('a');
    // a piece on the page you're already on: the page's own #p= route opens it, so just close the search
    if (a && a.pathname === location.pathname && a.hash) setTimeout(close, 0);
  });
  const hitsEls = () => [...res.querySelectorAll('.jbsrch-hit, .jbsrch-more')];
  box.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const els = hitsEls(); if (!els.length) return;
      e.preventDefault();
      sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + els.length) % els.length;
      els.forEach((x, i) => x.classList.toggle('on', i === sel));
      els[sel].scrollIntoView({ block: 'nearest' });
      return;
    }
    if (e.key === 'Enter' && e.target === input) {
      const els = hitsEls(); if (!els.length) return;
      e.preventDefault(); els[Math.max(sel, 0)].click();
    }
  });
  box.addEventListener('click', (e) => { if (e.target === box || e.target.closest('.jbsrch-x')) close(); });

  function open(q) {
    if (!box.isConnected) document.body.appendChild(box);
    last = document.activeElement;
    box.hidden = false;
    document.documentElement.classList.add('jbsrch-open');
    if (typeof q === 'string') input.value = q;
    draw();
    input.focus(); input.select();
    if (!index) build().then((ix) => { index = ix; draw(); }).catch(() => { index = []; draw(); });
  }
  function close() {
    box.hidden = true;
    document.documentElement.classList.remove('jbsrch-open');
    if (last && last.focus) last.focus();
  }

  // the magnifier in the top bar
  const ICON = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="10" cy="10" r="6.5" fill="none" stroke="currentColor" stroke-width="3"/><path d="m15 15 6 6" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/></svg>';
  const addButton = () => {
    const nav = document.querySelector('header.top nav[aria-label="Main"], header.topbar nav[aria-label="Main"], header.top nav, header.topbar nav');
    if (!nav || nav.querySelector('.jbsrch-btn')) return;
    const html = `<button type="button" class="jbsrch-btn" aria-label="Search the site" title="Search (/)">${ICON}<span>Search</span></button>`;
    const ul = nav.querySelector('ul');
    if (ul) {  // the home and shop headers: a list, with the red Shop merch button (or the cart) last
      const li = document.createElement('li');
      li.className = 'jbsrch-li';
      li.innerHTML = html;
      ul.insertBefore(li, [...ul.children].find((x) => x.querySelector('.btn, .cartbtn')) || null);
    } else {  // the glass and crew headers: plain links straight in the nav
      nav.insertAdjacentHTML('beforeend', ' ' + html);
    }
    nav.querySelector('.jbsrch-btn').addEventListener('click', () => open());
  };
  addButton();
  addEventListener('keydown', (e) => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || !box.hidden) return;
    const el = document.activeElement;
    if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
    e.preventDefault(); open();
  });
  window.JBSearch = { open, close };
})();
