"""Live glass feed: new pieces added in the JB app reach the site's Glass page with no rebuild and no deploy.

Run by .github/workflows/glass-feed.yml every 15 minutes. Pulls /api/gallery, takes the pieces that are not already in
js/glass-data.js and have a cutout_url (the maker flow's transparent cutout) or, failing that, a photo (the background
is taken off here, see auto_cutout: a piece registered on the admin side has no cutout), makes the same three images
build_glass makes (same glass_fx treatment), and writes to an output folder (the `glass-feed` data branch):

  glass-feed.json   {img, shelf_order, shelves, pieces: [...same fields build_glass emits, + img, model], status: {id: {status, price}}, src, fx}
  assets/glass/     <id>.webp, <id>_t.webp, <id>_z.webp

The site (js/glass-feed.js) reads glass-feed.json from raw.githubusercontent.com and merges it into window.JB_GLASS.
Every gallery piece's current status and price ride along in `status`, so a sale or price change shows with no rebuild.
(JSON, not a .js file: raw.githubusercontent.com serves text/plain + nosniff, which browsers refuse as a script.)

  python tools/glass_feed.py <out_dir> [--site <dir with js/glass-data.js>] [--extra gallery_items.json] [--host URL]
"""

import argparse, hashlib, json, re, sys, tempfile, time, urllib.error, urllib.request
from pathlib import Path

PID_OK = re.compile(r'^[A-Za-z0-9_-]{1,64}$')  # ids end up in file paths and page markup

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_glass as bg  # noqa: E402
import glass_fx  # noqa: E402
import scrub  # noqa: E402

RAW = 'https://raw.githubusercontent.com/zelidav/jerome-baker-site/glass-feed/'
UA = 'Mozilla/5.0 (jb-site glass feed)'


def fetch(url, tries=5):
    """GET with polite 429/503 handling: honor Retry-After, else back off 4s, 8s, 16s..."""
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    for n in range(tries):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code not in (429, 503) or n == tries - 1:
                raise
            try:
                wait = min(120, int(e.headers.get('Retry-After', '')))
            except ValueError:
                wait = 4 * 2 ** n
            print(f'{e.code} from {url}, waiting {wait}s', file=sys.stderr)
            time.sleep(wait)


def site_ids(site):
    """Provenance ids already published in main's js/glass-data.js."""
    txt = (Path(site) / 'js' / 'glass-data.js').read_text(encoding='utf-8')
    head = 'window.JB_GLASS = '
    data = json.loads(txt[txt.index(head) + len(head):].rstrip().rstrip(';'))
    return {p['id'] for p in data['pieces']}


CUT_ENV = Path(tempfile.gettempdir()) / 'jb-glass-cutenv'   # rembg and its own numpy, apart from this script's
CUT_CODE = r"""
import io, sys
from PIL import Image, ImageOps
from rembg import new_session, remove
im = ImageOps.exif_transpose(Image.open(sys.argv[1])).convert('RGB')
im.thumbnail((2400, 2400), Image.LANCZOS)
cut = remove(im, session=new_session('birefnet-general', providers=['CPUExecutionProvider']), post_process_mask=False).convert('RGBA')
solid = cut.getchannel('A').point(lambda v: 255 if v > 40 else 0)
cover = sum(solid.histogram()[255:]) / (im.width * im.height)
if not solid.getbbox() or cover < .02 or cover > .9:   # nothing found, or the whole frame kept: not a cutout of one piece
    sys.exit(f'covers {cover:.0%} of the photo')
cut.save(sys.argv[2], 'PNG')
"""


def auto_cutout(photo, dest):
    """Take the background off a piece's photo (bytes) and save a transparent PNG at dest. Same model as the maker flow
    (rembg + BiRefNet). It runs in a child process with its own packages: rembg pins an older numpy than the image
    code here uses (the Actions runner refused to load both in one process). Installed on the first run that needs it.
    Returns False, with the reason printed, when there is no usable cutout."""
    import os, subprocess
    env = dict(os.environ)
    try:
        import rembg  # noqa: F401  (a machine that already has a working rembg needs no private copy)
    except Exception:
        if not (CUT_ENV / 'rembg').exists():
            subprocess.run([sys.executable, '-m', 'pip', 'install', '--quiet', '--target', str(CUT_ENV),
                            'rembg[cpu]==2.0.87', 'numpy<2.6', 'pillow'], check=True)
        env['PYTHONPATH'] = str(CUT_ENV)
    src = Path(str(dest) + '.photo')
    src.write_bytes(photo)
    try:
        r = subprocess.run([sys.executable, '-c', CUT_CODE, str(src), str(dest)], env=env, capture_output=True, text=True, timeout=900)
    finally:
        src.unlink(missing_ok=True)
    if r.returncode:
        print('auto cutout failed: ' + (r.stderr.strip().splitlines() or ['no output'])[-1][:300], file=sys.stderr)
        return False
    return True


