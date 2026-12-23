// 鏡頭。平常貼著地面跟在後面；拖鞋要打下來時 0.15 秒退後拉高；爬牆時面對牆；也可以切成第一視角。
// 搖桿往哪推，就往畫面的哪裡跑：command() 把搖桿換成世界裡的方向。
import { THREE, clamp, lerp, smooth } from './core.js';
import { CONFIG as C } from './config.js';
import { rayT, headroom, ROOM, HOME, inHome } from './map.js';
const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), wrap = a => { a %= PI * 2; return a > PI ? a - PI * 2 : a < -PI ? a + PI * 2 : a; };
export class Cam {
  constructor() { this.c = new THREE.PerspectiveCamera(C.cam.near.fov, 1, 0.004, 9); this.first = false; this.calm = false; this.pos = V(); this.tar = V(); this.up = V(0, 1, 0); this.reset(0); }
  reset(yaw) { this.yaw = yaw; this.turn = 0; this.tilt = 0; this.mirror = false; this.pull = 0; this.danger = 0; this.fly = 0; this.wall = 0; this.shakeT = 0; this.far = 1; this.latch = null; this.mode = 'walk'; this.snap = true; this.base = null; this.deadT = 0; this.roll = 0; }
  shake(a) { this.shakeT = Math.min(1.2, Math.max(this.shakeT, a)); }
  // 搖桿 → 要往世界的哪個方向
  command(s, r, dt) {
    const o = { x: 0, y: 0, z: 0, power: 0, fly: s.fly, hold: s.hold }, S = Math.atan2(s.x, s.y); this.rest = s.mag < 0.15 && !s.dragging ? (this.rest || 0) + dt : 0; if (s.lookX) { this.yaw -= s.lookX * 0.0062; this.latch = null; } if (s.lookY) this.tilt = clamp(this.tilt + s.lookY * 0.004, -0.5, 0.9);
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
    if (!s.dragging) this.yaw -= x * (this.first ? 2.9 : 2.3) * s.mag * dt * (r.mode === 'fly' ? 0.8 : 1); return o;
  }
  turnTo(y) { this.turn = wrap(y - this.yaw); }
  update(r, g, dt, { dead = 0, home = 0, title = 0 } = {}) {
    const A = C.cam, c = this.c, K = (k, d = dt) => (this.snap ? 1 : 1 - Math.exp(-k * d)), p = r.p, first = this.first && !dead && !home; { const t = this.turn * K(first ? 14 : 11); this.yaw += t; this.turn -= t; }
    const slip = g.slip && !g.slip.done ? g.slip : null, near = slip ? Math.hypot(slip.c.x - p.x, slip.c.y - p.y, slip.c.z - p.z) : 99, want = slip && near < 48 && !first ? 1 : 0; this.danger += clamp(want - this.danger, -dt * 2.2, dt / A.danger.time); this.fly += ((r.mode === 'fly' || r.mode === 'air' ? 1 : 0) - this.fly) * K(6); const climb = r.mode === 'climb' || (r.mode === 'hop' && r.hop && r.hop.k !== 0); this.wall += ((climb ? 1 : 0) - this.wall) * K(9); if (r.mode === 'climb' || r.mode === 'hop') this.wn = r.mode === 'hop' && r.hop ? r.hop.m : r.n;
    const b = this.base ||= V(p.x, p.y, p.z); b.x += (p.x - b.x) * K(26); b.y += (p.y - b.y) * K(r.mode === 'walk' ? 14 : 20); b.z += (p.z - b.z) * K(26);
    // 她趴下來找你：轉過去看她的臉（你在動的時候不轉）
    if (g.state === 'peek' && this.rest > 0.25 && r.mode === 'walk' && !dead) { const q = g.last, dz = g.z > q.z ? 58 : -58; let a = Math.atan2(q.x - p.x, q.z + dz - p.z); if (!inHome(p.x, p.z, p.y, 2)) { const e = wrap(this.yaw - a); a += (e < 0 ? -1 : 1) * 0.28; } this.yaw += wrap(a - this.yaw) * K(3.4); }
    const pos = V(), tar = V(), d = smooth(0, 1, this.danger); let fov = A.near.fov, up = V(0, 1, 0);
    if (title) { const a = title * 0.12; pos.set(-124 + Math.sin(a) * 4, 5.8 + Math.sin(a * 0.7) * 0.9, -142 + Math.cos(a * 0.8) * 3); tar.set(-72, 14, -74); fov = 80; }
    else if (home) {   // home＝沒被稿紙擋住的高度比例：蟑螂和桌子永遠擺在看得到的那一塊正中間
      const t = Math.max(0.2435 / home, 0.44), dx = -161.2 + 159.6, dz = -242.5 + 222.5, L = Math.hypot(dx, dz), a = Math.atan2(1.9 - 4.6, L) - Math.atan((1 - home) * t); pos.set(-159.6, 4.6, -222.5); tar.set(-159.6 + dx, 4.6 + Math.tan(a) * L, -222.5 + dz); fov = Math.atan(t) * 360 / PI;
    }
    else if (dead) { this.deadT += dt; const a = this.yaw + 0.5 + this.deadT * 0.16, n = r.n, q = smooth(0, 0.5, this.deadT); pos.set(b.x, b.y, b.z).add(n.y > 0.5 ? V(-Math.sin(a) * 25, lerp(17, 21, q), -Math.cos(a) * 25) : V(n.x * 30, 5, n.z * 30)); tar.set(b.x, b.y + 1.5, b.z); fov = 74; }
    else if (first) {
      const n = r.n, wl = n.y < 0.5; pos.set(b.x + n.x * A.first.up, b.y + n.y * A.first.up, b.z + n.z * A.first.up); const bob = Math.sin(this.t2 = (this.t2 || 0) + r.v * dt * 0.42) * 0.13 * (this.calm ? 0.2 : 1); pos.y += wl ? 0 : bob; fov = A.first.fov; const f = wl ? r.f : { x: Math.sin(this.yaw), y: clamp(0.1 - this.tilt * 0.8, -0.5, 0.9), z: Math.cos(this.yaw) }; tar.copy(pos).add(V(f.x + n.x * (wl ? 0.28 : 0), f.y, f.z + n.z * (wl ? 0.28 : 0)).multiplyScalar(20)); if (wl) up.set(n.x, 0, n.z);
    } else {
      const s = Math.sin(this.yaw), q = Math.cos(this.yaw), room = headroom(b.x, b.z, b.y), low = room < 26 ? clamp((26 - room) / 12, 0, 1) : 0, back = lerp(A.near.back, A.danger.back, d) + this.fly * 9, h = lerp(lerp(A.near.up + this.tilt * 11, A.danger.up, d) + this.fly * 5, Math.max(1.6, room * 0.42), low), P0 = V(b.x - s * back, b.y + h, b.z - q * back), T0 = V(b.x + s * 9, b.y + lerp(A.near.look + this.fly * 1.5, 0.5, d), b.z + q * 9);
      if (slip) T0.lerp(V(slip.c.x, slip.c.y, slip.c.z), 0.35 * d); fov = lerp(A.near.fov, A.danger.fov, d);
      if (this.wall > 0.01 && this.wn) { const n = this.wn, w = smooth(0, 1, this.wall), k = lerp(25, 33, d); P0.lerp(V(b.x + n.x * k, b.y - 8 + this.tilt * 14, b.z + n.z * k), w); T0.lerp(V(b.x, b.y + 5, b.z), w); if (r.mode === 'climb') { const y = Math.atan2(-n.x, -n.z); this.yaw += wrap(y - this.yaw) * K(7); } }
      pos.copy(P0); tar.copy(T0); const ax = b.x + r.n.x * 3.2, ay = b.y + r.n.y * 3.2, az = b.z + r.n.z * 3.2, L = Math.hypot(pos.x - ax, pos.y - ay, pos.z - az), t = Math.max(0.16, rayT(ax, ay, az, pos.x, pos.y, pos.z) - 1.8 / L); this.far = t < this.far ? lerp(this.far, t, K(30)) : lerp(this.far, t, K(4)); pos.set(lerp(ax, pos.x, this.far), lerp(ay, pos.y, this.far), lerp(az, pos.z, this.far)); if (inHome(b.x, b.z, b.y, 4)) { pos.z = Math.max(pos.z, Math.min(b.z - 6, -233)); pos.x = clamp(pos.x, HOME.x0 + 4, HOME.x1 - 4); }
    }
    const k = title || home ? 5 : dead ? 7 : d > 0.02 ? 22 : first ? 40 : 17; if (this.snap) { this.pos.copy(pos); this.tar.copy(tar); this.up.copy(up); } else { this.pos.lerp(pos, K(k)); this.tar.lerp(tar, K(k)); this.up.lerp(up, K(10)).normalize(); } this.snap = false; c.fov += (fov - c.fov) * K(d > 0.02 ? 16 : 7); if (!title && !home) { this.pos.x = clamp(this.pos.x, ROOM.x0 + 1.2, ROOM.x1 - 1.2); this.pos.z = clamp(this.pos.z, ROOM.z0 + 1.2, ROOM.z1 - 1.2); this.pos.y = clamp(this.pos.y, 1, ROOM.h - 3); }
    c.up.copy(this.up); c.position.copy(this.pos).multiplyScalar(0.01); c.lookAt(this.tar.x * 0.01, this.tar.y * 0.01, this.tar.z * 0.01);
    if (this.shakeT > 0) { this.shakeT = Math.max(0, this.shakeT - dt * 2.8); const a = this.shakeT * this.shakeT * (this.calm ? 0.12 : 1), t = performance.now() * 0.001; c.position.x += Math.sin(t * 71) * 0.009 * a; c.position.y += Math.abs(Math.sin(t * 57)) * 0.012 * a; c.rotateZ(Math.sin(t * 63) * 0.035 * a); }
    c.updateProjectionMatrix();
  }
}
