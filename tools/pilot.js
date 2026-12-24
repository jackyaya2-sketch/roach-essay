// 檢查用：在網頁裡用「搖桿」玩的機器人。它只能照鏡頭的方向推搖桿，跟真人一樣，所以能檢查鏡頭好不好控制。
import { Bot } from './bots.mjs';
export function pilot(o = {}) {
  const d = window.dbg, bot = new Bot({ react: 0.35, care: 0.8, goof: 0, panic: 0.1, ...o }), I = d.input, old = I.read.bind(I), log = { t: 0, turn: [], flips: 0, n: 0, days: [], ends: [] }; let sx = 0, sy = 0, py = 0, pt = 0, day = -1; const think = bot.think.bind(bot); bot.think = q => (bot.lastCmd = think(q));
  I.read = () => {
    const g = d.game, r = g.roach, c = d.view.cam, s = old(); if (g.phase !== 'play') return { x: 0, y: 0, mag: 0, fly: false, hold: false, lookX: 0, lookY: 0 }; if (g.day !== day) { day = g.day; bot.reset(); }
    const w = bot.think(g), climb = r.mode === 'climb' && r.n.y < 0.5; let x, y; if (climb) { x = w.x * r.n.z - w.z * r.n.x; y = w.y; } else { const a = c.yaw + c.turn, sn = Math.sin(a), cs = Math.cos(a); y = w.x * sn + w.z * cs; x = -w.x * cs + w.z * sn; if (c.mirror) y = y < 0 ? -y : y; }
    const l = Math.hypot(x, y) || 1, m = w.power || 0; x = x / l * m; y = y / l * m; sx += (x - sx) * 0.3; sy += (y - sy) * 0.3; const mag = Math.min(1, Math.hypot(sx, sy)), q = mag || 1;   // 手指移動要一點時間
    const dt = 1 / 60, yaw = c.yaw, dy = Math.abs(((yaw - py + Math.PI * 3) % (Math.PI * 2)) - Math.PI) / dt * 57.3; py = yaw; log.n++; if (log.n > 2) { log.turn.push(dy); if (Math.abs(c.turn) > 2.6 && pt < 1) log.flips++; pt = Math.abs(c.turn); } log.t += dt;
    return { ...s, x: sx / q, y: sy / q, mag, fly: !!w.fly, hold: false };
  };
  const pc = (a, p) => { const b = a.slice().sort((x, y) => x - y); return +(b[Math.floor(b.length * p)] || 0).toFixed(1); };
  return { log, bot, stop: () => { I.read = old; }, report: () => JSON.stringify({ 秒: +log.t.toFixed(1), 天: d.game.day + 1, 階段: d.game.phase, 轉頭中位: pc(log.turn, 0.5), 轉頭九成: pc(log.turn, 0.9), 大翻轉: log.flips, 結局: d.game.result?.end.id }) };
}
// 每隔 gap 秒拍一張，拼成一張圖
export function film(n = 12, gap = 1, cols = 4, when = () => true) {
  const d = window.dbg, V = d.view, box = document.createElement('canvas'); document.querySelector('#film')?.remove(); box.id = 'film'; const rows = Math.ceil(n / cols), W = innerWidth * 2, H = innerHeight * 2, w = Math.floor(W / cols), h = Math.floor(H / rows); box.width = W; box.height = H; box.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:99;display:none'; document.body.append(box); const x = box.getContext('2d'); let i = 0, t0 = d.game.time - gap, day = d.game.day, ok; const done = new Promise(r => { ok = r; });
  V.after = () => { const g = d.game; if (g.day !== day) { day = g.day; t0 = -gap; } if (i >= n || g.time - t0 < gap || !when(g)) return; t0 = g.time; const c = V.R.domElement, k = Math.max(w / c.width, h / c.height), sw = w / k, sh = h / k, X = (i % cols) * w, Y = Math.floor(i / cols) * h; x.drawImage(c, (c.width - sw) / 2, (c.height - sh) / 2, sw, sh, X, Y, w, h); const m = V.gran.headPos(V.v.clone()), p = V.project(m.x, m.y, m.z); x.font = '22px sans-serif'; x.lineWidth = 5; x.strokeStyle = '#000'; x.fillStyle = '#fff'; const s = `${g.time.toFixed(1)}s ${g.gran.state} ${g.gran.mark}${p.behind ? '(後)' : ''}`; x.strokeText(s, X + 6, Y + 26); x.fillText(s, X + 6, Y + 26); x.strokeText(d.hud.cur?.text || '', X + 6, Y + 52); x.fillText(d.hud.cur?.text || '', X + 6, Y + 52); if (++i >= n) { V.after = null; ok('ok'); } };
  return { box, done, show: () => { box.style.display = ''; }, hide: () => { box.style.display = 'none'; } };
}
// 自動按「下一天」「再寫一篇」
export function auto() { const t = setInterval(() => { for (const id of ['#next', '#again']) { const b = document.querySelector(id); if (!b.closest('.screen').hidden && !b.closest('#over') || id === '#again' && !b.closest('.screen').hidden && window.autoAgain) b.click(); } }, 400); return () => clearInterval(t); }
// 躲好不動，等她趴下來
export async function hide(x, z, yaw, gx, gz, n = 6, gap = 0.5) { const d = window.dbg, L = await import('/tools/look.js'); document.querySelector('#film')?.remove(); L.scene(x, 0, z, yaw, gx, gz, 'walk'); const g = d.game.gran; g.last = { x, y: 0, z }; g.set('peek', 3.4); g.say?.('peek'); d.view.cam.rest = 0; const f = film(n, gap, 3); await Promise.race([f.done, L.zz(9000)]); f.show(); d.state = 'menu'; return L.snap(); }
export async function run(day, o, n, gap, cols, when, max = 45) { const d = window.dbg; document.querySelector('#film')?.remove(); if (day != null) { d.begin(); d.game.openDay(day); d.game.events.length = 0; d.view.day(day, d.game); d.view.cam.reset(0); } const p = pilot(o), f = film(n, gap, cols, when), stop = auto(); await Promise.race([f.done, new Promise(r => setTimeout(r, max * 1000))]); stop(); f.show(); p.stop(); d.state = 'menu'; return p.report(); }
