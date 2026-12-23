// 阿嬤家的廚房（畫面）。位置跟 map.js 的 AT 一致；單位公尺。
// pieces() 只產生形狀，不碰瀏覽器，所以 tools/bake.mjs 可以在電腦上先把光算好。
import { THREE } from './core.js';
import { Kit, P, mt, tone, soft, lathe, cyl, ball, tube, slab, rrect, sheet, surf, leaf, seeded, CLOTH, SPECK, WEAVE, TILE, WOOD, PIC } from './kit.js';
import * as F from './furniture.js';
import { AT } from './map.js';
const PI = Math.PI, HP = PI / 2, TAU = PI * 2, W = 2.1, D = 2.6, H = 2.7, c = v => v / 100, lerp = (a, b, t) => a + (b - a) * t;
const WIN = (col, e) => ({ c: col, r: 0.5, m: 0, d: 0, e, lamp: 1 });   // 窗外的天色：亮度跟著白天晚上變
export const SUNWIN = { z0: -0.55, z1: 0.75, y0: 0.95, y1: 2.2 }, SUNDIR = [1, 0.62, 0.12], BULB = [0, 2.6, 0.1, 0.24];
// 貼圖的位置（draw.js 會照這個畫）
export const PICS = { spring: [0, 0, 0.25, 0.25], fu: [0.25, 0, 0.25, 0.25], award: [0.5, 0, 0.36, 0.25], c1: [0.86, 0, 0.07, 0.5], c2: [0.93, 0, 0.07, 0.5], news: [0, 0.25, 0.3, 0.22], kid: [0.3, 0.25, 0.22, 0.22], note: [0.52, 0.25, 0.17, 0.17], tv: [0.69, 0.25, 0.17, 0.13], env: [0, 0.47, 0.25, 0.125], page: [0.25, 0.47, 0.25, 0.18], match: [0.5, 0.42, 0.18, 0.06], stamp1: [0.5, 0.48, 0.09, 0.115], stamp2: [0.59, 0.48, 0.11, 0.09], rice: [0.7, 0.38, 0.16, 0.2], cal: [0, 0.65, 0.25, 0.345], photo: [0.25, 0.65, 0.17, 0.125], lunch: [0.42, 0.6, 0.2, 0.2], mark: [0.62, 0.6, 0.12, 0.12] };

export const redStool = (h = 0.462) => {
  const k = new Kit(), m = mt(0xe0382c, 0.38), a = 0.135, b = 0.17; k.add(soft(a * 2 + 0.05, 0.035, a * 2 + 0.05, 0.016, 3), m, 0, h - 0.0175, 0); k.add(cyl(0.022, 0.022, 0.004, 16), tone(m, 0.5), 0, h - 0.003, 0);
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.add(tube([[x * a, h - 0.02, z * a], [x * lerp(a, b, 0.5), h * 0.5, z * lerp(a, b, 0.5)], [x * b, 0, z * b]], t => 0.03 - t * 0.006, 6), m);
  for (const [y, q] of [[h - 0.06, a + 0.004], [h * 0.34, 0.155]]) for (let i = 0; i < 4; i++) { const cc = Math.round(Math.cos(i * HP)), s = Math.round(Math.sin(i * HP)); k.box(cc ? 0.012 : q * 2, y > h * 0.5 ? 0.075 : 0.028, cc ? q * 2 : 0.012, m, cc * q, y, s * q, { r: 0.004 }); } return k;
};
const capK = col => { const k = new Kit(), pts = []; for (let i = 0; i < 84; i++) { const a = i / 84 * TAU, r = 15.6 + (i % 4 < 2 ? 0.9 : -0.5); pts.push([Math.cos(a) * r, Math.sin(a) * r]); } k.add(slab(pts, 5.4, 1.2, true), mt(col, 0.28, { m: 0.35 }), 0, 2.7, 0, { rx: -HP }); k.add(cyl(13.6, 13.6, 0.8, 36, 0.3), mt(0xf4efe2, 0.35), 0, 5.2, 0); return k; };
const buttonK = col => { const k = new Kit(), m = mt(col, 0.32); k.add(lathe([[0, 0], [9.4, 0], [10.4, 1.2], [10, 2.6], [8.2, 2.9], [7.6, 2.1], [0, 1.9]], 26), m); for (const [x, z] of [[2.4, 2.4], [-2.4, 2.4], [2.4, -2.4], [-2.4, -2.4]]) k.add(cyl(1.2, 1.2, 0.5, 10, 0.1), tone(m, 0.35), x, 1.75, z); return k; };
const pencilK = (len = 34, col = 0xf2b52c) => { const k = new Kit(); k.add(cyl(3.6, 3.6, len, 6, 0.2), mt(col, 0.35)); k.add(lathe([[3.6, len], [0.9, len + 9], [0, len + 12]], 16), mt(0xf0d3a2, 0.7)); k.add(lathe([[1, len + 8.6], [0, len + 12.2]], 10), mt(0x2a2a2e, 0.4)); k.add(cyl(3.7, 3.7, 6, 16, 0.3), P.metal, 0, -5, 0); k.add(cyl(3.4, 3.2, 7, 16, 1), mt(0xee8c95, 0.8), 0, -12, 0); return k; };
const lay = (k, q, x, z, ry, y = 0.0036, s = 0.001) => { const t = new Kit(); for (let i = 0; i < q.p.length; i += 3) { t.p.push(q.p[i], -q.p[i + 2], q.p[i + 1]); t.n.push(q.n[i], -q.n[i + 2], q.n[i + 1]); } t.u = q.u; t.c = q.c; t.m = q.m; t.i = q.i; k.put(t, x, y, z, ry, s); };   // 放倒

