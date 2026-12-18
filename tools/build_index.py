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
    tags = ''.join(f'<span class="tag">{e(t)}</span>' for t in g.get('genres', []))
    return (f'      <a class="card" href="games/{g["id"]}/index.html" data-genres="{e(" ".join(g.get("genres", [])))}">\n'
            f'        <div class="thumb"><img src="thumbs/{g["id"]}.jpg" alt="{e(g["title"])}の画面" loading="lazy">{badge}</div>\n'
            f'        <div class="body"><div class="tags">{tags}</div><div class="title">{e(g["title"])}</div>'
            f'<div class="hi" data-hi="{g["id"]}" hidden></div>'
            f'<div class="desc">{e(g["desc"])}</div><span class="play">あそぶ ▶</span></div>\n'
            f'      </a>')

def fmt(d):
    y, m, dd = d.split('-')
    return f'{y}.{int(m)}.{int(dd)}'

out = []
# 更新履歴
log = cat['changelog'][:5]
out.append('  <section class="news" aria-label="おしらせ">\n    <h2>おしらせ！</h2>\n    <ul>\n' +
           '\n'.join(f'      <li><time datetime="{c["date"]}">{fmt(c["date"])}</time><span>{e(c["text"])}</span></li>' for c in log) +
           '\n    </ul>\n  </section>')
out.append('  <section class="shelf pickup" id="pickup" hidden>\n    <h2>ピックアップ</h2>\n    <p class="note">この1時間でよく遊ばれているゲーム</p>\n    <div class="grid" id="pgrid"></div>\n  </section>')
out.append('  <div class="ad"><div class="tag">広告</div><div class="slot"><b>バナー広告枠</b>ゲーム選択画面の広告がここに入ります</div></div>')
# シリーズの棚
for s in cat['series']:
    gs = [g for g in cat['games'] if g.get('series') == s['id']]
    if not gs: continue
    out.append(f'  <section class="shelf">\n    <h2>{e(s["name"])} <small>全{len(gs)}作</small></h2>\n'
               f'    <p class="note">{e(s.get("note", ""))}</p>\n    <div class="grid">\n' +
               '\n'.join(card(g) for g in gs) + '\n    </div>\n  </section>')
out.append('  <div class="ad"><div class="tag">広告</div><div class="slot"><b>バナー広告枠</b>リストの途中に入る広告</div></div>')
# ジャンルの棚（シリーズ以外）
others = [g for g in cat['games'] if not g.get('series')]
used = [x for x in cat['genres'] if any(x in g.get('genres', []) for g in others)]
tabs = '<button type="button" class="tab on" data-g="">すべて</button>' + ''.join(
    f'<button type="button" class="tab" data-g="{e(x)}">{e(x)}</button>' for x in used)
out.append('  <section class="shelf" id="genre">\n    <h2>ジャンルから探す</h2>\n'
           f'    <div class="tabs" role="group" aria-label="ジャンル">{tabs}</div>\n    <div class="grid" id="ggrid">\n' +
           '\n'.join(card(g) for g in others) + '\n    </div>\n  </section>')

body = '\n\n'.join(out) + '\n\n'
start = src.index('  <section class="news"') if 'class="news"' in src else src.index('  <div class="ad">')
end = src.index('  <footer>')
src = src[:start] + body + src[end:]
# ジャンル切り替えの小さなスクリプト
data = json.dumps([{'id': g['id'], 'title': g['title'], 'unit': g.get('unit', '')} for g in cat['games']], ensure_ascii=False)
js = '''<script id="catalog" type="application/json">''' + data + '''</script>
<script>
{
  // ジャンル切り替え
  const tabs = document.querySelectorAll('#genre .tab'), cards = document.querySelectorAll('#ggrid .card');
  tabs.forEach(t => t.addEventListener('click', () => {
    tabs.forEach(x => x.classList.toggle('on', x === t));
    const g = t.dataset.g;
    cards.forEach(c => { c.hidden = !!g && !c.dataset.genres.split(' ').includes(g); });
  }));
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
        const src = document.querySelector('.card[href="games/' + p.game + '/index.html"]');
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
src = re.sub(r'<script id="catalog".*?</script>\n<script>\n\{\n  // ジャンル切り替え.*?</script>\n', '', src, flags=re.S)
src = re.sub(r'<script>\n\{\n  const tabs = document\.querySelectorAll\(\'#genre \.tab\'\).*?</script>\n', '', src, flags=re.S)
src = src.replace('</body>', js + '</body>', 1)
idx.write_text(src, encoding='utf-8')
print('index.html を更新しました（ゲーム', len(cat['games']), '本）')
