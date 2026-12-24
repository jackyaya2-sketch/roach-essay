// 地上的麻煩怎麼畫：蟑螂屋、殺蟲劑的白霧、掃把要掃的那條路、畚箕、熱水。只看 game 的資料，不改規則。
// 跟拖鞋的圈圈同一套講法：站在裡面＝地板變暗，亮的邊就是出口；站在外面＝紅邊，不要進去。
import { THREE, clamp, lerp, smooth } from './core.js';
import { CONFIG as C } from './config.js';
import { Kit, mt, tone, ball, cyl, tube, lathe, WEAVE } from './kit.js';
import { material, G } from './shade.js';
const HP = Math.PI / 2, TAU = Math.PI * 2, M4 = new THREE.Matrix4(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), q1 = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
const basic = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide });
// 蟑螂屋（公釐）：一片黏黏的底，上面一個紙屋頂，兩頭是開的
export function trapKit() {
  const k = new Kit(), w = C.trap.w * 10, l = C.trap.l * 10, h = 56, red = mt(0xd8402c, 0.75), yel = mt(0xf6c544, 0.7), glue = mt(0xe9b85a, 0.12), s = Math.hypot(w, h), a = Math.atan2(h, w);
  k.box(w * 2 + 6, 2.4, l * 2 + 4, mt(0xf3ead2, 0.8), 0, 1.2, 0, { r: 0.8 }); k.box(w * 2 - 8, 1.2, l * 2 - 10, glue, 0, 2.6, 0, { r: 0.5 });
  for (const q of [-1, 1]) { k.box(s + 3, 2.2, l * 2, red, q * w / 2, h / 2 + 2, 0, { rz: -q * a, r: 0.8 }); k.box(s * 0.36, 2.6, l * 2 + 1, yel, q * w * 0.52, h * 0.48 + 2, 0, { rz: -q * a, r: 0.8 }); k.box(9, 16, 2.6, yel, q * w * 0.5, h * 0.5 + 2, l * 0.55, { rz: -q * a, r: 1 }); }
  k.box(7, 3, l * 2 + 6, tone(red, 0.8), 0, h + 3, 0, { r: 1.2 }); return k;
}
// 畚箕（公釐）：紅色塑膠，開口朝 -Z
export function panKit() {
  const k = new Kit(), R = mt(0xd83a2e, 0.32), w = 300, d = 300, h = 92;
  k.box(w, 5, d, R, 0, 2.5, 0, { r: 2 }); k.box(w, h, 6, R, 0, h / 2, d / 2, { r: 2 }); for (const q of [-1, 1]) k.box(6, h * 0.8, d, R, q * w / 2, h * 0.4, 0, { r: 2, rx: 0.1 }); k.box(w * 0.94, 3, 18, tone(R, 0.75), 0, 3, -d / 2 + 4, { r: 1, rx: 0.3 });
  k.add(tube([[0, h * 0.7, d / 2], [0, h * 2.2, d / 2 + 190], [0, h * 6.5, d / 2 + 250]], 13, 8, { curve: true }), tone(R, 0.85)); return k;
}
// 一團一團的白煙：邊緣是軟的
// 顏色＝那一團煙所在的地方有多亮（aE），再照跟整個畫面一樣的曝光算，所以暗的地方看亮處的煙是白的、晚上的煙是暗的
const PUFF_V = `attribute vec3 aE; varying vec3 vN; varying vec3 vV; varying vec3 vE; void main() { mat4 m = modelMatrix * instanceMatrix; vec4 wp = m * vec4(position, 1.0); vN = normalize(mat3(m) * normal); vV = normalize(cameraPosition - wp.xyz); vE = aE; gl_Position = projectionMatrix * viewMatrix * wp; }`;
const PUFF_F = `uniform float uA, uEx; varying vec3 vN; varying vec3 vV; varying vec3 vE; void main() { float f = pow(max(dot(normalize(vN), normalize(vV)), 0.0), 1.7); vec3 c = vE * (0.82 + 0.18 * normalize(vN).y) * uEx; float p = max(c.r, max(c.g, c.b)); if (p > 0.76) c *= (1.0 - 0.0576 / (p - 0.52)) / p; gl_FragColor = vec4(pow(max(c, 0.0), vec3(1.0 / 2.2)), f * uA); }`;

