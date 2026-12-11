"""Retail prices for the lineup table on /wholesale/, from the app's pricing section (jbadmin /admin/section/pricing,
the prov_pricing table, read through the public /api/master-pricing). Retail (MSRP) only: wholesale numbers never
go on the public page.

  python tools/wholesale_prices.py --page            rewrite the RETAIL cells in wholesale/index.html (no-JS fallback)
  python tools/wholesale_prices.py --json OUT.json   write {data-item: price text}; the glass-feed job puts it on the
                                                     glass-feed branch and js/wholesale-prices.js fills the table live
"""
import json, re, sys, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
API = 'https://jbcustomer.cannacrypted.com/api/master-pricing'
# lineup row (data-item) -> the prov_pricing shape codes it covers
ITEMS = {
    'le-baker-classic': ['LEB'],
    'og-baker-classic': ['OSB'],
    'keiki': ['KEI'],
    'skeeter': ['SKT'],
    'everyday-steeze': ['BKR', 'STR'],
    'jars': [['JRL'], ['JRS']],          # shown as "large / small"
    'clearboy': ['CLR'],
    'hats-merch': ['PAP', 'HAT'],
}


def money(v):
    return f'${v:,.0f}' if float(v).is_integer() else f'${v:,.2f}'


def span(prices):
    if not prices:
        return None
    lo, hi = min(prices), max(prices)
    return money(lo) if lo == hi else f'{money(lo)} to {money(hi)}'


def prices():
    req = urllib.request.Request(API, headers={'User-Agent': 'Mozilla/5.0 (jb-site build)'})
    with urllib.request.urlopen(req, timeout=60) as r:
        rows = json.load(r)['rows']
    by = {}
    for x in rows:
        if (x.get('msrp') or 0) > 0 and not x.get('strain_id'):
            by.setdefault((x.get('shape_code') or '').upper(), []).append(float(x['msrp']))
    out = {}
    for item, codes in ITEMS.items():
        if codes and isinstance(codes[0], list):
            parts = [span([p for c in grp for p in by.get(c, [])]) for grp in codes]
            text = ' / '.join(p for p in parts if p) if all(parts) else None
        else:
            text = span([p for c in codes for p in by.get(c, [])])
        if text:
            out[item] = text
        else:
            print(f'WARNING: no MSRP in the pricing section for {item} ({codes}); left as is', file=sys.stderr)
    return out


def write_page(p):
    f = ROOT / 'wholesale' / 'index.html'
    s = f.read_text(encoding='utf-8')
    n = 0
    for item, text in p.items():
        s, k = re.subn(r'(<tr data-item="%s">.*?<td class="rp">)[^<]*(</td>)' % re.escape(item),
                       lambda m: m.group(1) + text + m.group(2), s, count=1, flags=re.S)
        n += k
    f.write_text(s, encoding='utf-8')
    print(f'{n} price cells set in wholesale/index.html')


if __name__ == '__main__':
    p = prices()
    if '--json' in sys.argv:
        Path(sys.argv[sys.argv.index('--json') + 1]).write_text(json.dumps(p, ensure_ascii=False, indent=1), encoding='utf-8')
    if '--page' in sys.argv:
        write_page(p)
    print(json.dumps(p, ensure_ascii=False))
