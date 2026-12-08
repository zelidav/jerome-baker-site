"""Netlify _redirects simulator for the cutover build: first match wins, :placeholders and * splats, a real file
shadows a non-forced rule, trailing slash and case of the path are normalized the way Netlify matches them.
    python netlify_sim.py <dist> <urls.json>     urls.json = list of paths (old URLs) to test"""
import json, os, re, sys
from urllib.parse import urlsplit

DIST, URLS = sys.argv[1], sys.argv[2]
rules = []
for line in open(os.path.join(DIST, '_redirects'), encoding='utf-8'):
    line = line.split('#')[0].strip() if not line.lstrip().startswith('#') else ''
    if not line:
        continue
    parts = line.split()
    src, dst = parts[0], parts[1]
    status = parts[2] if len(parts) > 2 else '301'
    force = status.endswith('!')
    code = int(status.rstrip('!'))
    if src.startswith('http'):
        continue
    rx = '^' + re.sub(r':([a-zA-Z_]+)', r'(?P<\1>[^/]+)', re.escape(src).replace(r'\*', '(?P<splat>.*)').replace(r'\:', ':')) + '/?$'
    rules.append((src, re.compile(rx, re.I), dst, code, force))


def file_for(path):
    p = path.split('?')[0].lstrip('/')
    cands = [p, p.rstrip('/') + '/index.html', p + '.html'] if p else ['index.html']
    return next((c for c in cands if c and os.path.isfile(os.path.join(DIST, c))), None)


def step(path):
    """Returns (kind, value): ('file', f) | ('redirect', (dst, code)) | ('404', None)"""
    pth = path.split('?')[0]
    for src, rx, dst, code, force in rules:
        m = rx.match(pth.rstrip('/') or '/') or rx.match(pth)
        if not m:
            continue
        if not force and file_for(pth) and code in (301, 302):
            return 'file', file_for(pth)
        out = dst
        for k, v in m.groupdict().items():
            out = out.replace(':' + k, v or '')
        if code == 200:
            return ('file', file_for(out)) if file_for(out) else ('404', None)
        return 'redirect', (out, code)
    f = file_for(pth)
    return ('file', f) if f else ('404', None)


def follow(path):
    hops, codes, cur = 0, [], path
    while hops < 6:
        kind, val = step(cur)
        if kind == 'redirect':
            dst, code = val
            codes.append(code)
            hops += 1
            if dst.startswith('http'):
                host = urlsplit(dst).netloc
                if host in ('jeromebaker.com', 'www.jeromebaker.com'):
                    cur = urlsplit(dst).path or '/'
                    continue
                return 'external', hops, codes, dst
            cur = dst
            continue
        return kind, hops, codes, (val if kind == 'file' else cur)
    return 'loop', hops, codes, cur


if __name__ == '__main__':
    paths = json.load(open(URLS))
    res = [(p,) + follow(p) for p in paths]
    from collections import Counter
    print(len(res), 'URLs |', dict(Counter(r[1] for r in res)), '| hops:', dict(Counter(r[2] for r in res)),
          '| any 302:', sum(1 for r in res if 302 in r[3]))
    for r in res:
        if r[1] in ('404', 'loop') or r[2] > 1:
            print('  ', r[1], r[2], r[3], r[0], '->', r[4])
    json.dump(res, open(URLS.replace('.json', '.result.json'), 'w'), indent=0)
