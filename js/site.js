/* サイト共通スクリプト
 *  - ゲームオーバー画面に「広告枠」「コンティニュー」「トップに戻る」を追加
 *  - プレイ中にポーズボタン（再開／トップに戻る）
 *
 * 広告の切り替え（ADS.mode）:
 *   'preview' … 広告の位置がわかる仮の枠を表示（今の状態）
 *   'live'    … 広告サービスのコードを入れたあとに切り替える（ADS.renderInline を実装）
 *   'off'     … 広告を出さない
 *
 * 各ゲームの読み込み側の設定（script タグの data-*）:
 *   data-retry   結果画面の「もう一度」ボタンのセレクタ
 *   data-delay   結果画面が出るまでの待ち時間（ms）
 *   data-pause   ポーズボタンの位置（CSS）
 * ゲーム側のコードには次の2つを埋め込んである:
 *   終了関数の先頭で window.__siteOver() を呼ぶ
 *   window.__sitePlaying = () => プレイ中なら true
 */
// 設定は js/config.js にまとめてある（読み込まれていなければ機能を切る）
window.ADS = window.ADS || { mode: 'off' };
window.SITE_API = window.SITE_API || { url: '' };

(function () {
  var me = document.currentScript, d = (me && me.dataset) || {};
  var HOME = d.home || '../../index.html';

  /* ---------- 見た目 ---------- */
  var st = document.createElement('style');
  st.textContent =
    '.site-ad{width:100%;max-width:320px;height:100px;margin:12px auto;border:2px dashed rgba(128,118,150,.6);border-radius:10px;' +
    'display:flex;flex-direction:column;align-items:center;justify-content:center;font:500 11px/1.5 "M PLUS Rounded 1c",sans-serif;' +
    'color:rgba(120,110,140,.95);background:repeating-linear-gradient(45deg,rgba(150,140,170,.12) 0 8px,rgba(150,140,170,.04) 8px 16px);position:relative;box-sizing:border-box}' +
    '.site-ad b{font-size:13px}' +
    '.site-ad::before{content:"広告";position:absolute;top:3px;left:7px;font-size:9px;letter-spacing:.1em;opacity:.8}' +
    '.site-top{display:block;width:fit-content;margin:10px auto 0;padding:9px 22px;border-radius:999px;border:2px solid currentColor;' +
    'color:inherit;background:transparent;font:800 14px/1.2 inherit;font-family:inherit;text-decoration:none;opacity:.8;cursor:pointer}' +
    '.site-top:hover{opacity:1}' +
    '.site-lad{max-width:330px;margin:12px auto 6px;text-align:left;background:rgba(128,128,128,.12);border-radius:12px;padding:8px 10px}' +
    '.site-lad h4{margin:0 0 5px;font-size:12px;font-weight:800;opacity:.75;text-align:center}' +
    '.site-lad ul{list-style:none;margin:0;padding:0;display:grid;gap:2px}' +
    '.site-lad li{display:flex;justify-content:space-between;align-items:baseline;gap:10px;padding:3px 8px;border-radius:8px;font-size:12.5px;line-height:1.35;opacity:.6}' +
    '.site-lad li small{font-size:10.5px;opacity:.85;text-align:right;flex:none;max-width:55%}' +
    '.site-lad li.on{opacity:1;background:#ffd23c;color:#2a1a12;font-weight:800}' +
    '.site-tabs{display:flex;gap:4px;margin:0 0 6px}' +
    '.site-lad{font-family:"M PLUS Rounded 1c","Hiragino Maru Gothic ProN",sans-serif}' +
    '.site-lad button.site-tab{all:unset;flex:1;text-align:center;font:800 13px/1.2 "M PLUS Rounded 1c","Hiragino Maru Gothic ProN",sans-serif;padding:5px 0 6px;border-bottom:2px solid transparent;opacity:.55;cursor:pointer;color:inherit}' +
    '.site-lad button.site-tab.on{opacity:1;border-bottom-color:currentColor}' +
    '.site-lad button.site-tab em{font-style:normal;font-size:9px;background:#e8432e;color:#fff;border-radius:999px;padding:1px 5px;margin-left:4px;vertical-align:2px}' +
    '.site-post{display:block;width:fit-content;margin:10px auto 0;padding:10px 22px;border-radius:999px;border:0;background:#111;color:#fff;' +
    'font:800 14px/1.2 "M PLUS Rounded 1c",sans-serif;text-decoration:none;cursor:pointer}' +
    '.site-post b{font-family:Arial,sans-serif;font-size:15px;margin-right:2px}' +
    '.site-pbtn{position:fixed;z-index:2147483000;width:40px;height:40px;border-radius:50%;border:2px solid rgba(255,255,255,.85);' +
    'background:rgba(10,10,25,.55);display:none;align-items:center;justify-content:center;gap:5px;cursor:pointer;padding:0;' +
    '-webkit-tap-highlight-color:transparent;touch-action:manipulation}' +
    '.site-pbtn i{display:block;width:4px;height:14px;border-radius:2px;background:#fff}' +
    '.site-pbtn.on{display:flex}' +
    '.site-pause{position:fixed;inset:0;z-index:2147483001;display:flex;align-items:center;justify-content:center;' +
    'background:rgba(8,8,22,.72);font-family:"M PLUS Rounded 1c","Hiragino Maru Gothic ProN",sans-serif;touch-action:none}' +
    '.site-pause .c{width:min(82vw,300px);background:#fffaf0;color:#2a2238;border-radius:20px;padding:22px 18px 18px;text-align:center;box-shadow:0 14px 40px rgba(0,0,0,.5)}' +
    '.site-pause h2{margin:0 0 16px;font:400 28px/1.1 "Dela Gothic One",sans-serif;letter-spacing:.04em}' +
    '.site-pause button,.site-pause a{display:block;width:100%;box-sizing:border-box;border:0;border-radius:999px;padding:13px 0;margin-top:10px;' +
    'font:800 16px/1 "M PLUS Rounded 1c",sans-serif;cursor:pointer;text-decoration:none}' +
    '.site-pause .r{background:#ffc93c;color:#3a2a00;box-shadow:0 4px 0 #c98f00}' +
    '.site-pause a{background:#ece4f6;color:#4a3d63}' +
    '.site-pause p{margin:12px 0 0;font-size:11px;color:#8a7f99}' +
    '@media (hover:none){.site-pause .k{display:none}}' +
    '.site-hi{margin:10px auto 0;font:800 14px/1.4 "M PLUS Rounded 1c",sans-serif;color:inherit;opacity:.85;min-height:1.4em}' +
    '.site-hi b{font-size:18px}' +
    '.site-hi.new{opacity:1;color:#e8432e;animation:sitehi .6s ease-in-out infinite alternate}' +
    '@keyframes sitehi{to{transform:scale(1.08)}}' +
    '@media (prefers-reduced-motion:reduce){.site-hi.new{animation:none}}';
  document.head.appendChild(st);

  /* ---------- 時間を止める仕組み ---------- */
  var paused = false, pStart = 0, offset = 0, held = [];
  var rawNow = performance.now.bind(performance);
  var rawRAF = window.requestAnimationFrame.bind(window);
  var rawST = window.setTimeout.bind(window), rawCT = window.clearTimeout.bind(window);
  performance.now = function () { return (paused ? pStart : rawNow()) - offset; };
  window.requestAnimationFrame = function (cb) {
    return rawRAF(function (t) {
      if (paused) { held.push(cb); return; }
      cb(t - offset);
    });
  };
  var timers = {}, seq = 1e6;
  window.setTimeout = function (fn, ms) {
    if (typeof fn !== 'function') return rawST.apply(window, arguments);
    var args = [].slice.call(arguments, 2), id = ++seq, r = { fn: fn, args: args };
    ms = +ms || 0;
    function arm(wait) {
      r.due = rawNow() + wait;
      r.h = rawST(function () { delete timers[id]; r.fn.apply(window, r.args); }, wait);
    }
    r.arm = arm;
    if (paused) r.left = ms; else arm(ms);
    timers[id] = r;
    return id;
  };
  window.clearTimeout = function (id) {
    var r = timers[id];
    if (r) { if (r.h != null) rawCT(r.h); delete timers[id]; } else rawCT(id);
  };
  function freeze() {
    paused = true; pStart = rawNow();
    for (var k in timers) { var r = timers[k]; if (r.h != null) { rawCT(r.h); r.h = null; r.left = Math.max(0, r.due - rawNow()); } }
  }
  function thaw() {
    offset += rawNow() - pStart; paused = false;
    var q = held; held = [];
    q.forEach(function (cb) { rawRAF(function (t) { cb(t - offset); }); });
    for (var k in timers) { var r = timers[k]; if (r.h == null) r.arm(r.left || 0); }
  }

  /* ---------- ポーズ画面 ---------- */
  // 各ゲームのコード内で window.__sitePlaying を定義している
  var playing = function () { return typeof window.__sitePlaying === 'function' && window.__sitePlaying(); };
  var pbtn = document.createElement('button'), pov = null;
  pbtn.className = 'site-pbtn'; pbtn.setAttribute('aria-label', 'ポーズ');
  pbtn.innerHTML = '<i></i><i></i>';
  pbtn.style.cssText = d.pause || 'top:10px;left:10px';
  ['pointerdown', 'touchstart', 'mousedown'].forEach(function (ev) {
    pbtn.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: true });
  });
  pbtn.addEventListener('click', function (e) { e.stopPropagation(); pause(); });
  document.body.appendChild(pbtn);

  function pause() {
    if (paused || !playing()) return;
    freeze();
    pov = document.createElement('div');
    pov.className = 'site-pause';
    pov.innerHTML = '<div class="c" role="dialog" aria-label="ポーズ"><h2>ポーズ</h2>' +
      '<button class="r" type="button">つづける</button><a href="' + HOME + '">トップに戻る</a>' +
      '<p class="k">Esc キーでも再開できます</p></div>';
    ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup', 'click'].forEach(function (ev) {
      pov.addEventListener(ev, function (e) { e.stopPropagation(); });
    });
    pov.querySelector('.r').addEventListener('click', resume);
    document.body.appendChild(pov);
    pbtn.classList.remove('on');
    pov.querySelector('.r').focus();
  }
  function resume() {
    if (!paused) return;
    if (pov) { pov.remove(); pov = null; }
    thaw();
  }
  window.addEventListener('keydown', function (e) {
    if (paused) {
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') resume();
      if (!(pov && pov.contains(e.target))) { e.stopImmediatePropagation(); e.preventDefault(); }
      return;
    }
    if ((e.key === 'Escape' || e.key === 'p' || e.key === 'P') && playing()) { e.stopImmediatePropagation(); pause(); }
  }, true);
  document.addEventListener('visibilitychange', function () { if (document.hidden) pause(); });
  // data-near: ゲーム側の既存ボタンの左隣にポーズボタンを置く
  function place() {
    var n = d.near && document.querySelector(d.near);
    if (!n) return;
    var r = n.getBoundingClientRect();
    if (!r.width) return;
    pbtn.style.top = (r.top + r.height / 2 - 20) + 'px';
    pbtn.style.left = (r.left - 48) + 'px';
  }
  (function watch() {
    var on = !paused && playing();
    if (on) place();
    pbtn.classList.toggle('on', on);
    rawST(watch, 250);
  })();
  window.addEventListener('resize', place);

  /* ---------- ゲームオーバー画面 ---------- */
  function decorate(tries) {
    var btn = d.retry && document.querySelector(d.retry);
    if (!btn || btn.offsetParent === null) {
      if (tries > 0) rawST(function () { decorate(tries - 1); }, 150);
      return;
    }
    if (btn.dataset.siteDone === String(overN)) return;   // 同じゲームオーバーで二重に飾らない
    btn.dataset.siteDone = String(overN);
    btn.textContent = 'コンティニュー';
    // ボタンが横並びの枠（ボタン2個以上の横方向 flex）に入っている場合は枠ごと基準にする
    var par = btn.parentElement, cs = getComputedStyle(par);
    var isRow = /flex/.test(cs.display) && !/column/.test(cs.flexDirection) &&
      par.querySelectorAll(':scope > button, :scope > a').length > 1;
    var anchor = isRow ? par : btn;
    var old = anchor.parentElement.querySelectorAll(':scope > .site-ad, :scope > .site-top, :scope > .site-post, :scope > .site-lad, :scope > .site-hi');
    for (var i = 0; i < old.length; i++) old[i].remove();
    titleLadder(anchor);
    if (window.ADS.mode !== 'off') {
      var ad = document.createElement('div');
      ad.className = 'site-ad';
      if (window.ADS.mode === 'preview') ad.innerHTML = '<b>ゲームオーバー画面の広告枠</b>320×100 バナー';
      anchor.parentElement.insertBefore(ad, anchor);
      if (window.ADS.mode === 'live' && typeof window.ADS.renderInline === 'function') window.ADS.renderInline(ad);
    }
    var top = document.createElement('a');
    top.className = 'site-top'; top.href = HOME; top.textContent = 'トップに戻る';
    anchor.parentElement.insertBefore(top, anchor.nextSibling);
    // 結果をXにポスト
    var post = document.createElement('a');
    post.className = 'site-post'; post.target = '_blank'; post.rel = 'noopener';
    post.innerHTML = '<b>X</b>でポスト';
    post.href = postUrl();
    anchor.parentElement.insertBefore(post, top);
    rankTab(anchor);
    reportScore(anchor);
  }

  // ランキング：config.js の window.RANK.mode が 'off' 以外のときだけ。称号一覧とタブで切り替える。中身は rank.js
  // 値はゲームの window.__siteRank()（{ v, asc } … asc:true は小さいほど上位）、なければ __siteScore()
  // 名前の入力欄は、このブラウザでの自己ベストを更新したときだけ出す
  function rankTab(anchor) {
    var R = window.RANK; if (!R || !R.mode || R.mode === 'off' || !d.game) return;
    if (R.only && R.only.indexOf(d.game) < 0) return;   // 試験中：only に書いたゲームだけ
    var o = rankValue();
    if (!o || !(o.v >= 0)) return;
    o.asc = !!o.asc; o.game = d.game; o.defaults = o.defaults || []; o.fmt = o.fmt || fmt;
    // 自己ベスト判定
    var key = 'site-best-' + d.game, prev = null;
    try { var sv = localStorage.getItem(key); if (sv != null) prev = +sv; } catch (e) {}
    o.isBest = o.v > 0 && (prev == null || (o.asc ? o.v < prev : o.v > prev));
    if (o.isBest) { try { localStorage.setItem(key, o.v); } catch (e) {} }
    o.best = o.isBest ? o.v : prev;
    var box = anchor.parentElement, lad = box.querySelector(':scope > .site-lad');
    if (!lad) {   // ゲーム側で称号一覧を出しているとき：ランキングだけの枠を作る
      lad = document.createElement('div'); lad.className = 'site-lad';
      box.insertBefore(lad, anchor);
    }
    var titlesHTML = lad.innerHTML.replace(/<h4>[^<]*<\/h4>/, '');
    lad.innerHTML = '<div class="site-tabs">' + (titlesHTML ? '<button type="button" class="site-tab" data-t="t">称号</button>' : '') +
      '<button type="button" class="site-tab" data-t="r">ランキング' + (o.isBest ? '<em>NEW</em>' : '') + '</button></div>' +
      (titlesHTML ? '<div class="site-pane" data-p="t">' + titlesHTML + '</div>' : '') + '<div class="site-pane" data-p="r"></div>';
    var loaded = false;
    function show(t) {
      [].forEach.call(lad.querySelectorAll('.site-tab'), function (b) { b.classList.toggle('on', b.dataset.t === t); });
      [].forEach.call(lad.querySelectorAll('.site-pane'), function (p) { p.hidden = p.dataset.p !== t; });
      if (t === 'r' && !loaded) { loaded = true; withRank(function () { window.SiteRank.mount(lad.querySelector('[data-p="r"]'), o); }); }
    }
    [].forEach.call(lad.querySelectorAll('.site-tab'), function (b) { b.onclick = function () { show(b.dataset.t); }; });
    show(o.isBest || !titlesHTML ? 'r' : 't');   // 自己ベストのときはランキングを先に見せる
  }
  // ランキングで比べる値：
  //  1) ゲームが window.__siteRank() を持っていればそれ（{ v, asc, fmt, defaults }）… 四駆のタイムなど
  //  2) 点数（__siteScore）があれば点数
  //  3) 点数のないゲームはランキングなし（称号一覧だけ）
  //  初期の「ほかんこ」の記録：称号の境目が点数と同じものさしのときだけ使う
  function rankValue() {
    if (typeof window.__siteRank === 'function') return window.__siteRank();
    var T = null; try { T = typeof window.__siteTitles === 'function' ? window.__siteTitles() : null; } catch (e) {}
    var num = T && typeof T.v === 'number' && T.list && T.list.every(function (r) { return typeof r[0] === 'number'; });
    var th = num ? T.list.map(function (r) { return r[0]; }).filter(function (v) { return v > 0; }) : [];
    var u = (T && T.unit) || '';
    if (typeof window.__siteScore === 'function') {
      var sc = Math.floor(Number(window.__siteScore()) || 0), defs = [];
      if (num && sc > 0) {
        if (d.unit === 'sec' && Math.abs(sc - T.v * 100) <= 1) defs = th.map(function (v) { return v * 100; });
        else if (d.unit !== 'sec' && sc === Math.floor(T.v)) defs = th;
      }
      var f = d.unit === 'sec' ? fmt : defs.length && u ? function (v) { return Number(v).toLocaleString() + u; } : function (v) { return Number(v).toLocaleString() + '点'; };
      return { v: sc, fmt: f, defaults: defs };
    }
    return null;
  }
  function withRank(cb) {
    if (window.SiteRank) return cb();
    var sc = document.createElement('script');
    sc.src = (me && me.src ? me.src.replace(/site\.js(\?.*)?$/, '') : '../../js/') + 'rank.js';
    sc.onload = cb; document.head.appendChild(sc);
  }

  // 称号の一覧：今回の称号を光らせる。まだ取ったことのない上の称号は「？？？？」にしておく
  function titleLadder(anchor) {
    if (typeof window.__siteTitles !== 'function') return;
    var box = anchor.parentElement;
    if (box.querySelector('.lad, .site-lad')) return;   // ゲーム側で一覧を出しているときはそのまま
    var T = window.__siteTitles(); if (!T || !T.list || !T.list.length) return;
    var cur = T.cur;
    if (cur == null) { cur = T.list.length - 1; for (var i = 0; i < T.list.length; i++) if (T.v >= T.list[i][0]) { cur = i; break; } }
    var key = 'site-titles-' + d.game, bestI = cur;
    try { var sv = localStorage.getItem(key); if (sv != null && +sv < bestI) bestI = +sv; localStorage.setItem(key, bestI); } catch (e) {}
    var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    var rows = T.list.map(function (r, i) {
      var name = i >= bestI || i === cur ? r[1] : '？？？？';
      var need = r[2] != null ? r[2] : (r[0] <= 0 ? 'はじめから' : Number(r[0]).toLocaleString() + (T.unit || '') + '〜');
      return '<li class="' + (i === cur ? 'on' : '') + '"><span>' + esc(name) + '</span><small>' + esc(need) + '</small></li>';
    }).join('');
    var el = document.createElement('div');
    el.className = 'site-lad';
    el.innerHTML = '<h4>称号一覧</h4><ul>' + rows + '</ul>';
    box.insertBefore(el, anchor);
  }

  // スコアの見せ方（data-unit="sec" のゲームは 1/100 秒単位で持っている）
  function fmt(v) { return d.unit === 'sec' ? (v / 100).toFixed(2) + '秒' : Number(v).toLocaleString(); }
  function postUrl() {
    var name = document.title.split(' ｜')[0];
    var sc = typeof window.__siteScore === 'function' ? Math.floor(Number(window.__siteScore()) || 0) : 0;
    var custom = typeof window.__sitePostText === 'function' ? window.__sitePostText() : null;
    var text = custom ? custom : sc <= 0 ? '「' + name + '」で遊んだ！'
      : d.unit === 'sec' ? '「' + name + '」で ' + fmt(sc) + ' 耐えた！' : '「' + name + '」で ' + fmt(sc) + ' 点とった！';
    // ページのURLは「…/index.html」を省いた形にそろえ、Xにカード画像を新しく取りに行かせる目印を付ける
    var url = location.origin + location.pathname.replace(/index\.html$/, '') + '?from=x';
    return 'https://x.com/intent/post?text=' + encodeURIComponent(text) + '&url=' + encodeURIComponent(url) + '&hashtags=' + encodeURIComponent('ミニゲーム保管庫');
  }

  /* ---------- 世界記録とプレイ回数（サーバーがあるときだけ動く） ---------- */
  var GAME = d.game, API = window.SITE_API && window.SITE_API.url;
  function post(body) {
    return fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive: true })
      .then(function (r) { return r.json(); });
  }
  // 各ゲームのスタート時に呼ばれる：ピックアップ用にプレイ回数を数える
  window.__siteStart = function () {
    rankSent = null;
    if (!GAME || !API) return;
    post({ game: GAME, type: 'start' }).catch(function () {});
  };
  // ゲームオーバー時：スコアを送って世界記録を表示
  function reportScore(anchor) {
    if (!GAME || !API || typeof window.__siteScore !== 'function') return;
    var score = Math.floor(Number(window.__siteScore()) || 0);
    var box = anchor.parentElement, old = box.querySelector(':scope > .site-hi');
    if (old) old.remove();
    var el = document.createElement('div');
    el.className = 'site-hi';
    box.insertBefore(el, box.querySelector(':scope > .site-ad') || anchor);
    var p = score > 0 ? post({ game: GAME, type: 'score', score: score })
                      : fetch(API, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) { return { high: j.high && j.high[GAME], updated: false }; });
    p.then(function (j) {
      if (!j || !j.high) return;
      if (j.updated) { el.classList.add('new'); el.innerHTML = '世界記録更新！ <b>' + fmt(j.high) + '</b>'; }
      else el.innerHTML = '世界記録 <b>' + fmt(j.high) + '</b>';
    }).catch(function () { el.remove(); });
  }

  // 各ゲームの終了関数の先頭から呼ばれる
  var overN = 0;
  window.__siteOver = function () {
    overN++;
    if (paused) resume();
    rawST(function () { decorate(20); }, +d.delay || 60);
  };
})();
