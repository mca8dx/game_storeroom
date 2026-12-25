#!/usr/bin/env python3
"""tools/guides.json と tools/catalog.json から、各ゲームの遊び方ページ games/<id>/guide.html を作る。
使い方: python3 tools/build_guides.py   （build_index.py からも呼ばれる）"""
import json, html, pathlib

root = pathlib.Path(__file__).resolve().parent.parent
cat = json.loads((root / 'tools/catalog.json').read_text(encoding='utf-8'))
guides = json.loads((root / 'tools/guides.json').read_text(encoding='utf-8'))
e = html.escape
SER = {x['id']: x['name'].removesuffix('シリーズ') for x in cat['series']}
def gens(g): return [SER[g['series']]] if g.get('series') in SER else g.get('genres', [])

# 遊び方ページのランキング（上位10人）。値はゲームオーバー画面と同じ（点数。四駆はタイム）
# unit: 表示の単位（'sec' は 1/100 秒）、asc: 小さいほど上位、defaults: 初期の「ほかんこ」の記録
RANK_NONE = {'kaki', 'tennis1'}   # 点数がないゲームはランキングなし
RANK_CONF = {
    'cupnige': {'unit': 'sec', 'defaults': [9000, 6000, 4000, 2000, 800]},
    'pinrun': {'unit': 'sec', 'defaults': [9000, 6000, 4000, 2000, 800]},
    'tako': {'unit': '個', 'defaults': [40, 30, 20, 12, 6]},
    'pictogram': {'unit': '点', 'defaults': [90, 60, 35, 15]},
    'urinal': {'unit': '点', 'defaults': [13000, 8000, 4000, 1500]},
    'm4wd': {'unit': 'sec', 'asc': True, 'defaults': [2200, 2400, 2600, 3000, 3800]},
}
def rank_section(gid):
    if gid in RANK_NONE: return ''
    c = dict({'unit': '点', 'asc': False, 'defaults': []}, **RANK_CONF.get(gid, {}), game=gid)
    return ('''

  <section id="rank-sec">
  <h2>ランキング <small class="beta">ベータ版</small></h2>
  <div class="rankbox" id="rank"><p class="note">読み込み中…</p></div>
  <p class="note">自己ベストを更新すると、ゲームオーバー画面の「ランキング」タブから登録できます。</p>
  </section>
  <script src="../../js/config.js"></script>
  <script>(function () {
    var C = ''' + json.dumps(c, ensure_ascii=False) + ''';
    var R = window.RANK, sec = document.getElementById('rank-sec');
    if (!R || !R.mode || R.mode === 'off' || (R.only && R.only.indexOf(C.game) < 0)) { sec.remove(); return; }
    var s = document.createElement('script'); s.src = '../../js/rank.js';
    s.onload = function () {
      var f = C.unit === 'sec' ? function (v) { return (v / 100).toFixed(2) + '秒'; } : function (v) { return Number(v).toLocaleString() + C.unit; };
      window.SiteRank.mount(document.getElementById('rank'), { game: C.game, asc: C.asc, fmt: f, defaults: C.defaults, isBest: false });
    };
    document.body.appendChild(s);
  })();</script>''')

