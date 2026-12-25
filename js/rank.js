// ランキング（site.js から読み込まれる）
// 保存先は config.js の window.RANK.mode で切り替える：
//   'off'      … ランキングを出さない
//   'mock'     … この端末の中だけで動く仮のランキング（見た目の確認用）
//   'firebase' … Firestore に保存（window.RANK.firebase に apiKey と projectId）
//   'server'   … 自前サーバー（window.SITE_API.url の stats.php）※サーバー開通後に使う
window.SiteRank = (function () {
  var R = window.RANK || { mode: 'off' };
  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  // 名前はひらがな（と「ー」）だけ、10文字まで
  var NG = ['しね', 'ころす', 'ちんこ', 'ちんちん', 'まんこ', 'うんこ', 'せっくす', 'おっぱい', 'れいぷ'];
  function cleanName(s) {
    s = String(s || '').replace(/[\s　]/g, '');
    if (!/^[ぁ-ゖー]{1,10}$/.test(s)) return { err: s ? 'ひらがな10文字までで入力してね' : 'なまえを入力してね' };
    for (var i = 0; i < NG.length; i++) if (s.indexOf(NG[i]) >= 0) return { err: 'その名前は使えません' };
    return { name: s };
  }

  /* ---------- 保存先 ---------- */
  var mock = {   // この端末の中だけに保存する仮の保存先
    key: function (g) { return 'site-rank-mock-' + g; },
    list: function (g, asc) {
      var a = []; try { a = JSON.parse(localStorage.getItem(this.key(g)) || '[]'); } catch (e) {}
      return Promise.resolve(sortTop(a, asc));
    },
    add: function (g, name, v, asc) {
      var a = []; try { a = JSON.parse(localStorage.getItem(this.key(g)) || '[]'); } catch (e) {}
      var id = 'm' + Date.now(); a.push({ name: name, v: v, id: id });
      try { localStorage.setItem(this.key(g), JSON.stringify(a)); } catch (e) {}
      return Promise.resolve(id);
    }
  };
  // 記録が10件に満たないあいだは、称号の閾値を「保管庫」の記録として並べておく（保存はしない）
  function withDefaults(l) { return sortTop(l.concat((curO.defaults || []).map(function (v, i) { return { name: 'ほかんこ', v: v, id: 'def' + i, def: true }; })), curO.asc); }
  var curO = {};
  function sortTop(a, asc) { return a.slice().sort(function (x, y) { return asc ? x.v - y.v : y.v - x.v; }).slice(0, 10); }

  var fire = {
    base: function () { var f = R.firebase || {}; return 'https://firestore.googleapis.com/v1/projects/' + f.projectId + '/databases/(default)/documents'; },
    q: function () { return '?key=' + encodeURIComponent((R.firebase || {}).apiKey || ''); },
    list: function (g, asc) {
      return fetch(this.base() + '/games/' + g + ':runQuery' + this.q(), {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'scores' }], orderBy: [{ field: { fieldPath: 'v' }, direction: asc ? 'ASCENDING' : 'DESCENDING' }], limit: 10 } })
      }).then(function (r) { return r.json(); }).then(function (rows) {
        return (rows || []).filter(function (x) { return x.document; }).map(function (x) {
          var f = x.document.fields; return { name: f.name.stringValue, v: +f.v.integerValue, id: x.document.name.split('/').pop() };
        });
      });
    },
    add: function (g, name, v) {
      return fetch(this.base() + '/games/' + g + '/scores' + this.q(), {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fields: { name: { stringValue: name }, v: { integerValue: String(v) }, t: { timestampValue: new Date().toISOString() } } })
      }).then(function (r) { if (!r.ok) throw new Error('save'); return r.json(); }).then(function (j) { return j.name.split('/').pop(); });
    }
  };

  var srv = {
    api: function () { return window.SITE_API && window.SITE_API.url; },
    list: function (g, asc) { return fetch(this.api() + '?rank=' + encodeURIComponent(g) + (asc ? '&asc=1' : ''), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) { return j.top || []; }); },
    add: function (g, name, v, asc) {
      return fetch(this.api(), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ game: g, type: 'rank', name: name, score: v, asc: !!asc }) })
        .then(function (r) { return r.json(); }).then(function (j) { if (!j.id) throw new Error('save'); return j.id; });
    }
  };
  var store = R.mode === 'firebase' ? fire : R.mode === 'server' ? srv : mock;

  /* ---------- 見た目（ゲームオーバー画面の称号一覧の枠の中に出す。色はゲーム側を引き継ぐ） ---------- */
  var css = document.createElement('style');
  css.textContent =
    '.site-rkp{font-family:"M PLUS Rounded 1c","Hiragino Maru Gothic ProN",sans-serif}' +
    '.site-rkp .me{display:flex;gap:5px;align-items:center;background:#ffd23c;color:#2a1a12;border-radius:10px;padding:6px;margin-bottom:6px}' +
    '.site-rkp .me .lb{flex:none;font-size:11px;font-weight:800;line-height:1.2;text-align:center}' +
    '.site-rkp .me .lb b{display:block;font-size:14px}' +
    '.site-rkp input.site-rkn{all:unset;flex:1;min-width:0;box-sizing:border-box;font:800 14px/1.2 inherit;font-family:inherit;padding:7px 8px;border:2px solid #2a1a12;border-radius:8px;background:#fff;color:#2a1a12}' +
    '.site-rkp button.site-rks{all:unset;flex:none;font:800 13px/1 inherit;font-family:inherit;padding:9px 11px;border-radius:8px;background:#2a1a12;color:#fff;cursor:pointer}' +
    '.site-rkp button.site-rks:disabled{opacity:.4;cursor:default}' +
    '.site-rkp .msg{font-size:11px;text-align:center;opacity:.8;min-height:0}' +
    '.site-rkp .msg:empty{display:none}' +
    '.site-rkp .msg{margin:0 0 5px}' +
    '.site-rkp ol{list-style:none;margin:0;padding:0;display:grid;gap:2px}' +
    '.site-rkp li{display:flex;align-items:baseline;gap:8px;padding:3px 8px;border-radius:8px;font-size:12.5px;line-height:1.35}' +
    '.site-rkp li i{font-style:normal;width:18px;text-align:right;font-weight:800;opacity:.6;flex:none}' +
    '.site-rkp li span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.site-rkp li b{font-variant-numeric:tabular-nums;font-size:12px}' +
    '.site-rkp li.mine{background:#ffd23c;color:#2a1a12;font-weight:800}' +
    '.site-rkp li.mine i{opacity:1}' +
    '.site-rkp .empty{justify-content:center;opacity:.7;font-size:12px;padding:10px 0}' +
    '.site-rkp .foot{font-size:10.5px;text-align:center;opacity:.6;margin-top:4px}';
  document.head.appendChild(css);

  /* ---------- 中身 ---------- */
  // o: { game, v（今回の値）, asc（小さいほど上位）, fmt（表示用）, isBest（自己ベスト更新）, best（自己ベスト） }
  function mount(el, o) {
    curO = o;
    el.classList.add('site-rkp');
    var saved = ''; try { saved = localStorage.getItem('site-rank-name') || ''; } catch (e) {}
    el.innerHTML = (o.isBest ? '<div class="me"><div class="lb">自己ベスト<b>' + esc(o.fmt(o.v)) + '</b></div>' +
      '<input class="site-rkn" maxlength="10" placeholder="ひらがなで" value="' + esc(saved) + '"><button type="button" class="site-rks">登録</button></div>' : '') +
      '<div class="msg"></div><ol><li class="empty">読み込み中…</li></ol>' +
      (!o.isBest && o.best ? '<div class="foot">自己ベスト ' + esc(o.fmt(o.best)) + '。更新すると登録できます</div>' : '');
    var inp = el.querySelector('input'), btn = el.querySelector('button'), msg = el.querySelector('.msg'), ol = el.querySelector('ol');
    function draw(list, mine) {
      if (!list.length) { ol.innerHTML = '<li class="empty">まだ記録がありません。一番乗りのチャンス！</li>'; return; }
      ol.innerHTML = list.map(function (r, i) {
        return '<li class="' + (r.id === mine ? 'mine' : '') + '"><i>' + (i + 1) + '</i><span>' + esc(r.name) + '</span><b>' + esc(o.fmt(r.v)) + '</b></li>';
      }).join('');
      if (mine && !list.some(function (r) { return r.id === mine; })) msg.textContent = '登録しました（トップ10には届かず…）';
    }
    function load(mine) {
      store.list(o.game, o.asc).then(function (l) { draw(withDefaults(l), mine); }).catch(function () { ol.innerHTML = '<li class="empty">読み込めませんでした</li>'; });
    }
    load(null);
    if (btn) {
      var send = function () {
        var c = cleanName(inp.value), n = c.name;
        if (!n) { msg.textContent = c.err; return; }
        btn.disabled = true; inp.disabled = true; msg.textContent = '送信中…';
        try { localStorage.setItem('site-rank-name', n); } catch (e) {}
        store.add(o.game, n, o.v, o.asc).then(function (id) {
          msg.textContent = ''; el.querySelector('.me').innerHTML = '<div class="lb" style="flex:1">登録しました！</div>'; load(id);
        }).catch(function () { msg.textContent = '送信できませんでした'; btn.disabled = false; inp.disabled = false; });
      };
      btn.onclick = send;
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') send(); e.stopPropagation(); });
      inp.addEventListener('keyup', function (e) { e.stopPropagation(); });
    }
  }
  return { mount: mount };
})();
