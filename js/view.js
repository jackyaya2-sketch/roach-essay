// 畫面總管：載入算好的光、擺好廚房、每一格把規則的結果畫出來
import { THREE, clamp, lerp } from './core.js';
import { CONFIG as C } from './config.js';
import { support, HOME, inHome } from './map.js';
import { material, makeEnv, G, RANGE } from './shade.js';
import { pieces, floorKit, HOMEAT } from './kitchen.js';
import { terrazzo, atlas, calendar, canvas } from './draw.js';
import { RoachView, GranView, RingView, FoodView, dishKit } from './actors.js';
import { Self } from './self.js';
import { Cam } from './cam.js';
const FW = 420, FH = 520, PX = 28, PZ = 35, PY = [1.2, 5, 20, 45, 77, 92, 130, 180, 230], col = (r, g, b, k = 1) => new THREE.Color(r * k, g * k, b * k);
// 每一天的光：下午（太陽曬進來）、傍晚、晚上
const MOOD = [
  { lamp: col(1, 0.88, 0.7, 0.3), sun: col(1, 0.86, 0.6, 1.0), amb: col(0.98, 0.98, 0.99, 1.2), win: col(1, 1, 1, 1.35), bulb: 0.8, ex: 1.0 },
  { lamp: col(1, 0.84, 0.6, 0.86), sun: col(1, 0.5, 0.2, 0.75), amb: col(1, 0.76, 0.7, 0.62), win: col(1, 0.58, 0.34, 1.15), bulb: 1, ex: 1.0 },
  { lamp: col(1, 0.84, 0.6, 1.3), sun: col(0, 0, 0), amb: col(0.4, 0.5, 1, 0.17), win: col(0.05, 0.085, 0.22, 1), bulb: 1.15, ex: 1.04 },
];
async function pixels(url) { const im = new Image(); await new Promise((ok, no) => { im.onload = ok; im.onerror = () => no(new Error('讀不到 ' + url)); im.src = url; }); const [c, x] = canvas(im.width, im.height); x.drawImage(im, 0, 0); return x.getImageData(0, 0, im.width, im.height).data; }

