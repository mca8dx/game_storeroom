#!/usr/bin/env python3
"""サイトマップ（sitemap.xml）と robots.txt を作る。トップ・各ゲーム・遊び方・固定ページの一覧。
lastmod は git の最終コミット日（未コミットなら今日）。build_index.py からも呼ばれる。"""
import json, pathlib, subprocess, datetime

root = pathlib.Path(__file__).resolve().parent.parent
cat = json.loads((root / 'tools/catalog.json').read_text(encoding='utf-8'))
BASE = 'https://mca8dx.com/'
today = datetime.date.today().isoformat()

def lastmod(path):
    try:
        d = subprocess.run(['git', 'log', '-1', '--format=%cs', '--', path], cwd=root, capture_output=True, text=True).stdout.strip()
        dirty = subprocess.run(['git', 'status', '--porcelain', '--', path], cwd=root, capture_output=True, text=True).stdout.strip()
        return today if dirty or not d else d
    except Exception:
        return today

pages = [('', 'index.html'), ('about.html', 'about.html'), ('privacy.html', 'privacy.html')]
for g in cat['games']:
    pages.append((f'games/{g["id"]}/', f'games/{g["id"]}/index.html'))
    pages.append((f'games/{g["id"]}/guide.html', f'games/{g["id"]}/guide.html'))
urls = ''.join(f'  <url><loc>{BASE}{u}</loc><lastmod>{lastmod(f)}</lastmod></url>\n' for u, f in pages if (root / f).exists())
(root / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls + '</urlset>\n', encoding='utf-8')
(root / 'robots.txt').write_text(f'User-agent: *\nAllow: /\n\nSitemap: {BASE}sitemap.xml\n', encoding='utf-8')
print('サイトマップを作りました（', urls.count('<url>'), 'ページ）')
