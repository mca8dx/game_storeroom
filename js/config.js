// サイト全体の設定。ここだけ書き換えればOK
// 広告：'off'（出さない）／'preview'（位置確認用の仮枠）／'live'（本番。AdSense審査通過後）
window.ADS = { mode: 'off' };
// 世界記録とピックアップのサーバー。空のあいだは機能が止まる
// 例: 'https://2026121613240213077648.onamaeweb.jp/api/stats.php'
window.SITE_API = { url: '' };
// ランキング：'off'（出さない）／'mock'（この端末だけの仮ランキング・見た目確認用）／'firebase'／'server'（SITE_API のサーバー）
window.RANK = { mode: 'firebase', firebase: { apiKey: 'AIzaSyCDYYpPb5P01EdNzDKIPapmQCXYy8zbA_I', projectId: 'mca8dx-rank' } };
