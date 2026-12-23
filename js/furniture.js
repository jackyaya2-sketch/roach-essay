// 廚房的家具造型（冰箱、流理台零件、瓦斯爐、電視、搖椅、菜櫥、陶甕…），單位公尺
import { CLOTH, Kit, P, SPECK, WEAVE, ball, blossom, cyl, lathe, mt, rrect, sheet, slab, soft, tone, tube } from './kit.js';

const PI = Math.PI, HP = PI / 2;
const quad = (w, d, fn) => { for (const x of [-w, w]) for (const z of [-d, d]) fn(x, z); };
// 弓形把手、圓鈕
export const pull = (k, x, y, z, w = 0.1, mat = P.metal, up = false) => {
  const a = up ? [[0, -w / 2, 0], [0, -w / 2 * 0.8, 0.022], [0, w / 2 * 0.8, 0.022], [0, w / 2, 0]] : [[-w / 2, 0, 0], [-w / 2 * 0.8, -0.004, 0.022], [w / 2 * 0.8, -0.004, 0.022], [w / 2, 0, 0]];
  k.add(tube(a, 0.0055, 5, { curve: true, steps: 8 }), mat, x, y, z);
  for (const s of [-1, 1]) k.add(cyl(0.011, 0.011, 0.004, 8, 0.001), mat, x + (up ? 0 : s * w / 2), y + (up ? s * w / 2 : 0), z, { rx: HP });
};
export const knob = (k, x, y, z, r = 0.014, mat = P.metal) => k.add(lathe([[r * 0.5, 0], [r * 0.45, r * 0.8], [r, r * 1.3], [r * 0.9, r * 1.9], [0, r * 2.2]], 8), mat, x, y, z, { rx: HP });
// 有框的門板、抽屜面：貼在 z 平面上往前凸
export const panel = (k, w, h, x, y, z, mat, o = {}) => {
  const f = o.f ?? Math.min(0.055, w * 0.2, h * 0.25), t = o.t ?? 0.018, inner = o.inner ?? tone(mat, 0.86);
  k.box(w - f * 1.6, h - f * 1.6, t * 0.5, inner, x, y, z + t * 0.25, { r: 0.002, grain: h > w ? 1 : 0 });
  for (const s of [-1, 1]) { k.box(f, h, t, mat, x + s * (w - f) / 2, y, z + t / 2, { r: 0.004, grain: 1 }); k.box(w - f * 2, f, t, mat, x, y + s * (h - f) / 2, z + t / 2, { r: 0.004, grain: 0 }); }
  if (o.raise !== false && w > 0.18 && h > 0.18) k.box(w - f * 3, h - f * 3, t * 0.55, mat, x, y, z + t * 0.55, { r: 0.007, grain: h > w ? 1 : 0 });
};
export const drawer = (k, w, h, x, y, z, mat, o = {}) => { k.box(w, h, 0.018, mat, x, y, z + 0.009, { r: 0.006, grain: 0 }); if (o.knob) knob(k, x, y, z + 0.018, 0.013, o.brass); else pull(k, x, y, z + 0.018, Math.min(0.12, w * 0.4), o.brass); };
export function table(w, d, h, { mat = P.wood, t = 0.045, legw = 0.065, shelf = 0, corner = 0.05, apron = 0.07, inset = 0.05 } = {}) {
  const k = new Kit();
  k.add(slab(rrect(w, d, corner, 4), t, 0.008, true), mat, 0, h - t / 2, 0, { rx: -HP });
  if (apron) { for (const s of [-1, 1]) { k.box(w - inset * 2 - legw, apron, 0.02, tone(mat, 0.9), 0, h - t - apron / 2, s * (d / 2 - inset - legw / 2)); k.box(0.02, apron, d - inset * 2 - legw, tone(mat, 0.9), s * (w / 2 - inset - legw / 2), h - t - apron / 2, 0); } }
  quad(w / 2 - inset - legw / 2, d / 2 - inset - legw / 2, (x, z) => k.add(lathe([[legw * 0.36, 0], [legw * 0.42, 0.02], [legw * 0.5, h - t]], 4, PI * 2, PI / 4), tone(mat, 0.95), x, 0, z, { sx: 1.3, sz: 1.3 }));
  if (shelf) k.box(w - inset * 2 - legw, 0.022, d - inset * 2 - legw, tone(mat, 0.92), 0, shelf, 0);
  return k;
}
export const cup = (k, x, y, z, mat = P.celadon, s = 1) => k.add(lathe([[0, 0], [0.02, 0], [0.022, 0.004], [0.032, 0.03], [0.035, 0.05], [0.031, 0.05], [0.026, 0.02], [0, 0.014]], 10), mat, x, y, z, { s });
export const kettle = (k, x, y, z, s = 1) => {
  k.add(lathe([[0, 0], [0.085, 0], [0.098, 0.02], [0.095, 0.08], [0.06, 0.125], [0.03, 0.135], [0.012, 0.145], [0.014, 0.16], [0, 0.166]], 18), P.metal, x, y, z, { s });
  k.add(tube([[-0.08, 0.05, 0], [-0.14, 0.1, 0], [-0.165, 0.15, 0]], t => 0.018 - t * 0.008, 8, { curve: true }), P.metal, x, y, z, { s }); k.add(tube([[-0.055, 0.12, 0], [-0.045, 0.21, 0], [0.045, 0.21, 0], [0.055, 0.12, 0]], 0.008, 6, { curve: true }), P.black, x, y, z, { s });
};
export function riceCooker(k, x, y, z) {   // 綠色的電鍋
  const g = mt(0x2f8f4e, 0.24);
  k.add(lathe([[0, 0], [0.15, 0], [0.155, 0.012], [0.168, 0.04], [0.172, 0.16], [0.166, 0.175], [0, 0.175]], 24), g, x, y, z); k.add(lathe([[0.17, 0.17], [0.176, 0.178], [0.168, 0.19], [0.12, 0.222], [0.03, 0.236], [0, 0.236]], 24), P.metal, x, y, z);
  k.add(lathe([[0.012, 0.234], [0.012, 0.25], [0.024, 0.258], [0.02, 0.27], [0, 0.272]], 12), P.black, x, y, z); for (const s of [-1, 1]) k.box(0.04, 0.022, 0.07, P.black, x + s * 0.18, y + 0.135, z, { r: 0.008 });
  k.on(0.055, 0.06, 0.02, P.metal, x, y + 0.03, z + 0.165, { r: 0.004 }); k.on(0.02, 0.024, 0.014, P.redGlow, x, y + 0.045, z + 0.177, { r: 0.003 });
}
export function hoodShelf() {   // 吊櫃 2.8 寬＋抽油煙機；原點在櫃底中央
  const k = new Kit(), m = P.cream, w = 2.8, n = 4, cw = w / n;
  k.on(w, 0.7, 0.34, tone(m, 0.85), 0, 0, -0.03, { r: 0.006 }); k.on(w + 0.04, 0.03, 0.4, m, 0, 0.7, 0, { r: 0.01 });
  for (let i = 0; i < n; i++) { const x = -w / 2 + cw * (i + 0.5); panel(k, cw - 0.012, 0.68, x, 0.35, 0.14, m, { f: 0.055, t: 0.016, inner: tone(m, 0.95) }); knob(k, x + (i % 2 ? -1 : 1) * (cw / 2 - 0.05), 0.12, 0.154, 0.012); }
  k.add(slab([[-0.19, 0], [0.24, 0], [0.24, 0.045], [0.1, 0.14], [-0.19, 0.14]], 0.8, 0.008), P.metal, 0.2, -0.14, 0, { ry: -HP }); k.on(0.7, 0.01, 0.3, P.dark, 0.2, -0.146, 0.02);
  for (let i = 0; i < 3; i++) k.add(cyl(0.012, 0.012, 0.01, 10), i ? P.white : P.redGlow, 0.08 + i * 0.06, -0.118, 0.242, { rx: HP });
  return k;
}
export function fridge() {   // 白色冰箱，貼著磁鐵和便條，正面 +Z
  const k = new Kit(), m = mt(0xe9eef0, 0.22), w = 0.78, d = 0.7;
  k.add(soft(w, 1.86, d, 0.09, 4), m, 0, 0.97, -0.04); k.on(w - 0.1, 0.06, d - 0.1, P.dark, 0, 0, -0.04);
  k.add(soft(w - 0.02, 0.52, 0.09, 0.044, 3), tone(m, 1.05), 0, 1.6, d / 2 - 0.045); k.add(soft(w - 0.02, 1.2, 0.09, 0.044, 3), tone(m, 1.05), 0, 0.71, d / 2 - 0.045);
  for (const [y, l] of [[1.52, 0.2], [1.13, 0.26]]) { k.add(tube([[-w / 2 + 0.1, y - l / 2, d / 2], [-w / 2 + 0.1, y - l / 2, d / 2 + 0.045], [-w / 2 + 0.1, y + l / 2, d / 2 + 0.045], [-w / 2 + 0.1, y + l / 2, d / 2]], 0.011, 7), P.metal); }
  k.add(slab(rrect(0.2, 0.05, 0.02, 3), 0.008, 0.002, true), P.metal, 0.17, 1.72, d / 2 + 0.003); k.on(w * 0.94, 0.012, 0.012, P.metal, 0, 1.32, d / 2 - 0.0);
  for (const [x, y, c] of [[0.12, 1.02, 0xe0553f], [0.2, 0.93, 0xf4c53a], [0.05, 0.9, 0x3f6d8c]]) k.add(cyl(0.018, 0.016, 0.01, 10), mt(c, 0.4), x, y, d / 2, { rx: HP });
  k.add(sheet(0.14, 0.18), P.paper, 0.13, 0.94, d / 2 + 0.003);
  // 冰箱頂上的籃子
  k.add(lathe([[0, 0], [0.14, 0], [0.17, 0.11], [0.176, 0.115], [0.165, 0.115], [0.135, 0.01], [0, 0.01]], 18), P.straw, 0.05, 1.9, -0.05); for (let i = 0; i < 5; i++) k.add(ball(0.045, 9, 7), mt([0xf08a24, 0xd94436, 0xf08a24, 0x8cb84a, 0xf4a13a][i], 0.45), 0.05 + Math.sin(i * 1.3) * 0.075, 1.95 + (i === 4 ? 0.045 : 0), -0.05 + Math.cos(i * 1.3) * 0.075);
  return k;
}
export function bucket(c = 0xc8322a, s = 1) { const k = new Kit(); k.add(lathe([[0, 0], [0.11, 0], [0.145, 0.24], [0.155, 0.245], [0.155, 0.26], [0.138, 0.26], [0.105, 0.012], [0, 0.012]], 18), mt(c, 0.35), 0, 0, 0, { s }); k.add(tube([[-0.15, 0.24, 0], [-0.13, 0.12, 0.13], [0, 0.07, 0.17], [0.13, 0.12, 0.13], [0.15, 0.24, 0]], 0.004, 5, { curve: true }), P.metal, 0, 0, 0, { s }); return k; }
export function broom() { const k = new Kit(); k.add(tube([[0, 0.3, 0], [0, 1.35, 0]], 0.012, 7), P.lightWood); k.add(lathe([[0.02, 0], [0.035, 0.03], [0.02, 0.06]], 10), P.redWood, 0, 0.3, 0); k.add(slab([[-0.17, 0], [0.17, 0], [0.12, 0.17], [0.04, 0.32], [-0.04, 0.32], [-0.12, 0.17]], 0.045, 0.015), P.straw); for (const y of [0.17, 0.24]) k.on(0.24 - (y - 0.17) * 1.2, 0.012, 0.05, P.redWood, 0, y, 0); return k; }
export function rockingChair() {   // 搖椅：原點在地面，椅背朝 +Z（跟原本一樣），會前後搖
  const k = new Kit(), m = P.honey; for (const s of [-1, 1]) { k.add(tube(Array.from({ length: 11 }, (_, i) => { const t = i / 10 * 2 - 1; return [s * 0.27, 0.02 + t * t * 0.1, t * 0.52]; }), 0.018, 7), m); for (const z of [-0.24, 0.2]) k.add(lathe([[0.016, 0], [0.022, 0.12], [0.015, 0.2], [0.02, 0.38]], 8), m, s * 0.27, 0.04, z); k.add(tube([[s * 0.28, 0.42, -0.2], [s * 0.3, 0.64, -0.24]], 0.014, 6), m); k.add(slab([[-0.26, 0], [0.27, 0], [0.27, 0.025], [-0.24, 0.03], [-0.28, 0.02]], 0.055, 0.01, true), m, s * 0.305, 0.635, 0.0, { ry: -HP }); k.add(tube([[s * 0.25, 0.42, 0.24], [s * 0.27, 1.18, 0.42]], 0.017, 7), m); }
  k.add(slab(rrect(0.58, 0.54, 0.08, 4), 0.035, 0.01, true), m, 0, 0.42, 0, { rx: -HP }); for (let i = 0; i < 6; i++) k.add(tube([[-0.18 + i * 0.072, 0.43, 0.24], [-0.19 + i * 0.076, 1.14, 0.41]], 0.0085, 6), tone(m, 0.92)); k.add(slab([[-0.3, 0], [0.3, 0], [0.29, 0.09], [0.15, 0.13], [0, 0.145], [-0.15, 0.13], [-0.29, 0.09]], 0.026, 0.008), m, 0, 1.1, 0.41, { rx: 0.2 }); k.add(soft(0.48, 0.06, 0.46, 0.028, 2, 0.015), P.rust, 0, 0.465, -0.01); k.add(soft(0.42, 0.36, 0.06, 0.028, 2, 0.015), P.rust, 0, 0.78, 0.29, { rx: 0.22 }); for (const z of [-0.24, 0.2]) k.add(tube([[-0.27, 0.2, z], [0.27, 0.2, z]], 0.01, 6), tone(m, 0.85)); return k;
}
const wood = mt(0xfbfaf6, 0.4);   // 白色踢腳板、天花線
export function oldTV() {   // 木殼老電視：四隻斜腳、兩根天線
  const k = new Kit(), m = P.honey, y = 0.36; for (const x of [-1, 1]) for (const z of [-1, 1]) { k.add(tube([[x * 0.3, y + 0.02, z * 0.11], [x * 0.37, 0, z * 0.18]], t => 0.021 - t * 0.008, 8), P.darkWood); k.add(cyl(0.015, 0.015, 0.02, 8), P.brass, x * 0.37, 0, z * 0.18); }
  k.add(soft(0.9, 0.56, 0.42, 0.035, 3), m, 0, y + 0.28, 0); k.box(0.84, 0.5, 0.02, mt(0xe6dabd, 0.5), 0, y + 0.28, 0.205, { r: 0.008 }); k.add(slab(rrect(0.58, 0.46, 0.08, 5), 0.03, 0.01, true), P.dark, -0.115, y + 0.28, 0.212); k.add(soft(0.52, 0.4, 0.07, 0.034, 4, 0.012), mt(0x33423d, 0.07), -0.115, y + 0.28, 0.21);
  for (const [i, q] of [0.42, 0.29].entries()) { k.add(cyl(0.045, 0.042, 0.03, 18), P.dark, 0.3, y + q, 0.215, { rx: HP }); k.box(0.012, 0.07, 0.014, P.brass, 0.3, y + q, 0.25, { rz: i ? 0.7 : -0.5 }); } for (let i = 0; i < 7; i++) k.box(0.15, 0.007, 0.008, P.darkWood, 0.3, y + 0.075 + i * 0.02, 0.217); k.add(ball(0.007, 6, 5), P.redGlow, 0.3, y + 0.225, 0.217);
  k.add(cyl(0.055, 0.04, 0.03, 16), P.dark, 0.08, y + 0.555, -0.06); for (const s of [-1, 1]) { k.add(tube([[0.08 + s * 0.02, y + 0.58, -0.06], [0.08 + s * 0.27, y + 0.98, -0.1]], 0.0035, 5), P.metal); k.add(ball(0.007, 6, 5), P.metal, 0.08 + s * 0.27, y + 0.98, -0.1); }
  k.add(lathe([[0.152, 0], [0.15, 0.001], [0.13, 0.004], [0, 0.004]], 20), mt(0xf3ecd8, 0.95, { d: WEAVE }), -0.24, y + 0.56, 0.02); return k;
}
export function clayJars() {   // 三個醃菜、釀酒的陶甕，封口蓋紅布
  const k = new Kit(), one = (x, z, s, c) => { const m = mt(c, 0.3, { d: SPECK }); k.add(lathe([[0, 0], [0.13, 0], [0.16, 0.05], [0.235, 0.24], [0.235, 0.34], [0.17, 0.47], [0.12, 0.5], [0.13, 0.53], [0, 0.53]], 22), m, x, 0, z, { s }); k.add(lathe([[0.165, -0.06], [0.142, -0.02], [0.132, 0.008], [0, 0.022]], 20), mt(0xb3261e, 0.95, { d: CLOTH }), x, 0.53 * s, z, { s }); k.add(tube(Array.from({ length: 21 }, (_, i) => [Math.cos(i / 20 * PI * 2) * 0.139 * s, 0.508 * s, Math.sin(i / 20 * PI * 2) * 0.139 * s]), 0.007, 5, { caps: false }), P.straw, x, 0, z); k.box(0.12, 0.12, 0.004, mt(0xc81e1e, 0.8), x, 0.3 * s, z + 0.238 * s, { rz: PI / 4, r: 0.001, s }); };
  one(-0.27, -0.03, 1.12, 0x6a4028); one(0.24, -0.05, 0.92, 0x8a5a34); one(0.04, 0.3, 0.7, 0x54382a); return k;
}
export const thermos = (k, x, y, z, c = 0xc23b32) => { k.add(lathe([[0, 0], [0.058, 0], [0.06, 0.012], [0.06, 0.2], [0.045, 0.235], [0.032, 0.245]], 18), mt(c, 0.25), x, y, z); k.add(lathe([[0.034, 0], [0.036, 0.05], [0.03, 0.062], [0, 0.064]], 14), P.metal, x, y + 0.243, z); k.add(tube([[0.055, 0.19, 0], [0.105, 0.17, 0], [0.105, 0.07, 0], [0.058, 0.05, 0]], 0.006, 6, { curve: true }), P.metal, x, y, z); for (let i = 0; i < 5; i++) k.add(blossom(0.02), mt(0xf5e6c8, 0.7), x + Math.sin(i * 1.26) * 0.02, y + 0.12 + Math.cos(i * 1.26) * 0.02, z + 0.06, { rx: HP }); };
export function foodCupboard(w = 1.0, h = 1.62, d = 0.42) {   // 菜櫥：上半紗門、下半木門，四腳泡在小碗裡防螞蟻
  const k = new Kit(), m = P.wood, y0 = 0.16, mid = 0.78, net = mt(0x7f9a86, 0.95, { d: WEAVE }); for (const x of [-1, 1]) for (const z of [-1, 1]) { k.on(0.05, h - 0.02, 0.05, m, x * (w / 2 - 0.025), 0.02, z * (d / 2 - 0.025), { grain: 1 }); k.add(lathe([[0, 0], [0.045, 0], [0.062, 0.03], [0.055, 0.03], [0, 0.012]], 14), P.celadon, x * (w / 2 - 0.025), 0, z * (d / 2 - 0.025)); }
  k.on(w - 0.04, mid - y0, d - 0.04, m, 0, y0, 0); k.on(w - 0.04, h - mid - 0.04, d - 0.05, tone(net, 0.62), 0, mid, -0.005); for (const y of [y0, mid - 0.02, h - 0.05]) k.on(w, 0.045, d, m, 0, y, 0); k.on(w + 0.07, 0.035, d + 0.06, m, 0, h - 0.015, 0, { r: 0.01 });
  for (const s of [-1, 1]) { const x = s * (w / 4 - 0.012), cw = w / 2 - 0.06; panel(k, cw, 0.36, x, y0 + 0.24, d / 2 - 0.02, m); drawer(k, cw, 0.13, x, mid - 0.1, d / 2 - 0.02, m, { knob: 1 }); knob(k, s * 0.05, y0 + 0.24, d / 2, 0.012);
    for (const q of [-1, 1]) { k.on(0.04, h - mid - 0.09, 0.022, m, x + q * (cw / 2 - 0.02), mid + 0.03, d / 2 - 0.014, { grain: 1 }); k.on(cw, 0.04, 0.022, m, x, q < 0 ? mid + 0.03 : h - 0.1, d / 2 - 0.014); } k.on(cw, 0.022, 0.02, m, x, (mid + h) / 2 - 0.02, d / 2 - 0.014); knob(k, s * 0.05, (mid + h) / 2, d / 2, 0.012); }
  thermos(k, -w * 0.28, h + 0.02, 0); k.add(lathe([[0, 0], [0.12, 0], [0.16, 0.09], [0.165, 0.1], [0.15, 0.1], [0, 0.02]], 18), P.straw, w * 0.2, h + 0.02, 0); return k;
}
