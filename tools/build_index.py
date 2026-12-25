#!/usr/bin/env python3
"""tools/catalog.json から index.html のゲーム一覧・更新履歴を作り直す。
使い方: python3 tools/build_index.py   （リポジトリのいちばん上で実行）"""
import json, html, re, pathlib

root = pathlib.Path(__file__).resolve().parent.parent
cat = json.loads((root / 'tools/catalog.json').read_text(encoding='utf-8'))
idx = root / 'index.html'
src = idx.read_text(encoding='utf-8')
e = html.escape

def card(g):
    badge = ''
    if g.get('badge'):
        cls = ' new' if g['badge'] in ('最新作', 'NEW') else ''
        badge = f'<span class="badge{cls}">{e(g["badge"])}</span>'
    tags = ''.join(f'<span class="tag">{e(t)}</span>' for t in g.get('_g', g.get('genres', [])))
    gid = g["id"]
    return (f'      <div class="card" data-id="{gid}" data-genres="{e(" ".join(g.get("_g", g.get("genres", []))))}">\n'
            f'        <a class="cmain" href="games/{gid}/index.html">\n'
            f'          <div class="thumb"><img src="thumbs/{gid}.jpg" alt="{e(g["title"])}の画面" loading="lazy">{badge}</div>\n'
            f'          <div class="body"><div class="tags">{tags}</div><div class="title">{e(g["title"])}</div>'
            f'<div class="hi" data-hi="{gid}" hidden></div>'
            f'<div class="desc">{e(g["desc"])}</div></div>\n'
            f'        </a>\n'
            f'        <div class="cbtns"><a class="cplay" href="games/{gid}/index.html">あそぶ ▶</a><a class="chow" href="games/{gid}/guide.html">遊び方</a></div>\n'
            f'      </div>')

def fmt(d):
    y, m, dd = d.split('-')
    return f'{y}.{int(m)}.{int(dd)}'

out = []
# 更新履歴
log = cat['changelog'][:5]
out.append('  <section class="news" aria-label="おしらせ">\n    <h2>おしらせ！</h2>\n    <ul>\n' +
           '\n'.join(f'      <li><time datetime="{c["date"]}">{fmt(c["date"])}</time><span>{e(c["text"])}</span></li>' for c in log) +
           '\n    </ul>\n  </section>')
SER = {x['id']: x['name'].removesuffix('シリーズ') for x in cat['series']}
def gens(g):
    # シリーズものはシリーズ名だけをジャンルにする（スポーツなどと重ねない）
    return [SER[g['series']]] if g.get('series') in SER else g.get('genres', [])
for g in cat['games']:
    g['_g'] = gens(g)
# 新着（NEW のゲームをいちばん上に）
# おしらせと新着のあいだの案内（catalog の feature。消せば出ない）
F = cat.get('feature')
if F:
    out.append(f'  <section class="feature" aria-label="{e(F["title"])}">\n    <h2>{e(F["title"])}' + (f' <small>{e(F["tag"])}</small>' if F.get('tag') else '') + '</h2>\n    <ul>\n' +
               ''.join(f'      <li>{e(t)}</li>\n' for t in F.get('items', [])) + '    </ul>\n' +
               (f'    <p>{e(F["note"])}</p>\n' if F.get('note') else '') + '  </section>')
news = [g for g in cat['games'] if g.get('badge') == 'NEW']
if news:
    out.append('  <section class="shelf fresh">\n    <h2>新着ゲーム</h2>\n    <div class="grid">\n' +
               '\n'.join(card(g) for g in news) + '\n    </div>\n  </section>')
