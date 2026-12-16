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
// ここを 'live' に変えると広告が出る（AdSense 審査通過後）。'preview' は位置確認用の仮枠
window.ADS = window.ADS || { mode: 'off' };
// ランキングのサーバー（お名前.comのレンタルサーバーに置いた ranking.php）
// サーバーの準備ができるまでは空にしておく（空のあいだランキングは出ない）
// 例: 'https://2026121613240213077648.onamaeweb.jp/ranking/ranking.php'
window.SITE_RANK = window.SITE_RANK || { api: '' };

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
    '.site-rk{position:fixed;inset:0;z-index:2147483002;display:flex;align-items:center;justify-content:center;background:rgba(8,8,22,.72);' +
    'font-family:"M PLUS Rounded 1c","Hiragino Maru Gothic ProN",sans-serif;padding:16px}' +
    '.site-rk .c{width:min(92vw,340px);max-height:88vh;overflow:auto;background:#fffaf0;color:#2a2238;border-radius:20px;padding:18px 16px 16px;text-align:center;box-shadow:0 14px 40px rgba(0,0,0,.5)}' +
    '.site-rk h2{margin:0 0 4px;font:400 26px/1.15 "Dela Gothic One",sans-serif;letter-spacing:.03em}' +
    '.site-rk .nr{color:#e8432e;animation:rkb .6s ease-in-out infinite alternate}' +
    '@keyframes rkb{from{transform:scale(1)}to{transform:scale(1.06)}}' +
    '@media (prefers-reduced-motion:reduce){.site-rk .nr{animation:none}}' +
    '.site-rk .sc{font:800 15px/1.4 inherit;margin:2px 0 12px;color:#5f5a72}' +
    '.site-rk .sc b{font-size:22px;color:#2a2238}' +
    '.site-rk input{width:100%;box-sizing:border-box;font:800 18px/1 "M PLUS Rounded 1c",sans-serif;text-align:center;padding:12px;border:2px solid #2a2238;border-radius:12px;background:#fff;color:#2a2238}' +
    '.site-rk .hint{font-size:11px;color:#8a7f99;margin:6px 0 0}' +
    '.site-rk .err{font-size:12px;color:#d0342c;min-height:1.4em;margin:6px 0 0}' +
    '.site-rk button{display:block;width:100%;box-sizing:border-box;border:0;border-radius:999px;padding:13px 0;margin-top:10px;font:800 16px/1 "M PLUS Rounded 1c",sans-serif;cursor:pointer}' +
    '.site-rk .p{background:#ffc93c;color:#3a2a00;box-shadow:0 4px 0 #c98f00}' +
    '.site-rk .s{background:#ece4f6;color:#4a3d63}' +
    '.site-rk button[disabled]{opacity:.6;cursor:default}' +
    '.site-rk ol{list-style:none;margin:8px 0 4px;padding:0;text-align:left}' +
    '.site-rk li{display:grid;grid-template-columns:2.2em 1fr auto;gap:8px;align-items:center;padding:7px 10px;border-radius:10px;font-weight:800;font-size:15px}' +
    '.site-rk li:nth-child(odd){background:#f3eee4}' +
    '.site-rk li.me{background:#ffe08a;outline:2px solid #2a2238}' +
    '.site-rk li .r{font-family:"Dela Gothic One",sans-serif;font-weight:400;color:#8a7f99}' +
    '.site-rk li:nth-child(1) .r{color:#d4a100}.site-rk li:nth-child(2) .r{color:#8e9aa8}.site-rk li:nth-child(3) .r{color:#b8733a}' +
    '.site-rk li .n{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.site-rk li .v{font-variant-numeric:tabular-nums}' +
    '.site-rk .msg{font-size:13px;color:#5f5a72;margin:10px 0}' +
    '.site-rk .you{font-weight:800;margin:0 0 4px}';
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
    if (rkOpen) { e.stopImmediatePropagation(); if (e.key === 'Escape') closeRank(); return; }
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
    if (btn.dataset.siteDone) return;
    btn.dataset.siteDone = '1';
    btn.textContent = 'コンティニュー';
    // ボタンが横並びの枠（ボタン2個以上の横方向 flex）に入っている場合は枠ごと基準にする
    var par = btn.parentElement, cs = getComputedStyle(par);
    var isRow = /flex/.test(cs.display) && !/column/.test(cs.flexDirection) &&
      par.querySelectorAll(':scope > button, :scope > a').length > 1;
    var anchor = isRow ? par : btn;
    var old = anchor.parentElement.querySelectorAll(':scope > .site-ad, :scope > .site-top');
    for (var i = 0; i < old.length; i++) old[i].remove();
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
    rankAfterGame(top);
  }

  /* ---------- ランキング ---------- */
  var GAME = d.game, API = window.SITE_RANK && window.SITE_RANK.api, rkOpen = false, rkEl = null;
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function esc(t) { var x = document.createElement('span'); x.textContent = String(t); return x.innerHTML; }
  function closeRank() { if (rkEl) rkEl.remove(); rkEl = null; rkOpen = false; }
  function openRank(html) {
    closeRank(); rkOpen = true;
    rkEl = document.createElement('div'); rkEl.className = 'site-rk';
    rkEl.innerHTML = '<div class="c" role="dialog" aria-label="ランキング">' + html + '</div>';
    ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup', 'click'].forEach(function (ev) {
      rkEl.addEventListener(ev, function (e) { e.stopPropagation(); });
    });
    document.body.appendChild(rkEl);
    return rkEl;
  }
  function listHtml(top, meId) {
    if (!top || !top.length) return '<p class="msg">まだ記録がありません。<br>最初の名前を刻もう！</p>';
    return '<ol>' + top.map(function (r, i) {
      return '<li' + (r.id === meId ? ' class="me"' : '') + '><span class="r">' + (i + 1) + '</span><span class="n">' + esc(r.name) +
        '</span><span class="v">' + Number(r.score).toLocaleString() + '</span></li>';
    }).join('') + '</ol>';
  }
  function showBoard(top, meId, rank) {
    var el = openRank('<h2>ランキング</h2>' +
      (rank ? '<p class="you">あなたは <b>' + rank + '位</b>' + (rank > 10 ? '（トップ10の外）' : '') + '</p>' : '') +
      listHtml(top, meId) + '<button class="s" type="button">閉じる</button>');
    el.querySelector('.s').addEventListener('click', closeRank);
  }
  function loadBoard() {
    var el = openRank('<h2>ランキング</h2><p class="msg">読み込み中…</p>');
    fetch(API + '?game=' + encodeURIComponent(GAME), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (rkEl === el) showBoard(j.top || []); })
      .catch(function () {
        if (rkEl !== el) return;
        el.querySelector('.c').innerHTML = '<h2>ランキング</h2><p class="msg">ランキングを読み込めませんでした。</p><button class="s" type="button">閉じる</button>';
        el.querySelector('.s').addEventListener('click', closeRank);
      });
  }
  function askName(score) {
    var saved = ls('site_rank_name') || '';
    var el = openRank('<h2 class="nr">NEW RECORD!</h2><p class="sc">このブラウザの最高記録<br><b>' + score.toLocaleString() + '</b></p>' +
      '<input type="text" id="rkname" maxlength="8" autocomplete="nickname" enterkeyhint="send" placeholder="なまえ（8文字まで）" value="' + esc(saved) + '">' +
      '<p class="err" id="rkerr"></p>' +
      '<button class="p" type="button" id="rksend">ランキングに載せる</button><button class="s" type="button" id="rkskip">載せない</button>');
    var inp = el.querySelector('#rkname'), err = el.querySelector('#rkerr'), btn = el.querySelector('#rksend');
    function send() {
      var name = inp.value.replace(/\s+/g, ' ').trim();
      if (!name) { err.textContent = '名前を入れてください'; inp.focus(); return; }
      if (Array.from(name).length > 8) { err.textContent = '名前は8文字までです'; return; }
      btn.disabled = true; btn.textContent = '送信中…'; err.textContent = '';
      fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ game: GAME, name: name, score: score }) })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (x) {
          if (!x.ok) throw new Error((x.j && x.j.message) || '送信できませんでした');
          ls('site_rank_name', name);
          showBoard(x.j.top, x.j.id, x.j.rank);
        })
        .catch(function (e) {
          btn.disabled = false; btn.textContent = 'ランキングに載せる';
          err.textContent = (e && e.message && !/fetch|network/i.test(e.message)) ? e.message : '送信できませんでした。通信状態を確認してください';
        });
    }
    btn.addEventListener('click', send);
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.isComposing) send(); });
    el.querySelector('#rkskip').addEventListener('click', closeRank);
    setTimeout(function () { try { inp.focus({ preventScroll: true }); } catch (e) {} }, 50);
  }
  function rankAfterGame(after) {
    if (!GAME || !API || typeof window.__siteScore !== 'function') return;
    var b = document.createElement('a');
    b.className = 'site-top site-rank'; b.href = '#'; b.textContent = 'ランキングを見る';
    b.addEventListener('click', function (e) { e.preventDefault(); loadBoard(); });
    after.parentElement.insertBefore(b, after);
    var score = Math.floor(Number(window.__siteScore()) || 0);
    var key = 'site_best_' + GAME, best = Number(ls(key)) || 0;
    if (score > 0 && score > best) { ls(key, String(score)); askName(score); }
  }
  // 各ゲームの終了関数の先頭から呼ばれる
  window.__siteOver = function () {
    if (paused) resume();
    rawST(function () { decorate(20); }, +d.delay || 60);
  };
})();
