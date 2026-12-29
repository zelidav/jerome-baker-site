/* auction/: the hero show, the lots, the bid box, the fee calculator and the "sell yours" form.
   PREVIEW: the pieces, names, descriptions and photos are real; the bids, clocks and bid history are samples, and
   nothing on this page talks to a server.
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

  // ---------- the lots (samples) ----------
  const H = 3600e3, now0 = Date.now();
  // REAL: id, name, size and description, copied 2026-12-29. Maui Originals (JBD-) come from the JB app's public
  // gallery, jbcustomer.cannacrypted.com/api/gallery. Studio pieces (SHP-) come from js/glass-data.js, which the site
  // builds from the jeromebaker.com store. Photos in assets/auction/ come from the same two places.
  // SAMPLE: bid, bids and left. Every sample bid sits under the piece's real price ($450 for each Maui Original;
  // $4,000, $1,500, $1,250 and $1,250 for the studio pieces, top to bottom).
  const MAUI = 'Hand p!pe made by Jason Harris in his Maui studio. Individually designed marbles, fumed and then encased in molten clear glass and folded to create areas of changing iridescence. 1 of 1. Ships from Maui.';
  const RIG = 'The "Stained Glass" rig by Jerome Baker is a beautiful piece of art that exemplifies the craftsmanship and creativity associated with the brand. Known for its intricate designs and vibrant colors, this rig typically features various glassblowing techniques that create an aesthetic reminiscent of stained glass windows found in churches and cathedrals. 14mm. Handmade in the USA.';
  const LOTS = [
    { n: 1, id: 'SHP-8819179192557', img: 'galaxy-gulp', shots: 3, dark: 1, name: 'Galaxy Gulp', f: 'studio', size: '12 in down, 14 in long', bid: 2900, bids: 17, left: 26.4 * H, txt: 'This triple chamber hand-made glass bubbler by Jason Harris features intricate designs and colors, highlighting his artistic skill and attention to detail. 12" down and 14" long. Handmade in the USA.' },
    { n: 2, id: 'JBD-10B276488F06', img: 'greta', shots: 3, dark: 0, name: 'Jason Harris Maui Original No. 3: Greta', f: 'maui', size: '', bid: 420, bids: 12, left: 3.2 * H, txt: MAUI },
    { n: 3, id: 'SHP-8948024606957', img: 'dusk-dreamer', shots: 3, dark: 1, name: 'Dusk Dreamer', f: 'studio', size: '18 in stem, 8 in bubbler', bid: 1150, bids: 14, left: 51 * H, txt: 'These hand crafted hammers hankers back to where it all started: Eugene, Oregon. This piece is done in the unique style of calumet you would see at the old Phish and Grateful Dead shows in the early nineties, as glass calumets were starting to take the world by Pacific Northwest storm. Handmade by Jason Harris himself. 18" stem, 8" bubbler. Handmade in the USA.' },
    { n: 4, id: 'JBD-77B4553719F8', img: 'charlie', shots: 2, dark: 0, name: 'Jason Harris Maui Original No. 6: Charlie', f: 'maui', size: '', bid: 340, bids: 9, left: .61 * H, txt: MAUI },
    { n: 5, id: 'SHP-8320563609837', img: 'mystique-mirage', shots: 3, dark: 1, name: 'Mystique Mirage', f: 'studio', size: '14mm', bid: 925, bids: 11, left: 74 * H, txt: RIG },
    { n: 6, id: 'JBD-C4A961A67688', img: 'maui-1', shots: 2, dark: 0, name: 'Jason Harris Maui Original No. 1', f: 'maui', size: '', bid: 380, bids: 10, left: 98 * H, txt: 'Amber ring, opal moon and a dichro stripe that flips color as you turn it. ' + MAUI },
    { n: 7, id: 'SHP-8948012941549', img: 'iridium-illusion', shots: 3, dark: 1, name: 'Iridium Illusion', f: 'studio', size: '14mm', bid: 850, bids: 8, left: 8.7 * H, txt: RIG },
    { n: 8, id: 'JBD-01EE914FDD98', img: 'little-lilly', shots: 2, dark: 0, name: 'Jason Harris Maui Original No. 5: Little Lilly', f: 'maui', size: '', bid: 310, bids: 6, left: 30 * H, txt: MAUI },
  ];
  const MATS = ['#7F8FE6', '#FFF100', '#F47A8E', '#5FD9BF'];
  const HANDLES = ['bidder 12', 'bidder 91', 'bidder 03', 'bidder 51'];
  LOTS.forEach((l, i) => { l.end = now0 + l.left; l.mat = MATS[(i + (i >> 2)) % 4]; l.no = String(l.n).padStart(3, '0'); });
  // PLACEHOLDER bid steps, until David sets them
  const step = (b) => (b < 500 ? 10 : b < 1000 ? 25 : b < 2500 ? 50 : b < 5000 ? 100 : 250);
  const least = (l) => l.bid + step(l.bid);
  const left = (l) => {
    const s = Math.max(0, Math.ceil((l.end - Date.now()) / 1000)), p = (n) => String(n).padStart(2, '0');
    const d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60;
    return !s ? 'Closed' : d ? `${d}d ${h}h ${p(m)}m` : h ? `${h}h ${p(m)}m ${p(s % 60)}s` : `${m}m ${p(s % 60)}s`;
  };
  const tag = (l) => `<span class="au-era${l.f === 'maui' ? ' rare' : ''}">${l.f === 'maui' ? 'Maui Original, 1 of 1' : 'Studio piece'}</span>`;
  const pic = (l, k, t) => `${base}assets/auction/${l.img}-${k}${t ? '_t' : ''}.webp`;
  // the holo sticker: foil under the printed art, a glare over it (css/auction.css moves both)
  const SEAL = `<span class="au-seal" aria-hidden="true"><i class="foil"></i><img src="${base}assets/auction/seal-art.webp" alt="" width="560" height="560"><i class="glare"></i></span>`;
  // Bidding is not open yet: no bids, clocks or history are shown, and the button takes a notify signup.
  const OPEN = false;
  const nums = (l) => !OPEN ? '<dl class="au-nums"><dt>Bidding</dt><dd>Opens soon</dd></dl>' : `<dl class="au-nums"><dt>Current bid</dt><dd>${usd(l.bid)}</dd><dt>Time left</dt><dd class="au-time" data-t="${l.n}">${left(l)}</dd></dl>`;
  const grid = $('auGrid');
  grid.innerHTML = LOTS.map((l) => `<article class="au-item" data-f="${l.f}" style="--mat:${l.mat}">
<button class="au-pic" type="button" data-open="${l.n}" aria-label="Look closer at ${l.name}"><img class="au-photo" src="${pic(l, 1, 1)}" alt="" width="640" height="640" loading="lazy">${SEAL}</button>
<span class="au-sample">${OPEN ? `LOT ${l.no}` : 'COMING UP'}</span>
<div class="au-info">${tag(l)}<h3>${l.name}</h3>${nums(l)}<span class="au-split">Pay over time with Sezzle</span><button class="au-bidbtn" type="button" data-open="${l.n}" data-bid data-b="${l.n}">${OPEN ? `Bid ${usd(least(l))}` : 'Tell me when it opens'}</button></div></article>`).join('');

  const tick = () => {
    if (!OPEN || document.hidden) return;
    document.querySelectorAll('.au-time[data-t]').forEach((el) => {
      const l = LOTS[el.dataset.t - 1], t = left(l);
      if (el.textContent !== t) el.textContent = t;
      el.classList.toggle('hot', l.end - Date.now() < H);
    });
    LOTS.forEach((l) => {
      if (l.end > Date.now() || l.shut) return;
      l.shut = true;
      const b = grid.querySelector(`[data-b="${l.n}"]`);
      b.disabled = true; b.textContent = 'Bidding closed';
      if (cur === l) paintBid('closed');
    });
  };
  document.querySelectorAll('.au-filter button').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('.au-filter button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    grid.querySelectorAll('.au-item').forEach((c) => { c.hidden = b.dataset.f !== 'all' && c.dataset.f !== b.dataset.f; });
  }));

  // ---------- one lot, and the bid ----------
  const dlg = $('auDlg');
  let cur = null;
  const paintBid = (mode, amount) => {
    const box = dlg.querySelector('.au-bid'), l = cur, min = least(l), st = step(l.bid);
    if (!OPEN) {
      box.innerHTML = `<form novalidate><label for="au-note-e">Bidding isn't open yet. Leave your email and we'll tell you when the first sale opens.</label><div class="row"><input id="au-note-e" type="email" autocomplete="email" maxlength="160" placeholder="you@example.com" aria-describedby="au-amt-err"><button class="au-bidbtn" type="submit">Tell me</button></div>
<label class="au-tick"><input type="checkbox" id="au-note-21"><span>I'm 21 or older.</span></label><p class="au-err" id="au-amt-err" role="alert"></p></form>`;
      const e = box.querySelector('#au-note-e'), ok21 = box.querySelector('#au-note-21'), er = box.querySelector('.au-err'), bt = box.querySelector('button');
      box.querySelector('form').addEventListener('submit', (ev) => {
        ev.preventDefault();
        if (!e.value.trim() || !e.checkValidity()) { er.textContent = 'Add your email.'; e.focus(); return; }
        if (!ok21.checked) { er.textContent = 'You have to be 21 or older.'; ok21.focus(); return; }
        er.textContent = ''; bt.disabled = true;
        fetch('https://jbcustomer.cannacrypted.com/api/leads', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ lead_type: 'b2c', email: e.value.trim(), age_21: true, interests: ['auction', l.name.slice(0, 58)], source_page: location.origin + location.pathname }) })
          .then((r) => r.json().catch(() => ({})).then((j) => (r.ok && j.ok ? j : Promise.reject(j.error || r.status))))
          .then(() => { box.innerHTML = '<div class="au-step" tabindex="-1" role="status"><p><b class="n">You\'re on the list.</b></p><p>We\'ll email you when bidding opens.</p></div>'; box.firstChild.focus(); })
          .catch((why) => { bt.disabled = false; er.textContent = typeof why === 'string' && why ? why : 'That did not go through. Try again.'; });
      });
      return;
    }
    if (mode === 'closed') { box.innerHTML = '<div class="au-step"><p>Bidding on this sample lot has closed.</p></div>'; return; }
    if (mode === 'review') {
      box.innerHTML = `<div class="au-step" tabindex="-1"><p>Your bid on lot ${l.no}<b class="n">${usd(amount)}</b></p><p>Check the number. On the real page, a bid you confirm is a bid you're good for.</p><div class="row"><button class="au-bidbtn" type="button" data-act="yes">Confirm bid</button><button class="au-plain" type="button" data-act="back">Change it</button></div></div>`;
      box.querySelector('[data-act="yes"]').addEventListener('click', () => (l.shut ? paintBid('closed') : paintBid('done', amount)));
      box.querySelector('[data-act="back"]').addEventListener('click', () => { paintBid('form', amount); box.querySelector('input').focus(); });
      box.firstChild.focus();
      return;
    }
    if (mode === 'done') {
      box.innerHTML = `<div class="au-step" tabindex="-1" role="status"><p><b class="n">Preview only.</b></p><p>No bid was placed. This is where you'd see that you're the high bidder at ${usd(amount)}.</p><div class="row"><button class="au-plain" type="button">Back to the lots</button></div></div>`;
      box.querySelector('button').addEventListener('click', () => dlg.close());
      box.firstChild.focus();
      return;
    }
    box.innerHTML = `<form novalidate><label for="au-amt">Your bid, ${usd(min)} or more</label><div class="row"><span class="au-money"><span aria-hidden="true">$</span><input id="au-amt" inputmode="numeric" autocomplete="off" maxlength="9" aria-describedby="au-amt-err" value="${(amount || min).toLocaleString('en-US')}"></span><button class="au-bidbtn" type="submit">Review bid</button></div>
<div class="au-quick" role="group" aria-label="Quick amounts">${[0, 1, 2].map((k) => `<button type="button" data-v="${min + st * k}">${usd(min + st * k)}</button>`).join('')}</div><p class="au-err" id="au-amt-err" role="alert"></p></form>`;
    const inp = box.querySelector('input'), err = box.querySelector('.au-err');
    box.querySelectorAll('[data-v]').forEach((b) => b.addEventListener('click', () => { inp.value = (+b.dataset.v).toLocaleString('en-US'); err.textContent = ''; }));
    box.querySelector('form').addEventListener('submit', (ev) => {
      ev.preventDefault();
      const raw = inp.value.replace(/[$,\s]/g, ''), v = Number(raw);
      const bad = !/^\d+$/.test(raw) ? 'Enter a whole dollar amount.' : v < min ? `The next bid is ${usd(min)} or more.` : '';
      err.textContent = bad;
      inp.toggleAttribute('aria-invalid', !!bad);
      if (bad) { inp.focus(); return; }
      paintBid('review', v);
    });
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
      if (d) { ev.preventDefault(); go(at + d); }
    });
  };
  const open = (l, toBid) => {
    cur = l;
    let b = l.bid;
    const ks = Array.from({ length: l.shots }, (_, i) => i + 1);
    const ago = ['12 min ago', '1 hr ago', '3 hrs ago', 'Yesterday'];
    const hist = ago.map((t, i) => { const row = `<tr><td>${HANDLES[(i + l.n) % 4]}</td><td>${usd(b)}</td><td>${t}</td></tr>`; b -= step(b) * (i + 1); return row; }).join('');
    dlg.style.setProperty('--mat', l.mat);
    dlg.innerHTML = `<button class="au-x" type="button" aria-label="Close">&times;</button><div class="au-dgrid">
<div class="au-dpic"><span class="au-sample">${OPEN ? `LOT ${l.no}` : 'COMING UP'}</span><div class="au-gal"><div class="au-track${l.dark ? ' dark' : ''}" tabindex="0" role="group" aria-label="Photos of ${l.name}. Use the arrow keys.">${ks.map((k) => `<img src="${pic(l, k)}" alt="${l.name}, photo ${k} of ${l.shots}" width="1200" height="1200" draggable="false">`).join('')}</div>
<div class="au-thumbs">${ks.map((k) => `<button type="button" data-k="${k - 1}" aria-label="Photo ${k}" aria-pressed="${k === 1}"><img src="${pic(l, k, 1)}" alt="" width="640" height="640"></button>`).join('')}</div></div></div>
<div class="au-dbody">${tag(l)}<h2 id="auDlgName">${l.name}</h2><p>${l.txt}</p>${nums(l)}<div class="au-bid"></div><p class="au-pay"><b>Win now. Pay over time.</b> Choose Sezzle at checkout. Subject to Sezzle approval. Insured shipping is at cost.</p>
<div class="au-valid"><div class="au-hs">${SEAL}</div><div><h3>Validated by Jason</h3><p>Every lot gets this sticker once Jason says it's real.</p></div></div>
<h3>The piece</h3><dl class="au-prov"><div><dt>Maker</dt><dd>${/Jason Harris/.test(l.name + l.txt) ? 'Jason Harris' : 'Jerome Baker'}</dd></div>${l.size ? `<div><dt>Size</dt><dd>${l.size}</dd></div>` : ''}${l.id.startsWith('JBD') ? `<div><dt>JB registry</dt><dd>${l.id}</dd></div>` : ''}<div><dt>Certificate</dt><dd>Goes with the piece</dd></div></dl>${OPEN ? `<h3>${l.bids} bids so far</h3><table class="au-hist"><tbody>${hist}</tbody></table>` : ''}</div></div>`;
    paintBid(l.shut ? 'closed' : 'form');
    gallery();
    dlg.querySelector('.au-x').addEventListener('click', () => dlg.close());
    document.documentElement.style.overflow = 'hidden';
    dlg.showModal();
    dlg.scrollTop = 0;
    const inp = dlg.querySelector('#au-amt');
    // a phone would throw its keyboard over the lot, so only a mouse user lands in the box
    if (toBid && inp && matchMedia('(pointer: fine)').matches) { inp.focus(); inp.select(); }
    tick();
  };
  dlg.addEventListener('close', () => { document.documentElement.style.overflow = ''; cur = null; });
  dlg.addEventListener('mousedown', (ev) => { if (ev.target === dlg) { const r = dlg.getBoundingClientRect(); if (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom) dlg.close(); } });
  grid.addEventListener('click', (ev) => { const b = ev.target.closest('[data-open]'); if (b) open(LOTS[b.dataset.open - 1], 'bid' in b.dataset); });
  tick();
  setInterval(tick, 1000);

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
    const jb = Math.round(v * 10 + 1000) / 100, eb = Math.round(v * 13.6 + 40) / 100, d = eb - jb;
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