CSS = '''
:root{--bg:#fff;--ink:#1d1a2b;--sub:#5f5a72;--line:#e7e3ef;--yel:#ffc93c;--org:#ff7a3d;--pink:#ff5b8a;--soft:#f5f2fa}
*{box-sizing:border-box;margin:0;padding:0;min-width:0}
body{background:var(--bg);color:var(--ink);font-family:"M PLUS Rounded 1c","Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif;font-weight:500;line-height:1.7}
a{color:inherit}
.wrap{max-width:720px;margin:0 auto;padding:0 16px}
.crumb{font-size:12px;color:var(--sub);padding:16px 0 0}
.crumb a{text-decoration:none;font-weight:800}
.hero{margin:12px 0 0;border-radius:18px;overflow:hidden;border:3px solid var(--ink);box-shadow:0 5px 0 var(--ink)}
.hero img{display:block;width:100%;aspect-ratio:1200/630;object-fit:cover}
h1{font-family:"Dela Gothic One",sans-serif;font-weight:400;font-size:clamp(26px,7.5vw,40px);line-height:1.25;margin:22px 0 8px}
.tags{display:flex;gap:6px;flex-wrap:wrap}
.tags span{font-size:12px;font-weight:800;padding:3px 10px;border-radius:999px;background:var(--soft)}
.one{margin:12px 0 0;color:var(--sub);font-size:15px}
.play{display:block;text-align:center;margin:18px 0 8px;padding:14px;border-radius:16px;background:var(--yel);border:3px solid var(--ink);box-shadow:0 5px 0 var(--ink);font-weight:800;font-size:20px;text-decoration:none}
.play:active{transform:translateY(3px);box-shadow:0 2px 0 var(--ink)}
h2{font-size:18px;font-weight:800;margin:30px 0 10px;padding-left:10px;border-left:6px solid var(--org)}
ol,ul{padding-left:1.4em}
li{margin:5px 0}
.out{background:#fff1f4;border-radius:12px;padding:10px 14px;margin-top:10px;font-size:14px}
.out b{color:#d63a64}
table{width:100%;border-collapse:collapse;font-size:14px}
th,td{padding:8px 10px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top}
th{background:var(--soft);font-weight:800}
td.n{text-align:right;font-variant-numeric:tabular-nums}
.note{font-size:12px;color:var(--sub);margin-top:6px}
.more{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
.more a{display:block;text-decoration:none;border:2px solid var(--line);border-radius:12px;overflow:hidden;font-size:13px;font-weight:800}
.more img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover}
.more span{display:block;padding:6px 8px}
h2 small.beta{font-size:11px;font-weight:800;background:var(--pink);color:#fff;border-radius:999px;padding:2px 8px;vertical-align:2px;margin-left:4px}
.rankbox{border:2px solid var(--line);border-radius:12px;padding:8px}
.rankbox .site-rkp li{font-size:14px;padding:5px 8px}
.rankbox .note{text-align:center}
footer{margin:40px 0 0;padding:24px 0 40px;border-top:1px solid var(--line);text-align:center;color:#9a94ab;font-size:12px}
footer nav{display:flex;gap:16px;justify-content:center;flex-wrap:wrap;margin-bottom:8px}
'''

def page(g, d):
    gid, title = g['id'], g['title']
    gs = gens(g)
    tags = ''.join(f'<span>{e(t)}</span>' for t in gs) + '<span>スマホ対応</span><span>無料</span>'
    steps = ''.join(f'<li>{e(s)}</li>' for s in d['steps'])
    out = f'\n  <div class="out"><b>ゲームオーバー：</b>{e(d["out"])}</div>' if d.get('out') else ''
    tbl = ''
    if d.get('table'):
        t = d['table']
        rows = ''.join('<tr>' + ''.join(f'<td>{e(c)}</td>' for c in r) + '</tr>' for r in t['rows'])
        tbl = (f'\n\n  <h2>{e(t.get("title", "データ"))}</h2>\n  <table>\n    <tr>' + ''.join(f'<th>{e(h)}</th>' for h in t['head']) +
               f'</tr>\n    {rows}\n  </table>' + (f'\n  <p class="note">{e(t["note"])}</p>' if t.get('note') else ''))
    tips = ''.join(f'<li>{e(s)}</li>' for s in d['tips'])
    tt = d['titles']
    trows = ''.join(f'<tr><td>{e(n)}</td><td class="n">{e(c)}</td></tr>' for n, c in tt['rows'])
    same = [x for x in cat['games'] if x['id'] != gid and set(gens(x)) & set(gs)]
    head_more = 'ほかの' + gs[0] + 'ゲーム' if same and gs else 'ほかのゲーム'
    if not same: same = [x for x in cat['games'] if x['id'] != gid]
    more = ''.join(f'<a href="../{x["id"]}/guide.html"><img src="../../thumbs/{x["id"]}.jpg" alt="{e(x["title"])}の画面" loading="lazy"><span>{e(x["title"])}</span></a>' for x in same[:4])
    desc = f'{title}の遊び方。{g["desc"]}'
    return f'''<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{e(title)}の遊び方 ｜ ミニゲーム保管庫</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="https://mca8dx.com/games/{gid}/guide.html">
<link rel="icon" href="../../favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Dela+Gothic+One&family=M+PLUS+Rounded+1c:wght@500;800&display=swap" rel="stylesheet">
<style>{CSS}</style>
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-6426824901351916" crossorigin="anonymous"></script>
</head>
<body>
<div class="wrap">
  <div class="crumb"><a href="../../index.html">ミニゲーム保管庫</a> ＞ {e(title)}</div>
  <div class="hero"><img src="../../ogp/{gid}.jpg" alt="{e(title)}のゲーム画面"></div>
  <h1>{e(title)}</h1>
  <div class="tags">{tags}</div>
  <p class="one">{e(g["desc"])}</p>
  <a class="play" href="index.html">あそぶ ▶</a>

  <h2>遊び方</h2>
  <ol>{steps}</ol>{out}{tbl}

  <h2>コツ</h2>
  <ul>{tips}</ul>

  <h2>称号</h2>
  <table>
    <tr><th>称号</th><th>{e(tt["label"])}</th></tr>
    {trows}
  </table>{rank_section(gid)}

  <h2>{e(head_more)}</h2>
  <div class="more">{more}</div>

  <a class="play" href="index.html">あそぶ ▶</a>

  <footer>
    <nav><a href="../../index.html">トップ</a><a href="../../about.html">このサイトについて</a><a href="../../privacy.html">プライバシーポリシー</a><a href="../../privacy.html#contact">お問い合わせ</a></nav>
    © 2026 ミニゲーム保管庫
  </footer>
</div>
</body>
</html>
'''

