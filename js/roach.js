// 蟑螂的動作：走、跑、爬、跳、掉下來、飛。只算位置，不碰畫面。
// p 是腳底貼著的那一點、n 是那個面朝哪（地上朝上，牆面朝外）、f 是頭朝哪。單位公分。
import { CONFIG as C } from './config.js';
import { BOXES, ROOM, support, headroom } from './map.js';

const R = C.roach, STEP = 3.2, UP = { x: 0, y: 1, z: 0 };
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const FACES = [{ x: 1, y: 0, z: 0 }, { x: -1, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }, { x: 0, y: 0, z: -1 }];
const faceAt = (b, n) => (n.x ? (n.x > 0 ? b.x1 : b.x0) : n.z > 0 ? b.z1 : b.z0);
const within = (b, x, y, z, m = 0) => x > b.x0 + m && x < b.x1 - m && y > b.y0 + m && y < b.y1 - m && z > b.z0 + m && z < b.z1 - m;
const insideAny = (x, y, z, skip) => BOXES.find(b => b !== skip && within(b, x, y, z, 0.05));

export class Roach {
  constructor() { this.events = []; this.reset([0, 0, 0], 0); }
  reset([x, y, z], yaw = 0) {
    this.p = { x, y, z }; this.n = { ...UP }; this.f = { x: Math.sin(yaw), y: 0, z: Math.cos(yaw) };
    this.mode = 'walk'; this.on = support(x, z, y).on; this.wall = null;
    this.v = 0; this.vx = 0; this.vy = 0; this.vz = 0; this.gait = 'still'; this.still = 0; this.push = 0; this.hop = null;
    this.flyT = 0; this.cool = 0; this.time = 0; this.stepAcc = 0; this.carry = null; this.fast = 1; this.airT = 0; this.k = 1; this.held = null; this.noFly = false;   // k：現在的速度倍率（白霧、修辭卡）；held：被黏住或在畚箕裡，動不了
    this.events.length = 0;
  }
  say(type, o) { this.events.push({ type, ...o }); }
  get speed() { return this.mode === 'fly' || this.mode === 'air' ? Math.hypot(this.vx, this.vy, this.vz) : this.v; }
  get yaw() { return Math.atan2(this.f.x, this.f.z); }
  get place() { return this.mode === 'climb' ? this.wall?.id : this.on ? this.on.id : 'floor'; }

  // cmd：{ x, y, z 想去的方向（世界座標）, power 0~1, fly 剛按下飛, hold 按著飛 }
  update(dt, cmd) {
    this.time += dt; if (this.cool > 0 && this.mode !== 'fly') this.cool = Math.max(0, this.cool - dt);
    if (this.held) { this.v = 0; this.still = 0; this.gait = 'still'; return; }
    const go = cmd.power > 0.15;
    if (cmd.fly) this.pressFly(cmd);
    if (this.mode === 'hop') this.doHop(dt);
    else if (this.mode === 'fly') this.doFly(dt, cmd);
    else if (this.mode === 'air') this.doAir(dt, cmd);
    else {
      this.gait = !go ? 'still' : cmd.power < 0.62 ? 'walk' : 'run';
      const want = (this.gait === 'still' ? 0 : this.gait === 'walk' ? R.walk : R.run * this.fast) * (this.carry ? R.carry : 1) * (this.mode === 'climb' ? R.climb : 1) * this.k;
      this.v += (want - this.v) * Math.min(1, (want < this.v ? 15 : R.accel) * dt); if (!go && this.v < 0.6) this.v = 0;
      if (this.mode === 'walk') this.doWalk(dt, cmd, go); else this.doClimb(dt, cmd, go);
      if (this.gait === 'run' && this.v > 20) { this.stepAcc += this.v * dt; if (this.stepAcc > 5) { this.stepAcc = 0; this.say('step'); } }
    }
    if (this.v < 1 && (this.mode === 'walk' || this.mode === 'climb')) this.still += dt; else this.still = 0;
  }