// 牆上的橫條：只有正面和上緣
const strip = (k, len, h, d, m, y, n) => { k.add(sheet(len, h, n, 1), m, 0, y + h / 2, d); k.add(sheet(len, d, n, 1), m, 0, y + h, d / 2, { rx: -HP }); };
function shell() {
  const k = new Kit(), tileW = mt(0xf4f5ef, 0.46, { d: TILE }), paint = mt(0xfcf3e0, 0.85), band = mt(0x8fb7a5, 0.35), skirt = mt(0xb9a78d, 0.5);
  for (const [len, x, z, ry] of [[W * 2, 0, -D, 0], [D * 2, -W, 0, HP], [D * 2, W, 0, -HP], [W * 2, 0, D, PI]]) { const q = new Kit(); q.add(sheet(len, 1.2, Math.round(len / 0.24), 5), tileW, 0, 0.6, 0, { uv: [0, 0] }); q.add(sheet(len, H - 1.2, Math.round(len / 0.3), 5), paint, 0, 1.2 + (H - 1.2) / 2, 0); strip(q, len, 0.02, 0.012, band, 1.19, 20); strip(q, len, 0.07, 0.01, skirt, 0, 40); k.put(q, x, 0, z, ry); }
  k.add(sheet(W * 2, D * 2, 14, 17), mt(0xfdfaf2, 0.9), 0, H, 0, { rx: HP });
  k.add(lathe([[0, 0.05], [0.2, 0.05], [0.24, 0.02], [0.23, -0.04], [0, -0.075]].reverse(), 34), mt(0xfff6df, 0.4, { e: 1.2 }), BULB[0], H - 0.05, BULB[2]);
  // 右牆的大窗戶（太陽從這裡進來）
  { const { z0, z1, y0, y1 } = SUNWIN, w = z1 - z0, h = y1 - y0, q = new Kit(); q.add(sheet(w, h), WIN(0xe4f1fb, 1.5), 0, 0, 0.008); for (const y of [-h / 2, 0.02, h / 2]) q.box(w + 0.12, 0.05, 0.05, P.white, 0, y, 0.02); for (const x of [-w / 2, 0, w / 2]) q.box(0.05, h, 0.045, P.white, x, 0, 0.02); q.box(w + 0.2, 0.035, 0.13, P.white, 0, -h / 2 - 0.03, 0.05);
    for (let i = 0; i < 11; i++) q.box(0.012, h, 0.012, mt(0x9fb4a8, 0.4, { m: 0.3 }), -w / 2 + 0.06 + i * (w - 0.12) / 10, 0, 0.012); q.add(lathe([[0, 0], [0.05, 0], [0.065, 0.1], [0.058, 0.1], [0, 0.088]], 18), P.clay, 0.42, -h / 2 - 0.012, 0.07); for (let i = 0; i < 12; i++) q.add(leaf(0.17, 0.055, 0.9, { seg: 4 }), i % 2 ? P.leaf : P.leafLight, 0.42, -h / 2 + 0.08, 0.07, { ry: i * 2.4, rx: -1.15 + (i % 4) * 0.25 }); k.put(q, W, (y0 + y1) / 2, (z0 + z1) / 2, -HP); }
  // 流理台上面的小窗
  { const q = new Kit(); q.box(0.96, 0.9, 0.01, WIN(0xe9f6ff, 1.1), 0, 0, 0.012); for (const y of [-0.47, 0.47]) q.box(1.08, 0.05, 0.07, P.white, 0, y, 0.03); for (const x of [-0.52, 0, 0.52]) q.box(0.045, 0.94, 0.05, P.white, x, 0, 0.025); q.on(0.09, 0.09, 0.09, P.clay, 0.36, -0.44, 0.06); for (let i = 0; i < 9; i++) q.add(leaf(0.13, 0.05, 0.8, { seg: 3 }), i % 2 ? P.leaf : P.leafLight, 0.36, -0.35, 0.06, { ry: i * 2.4, rx: -1.1 + (i % 3) * 0.3 }); k.put(q, -0.62, 1.68, -D); }
  // 後門、前面通往客廳的門簾
  { const q = new Kit(), g = mt(0x6f9f8c, 0.5); q.on(0.86, 2.05, 0.03, g, 0, 0, 0.012, { r: 0.006 }); q.on(0.62, 1.0, 0.02, WIN(0xdff0f2, 0.8), 0, 0.85, 0.024, { r: 0.004 }); for (const x of [-0.46, 0.46]) q.on(0.07, 2.12, 0.05, tone(g, 0.82), x, 0, 0.02); q.on(0.99, 0.07, 0.05, tone(g, 0.82), 0, 2.08, 0.02); q.add(ball(0.03, 14, 10), P.brass, -0.34, 0.98, 0.06); q.on(0.6, 0.5, 0.012, tone(g, 0.92), 0, 0.2, 0.026, { r: 0.004 }); k.put(q, W, 0, -1.2, -HP); }
  { const q = new Kit(), wd = P.honey, cl = mt(0x3d6fa8, 0.95, { d: CLOTH }); q.on(0.9, 2.05, 0.02, mt(0x2b2620, 0.9), 0, 0, 0.004); for (const x of [-0.5, 0.5]) q.on(0.09, 2.15, 0.07, wd, x, 0, 0.03); q.on(1.09, 0.09, 0.07, wd, 0, 2.08, 0.03); q.add(tube([[-0.47, 2.0, 0.075], [0.47, 2.0, 0.075]], 0.012, 8), P.brass);
    for (const s of [-1, 1]) { q.add(surf(30, 12, (u, v) => { const x = s * (0.02 + u * 0.44), y = 2.0 - v * 1.35; return [x, y, 0.075 + Math.sin(u * 22) * 0.014 * (0.4 + v * 0.6)]; }, { flip: true }), cl); for (let i = 0; i < 3; i++) q.add(surf(30, 2, (u, v) => { const x = s * (0.02 + u * 0.44), y = 0.78 + i * 0.07 - v * 0.022, w = (2.0 - y) / 1.35; return [x, y, 0.0775 + Math.sin(u * 22) * 0.014 * (0.4 + w * 0.6)]; }, { flip: true }), mt(0xf4efe0, 0.95, { d: CLOTH })); } k.put(q, -0.3, 0, D, PI); }
  // 磨石子地板的銅條
  const br = mt(0xb99a5b, 0.35, { m: 0.6 }); for (const x of [-1.05, 0, 1.05]) k.add(sheet(0.003, D * 2, 1, 40), br, x, 0.0005, 0, { rx: -HP }); for (const z of [-2.1, -1.05, 0, 1.05, 2.1]) k.add(sheet(W * 2, 0.003, 32, 1), br, 0, 0.0006, z, { rx: -HP });
  return k;
}
function back() {
  const k = new Kit(), [fx, fz] = AT.fridge.map(c); k.put(F.fridge(), fx, 0.07, fz); for (const x of [-0.31, 0.31]) for (const z of [-0.27, 0.23]) k.add(cyl(0.028, 0.022, 0.075, 14), P.iron, fx + x, 0, fz + z); k.on(0.74, 0.006, 0.62, mt(0x6e7780, 0.6), fx, 0.0655, fz - 0.01, { r: 0.002 });
  for (const [x, y, col] of [[-0.24, 1.36, 0xe0483a], [-0.02, 1.5, 0x3f9fb8], [0.2, 1.3, 0xf0b93c], [0.16, 1.62, 0x7db35a]]) k.add(cyl(0.016, 0.014, 0.008, 16, 0.002), mt(col, 0.3), fx + x, y, fz + 0.352, { rx: HP });
  { const x = fx + 0.05, y = 1.97, z = fz - 0.055, b = mt(0xc79a5a, 0.85, { d: WEAVE }); k.add(lathe([[0, 0], [0.12, 0], [0.155, 0.075], [0.16, 0.08], [0.148, 0.08], [0.112, 0.01], [0, 0.01]], 30), b, x, y, z); for (let i = 0; i < 8; i++) k.add(ball(0.04, 14, 10), mt([0xf08a24, 0xf49a33][i % 2], 0.45), x + Math.sin(i * 0.9) * (i < 7 ? 0.075 : 0), y + (i < 7 ? 0.055 : 0.105), z + Math.cos(i * 0.9) * (i < 7 ? 0.075 : 0)); k.add(leaf(0.05, 0.025, 0.4, { seg: 3 }), P.leaf, x, y + 0.14, z, { rx: -0.5 }); }
  // 流理台
  const w = 3.18, d = 0.62, h = 0.84, cx = c(AT.counter[0]), cz = c(AT.counter[1]), m = mt(0xa9d3c1, 0.38), n = 6, cw = (w - 0.04) / n, fz2 = d / 2 - 0.02, q = new Kit();
  q.on(w - 0.04, h - 0.1, d - 0.05, tone(m, 0.8), 0, 0.1, -0.015, { r: 0.006 }); q.on(w - 0.04, 0.1, 0.02, mt(0x7a7266, 0.7), 0, 0, 0.12); q.on(w + 0.03, 0.045, d + 0.04, mt(0xefeae0, 0.24, { d: SPECK }), 0, h, 0, { r: 0.012 }); q.on(0.03, h, d - 0.01, m, -w / 2 - 0.005, 0, 0, { r: 0.004 }); for (let i = 1; i <= 3; i++) q.on(0.05, 0.1, 0.05, mt(0x4a4640, 0.7), -w / 2 + 0.05 + i * (w - 0.1) / 3, 0, d / 2 - 0.08);
  for (let i = 0; i < n; i++) { const x = -w / 2 + 0.02 + cw * (i + 0.5); if (i === 1 || i === 4) for (let j = 0; j < 3; j++) { F.panel(q, cw - 0.014, 0.225, x, 0.225 + j * 0.24, fz2, m, { f: 0.035, t: 0.014, inner: tone(m, 0.94) }); F.pull(q, x, 0.225 + j * 0.24, fz2 + 0.012, 0.13, P.brass); } else { F.panel(q, cw - 0.014, h - 0.125, x, 0.1 + (h - 0.115) / 2, fz2, m, { f: 0.05, t: 0.016, inner: tone(m, 0.94) }); F.knob(q, x + (i % 2 ? -1 : 1) * (cw / 2 - 0.06), h - 0.17, fz2 + 0.014, 0.014, P.brass); } }
  { const x = -w / 2 + 0.02 + cw * 2.5; q.add(surf(14, 8, (u, v) => [x - 0.13 + u * 0.26, 0.74 - v * 0.3, fz2 + 0.03 + Math.sin(u * 13) * 0.006 * (0.4 + v)], { flip: true }), mt(0xf2d7c9, 0.95, { d: CLOTH })); q.add(surf(14, 1, (u, v) => [x - 0.13 + u * 0.26, 0.5 - v * 0.02, fz2 + 0.0315 + Math.sin(u * 13) * 0.006 * 1.2], { flip: true }), mt(0xd8574a, 0.95)); q.add(tube([[x - 0.16, 0.742, fz2 + 0.03], [x + 0.16, 0.742, fz2 + 0.03]], 0.005, 6), P.metal); }   // 擦手巾
  const y = h + 0.045, sx = 1.02;
  q.on(0.72, 0.055, 0.46, P.metal, sx, y, 0.02, { r: 0.012 }); q.on(0.66, 0.008, 0.36, P.dark, sx, y + 0.055, -0.01);
  for (const s of [-1, 1]) { q.add(cyl(0.062, 0.05, 0.018, 16), P.iron, sx + s * 0.17, y + 0.062, -0.01); for (let i = 0; i < 4; i++) { const a = i * HP + PI / 4; q.box(0.012, 0.014, 0.09, P.iron, sx + s * 0.17 + Math.sin(a) * 0.075, y + 0.1, -0.01 + Math.cos(a) * 0.075, { ry: a }); } q.add(lathe([[0, 0], [0.024, 0], [0.024, 0.012], [0.018, 0.02], [0, 0.02]], 14), P.black, sx + s * 0.2, y + 0.026, 0.25, { rx: HP }); }
  q.add(lathe([[0, 0], [0.13, 0], [0.145, 0.015], [0.148, 0.15], [0.155, 0.157], [0.138, 0.16], [0.134, 0.13], [0, 0.128]], 30), P.metal, sx - 0.17, y + 0.108, -0.01); q.add(cyl(0.134, 0.134, 0.004, 30, 0), mt(0x6a3413, 0.12), sx - 0.17, y + 0.236, -0.01); for (let i = 0; i < 7; i++) q.add(soft(0.045, 0.03, 0.04, 0.01, 2), i % 3 ? mt(0x9a5a2c, 0.3) : mt(0xf0dcb4, 0.35), sx - 0.17 + Math.sin(i * 2.2) * 0.075, y + 0.243, -0.01 + Math.cos(i * 2.2) * 0.075, { ry: i }); for (const s of [-1, 1]) q.box(0.05, 0.016, 0.05, P.black, sx - 0.17 + s * 0.165, y + 0.23, -0.01, { r: 0.006 });   // 一鍋滷肉
  { const t = new Kit(); F.kettle(t, 0, 0, 0); q.put(t, sx + 0.17, y + 0.108, -0.01); } F.riceCooker(q, 1.42, y, -0.03);
  q.on(0.66, 0.012, 0.42, P.metal, 0, y - 0.004, 0.01, { r: 0.006 }); q.on(0.56, 0.006, 0.33, tone(P.steel, 0.42), 0, y + 0.008, 0.015); q.add(tube([[0, y, -0.2], [0, y + 0.22, -0.2], [0, y + 0.3, -0.13], [0, y + 0.27, -0.05], [0, y + 0.22, -0.045]], 0.012, 10, { curve: true, steps: 16 }), P.metal);
  q.on(0.42, 0.028, 0.29, P.honey, -0.78, y, 0.06, { r: 0.008 }); for (let i = 0; i < 6; i++) q.add(cyl(0.017, 0.017, 0.006, 18, 0.001), mt(0xb23a2c, 0.3), -0.9 + i * 0.03, y + 0.032 + (i % 2) * 0.002, 0.08, { rx: 0.35 }); q.add(tube([[-0.7, y + 0.045, 0.05], [-0.62, y + 0.045, 0.0]], 0.018, 12), mt(0xb23a2c, 0.3)); for (let i = 0; i < 7; i++) q.add(tube([[-0.94, y + 0.034, -0.05 + i * 0.011], [-0.72, y + 0.034, -0.055 + i * 0.012]], 0.005, 6), i % 2 ? P.leafLight : P.leaf);
  for (let i = 0; i < 4; i++) { q.add(cyl(0.035, 0.035, 0.1, 14), [mt(0xe8dcc0, 0.3), mt(0xb5562f, 0.4), mt(0x6d4a2e, 0.3), mt(0xf0ead8, 0.3)][i], -0.42 + i * 0.083, y, -0.22); q.add(cyl(0.036, 0.033, 0.025, 14), P.redWood, -0.42 + i * 0.083, y + 0.1, -0.22); }
  q.add(lathe([[0, 0], [0.034, 0], [0.034, 0.14], [0.012, 0.18], [0.012, 0.22], [0, 0.22]], 16), mt(0x3a1d12, 0.12), 0.52, y, -0.2); q.add(cyl(0.014, 0.014, 0.02, 10), P.redGlow, 0.52, y + 0.22, -0.2); q.add(tube([[0.3, y + 0.02, 0.1], [0.3, y + 0.02, 0.16]], 0.02, 14), mt(0xf4e27a, 0.95, { d: SPECK }));   // 菜瓜布
  k.put(q, cx, 0, cz); k.put(F.hoodShelf(), c(AT.hood[0]), 1.52, c(AT.hood[1]));
  k.on(0.7, 0.003, 0.4, mt(0xd9694f, 0.95, { d: CLOTH }), 0.49, 0, -1.62, { r: 0.001 }); for (const z of [-0.14, 0, 0.14]) k.on(0.64, 0.0036, 0.022, mt(0xf6e6c4, 0.95, { d: CLOTH }), 0.49, 0, -1.62 + z, { r: 0.001 });   // 洗碗踩的地墊
  return k;
}
// 檯面切得比較細：鍋子、碗的影子才看得出來
function tops() {
  const k = new Kit(), st = mt(0xefeae0, 0.24, { d: SPECK }), [x, z] = AT.table.map(c); k.add(sheet(3.18, 0.63, 52, 10), st, c(AT.counter[0]), 0.8856, c(AT.counter[1]), { rx: -HP }); k.add(sheet(0.98, 0.98, 18, 18), P.wood, x, 0.7405, z, { rx: -HP, uv: [0.3, 0.2] }); return k;
}
function mid() {
  const k = new Kit(), [x, z] = AT.table.map(c); { const t = F.table(1.02, 1.02, 0.74, { mat: P.wood, t: 0.04, legw: 0.06, corner: 0.045, apron: 0.05 }); t.add(lathe([[0, 0], [0.09, 0], [0.15, 0.05], [0.16, 0.075], [0.15, 0.075], [0.085, 0.012], [0, 0.01]], 32), P.celadon, 0.11, 0.74, -0.08); for (let i = 0; i < 5; i++) t.add(ball(0.045, 16, 12), mt([0xf08a24, 0xf49a33, 0xf08a24, 0xf08a24, 0xf49a33][i], 0.45), 0.11 + Math.sin(i * 1.3) * 0.075 * (i < 4 ? 1 : 0), 0.79 + (i === 4 ? 0.06 : 0), -0.08 + Math.cos(i * 1.3) * 0.075 * (i < 4 ? 1 : 0)); t.add(leaf(0.045, 0.022, 0.4, { seg: 3 }), P.leaf, 0.11, 0.894, -0.08, { rx: -0.5 }); F.cup(t, -0.3, 0.74, 0.3, P.white); t.on(0.05, 0.018, 0.17, P.black, 0.32, 0.74, 0.3, { r: 0.006, ry: 0.4 }); for (let i = 0; i < 9; i++) t.add(cyl(0.004, 0.004, 0.003, 8, 0), mt(i === 0 ? 0xe0483a : 0xd8d8d2, 0.5), 0.32 + (i % 3 - 1) * 0.012 * Math.cos(0.4) + (Math.floor(i / 3) - 1) * 0.026 * Math.sin(0.4), 0.757, 0.3 + (Math.floor(i / 3) - 1) * 0.026 * Math.cos(0.4) - (i % 3 - 1) * 0.012 * Math.sin(0.4)); k.put(t, x, 0, z); }
  for (const [sx, sz, a] of AT.stools) k.put(redStool(), c(sx), 0, c(sz), a); return k;
}
function sides() {
  const k = new Kit(); k.put(F.oldTV(), c(AT.tv[0]), 0, c(AT.tv[1]), HP); k.put(F.rockingChair(), c(AT.rocker[0]), 0, c(AT.rocker[1]), -HP + PI); k.put(F.foodCupboard(), c(AT.cupboard[0]), 0, c(AT.cupboard[1]), -HP); k.put(F.clayJars(), c(AT.jars[0]), 0, c(AT.jars[1]), -HP); k.put(F.bucket(0x3f7fc0), c(AT.bucket[0]), 0, c(AT.bucket[1]));
  { const o = mt(0xf08a2e, 0.42), b = new Kit(); b.add(lathe([[0, 0], [0.115, 0], [0.145, 0.3], [0.152, 0.305], [0.152, 0.325], [0.135, 0.325], [0.105, 0.012], [0, 0.012]], 30), o); b.add(lathe([[0.157, 0.318], [0.16, 0.335], [0.12, 0.355], [0.02, 0.36], [0, 0.36]], 30), tone(o, 0.9)); b.add(tube([[-0.05, 0.357, 0], [-0.035, 0.392, 0], [0.035, 0.392, 0], [0.05, 0.357, 0]], 0.008, 8, { curve: true }), P.white); k.put(b, c(AT.bin[0]), 0, c(AT.bin[1])); }
  { const b = F.broom(), t = new Kit(), s = Math.sin(0.14), q = Math.cos(0.14); for (let i = 0; i < b.p.length; i += 3) { t.p.push(b.p[i] * q - b.p[i + 1] * s, b.p[i] * s + b.p[i + 1] * q, b.p[i + 2]); t.n.push(b.n[i] * q - b.n[i + 1] * s, b.n[i] * s + b.n[i + 1] * q, b.n[i + 2]); } t.u = b.u; t.c = b.c; t.m = b.m; t.i = b.i; k.put(t, c(AT.broom[0]) + 0.05, 0, c(AT.broom[1])); }
  k.on(0.4, 0.0035, 0.64, mt(0xb5794a, 0.95, { d: WEAVE }), 1.74, 0, -1.2, { r: 0.0015 }); k.on(0.34, 0.004, 0.58, mt(0x9c6238, 0.95, { d: WEAVE }), 1.74, 0, -1.2, { r: 0.0015 });
  // 一袋米、小朋友的拖鞋、牆上的掛勾和鍋子、紙箱
  { const b = new Kit(); b.add(soft(0.26, 0.38, 0.17, 0.05, 3, 0.02), mt(0xf4efdf, 0.85, { d: WEAVE }), 0, 0.19, 0); b.add(soft(0.2, 0.06, 0.05, 0.02, 2), mt(0xf4efdf, 0.85, { d: WEAVE }), 0, 0.4, 0); b.add(tube([[-0.09, 0.375, 0.02], [0.09, 0.375, 0.02]], 0.008, 6), P.redWood); k.put(b, -1.92, 0, 1.72, HP); }
  for (const [px, pz, a] of [[-0.98, 2.42, 0.2], [-0.86, 2.4, -0.05]]) { const s = new Kit(), e = []; for (let i = 0; i < 26; i++) { const t = i / 26 * TAU; e.push([Math.cos(t) * 0.036, Math.sin(t) * 0.085]); } s.add(slab(e, 0.014, 0.003, true), mt(0xf09ab0, 0.5), 0, 0.007, 0, { rx: -HP }); s.add(surf(12, 4, (u, v) => { const t = lerp(-HP, HP, u); return [Math.sin(t) * 0.036, 0.01 + Math.cos(t) * 0.036, 0.0 + v * 0.045]; }, { axis: true }), mt(0xf6c4d0, 0.5)); k.put(s, px, 0, pz, a); }
  { const b = new Kit(), cd = mt(0xc99c63, 0.92, { d: SPECK }); b.on(0.34, 0.24, 0.26, cd, 0, 0, 0, { r: 0.004 }); b.on(0.345, 0.002, 0.05, mt(0xe6cf9c, 0.4), 0, 0.24, 0, { r: 0.0005 }); k.put(b, 0.62, 0, 2.42, 0.06); }
  for (const [i, r] of [[0, 0.11], [1, 0.09]]) { const y = 1.75, z = -0.02 + i * 0.3; k.add(lathe([[0, 0], [r, 0], [r * 1.08, 0.045], [r * 1.05, 0.045], [r * 0.96, 0.006], [0, 0.006]], 24), P.iron, -W + 0.03, y, z - 1.35 + 0.95, { rz: -HP }); }
  return k;
}
// 冰箱底下的家：瓶蓋餐桌、火柴盒床、鈕扣椅、小燈泡
export const HOMEAT = [-1.62, -2.5];
function home() {
  const k = new Kit(), [X, Z] = HOMEAT, M = 0.001, leg = new Kit(); leg.add(cyl(5.5, 5, 8.6, 18, 0.6), mt(0xe9d2a4, 0.7)); k.put(leg, X + 0.012, 0, Z + 0.13, 0, M); k.put(capK(0xd63a2f), X + 0.012, 0.0086, Z + 0.13, 0, M);
  for (const [col, x, z] of [[0x3f9fb8, -0.03, 0.135], [0xf0b93c, 0.053, 0.124], [0x7db35a, 0.012, 0.088]]) { const s = new Kit(); s.add(cyl(4.2, 4.4, 3.4, 14, 0.5), mt(0xf0a9b4, 0.6)); k.put(s, X + x, 0, Z + z, 0, M); k.put(buttonK(col), X + x, 0.0034, Z + z, 0, M); }
  { const b = new Kit(); b.box(38, 13, 56, mt(0xe9c98c, 0.8), 0, 6.5, 0, { r: 0.8 }); b.box(35, 3, 53, mt(0x8f6f42, 0.9), 0, 12, 0, { r: 0.4 }); b.add(soft(33, 7, 50, 3, 3, 1.4), mt(0xffffff, 0.95), 0, 13.5, 0); b.add(soft(22, 6, 11, 2.6, 3, 1.4), mt(0xfff7e6, 0.95), 0, 18, -18); b.add(soft(34.5, 4, 31, 1.6, 3, 1.4), mt(0x6fb7d6, 0.95), 0, 17, 9.5); for (let i = 0; i < 5; i++) b.box(35, 0.6, 1.6, P.white, 0, 19.7 - Math.abs(i - 2) * 0.35, -2 + i * 5.6, { r: 0.2 }); k.put(b, X - 0.105, 0, Z + 0.075, 0.22, M); }
  lay(k, pencilK(), X + 0.17, Z + 0.16, -0.9); { const coin = new Kit(); coin.add(cyl(10, 10, 1.55, 36, 0.35), mt(0xc98f4c, 0.26, { m: 0.85 })); k.put(coin, X + 0.1, 0, Z + 0.09, 0, M); }
  { const cd = new Kit(), line = [], g = mt(0x2f5f46, 0.6); for (let i = 0; i <= 40; i++) { const t = i / 40; line.push([lerp(-260, 260, t), 64 - Math.abs(Math.sin(t * PI * 5)) * 11, 0]); } cd.add(tube(line, 0.7, 5), g); for (let i = 0; i < 10; i++) { const t = (i + 0.5) / 10, x = lerp(-260, 260, t), y = 64 - Math.abs(Math.sin(t * PI * 5)) * 11; cd.add(cyl(1.9, 1.7, 3, 10, 0.3), g, x, y - 3.4, 0); cd.add(ball(2.6, 12, 9), mt([0xffd36b, 0xff8a5c, 0x8fe0b0, 0xffd36b, 0xff9fb0][i % 5], 0.3, { e: 1.9 }), x, y - 5.8, 0, { sy: 1.35 }); } k.put(cd, X, 0, Z + 0.006, 0, M); }
  return k;
}
// 地上的小東西：讓廚房看起來很大
function bits() {
  const k = new Kit(), M = 0.001, r = seeded(11), dust = mt(0xb8ad9c, 1, { d: CLOTH });
  k.put(capK(0x2f7fc0), -0.92, 0, -2.06, 0.4, M); k.put(capK(0xf0b93c), 1.98, 0, 0.44, 1, M); k.put(buttonK(0xe0483a), 0.36, 0, 2.3, 0, M); k.put(buttonK(0xfaf6ea), -1.62, 0, 0.98, 0, M);
  lay(k, pencilK(82), -1.52, 1.35, 0.7); lay(k, pencilK(58, 0x3f9f6a), 1.3, -2.02, 1.9);
  for (const [x, z, col] of [[-0.3, -2.08, 0x3f7fd0], [1.22, 1.96, 0x50b070], [-1.96, 0.2, 0xe08a30]]) k.add(ball(8, 20, 14), mt(col, 0.06), x, 0.008, z, { s: M });   // 彈珠
  for (const [x, z, a, col] of [[1.5, -2.03, 0.3, 0xd8574a], [-1.74, 0.74, 1.1, 0xe0b040]]) { const pts = Array.from({ length: 33 }, (_, i) => { const t = i / 32 * TAU; return [Math.cos(t) * 24, 1 + Math.sin(t * 3) * 0.6, Math.sin(t) * 15 * (1 + 0.25 * Math.cos(t * 2))]; }), q = new Kit(); q.add(tube(pts, 0.9, 6, { caps: false }), mt(col, 0.6)); k.put(q, x, 0, z, a, M); }   // 橡皮筋
  for (let i = 0; i < 16; i++) { const [x, z] = [[-0.6 + i * 0.16, -2.1 + r() * 0.05], [1.68 + r() * 0.3, 1.6 + r() * 0.75], [-1.95 + r() * 0.25, 0.45 + r() * 0.6], [-2.02 + r() * 0.05, -1.7 + r()]][i % 4]; const s = 6 + r() * 7; k.add(ball(1, 9, 6), dust, x, 0.003, z, { sx: s * M, sy: s * 0.5 * M, sz: s * 1.2 * M, ry: r() * 3 }); }   // 灰塵
  for (let i = 0; i < 5; i++) { const q = new Kit(); q.box(2.2, 2.2, 42, mt(0xe9cf9c, 0.8), 0, 1.1, 0, { r: 0.2 }); q.add(ball(2.2, 8, 6), mt(i % 2 ? 0x3a2a24 : 0xc83a2a, 0.7), 0, 1.4, 21, { sz: 1.5 }); k.put(q, [1.96, -0.45, 0.2, -1.98, 1.02][i], 0, [-0.35, -2.05, 2.5, -0.55, -2.09][i], i * 1.3, M); }   // 火柴
  for (const [x, z, a] of [[1.9, 0.6, 0.3], [-0.05, 2.45, 1.2], [-1.98, 1.35, 0.8]]) { const q = new Kit(); q.box(31.8, 9.6, 15.8, mt([0xd63a2f, 0x2f7fc0, 0xf0c030][Math.abs(Math.round(x))] || 0xd63a2f, 0.3), 0, 4.8, 0, { r: 0.4 }); for (let i = 0; i < 8; i++) q.add(cyl(2.4, 2.4, 1.8, 14, 0.2), mt([0xd63a2f, 0x2f7fc0, 0xf0c030][Math.abs(Math.round(x))] || 0xd63a2f, 0.3), -12 + (i % 4) * 8, 9.6, i < 4 ? -4 : 4); k.put(q, x, 0, z, a, M); }   // 積木
  return k;
}
// 貼圖的東西
function pics() {
  const k = new Kit(), [fx, fz] = AT.fridge.map(c), f = fz + 0.3535;
  k.pic(0.3, 0.3, PICS.spring, 0.32, 1.88, -D + 0.014, 0, { rz: PI / 4 }); k.pic(0.34, 0.34, PICS.fu, -W + 0.014, 1.72, -1.75, HP, { rz: PI / 4 }); k.pic(0.52, 0.36, PICS.award, -W + 0.014, 1.75, 1.45, HP); k.pic(0.34, 0.47, PICS.cal, -W + 0.014, 1.68, 0.62, HP);
  k.pic(0.15, 1.05, PICS.c1, -0.98, 1.45, D - 0.014, PI); k.pic(0.15, 1.05, PICS.c2, 0.38, 1.45, D - 0.014, PI); k.pic(0.3, 0.22, PICS.photo, 1.0, 1.7, D - 0.014, PI, { r: 0.4 });
  k.pic(0.21, 0.21, PICS.kid, fx + 0.03, 1.38, f, 0, { rz: 0.04 }); k.pic(0.13, 0.13, PICS.note, fx - 0.2, 1.24, f, 0, { rz: -0.06, c: 0xfff2a0 }); k.pic(0.15, 0.15, PICS.lunch, fx + 0.2, 1.08, f, 0, { rz: 0.05 });
  k.pic(0.4, 0.3, PICS.news, 0.7, 0.7435, 0.32, 0.35, { rx: -HP }); k.pic(0.2, 0.25, PICS.rice, -1.8285, 0.2, 1.72, HP);
  k.pic(0.4, 0.3, PICS.news, 0.9, 0.0016, 2.2, 0.5, { rx: -HP }); k.pic(0.105, 0.076, PICS.page, HOMEAT[0] + 0.12, 0.0011, HOMEAT[1] + 0.17, -0.32, { rx: -HP }); k.pic(0.17, 0.085, PICS.env, HOMEAT[0] + 0.012, 0.0009, HOMEAT[1] + 0.13, 0, { rx: -HP });
  k.pic(0.032, 0.041, PICS.stamp1, HOMEAT[0] - 0.05, 0.036, -2.5895, 0, { rz: 0.05 }); k.pic(0.039, 0.032, PICS.stamp2, HOMEAT[0] + 0.02, 0.04, -2.5895, 0, { rz: -0.06 }); k.pic(0.0375, 0.0125, PICS.match, HOMEAT[0] - 0.105 + Math.sin(0.22) * 0.0284, 0.0065, HOMEAT[1] + 0.075 + Math.cos(0.22) * 0.0284, 0.22);
  return k;
}
// 大面切細：每個頂點才有自己的光
export function split(k, L) {
  const mid = new Map(), out = [], n0 = k.p.length / 3; let n = n0; const len = (a, b) => Math.hypot(k.p[a * 3] - k.p[b * 3], k.p[a * 3 + 1] - k.p[b * 3 + 1], k.p[a * 3 + 2] - k.p[b * 3 + 2]);
  const half = (a, b) => { const key = a < b ? a * 2097152 + b : b * 2097152 + a; let m = mid.get(key); if (m !== undefined) return m; m = n++; for (let j = 0; j < 3; j++) k.p.push((k.p[a * 3 + j] + k.p[b * 3 + j]) / 2); let x = k.n[a * 3] + k.n[b * 3], y = k.n[a * 3 + 1] + k.n[b * 3 + 1], z = k.n[a * 3 + 2] + k.n[b * 3 + 2]; const l = Math.hypot(x, y, z) || 1; k.n.push(x / l, y / l, z / l); for (let j = 0; j < 2; j++) k.u.push((k.u[a * 2 + j] + k.u[b * 2 + j]) / 2); for (let j = 0; j < 4; j++) { k.c.push((k.c[a * 4 + j] + k.c[b * 4 + j]) / 2); k.m.push(k.m[a * 4 + j]); } mid.set(key, m); return m; };
  const st = []; for (let i = 0; i < k.i.length; i += 3) st.push([k.i[i], k.i[i + 1], k.i[i + 2]]);
  while (st.length) { const [a, b, d] = st.pop(), x = len(a, b), y = len(b, d), z = len(d, a), m = Math.max(x, y, z); if (m <= L) { out.push(a, b, d); continue; } if (m === x) { const q = half(a, b); st.push([a, q, d], [q, b, d]); } else if (m === y) { const q = half(b, d); st.push([b, q, a], [q, d, a]); } else { const q = half(d, a); st.push([d, q, b], [q, a, b]); } }
  k.i = out; return k;
}
export const pieces = () => [['shell', split(shell(), 0.42)], ['back', split(back(), 0.17)], ['tops', tops()], ['mid', split(mid(), 0.14)], ['sides', split(sides(), 0.19)], ['home', split(home(), 0.05)], ['bits', bits()], ['pics', split(pics(), 0.1)]];
export const floorKit = () => { const k = new Kit(), g = sheet(W * 2, D * 2); for (let i = 0; i < 4; i++) { g.u[i * 2] = g.p[i * 3] / 0.7; g.u[i * 2 + 1] = g.p[i * 3 + 1] / 0.7; } k.add(g, { c: 0xffffff, r: 0.32, m: 0, d: PIC, e: 0 }, 0, 0, 0, { rx: -HP, uv: [0, 0] }); return k; };
