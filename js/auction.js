/* auction/: the hero show, the lots, the bid box, the fee calculator and the "sell yours" form.
   Lots, bids and clocks are live from the JB app. With no lots up, the section shows a "tell me" email signup.
   The show: closed -> open (curtain) -> b1, b2, b3 (paddles) -> once (gavel up) -> sold (SLAM) -> bam (the sign).
   Tapping the lot or "Sell it again" replays it with sound. Reduced motion gets the finished picture. */
(() => {
  const stage = document.getElementById('auStage');
  if (!stage) return;
  const $ = (id) => document.getElementById(id);
  const base = document.documentElement.dataset.base || '';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const usd = (n, cents) => '$' + n.toLocaleString('en-US', cents ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : {});

  // ---------- the show ----------
  const say = $('auSay'), board = $('auBoard');
  let run = 0, hit = null;
  const wait = (ms, id) => new Promise((ok) => setTimeout(() => ok(id === run), ms));
  const again = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
  const slam = () => {
    try { hit = hit || new Audio(base + 'assets/sfx/punch.mp3'); hit.currentTime = 0; hit.volume = .7; hit.play().catch(() => {}); } catch (e) { /* no sound, no problem */ }
  };
  const beat = (s, line, bid) => {
    stage.dataset.s = s;
    if (line) { say.textContent = line; again(say, 'tick'); }
    if (bid) { board.textContent = bid; again(board.parentElement, 'tick'); }
  };
  const colors = ['#FFF100', '#DA2342', '#05B48F', '#fff', '#FDB514'];
  $('auBits').innerHTML = Array.from({ length: 26 }, (_, i) =>
    `<i style="--l:${(i * 37) % 100}%;--c:${colors[i % 5]};--d:${1.7 + (i % 7) * .22}s;--w:${(i % 6) * .07}s;--dx:${(i % 9) * 14 - 56}px;--r:${(i % 2 ? 1 : -1) * (300 + i * 20)}deg"></i>`).join('');
  const SHOW = [
    ['open', 'Who wants it?', '$100', 800], ['b1', 'I got two fifty!', '$250', 560], ['b2', 'Five hundred!', '$500', 560],
    ['b3', 'Seven fifty!', '$750', 620], ['once', 'Going once. Going twice.', '', 900],
  ];
  const show = async (loud) => {
    const id = ++run;
    beat('closed', 'Who wants it?', '$0');
    if (!(await wait(loud ? 850 : 350, id))) return;
    for (const [s, line, bid, ms] of SHOW) {
      beat(s, line, bid);
      if (!(await wait(ms, id))) return;
    }
    beat('sold', 'Sold! To the quiet one.');
    if (loud) slam();
    again(stage, 'shake');
    if (!(await wait(1300, id))) return;
    beat('bam');
    again(stage, 'shake');
  };
  const finished = () => { run++; beat('bam', 'Sold! To the quiet one.', '$750'); };
  if (reduce) { finished(); $('auAgain').hidden = true; $('auLot').disabled = true; }
  else {
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); show(false); } }, { threshold: .3 });
    io.observe(stage);
    $('auLot').addEventListener('click', () => show(true));
    $('auAgain').addEventListener('click', () => show(true));
  }

  // ---------- the lots: live from the JB app ----------
  // Lots, bids and clocks come from the app (auction.py in jbd-glass). A bidder registers once: we email a link,
  // they accept the terms and put a card on file on the app's own page, and that page sends them back here with
  // their key in the link's fragment (#k=...). The key lives in this browser and goes with every bid.
  const API = 'https://jbcustomer.cannacrypted.com/api/auction';
  const H = 3600e3;
  const MATS = ['#7F8FE6', '#FFF100', '#F47A8E', '#5FD9BF'];
  const KINDS = { preop: 'Pre-op Baker', studio: 'Studio piece', maui: 'Maui Original, 1 of 1', collab: 'Collab', other: 'Jerome Baker' };
  const SEAL = `<span class="au-seal" aria-hidden="true"><i class="foil"></i><img src="${base}assets/auction/seal-art.webp" alt="" width="560" height="560"><i class="glare"></i></span>`;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // lot copy is written by staff in the app, so the site's spelling swaps are applied here
  const scrub = (s) => esc(s).replace(/\b([Bb])ong/g, '$10ng').replace(/\b([Pp])ipe/g, '$1!pe').replace(/\b([Jj])oint/g, '$10int').replace(/\b([Ss])mok/g, '$1m0k');
  const step = (b) => (b < 500 ? 10 : b < 1000 ? 25 : b < 2500 ? 50 : b < 5000 ? 100 : b < 25000 ? 250 : b < 100000 ? 1000 : 5000);
  const store = { get: () => { try { return localStorage.getItem('jbAuctionKey') || ''; } catch (e) { return ''; } }, set: (v) => { try { v ? localStorage.setItem('jbAuctionKey', v) : localStorage.removeItem('jbAuctionKey'); } catch (e) { /* private mode */ } } };
  let wantLot = 0;
  {
    const k = /[#&]k=([A-Za-z0-9_-]{30,64})/.exec(location.hash), lot = /[#&]lot-(\d+)/.exec(location.hash);
    // A link only signs this browser in when nobody is signed in here. If a different bidder is already signed in, the
    // link is ignored (Sign out first), so a link someone sends you can never quietly swap whose account you bid from.
    if (k) { if (!store.get() || store.get() === k[1]) store.set(k[1]); history.replaceState(null, '', location.pathname + location.search + '#lots'); }
    if (lot) wantLot = +lot[1];
  }
  const call = (path, body) => fetch(API + path, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body || {}) })
    .then((r) => r.json().catch(() => ({})).then((j) => (r.ok && j.ok ? j : Promise.reject(Object.assign({ error: 'That did not go through. Try again.' }, j)))));

  let S = { lots: [], me: null, terms: [] }, skew = 0, cur = null, boxMode = '', loaded = false;
  const now = () => Date.now() + skew;
  const started = (l) => !l.starts_at || Date.parse(l.starts_at) <= now();
  const live = (l) => l.status === 'open' && started(l) && Date.parse(l.ends_at) > now();
  const left = (l) => {
    const s = Math.max(0, Math.ceil((Date.parse(l.ends_at) - now()) / 1000)), p = (n) => String(n).padStart(2, '0');
    const d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60;
    return !s ? 'Closing' : d ? `${d}d ${h}h ${p(m)}m` : h ? `${h}h ${p(m)}m ${p(s % 60)}s` : `${m}m ${p(s % 60)}s`;
  };
  const day = (t) => new Date(t).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  const no = (l) => String(l.id).padStart(3, '0');
  const tag = (l) => `<span class="au-era${l.category === 'maui' || l.category === 'preop' ? ' rare' : ''}">${KINDS[l.category] || KINDS.other}${l.era ? ', ' + esc(l.era) : ''}</span>`;
  const nums = (l) => {
    if (l.status === 'sold') return `<dl class="au-nums"><dt>Sold for</dt><dd>${usd(l.current_bid)}</dd></dl>`;
    if (l.status !== 'open') return '<dl class="au-nums"><dt>Bidding</dt><dd>Closed</dd></dl>';
    if (!started(l)) return `<dl class="au-nums"><dt>Opens</dt><dd class="au-time">${day(l.starts_at)}</dd><dt>Opening bid</dt><dd>${usd(l.start_bid)}</dd></dl>`;
    return `<dl class="au-nums"><dt>${l.bid_count ? 'Current bid' : 'Opening bid'}</dt><dd data-cur="${l.id}">${usd(l.bid_count ? l.current_bid : l.start_bid)}</dd><dt>Time left</dt><dd class="au-time" data-t="${l.id}">${left(l)}</dd></dl>`;
  };
  const btnText = (l) => (l.status === 'sold' ? 'Sold' : l.status !== 'open' ? 'Closed' : !started(l) ? 'See the lot' : l.leading ? "You're winning" : `Bid ${usd(l.next_bid)}`);

  const grid = $('auGrid'), soon = $('auSoon'), meBar = $('auMe'), termsBox = $('auTerms');
  const paintMe = () => {
    if (!meBar) return;
    const me = S.me;
    meBar.hidden = !S.lots.length;
    meBar.innerHTML = me ? `<span><b>${esc(me.name) || 'Bidder'}</b>, ${me.ready ? `you're set to bid. Limit ${usd(me.limit)} a lot${me.card ? ', ' + esc(me.card) : ''}.` : esc(me.why)}</span><button class="au-plain" type="button" data-out>Sign out</button>`
      : '<span><b>Bidding is for registered bidders.</b> Open a lot to register. It takes a card on file, checked and not charged.</span>';
  };
  const paintGrid = () => {
    const lots = S.lots;
    if (soon) soon.hidden = !loaded || lots.length > 0;
    grid.hidden = !lots.length;
    grid.innerHTML = lots.map((l, i) => `<article class="au-item${l.status !== 'open' ? ' done' : ''}" style="--mat:${MATS[(i + (i >> 2)) % 4]}">
<button class="au-pic" type="button" data-open="${l.id}" aria-label="Look closer at ${esc(l.title)}"><img class="au-photo" src="${esc(l.photos[0] || '')}" alt="" width="640" height="640" loading="lazy">${SEAL}</button>
<span class="au-sample">LOT ${no(l)}</span>
<div class="au-info">${tag(l)}<h3>${scrub(l.title)}</h3>${nums(l)}${live(l) && l.next_bid <= 2500 ? '<span class="au-split">Pay over time with Sezzle</span>' : ''}<button class="au-bidbtn" type="button" data-open="${l.id}" data-bid${l.status !== 'open' ? ' disabled' : ''}>${btnText(l)}</button></div></article>`).join('');
    paintMe();
    if (termsBox && S.terms.length && !termsBox.dataset.on) {
      termsBox.dataset.on = '1'; termsBox.hidden = false;
      termsBox.innerHTML = `<summary>The bidding terms</summary><ol>${S.terms.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>`;
    }
  };

  // ---------- one lot, and the bid ----------
  const dlg = $('auDlg');
  const boxEl = () => dlg.querySelector('.au-bid');
  const field = (id, label, type, auto, extra) => `<label for="${id}">${label}<input id="${id}" type="${type}" autocomplete="${auto}" maxlength="160" ${extra || ''}></label>`;
  const paintBid = (mode, data) => {
    const box = boxEl(), l = cur, me = S.me;
    if (!box || !l) return;
    boxMode = mode;
    const done = (html) => { box.innerHTML = `<div class="au-step" tabindex="-1" role="status">${html}</div>`; box.firstChild.focus({ preventScroll: true }); };
    if (mode === 'closed') {
      box.innerHTML = `<div class="au-step"><p>${l.status === 'sold' ? (l.leading ? `<b class="n">You won it.</b>Your invoice, with insured shipping, is on its way to your email.` : `Sold for <b class="n">${usd(l.current_bid)}</b>`) : 'Bidding on this lot has closed.'}</p></div>`;
      return;
    }
    if (mode === 'soon') { box.innerHTML = `<div class="au-step"><p>Bidding opens ${day(l.starts_at)}.</p></div>`; return; }
    if (mode === 'register') {
      box.innerHTML = `<form novalidate class="au-reg"><p><b>Register once to bid.</b> We email you a link. You accept the bidding terms and put a card on file. The card is checked, not charged.</p>
${field('au-r-name', 'Your name', 'text', 'name')}${field('au-r-email', 'Email', 'email', 'email')}${field('au-r-phone', 'Mobile phone', 'tel', 'tel')}
<label class="au-tick"><input type="checkbox" id="au-r-21"><span>I'm 21 or older.</span></label>
<div class="row"><button class="au-bidbtn" type="submit">Email my link</button></div>
<p class="au-fine">Already registered? Enter the same email and we'll send your link again.</p><p class="au-err" role="alert"></p></form>`;
      const f = box.querySelector('form'), er = box.querySelector('.au-err'), bt = f.querySelector('button');
      f.addEventListener('submit', (ev) => {
        ev.preventDefault();
        const e = $('au-r-email');
        if (!e.value.trim() || !e.checkValidity()) { er.textContent = 'Add your email.'; e.focus(); return; }
        er.textContent = ''; bt.disabled = true;
        call('/register', { name: $('au-r-name').value.trim(), email: e.value.trim(), phone: $('au-r-phone').value.trim(), age_21: $('au-r-21').checked })
          .then(() => done('<p><b class="n">Check your email.</b></p><p>Open the link we just sent to finish registering. Then come back and bid.</p>'))
          .catch((x) => { bt.disabled = false; er.textContent = x.error; });
      });
      return;
    }
    if (mode === 'wait') { box.innerHTML = `<div class="au-step"><p>${esc(me.why)}</p></div>`; return; }
    if (mode === 'limit') {
      box.innerHTML = `<form novalidate><label for="au-lim">Your bid limit is ${usd(me.limit)}. How high do you want to be able to bid?</label><div class="row"><span class="au-money"><span aria-hidden="true">$</span><input id="au-lim" inputmode="numeric" maxlength="9" value="${data || ''}"></span><button class="au-bidbtn" type="submit">Ask</button></div>
<p class="au-fine">A person looks at every request. We'll email you when your limit changes.</p><p class="au-err" role="alert"></p></form>`;
      const er = box.querySelector('.au-err');
      box.querySelector('form').addEventListener('submit', (ev) => {
        ev.preventDefault();
        call('/limit', { k: store.get(), amount: $('au-lim').value }).then(() => done('<p><b class="n">Asked.</b></p><p>We will email you when your limit changes.</p>')).catch((x) => { er.textContent = x.error; });
      });
      return;
    }
    if (mode === 'review') {
      box.innerHTML = `<div class="au-step" tabindex="-1"><p>Your maximum bid on lot ${no(l)}<b class="n">${usd(data)}</b></p><p>Bidding as <b>${esc((S.me && S.me.name) || 'Bidder')}</b>${S.me && S.me.card ? ', ' + esc(S.me.card) : ''}. Not you? Sign out above first.</p><p>We bid for you one step at a time, up to this number.${l.premium_pct ? ` A ${l.premium_pct}% buyer's premium is added to the winning bid.` : ''} Insured shipping and any sales tax are extra.</p>
<label class="au-tick"><input type="checkbox" id="au-bind"><span>This bid is binding. If I win, I am buying this piece, and I cannot take the bid back.</span></label>
<div class="row"><button class="au-bidbtn" type="button" data-act="yes">Place my bid</button><button class="au-plain" type="button" data-act="back">Change it</button></div><p class="au-err" role="alert"></p></div>`;
      const er = box.querySelector('.au-err'), yes = box.querySelector('[data-act="yes"]');
      yes.addEventListener('click', () => {
        if (!$('au-bind').checked) { er.textContent = 'Tick the box to confirm your bid is binding.'; $('au-bind').focus(); return; }
        yes.disabled = true; er.textContent = '';
        call('/bid', { k: store.get(), lot: l.id, max: data, binding: true }).then((j) => {
          Object.assign(l, { current_bid: j.current_bid, next_bid: j.next_bid, ends_at: j.ends_at, bid_count: j.bid_count, leading: j.leading, my_max: j.my_max, reserve_met: j.reserve_met });
          paintBid('result', j);
          refresh();
        }).catch((x) => {
          yes.disabled = false;
          if (x.code === 'limit') { paintBid('limit', data); return; }
          if (x.code === 'closed') { refresh(); }
          er.textContent = x.error;
        });
      });
      box.querySelector('[data-act="back"]').addEventListener('click', () => { paintBid('form', data); });
      box.firstChild.focus({ preventScroll: true });
      return;
    }
    if (mode === 'result') {
      const j = data;
      box.innerHTML = `<div class="au-step" tabindex="-1" role="status">${j.leading
        ? `<p><b class="n">You're the high bidder.</b></p><p>The bid is ${usd(j.current_bid)}. We'll keep you in front up to ${usd(j.my_max)}.${j.reserve_met ? '' : ' The reserve has not been met yet.'}${j.extended ? ' The clock was extended.' : ''}</p>`
        : `<p><b class="n">Outbid.</b></p><p>Another bidder's maximum is higher. The bid is now ${usd(j.current_bid)}.</p>`}
<div class="row"><button class="au-bidbtn" type="button" data-act="more">${j.leading ? 'Raise my maximum' : `Bid ${usd(j.next_bid)} or more`}</button></div></div>`;
      box.querySelector('[data-act="more"]').addEventListener('click', () => paintBid('form'));
      box.firstChild.focus({ preventScroll: true });
      return;
    }
    // the bid form
    const min = l.leading ? (l.my_max || l.current_bid) + 1 : l.next_bid, st = step(l.bid_count ? l.current_bid : l.start_bid);
    const base0 = l.leading ? Math.max(l.next_bid, min) : min;
    box.innerHTML = `<form novalidate>${l.leading ? `<p class="au-lead"><b>You're the high bidder.</b> Your maximum is ${usd(l.my_max)}.</p>` : ''}<label for="au-amt">${l.leading ? 'Raise your maximum' : `Your maximum bid, ${usd(min)} or more`}</label><div class="row"><span class="au-money"><span aria-hidden="true">$</span><input id="au-amt" inputmode="numeric" autocomplete="off" maxlength="9" aria-describedby="au-amt-err" value="${(data || base0).toLocaleString('en-US')}"></span><button class="au-bidbtn" type="submit">Review bid</button></div>
<div class="au-quick" role="group" aria-label="Quick amounts">${[0, 1, 3].map((k) => `<button type="button" data-v="${base0 + st * k}">${usd(base0 + st * k)}</button>`).join('')}</div><p class="au-err" id="au-amt-err" role="alert"></p></form>`;
    const inp = box.querySelector('input'), err = box.querySelector('.au-err');
    box.querySelectorAll('[data-v]').forEach((b) => b.addEventListener('click', () => { inp.value = (+b.dataset.v).toLocaleString('en-US'); err.textContent = ''; }));
    box.querySelector('form').addEventListener('submit', (ev) => {
      ev.preventDefault();
      const raw = inp.value.replace(/[$,\s]/g, ''), v = Number(raw);
      const bad = !/^\d+$/.test(raw) ? 'Enter a whole dollar amount.' : v < min ? (l.leading ? `Your maximum is already ${usd(l.my_max)}. Enter more to raise it.` : `The next bid is ${usd(min)} or more.`) : '';
      err.textContent = bad;
      inp.toggleAttribute('aria-invalid', !!bad);
      if (bad) { inp.focus(); return; }
      if (S.me && v > S.me.limit) { paintBid('limit', v); return; }
      paintBid('review', v);
    });
  };
  const autoMode = (l) => (l.status !== 'open' || Date.parse(l.ends_at) <= now() ? 'closed' : !started(l) ? 'soon' : !S.me ? 'register' : !S.me.ready ? 'wait' : 'form');
  const paintHist = () => {
    const el = dlg.querySelector('.au-histbox');
    if (!el || !cur) return;
    const h = S.history || [];
    el.innerHTML = h.length ? `<h3>${cur.bid_count} bid${cur.bid_count === 1 ? '' : 's'} so far</h3><table class="au-hist"><tbody>${h.map((b) => `<tr${b.who === 'You' ? ' class="me"' : ''}><td>${esc(b.who)}</td><td>${usd(b.amount)}</td><td>${day(b.at)}</td></tr>`).join('')}</tbody></table>` : '';
  };
  // photos: a strip that snaps (a finger just swipes it), thumbnails, and the arrow keys
  const gallery = () => {
    const track = dlg.querySelector('.au-track'), th = [...dlg.querySelectorAll('.au-thumbs button')];
    let at = 0;
    const mark = (k) => { at = k; th.forEach((b, i) => b.setAttribute('aria-pressed', String(i === k))); };
    const go = (k) => { k = (k + th.length) % th.length; mark(k); track.scrollTo({ left: k * track.clientWidth, behavior: reduce ? 'auto' : 'smooth' }); };
    th.forEach((b, i) => b.addEventListener('click', () => go(i)));
    let t = 0;
    track.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(() => mark(Math.round(track.scrollLeft / track.clientWidth)), 90); }, { passive: true });
    dlg.querySelector('.au-gal').addEventListener('keydown', (ev) => {
      const d = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0;
      if (d && th.length) { ev.preventDefault(); go(at + d); }
    });
  };
  const open = (l, toBid) => {
    cur = l; S.history = [];
    const ph = l.photos.length ? l.photos : [''];
    dlg.style.setProperty('--mat', MATS[l.id % 4]);
    dlg.innerHTML = `<button class="au-x" type="button" aria-label="Close">&times;</button><div class="au-dgrid">
<div class="au-dpic"><span class="au-sample">LOT ${no(l)}</span><div class="au-gal"><div class="au-track" tabindex="0" role="group" aria-label="Photos of ${esc(l.title)}. Use the arrow keys.">${ph.map((u, k) => `<img src="${esc(u)}" alt="${esc(l.title)}, photo ${k + 1} of ${ph.length}" width="1200" height="1200" draggable="false">`).join('')}</div>
<div class="au-thumbs">${ph.length > 1 ? ph.map((u, k) => `<button type="button" aria-label="Photo ${k + 1}" aria-pressed="${k === 0}"><img src="${esc(u)}" alt="" width="640" height="640"></button>`).join('') : ''}</div></div></div>
<div class="au-dbody">${tag(l)}<h2 id="auDlgName">${scrub(l.title)}</h2><p class="au-desc">${scrub(l.description).replace(/\n+/g, '<br>')}</p><div class="au-numbox">${nums(l)}</div><p class="au-res" hidden></p><div class="au-bid"></div><p class="au-pay"><b>Win now. Pay over time.</b> Choose Sezzle at checkout on totals up to $2,500. Subject to Sezzle approval. Insured shipping is at cost.</p>
<div class="au-valid"><div class="au-hs">${SEAL}</div><div><h3>Validated by Jason</h3><p>Jason Harris checked this piece himself. Its certificate goes with it.</p></div></div>
<h3>The piece</h3><dl class="au-prov">${l.maker ? `<div><dt>Maker</dt><dd>${esc(l.maker)}</dd></div>` : ''}${l.era ? `<div><dt>Year</dt><dd>${esc(l.era)}</dd></div>` : ''}${l.size ? `<div><dt>Size</dt><dd>${esc(l.size)}</dd></div>` : ''}${l.registry_id ? `<div><dt>JB registry</dt><dd>${esc(l.registry_id)}</dd></div>` : ''}<div><dt>Certificate</dt><dd>Goes with the piece</dd></div>${l.premium_pct ? `<div><dt>Buyer's premium</dt><dd>${l.premium_pct}%</dd></div>` : ''}</dl><div class="au-histbox"></div></div></div>`;
    paintLot(true);
    gallery();
    dlg.querySelector('.au-x').addEventListener('click', () => dlg.close());
    document.documentElement.style.overflow = 'hidden';
    dlg.showModal();
    dlg.scrollTop = 0;
    const inp = dlg.querySelector('#au-amt');
    // a phone would throw its keyboard over the lot, so only a mouse user lands in the box
    if (toBid && inp && matchMedia('(pointer: fine)').matches) { inp.focus(); inp.select(); }
    refresh();
  };
  // the numbers of the open lot; the bid box is only repainted when its state changes, never under someone typing
  const paintLot = (force) => {
    const l = cur;
    if (!l) return;
    dlg.querySelector('.au-numbox').innerHTML = nums(l);
    const res = dlg.querySelector('.au-res');
    res.hidden = !(l.status === 'open' && l.has_reserve && l.bid_count);
    res.textContent = l.reserve_met ? 'The reserve is met. The high bidder wins it.' : 'The reserve has not been met yet.';
    const want = autoMode(l), key = want + (l.leading ? 'L' : '') + (l.leading ? l.my_max : l.next_bid);
    const busy = boxMode === 'review' || boxMode === 'result' || boxMode === 'limit' || (boxMode === 'register' && want === 'register');
    const wasLead = dlg.dataset.lead === '1';
    dlg.dataset.lead = l.leading ? '1' : '';
    if (!force && wasLead && !l.leading && want === 'form' && boxMode !== 'review' && boxMode !== 'limit') {
      paintBid('result', { leading: false, current_bid: l.current_bid, next_bid: l.next_bid });   // outbid while watching
    } else if (force || (!busy && dlg.dataset.key !== key) || (want === 'closed' && boxMode !== 'closed')) paintBid(want);
    dlg.dataset.key = key;
    paintHist();
  };
  dlg.addEventListener('close', () => { document.documentElement.style.overflow = ''; cur = null; boxMode = ''; });
  dlg.addEventListener('mousedown', (ev) => { if (ev.target === dlg) { const r = dlg.getBoundingClientRect(); if (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom) dlg.close(); } });
  grid.addEventListener('click', (ev) => { const b = ev.target.closest('[data-open]'); const l = b && S.lots.find((x) => x.id === +b.dataset.open); if (l) open(l, 'bid' in b.dataset); });
  if (meBar) meBar.addEventListener('click', (ev) => { if (ev.target.closest('[data-out]')) { store.set(''); S.me = null; refresh(); } });

  let pending = false;
  const refresh = () => {
    if (pending) return Promise.resolve();
    pending = true;
    return call('/state', { k: store.get() || undefined, lot: cur ? cur.id : undefined }).then((j) => {
      skew = Date.parse(j.now) - Date.now();
      if (store.get() && j.me === null) store.set('');   // a key the app no longer knows
      S = { lots: j.lots, me: j.me || null, terms: j.terms || [], history: j.history || [] };
      loaded = true;
      paintGrid();
      if (cur) { const l = S.lots.find((x) => x.id === cur.id); if (l) { cur = l; paintLot(); } }
      if (wantLot) { const l = S.lots.find((x) => x.id === wantLot); wantLot = 0; if (l && !cur) open(l, true); }
    }).catch(() => { if (!loaded) { loaded = true; paintGrid(); } }).then(() => { pending = false; });
  };
  const tick = () => {
    if (document.hidden) return;
    document.querySelectorAll('.au-time[data-t]').forEach((el) => {
      const l = S.lots.find((x) => x.id === +el.dataset.t);
      if (!l) return;
      const t = left(l);
      if (el.textContent !== t) el.textContent = t;
      el.classList.toggle('hot', Date.parse(l.ends_at) - now() < H);
    });
    // a clock that just ran out, or a lot that just opened: ask the app what happened
    if (S.lots.some((l) => l.status === 'open' && Date.parse(l.ends_at) <= now() && Date.parse(l.ends_at) > now() - 4000)) refresh();
  };
  refresh();
  setInterval(tick, 1000);
  setInterval(() => { if (!document.hidden) refresh(); }, 8000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });

  // ---------- no lots yet: tell me when the first one goes up ----------
  const note = $('auNote');
  if (note) {
    const e = $('au-note-e'), ok21 = $('au-note-21'), er = $('au-note-err'), bt = note.querySelector('button');
    note.addEventListener('submit', (ev) => {
      ev.preventDefault();
      if (!e.value.trim() || !e.checkValidity()) { er.textContent = 'Add your email.'; e.focus(); return; }
      if (!ok21.checked) { er.textContent = 'You have to be 21 or older.'; ok21.focus(); return; }
      er.textContent = ''; bt.disabled = true;
      fetch('https://jbcustomer.cannacrypted.com/api/leads', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ lead_type: 'b2c', email: e.value.trim(), age_21: true, interests: ['auction'], source_page: location.origin + location.pathname }) })
        .then((r) => r.json().catch(() => ({})).then((j) => (r.ok && j.ok ? j : Promise.reject(j.error || r.status))))
        .then(() => { note.outerHTML = '<div class="au-step" tabindex="-1" role="status" id="auNoted"><p><b class="n">You\'re on the list.</b></p><p>We\'ll email you when the first lot goes up.</p></div>'; $('auNoted').focus(); })
        .catch((why) => { bt.disabled = false; er.textContent = typeof why === 'string' && why ? why : 'That did not go through. Try again.'; });
    });
  }

  // ---------- the holo stickers: the rainbow follows the pointer, or the tilt of the phone, and idles otherwise ----------
  if (!reduce) {
    const root = document.documentElement;
    let raf = 0, fx = 0, fy = 0;
    const aim = (x, y) => {
      fx = Math.max(-1, Math.min(1, x)); fy = Math.max(-1, Math.min(1, y));
      raf = raf || requestAnimationFrame(() => { raf = 0; root.style.setProperty('--fx', fx.toFixed(3)); root.style.setProperty('--fy', fy.toFixed(3)); });
    };
    addEventListener('pointermove', (ev) => { if (ev.pointerType !== 'touch') aim(ev.clientX / innerWidth * 2 - 1, ev.clientY / innerHeight * 2 - 1); }, { passive: true });
    // iPhones ask permission for tilt, so they just get the idle shimmer
    if (matchMedia('(pointer: coarse)').matches && window.DeviceOrientationEvent && !DeviceOrientationEvent.requestPermission) {
      addEventListener('deviceorientation', (ev) => { if (ev.gamma != null) aim(ev.gamma / 35, (ev.beta - 45) / 35); }, { passive: true });
    }
    // off screen, they hold still
    new IntersectionObserver((es) => es.forEach((e) => grid.classList.toggle('still', !e.isIntersecting))).observe(grid);
  }

  // ---------- the fee calculator ----------
  const cin = $('au-calc-in'), cout = $('auCalcOut');
  const calc = () => {
    const raw = cin.value.replace(/[$,\s]/g, ''), v = Number(raw);
    if (!raw || !(v > 0)) { cout.textContent = 'Type what you think it will sell for.'; return; }
    const jb = Math.round(v * 10) / 100, eb = Math.round(v * 13.6 + 40) / 100, d = eb - jb;
    cout.textContent = `JB takes ${usd(jb, 1)}. eBay takes ${usd(eb, 1)}. ` + (jb >= v ? 'That one is too small to be worth selling here.' : `You walk away with ${usd(v - jb, 1)}` + (d >= .005 ? `, which is ${usd(d, 1)} more. Shipping is separate on both.` : d <= -.005 ? `, which is ${usd(-d, 1)} less, with Jason's check included. Shipping is separate on both.` : ', the same either way.'));
  };
  cin.addEventListener('input', calc);
  $('auCalc').addEventListener('submit', (ev) => ev.preventDefault());
  calc();

  // ---------- sell yours ----------
  const form = $('auForm'), files = $('au-files'), wall = $('auPhotos'), add = wall.querySelector('.au-add'), msg = $('auPhotoMsg');
  const MAX = 5;
  let shots = [];
  const count = () => { add.hidden = shots.length >= MAX; msg.textContent = shots.length ? `${shots.length} of ${MAX} photos added.` : 'The whole piece, the signature, the base and any damage help the most.'; };
  files.addEventListener('change', () => {
    const picked = [...files.files], ok = picked.filter((f) => f.type.startsWith('image/')), room = MAX - shots.length;
    files.value = '';
    ok.slice(0, room).forEach((f) => {
      const url = URL.createObjectURL(f), el = document.createElement('div');
      const shot = { f, url };
      el.className = 'au-shot';
      el.innerHTML = '<img alt=""><button type="button">&times;</button>';
      el.firstChild.src = url;
      el.firstChild.alt = f.name;
      el.lastChild.setAttribute('aria-label', 'Remove ' + f.name);
      el.lastChild.addEventListener('click', () => { URL.revokeObjectURL(url); shots = shots.filter((s) => s !== shot); el.remove(); count(); files.focus(); });
      shots.push(shot);
      add.before(el);
    });
    count();
    if (ok.length > room) msg.textContent = `Five photos is the limit, so we kept the first ${MAX}.`;
    else if (ok.length < picked.length) msg.textContent += ' Pictures only, so we skipped the rest.';
  });
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const err = form.querySelector('.reach-err'), ok = form.querySelector('.reach-thanks');
    ok.hidden = true;
    if (form.elements._honey.value) return;
    const fail = (el, m) => { err.textContent = m; el.focus(); };
    if (!$('au-piece').value.trim()) return fail($('au-piece'), 'Tell us what it is.');
    const yr = $('au-year').value.trim();
    if (yr && !(/^\d{4}$/.test(yr) && +yr >= 1991 && +yr <= new Date().getFullYear())) return fail($('au-year'), 'Jerome Baker started in 1991. Check the year, or leave it blank.');
    if (!shots.length) return fail(files, 'Add at least one photo.');
    if (!$('au-name').value.trim()) return fail($('au-name'), 'Add your name.');
    if (!$('au-email').value.trim() || !$('au-email').checkValidity()) return fail($('au-email'), 'Add an email so Jason can get back to you.');
    err.textContent = '';
    const v = (n) => String((form.elements[n] && form.elements[n].value) || '').trim();
    const btn = form.querySelector('button[type=submit]'), label = btn.textContent;
    const fields = {
      name: v('name'), email: v('email'), phone: v('phone'),
      sms_consent: $('au-sms').checked ? '1' : '',
      piece: v('piece'), era: v('era'), year: v('year'), source: v('source'),
      signed: (form.querySelector('[name=signed]:checked') || {}).value || '', marks: v('marks'), hope: v('hope'),
    };
    btn.disabled = true;
    btn.textContent = 'Sending\u2026';
    window.JBSend('consign', fields, shots.map((x) => x.f)).then((r) => {
      form.querySelectorAll('fieldset, .reach-row, label, .reach-go, .au-photos, #auPhotoMsg').forEach((x) => (x.hidden = true));
      if (r.ref) ok.textContent = `Got it. Your reference is ${r.ref}. Jason looks at the photos and emails you back.`;
      ok.hidden = false;
      ok.focus({ preventScroll: true });
    }).catch((why) => {
      btn.disabled = false;
      btn.textContent = label;
      err.textContent = typeof why === 'string' && why ? why : 'That did not go through. Try again, or email sales@jeromebakerny.com.';
    });
  });
})();