  // ---------- 地上、桌上 ----------
  doWalk(dt, cmd, go) {
    const p = this.p, l = Math.hypot(cmd.x, cmd.z);
    if (go && l > 1e-3) this.turn({ x: cmd.x / l, y: 0, z: cmd.z / l }, dt, 16);
    const mv = go && l > 1e-3 ? { x: cmd.x / l, y: 0, z: cmd.z / l } : this.f, ox = p.x, oz = p.z;
    p.x += mv.x * this.v * dt; p.z += mv.z * this.v * dt;
    const hit = this.pushOut(p, p.y);
    if (hit && go && hit.b.climb && -(mv.x * hit.n.x + mv.z * hit.n.z) > 0.5) { this.push += dt; if (this.push > (hit.b.x1 - hit.b.x0 < 12 && hit.b.z1 - hit.b.z0 < 12 ? 0.15 : 0.06)) { this.attach(hit.b, hit.n); this.say('climb', { id: hit.b.id }); return; } } else this.push = 0;
    const s = support(p.x, p.z, p.y, STEP);
    if (s.h > p.y - 0.8) { p.y = s.h; if (s.on !== this.on) this.arrive(s.on); return; }
    // 邊緣：用跑的就衝出去，慢慢走會停在邊邊
    if (this.v > 24) { this.leap(mv.x * this.v, 0, mv.z * this.v); this.say('fall', { from: this.on?.id, h: p.y - s.h }); } else { p.x = ox; p.z = oz; this.v = 0; }
  }
  arrive(on) { this.on = on; this.say('on', { id: on ? on.id : 'floor' }); }
  // 撞到側面：推出來，回傳撞到誰、那個面朝哪
  pushOut(p, y, r = R.size, step = STEP) {
    let hit = null;
    for (let k = 0; k < 2; k++) for (const b of BOXES) {
      if (b.y1 <= y + step || b.y0 >= y + R.tall * 0.85 || p.x <= b.x0 - r || p.x >= b.x1 + r || p.z <= b.z0 - r || p.z >= b.z1 + r) continue;
      const d = [b.x1 + r > ROOM.x1 ? 1e9 : b.x1 + r - p.x, b.x0 - r < ROOM.x0 ? 1e9 : p.x - b.x0 + r, b.z1 + r > ROOM.z1 ? 1e9 : b.z1 + r - p.z, b.z0 - r < ROOM.z0 ? 1e9 : p.z - b.z0 + r]; if (b.wall) d[0] = b.id === 'wallL' ? 0 : 1e9, d[1] = b.id === 'wallR' ? 0 : 1e9, d[2] = b.id === 'wallB' ? 0 : 1e9, d[3] = b.id === 'wallF' ? 0 : 1e9; let i = 0; for (let j = 1; j < 4; j++) if (d[j] < d[i]) i = j;
      if (i === 0) p.x = b.x1 + r; else if (i === 1) p.x = b.x0 - r; else if (i === 2) p.z = b.z1 + r; else p.z = b.z0 - r;
      hit = { b, n: FACES[i] };
    }
    return hit;
  }
  turn(d, dt, k) {   // 頭慢慢轉過去（一直貼著腳下那個面）
    const a = Math.min(1, k * dt), f = this.f; let x = f.x + (d.x - f.x) * a, y = f.y + (d.y - f.y) * a, z = f.z + (d.z - f.z) * a, l = Math.hypot(x, y, z);
    if (l < 0.2) { const s = { x: this.n.y * d.z - this.n.z * d.y, y: this.n.z * d.x - this.n.x * d.z, z: this.n.x * d.y - this.n.y * d.x }; x = f.x + s.x * 0.5; y = f.y + s.y * 0.5; z = f.z + s.z * 0.5; l = Math.hypot(x, y, z) || 1; }
    f.x = x / l; f.y = y / l; f.z = z / l;
  }