def shelf_of(p):
    """build_glass's SHELVES, matched on the gallery item (the app already folds list_category into `category`).
    Anything that can't be matched goes on the most general shelf."""
    for k, _, _, match in bg.SHELVES:
        try:
            if match and match(p):
                return k
        except (KeyError, TypeError):
            continue
    return 'daily'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('out')
    ap.add_argument('--site', default=str(bg.ROOT))
    ap.add_argument('--extra', help='JSON list of extra gallery items (testing)')
    ap.add_argument('--host', default=bg.HOST)
    a = ap.parse_args()
    out = Path(a.out)
    d = out / 'assets' / 'glass'
    d.mkdir(parents=True, exist_ok=True)

    gallery = json.loads(fetch(a.host + '/api/gallery'))
    if a.extra:
        gallery += json.loads(Path(a.extra).read_text(encoding='utf-8'))
    have = site_ids(a.site)

    prev = {}
    feed_path = out / 'glass-feed.json'
    if feed_path.exists():
        try:
            prev = json.loads(feed_path.read_text(encoding='utf-8'))
        except ValueError:
            prev = {}
    prev_src = prev.get('src', {}) if prev.get('fx') == glass_fx.VERSION else {}  # treatment changed: redo every image
    prev_pieces = {p['id']: p for p in prev.get('pieces', [])}

    status, pieces, src = {}, [], {}
    for g in gallery:
        pid = g.get('provenance_id')
        if not isinstance(pid, str) or not PID_OK.match(pid):
            continue  # ids end up in file paths and page markup: only plain app ids get through
        if not pid:
            continue
        st = {'available': 'available', 'sold': 'sold'}.get(g.get('status'), 'collected')
        status[pid] = {'status': st, 'price': g.get('price') or 0}
        photo = g.get('image_url') if g.get('has_image') and str(g.get('image_url') or '').startswith('/') else ''
        if ((not g.get('cutout_url') and not photo) or g.get('site') or pid in have or g.get('is_grouped')
                or (g.get('category') or '').startswith(bg.SKIP_CATS + bg.OWN_CATS_ON_SHOPIFY)
                or (g.get('shape_code') or '').upper() in bg.OFF_SITE_SHAPES
                or bg.SHOPIFY_TWIN.search(g.get('description') or '')):
            continue
        raw, source = None, g.get('cutout_url') or ''
        if not source:   # no cutout from the app: the photo is the source, named by its content so a new photo is recut
            try:
                raw = fetch(a.host + photo)
            except Exception as e:
                print(f'skip {pid}: photo not fetched ({e})', file=sys.stderr)
                continue
            source = 'auto:' + hashlib.sha1(raw).hexdigest()
        keep = prev_src.get(pid) == source and pid in prev_pieces and (d / f'{pid}_z.webp').exists()
        if keep:
            img = {k: prev_pieces[pid][k] for k in ('w', 'h', 'zw', 'zh', 'mouth', 'base', 'bw')}
        else:
            tmp = out / f'.{pid}.cutout'
            try:
                if raw is None:
                    tmp.write_bytes(fetch(source))
                elif not auto_cutout(raw, tmp):
                    print(f'skip {pid}: no usable cutout from its photo', file=sys.stderr)
                    continue
                img = bg.make_images(pid, src=tmp, out=d)
            except Exception as e:  # one bad cutout must not stop the others
                print(f'skip {pid}: {e}', file=sys.stderr)
                continue
            finally:
                tmp.unlink(missing_ok=True)
        if not img:
            continue
        piece = bg.gallery_piece(g, img)
        piece['shelf'] = shelf_of(g)
        piece.pop('flip', None)
        if not bg.smokable(piece):
            piece['smoke'] = False
        for k in ('name', 'desc', 'series', 'shape', 'edition'):  # the site's flaggable-word rule
            piece[k] = scrub.prose(piece[k])
        piece['img'] = RAW + 'assets/glass/'
        piece['model'] = g.get('model_url') or ''
        pieces.append(piece)
        src[pid] = source

    # Shopify listings on the page (SHP-<product id>): one sold out there shows Sold here with no rebuild. Only when the
    # pull worked and came back non-empty, so a Shopify outage or rate-limit never marks the whole shelf sold.
    shp = [i for i in have if i.startswith('SHP-')]
    if shp:
        try:
            import shopify
            prods = shopify.pull_all()
        except Exception as e:
            prods = []
            print(f'WARNING: Shopify pull failed ({e!r}); Shopify listings keep their built status', file=sys.stderr)
        if prods:
            live = {f"SHP-{p['id']}": p for p in prods if any(v.get('available') for v in p['variants'])}
            for i in shp:
                if i not in live:
                    status[i] = {'status': 'sold'}  # no price: the page keeps the built one
                    continue
                # a price changed in Shopify shows here with no rebuild (the lowest in-stock variant, as the page lists it)
                try:
                    price = min(float(v['price']) for v in live[i]['variants'] if v.get('available'))
                except (KeyError, TypeError, ValueError):
                    continue
                if price > 0:
                    status[i] = {'status': 'available', 'price': price}
    order = {k: i for i, (k, *_) in enumerate(bg.SHELVES)}
    rank = {'available': 0, 'sold': 1, 'collected': 2}
    pieces.sort(key=lambda x: (order[x['shelf']], rank[x['status']], -x['price'], x['name']))
    shelves = [{'key': k, 'title': scrub.prose(t), 'line': scrub.prose(l)} for k, t, l, _ in bg.SHELVES if any(x['shelf'] == k for x in pieces)]
    feed = {'fx': glass_fx.VERSION, 'img': RAW + 'assets/glass/', 'shelf_order': list(order), 'shelves': shelves,
            'pieces': pieces, 'status': status, 'src': src}
    feed_path.write_text(json.dumps(feed, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')

    # drop images of pieces that left the feed (e.g. they were hand-cut into main)
    live = {p['id'] for p in pieces}
    for f in d.glob('*.webp'):
        if re.sub(r'(_t|_z)?\.webp$', '', f.name) not in live:
            f.unlink()
    print(f'{len(pieces)} feed pieces, {len(status)} statuses')


if __name__ == '__main__':
    main()
