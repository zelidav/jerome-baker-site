/* Sends a repair request or a sell-your-piece request to the JB app, photos included.
   window.JBSend(kind, fields, files) -> Promise<{ok, id, ref}>   kind: 'repair' | 'consign'
   Photos are shrunk in the browser first (long side 2000px, JPEG) so a phone on a weak signal can still send five. */
(() => {
  'use strict';
  const ENDPOINT = 'https://jbcustomer.cannacrypted.com/api/service-request';
  const MAX_SIDE = 2000, MAX_FILES = 5;

  const shrink = (file) => new Promise((done) => {
    if (!file || !/^image\//.test(file.type) || /gif|svg/.test(file.type)) return done(file);
    const url = URL.createObjectURL(file), img = new Image();
    const giveUp = () => { URL.revokeObjectURL(url); done(file); };
    img.onerror = giveUp;
    img.onload = () => {
      try {
        const k = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
        if (k === 1 && file.size < 1.5e6 && /jpe?g|png|webp/.test(file.type)) return giveUp();
        const c = document.createElement('canvas');
        c.width = Math.round(img.naturalWidth * k);
        c.height = Math.round(img.naturalHeight * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        c.toBlob((b) => { URL.revokeObjectURL(url); done(b ? new File([b], (file.name || 'photo').replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : file); }, 'image/jpeg', 0.86);
      } catch (e) { giveUp(); }
    };
    img.src = url;
  });

  window.JBSend = (kind, fields, files) => Promise.all((files || []).filter(Boolean).slice(0, MAX_FILES).map(shrink)).then((shots) => {
    const fd = new FormData();
    fd.append('kind', kind);
    Object.keys(fields).forEach((k) => fd.append(k, fields[k] == null ? '' : String(fields[k])));
    fd.append('source_page', location.origin + location.pathname);
    fd.append('referrer', document.referrer || '');
    shots.forEach((f) => fd.append('photos', f, f.name || 'photo.jpg'));
    return fetch(ENDPOINT, { method: 'POST', headers: { Accept: 'application/json' }, body: fd })
      .then((r) => r.json().catch(() => ({})).then((j) => (r.ok && j.ok ? j : Promise.reject(j.error || r.status))));
  });
})();