  // ---------- 牆面、桌腳、櫃門 ----------
  attach(b, n, y = null, lat = null) {
    this.mode = 'climb'; this.wall = b; this.on = null; this.n = { ...n }; this.push = 0; this.vy = 0;
    const p = this.p; if (y != null) p.y = y; if (n.x) { p.x = faceAt(b, n); if (lat != null) p.z = lat; p.z = clamp(p.z, b.z0 + 0.3, b.z1 - 0.3); } else { p.z = faceAt(b, n); if (lat != null) p.x = lat; p.x = clamp(p.x, b.x0 + 0.3, b.x1 - 0.3); }
    const up = dot(this.f, n) < 0 || Math.abs(dot(this.f, n)) > 0.7 ? 1 : this.f.y; this.f = { x: this.f.x - n.x * dot(this.f, n), y: up, z: this.f.z - n.z * dot(this.f, n) }; const l = Math.hypot(this.f.x, this.f.y, this.f.z) || 1; this.f.x /= l; this.f.y /= l; this.f.z /= l;
  }
  doClimb(dt, cmd, go) {
    const p = this.p, b = this.wall, n = this.n, ax = n.x ? 'z' : 'x', lo = b[ax + '0'], hi = b[ax + '1'];
    let vx = cmd.x - n.x * dot(cmd, n), vy = cmd.y, vz = cmd.z - n.z * dot(cmd, n), l = Math.hypot(vx, vy, vz);
    if (!go || l < 1e-3) return;
    vx /= l; vy /= l; vz /= l; this.turn({ x: vx, y: vy, z: vz }, dt, 14);
    const old = { ...p }, d = this.v * dt, side = (ax === 'x' ? vx : vz) * d; p.y += vy * d; p[ax] += side;
    // 爬過頂端
    if (p.y >= b.y1 - 0.05 && vy > 0) {
      if (b.top) { const q = { x: p.x - n.x * 2.2, z: p.z - n.z * 2.2 }; if (headroom(q.x, q.z, b.y1) > R.tall && !this.pushOut({ ...q }, b.y1)) { p.x = clamp(q.x, b.x0 + 0.4, b.x1 - 0.4); p.z = clamp(q.z, b.z0 + 0.4, b.z1 - 0.4); p.y = b.y1; this.toWalk({ x: -n.x, y: 0, z: -n.z }); this.arrive(b); return; } }
      p.y = Math.min(p.y, b.y1 - 0.1);
      if (!b.top) { const c = BOXES.find(c => c !== b && c.climb && Math.abs(c.y0 - b.y1) < 1.5 && c.x0 < b.x1 + 1 && c.x1 > b.x0 - 1 && c.z0 < b.z1 + 1 && c.z1 > b.z0 - 1); if (c && this.reachOver(c, -7)) return; }   // 椅腳比椅面還凸出來一點：直接翻到椅面的邊上，不要卡在腳尖
    }
    p.y = Math.min(p.y, ROOM.h - 7);
    // 爬到底：回到地上（或下面的檯面）
    const o = R.size + 0.3, s = support(p.x + n.x * o, p.z + n.z * o, old.y, 0.5);
    if (vy < 0 && p.y <= Math.max(s.h + 0.3, b.y0)) { p.x += n.x * o; p.z += n.z * o; const h = p.y; p.y = s.h; if (h - s.h > 3) { p.y = h; this.leap(0, 0, 0); return; } this.toWalk({ ...n }); this.arrive(s.on); return; }
    // 繞過轉角
    if (p[ax] < lo + 0.05 || p[ax] > hi - 0.05) {
      const sg = p[ax] > (lo + hi) / 2 ? 1 : -1, m = ax === 'x' ? { x: sg, y: 0, z: 0 } : { x: 0, y: 0, z: sg };
      const q = { x: ax === 'x' ? (sg > 0 ? b.x1 : b.x0) : p.x - n.x * 0.6, y: p.y, z: ax === 'z' ? (sg > 0 ? b.z1 : b.z0) : p.z - n.z * 0.6 };
      if (!b.wall && !insideAny(q.x + m.x * 0.8, q.y + 0.5, q.z + m.z * 0.8, b)) { this.p = q; this.n = m; this.f = { x: -n.x * 0.9, y: this.f.y * 0.4, z: -n.z * 0.9 }; const k = Math.hypot(this.f.x, this.f.y, this.f.z); this.f.x /= k; this.f.y /= k; this.f.z /= k; return; }
      p[ax] = clamp(p[ax], lo + 0.06, hi - 0.06);
    }
    // 被別的東西擋住：上面擋住就翻到它的外側，旁邊擋住就換到它身上
    const c = insideAny(p.x + n.x * 0.9, p.y + 0.4, p.z + n.z * 0.9, b);
    if (!c) return;
    if (vy > 0.3 && c.y0 > old.y - 1.5) { Object.assign(p, old); if (!this.reachOver(c)) this.v = 0; return; }
    if (c.climb && Math.abs(side) > 1e-4) { const sg = side > 0 ? -1 : 1, m = ax === 'x' ? { x: sg, y: 0, z: 0 } : { x: 0, y: 0, z: sg }; Object.assign(p, old); if (old.y < c.y1 - 0.2 && old.y > c.y0) { p.x += n.x * 0.6; p.z += n.z * 0.6; this.attach(c, m); this.f = { x: n.x, y: 0, z: n.z }; return; } }
    Object.assign(p, old); this.v *= 0.5;
  }
  reachOver(c, lo = -0.5) {   // 從底下翻到 c 的外側面（桌腳 → 桌緣）
    if (!c.climb) return false; let best = null;
    for (const m of FACES) { const at = faceAt(c, m), d = m.x ? (at - this.p.x) * m.x : (at - this.p.z) * m.z; if (d < lo || d > 13) continue; const q = { x: m.x ? at : clamp(this.p.x, c.x0 + 1, c.x1 - 1), y: Math.min(c.y1 - 0.6, c.y0 + 1), z: m.z ? at : clamp(this.p.z, c.z0 + 1, c.z1 - 1) }; if (insideAny(q.x + m.x, q.y, q.z + m.z, c) || insideAny(q.x + m.x, c.y1 - 0.3, q.z + m.z, c)) continue; const k = d - dot(m, this.n) * 4; if (!best || k < best.k) best = { k, q, m }; }
    if (!best) return false; this.jump(best.q, best.m, c, 0.2, 3); return true;
  }
  toWalk(f) { this.mode = 'walk'; this.n = { ...UP }; this.wall = null; this.push = 0; const l = Math.hypot(f.x, f.z) || 1; this.f = { x: f.x / l, y: 0, z: f.z / l }; }