export class HazardView {
  constructor(probe) {
    this.probe = probe; const g = this.group = new THREE.Group(); this.L = new THREE.Vector4(); this.t = 0;
    // 蟑螂屋：最多三個
    const tg = trapKit().geometry(); this.traps = [0, 1, 2].map(() => { const m = new THREE.Mesh(tg, material('live', { double: true })); m.scale.setScalar(0.001); m.visible = false; m.frustumCulled = false; g.add(m); return m; });
    this.pan = new THREE.Mesh(panKit().geometry(), material('live', { double: true })); this.pan.scale.setScalar(0.001); this.pan.visible = false; this.pan.frustumCulled = false; g.add(this.pan);
    // 白煙：殺蟲劑、蒸籠、熱水的蒸氣共用
    const N = this.N = 96, pg = new THREE.SphereGeometry(1, 14, 10); this.pE = new THREE.InstancedBufferAttribute(new Float32Array(N * 3).fill(1), 3); pg.setAttribute('aE', this.pE); this.puffM = new THREE.ShaderMaterial({ vertexShader: PUFF_V, fragmentShader: PUFF_F, uniforms: { uEx: G.uEx, uA: { value: 0.5 } }, transparent: true, depthWrite: false }); this.puffs = new THREE.InstancedMesh(pg, this.puffM, N); this.puffs.frustumCulled = false; this.puffs.renderOrder = 6; g.add(this.puffs); this.ps = Array.from({ length: N }, () => ({ life: 0 })); this.pi = 0;
    // 掃把要掃的那條路
    const L = this.lane = new THREE.Group(), plane = (m, o) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); q.rotation.x = -HP; q.renderOrder = o; L.add(q); return q; }; this.lWash = plane(basic(0x1b2f63, 0.2), 2); this.lFill = plane(basic(0x141d3a, 0.4), 3); this.lEdge = [-1, 1].map(() => plane(basic(0xd22f24, 0.95), 4));
    const px = new Uint8Array(32 * 4).fill(255); for (let i = 0; i < 32; i++) px[i * 4 + 3] = 255 * (1 - i / 31) ** 1.7; const tex = new THREE.DataTexture(px, 1, 32); tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true; this.lWall = [-1, 1].map(() => { const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide })); q.renderOrder = 5; L.add(q); return q; }); L.visible = false; g.add(L);
    // 熱水
    // 熱水：一灘淺藍的水，還在燙的時候邊是紅的，邊上有一圈矮矮的蒸氣（趴在地上也看得到那一圈）
    this.pud = [0, 1, 2].map(() => { const q = new THREE.Mesh(new THREE.CircleGeometry(1, 56), basic(0xcfeaff, 0.55)); q.rotation.x = -HP; q.renderOrder = 2; q.visible = false; g.add(q); const e = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 56), basic(0xd22f24, 0.9)); e.renderOrder = 3; e.position.set(0, 0, 0.0004); q.add(e); const w = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 56, 1, true), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide })); w.renderOrder = 5; w.visible = false; g.add(w); q.userData.wall = w; return q; });
  }
  day(game) { for (const p of this.ps) p.life = 0; this.pan.visible = false; this.lane.visible = false; for (const q of this.pud) q.visible = q.userData.wall.visible = false; this.steamT = 0; this.set(game.traps); }
  set(traps) { this.traps.forEach((m, i) => { const t = traps[i]; m.visible = !!t; if (!t) return; m.position.set(t.x * 0.01, 0.0004, t.z * 0.01); m.rotation.y = t.ry; m.scale.set(0.001, 0.001, 0.001); this.probe(t.x, 4, t.z, this.L); m.material.uniforms.uL.value.copy(this.L); m.userData.t = t; }); }
  // 一團煙。r 公分；vy 每秒往上飄幾公分
  // min：最少多亮（殺蟲劑的霧在暗的角落也要看得到）
  puff(x, y, z, r, life, { vx = 0, vy = 0, vz = 0, grow = 0.4, fade = 0.6, swell = 0, min = 0 } = {}) { const i = this.pi = (this.pi + 1) % this.N, p = this.ps[i], L = this.L, a = this.pE.array, la = G.uLamp.value, su = G.uSun.value, am = G.uAmb.value, ho = G.uHome.value; Object.assign(p, { x, y, z, r, life, max: life, vx, vy, vz, grow, fade, swell, ph: Math.random() * 6.28 }); this.probe(x, y, z, L); a[i * 3] = Math.max(min, (la.r * L.x + su.r * L.y + am.r * L.z + ho.r * L.w) * 0.94); a[i * 3 + 1] = Math.max(min, (la.g * L.x + su.g * L.y + am.g * L.z + ho.g * L.w) * 0.94); a[i * 3 + 2] = Math.max(min, (la.b * L.x + su.b * L.y + am.b * L.z + ho.b * L.w) * 0.94); this.pE.needsUpdate = true; }
  cloud(c, life = C.spray.life) { const R = C.spray.r, n = 15; for (let i = 0; i < n; i++) { const a = i / n * TAU + Math.random(), d = Math.sqrt(Math.random()) * R * 0.72, h = Math.random() * R * 0.5; this.puff(c.x + Math.sin(a) * d, c.y + 6 + h, c.z + Math.cos(a) * d, R * (0.3 + Math.random() * 0.22), life - Math.random() * 0.5, { vy: 0.6, grow: 0.45, fade: 0.7, min: 0.62 }); } }
  jet(from, to) { for (let i = 0; i < 7; i++) { const k = (i + 1) / 8; this.puff(lerp(from.x, to.x, k), lerp(from.y, to.y, k), lerp(from.z, to.z, k), 4 + k * 9, 0.35 + k * 0.4, { grow: 0.1, fade: 0.3, min: 0.62 }); } }
  steam(x, y, z, r = 9, n = 1) { for (let i = 0; i < n; i++) this.puff(x + (Math.random() - 0.5) * r, y, z + (Math.random() - 0.5) * r, r * (0.6 + Math.random() * 0.5), 1.5 + Math.random(), { vy: 22 + Math.random() * 14, grow: 0.5, fade: 1, swell: 0.9 }); }
  dust(s) { for (let i = 0; i < 10; i++) { const k = (i + 0.5) / 10, w = (Math.random() - 0.5) * s.half * 1.6; this.puff(s.a.x + s.d.x * s.len * k + s.d.z * w, 3, s.a.z + s.d.z * s.len * k - s.d.x * w, 9 + Math.random() * 7, 0.5 + k * 0.4, { vx: s.d.x * 60, vz: s.d.z * 60, vy: 8, grow: 0.12, fade: 0.35 }); } }
  // lum：現在這裡有多亮（白煙在晚上不要自己發光）；eye：眼睛的位置（公分）
  update(game, dt, lum = 1, first = true) {
    this.t += dt; const t = this.t, g = game.gran, r = game.roach, slip = g.slip;
    for (const m of this.traps) { const d = m.userData.t; if (!m.visible || !d) continue; const want = d.on ? 1 : 0.16; m.scale.y += (0.001 * want - m.scale.y) * Math.min(1, dt * 14); }
    // 白煙
    let on = false; for (let i = 0; i < this.N; i++) { const p = this.ps[i]; if (p.life > 0) { on = true; p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= 1 - 2.5 * dt; p.vz *= 1 - 2.5 * dt; const a = p.max - p.life, k = smooth(0, p.grow, a) * smooth(0, p.fade, p.life), s = p.r * (1 + p.swell * a / p.max) * k * (1 + Math.sin(t * 1.7 + p.ph) * 0.06) * 0.01; M4.makeScale(s, s * 0.82, s); M4.setPosition(p.x * 0.01, p.y * 0.01, p.z * 0.01); } else M4.makeScale(0, 0, 0); this.puffs.setMatrixAt(i, M4); }
    this.puffs.visible = on; if (on) this.puffs.instanceMatrix.needsUpdate = true;
    // 炊粿那天：瓦斯爐上一直冒蒸氣
    if (game.cfg?.fog) { this.steamT -= dt; if (this.steamT <= 0) { this.steamT = 0.16; this.steam(168, 118, -228, 16); } }
    // 掃把的路
    const L = this.lane, sw = slip && slip.how === 'sweep' && !slip.done ? slip : null; L.visible = !!sw;
    if (sw) {
      const k = clamp(sw.t / sw.warn, 0, 1), W = sw.half * 0.02, len = sw.len * 0.01, yaw = Math.atan2(sw.d.x, sw.d.z), x = r.p.x - sw.a.x, z = r.p.z - sw.a.z, along = x * sw.d.x + z * sw.d.z, across = x * sw.d.z - z * sw.d.x, inside = first && along > 0 && along < sw.len && Math.abs(across) < sw.half && r.p.y < 6, hot = k > 0.72, a = smooth(0, 0.1, sw.t);
      L.position.set(sw.a.x * 0.01, 0.0015, sw.a.z * 0.01); L.rotation.y = yaw; this.lWash.scale.set(W, len, 1); this.lWash.position.set(0, 0, len / 2); this.lWash.material.color.setHex(inside ? (hot ? 0x4a0a0c : 0x0a0d1c) : hot ? 0xd22f24 : 0x1b2f63); this.lWash.material.opacity = (inside ? 0.3 + k * 0.38 : 0.13 + k * 0.17) * a;
      this.lFill.scale.set(W * 0.96, len * k, 1); this.lFill.position.set(0, 0.0003, len * k / 2); this.lFill.material.opacity = inside ? 0 : 0.34;
      this.lEdge.forEach((e, i) => { const s = i ? 1 : -1; e.scale.set(0.025, len, 1); e.position.set(s * W / 2, 0.0005, len / 2); e.material.color.setHex(inside ? 0xffffff : hot ? 0xd22f24 : 0x1b2f63); e.material.opacity = (inside ? 0.85 : 0.95) * a; });
      this.lWall.forEach((e, i) => { const s = i ? 1 : -1; e.visible = inside; e.scale.set(len, 0.07, 1); e.rotation.y = HP; e.position.set(s * W / 2, 0.035, len / 2); e.material.opacity = 0.95 * a; });
    }
    // 畚箕
    const pn = game.pan; this.pan.visible = !!pn; if (pn) { const s = this.panDir ||= { x: 0, z: 1 }; if (this.panFor !== pn) { this.panFor = pn; const dx = pn.to.x - pn.from.x, dz = pn.to.z - pn.from.z, l = Math.hypot(dx, dz); if (l > 1) { s.x = dx / l; s.z = dz / l; } else { s.x = Math.sin(g.yaw); s.z = Math.cos(g.yaw); } this.probe(pn.to.x, 6, pn.to.z, this.L); this.pan.material.uniforms.uL.value.copy(this.L); } this.pan.position.set((pn.to.x + s.x * 7) * 0.01, 0.0005, (pn.to.z + s.z * 7) * 0.01); this.pan.rotation.y = Math.atan2(s.x, s.z); }
    // 熱水
    const W = C.water; this.pud.forEach((q, i) => { const d = game.puddles[i], w = q.userData.wall; q.visible = w.visible = !!d; if (!d) return; const s = d.r * 0.01, end = W.grow + W.hot, cool = smooth(end - 0.5, end, d.t), gone = 1 - smooth(end, end + 1.2, d.t), e = q.children[0]; q.position.set(d.x * 0.01, 0.0013 + i * 0.0002, d.z * 0.01); q.scale.set(s, s, 1); q.material.opacity = 0.55 * gone; e.material.opacity = 0.9 * gone; e.material.color.setRGB(lerp(0.82, 1, cool), lerp(0.18, 1, cool), lerp(0.14, 1, cool));
      const h = 0.085 * (1 - cool * 0.6) * (1 + Math.sin(t * 5 + i) * 0.08); w.position.set(d.x * 0.01, h / 2, d.z * 0.01); w.scale.set(s, h, s); w.material.opacity = 0.7 * gone * (1 - cool * 0.5);
      if (d.hot && Math.random() < dt * 16) { const a = Math.random() * TAU, e2 = Math.sqrt(Math.random()) * d.r; this.steam(d.x + Math.sin(a) * e2, 2, d.z + Math.cos(a) * e2, 11); } });
  }
}