# 今週のおすすめ（ジジイ銃撃戦と新着以外から、週替わりで1本。中身はスクリプトで入れる）
out.append('  <section class="shelf reco" id="reco" hidden>\n    <h2>今週のおすすめ</h2>\n    <div class="grid" id="rgrid"></div>\n  </section>')
out.append('  <section class="shelf pickup" id="pickup" hidden>\n    <h2>ピックアップ</h2>\n    <p class="note">この1時間でよく遊ばれているゲーム</p>\n    <div class="grid" id="pgrid"></div>\n  </section>')
out.append('  <div class="ad"><div class="tag">広告</div><div class="slot"><b>バナー広告枠</b>ゲーム選択画面の広告がここに入ります</div></div>')
# すべてのゲーム（ジャンルで絞り込み。シリーズもジャンルとして扱う）
used = list(SER.values()) + cat['genres']
used = [x for x in used if any(x in g['_g'] for g in cat['games'])]
NOTES = dict(cat.get('genre_notes', {}))
for x in cat['series']:
    NOTES[SER[x['id']]] = x.get('note', '')
tabs = '<button type="button" class="tab on" data-g="" data-note="">すべて</button>' + ''.join(
    f'<button type="button" class="tab" data-g="{e(x)}" data-note="{e(NOTES.get(x, ""))}">{e(x)}</button>' for x in used)
out.append(f'  <section class="shelf" id="genre">\n    <h2>すべてのゲーム <small>全{len(cat["games"])}本</small></h2>\n'
           f'    <div class="tabs" role="group" aria-label="ジャンル">{tabs}</div>\n    <p class="gnote" id="gnote" aria-live="polite" hidden></p>\n    <div class="grid" id="ggrid">\n' +
           '\n'.join(card(g) for g in cat['games']) + '\n    </div>\n  </section>')
out.append('  <div class="ad"><div class="tag">広告</div><div class="slot"><b>バナー広告枠</b>リストの下に入る広告</div></div>')

body = '\n\n'.join(out) + '\n\n'
start = src.index('  <section class="news"') if 'class="news"' in src else src.index('  <div class="ad">')
end = src.index('  <footer>')
src = src[:start] + body + src[end:]
# ジャンル切り替えの小さなスクリプト
# 今週のおすすめの予定表：ビルドのたびに先の週まで決めておき、一度決めた週は二度と変えない
# （新作を出して候補が増えても、その週のおすすめは変わらない）
import time, random
def _week(ms): return (ms + 9 * 3600 * 1000 - 4 * 86400 * 1000) // (7 * 86400 * 1000)
_pool = sorted(g['id'] for g in cat['games'] if not g.get('series') and g.get('badge') != 'NEW')
_sched = {int(k): v for k, v in cat.get('reco_weeks', {}).items()}
_now = _week(int(time.time() * 1000))
for _w in range(_now, _now + 12):
    if _w in _sched or not _pool: continue
    _recent = [_sched.get(_w - i) for i in range(1, 5)]
    _cand = [i for i in _pool if i not in _recent] or _pool
    _sched[_w] = random.Random(_w).choice(_cand)