  // ---------- 跳過去貼住（桌緣、懸空的櫃門） ----------
  jump(q, m, b, time, arc) { this.mode = 'hop'; this.hop = { a: { ...this.p }, q, m, b, t: 0, time, arc, n0: { ...this.n } }; this.say('hop', { id: b.id }); }
  doHop(dt) {
    const h = this.hop; h.t += dt; const k = Math.min(1, h.t / h.time), e = k * k * (3 - 2 * k), a = Math.sin(k * Math.PI) * h.arc, p = this.p;
    p.x = h.a.x + (h.q.x - h.a.x) * e + h.m.x * a; p.y = h.a.y + (h.q.y - h.a.y) * e + a * 0.3; p.z = h.a.z + (h.q.z - h.a.z) * e + h.m.z * a;
    if (k >= 1) { Object.assign(p, h.q); this.f = { x: 0, y: 1, z: 0 }; this.attach(h.b, h.m); this.f = { x: 0, y: 1, z: 0 }; this.v = 12; this.hop = null; }
  }
  // 前面有沒有懸空的櫃門可以跳上去（有的話「飛」會變成「爬」，不用等翅膀休息）
  canGrab() {
    if (this.mode !== 'walk') return null; const p = this.p; let best = null;
    for (const b of BOXES) {
      if (!b.climb || b.wall || b.y0 - p.y < 2 || b.y0 - p.y > 18 || b.y1 - b.y0 < 6) continue;
      for (const m of FACES) {
        const face = -(this.f.x * m.x + this.f.z * m.z); if (face < 0.35) continue; const at = faceAt(b, m), d = m.x ? (p.x - at) * m.x : (p.z - at) * m.z; if (d < -5 || d > 11) continue;
        const lat = m.x ? p.z : p.x, a0 = m.x ? b.z0 : b.x0, a1 = m.x ? b.z1 : b.x1; if (lat < a0 || lat > a1) continue;
        const q = { x: m.x ? at : p.x, y: b.y0 + 2.5, z: m.z ? at : p.z }; if (insideAny(q.x + m.x, q.y, q.z + m.z, b)) continue; if (!best || Math.abs(d) < best.d) best = { d: Math.abs(d), b, m, q };
      }
    }
    return best;
  }

