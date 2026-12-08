#!/usr/bin/env python3
"""Puts <script defer src="/js/analytics.js"></script> and the 21+ age gate <script src="/js/agegate.js"></script> before
</head> on every page (idempotent). netlify/build.sh runs it on every deploy, so a page can't ship without the gate.
Run after adding pages:  python tools/build_analytics.py   (--check to list pages missing either)"""
import re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TAG = '<script defer src="/js/analytics.js"></script>'
GATE = '<script src="/js/agegate.js"></script>'  # synchronous on purpose: covers the page before it paints
NO_GATE = {'netlify', 'seo'}  # the rollback lander and reports
SKIP = {'.git', 'node_modules', 'dist', 'tools', 'assets', 'dev'}


def pages():
    for p in ROOT.rglob('*.html'):
        if set(p.relative_to(ROOT).parts[:-1]) & SKIP:
            continue
        yield p


def main(check=False):
    missing = []
    for p in pages():
        s = p.read_text(encoding='utf-8')
        want = []
        if 'js/analytics.js' not in s:
            want.append(TAG)
        if 'js/agegate.js' not in s and not set(p.relative_to(ROOT).parts[:-1]) & NO_GATE:
            want.append(GATE)
        if not want:
            continue
        missing.append(p.relative_to(ROOT).as_posix())
        if not check:
            new, n = re.subn(r'</head>', ''.join(w + chr(10) for w in want) + '</head>', s, count=1, flags=re.I)
            if n:
                p.write_text(new, encoding='utf-8', newline='')
    print(('missing' if check else 'tagged'), len(missing), 'pages')
    for m in missing:
        print('  ', m)


if __name__ == '__main__':
    main('--check' in sys.argv)
