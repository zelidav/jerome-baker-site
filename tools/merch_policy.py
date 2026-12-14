"""Merch policy guard, run by .github/workflows/shop-feed.yml before every shop feed build.

Print-on-demand apps (Tapstitch/ODMPOD, Printify) publish to shop.jeromebaker.com with their own names, prices and
copy, and a re-publish can overwrite ours. This puts our rules back on every run, so nothing off-policy reaches the site:

  PRICE  each variant = unit cost x markup, rounded UP to the next $5 (cost = the Shopify variant's unit cost, which
         the POD apps set). Streetwear (ODMPOD) x2.4 (2x +20%, David 2026-12-07); Printify x2. Fixed on Shopify.
  TYPE   streetwear gets its product type (T-Shirts, Hoodies & Sweatshirts, Jackets, Shirts) and the
         limited-streetwear / streetwear tags, so it lands in Limited Edition Streetwear. Fixed on Shopify.
  COPY   a streetwear title or description still in the supplier's words (generic "Unisex ..." title, "custom apparel
         line", DTG/DTF printing, the size-guide table, no limited-availability line) cannot be fixed by a script. The
         product is HELD: left off the site until the copy is written, and David is emailed once per new hold.

    python tools/merch_policy.py OUTDIR [--dry]

Writes OUTDIR/merch-holds.json ({handle: [reasons]}); tools/shop_feed.py leaves those handles out.
Needs SHOPIFY_ADMIN_ID / SHOPIFY_ADMIN_SECRET (the full-access admin app on the store, vault slug shopify-sku2).
Emails through Resend when RESEND_API_KEY is set. Without the admin secrets it changes nothing and holds nothing.
"""
import html, json, math, os, re, sys, urllib.parse, urllib.request

SHOP = 'jerome-baker-designs.myshopify.com'
API = f'https://{SHOP}/admin/api/2025-10/graphql.json'
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36'
MARKUP = {'ODMPOD': 2.4, 'Printify': 2.0}
STREETWEAR = 'ODMPOD'
TAGS = ['limited-streetwear', 'streetwear']
TYPES = [(r'hoodie|sweatshirt|crewneck sweat|mock-neck', 'Hoodies & Sweatshirts'), (r'jacket|windbreaker|coach', 'Jackets'),
         (r'rugby|polo|button', 'Shirts'), (r'tee\b|t-shirt|long sleeve|tank', 'T-Shirts')]
BOILERPLATE = [r'custom apparel', r'\bDT[GF]\b', r'elevate your', r'ideal for', r'any brand', r'size-guide',
               r'<table', r'perfect for everyday']
GENERIC_TITLE = re.compile(r'^(unisex|women\'?s|men\'?s)\b|\b(t-shirt|t shirt)$', re.I)
MAIL_TO = 'david@canismajorpartners.com'

Q = '''query($after:String){products(first:50,after:$after,query:"status:active AND (vendor:ODMPOD OR vendor:Printify)"){
 pageInfo{hasNextPage endCursor} nodes{id handle title vendor productType tags descriptionHtml
 variants(first:100){nodes{id title price inventoryItem{unitCost{amount}}}}}}}'''


def token():
    body = urllib.parse.urlencode({'grant_type': 'client_credentials', 'client_id': os.environ['SHOPIFY_ADMIN_ID'],
                                   'client_secret': os.environ['SHOPIFY_ADMIN_SECRET']}).encode()
    req = urllib.request.Request(f'https://{SHOP}/admin/oauth/access_token', data=body, headers={'User-Agent': UA})
    return json.load(urllib.request.urlopen(req, timeout=60))['access_token']


def gql(tok, query, variables=None):
    req = urllib.request.Request(API, json.dumps({'query': query, 'variables': variables or {}}).encode(),
                                 {'X-Shopify-Access-Token': tok, 'Content-Type': 'application/json', 'User-Agent': UA})
    d = json.load(urllib.request.urlopen(req, timeout=60))
    if d.get('errors'):
        raise RuntimeError(d['errors'])
    return d['data']


def products(tok):
    out, after = [], None
    while True:
        page = gql(tok, Q, {'after': after})['products']
        out += page['nodes']
        if not page['pageInfo']['hasNextPage']:
            return out
        after = page['pageInfo']['endCursor']


def rule_price(cost, vendor):
    return math.ceil(float(cost) * MARKUP[vendor] / 5) * 5