_sched = {k: v for k, v in _sched.items() if k >= _now - 8}
cat['reco_weeks'] = {str(k): v for k, v in sorted(_sched.items())}
_raw = json.loads((root / 'tools/catalog.json').read_text(encoding='utf-8'))   # 書き戻すのは予定表だけ
_raw['reco_weeks'] = cat['reco_weeks']
(root / 'tools/catalog.json').write_text(json.dumps(_raw, ensure_ascii=False, indent=2), encoding='utf-8')
reco_json = json.dumps(cat['reco_weeks'], ensure_ascii=False)
data = json.dumps([{'id': g['id'], 'title': g['title'], 'unit': g.get('unit', ''), 'reco': not g.get('series') and g.get('badge') != 'NEW'} for g in cat['games']], ensure_ascii=False)
js = '''<script id="recoweeks" type="application/json">''' + reco_json + '''</script>
<script id="catalog" type="application/json">''' + data + '''</script>
<script>
{
  // ジャンル切り替え
  const tabs = document.querySelectorAll('#genre .tab'), cards = document.querySelectorAll('#ggrid .card');
  tabs.forEach(t => t.addEventListener('click', () => {
    tabs.forEach(x => x.classList.toggle('on', x === t));
    const g = t.dataset.g, n = document.getElementById('gnote');
    n.textContent = t.dataset.note || ''; n.hidden = !t.dataset.note;
    cards.forEach(c => { c.hidden = !!g && !c.dataset.genres.split(' ').includes(g); });
  }));
  // 今週のおすすめ（日本時間の月曜で切り替え。全員に同じゲームが出る）
  {
    const all = JSON.parse(document.getElementById('catalog').textContent);
    const pool = all.filter(g => g.reco).map(g => g.id).sort();
    if (pool.length) {
      const week = Math.floor((Date.now() + 9 * 3600e3 - 4 * 86400e3) / (7 * 86400e3));
      // 週ごとに順番を混ぜる（同じ並びのくり返しにならないように）
      const round = Math.floor(week / pool.length);
      let x = Math.imul(round + 1, 2654435761) >>> 0;
      const order = pool.slice();
      for (let i = order.length - 1; i > 0; i--) { x = (Math.imul(x, 1103515245) + 12345) >>> 0; const j = x % (i + 1); [order[i], order[j]] = [order[j], order[i]]; }
      let id = order[week % pool.length];
      // 予定表にその週が決まっていれば、そちらを使う（新作を出しても変わらない）
      try { const fixed = JSON.parse(document.getElementById('recoweeks').textContent)[week]; if (fixed && all.some(g => g.id === fixed)) id = fixed; } catch (e) {}
      const src = document.querySelector('#ggrid .card[data-id="' + id + '"]');
      if (src) {
        const c = src.cloneNode(true); c.hidden = false; c.classList.add('big');
        const b = c.querySelector('.badge'); if (b) b.remove();
        document.getElementById('rgrid').appendChild(c);
        document.getElementById('reco').hidden = false;
      }
    }
  }
  // 世界記録とピックアップ（サーバーがあるときだけ）
  const API = window.SITE_API && window.SITE_API.url;
  if (API) {
    const games = JSON.parse(document.getElementById('catalog').textContent);
    fetch(API, { cache: 'no-store' }).then(r => r.json()).then(j => {
      const high = j.high || {};
      document.querySelectorAll('.hi[data-hi]').forEach(el => {
        const v = high[el.dataset.hi];
        const u = (games.find(g => g.id === el.dataset.hi) || {}).unit;
        if (v) { el.textContent = '世界記録 ' + (u === 'sec' ? (v / 100).toFixed(2) + '秒' : Number(v).toLocaleString()); el.hidden = false; }
      });
      const pick = (j.pickup || []).filter(p => p.plays > 0 && games.some(g => g.id === p.game));
      if (!pick.length) return;
      const grid = document.getElementById('pgrid');
      pick.forEach((p, i) => {
        const src = document.querySelector('#ggrid .card[data-id="' + p.game + '"]');
        if (!src) return;
        const c = src.cloneNode(true);
        c.hidden = false;
        const b = c.querySelector('.badge'); if (b) b.remove();
        const t = document.createElement('span'); t.className = 'badge hot'; t.textContent = (i + 1) + '位 ' + p.plays + '回';
        c.querySelector('.thumb').appendChild(t);
        grid.appendChild(c);
      });
      document.getElementById('pickup').hidden = false;
    }).catch(() => {});
  }
}
</script>
'''
src = re.sub(r'<script id="recoweeks".*?</script>\n', '', src, flags=re.S)
src = re.sub(r'<script id="catalog".*?</script>\n<script>\n\{\n  // ジャンル切り替え.*?</script>\n', '', src, flags=re.S)
src = re.sub(r'<script>\n\{\n  const tabs = document\.querySelectorAll\(\'#genre \.tab\'\).*?</script>\n', '', src, flags=re.S)
src = src.replace('</body>', js + '</body>', 1)
idx.write_text(src, encoding='utf-8')
print('index.html を更新しました（ゲーム', len(cat['games']), '本）')

# SNSのカード画像（OGP）も、ゲームの一覧に合わせて作り直す
import runpy
runpy.run_path(str(root / 'tools/build_ogp.py'))
# 各ゲームの遊び方ページも作り直す
runpy.run_path(str(root / 'tools/build_guides.py'))
# サイトマップと robots.txt も作り直す
runpy.run_path(str(root / 'tools/build_sitemap.py'))
