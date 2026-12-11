"""Build the Glass Showcase data from the jbglass app.

Live data (names, prices, status, copy, buy links) comes from /api/gallery on every run.
Images come from cutouts made once per piece (~/code/jbsite-work/glass/cutouts.py). A piece is only
published once it has a cutout in assets/glass/, so a new piece in the app waits for its cutout.

Writes js/glass-data.js and assets/glass/<id>.webp (1000px tall), <id>_t.webp (440px tall) and
<id>_z.webp (the cutout at full photo resolution, for the zoom loupe)."""
import json, os, re, sys, urllib.request
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import shopify  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets' / 'glass'
CUTS = Path(os.path.expanduser('~/code/jbsite-work/glass/cut'))
# the color and sparkle treatment on every glass photo (tools/glass_fx.py, "C2 Rim", picked 2026-11-04).
# The cutouts stay as they are; set False and rebuild to go back to the plain cutouts.
GLASS_FX = True
import glass_fx  # noqa: E402
_FX_MARK = OUT / '.fx'
_FX_WANT = glass_fx.VERSION if GLASS_FX else 'off'
FX_STALE = (_FX_MARK.read_text().strip() if _FX_MARK.exists() else 'off') != _FX_WANT  # treatment changed: redo every image
HOST = 'https://jbcustomer.cannacrypted.com'
SKIP_CATS = ('Drop Merch', 'Display Fixtures')
# extra photos for the zoom strip (scale shot, collar, then marble closeups; the first one is also the tile's flip photo): assets/glass/hires/, from the 2019 giant-bong
# studio shoot. Written by jbsite-work/glass/giant/giant_hires.py.
_GP = Path(__file__).resolve().parent / 'giant_photos.json'
EXTRA_PHOTOS = json.loads(_GP.read_text(encoding='utf-8')) if _GP.exists() else {}
# David 2026-11-03: our inventory sells through our own checkout (jbcustomer /buy), except Everyday Steeze, which
# stays with JB's Shopify store. So our Steeze records are left off and the Shopify Steeze listings show instead,
# and Shopify listings for things we stock ourselves (Skeeter kit, Nug Jug jars) are left off.
OWN_CATS_ON_SHOPIFY = ('Everyday Steeze',)
# shapes kept off the public site. KEI = the NY Keiki stock line, held for NY wholesale (David 2026-12-11);
# the Jerome Baker Designs Keikis from Shopify stay on the Keiki shelf.
OFF_SITE_SHAPES = ('KEI',)
# an app record of a piece that sells on Shopify names its listing "(SHP-<id>)" in the description; the Shopify
# listing is the one the site shows, so the app twin is skipped (the 8 Studio Keikis, registered 2026-12-11)
SHOPIFY_TWIN = re.compile(r'\(SHP-\d+\)')
SHOPIFY_SKIP = ('skeeter', 'nug jug')  # Nug Jug = our 1oz / 7g storage jars
# made in runs, not one of one: their tile says In stock instead of 1 of 1 (each Keiki is handmade and different, so not them)
STANDARD_CATS = ('Classic Clearboy', 'Skeeters', 'Grateful Dead x GEAR Premium')
DEAD_CAT = 'Grateful Dead x GEAR Premium'

