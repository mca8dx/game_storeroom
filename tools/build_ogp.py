"""XなどのSNSでリンクを貼ったときのカード画像（OGP）を作り、各ページにメタタグを入れる。

使い方: python3 tools/build_ogp.py
  - ogp/<ゲームID>.jpg と ogp/site.jpg（1200×630）を作る
  - games/<ID>/index.html と index.html の <head> に OGP / Xカード用のタグを入れる（何度実行しても同じ結果）
"""
import json, re, html
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parent.parent
cat = json.loads((root / 'tools/catalog.json').read_text(encoding='utf-8'))
SITE = 'https://mca8dx.com'
SITE_NAME = 'ミニゲーム保管庫'
FONT = '/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc'
W, H = 1200, 630
INK, PAPER, RED = (42, 26, 18), (255, 248, 238), (200, 50, 74)
(root / 'ogp').mkdir(exist_ok=True)
SER = {s['id']: s['name'].removesuffix('シリーズ') for s in cat['series']}


def font(size):
    return ImageFont.truetype(FONT, size, index=0)


def wrap(draw, text, f, width, max_lines):
    """1文字ずつ詰めて、幅に収まるように折り返す"""
    lines, cur = [], ''
    for ch in text:
        if draw.textlength(cur + ch, font=f) > width:
            lines.append(cur); cur = ch
            if len(lines) == max_lines:
                break
        else:
            cur += ch
    else:
        lines.append(cur)
        return lines
    last = lines[-1]
    while last and draw.textlength(last + '…', font=f) > width:
        last = last[:-1]
    lines[-1] = last + '…'
    return lines


def pill(draw, x, y, text, f, bg, fg):
    tw = draw.textlength(text, font=f)
    draw.rounded_rectangle([x, y, x + tw + 32, y + f.size + 18], radius=(f.size + 18) // 2, fill=bg)
    draw.text((x + 16, y + 7), text, font=f, fill=fg)
    return x + tw + 32


def game_card(g):
    im = Image.new('RGB', (W, H), PAPER)
    th = Image.open(root / 'thumbs' / f"{g['id']}.jpg").convert('RGB')
    th = th.resize((round(th.width * H / th.height), H), Image.LANCZOS)
    im.paste(th, (0, 0))
    d = ImageDraw.Draw(im)
    x0, x1 = th.width + 48, W - 48
    pill(d, x0, 56, SITE_NAME, font(28), RED, (255, 255, 255))
    # タイトル：まず1行に収まる大きさを探し、無理なら2行にする
    lines = None
    for size in (84, 76, 68, 60, 54):
        f = font(size)
        if d.textlength(g['title'], font=f) <= x1 - x0:
            lines = [g['title']]; break
    if not lines:
        for size in (68, 60, 54, 48):
            f = font(size); lines = wrap(d, g['title'], f, x1 - x0, 2)
            if not lines[-1].endswith('…'):
                break
    y = 140
    for ln in lines:
        d.text((x0, y), ln, font=f, fill=INK); y += int(size * 1.25)
    # ジャンル
    gx, y = x0, y + 14
    genres = [SER[g['series']]] if g.get('series') in SER else g.get('genres', [])
    for gn in genres:
        gx = pill(d, gx, y, gn, font(26), (243, 229, 207), INK) + 12
    # 説明文：下の案内に重ならない行数まで
    y += 72
    room = max(1, (H - 100 - y) // 44)
    for ln in wrap(d, g.get('desc', ''), font(28), x1 - x0, min(3, room)):
        d.text((x0, y), ln, font=font(28), fill=(110, 90, 72)); y += 44
    d.text((x0, H - 82), 'スマホのブラウザですぐ遊べる', font=font(26), fill=(150, 130, 110))
    d.text((x0, H - 48), 'mca8dx.com', font=font(26), fill=RED)
    im.save(root / 'ogp' / f"{g['id']}.jpg", quality=86)


def site_card():
    im = Image.new('RGB', (W, H), PAPER)
    games = cat['games'][:4]
    tw = W // len(games)
    for i, g in enumerate(games):
        th = Image.open(root / 'thumbs' / f"{g['id']}.jpg").convert('RGB')
        th = th.resize((tw, round(th.height * tw / th.width)), Image.LANCZOS)
        im.paste(th, (i * tw, 0))
    d = ImageDraw.Draw(im)
    top = round(600 * tw / 480)
    d.rectangle([0, top, W, H], fill=PAPER)
    d.rectangle([0, top, W, top + 6], fill=RED)
    d.text((60, top + 30), SITE_NAME, font=font(92), fill=RED)
    d.text((64, H - 76), f"スマホのブラウザですぐ遊べるミニゲーム集　全{len(cat['games'])}本　mca8dx.com", font=font(32), fill=INK)
    im.save(root / 'ogp' / 'site.jpg', quality=86)


def meta_block(title, desc, url, img):
    e = lambda s: html.escape(s, quote=True)
    return ('<!-- ogp -->\n'
            f'<meta property="og:site_name" content="{SITE_NAME}">\n'
            f'<meta property="og:title" content="{e(title)}">\n'
            f'<meta property="og:description" content="{e(desc)}">\n'
            f'<meta property="og:type" content="website">\n'
            f'<meta property="og:url" content="{url}">\n'
            f'<meta property="og:image" content="{img}">\n'
            '<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n'
            '<meta name="twitter:card" content="summary_large_image">\n'
            f'<meta name="twitter:title" content="{e(title)}">\n'
            f'<meta name="twitter:description" content="{e(desc)}">\n'
            f'<meta name="twitter:image" content="{img}">\n'
            '<!-- /ogp -->\n')


def inject(path, block):
    s = path.read_text(encoding='utf-8')
    s = re.sub(r'<!-- ogp -->.*?<!-- /ogp -->\n', '', s, flags=re.S)
    s = re.sub(r'<meta (property="og:[^"]+"|name="twitter:[^"]+") content="[^"]*">\n', '', s)   # 前からある分も整理
    s = s.replace('</title>\n', '</title>\n' + block, 1)
    path.write_text(s, encoding='utf-8')


for g in cat['games']:
    game_card(g)
    page = root / 'games' / g['id'] / 'index.html'
    inject(page, meta_block(f"{g['title']} ｜ {SITE_NAME}", g.get('desc', ''), f"{SITE}/games/{g['id']}/", f"{SITE}/ogp/{g['id']}.jpg"))
site_card()
top = root / 'index.html'
m = re.search(r'<meta name="description" content="([^"]*)"', top.read_text(encoding='utf-8'))
inject(top, meta_block(SITE_NAME, html.unescape(m.group(1)) if m else '', f"{SITE}/", f"{SITE}/ogp/site.jpg"))
print(f"OGPを作りました（ゲーム {len(cat['games'])} 本＋トップ）")
