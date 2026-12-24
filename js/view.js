// 畫面總管：載入算好的光、擺好廚房、每一格把規則的結果畫出來
import { THREE, clamp, lerp, smooth } from './core.js';
import { CONFIG as C } from './config.js';
import { support, HOME, inHome } from './map.js';
import { material, makeEnv, G, RANGE } from './shade.js';
import { pieces, floorKit, HOMEAT } from './kitchen.js';
import { terrazzo, atlas, calendar, canvas } from './draw.js';
import { RoachView, GranView, RingView, FoodView, dishKit, DISH } from './actors.js';
import { HazardView } from './hazards.js';
import { Self } from './self.js';
import { Cam } from './cam.js';
const FW = 420, FH = 520, PX = 28, PZ = 35, PY = [1.2, 5, 20, 45, 77, 92, 130, 180, 230], col = (r, g, b, k = 1) => new THREE.Color(r * k, g * k, b * k);
// 每一天的光都不一樣。fog：整間有霧（顏色、多濃）；tv：關燈看電視；fire：窗外放煙火
const MOOD = [
  { lamp: col(1, 0.88, 0.7, 0.3), sun: col(1, 0.86, 0.6, 1.0), amb: col(0.98, 0.98, 0.99, 1.2), win: col(1, 1, 1, 1.35), bulb: 0.8, ex: 1.0 },              // 尾牙：下午，太陽曬進來
  { lamp: col(1, 0.84, 0.6, 0.86), sun: col(1, 0.5, 0.2, 0.75), amb: col(1, 0.76, 0.7, 0.62), win: col(1, 0.58, 0.34, 1.15), bulb: 1, ex: 1.0 },            // 辦年貨：傍晚
  { lamp: col(1, 0.84, 0.6, 1.3), sun: col(0, 0, 0), amb: col(0.4, 0.5, 1, 0.17), win: col(0.05, 0.085, 0.22, 1), bulb: 1.15, ex: 1.04 },                    // 灌香腸：晚上
  { lamp: col(1, 0.9, 0.76, 0.2), sun: col(1, 0.93, 0.8, 0.8), amb: col(0.84, 0.92, 1, 1.3), win: col(0.88, 0.95, 1, 1.45), bulb: 0.6, ex: 1.0 },            // 送神：清早，光冷冷的
  { lamp: col(1, 0.9, 0.76, 0.15), sun: col(1, 0.97, 0.88, 1.15), amb: col(1, 1, 1, 1.4), win: col(1, 1, 1, 1.6), bulb: 0.5, ex: 0.97 },                     // 大掃除：大中午，窗戶全開
  { lamp: col(1, 0.86, 0.66, 0.95), sun: col(0, 0, 0), amb: col(0.9, 0.92, 0.95, 0.78), win: col(0.86, 0.88, 0.9, 1.0), bulb: 1, ex: 1.0, fog: [0.8, 0.81, 0.8, 0.26] },   // 炊粿：整間都是蒸氣
  { lamp: col(1, 0.84, 0.6, 0.5), sun: col(1, 0.7, 0.36, 1.0), amb: col(1, 0.86, 0.72, 0.8), win: col(1, 0.78, 0.5, 1.3), bulb: 0.9, ex: 1.0 },              // 孫子回來：金黃色的下午
  { lamp: col(1, 0.84, 0.6, 0.05), sun: col(0, 0, 0), amb: col(0.42, 0.55, 1, 0.2), win: col(0.04, 0.07, 0.2, 1), bulb: 0.05, ex: 1.12, tv: true },           // 小年夜：關燈看電視
  { lamp: col(1, 0.8, 0.56, 1.4), sun: col(0, 0, 0), amb: col(1, 0.5, 0.4, 0.2), win: col(0.06, 0.05, 0.14, 1), bulb: 1.25, ex: 1.04, fire: true },            // 除夕：外面在放煙火
];
const FIRE = [[1, 0.25, 0.2], [1, 0.8, 0.3], [0.4, 1, 0.5], [0.5, 0.7, 1], [1, 0.45, 0.9]];
async function pixels(url) { const im = new Image(); await new Promise((ok, no) => { im.onload = ok; im.onerror = () => no(new Error('讀不到 ' + url)); im.src = url; }); const [c, x] = canvas(im.width, im.height); x.drawImage(im, 0, 0); return x.getImageData(0, 0, im.width, im.height).data; }

