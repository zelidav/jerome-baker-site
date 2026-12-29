/* fix/: the hero show and the repair form.
   The show: a piece teeters on a table, somebody from the crew goes for the save, it breaks anyway, they cry, and the
   sign slams in beside the wreck. Four scenes with four different characters take turns; the sign stays up from the
   first one on, so "Start a repair" is always there to tap. Tapping it brings Torch in to weld the piece, then goes to
   the form. Sound only on "Watch another", since a tap is the only time a page may make noise. The show stops while it
   is off screen or the tab is hidden, and has a pause button. Reduced motion gets a finished picture and no show.
   Scene units are hundredths of the scene width (cqw), measured from the bottom left corner. */
(() => {
  const stage = document.getElementById('fxStage');
  if (!stage) return;
  const base = document.documentElement.dataset.base || '';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scene = document.getElementById('fxScene');
  const again = document.getElementById('fxAgain');
  const pauseBtn = document.getElementById('fxPause');
  const ANIM = (who, p) => `${base}assets/anim/${who}/${p}.webp`;
  const TOP = 24; // table height

  // ---------- the cast ----------
  // poses: [image, height, width / height]. cry: the pose they end on and where its eyes are (x, y from the top left, 0 to 1).
  // wreck: where the base ends up and which way the top rolls (1 right, -1 left).
  const poses = (who, h, list) => Object.fromEntries(Object.entries(list).map(([p, [s, ar]]) => [p, [ANIM(who, p), h * s, ar]]));
  const SCENES = [
    { // Lunar Larry, retired astronaut: sees it late, dives, lands on his face
      glass: 'JBD-30A28BA0570D', ar: .305, gc: '#23c21c', table: '#05B48F',
      poses: poses('chimp', 50, { walk1: [.97, .74], walk2: [.97, .76], walk3: [.99, .56], reach: [.84, .844], dizzy: [.86, .942], lean: [.92, .615], stroke1: [1, .602] }), cheer: 'stroke1',
      cry: { p: 'lean', x: 27, eyes: [.71, .8, .2] }, wreck: [90, -1],
      line: "Turns out gravity isn't a suggestion.",
      async play(s) {
        s.teeter(1750, 1);
        await s.wait(420);
        s.word('UH OH...', 6, 50, 'white', .8);
        await s.wait(230);
        await s.run(14, 900);
        s.pose('reach');
        s.move(s.actor, { x: 60, y: 9, r: 24 }, 480, 'cubic-bezier(.2,.6,.5,1)');
        await s.wait(120);
        await s.fall([[77, TOP + 3, 40, .35], [91, 5, 96, 1]], 470);
        s.crash('CRASH!', 40, 58);
        await s.move(s.actor, { x: 68, y: -1, r: 38 }, 200, 'ease-in');
        await s.wait(260);
        s.pose('dizzy');
        s.move(s.actor, { x: 27, y: 0, r: 0 }, 520, 'ease-out', 16);
        await s.wait(1000);
      },
    },
    { // Lil' Lucky, sales: his own elbow does it, mid pitch
      glass: 'JBD-595E91DF67DE', ar: .38, gc: '#a04be0', table: '#FFF100',
      poses: poses('devil', 52, { walk1: [.97, .667], walk2: [.97, .594], walk3: [.99, .49], stroke1: [1, .527], stroke2: [1, .485], reach: [.9, .8], lean: [.92, .596], carry: [1.04, .788] }),
      cry: { p: 'lean', x: 18, eyes: [.71, .79, .16] }, wreck: [47, 1],
      line: 'Do NOT say the word refund.',
      async play(s) {
        await s.run(36, 800);
        s.pose('stroke2');
        s.say('Solid as a rock. Watch.', 36, 55);
        await s.wait(950);
        s.pose('stroke1');
        s.move(s.actor, { x: 47, y: 0, r: 7 }, 130, 'ease-in');
        await s.wait(110);
        s.word('BONK!', 30, 57, 'white', .7);
        s.hush();
        s.teeter(900, 1.5);
        await s.wait(260);
        s.pose('reach');
        s.move(s.actor, { x: 30, y: 0, r: -4 }, 420, 'ease-out');
        await s.wait(560);
        s.move(s.actor, { x: 36, y: 0, r: 8 }, 260, 'ease-out');
        await s.fall([[55, TOP + 4, -50, .4], [51, 5, -92, 1]], 470);
        s.crash('SMASH!', 38, 58);
        await s.wait(330);
        await s.move(s.actor, { x: 18, y: 0, r: 0 }, 360, 'ease-out', 6);
        await s.wait(250);
      },
    },
    { // Big Stitch, soft-hearted: he actually catches it. For a second.
      glass: 'JBD-02DD40FC029D', ar: .285, gc: '#9fe6ff', table: '#fff',
      poses: poses('gorilla', 48, { walk1: [.97, .71], walk2: [.97, .762], walk3: [.99, .502], carry: [1.04, .727], lean: [.94, .671] }),
      cry: { p: 'lean', x: 22, eyes: [.8, .89, .17] }, wreck: [57, 1],
      line: 'Respectfully. I had it.',
      async play(s) {
        s.teeter(1250, 1.1);
        await s.wait(180);
        await s.run(33, 950);
        s.pose('carry');
        s.move(s.actor, { x: 35, y: 0, r: 0 }, 200, 'ease-out');
        await s.fall([[62, TOP + 21, -40, .5], [55, 48, -90, 1]], 430);
        s.word('GOT IT!', 24, 59, 'teal', .66);
        s.move(s.actor, { x: 35, y: 0, r: -3 }, 130, 'ease-out');
        await s.wait(720);
        s.move(s.actor, { x: 36, y: 0, r: 4 }, 330, 'ease-in-out');
        await s.move(s.piece, { x: 58, y: 49, r: -78 }, 330, 'ease-in-out');
        s.move(s.actor, { x: 33, y: 0, r: -5 }, 330, 'ease-in-out');
        await s.move(s.piece, { x: 62, y: 46, r: -100 }, 260, 'ease-in-out');
        await s.fall([[66, 30, -112, .4], [64, 5, -92, 1]], 430);
        s.crash('NOOO!', 36, 58);
        await s.wait(420);
        s.pose('lean');
        await s.move(s.actor, { x: 22, y: 0, r: 0 }, 420, 'ease-out');
        await s.wait(150);
      },
    },
    { // Sticky Ricky: dinner is coming through, and the table is in the way
      glass: 'JBD-7F9BF1B7B45F', ar: .388, gc: '#ff7a1a', table: '#2A3B8E',
      poses: { still: [`${base}assets/crew/bear.webp`, 52, .715] },
      cry: { p: 'still', x: 23, eyes: [.45, .55, .22] }, wreck: [91, -1],
      line: "I'm not hungry anymore.",
      async play(s) {
        s.say('Hot plate. Coming thr...', 8, 56);
        await s.waddle(32, 1150);
        s.word('BUMP!', 32, 58, 'white', .7);
        s.hush();
        s.move(s.table, { x: 2, y: 0, r: 5 }, 110, 'ease-out');
        s.move(s.actor, { x: 27, y: 0, r: -7 }, 200, 'ease-out');
        s.teeter(900, 1.5);
        await s.wait(340);
        s.move(s.table, { x: 2, y: 0, r: 0 }, 260, 'ease-in');
        await s.wait(400);
        s.move(s.actor, { x: 38, y: 0, r: 17 }, 420, 'cubic-bezier(.2,.8,.4,1)');
        await s.wait(120);
        await s.fall([[77, TOP + 3, 40, .35], [92, 5, 96, 1]], 470);
        s.crash('CRACK!', 40, 58);
        await s.wait(420);
        await s.move(s.actor, { x: 23, y: 0, r: 0 }, 420, 'ease-out');
        await s.wait(150);
      },
    },
  ];

  // ---------- the clock: every move and every wait is a Web Animation, so pausing the show is pausing them all ----------
  let run = 0, live = new Set(), held = false, S = null, idx = -1, loud = false;
  const pin = document.createElement('i');
  pin.style.cssText = 'position:absolute;width:0;height:0';
  stage.append(pin);
  const go = (el, frames, opt) => {
    const a = el.animate(frames, { fill: 'forwards', ...opt });
    live.add(a);
    const done = a.finished.then(() => { live.delete(a); });
    done.catch(() => {}); // a cancelled scene just stops
    if (held) a.pause();
    return done;
  };
  const wait = (ms) => go(pin, [{ opacity: 1 }, { opacity: 1 }], { duration: ms, fill: 'none' });
  const stop = () => { run++; live.forEach((a) => a.cancel()); live.clear(); };
  let seen = false, parked = false;
  const hold = () => {
    const h = !seen || document.hidden || parked;
    if (h === held) return;
    held = h;
    stage.getAnimations({ subtree: true }).forEach((a) => { if (h && a.playState === 'running') a.pause(); else if (!h && a.playState === 'paused') a.play(); });
  };

  let hit = null;
  const sound = () => {
    try { hit = hit || new Audio(base + 'assets/sfx/punch.mp3'); hit.currentTime = 0; hit.volume = .7; hit.play().catch(() => {}); } catch (e) { /* no sound, no problem */ }
  };
  const shake = () => { stage.classList.remove('shake'); void stage.offsetWidth; stage.classList.add('shake'); };
  stage.addEventListener('animationend', (e) => { if (e.target === stage) stage.classList.remove('shake'); });

  const files = (c) => [`${base}assets/glass/${c.glass}.webp`, ...Object.values(c.poses).map((p) => p[0])];
  const kept = [];
  // a slow picture never holds the show up for more than a couple of seconds
  const preload = (c) => Promise.race([
    Promise.all(files(c).map((src) => { const i = new Image(); i.src = src; kept.push(i); return i.decode().catch(() => {}); })),
    new Promise((ok) => setTimeout(ok, 2500)),
  ]);

  // ---------- one scene ----------
  const make = (tag, cls, css, into) => { const e = document.createElement(tag); e.className = cls; if (css) e.style.cssText = css; into.append(e); return e; };
  const tf = ({ x, y, r }) => `translate(${x}cqw,${-y}cqw) rotate(${r}deg)`;

  class Scene {
    constructor(c) {
      this.c = c;
      scene.replaceChildren();
      this.set = make('div', 'fx-set', `--tc:${c.table};--gc:${c.gc}`, scene);
      make('i', 'fx-dots', 'left:54cqw;width:36cqw', this.set);
      this.table = make('div', 'fx-table', '', this.set);
      this.table.innerHTML = '<i></i><i></i><u></u><b></b>';
      this.flash = make('i', 'fx-flash', '', this.set);
      this.piece = make('div', 'fx-piece', `--ar:${c.ar}`, this.set);
      const src = `${base}assets/glass/${c.glass}.webp`;
      this.bot = make('img', 'fx-bot', '', this.piece); this.top = make('img', 'fx-top', '', this.piece);
      this.bot.alt = this.top.alt = ''; this.bot.src = this.top.src = src;
      this.seam = make('i', 'fx-seam', '', this.piece);
      this.actor = this.cast(c.poses);
      this.put(this.table, { x: 0, y: 0, r: 0 });
      this.put(this.piece, { x: 69, y: TOP - .6, r: 0 });
      this.put(this.actor, { x: -75, y: 0, r: 0 });
      this.pose(Object.keys(c.poses)[0]);
    }
    cast(list) {
      const a = make('div', 'fx-act', '', this.set), inner = make('div', 'fx-pose', '', a);
      a.poses = {};
      for (const [k, [src, h, ar]] of Object.entries(list)) {
        const i = make('img', '', `height:${h}cqw;margin-left:${-h * ar / 2}cqw`, inner);
        i.alt = ''; i.src = src; a.poses[k] = i;
      }
      return a;
    }
    wait(ms) { return wait(ms); }
    put(el, at) { el.at = at; el.style.transform = tf(at); }
    pose(p, a = this.actor) { for (const k in a.poses) a.poses[k].classList.toggle('on', k === p); }
    // glide from where it is to `to`; `up` adds a hop in the middle
    move(el, to, ms, easing = 'ease-out', up = 0) {
      const from = el.at, f = [{ transform: tf(from), easing }];
      if (up) { f[0].easing = 'ease-out'; f.push({ transform: tf({ x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 + up, r: (from.r + to.r) / 2 }), easing: 'ease-in' }); }
      f.push({ transform: tf(to) });
      el.at = to;
      return go(el, f, { duration: ms });
    }
    async run(x, ms) {
      const cyc = ['walk1', 'walk3', 'walk2', 'walk3'], n = Math.round(ms / 85);
      this.move(this.actor, { x, y: 0, r: 5 }, ms, 'linear');
      for (let i = 0; i < n; i++) { this.pose(cyc[i % 4]); await wait(ms / n); }
    }
    async waddle(x, ms) {
      const a = this.actor.at, n = 6, f = [];
      for (let i = 0; i <= n; i++) f.push({ transform: tf({ x: a.x + (x - a.x) * i / n, y: i % 2 ? 2 : 0, r: i === n ? 0 : i % 2 ? 5 : -4 }) });
      this.actor.at = { x, y: 0, r: 0 };
      await go(this.actor, f, { duration: ms, easing: 'linear' });
    }
    // rock on the base, a little further each time
    teeter(ms, k) {
      const a = this.piece.at, r = [0, -4, 5, -7, 9, -10, 12].map((v) => v * k);
      return go(this.piece, r.map((v) => ({ transform: tf({ x: a.x + v * .12, y: a.y + Math.abs(v) * .05, r: v }), easing: 'ease-in-out' })), { duration: ms });
    }
    fall(steps, ms) {
      const f = [{ transform: getComputedStyle(this.piece).transform, easing: 'ease-in' }];
      for (const [x, y, r, offset] of steps) { f.push({ transform: tf({ x, y, r }), offset, easing: 'ease-in' }); this.piece.at = { x, y, r }; }
      return go(this.piece, f, { duration: ms });
    }
    word(text, x, y, tone = '', size = 1, ms = 1100) {
      const w = make('p', `fx-word jb-ol ${tone}`, `left:${x}cqw;bottom:${y}cqw;--ws:${size}`, this.set);
      w.textContent = text;
      const t = (o, s) => ({ opacity: o, transform: `scale(${s}) rotate(-8deg)` });
      go(w, [{ ...t(0, .2), offset: 0 }, { ...t(1, 1.18), offset: .12 }, { ...t(1, 1), offset: .2 }, { ...t(1, 1), offset: .82 }, { ...t(0, 1.1), offset: 1 }], { duration: ms });
      return w;
    }
    say(text, x, y) {
      this.hush();
      const b = this.bubble = make('p', 'fx-say jb-ol', `left:${x}cqw;bottom:${y}cqw`, this.set);
      b.textContent = text;
      void b.offsetWidth;
      b.classList.add('on');
    }
    hush() { if (this.bubble) { this.bubble.remove(); this.bubble = null; } }
    // where the two halves lie once it is on the floor. The top is on its side next to the base.
    halves() {
      const d = this.c.wreck[1];
      return [`translate(${d * -1}cqw,-.4cqw) rotate(${d * -13}deg)`, `translate(${d * 15}cqw,27.6cqw) rotate(${d * 82}deg)`];
    }
    shards(x, lie) {
      [[-26, 3], [-15, 1], [11, 1.6], [6, 4]].forEach(([dx, w], i) => {
        if (x + dx > 97) dx = -34;
        const s = make('i', 'fx-shard lie', `left:${x + dx}cqw;bottom:${-w}cqw;rotate:${i * 77}deg`, this.set);
        if (!lie) go(s, [{ opacity: 0, transform: `translate(${-dx}cqw,-10cqw)` }, { opacity: 1, transform: `translate(${-dx / 2}cqw,-22cqw) rotate(200deg)` }, { opacity: 1, transform: 'none' }], { duration: 520 });
      });
    }
    smash() {
      const [b, t] = this.halves();
      this.put(this.piece, { x: this.c.wreck[0], y: 0, r: 0 });
      this.bot.style.transform = b; this.top.style.transform = t;
      this.broken = true;
    }
    crash(text, wx, wy) {
      const [x, d] = this.c.wreck, [b, t] = this.halves();
      // the whole piece is lying at the crash spot; swap it for two halves that bounce apart
      this.piece.getAnimations().forEach((a) => { live.delete(a); a.finished.catch(() => {}); a.cancel(); });
      this.smash();
      go(this.bot, [{ transform: `translate(0,0) rotate(${d * 80}deg)` }, { transform: `translate(0,-9cqw) rotate(${d * 20}deg)`, easing: 'ease-in' }, { transform: b }], { duration: 420, easing: 'ease-out' });
      go(this.top, [{ transform: `translate(${d * 4}cqw,27cqw) rotate(${d * 88}deg)` }, { transform: `translate(${d * 11}cqw,8cqw) rotate(${d * 230}deg)`, easing: 'ease-in' }, { transform: t.replace(/rotate\([^)]*\)/, `rotate(${d * 442}deg)`) }], { duration: 560, easing: 'ease-out' });
      this.flash.style.left = x + 'cqw'; this.flash.style.bottom = '12cqw';
      go(this.flash, [{ opacity: 1, transform: 'scale(.3)' }, { opacity: 1, transform: 'scale(1.25) rotate(14deg)', offset: .4 }, { opacity: 0, transform: 'scale(1.5) rotate(20deg)' }], { duration: 420 });
      for (let i = 0; i < 9; i++) {
        const s = make('i', 'fx-shard', `left:${x}cqw;bottom:8cqw`, this.set), a = Math.PI * (i + .5) / 9;
        go(s, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translate(${Math.cos(a) * 34}cqw,${-Math.sin(a) * 40}cqw) rotate(${(i - 4) * 110}deg) scale(.6)` }], { duration: 800, easing: 'cubic-bezier(.2,.7,.4,1)' });
      }
      this.shards(x);
      this.word(text, wx, wy, '', .92, 1200);
      if (loud) sound();
      shake();
    }
    cry() {
      const { p, x, eyes } = this.c.cry, [, h, ar] = this.c.poses[p], inner = this.actor.firstChild;
      this.put(this.actor, { x, y: 0, r: 0 });
      this.actor.getAnimations().forEach((a) => { live.delete(a); a.cancel(); });
      this.pose(p);
      make('i', 'fx-puddle', '', this.actor);
      const dy = h * (1 - eyes[2]) - 2;
      for (let i = 0; i < 6; i++) {
        const right = i % 2, ex = (eyes[right] - .5) * h * ar;
        make('i', 'fx-tear', `left:${ex}cqw;top:${48 - h * (1 - eyes[2])}cqw;--dx:${(right ? 1 : -1) * (3 + (i >> 1) * 4)}cqw;--dy:${dy}cqw;--d:${(i * .16).toFixed(2)}s;--p:${.15 + i * .13}`, inner);
      }
      void this.actor.offsetWidth;
      this.actor.classList.add('sob');
      this.say(this.c.line, Math.max(1, x - 10), h + 3);
    }
    calm() { this.actor.classList.remove('sob'); this.actor.querySelectorAll('.fx-tear').forEach((t) => t.remove()); }
  }

  // ---------- the show ----------
  const sign = () => {
    if (stage.classList.contains('signed')) return;
    stage.classList.add('signed');
    shake();
  };
  const show = async (tapped) => {
    stop();
    const id = run;
    loud = tapped;
    try {
      for (;;) {
        idx = (idx + 1) % SCENES.length;
        const c = SCENES[idx];
        await preload(c);
        if (id !== run) return;
        if (S && !loud) await go(S.set, [{ opacity: 1 }, { opacity: 0 }], { duration: 260 });
        if (id !== run) return;
        S = new Scene(c);
        stage.dataset.s = 'play';
        if (reduce) { still(); return; }
        // the next piece gets set down on the table
        const a = S.piece.at;
        go(S.set, [{ opacity: 0 }, { opacity: 1 }], { duration: 180 });
        await go(S.piece, [{ transform: tf({ ...a, y: a.y + 14 }), easing: 'ease-in' }, { transform: tf(a), offset: .6, easing: 'ease-out' }, { transform: tf({ ...a, y: a.y + 2 }), offset: .8, easing: 'ease-in' }, { transform: tf(a) }], { duration: 420 });
        await c.play(S);
        S.cry();
        stage.dataset.s = 'cry';
        loud = false;
        await wait(stage.classList.contains('signed') ? 300 : 900);
        sign();
        preload(SCENES[(idx + 1) % SCENES.length]);
        await wait(5200);
      }
    } catch (e) { if (e.name !== 'AbortError') throw e; }
  };
  const still = () => { S.smash(); S.shards(S.c.wreck[0], true); S.cry(); stage.dataset.s = 'cry'; sign(); };

  // Torch welds whatever is broken. If the piece is still in the air, it goes straight to the wreck first.
  const TORCH = [`${base}assets/anim/lion/hit.webp`, 46, .819];
  const weld = async () => {
    stop();
    const id = run;
    if (!S) S = new Scene(SCENES[idx = 0]);
    S.set.style.opacity = 1;
    if (!S.broken) { S = new Scene(S.c); S.smash(); S.shards(S.c.wreck[0], true); }
    if (!S.actor.classList.contains('sob')) S.cry();
    stage.dataset.s = 'fixed';
    try {
      const s = S, x = 62;
      s.hush();
      s.calm();
      s.set.querySelectorAll('.fx-shard').forEach((e) => { e.style.opacity = 0; });
      const torch = s.cast({ hit: TORCH });
      torch.style.zIndex = 5;
      s.put(torch, { x: -40, y: 0, r: 0 });
      s.pose('hit', torch);
      const up = s.c.cheer || (s.c.poses.carry ? 'carry' : s.c.cry.p), far = 9;
      if (reduce) {
        s.put(torch, { x: 38, y: 0, r: 0 }); s.put(s.piece, { x, y: 0, r: 0 }); s.put(s.actor, { x: far, y: 0, r: 0 });
        s.bot.style.transform = s.top.style.transform = 'none'; s.pose(up);
      } else {
        s.move(s.actor, { x: far, y: 0, r: 0 }, 300, 'ease-out', 5);
        s.move(torch, { x: 38, y: 0, r: 0 }, 380, 'cubic-bezier(.2,1.3,.4,1)');
        s.move(s.piece, { x, y: 0, r: 0 }, 420, 'ease-in-out', 8);
        const [b, t] = s.halves();
        go(s.bot, [{ transform: b }, { transform: 'none' }], { duration: 420, easing: 'ease-in-out' });
        go(s.top, [{ transform: t }, { transform: 'translate(0,-5cqw) rotate(0deg)' }], { duration: 420, easing: 'ease-in-out' });
        await wait(430);
        go(s.top, [{ transform: 'translate(0,-5cqw)' }, { transform: 'none' }], { duration: 130, easing: 'ease-in' });
        await wait(120);
        go(s.seam, [{ opacity: 0, transform: 'scale(.2,1)' }, { opacity: 1, transform: 'scale(1.2,1.8)', offset: .2 }, { opacity: 1, transform: 'scale(1,1)', offset: .7 }, { opacity: 0, transform: 'scale(1,.4)' }], { duration: 1100 });
        for (let i = 0; i < 8; i++) {
          const k = make('i', 'fx-shard', `left:${x}cqw;bottom:21cqw;scale:.45;background:#FFF100`, s.set), a = Math.PI * 2 * i / 8;
          go(k, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translate(${Math.cos(a) * 40}cqw,${Math.sin(a) * 34 + 14}cqw)` }], { duration: 650, delay: 80 * (i % 4), easing: 'ease-out' });
        }
        await wait(260);
        s.pose(up);
        s.move(s.actor, { x: far, y: .01, r: 0 }, 420, 'ease-out', 7);
      }
      const w = s.word('FIXED.', 47, 55, 'teal', .9, 2200);
      if (reduce) { w.style.opacity = 1; live.forEach((a) => a.cancel()); }
      if (id !== run) return;
      s.say('Torch. You legend.', 1, 54);
      if (reduce) return;
      await wait(9000); // mostly spent off screen, where the clock is stopped
      if (id === run) show(false);
    } catch (e) { if (e.name !== 'AbortError') throw e; }
  };

  new IntersectionObserver((es) => {
    seen = es[es.length - 1].isIntersecting;
    hold();
    // start when the stage is actually on screen, so nobody misses the first one
    if (seen && idx < 0) show(false);
  }, { threshold: .3 }).observe(stage);
  document.addEventListener('visibilitychange', hold);
  const park = (on) => {
    parked = on;
    pauseBtn.setAttribute('aria-pressed', on);
    pauseBtn.setAttribute('aria-label', on ? 'Play the show' : 'Pause the show');
    hold();
  };
  pauseBtn.addEventListener('click', () => park(!parked));
  const next = () => { park(false); show(true); };
  again.addEventListener('click', next);
  scene.addEventListener('click', next);
  // something is always moving while the show is on; if nothing has for a few seconds, a browser dropped a beat: next scene
  let quiet = 0;
  if (!reduce) setInterval(() => {
    const busy = held || idx < 0 || [...live].some((a) => a.playState === 'running');
    quiet = busy ? 0 : quiet + 1;
    if (quiet >= 3) { quiet = 0; show(false); }
  }, 1500);
  // "Start a repair": Torch welds it shut on the way down to the form
  document.getElementById('fxGo').addEventListener('click', (ev) => {
    ev.preventDefault();
    park(false);
    weld();
    setTimeout(() => {
      document.getElementById('start').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
      setTimeout(() => document.getElementById('fx-height').focus({ preventScroll: true }), 500);
    }, reduce ? 0 : 2000);
  });

  // ---------- the form ----------
  const form = document.getElementById('fxForm');
  form.querySelectorAll('.fx-photos input').forEach((inp) => inp.addEventListener('change', () => {
    const f = inp.files && inp.files[0], lab = inp.closest('label');
    lab.classList.toggle('has', !!f);
    lab.style.backgroundImage = f ? `url(${URL.createObjectURL(f)})` : '';
  }));
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const err = form.querySelector('.reach-err');
    const need = [['fx-name', 'Add your name.'], ['fx-email', 'Add an email so we can send the quote.'], ['fx-phone', 'Add a phone number.'], ['fx-street', 'Add your street address.'], ['fx-city', 'Add your city.'], ['fx-state', 'Add your state.'], ['fx-zip', 'Add your ZIP code.']];
    for (const [id, msg] of need) {
      const el = document.getElementById(id);
      if (!el.value.trim() || !el.checkValidity()) { err.textContent = msg; el.focus(); return; }
    }
    if (!form.querySelector('[name=damage]:checked')) { err.textContent = 'Pick what broke.'; document.getElementById('fx-d-joint').focus(); return; }
    if (!document.getElementById('fx-clean').checked) { err.textContent = 'Tick the box about washing it out.'; document.getElementById('fx-clean').focus(); return; }
    if (!document.getElementById('fx-p1').files[0] || !document.getElementById('fx-p2').files[0]) { err.textContent = 'Add the first two photos.'; document.getElementById('fx-p1').focus(); return; }
    if (!document.getElementById('fx-terms').checked) { err.textContent = 'Tick the box about the repair terms.'; document.getElementById('fx-terms').focus(); return; }
    if (!document.getElementById('fx-risk').checked) { err.textContent = 'Tick the box about the risks.'; document.getElementById('fx-risk').focus(); return; }
    err.textContent = '';
    if (form.elements._honey.value) return;
    const v = (n) => String((form.elements[n] && form.elements[n].value) || '').trim();
    const btn = form.querySelector('button[type=submit]'), label = btn.textContent;
    const fields = {
      name: v('name'), email: v('email'), phone: v('phone'), street: v('street'), city: v('city'), state: v('state'), zip: v('zip'),
      item_type: v('item_type'), terms_ok: '1', risk_ok: '1',
      sms_consent: document.getElementById('fx-sms').checked ? '1' : '',
      maker: (form.querySelector('[name=maker]:checked') || {}).value || '',
      damage: [...form.querySelectorAll('[name=damage]:checked')].map((x) => x.value).join(', '),
      height: v('height'), pieces: v('pieces'), story: v('story'), washed: '1',
    };
    const shots = [...form.querySelectorAll('.fx-photos input')].map((i) => i.files && i.files[0]).filter(Boolean);
    btn.disabled = true;
    btn.textContent = 'Sending\u2026';
    window.JBSend('repair', fields, shots).then((j) => {
      form.querySelectorAll('fieldset, .reach-row, label, .reach-go').forEach((x) => (x.hidden = true));
      const ok = form.querySelector('.reach-thanks');
      if (j.ref) ok.textContent = `Got it. Your repair number is ${j.ref}. Torch looks at the photos and emails you a quote within a week.`;
      ok.hidden = false;
      ok.focus({ preventScroll: true });
    }).catch((why) => {
      btn.disabled = false;
      btn.textContent = label;
      err.textContent = typeof why === 'string' && why ? why : 'That did not go through. Try again, or email sales@jeromebakerny.com.';
    });
  });

  const demo = document.getElementById('fxPopDemo');
  if (demo) demo.addEventListener('click', () => window.JBFixPop && window.JBFixPop.show(true));
})();
