// Link previews for one piece. /glass/?p=<id>#p=<id> is what the glass page puts in the address bar when a piece
// is open (js/glass.js), so a copied or shared link carries the id where a server can see it (the # never leaves
// the browser). For those requests this swaps the page's preview tags (title, description, image, url) for the
// piece's own, taken from the JB app's /buy/<id> page. Anything else, or any failure, passes the page through as is.
const APP = 'https://jbcustomer.cannacrypted.com';
const ID = /^(JBD-[A-F0-9]{6,20}|SHP-\d{1,20})$/;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
const unesc = (s: string) =>
  s.replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

type Meta = { title: string; desc: string; image: string };

// pieces the site was built with (js/glass-data.js): every hand-cut and Shopify piece, with the site's own photo
async function siteMeta(origin: string, id: string): Promise<Meta | null> {
  try {
    const r = await fetch(`${origin}/js/glass-data.js`, { signal: AbortSignal.timeout(2500) });
    if (!r.ok) return null;
    const js = await r.text();
    const data = JSON.parse(js.slice(js.indexOf('{'), js.lastIndexOf('}') + 1));
    const p = (data.pieces || []).find((x: { id?: string }) => x.id === id);
    if (!p || !p.name) return null;
    const long = String(p.desc || '');
    const cut = long.length > 180 ? long.slice(0, 180).replace(/\s+\S*$/, '') + '...' : long;
    const price = typeof p.price === 'number' && p.price > 0 && p.status === 'available'
      ? ` $${Math.round(p.price).toLocaleString('en-US')}.` : '';
    const base = typeof p.img === 'string' && /^https:\/\//.test(p.img) ? p.img : `${origin}/assets/glass/`;
    return { title: String(p.name), desc: (cut || 'One of one, hand blown.') + price, image: `${base}${id}.webp` };
  } catch (_) {
    return null;
  }
}

async function pieceMeta(origin: string, id: string): Promise<Meta | null> {
  if (!id.startsWith('JBD-')) return siteMeta(origin, id);
  return (await appMeta(id)) || siteMeta(origin, id);
}

// pieces the JB app knows (everything with a JBD- provenance id), with its standard white-background photo
async function appMeta(id: string): Promise<Meta | null> {
  try {
    const r = await fetch(`${APP}/buy/${id}`, { signal: AbortSignal.timeout(2500) });
    if (!r.ok) return null;
    const html = await r.text();
    const og = (k: string) => unesc((html.match(new RegExp(`<meta property="og:${k}" content="([^"]*)"`)) || [])[1] || '');
    const title = og('title').replace(/\s+[—-]\s+Jerome Baker Designs\s*$/, '').trim();
    const image = og('image');
    if (!title || !image.startsWith(`${APP}/piece/${id}/`)) return null;
    return { title, desc: og('description'), image };
  } catch (_) {
    return null;
  }
}

// merch: every product has its own built page, /shop/<slug>/, with its own preview tags; borrow them
const SLUG = /^[a-z0-9-]{1,120}$/;
async function shopMeta(origin: string, slug: string): Promise<Meta | null> {
  try {
    const r = await fetch(`${origin}/shop/${slug}/`, { signal: AbortSignal.timeout(2500) });
    if (!r.ok) return null;
    const html = await r.text();
    const og = (k: string) => unesc((html.match(new RegExp(`<meta property="og:${k}" content="([^"]*)"`)) || [])[1] || '');
    const title = og('title').replace(/\.\s*Jerome Baker\s*$/, '').trim();
    const image = og('image');
    if (!title || !/^https:\/\//.test(image)) return null;
    return { title, desc: og('description'), image };
  } catch (_) {
    return null;
  }
}

export default async (req: Request, context: { next: () => Promise<Response> }) => {
  const url = new URL(req.url);
  const id = url.searchParams.get('p') || '';
  const shop = /^\/shop\/?$/.test(url.pathname);
  if (shop ? !SLUG.test(id) : !ID.test(id)) return;
  const [res, meta] = await Promise.all([context.next(), shop ? shopMeta(url.origin, id) : pieceMeta(url.origin, id)]);
  if (!meta || !res.ok || !(res.headers.get('content-type') || '').includes('text/html')) return res;
  let html = await res.text();
  const set = (attr: string, key: string, val: string) => {
    // function replacements: a "$" in a price must not be read as a capture group
    html = html.replace(new RegExp(`(<meta ${attr}="${key}" content=")[^"]*(")`), (_m, a, b) => a + esc(val) + b);
  };
  const title = `${meta.title} | Jerome Baker${shop ? '' : ' Glass'}`;
  const share = `${url.origin}${url.pathname}?p=${id}`;
  html = html.replace(/<title>[^<]*<\/title>/, () => `<title>${esc(title)}</title>`);
  set('property', 'og:title', title);
  set('property', 'og:description', meta.desc);
  set('name', 'description', meta.desc);
  set('property', 'og:image', meta.image);
  set('property', 'og:url', share);
  set('name', 'twitter:title', title);
  set('name', 'twitter:description', meta.desc);
  set('name', 'twitter:image', meta.image);
  // the piece photo is square-ish, not the 1200x630 the page's own card is
  html = html.replace(/<meta property="og:image:(?:width|height)" content="[^"]*">\s*/g, '');
  const headers = new Headers(res.headers);
  headers.delete('content-length');
  headers.set('cache-control', 'public, max-age=0, must-revalidate');
  return new Response(html, { status: res.status, headers });
};

// every glass page (the shelf pages under /glass/<shelf>/ open pieces too); only ?p= requests are touched
export const config = { path: ['/glass', '/glass/*', '/shop', '/shop/'] };