# shelves, in page order: (key, title, line, match)
SHELVES = [
    # David 2026-11-12: the Maui pipes are their own category and the first glass you see
    ('maui', 'Jason Harris Maui Originals', 'Hand pipes Jason makes in his Maui studio. Every marble is fumed, then encased in molten clear glass and folded, so the color moves through bands of changing iridescence. Ships from Maui.', lambda p: p['series'] == 'Maui Originals'),
    # David 2026-12-10: the Grateful Dead shelf. Licensed Grateful Dead x GEAR Premium stock (the app's GDX line),
    # told through where JB started: Jason meeting Bob Snodgrass on Shakedown Street.
    ('dead', 'The Grateful Dead Collection', 'Where it all started. July 1989, a Dead show in Foxboro: Jason Harris met Bob Snodgrass on Shakedown Street, then followed him to Eugene to learn glass. This shelf is for the Heads. Officially licensed Grateful Dead x GEAR Premium, stealies, Bertha, bolts and all.', lambda p: p.get('category') == DEAD_CAT),
    ('giant', 'Giant bongs', 'Four feet of glass and up, pulled by a team of fifteen. One of each, ever.', lambda p: p['shape_code'] == 'GBG'),
    ('le', 'Limited Edition', 'The crown pieces. Wig-wag, millies, knuckles and marbles, worked at the bench and signed off as one of one.', lambda p: p['series'] == 'Limited Edition' and p['category'] == 'Signature Glass'),
    ('og', 'Original Series', 'The fifteen-inch Baker silhouette that started it. Fumed bulb, straight tube, built to hit and built to last.', lambda p: p['series'] == 'Original Series'),
    ('second', 'Second Life', 'Worked tubes rebuilt into cork-top jars. Each one was something else first.', lambda p: p['category'] == 'Second Life Series'),
    ('jars', 'Standard jars', 'Fumed-glass storage jars with a cork seal, in the sizes you can stock the counter with. Airtight, light-sealed, hand-finished by the studio that pulls the Bakers.', lambda p: p['category'] == 'Storage Jars'),
    ('keiki', 'Keikis', 'Small hand-blown bongs, each one worked a little differently.', lambda p: p.get('shape_code') == 'KEI'),
    # David 2026-12-07: Studio one-offs broken out by kind (from the Shopify tags), so nothing lumps together
    ('studio', 'Studio bongs', 'Beakers and bongs off the studio bench and from the artists who work with it. One of each.', None),
    ('rigs', 'Dab rigs', 'Rigs made for dabbing, handmade in the USA. Stained glass, recyclers and opal-set showpieces.', None),
    ('calumets', 'Calumets and bubblers', 'Hand-crafted hammers and bubblers that hark back to where it all started, Eugene, Oregon.', None),
    ('sculpture', 'Sculpture and pendants', 'Glass made to look at, not to smoke. Pieces on burl, figures and pendants.', None),
    ('creatures', 'Spirit Creatures', 'Little sea animals worked in clear and color, each one numbered. Turtles, whales, octopus, starfish.', None),
    ('daily', 'Everyday glass', 'The pieces you actually reach for. Beakers, tubes, Clearboys and the Skeeter lunch boxes.', lambda p: True),
    ('kit', 'Bowls, stems and kit', 'The parts that keep a piece working. Bowls, downstems, tips, trays and the fix-it kit.', None),
]
SHELF_KEYS = [k for k, *_ in SHELVES]
# hand pipes lie on their side, so the top-most point isn't the mouthpiece: [x, y] as fractions of the cutout
MOUTH = {'JBD-C4A961A67688': [0.02, 0.383], 'JBD-F685F0241C9C': [0.98, 0.306]}

# David 2026-11-11: only pieces you can actually smoke get the sm0ke + "Take a hit" treatment. Spirit Creatures,
# sculptures (the whales on burl, Cupid's heart, pendants), jars, Skeeter boxes and the kit shelf don't.
NO_SMOKE_SHELVES = ('creatures', 'second', 'jars', 'kit', 'sculpture')
NO_SMOKE_NAMES = re.compile(r'spirit creature|on burl|^cupid$|pendant|\bjar\b|skeeter|grinder|dab mat|downstem|pull-out', re.I)


def smokable(piece):
    return piece['shelf'] not in NO_SMOKE_SHELVES and not NO_SMOKE_NAMES.search(piece['name'])