def check(p):
    """(variant price fixes, product field fixes, hold reasons) for one product."""
    prices, holds = [], []
    for v in p['variants']['nodes']:
        cost = (v['inventoryItem']['unitCost'] or {}).get('amount')
        if not cost or float(cost) <= 0:
            holds.append(f"no unit cost on {v['title']}, so it can't be priced")
            continue
        want = rule_price(cost, p['vendor'])
        if abs(float(v['price']) - want) > 0.001:
            prices.append((v['id'], v['title'], v['price'], want))
    fields = {}
    if p['vendor'] == STREETWEAR:
        typ = p['productType'] or next((t for rx, t in TYPES if re.search(rx, p['title'], re.I)), '')
        if not typ:
            holds.append('no product type and none could be read from the title')
        elif typ != p['productType']:
            fields['productType'] = typ
        tags = list(dict.fromkeys(p['tags'] + TAGS + ([typ.lower()] if typ else [])))  # the type tag is the type in lower case
        if set(tags) != set(p['tags']):
            fields['tags'] = tags
        if GENERIC_TITLE.search(p['title'].strip()):
            holds.append(f"title is the supplier's generic name ({p['title']})")
        d = p['descriptionHtml'] or ''
        hits = [rx.replace('\\b', '').replace('DT[GF]', 'DTG/DTF printing').strip('<') for rx in BOILERPLATE if re.search(rx, d, re.I)]
        if hits:
            holds.append('description is supplier copy (' + ', '.join(hits) + ')')
        if 'limited availability' not in d.lower():
            holds.append('description is missing the limited-availability line')
    return prices, fields, holds


def email(new):
    key = os.environ.get('RESEND_API_KEY')
    if not key:
        print('no RESEND_API_KEY; not emailing')
        return
    esc = html.escape  # titles and reasons come from Shopify, so they are escaped before going into the email
    rows = ''.join(f"<li><b>{esc(t)}</b> ({esc(h)}): {esc('; '.join(r))}</li>" for h, (t, r) in new.items())
    body = dict(**{'from': 'JB Site <orders@cannacrypted.com>'}, to=[MAIL_TO], subject=f'Merch held off the site: {len(new)} product(s) need copy',
                html=f'<p>These went up on Shopify but are held off jeromebaker.com until the name and description are ours '
                     f'(prices, type and tags were fixed automatically):</p><ul>{rows}</ul>'
                     f'<p>Fix them in Shopify admin; the next shop feed run (every 15 minutes) puts them on the site.</p>')
    req = urllib.request.Request('https://api.resend.com/emails', json.dumps(body).encode(),
                                 {'Authorization': f'Bearer {key}', 'Content-Type': 'application/json', 'User-Agent': UA})
    urllib.request.urlopen(req, timeout=30)
    print(f'emailed {MAIL_TO} about {len(new)} new hold(s)')


def main(outdir, dry=False):
    if not (os.environ.get('SHOPIFY_ADMIN_ID') and os.environ.get('SHOPIFY_ADMIN_SECRET')):
        print('no admin secrets: merch policy not checked')
        return
    tok = token()
    path = os.path.join(outdir, 'merch-holds.json')
    old = json.load(open(path, encoding='utf-8')) if os.path.exists(path) else {}
    holds, fixed = {}, 0
    for p in products(tok):
        prices, fields, reasons = check(p)
        for vid, vt, was, want in prices:
            print(f"price  {p['title']} / {vt}: ${was} -> ${want}")
        for k, v in fields.items():
            print(f"{k:6} {p['title']}: {v}")
        if not dry and prices:
            r = gql(tok, 'mutation($p:ID!,$v:[ProductVariantsBulkInput!]!){productVariantsBulkUpdate(productId:$p,variants:$v){userErrors{message}}}',
                    {'p': p['id'], 'v': [{'id': vid, 'price': f'{want:.2f}'} for vid, _, _, want in prices]})
            if r['productVariantsBulkUpdate']['userErrors']:
                reasons.append('price fix failed: ' + str(r['productVariantsBulkUpdate']['userErrors']))
        if not dry and fields:
            r = gql(tok, 'mutation($p:ProductUpdateInput!){productUpdate(product:$p){userErrors{message}}}', {'p': dict(id=p['id'], **fields)})
            if r['productUpdate']['userErrors']:
                reasons.append('type/tag fix failed: ' + str(r['productUpdate']['userErrors']))
        fixed += bool(prices or fields)
        if reasons:
            holds[p['handle']] = [p['title'], reasons]
            print(f"HOLD   {p['title']}: {'; '.join(reasons)}")
    print(f'{fixed} product(s) corrected, {len(holds)} held')
    if dry:
        return
    os.makedirs(outdir, exist_ok=True)
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(holds, f, ensure_ascii=False, indent=1)
    new = {h: v for h, v in holds.items() if h not in old}
    if new:
        email(new)


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    main(args[0] if args else 'shop-feed-out', dry='--dry' in sys.argv)
