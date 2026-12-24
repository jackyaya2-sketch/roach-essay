// 從蟑螂的眼睛看得到的自己：兩根觸角、兩隻前腳、抱著的菜。
// 另外畫一層蓋在最上面，所以臉貼著牆也不會穿進去。單位公釐，眼睛在原點往 -Z 看，地板在 -20
import { THREE, clamp, lerp } from './core.js';
import { Kit, mt, tone, tube, ball } from './kit.js';
const ease = (dt, k) => 1 - Math.exp(-k * dt), PI = Math.PI;
export class Self {
  constructor(mat) {
    this.scene = new THREE.Scene(); this.c = new THREE.PerspectiveCamera(84, 1, 0.003, 0.4); const g = this.group = new THREE.Group(), L = mt(0x7a4422, 0.4), W = mt(0xb06a35, 0.3), D = tone(L, 0.8), mesh = k => { const m = new THREE.Mesh(k.geometry(), mat); m.frustumCulled = false; return m; }; g.scale.setScalar(0.001); this.scene.add(g);
    // 觸角：從左右兩側伸進來，細細的，不擋路
    this.ants = [-1, 1].map(s => { const k = new Kit(); k.add(tube([[0, 0, 0], [s * -0.6, 5.5, -6], [s * -0.2, 11, -14], [s * 1.6, 15.5, -26]], t => 0.24 - t * 0.15, 7, { curve: true, steps: 26 }), L); k.add(ball(0.2, 8, 6), L, s * 1.6, 15.5, -26); const m = mesh(k); m.position.set(s * 10.4, -11.5, -22); g.add(m); return m; });
    // 前腳：兩隻圓圓的小腳，從正下方伸出來
    this.legs = [-1, 1].map(s => { const k = new Kit(); k.add(tube([[0, 0, 0], [s * 0.7, 4.2, -5], [s * 0.2, 5.0, -10], [s * -0.9, 3.6, -17], [s * -1.5, 2.6, -21]], t => 0.74 - t * 0.36, 9, { curve: true, steps: 18 }), W); k.add(ball(0.78, 14, 10), D, s * -1.6, 2.5, -21.5, { sz: 1.25, sy: 0.85 }); const m = mesh(k); m.position.set(s * 4.6, -20.6, -15.5); g.add(m); return m; });
    this.hold = new THREE.Group(); this.hold.position.set(0, -16.5, -37); g.add(this.hold); this.t = 0; this.w = 0; this.got = 0; this.show = 0; this.air = 0; this.mv = 0; this.fear = 0; this.grab = 0;
  }
  carry(obj) { this.hold.clear(); if (obj) this.hold.add(obj); this.got = 0; }
  update(r, cam, dt, { fear = 0 } = {}) {
    this.t += dt; this.grab = Math.max(0, this.grab - dt * 3.6); const t = this.t, E = k => ease(dt, k), full = this.hold.children.length > 0; this.show += (1 - this.show) * E(7); this.got += ((full ? 1 : 0) - this.got) * E(9); this.fear += (fear - this.fear) * E(9); this.air += ((r.mode === 'fly' || r.mode === 'air' || r.mode === 'hop' ? 1 : 0) - this.air) * E(12); this.mv += (clamp(r.v / 44, 0, 1) - this.mv) * E(10); this.w += r.v * dt * 0.95;
    const q = Math.sin(this.grab * PI), sway = clamp(cam.spin * 0.035, -0.16, 0.16), run = this.mv, f = this.fear, bob = Math.sin(this.w) * 0.5 * run, G = this.group; G.position.set(0, (-(1 - this.show) * 14 + bob * 0.4) * 0.001, 0); G.rotation.set(0, sway * 0.5, 0);
    // 根部要藏在畫面外：直拿從左右兩邊伸進來，橫拿和電腦從正下方張開
    const asp = this.c.aspect, wide = asp > 0.68 ? 1 : 0;
    this.ants.forEach((m, i) => { const s = i ? 1 : -1; m.position.set(s * lerp(19.8 * asp + 1.2, 5.2, wide), lerp(-11.5, -20.8, wide), lerp(-22, -20, wide)); m.scale.setScalar(1 + wide * 0.3); m.rotation.set(wide * 0.5 + Math.sin(t * 2.1 + i * 1.7) * 0.05 + f * Math.sin(t * 41 + i * 2) * 0.022 - run * 0.07 + this.air * 0.12, sway * 1.4 - s * (run * 0.07 + this.air * 0.1 + Math.sin(t * 57 + i) * 0.016 * this.air), Math.sin(t * 1.5 + i * 2.3) * 0.05 + s * (f * 0.06 - wide * 0.6) + bob * 0.02); });
    this.legs.forEach((m, i) => { const s = i ? 1 : -1, w = this.w + i * PI, step = run * (1 - this.got) * (1 - this.air), lift = Math.max(0, Math.cos(w)) * step; m.position.set(s * (4.6 + this.got * 1.2 - q * 1.0), -20.6 + this.got * 1.6 + q * 3 - this.air * 5, -15.5 - Math.sin(w) * 3.4 * step - this.got * 1.5 + this.air * 2); m.rotation.set(lift * 0.13 + this.got * 0.03 + q * 0.1 - this.air * 0.1, s * (q * 0.1 - this.got * 0.02), 0); });
    this.hold.visible = full; this.hold.position.set(Math.sin(this.w * 0.5) * 0.5 * run, lerp(-27, -17, this.got) + Math.abs(Math.sin(this.w * 0.5)) * 0.7 * run, -36); this.hold.rotation.set(0.06, sway, Math.sin(this.w * 0.5) * 0.05 * run);
  }
  draw(R, aspect) { const c = this.c; if (c.aspect !== aspect) { c.aspect = aspect; c.updateProjectionMatrix(); } R.autoClear = false; R.clearDepth(); R.render(this.scene, c); R.autoClear = true; }
}