def shopify_shelf(p):
    t = p['title'].lower()
    tags = [x.lower() for x in p.get('tags', [])]
    if 'spirit creature' in t:
        return 'creatures'
    if 'keiki' in t or 'keiki' in tags:
        return 'keiki'
    if re.search(r'evo |steeze|nug jug|dipper', t):
        return 'daily'
    body = (p.get('body_html') or '').lower()
    if 'downstem' in tags or 'accessories' in tags:
        return 'kit'
    if re.search(r'on burl|^cupid|pendant|sculpt', t) or 'sculpture' in tags:
        return 'sculpture'
    if 'ethereal harvest' in t or any(x in tags for x in ('rig', 'rigs', 'dab rigs', 'recycler')):
        return 'rigs'
    if any(x in tags for x in ('calumet', 'calumets', 'hammer')) or 'calumet' in body or 'calumet' in t:
        return 'calumets'
    if 'keiki' in body:
        return 'keiki'
    if 'bong' in tags or 'bongs' in tags or float(p['variants'][0]['price']) >= 300:
        return 'studio'
    return 'kit'


def shopify_pieces():
    """Glass for sale on the jeromebaker.com Shopify store. Ordering happens there (cart link to Shopify checkout)."""
    out, missing = [], []
    for p in shopify.pull_all():
        if not p['images'] or any(k in p['title'].lower() for k in shopify.SKIP_TITLES):
            continue
        if shopify.is_merch(p) or any(k in p['title'].lower() for k in SHOPIFY_SKIP):
            continue
        pid = f"SHP-{p['id']}"
        # David 2026-12-07: sold pieces stay on the shelf, marked Sold. Only ones the site already listed (their photos
        # are in assets/glass), so years of old sold-out Shopify listings don't flood the shelves.
        sold = not any(v['available'] for v in p['variants'])
        if sold and not (OUT / f'{pid}_t.webp').exists():
            continue
        img = make_images(pid)
        if not img:
            missing.append(f"{p['title']} ({pid})")
            continue
        vs = shopify.variants(p) or [[v['id'], v['title'], float(v['price']), {}] for v in p['variants']]
        shelf = shopify_shelf(p)
        one = shelf in ('studio', 'rigs', 'calumets', 'sculpture', 'creatures') and not re.search(r'keiki|calumet', (p.get('body_html') or '').lower() + p['title'].lower())
        opt = shopify.options(p)
        out.append({
            'id': pid, 'name': shopify.short_name(p['title']), 'shelf': shelf,
            'series': 'Jerome Baker Designs' if shelf == 'keiki' else 'Studio store', 'shape': p['product_type'] if p['product_type'] not in ('', 'Glass') else '',
            'price': min(v[2] for v in vs), 'status': 'sold' if sold else 'available', 'online': not sold, 'shop': 'shopify',
            'edition': '1 of 1' if one else '', 'inches': None,
            'desc': shopify.clean(p['body_html'])[:900],
            'buy': shopify.cart(vs[0][0]), 'verify': shopify.page_url(p),
            'opt': opt[0]['name'] if opt else '',
            'variants': [[v[0], ' / '.join(x for x in v[3].values() if x) or v[1], v[2]] for v in vs] if opt and not sold else [],
            'photos': [shopify.img_url(im['src'], 2400) for im in p['images'][:8]],
            **img})
    return out, missing
# nominal height in inches, for the size line in the piece view
# app names that read like a SKU on a shop shelf; the app's own name is the source, so fix it there too
NAME_FIX = {'JBD-F509C63FF56C': 'JB Collectible Jar 3.5g'}
HEIGHT = {'GBG': 44, 'LEB': 15, 'OSB': 15, 'CUJ': 7, 'BKR': 12, 'STR': 12, 'JRL': 5, 'JRS': 3, '35J': 2}

def size_in(p):
    """Height in inches: the description's own "58 × 20 in" when it has one (the giants all differ), else the shape's
    nominal height."""
    m = re.search(r'(\d{2,3}(?:\.\d)?)\s*[×xX]\s*\d{1,3}(?:\.\d)?\s*in\b', p.get('description') or '')
    if m:
        v = float(m.group(1))
        return int(v) if v.is_integer() else v
    return HEIGHT.get(p.get('shape_code') or '')