missing = []
for g in cat['games']:
    d = guides.get(g['id'])
    if not d: missing.append(g['id']); continue
    (root / f'games/{g["id"]}/guide.html').write_text(page(g, d), encoding='utf-8')
print('遊び方ページを作りました（', len(cat['games']) - len(missing), '本）' + (' ※中身がないもの: ' + ', '.join(missing) if missing else ''))

# 「このサイトについて」（about.html）：ジャンルと本数をカタログから入れる。見た目はプライバシーポリシーと同じ
import re
priv = (root / 'privacy.html').read_text(encoding='utf-8')
head = priv[:priv.index('<body>')]
head = head.replace('<title>プライバシーポリシー ｜ ミニゲーム保管庫</title>', '<title>このサイトについて ｜ ミニゲーム保管庫</title>')
head = re.sub(r'<meta name="description" content="[^"]*">', '<meta name="description" content="ミニゲーム保管庫は、スマホのブラウザですぐ遊べるおバカなミニゲームを集めた個人運営のサイトです。サイトの特徴、ジャンル、運営者、お問い合わせ先をまとめています。">', head)
NOTES = dict(cat.get('genre_notes', {}), **{SER[x['id']]: x.get('note', '') for x in cat['series']})
rows = ''
for gname in list(SER.values()) + cat['genres']:
    gl = [g for g in cat['games'] if gname in gens(g)]
    if not gl: continue
    note = NOTES.get(gname, '')
    rows += f'    <li><b>{e(gname)}</b>（{len(gl)}本）' + (f'：{e(note)}' if note else '') + '</li>\n'
about = head + f'''<body>
<div class="wrap">
  <div class="top"><a class="home" href="index.html">ミニゲーム保管庫</a><a class="back" href="index.html">ゲーム一覧へ</a></div>

  <h1>このサイトについて</h1>

  <h2>ミニゲーム保管庫とは</h2>
  <p>スマホのブラウザですぐ遊べる、おバカなミニゲームの置き場所です。インストールも会員登録もいらず、すべて無料で遊べます。1回数十秒〜数分で終わるゲームばかりなので、ちょっとしたすきま時間にどうぞ。</p>

  <h2>特徴</h2>
  <ul>
    <li>ゲームは「舞台」でジャンル分けしています（焼肉屋、商店街、大晦日の家など）</li>
    <li>どのゲームにも、スコアに応じた称号があります</li>
    <li>結果はXでポストできます</li>
    <li>各ゲームの「遊び方」ページに、操作・コツ・称号の条件をまとめています</li>
  </ul>

  <h2>ジャンル（全{len(cat["games"])}本）</h2>
  <ul>
{rows}  </ul>

  <h2>運営者</h2>
  <p>ミニゲーム保管庫は個人で制作・運営しています。新しいゲームは不定期に追加しています。最新の情報はトップページの「おしらせ！」をご覧ください。</p>

  <h2>お問い合わせ</h2>
  <p>ご意見・不具合のご報告は、<a href="privacy.html#contact">お問い合わせ</a>の連絡先までお願いします。</p>

  <footer>
    <nav><a href="index.html">トップ</a><a href="about.html">このサイトについて</a><a href="privacy.html">プライバシーポリシー</a><a href="privacy.html#contact">お問い合わせ</a></nav>
    © 2026 ミニゲーム保管庫
  </footer>
</div>
</body>
</html>
'''
(root / 'about.html').write_text(about, encoding='utf-8')
