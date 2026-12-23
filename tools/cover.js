// 檢查和製作用：把標題畫面的第一格存成封面圖（等待時先看到的圖、傳到 LINE 的預覽圖）
export async function covers(post) {
  const d = window.dbg, V = d.view, R = V.R, c = V.cam, out = {}; V.hold = false; d.state = 'menu'; d.game.openDay(0); V.day(0, d.game); d.game.roach.reset([-108, 0, -121], 0.66); V.roach.reset(); V.gran.reset();
  const shot = async (n, w, h, q, over) => {
    R.setPixelRatio(1); R.setSize(w, h, false); c.c.aspect = w / h; c.snap = true; V.w = w; V.h = h; V.ex = 0; for (let i = 0; i < 3; i++) V.frame(d.game, 0.0001, { title: 1, ...(over?.o || {}) }); if (over?.cam) { over.cam(c.c); R.render(V.scene, c.c); }
    const k = document.createElement('canvas'); k.width = w; k.height = h; const x = k.getContext('2d'); x.drawImage(R.domElement, 0, 0); over?.draw?.(x, w, h); const b = await new Promise(r => k.toBlob(r, 'image/jpeg', q)); await fetch(post + n, { method: 'POST', body: new Blob([b], { type: 'text/plain' }) }); out[n] = b.size;
  };
  await shot('cover-p.jpg', 600, 1300, 0.62); await shot('cover-w.jpg', 1280, 800, 0.62);
  await shot('share.jpg', 1200, 630, 0.86, { cam: q => { q.fov = 64; q.position.set(-1.185, 0.052, -1.305); q.lookAt(-0.785, 0.118, -1.025); q.updateProjectionMatrix(); q.updateMatrixWorld(); }, draw: (x, w, h) => {
    const s = 112, W = s * 4 + 36, H = s * 2 + 36; x.save(); x.translate(46, 44); x.rotate(-0.035); x.shadowColor = 'rgba(30,20,5,.45)'; x.shadowBlur = 34; x.shadowOffsetY = 10; x.fillStyle = '#fffef7'; x.beginPath(); x.roundRect(0, 0, W, H, 8); x.fill(); x.shadowColor = 'transparent'; x.translate(18, 18); x.strokeStyle = '#8ec7a4'; x.lineWidth = 3; x.font = `${s * 0.82}px Iansui`; x.textAlign = 'center'; x.textBaseline = 'middle';
    [...'假如我是一隻蟑螂'].forEach((ch, i) => { const X = (i % 4) * s, Y = Math.floor(i / 4) * s; x.strokeRect(X, Y, s, s); x.fillStyle = '#2b3040'; x.fillText(ch, X + s / 2, Y + s * 0.53); }); x.restore(); } });
  // 網頁小圖示：家裡的蟑螂大頭
  { V.shelf.visible = false; d.game.roach.reset([-161.5, 0, -246], 0.12); V.roach.reset(); R.setPixelRatio(1); R.setSize(384, 384, false); V.w = V.h = 384; V.ex = 0; for (let i = 0; i < 24; i++) V.frame(d.game, 1 / 60, { home: 1 }); const q = c.c; q.aspect = 1; q.fov = 30; q.position.set(-1.61, 0.034, -2.355); q.lookAt(-1.613, 0.0185, -2.45); q.updateProjectionMatrix(); q.updateMatrixWorld(); R.render(V.scene, q); const k = document.createElement('canvas'); k.width = k.height = 180; const x = k.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(R.domElement, 0, 0, 180, 180); const b = await new Promise(r => k.toBlob(r, 'image/png')); await fetch(post + 'icon.png', { method: 'POST', body: new Blob([b], { type: 'text/plain' }) }); out['icon.png'] = b.size; V.shelf.visible = true; }
  V.resize(); c.snap = true; d.state = 'title'; return out;
}
