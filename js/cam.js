// 鏡頭：就是蟑螂的眼睛（離地 2 公分）。爬牆的時候，牆就是地板。
// 只有四個時候看得到自己：標題、每天開場（從背後鑽進眼睛裡）、被打到、回到家。
// 搖桿往哪推，就往畫面的哪裡跑：command() 把搖桿換成世界裡的方向。
import { THREE, clamp, lerp, smooth } from './core.js';
import { CONFIG as C } from './config.js';
import { support, headroom, ROOM, inHome, rayT } from './map.js';
import { inLane } from './gran.js';
const HOMESHOT = { c: [-159.6, 4.6, -222.5], t: [-161.2, 1.9, -242.5] };   // 回到家：從哪裡看、看哪裡
const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), wrap = a => { a %= PI * 2; return a > PI ? a - PI * 2 : a < -PI ? a + PI * 2 : a; };
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), X = V(), Y = V(), Z = V();
export class Cam {
  constructor() { this.c = new THREE.PerspectiveCamera(C.cam.fov, 1, 0.004, 9); this.calm = false; this.pos = V(); this.q = new THREE.Quaternion(); this.n = V(0, 1, 0); this.reset(0); }
  reset(yaw) { this.yaw = yaw; this.turn = 0; this.tilt = 0; this.mirror = false; this.pull = 0; this.danger = 0; this.fly = 0; this.run = 0; this.shakeT = 0; this.latch = null; this.mode = 'walk'; this.snap = true; this.base = null; this.deadT = 0; this.dive = 0; this.since = 9; this.spin = 0; this.inside = true; }
  // 被打到的時候，站在哪裡才看得到牠：從背後開始找，找到中間沒有東西擋住的地方
  spot(b, n) {
    const y0 = b.y + n.y * 1.6; let best = null, bt = 0;
    if (n.y > 0.5) for (const [d, h] of [[25, 19], [17, 25], [20, 9], [11, 6]]) for (const o of [0.5, -0.5, 1.2, -1.2, 2, -2, 2.8, -2.8]) { const a = this.yaw + o, x = clamp(b.x - Math.sin(a) * d, ROOM.x0 + 2, ROOM.x1 - 2), z = clamp(b.z - Math.cos(a) * d, ROOM.z0 + 2, ROOM.z1 - 2), t = rayT(b.x, y0, b.z, x, b.y + h, z); if (t > bt + 0.01) { bt = t; best = { a: o, d, h, t }; } if (t >= 1) return best; }
    else for (const [d, h] of [[30, 5], [22, 16], [22, -8], [14, 3]]) { const t = rayT(b.x + n.x * 1.6, b.y, b.z + n.z * 1.6, b.x + n.x * d, b.y + h, b.z + n.z * d); if (t > bt + 0.01) { bt = t; best = { a: 0, d, h, t }; } if (t >= 1) return best; }
    return best || { a: 0.5, d: 11, h: 6, t: 1 };
  }
  shake(a) { this.shakeT = Math.min(1.2, Math.max(this.shakeT, a)); }
  // 搖桿 → 要往世界的哪個方向
  command(s, r, dt) {
    const o = { x: 0, y: 0, z: 0, power: 0, fly: s.fly, hold: s.hold }, S = Math.atan2(s.x, s.y); this.rest = s.mag < 0.15 && !s.dragging ? (this.rest || 0) + dt : 0; if (s.lookX) { this.yaw -= s.lookX * 0.0062; this.latch = null; } if (s.lookY) this.tilt = clamp(this.tilt + s.lookY * 0.004, -0.9, 0.9);
    if (r.mode !== this.mode) {   // 剛爬上牆、剛翻上桌：搖桿沒變的話，就繼續往前，不會突然轉彎
      if (s.mag > 0.15 && r.mode === 'climb') this.latch = { a: S, d: { x: 0, y: 1, z: 0 } }; else if (s.mag > 0.15 && this.mode === 'climb' && r.mode === 'walk') this.latch = { a: S, d: { x: r.f.x, y: 0, z: r.f.z } }; else if (r.mode !== 'hop') this.latch = null;
      if (r.mode === 'climb') this.mirror = false; if (this.mode === 'climb' && r.mode === 'walk') this.turnTo(Math.atan2(r.f.x, r.f.z)); this.mode = r.mode;
    }
    if (s.mag < 0.15) { this.mirror = false; this.pull = 0; this.latch = null; return o; }
    o.power = s.mag; if (this.latch) { if (Math.abs(wrap(S - this.latch.a)) < 0.65) return Object.assign(o, this.latch.d); this.latch = null; }
    let { x, y } = s;
    if (r.mode === 'climb' && r.n.y < 0.5) { o.x = r.n.z * x; o.y = y; o.z = -r.n.x * x; return o; }
    if (this.mirror) { if (y > 0.2) this.mirror = false; else y = -y; }
    else if (y < -0.62) { this.pull += dt; if (this.pull > 0.07) { this.mirror = true; this.pull = 0; this.turn += PI; y = -y; const sn = Math.sin(this.yaw + PI), cs = Math.cos(this.yaw + PI); o.x = sn * y - cs * x; o.z = cs * y + sn * x; return o; } } else this.pull = 0;
    const yaw = this.yaw + this.turn, sn = Math.sin(yaw), cs = Math.cos(yaw); o.x = sn * y - cs * x; o.z = cs * y + sn * x;
    if (!s.dragging) this.yaw -= x * 2.9 * s.mag * dt * (r.mode === 'fly' ? 0.8 : 1); return o;
  }
  turnTo(y) { this.turn = wrap(y - this.yaw); }
  update(r, g, dt, { dead = 0, home = 0, title = 0, shot = null } = {}) {
    const A = C.cam, c = this.c, K = (k, d = dt) => (this.snap ? 1 : 1 - Math.exp(-k * d)), p = r.p, eyes = !dead && !home && !title, was = this.yaw; { const m = (this.calm ? 8 : A.spin) * dt, t = this.snap ? this.turn : clamp(this.turn * K(14), -m, m); this.yaw += t; this.turn -= t; }   // 轉身有最快速度，不然會暈
    const slip = g.slip && !g.slip.done ? g.slip : null, near = !slip ? 999 : slip.how === 'sweep' ? (inLane(slip, p, 2) && p.y < 6 ? 0 : 999) : Math.hypot(slip.c.x - p.x, slip.c.y - p.y, slip.c.z - p.z); this.danger += clamp((slip && near < (slip.r || C.slipper.ring) + 2 ? 1 : 0) - this.danger, -dt * 2.6, dt / A.danger.time); this.fly += ((r.mode === 'fly' || r.mode === 'air' ? 1 : 0) - this.fly) * K(6); this.run += (clamp(r.v / C.roach.run, 0, 1) - this.run) * K(5);
    const b = this.base ||= V(p.x, p.y, p.z); b.x += (p.x - b.x) * K(26); b.y += (p.y - b.y) * K(r.mode === 'walk' ? 14 : 20); b.z += (p.z - b.z) * K(26);
    // 她趴下來找你：轉過去看她的臉（你在動的時候不轉）
    if (g.state === 'peek' && this.rest > 0.25 && r.mode === 'walk' && !dead) { const q = g.last, dz = g.z > q.z ? 58 : -58; let a = Math.atan2(q.x - p.x, q.z + dz - p.z); if (!inHome(p.x, p.z, p.y, 2)) { const e = wrap(this.yaw - a); a += (e < 0 ? -1 : 1) * 0.28; } this.yaw += wrap(a - this.yaw) * K(3.4); }
    if (dt > 0) this.spin += (clamp(wrap(this.yaw - was) / Math.max(dt, 1e-3), -6, 6) - this.spin) * K(12);   // 轉得多快：觸角會慢半拍
    const pos = V(), dir = V(), up = V(0, 1, 0), d = smooth(0, 1, this.danger); let fov = A.fov, kp = 5, kr = 5; this.inside = eyes;
    if (title) { const a = title * 0.12; pos.set(-124 + Math.sin(a) * 4, 5.8 + Math.sin(a * 0.7) * 0.9, -142 + Math.cos(a * 0.8) * 3); dir.set(-72, 14, -74).sub(pos); fov = 80; }
    else if (home) {   // home＝沒被稿紙擋住的高度比例：蟑螂和桌子永遠擺在看得到的那一塊正中間
      const S = shot || HOMESHOT, t = Math.max(0.2435 / home, 0.44), dx = S.t[0] - S.c[0], dz = S.t[2] - S.c[2], L = Math.hypot(dx, dz), a = Math.atan2(S.t[1] - S.c[1], L) - Math.atan((1 - home) * t); pos.set(S.c[0], S.c[1], S.c[2]); dir.set(dx, Math.tan(a) * L, dz); fov = Math.atan(t) * 360 / PI;
    }
    else if (dead) { if (!this.deadT) { this.snap = true; this.at = this.spot(b, r.n); } this.deadT += dt; const s = this.at, k = s.t < 1 ? s.t * 0.88 : 1, a = this.yaw + s.a + (s.t < 1 ? 0 : this.deadT * 0.1 * Math.sign(s.a || 1)), n = r.n, q = smooth(0, 0.5, this.deadT); pos.set(b.x, b.y, b.z).add(n.y > 0.5 ? V(-Math.sin(a) * s.d * k, s.h * lerp(0.9, 1.08, q) * k, -Math.cos(a) * s.d * k) : V(n.x * s.d * k, s.h * k, n.z * s.d * k)); dir.set(b.x, b.y + 1.5, b.z).sub(pos); fov = 74; kp = kr = 7; }
    else {
      const n = r.n, wl = n.y < 0.5, calm = this.calm ? 0.2 : 1, h = d > 0 && !wl ? Math.min(A.eye + d * A.danger.up, Math.max(A.eye, headroom(p.x, p.z, p.y) - 0.8)) : A.eye + d * A.danger.up; if (this.n.x * n.x + this.n.y * n.y + this.n.z * n.z < 0.9) this.since = 0; else this.since += dt; this.n.set(n.x, n.y, n.z);   // since：換到另一個面多久了
      pos.set(b.x + n.x * h, b.y + n.y * h, b.z + n.z * h); this.t2 = (this.t2 || 0) + r.v * dt * 0.42; if (!wl) pos.y += Math.sin(this.t2) * 0.13 * calm;
      if (wl) { dir.set(r.f.x, r.f.y, r.f.z).addScaledVector(this.n, clamp(0.28 - this.tilt * 0.8 - d * 0.2, -0.5, 1.6)); up.copy(this.n); }
      else { const high = this.fly > 0.02 ? this.fly * clamp((p.y - support(p.x, p.z, p.y, 0.5).h) / 55, 0, 1) : 0; dir.set(Math.sin(this.yaw), clamp(0.1 - this.tilt * 0.8 - high * 0.42 - d * A.danger.down, -0.75, 1.1), Math.cos(this.yaw)); }
      fov = A.fov + (this.run * A.runFov + this.fly * A.flyFov) * (this.calm ? 0 : 1) + d * A.danger.fov * (this.calm ? 0.5 : 1); kp = 40; kr = lerp(this.calm ? 7 : 11, wl ? (this.calm ? 9 : 17) : 40, smooth(0.12, 0.5, this.since));   // 剛換面的時候慢慢轉，不會頭暈
      if (this.dive > 0) {   // 開場：從背後鑽進眼睛裡
        this.dive = Math.max(0, this.dive - dt / A.dive.time); const e = smooth(0, 0.82, this.dive), s = Math.sin(this.yaw), q = Math.cos(this.yaw); pos.lerp(X.set(b.x - s * A.dive.back, b.y + A.dive.up, b.z - q * A.dive.back), e); dir.normalize().lerp(X.set(s, -0.22, q).normalize(), e); this.inside = e < 0.12;
      }
    }
    if (this.snap) this.pos.copy(pos); else this.pos.lerp(pos, K(kp)); if (!title && !home) { this.pos.x = clamp(this.pos.x, ROOM.x0 + 1.2, ROOM.x1 - 1.2); this.pos.z = clamp(this.pos.z, ROOM.z0 + 1.2, ROOM.z1 - 1.2); this.pos.y = clamp(this.pos.y, 1, ROOM.h - 3); }
    Z.copy(dir).normalize().negate(); X.crossVectors(up, Z).normalize(); Y.crossVectors(Z, X); Q.setFromRotationMatrix(M.makeBasis(X, Y, Z)); { const a = this.q.angleTo(Q), most = eyes && this.since < 0.5 ? (this.calm ? 5 : 11) * dt : 9; if (this.snap || a < 1e-4) this.q.copy(Q); else this.q.slerp(Q, Math.min(K(kr), most / a)); }
    if (this.snap) c.fov = fov; else c.fov += (fov - c.fov) * K(d > 0.02 ? 16 : 7); this.snap = false; c.position.copy(this.pos).multiplyScalar(0.01); c.quaternion.copy(this.q);
    if (this.shakeT > 0) { this.shakeT = Math.max(0, this.shakeT - dt * 2.8); const a = this.shakeT * this.shakeT * (this.calm ? 0.12 : 1) * (eyes ? 0.6 : 1), t = performance.now() * 0.001; c.position.x += Math.sin(t * 71) * 0.009 * a; c.position.y += Math.abs(Math.sin(t * 57)) * 0.012 * a; c.rotateZ(Math.sin(t * 63) * 0.035 * a); }
    c.updateProjectionMatrix();
  }
}