  // ---------- 掉下來、飛 ----------
  leap(vx, vy, vz) { this.mode = 'air'; this.vx = vx; this.vy = vy; this.vz = vz; this.airT = 0; this.glide = false; this.n = { ...UP }; this.wall = null; this.on = null; this.push = 0; const l = Math.hypot(this.f.x, this.f.z); if (l > 0.1) this.f = { x: this.f.x / l, y: 0, z: this.f.z / l }; else this.f = { x: 0, y: 0, z: 1 }; }
  pressFly(cmd) {
    if (this.mode === 'fly' || this.mode === 'hop') return;
    const g = this.canGrab(); if (g) { this.jump(g.q, g.m, g.b, 0.16, 2); return; }
    if (this.noFly) { this.say('heavy'); return; }
    if (this.cool > 0) { this.say('tired'); return; }
    const n = this.n, side = this.mode === 'climb'; this.leap(side ? n.x * 40 : this.f.x * Math.max(30, this.v), R.flyUp * 0.9, side ? n.z * 40 : this.f.z * Math.max(30, this.v));
    if (side) { this.p.x += n.x * 2; this.p.z += n.z * 2; this.f = { ...n }; }
    this.mode = 'fly'; this.flyT = 0; this.kick = side ? 0.35 : 0; this.say('fly', { cmd });
  }
  doFly(dt, cmd) {
    this.flyT += dt; const T = R.fly * (this.carry ? 0.75 : 1), t = this.flyT, rise = cmd.hold || t < R.flyMin;
    this.vy += ((rise ? R.flyUp * (this.carry ? 0.8 : 1) : -R.flyDown) - this.vy) * Math.min(1, 7 * dt);
    const l = Math.hypot(cmd.x, cmd.z), go = cmd.power > 0.15 && l > 1e-3 && t > this.kick, a = (go ? Math.atan2(cmd.x, cmd.z) : this.yaw) + R.wobble * (Math.sin(t * 8.3) * 0.7 + Math.sin(t * 5.1 + 1) * 0.5), sp = R.flySpeed * (go || t < this.kick ? 1 : 0.45) * (this.carry ? 0.8 : 1);
    this.vx += (Math.sin(a) * sp - this.vx) * Math.min(1, 6 * dt); this.vz += (Math.cos(a) * sp - this.vz) * Math.min(1, 6 * dt);
    if (go) this.turn({ x: Math.sin(a), y: 0, z: Math.cos(a) }, dt, 9);
    this.sail(dt); if (this.mode !== 'fly') { this.cool = R.flyCool; return; }
    if (t >= T) { this.mode = 'air'; this.glide = true; this.cool = R.flyCool; this.say('flyEnd'); }
  }
  doAir(dt, cmd) {
    this.airT += dt; this.vy = Math.max(-(this.glide ? 62 : R.fallMax), this.vy - R.gravity * dt);
    const l = Math.hypot(cmd.x, cmd.z), go = cmd.power > 0.15 && l > 1e-3, k = Math.min(1, 3.2 * dt); if (go) { this.vx += (cmd.x / l * 40 - this.vx) * k; this.vz += (cmd.z / l * 40 - this.vz) * k; this.turn({ x: cmd.x / l, y: 0, z: cmd.z / l }, dt, 6); } else { this.vx *= 1 - k * 0.6; this.vz *= 1 - k * 0.6; }
    this.sail(dt);
  }
  sail(dt) {   // 在空中移動：撞到側面就貼住、碰到檯面就落地
    const p = this.p, y0 = p.y, vx = this.vx, vz = this.vz; p.x += vx * dt; p.z += vz * dt; p.y += this.vy * dt;
    if (this.vy > 0) { for (const b of BOXES) if (b.y0 >= y0 + R.tall - 0.6 && p.y + R.tall > b.y0 && p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1) { p.y = b.y0 - R.tall; this.vy = 0; } p.y = Math.min(p.y, ROOM.h - 8); }
    const s = support(p.x, p.z, y0, 0.3);
    if (this.vy <= 0 && p.y <= s.h) { const h = -this.vy; p.y = s.h; this.v = Math.min(R.run, Math.hypot(vx, vz)) * 0.8; const fl = this.mode === 'fly'; this.mode = 'walk'; this.vy = 0; this.on = undefined; this.arrive(s.on); this.say('land', { hard: h, fly: fl }); return; }
    const hit = this.pushOut(p, p.y, R.size * 0.7, 0.3); p.x = clamp(p.x, ROOM.x0, ROOM.x1); p.z = clamp(p.z, ROOM.z0, ROOM.z1);
    if (!hit) return;
    const into = -(vx * hit.n.x + vz * hit.n.z);
    if (hit.b.climb && into > 6 && p.y > hit.b.y0 && p.y < hit.b.y1 - 0.3 && (this.mode === 'air' ? this.airT > 0.12 : this.flyT > 0.25)) { this.attach(hit.b, hit.n); this.v = 8; this.say('cling', { id: hit.b.id }); }
    else if (hit.n.x) this.vx *= -0.2; else this.vz *= -0.2;
  }
}
