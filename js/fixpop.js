/* The Fix Your Glass pop-up: a broken piece and a crying crew member land in the middle of the screen with one
   question. It carries its own styles, so any page can load this one file.
   js/dock.js loads it on the story pages after 45 seconds, once a session. ?fix=pop or JBFixPop.show(true) forces it. */
(() => {
  if (window.JBFixPop) return;
  const base = document.documentElement.dataset.base || '';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = document.createElement('style');
  css.textContent = `
.fxp{position:fixed;inset:0;z-index:950;display:grid;place-items:center;padding:16px;background:radial-gradient(circle,rgba(10,10,10,.55) 1.6px,transparent 2px) 0 0/8px 8px,rgba(42,59,142,.72);opacity:0;transition:opacity .2s}
.fxp.in{opacity:1}
.fxp-in{position:relative;padding:26px 24px 24px;background:#FFF100;color:#0A0A0A;border:4px solid #0A0A0A;text-align:center}
.fxp-card{position:relative;width:min(520px,100%);rotate:-2deg;scale:2.6;opacity:0;transition:scale .3s cubic-bezier(.2,1.7,.4,1),opacity .08s;font-family:Montserrat,Helvetica,Arial,sans-serif}
.fxp.in .fxp-card{scale:1;opacity:1}
.fxp.still .fxp-card,.fxp.still{transition:none}
.fxp-card::before{content:"";position:absolute;inset:14px -16px -16px 14px;z-index:-1;background:radial-gradient(circle,#0A0A0A 2px,transparent 2.4px) 0 0/10px 10px}
.fxp-art{position:relative;height:190px;margin:-70px auto 6px;width:100%;pointer-events:none}
.fxp-art .fxp-who{position:absolute;left:8%;bottom:0;width:136px;height:auto;max-width:none;filter:drop-shadow(4px 6px 0 rgba(10,10,10,.3));animation:fxp-sob .5s ease-in-out infinite}
.fxp-art .fxp-pc{position:absolute;right:22%;bottom:0;height:150%;aspect-ratio:285/1000}
.fxp-art .fxp-pc img{position:absolute;inset:0;width:100%;height:100%}
.fxp-art .t{clip-path:polygon(0 0,100% 0,100% 44%,82% 47.5%,64% 43%,46% 48.5%,29% 44%,13% 47.5%,0 45%);transform-origin:50% 46%;transform:translate(70%,30%) rotate(68deg)}
.fxp-art .b{clip-path:polygon(0 45%,13% 47.5%,29% 44%,46% 48.5%,64% 43%,82% 47.5%,100% 44%,100% 100%,0 100%);transform-origin:50% 100%;transform:rotate(-8deg)}
.fxp-art .tear{position:absolute;left:calc(8% + 55px);top:21%;width:9px;height:12px;background:#7fd8ff;border:2px solid #0A0A0A;border-radius:50% 50% 50% 50%/65% 65% 35% 35%;animation:fxp-tear 1s ease-in infinite}
.fxp-art .tear + .tear{left:calc(8% + 72px);animation-delay:.4s}
.fxp.still .fxp-art *{animation:none}
@keyframes fxp-sob{50%{translate:0 4px;rotate:-1.5deg}}
@keyframes fxp-tear{0%{opacity:0;translate:0 0}15%{opacity:1}100%{opacity:0;translate:0 110px}}
.fxp-k{display:inline-block;margin:0 0 8px;padding:5px 9px;background:#0A0A0A;color:#FFF100;font:700 12px "JetBrains Mono",ui-monospace,monospace;letter-spacing:.18em}
.fxp-h{margin:0;font-weight:900;font-style:italic;font-size:clamp(44px,11vw,76px);line-height:.88;letter-spacing:-.03em;color:#2A3B8E}
.fxp-h span{display:inline-block;background:#DA2342;color:#fff;padding:0 10px;rotate:2deg}
.fxp-p{margin:12px auto 16px;max-width:32ch;font-weight:700;font-size:16px;line-height:1.4}
.fxp-cta{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}
.fxp-go,.fxp-no{display:inline-flex;align-items:center;min-height:48px;padding:10px 20px;font-weight:800;font-size:17px;border:3px solid #0A0A0A;text-decoration:none;cursor:pointer;font-family:inherit}
.fxp-go{background:#DA2342;color:#fff}
.fxp-no{background:#fff;color:#0A0A0A}
.fxp-x{position:absolute;top:-18px;right:-14px;width:44px;height:44px;border-radius:50%;border:3px solid #0A0A0A;background:#fff;color:#0A0A0A;font:900 24px/1 sans-serif;cursor:pointer}`;
  document.head.appendChild(css);

  let open = null, back = null;
  const close = () => {
    if (!open) return;
    const el = open; open = null;
    el.classList.remove('in');
    setTimeout(() => el.remove(), reduce ? 0 : 200);
    document.removeEventListener('keydown', onKey);
    if (back && back.focus) back.focus();
  };
  const onKey = (ev) => { if (ev.key === 'Escape') close(); };
  const show = (force) => {
    if (open) return;
    let seen = false;
    try { seen = sessionStorage.getItem('jbfixpop') === '1'; if (!force) sessionStorage.setItem('jbfixpop', '1'); } catch (e) { /* storage blocked */ }
    if (seen && !force) return;
    back = document.activeElement;
    const el = open = document.createElement('div');
    el.className = 'fxp' + (reduce ? ' still' : '');
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'fxp-h');
    const piece = base + 'assets/glass/JBD-02DD40FC029D_t.webp';
    el.innerHTML = `<div class="fxp-card"><div class="fxp-in jb-ol">
<div class="fxp-art" aria-hidden="true"><img class="fxp-who" src="${base}assets/crew/bear_m.webp" alt=""><i class="tear"></i><i class="tear"></i>
<div class="fxp-pc"><img class="b" src="${piece}" alt=""><img class="t" src="${piece}" alt=""></div></div>
<span class="fxp-k">JB CERTIFIED REPAIR</span>
<p class="fxp-h" id="fxp-h">Broke <span>yours?</span></p>
<p class="fxp-p">Don't throw it out. Show us the damage and Torch tells you if it can be saved.</p>
<div class="fxp-cta"><a class="fxp-go" href="${base}fix/#start">Fix my glass</a><button class="fxp-no" type="button">Mine's fine</button></div>
<button class="fxp-x" type="button" aria-label="Close">&times;</button></div></div>`;
    document.body.appendChild(el);
    el.addEventListener('click', (ev) => { if (ev.target === el || ev.target.closest('.fxp-no,.fxp-x') || ev.target.closest('.fxp-go')) close(); });
    document.addEventListener('keydown', onKey);
    requestAnimationFrame(() => { el.classList.add('in'); el.querySelector('.fxp-go').focus({ preventScroll: true }); });
  };
  window.JBFixPop = { show, close };
  if (new URLSearchParams(location.search).get('fix') === 'pop') addEventListener('load', () => setTimeout(() => show(true), 600));
})();