export class View {
  constructor(el) {
    const R = this.R = new THREE.WebGLRenderer({ canvas: el, antialias: true, powerPreference: 'high-performance' }); R.outputColorSpace = THREE.LinearSRGBColorSpace; R.toneMapping = THREE.NoToneMapping; R.autoClear = true; R.setClearColor(0x1a1512, 1); this.scene = new THREE.Scene(); this.cam = new Cam(); this.ratio = Math.min(devicePixelRatio || 1, 2); this.v = new THREE.Vector3(); this.probe = this.probe.bind(this); this.grid = null; this.mood = 0; this.lv = { ...MOOD[0] }; this.slow = 0;
  }
  async load(font, tick = () => {}) {
    const base = new URL('../assets/', import.meta.url).href, q = typeof __VER__ === 'undefined' ? '' : '?v=' + __VER__, rest = () => new Promise(r => setTimeout(r)), light = Promise.all([pixels(base + 'light-a.png' + q), pixels(base + 'light-b.png' + q)]); light.catch(() => {}); tick(0.1); await rest(); const list = pieces(); tick(0.3); makeEnv(this.R); await rest(); const [a, b] = await light; tick(0.5);
    const nv = list.reduce((s, [, k]) => s + k.p.length / 3, 0), need = nv + FW * FH + PX * PZ * PY.length; this.ok = a.length / 4 >= need && a.length / 4 - need < 512; if (!this.ok) console.warn('光線檔和廚房對不起來，請重跑 tools/bake.mjs', a.length / 4, need); await font; tick(0.6); await rest();
    this.A = atlas(); let v = 0; const mats = { h: material('bake', { hole: true }), n: material('bake', { double: false }), d: material('bake', { double: true }), p: material('bake', { map: this.A.tex, double: true }) };
    for (const [n, k] of list) { const g = k.geometry(), c = k.p.length / 3, l = new Uint8Array(c * 4); for (let i = 0; i < c; i++) { const o = (v + i) * 4; l[i * 4] = a[o]; l[i * 4 + 1] = a[o + 1]; l[i * 4 + 2] = a[o + 2]; l[i * 4 + 3] = b[o]; } v += c; g.setAttribute('aL', new THREE.BufferAttribute(l, 4, true)); const m = new THREE.Mesh(g, n === 'pics' ? mats.p : n === 'shell' || n === 'back' ? mats.d : n === 'sides' ? mats.h : mats.n); m.name = n; m.matrixAutoUpdate = false; this.scene.add(m); await rest(); } tick(0.75);
    const f = new Uint8Array(FW * FH * 4); for (let i = 0; i < FW * FH; i++) { const o = (v + i) * 4; f[i * 4] = a[o]; f[i * 4 + 1] = a[o + 1]; f[i * 4 + 2] = a[o + 2]; f[i * 4 + 3] = b[o]; } const t = new THREE.DataTexture(f, FW, FH, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; G.uLm.value = t; v += FW * FH;
    const P = this.grid = new Float32Array(PX * PZ * PY.length * 4); for (let i = 0; i < P.length / 4; i++) for (let q = 0; q < 4; q++) { const e = (q < 3 ? a[(v + i) * 4 + q] : b[(v + i) * 4]) / 255; P[i * 4 + q] = e * e * RANGE[q]; }
    const fl = new THREE.Mesh(floorKit().geometry(), material('floor', { map: terrazzo(this.R.capabilities.maxTextureSize >= 4096 ? 2048 : 1024) })); fl.name = 'floor'; this.scene.add(fl); tick(0.9); await rest();
    this.roach = new RoachView(this.probe); this.self = new Self(this.roach.mat); this.gran = new GranView(this.probe); this.ring = new RingView(C.slipper.ring * 0.01); this.food = new FoodView(this.probe); this.scene.add(this.roach.group, this.roach.shadow, this.gran.root, this.gran.free, this.gran.shadow, this.ring.group, this.food.group); this.shelf = new THREE.Group(); this.scene.add(this.shelf); this.resize(); tick(1);
  }
  probe(x, y, z, out) {   // 空氣中某一點有多亮
    const P = this.grid; if (!P) return out.set(0.7, 0, 0.6, 0); const fx = clamp((x + 210) / 420 * PX - 0.5, 0, PX - 1.001), fz = clamp((z + 260) / 520 * PZ - 0.5, 0, PZ - 1.001); let k = 0; while (k < PY.length - 2 && y > PY[k + 1]) k++; const ty = clamp((y - PY[k]) / (PY[k + 1] - PY[k]), 0, 1), i = Math.floor(fx), j = Math.floor(fz), tx = fx - i, tz = fz - j, r = [0, 0, 0, 0];
    for (let c = 0; c < 8; c++) { const w = (c & 1 ? tx : 1 - tx) * (c & 2 ? tz : 1 - tz) * (c & 4 ? ty : 1 - ty); if (w < 1e-4) continue; const o = (((k + (c >> 2)) * PZ + j + ((c >> 1) & 1)) * PX + i + (c & 1)) * 4; for (let q = 0; q < 4; q++) r[q] += P[o + q] * w; } return out.set(r[0], r[1], r[2], r[3]);
  }
  day(i, game) { this.mood = i; const m = MOOD[i], A = G; A.uLamp.value.copy(m.lamp); A.uSun.value.copy(m.sun); A.uAmb.value.copy(m.amb); A.uWin.value.copy(m.win); A.uBulb.value = m.bulb; this.ex = 0; calendar(this.A, C.days[i], i); if (game) { this.food.setDish(game.dish); this.roach.reset(); this.self.carry(null); this.gran.reset(); this.stock(i); } }
  // 搬回家的菜擺在瓶蓋桌上
  stock(n) { this.shelf.clear(); for (let i = 0; i < n; i++) this.shelf.add(this.plate(i)); }
  plate(i, on = 'shelf') {   // 每種菜的模型只做一次，之後重複用。on：擺在家裡 shelf、蟑螂頂著 back、自己眼前抱著 eyes
    const g = (this.pg ||= [])[i] ||= dishKit(C.days[i].dish, false).geometry(); if (!this.pm) (this.pm = material('live')).uniforms.uL.value.set(0.05, 0, 0.1, 1.2); const m = new THREE.Mesh(g, on === 'shelf' ? this.pm : this.roach.mat);
    if (on === 'back') m.scale.setScalar(0.001); else if (on === 'eyes') m.scale.setScalar([0.8, 0.95, 0.5][i]); else { m.scale.setScalar(0.001 * [0.85, 0.8, 0.62][i]); m.position.set(HOMEAT[0] + 0.012 + [-0.006, 0.007, 0.001][i], 0.0146, HOMEAT[1] + 0.13 + [0.004, 0.005, -0.006][i]); } return m;
  }
  relight() { makeEnv(this.R); }   // 手機切走再回來，顯示卡的東西會不見
  // 眼睛會適應亮度：太陽底下暗一點、冰箱底下亮一點
  expose(p, dt) {
    const m = MOOD[this.mood], L = this.pL ||= new THREE.Vector4(), Y = c => c.r * 0.3 + c.g * 0.55 + c.b * 0.15; let e = 0.85; if (p) { this.probe(p.x, p.y + 4, p.z, L); e = Y(m.lamp) * L.x + Y(m.sun) * L.y + Y(m.amb) * L.z + Y(G.uHome.value) * L.w; const c = this.cam.pos; this.probe(c.x, c.y, c.z, L); e = e * 0.65 + 0.35 * (Y(m.lamp) * L.x + Y(m.sun) * L.y + Y(m.amb) * L.z + Y(G.uHome.value) * L.w); }
    const want = m.ex * clamp(Math.pow(0.86 / (e + 0.04), 0.6), 0.46, 1.75); this.ex = this.ex ? lerp(this.ex, want, 1 - Math.exp(-dt * 3.2)) : want; G.uEx.value = this.ex;
  }
  resize() { const w = innerWidth, h = innerHeight; this.R.setPixelRatio(this.ratio); this.R.setSize(w, h, false); this.cam.c.aspect = w / h; this.w = w; this.h = h; }
  // 太慢就把解析度降一級，保持順
  pace(dt) { if (dt > 0.2) return; this.avg = lerp(this.avg ?? 0.016, dt, 0.03); this.slow = this.avg > 0.0225 ? this.slow + dt : 0; if (this.slow > 1.6 && this.ratio > 1) { this.ratio = Math.max(1, this.ratio - 0.25); this.slow = 0; this.avg = 0.016; this.resize(); } }
  project(x, y, z) { const v = this.v.set(x, y, z).applyMatrix4(this.cam.c.matrixWorldInverse), behind = v.z > -0.004; v.applyMatrix4(this.cam.c.projectionMatrix); let X = v.x, Y = v.y; if (behind) { X = -X; Y = -Y; } return { x: (X + 1) / 2 * this.w, y: (1 - Y) / 2 * this.h, behind, nx: X, ny: Y }; }
  frame(game, dt, o = {}) {
    if (this.hold) return; const r = game.roach, g = game.gran, dead = o.dead || 0; this.cam.update(r, g, dt, o); const eyes = this.cam.inside; this.roach.update(r, dt, { fear: o.fear ?? 0, first: eyes, under: r.mode === 'climb' ? null : support(r.p.x, r.p.z, r.p.y, 0.5).h, dead }); this.gran.update(g, dt, r); this.ring.update(g.slip, { x: g.slip ? g.slip.c.x - g.x : 0, y: 0, z: g.slip ? g.slip.c.z - g.z : 1 }, eyes && g.slip ? Math.hypot(g.slip.c.x - r.p.x, g.slip.c.y - r.p.y, g.slip.c.z - r.p.z) : -1); this.food.update(game.foods, game.dish, dt, game.time, game.dish?.got); this.expose(o.title ? null : r.p, dt); { const c = this.cam.c, H = G.uHole.value; c.updateMatrixWorld(); const q = this.project(r.p.x * 0.01 + r.n.x * 0.015, r.p.y * 0.01 + r.n.y * 0.015, r.p.z * 0.01 + r.n.z * 0.015), on = dead && !q.behind; H.set(q.x * this.R.getPixelRatio(), (this.h - q.y) * this.R.getPixelRatio(), on ? c.position.distanceTo(this.roach.group.position) : 0, eyes ? -1 : this.h * this.R.getPixelRatio() * 0.2); } this.R.render(this.scene, this.cam.c); if (eyes) { this.self.update(r, this.cam, dt, { fear: o.fear ?? 0 }); this.self.draw(this.R, this.cam.c.aspect); } else this.self.show = 0; this.after?.();
  }
}