export class View {
  constructor(el) {
    const R = this.R = new THREE.WebGLRenderer({ canvas: el, antialias: true, powerPreference: 'high-performance' }); R.outputColorSpace = THREE.LinearSRGBColorSpace; R.toneMapping = THREE.NoToneMapping; R.autoClear = true; R.setClearColor(0x1a1512, 1); this.scene = new THREE.Scene(); this.cam = new Cam(); this.ratio = Math.min(devicePixelRatio || 1, 2); this.v = new THREE.Vector3(); this.probe = this.probe.bind(this); this.grid = null; this.mood = 0; this.lv = { ...MOOD[0] }; this.slow = 0; this.lum = 1; this.fog = 0; this.t = 0; this.booms = [];
  }
  async load(font, tick = () => {}) {
    const base = new URL('../assets/', import.meta.url).href, q = typeof __VER__ === 'undefined' ? '' : '?v=' + __VER__, rest = () => new Promise(r => setTimeout(r)), light = Promise.all([pixels(base + 'light-a.png' + q), pixels(base + 'light-b.png' + q)]); light.catch(() => {}); tick(0.1); await rest(); const list = pieces(); tick(0.3); makeEnv(this.R); await rest(); const [a, b] = await light; tick(0.5);
    const nv = list.reduce((s, [, k]) => s + k.p.length / 3, 0), need = nv + FW * FH + PX * PZ * PY.length; this.ok = a.length / 4 >= need && a.length / 4 - need < 512; if (!this.ok) console.warn('光線檔和廚房對不起來，請重跑 tools/bake.mjs', a.length / 4, need); await font; tick(0.6); await rest();
    this.A = atlas(); let v = 0; const mats = { h: material('bake', { hole: true }), n: material('bake', { double: false }), d: material('bake', { double: true }), p: material('bake', { map: this.A.tex, double: true }) };
    for (const [n, k] of list) { const g = k.geometry(), c = k.p.length / 3, l = new Uint8Array(c * 4); for (let i = 0; i < c; i++) { const o = (v + i) * 4; l[i * 4] = a[o]; l[i * 4 + 1] = a[o + 1]; l[i * 4 + 2] = a[o + 2]; l[i * 4 + 3] = b[o]; } v += c; g.setAttribute('aL', new THREE.BufferAttribute(l, 4, true)); const m = new THREE.Mesh(g, n === 'pics' ? mats.p : n === 'shell' || n === 'back' ? mats.d : n === 'sides' ? mats.h : mats.n); m.name = n; m.matrixAutoUpdate = false; this.scene.add(m); await rest(); } tick(0.75);
    const f = new Uint8Array(FW * FH * 4); for (let i = 0; i < FW * FH; i++) { const o = (v + i) * 4; f[i * 4] = a[o]; f[i * 4 + 1] = a[o + 1]; f[i * 4 + 2] = a[o + 2]; f[i * 4 + 3] = b[o]; } const t = new THREE.DataTexture(f, FW, FH, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; G.uLm.value = t; v += FW * FH;
    const P = this.grid = new Float32Array(PX * PZ * PY.length * 4); for (let i = 0; i < P.length / 4; i++) for (let q = 0; q < 4; q++) { const e = (q < 3 ? a[(v + i) * 4 + q] : b[(v + i) * 4]) / 255; P[i * 4 + q] = e * e * RANGE[q]; }
    const fl = new THREE.Mesh(floorKit().geometry(), material('floor', { map: terrazzo(this.R.capabilities.maxTextureSize >= 4096 ? 2048 : 1024) })); fl.name = 'floor'; this.scene.add(fl); tick(0.9); await rest();
    this.roach = new RoachView(this.probe); this.self = new Self(this.roach.mat); this.gran = new GranView(this.probe); this.ring = new RingView(C.slipper.ring * 0.01); this.food = new FoodView(this.probe); this.haz = new HazardView(this.probe); this.scene.add(this.roach.group, this.roach.shadow, this.gran.root, this.gran.free, this.gran.shadow, this.ring.group, this.food.group, this.haz.group); this.shelf = new THREE.Group(); this.scene.add(this.shelf);
    { // 電視的螢幕和照在地上的光（只有小年夜會亮）
      const [c0, x0] = canvas(128, 96); { const q = x0.createRadialGradient(64, 46, 6, 64, 48, 78); q.addColorStop(0, '#fff'); q.addColorStop(0.7, '#e4e4e4'); q.addColorStop(1, '#8c8c8c'); x0.fillStyle = q; x0.beginPath(); x0.roundRect(3, 3, 122, 90, 13); x0.fill(); x0.globalAlpha = 0.16; x0.fillStyle = '#000'; for (let i = 0; i < 96; i += 4) x0.fillRect(0, i, 128, 1.4); }   // 映像管：四個角是圓的、有一條一條的掃描線
      const g = this.tv = new THREE.Group(), sc = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.385), new THREE.MeshBasicMaterial({ color: 0xffffff, map: new THREE.CanvasTexture(c0), transparent: true })); sc.position.set(-1.5795, 0.64, 0.835); sc.rotation.y = Math.PI / 2; const [c, x] = canvas(64, 64), q = x.createRadialGradient(32, 32, 2, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.5, 'rgba(255,255,255,.45)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 64, 64);
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); pool.rotation.x = -Math.PI / 2; pool.position.set(-0.55, 0.0025, 0.8); pool.renderOrder = 1; g.add(sc, pool); g.visible = false; this.scene.add(g); this.tvS = sc; this.tvP = pool;
    }
    this.resize(); tick(1);
  }
  probe(x, y, z, out) {   // 空氣中某一點有多亮
    const P = this.grid; if (!P) return out.set(0.7, 0, 0.6, 0); const fx = clamp((x + 210) / 420 * PX - 0.5, 0, PX - 1.001), fz = clamp((z + 260) / 520 * PZ - 0.5, 0, PZ - 1.001); let k = 0; while (k < PY.length - 2 && y > PY[k + 1]) k++; const ty = clamp((y - PY[k]) / (PY[k + 1] - PY[k]), 0, 1), i = Math.floor(fx), j = Math.floor(fz), tx = fx - i, tz = fz - j, r = [0, 0, 0, 0];
    for (let c = 0; c < 8; c++) { const w = (c & 1 ? tx : 1 - tx) * (c & 2 ? tz : 1 - tz) * (c & 4 ? ty : 1 - ty); if (w < 1e-4) continue; const o = (((k + (c >> 2)) * PZ + j + ((c >> 1) & 1)) * PX + i + (c & 1)) * 4; for (let q = 0; q < 4; q++) r[q] += P[o + q] * w; } return out.set(r[0], r[1], r[2], r[3]);
  }
  day(i, game) { this.mood = i; const m = MOOD[i], A = G; A.uLamp.value.copy(m.lamp); A.uSun.value.copy(m.sun); A.uAmb.value.copy(m.amb); A.uWin.value.copy(m.win); A.uBulb.value = m.bulb; this.ex = 0; this.fog = 0; this.tv.visible = !!m.tv; this.booms.length = 0; this.boomT = 1.5; calendar(this.A, C.days[i], i); if (game) { this.food.setDish(game.dish); this.roach.reset(); this.self.carry(null); this.gran.reset(); this.haz.day(game); this.stock(game.got); } }
  // 搬回家的菜擺在瓶蓋桌上（最多八道，圍成一圈）
  stock(keys = []) { this.shelf.clear(); keys.forEach((k, i) => { const m = this.plate(k), n = keys.length, a = i / Math.max(n, 1) * Math.PI * 2 + 0.5, R = n < 2 ? 0 : n < 4 ? 0.0075 : 0.0105; m.position.set(HOMEAT[0] + 0.012 + Math.sin(a) * R, 0.0146, HOMEAT[1] + 0.13 + Math.cos(a) * R); m.rotation.y = a * 1.7; m.scale.setScalar(0.001 * DISH[k][3] * (n > 5 ? 0.42 : n > 3 ? 0.5 : n > 1 ? 0.62 : 0.85)); this.shelf.add(m); }); }
  plate(key, on = 'shelf') {   // 每種菜的模型只做一次，之後重複用。on：擺在家裡 shelf、蟑螂頂著 back、自己眼前抱著 eyes
    const g = (this.pg ||= {})[key] ||= dishKit(key, false).geometry(); if (!this.pm) (this.pm = material('live')).uniforms.uL.value.set(0.05, 0, 0.1, 1.2); const m = new THREE.Mesh(g, on === 'shelf' ? this.pm : this.roach.mat);
    if (on === 'back') m.scale.setScalar(0.001 * DISH[key][1]); else if (on === 'eyes') m.scale.setScalar(DISH[key][2]); return m;
  }
  // 把現在的畫面拍下來（分享圖卡用）：畫完馬上抓，不然畫布會被清掉
  // 拍一張橫的照片（分享圖卡用）：先把畫布改成照片的大小拍一格，拍完改回來。zoom＝拉近幾倍
  snap(game, o = {}, W = 1000, H = 520, zoom = 1) { try { const R = this.R, c = this.cam.c; R.setPixelRatio(1); R.setSize(W, H, false); c.aspect = W / H; this.cam.snap = true; this.frame(game, 0, o); if (zoom !== 1) { c.fov = Math.atan(Math.tan(c.fov * Math.PI / 360) / zoom) * 360 / Math.PI; c.updateProjectionMatrix(); R.render(this.scene, c); } const [cv, x] = canvas(W, H); x.drawImage(R.domElement, 0, 0, W, H); this.resize(); return cv; } catch (e) { console.warn('拍不到畫面', e); try { this.resize(); } catch { /* 算了 */ } return null; } }
  relight() { makeEnv(this.R); }   // 手機切走再回來，顯示卡的東西會不見
  // 眼睛會適應亮度：太陽底下暗一點、冰箱底下亮一點
  expose(p, dt) {
    const m = MOOD[this.mood], L = this.pL ||= new THREE.Vector4(), Y = c => c.r * 0.3 + c.g * 0.55 + c.b * 0.15; let e = 0.85; if (p) { this.probe(p.x, p.y + 4, p.z, L); e = Y(m.lamp) * L.x + Y(m.sun) * L.y + Y(m.amb) * L.z + Y(G.uHome.value) * L.w; const c = this.cam.pos; this.probe(c.x, c.y, c.z, L); e = e * 0.65 + 0.35 * (Y(m.lamp) * L.x + Y(m.sun) * L.y + Y(m.amb) * L.z + Y(G.uHome.value) * L.w); }
    const want = m.ex * clamp(Math.pow(0.86 / (e + 0.04), 0.6), 0.46, 1.75); this.ex = this.ex ? lerp(this.ex, want, 1 - Math.exp(-dt * 3.2)) : want; G.uEx.value = this.ex; this.lum = clamp(e * this.ex * 1.15, 0.2, 1);
  }
  resize() { const w = innerWidth, h = innerHeight; this.R.setPixelRatio(this.ratio); this.R.setSize(w, h, false); this.cam.c.aspect = w / h; this.w = w; this.h = h; }
  // 太慢就把解析度降一級，保持順
  pace(dt) { if (dt > 0.2) return; this.avg = lerp(this.avg ?? 0.016, dt, 0.03); this.slow = this.avg > 0.0225 ? this.slow + dt : 0; if (this.slow > 1.6 && this.ratio > 1) { this.ratio = Math.max(1, this.ratio - 0.25); this.slow = 0; this.avg = 0.016; this.resize(); } }
  project(x, y, z) { const v = this.v.set(x, y, z).applyMatrix4(this.cam.c.matrixWorldInverse), behind = v.z > -0.004; v.applyMatrix4(this.cam.c.projectionMatrix); let X = v.x, Y = v.y; if (behind) { X = -X; Y = -Y; } return { x: (X + 1) / 2 * this.w, y: (1 - Y) / 2 * this.h, behind, nx: X, ny: Y }; }
  frame(game, dt, o = {}) {
    if (this.hold) return; const r = game.roach, g = game.gran, dead = o.dead || 0, m = MOOD[this.mood]; this.t += dt; this.cam.update(r, g, dt, o); const eyes = this.cam.inside;
    { // 霧：炊粿那天整間淡淡的；人在殺蟲劑裡面就整片白
      const base = m.fog, inFog = game.inFog && !o.title && !o.home, want = inFog ? 5.5 : base ? base[3] : 0; this.fog += (want - this.fog) * Math.min(1, dt * (inFog ? 7 : 2.5)); const F = G.uFog.value, k = this.lum; if (inFog || !base) F.set(0.86 * k, 0.88 * k, 0.86 * k, this.fog); else F.set(base[0], base[1], base[2], this.fog);
      if (m.tv) { const t = this.t, f = 0.62 + 0.2 * Math.sin(t * 2.3) + 0.12 * Math.sin(t * 7.1 + 1) + (Math.sin(t * 0.9) > 0.86 ? 0.3 : 0), hue = 0.5 + 0.5 * Math.sin(t * 0.37); this.tvS.material.color.setRGB(lerp(0.55, 1, hue) * f, lerp(0.75, 0.85, hue) * f, lerp(1, 0.7, hue) * f); this.tvP.material.color.setRGB(lerp(0.2, 0.36, hue) * f, lerp(0.28, 0.3, hue) * f, lerp(0.42, 0.24, hue) * f); G.uAmb.value.copy(m.amb).multiplyScalar(0.8 + f * 0.45); }
      if (m.fire) { this.boomT -= dt; if (this.boomT <= 0) { this.boomT = 1.4 + Math.random() * 2.6; this.booms.push({ t: 0, c: FIRE[Math.floor(Math.random() * FIRE.length)] }); this.onBoom?.(); } let R = m.win.r, Gn = m.win.g, B = m.win.b; for (let i = this.booms.length - 1; i >= 0; i--) { const b = this.booms[i]; b.t += dt; const k = Math.exp(-b.t * 2.6) * smooth(0, 0.07, b.t) * 2.4; R += b.c[0] * k; Gn += b.c[1] * k; B += b.c[2] * k; if (b.t > 2) this.booms.splice(i, 1); } G.uWin.value.setRGB(R, Gn, B); G.uAmb.value.copy(m.amb).multiplyScalar(1 + (R + Gn + B - m.win.r - m.win.g - m.win.b) * 0.5); }
    } this.roach.update(r, dt, { fear: o.fear ?? 0, first: eyes, under: r.mode === 'climb' ? null : support(r.p.x, r.p.z, r.p.y, 0.5).h, dead }); this.gran.update(g, dt, r); this.ring.update(g.slip, { x: g.slip ? g.slip.c.x - g.x : 0, y: 0, z: g.slip ? g.slip.c.z - g.z : 1 }, eyes && g.slip ? Math.hypot(g.slip.c.x - r.p.x, g.slip.c.y - r.p.y, g.slip.c.z - r.p.z) : -1); this.food.update(game.foods, game.dish, dt, game.time, game.dish?.got); this.haz.update(game, dt, this.lum, eyes); this.expose(o.title ? null : r.p, dt); { const c = this.cam.c, H = G.uHole.value; c.updateMatrixWorld(); const q = this.project(r.p.x * 0.01 + r.n.x * 0.015, r.p.y * 0.01 + r.n.y * 0.015, r.p.z * 0.01 + r.n.z * 0.015), on = dead && !q.behind; H.set(q.x * this.R.getPixelRatio(), (this.h - q.y) * this.R.getPixelRatio(), on ? c.position.distanceTo(this.roach.group.position) : 0, eyes ? -1 : this.h * this.R.getPixelRatio() * 0.2); } this.R.render(this.scene, this.cam.c); if (eyes) { this.self.update(r, this.cam, dt, { fear: o.fear ?? 0 }); this.self.draw(this.R, this.cam.c.aspect); } else this.self.show = 0; this.after?.();
  }
}