def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (jb-site build)'})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def shape_cut(p):
    """Stock items (Clearboys, Skeeters, jars) are many identical units: the app's gallery shows whichever unit is
    next in line, so its id changes as units sell. Their cutout is keyed by shape (and variant) instead,
    cut/shape-<CODE>[-<VARIANT>].png, so a new unit picks it up with no new cutout."""
    if not (p.get('is_grouped') or p.get('dropship')):  # drop-ship listings are keyed by SKU too (a new unit per sale)
        return None
    code = (p.get('shape_code') or '').upper()
    var = (p.get('variant_code') or '').upper()
    for name in ([f'shape-{code}-{var}.png'] if var else []) + [f'shape-{code}.png']:
        if (CUTS / name).exists():
            return CUTS / name
    return None


def make_images(pid, fallback=None, src=None, out=None):
    """Trim the cutout to the glass, save two sizes, and find the mouthpiece and the base.
    src / out: an explicit cutout file and output folder (tools/glass_feed.py); then the images are always remade."""
    from PIL import Image
    forced = src is not None
    out = Path(out) if out else OUT
    full, thumb, zoom = out / f'{pid}.webp', out / f'{pid}_t.webp', out / f'{pid}_z.webp'
    src = Path(src) if forced else CUTS / f'{pid}.png'
    if not src.exists() and fallback:
        src = fallback
    if forced or not zoom.exists() or FX_STALE or (src.exists() and src.stat().st_mtime > zoom.stat().st_mtime):
        if not src.exists():
            return None
        im = Image.open(src).convert('RGBA')
        a = im.getchannel('A').point(lambda v: 255 if v > 40 else 0)
        im = im.crop(a.getbbox())
        if GLASS_FX:
            im = glass_fx.apply(im)
        for path, h in ((full, 1000), (thumb, 440)):
            w = round(im.width * h / im.height)
            im.resize((w, h), Image.LANCZOS).save(path, 'WEBP', quality=82, method=6)
        im.save(zoom, 'WEBP', quality=84, method=4)  # never upscaled: the loupe shows real pixels
    im = Image.open(thumb)
    a = im.getchannel('A')
    w, h = im.size
    px = a.load()

    def span(y):
        xs = [x for x in range(w) if px[x, y] > 128]
        return (xs[0], xs[-1]) if xs else None

    top = next((s for s in (span(y) for y in range(0, h // 10)) if s), (0, w))
    widest, wy = 0, h - 1
    for y in range(int(h * .6), h):
        s = span(y)
        if s and s[1] - s[0] > widest:
            widest, wy = s[1] - s[0], y
    base = span(wy) or (0, w)
    r = lambda v: round(v, 3)
    from PIL import Image as _I
    zw, zh = _I.open(zoom).size
    return {'w': w, 'h': h, 'zw': zw, 'zh': zh, 'mouth': [r((top[0] + top[1]) / 2 / w), 0.01],
            'base': [r((base[0] + base[1]) / 2 / w), r(wy / h)], 'bw': r(widest / w)}


def gallery_piece(p, img):
    """One piece record from a /api/gallery item and its make_images() result."""
    pid = p['provenance_id']
    shelf = next(k for k, _, _, match in SHELVES if match and match(p))
    status = {'available': 'available', 'sold': 'sold'}.get(p['status'], 'collected')
    piece = {
        'id': pid, 'name': NAME_FIX.get(pid, p['name']),
        'shelf': shelf, 'series': 'NY Keiki Collection' if p.get('shape_code') == 'KEI' else (p.get('series') or ''), 'shape': p.get('shape') or '',
        'price': p.get('price') or 0, 'status': status, 'online': bool(p.get('online_sale')),
        'edition': p.get('edition') or '', 'standard': (p.get('category') or '').startswith(STANDARD_CATS),
        'inches': size_in(p),
        'desc': (p.get('description') or '').strip(),
        'buy': f'{HOST}/buy/{pid}', 'verify': f'{HOST}/c/piece/{pid}?prov=1', **img}
    if pid in MOUTH:
        piece['mouth'] = MOUTH[pid]
    if p.get('dropship'):
        # licensed stock the supplier ships: the unit behind the card changes with every sale, so buy through the
        # app's stable /buy/direct link, show the catalog number instead of a provenance record, and use its photo set
        piece['buy'] = f"{HOST}/buy/direct/{p.get('shape_code')}/{p.get('variant_code')}"
        piece['sku'] = p.get('variant_code') or ''
        # only our own bucket's copies (the app's import writes them there); anything else is dropped
        piece['photos'] = [u for u in (p.get('photos') or []) if isinstance(u, str)
                           and u.startswith('https://storage.googleapis.com/jbd-public-product-images/')
                           and not any(c in u for c in '"\'<> ')][:8]
    if pid in EXTRA_PHOTOS:
        piece['photos'] = EXTRA_PHOTOS[pid]
        piece['flip'] = EXTRA_PHOTOS[pid][0]['src']  # the tile's second look: our own photo, not the app's
    return piece


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    gallery = json.loads(get(HOST + '/api/gallery'))
    pieces, missing = [], []
    for p in gallery:
        if (not (p.get('has_image') or shape_cut(p)) or (p.get('category') or '').startswith(SKIP_CATS + OWN_CATS_ON_SHOPIFY)
                or (p.get('shape_code') or '').upper() in OFF_SITE_SHAPES
                or SHOPIFY_TWIN.search(p.get('description') or '')):
            continue
        pid = p['provenance_id']
        img = make_images(pid, shape_cut(p))
        if not img:
            missing.append(f"{p['name']} ({pid})")
            continue
        pieces.append(gallery_piece(p, img))
    try:
        shop, shop_missing = shopify_pieces()
    except Exception as e:  # Shopify rate-limits (429) or is down: keep the Shopify listings from the last good build
        prev = ROOT / 'js' / 'glass-data.js'
        old = json.loads(prev.read_text(encoding='utf-8').split('window.JB_GLASS = ', 1)[1].rstrip().rstrip(';'))
        shop = [x for x in old['pieces'] if x.get('shop') == 'shopify']
        shop_missing = []
        print(f'WARNING: Shopify pull failed ({e!r}). Kept {len(shop)} Shopify listings from the previous build, UNREFRESHED: '
              'no new Shopify items (e.g. Keikis), no price or stock changes. Rerun when Shopify answers.', file=sys.stderr)
    pieces += shop
    missing += shop_missing
    order = {k: i for i, (k, *_) in enumerate(SHELVES)}
    rank = {'available': 0, 'sold': 1, 'collected': 2}
    pieces.sort(key=lambda x: (order[x['shelf']], rank[x['status']], -x['price'], x['name']))
    shelves = [{'key': k, 'title': t, 'line': l} for k, t, l, _ in SHELVES if any(x['shelf'] == k for x in pieces)]
    for x in pieces:
        if not smokable(x):
            x['smoke'] = False
    data = {'shelves': shelves, 'pieces': pieces}
    (ROOT / 'js' / 'glass-data.js').write_text(
        '/* generated by tools/build_glass.py from the jbglass app. Do not edit by hand. */\n'
        'window.JB_GLASS = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
    _FX_MARK.write_text(_FX_WANT)
    print(f'{len(pieces)} pieces on {len(shelves)} shelves')
    if missing:
        print('waiting for a cutout (run jbsite-work/glass/cutouts.py):', ', '.join(missing), file=sys.stderr)


# site rule: flaggable words get number/symbol swaps (b0ng, p!pe, sm0ke...). See tools/scrub.py.
import scrub as _scrub  # noqa: E402

if __name__ == '__main__':
    main()
    _scrub.main()
