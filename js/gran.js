// 阿嬤：做家事 → 聲音停了 → 回頭看 → 起疑（？）→ 追（！）→ 打拖鞋。只算規則，不碰畫面。單位公分。
import { CONFIG as C } from './config.js';
import { CHORES, granNav, blocked, headroom, tucked, support, BOXES, ROOM } from './map.js';

const G = C.gran, S = C.see, PI = Math.PI;
const rnd = (a, b) => a + (b - a) * Math.random(), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = a => a[Math.floor(Math.random() * a.length)];
export const angle = (a, b) => { let d = (b - a) % (PI * 2); if (d > PI) d -= PI * 2; if (d < -PI) d += PI * 2; return d; };
const BUSY = new Set(['chore', 'cue', 'walk', 'doze', 'glance', 'mutter', 'wake']), WILD = new Set(['alarm', 'chase', 'slap', 'throw', 'fetch', 'search', 'peek']);

export class Gran {
  constructor() { this.events = []; }
  reset(day, first) {
    this.day = day; this.t = 0; this.alert = 0; this.rage = 0; this.last = { x: 0, y: 0, z: 0 }; this.lostT = 0; this.path = []; this.pathT = 0; this.turns = 0; this.slip = null; this.armed = false; this.moving = false; this.age = 0; this.screamGap = 0; this.throwGap = 3; this.look = 0; this.sees = false; this.hint = null; this.sat = false;
    this.safe = first ? G.safeStart : 4; this.events.length = 0;
    if (first) { const c = CHORES.doze; this.x = c.x; this.z = c.z; this.yaw = c.yaw; this.job = 'doze'; this.state = 'doze'; this.sat = true; this.dur = G.safeStart; }
    else { this.job = pick(['chop', 'wash', 'stew']); const c = CHORES[this.job]; this.x = c.x; this.z = c.z; this.yaw = c.yaw; this.state = 'chore'; this.dur = rnd(...day.busy) + 2.5; }
  }
  say(type, o) { this.events.push({ type, ...o }); }
  set(state, dur = 1e9) { if (state !== this.state) this.say('state', { from: this.state, to: state }); this.state = state; this.t = 0; this.dur = dur; }
  // 心情＝標點符號
  get mark() { const s = this.state; return s === 'doze' ? '…' : s === 'scream' ? '‼' : s === 'alarm' || s === 'chase' || s === 'slap' || s === 'throw' || s === 'fetch' ? '！' : s === 'glance' || s === 'hear' || s === 'search' || s === 'peek' || s === 'wake' ? '？' : '，'; }
  get wild() { return WILD.has(this.state); }
  get eye() { return this.sat ? 108 : this.state === 'peek' ? 12 : G.eye; }
  get head() { return { x: this.x + Math.sin(this.yaw) * 6, y: this.eye - 4, z: this.z + Math.cos(this.yaw) * 6 }; }

  // 看得多清楚（0 看不到，1 站在面前跑）。any：已經在追了，只管有沒有東西擋住
  sight(r, any = false) {
    const h = this.head, p = r.p, tx = p.x + r.n.x * 2, ty = p.y + r.n.y * 2 + 0.3, tz = p.z + r.n.z * 2, dx = tx - h.x, dz = tz - h.z, d = Math.hypot(dx, ty - h.y, dz);
    if (d > G.see * (any ? 1.4 : 1)) return 0;
    const half = (any ? 125 : BUSY.has(this.state) && this.state !== 'glance' && this.state !== 'wake' ? G.busyFov : G.fov) * PI / 180, a = Math.abs(angle(this.yaw + this.look, Math.atan2(dx, dz))), flat = Math.hypot(dx, dz);
    const edge = flat < 14 ? 1 : clamp((half - a) / (half * 0.2), 0, 1); if (!edge) return 0;
    if (blocked(h.x, h.y, h.z, tx, ty, tz)) return 0;
    if (any) return 1;
    const m = r.mode === 'fly' || r.mode === 'air' ? S.fly : r.still > 0.12 ? S.still : r.gait === 'walk' ? S.walk : S.run;
    return edge * m * clamp(1.3 - d / G.see, 0.2, 1.15) * (headroom(p.x, p.z, p.y) < 80 ? S.dark : 1) * this.day.eye * (BUSY.has(this.state) && this.state !== 'glance' && this.state !== 'wake' ? 0.5 : 1);
  }
  // 聽到聲音：radius 公分內會注意到，power 多大聲
  listen(p, radius, power) {
    if (this.wild || this.state === 'scream') return; const work = CHORES[this.job], mask = this.state === 'chore' || this.state === 'doze' ? 1 - work.loud * 0.6 : 1, d = Math.hypot(p.x - this.x, p.z - this.z), R = radius * mask;
    if (d < R) { this.alert = Math.min(this.age < this.safe ? 0.92 : 1.2, this.alert + power * (1 - d / R)); this.last = { ...p }; }
  }
  notice(p, line) { if (!this.wild && this.state !== 'scream' && this.state !== 'doze') { this.last = { ...p }; this.alert = Math.max(this.alert, 0.5); this.set('hear', G.listen); this.say('talk', { key: line }); } }

  update(dt, r) {
    this.t += dt; this.age += dt; this.moving = false; if (this.rage > 0) this.rage -= dt; if (this.screamGap > 0) this.screamGap -= dt; if (this.throwGap > 0) this.throwGap -= dt;
    const day = this.day, st = this.state, visible = this.wild ? this.sight(r, true) > 0 : false; this.sees = visible;
    // 飛到臉旁邊：尖叫
    const h = this.head, dist = Math.hypot(r.p.x - h.x, r.p.y - h.y, r.p.z - h.z);
    if (r.mode === 'fly' && dist < 60 && this.screamGap <= 0 && st !== 'scream' && st !== 'slap' && st !== 'peek') { this.sat = false; this.screamGap = 8; this.last = { ...r.p }; this.set('scream', G.scream); this.say('scream'); return; }
    if (!this.wild && st !== 'scream') {   // 還沒發現：看到、聽到就越來越懷疑
      const v = this.sight(r) * S.rate; this.sees = v > 0.02;
      if (v > 0.16) { this.alert += v * dt; this.last = { ...r.p }; } else this.alert -= S.fade * dt;
      this.alert = clamp(this.alert, 0, this.age < this.safe ? 0.92 : 1.2);
      if (this.alert >= 1) { this.begin(r); return; }
      if (this.alert >= 0.5 && st !== 'hear') { if (st === 'doze') { this.wake(); return; } this.set('hear', G.listen); this.say('notice'); return; }
    }
    this[st]?.(dt, r, visible, day);
  }
  begin(r) { this.sat = false; this.alert = 1; this.last = { ...r.p }; this.lostT = 0; this.set('alarm', this.armed ? 0.2 : C.slipper.draw); this.say('alarm'); }
  toward(p, dt, k = 8) { const a = Math.atan2(p.x - this.x, p.z - this.z); this.yaw += angle(this.yaw, a) * Math.min(1, k * dt); }
  // 走到 (x, z)；到了回傳 true
  goTo(x, z, dt, speed, near = 6) {
    this.pathT -= dt; if (this.pathT <= 0 || !this.path.length) { this.path = granNav.path(this.x, this.z, x, z); this.pathT = 0.35; }
    let left = speed * dt; while (this.path.length) { const [px, pz] = this.path[0], dx = px - this.x, dz = pz - this.z, d = Math.hypot(dx, dz); if (d < 1.5) { this.path.shift(); continue; } this.yaw += angle(this.yaw, Math.atan2(dx, dz)) * Math.min(1, 9 * dt); const k = Math.min(1, left / d); this.x += dx * k; this.z += dz * k; this.moving = true; break; }
    const end = this.path.length ? this.path[this.path.length - 1] : [this.x, this.z]; return Math.hypot(end[0] - this.x, end[1] - this.z) < near;
  }

  // ---------- 平常 ----------
  doze() { if (this.t >= this.dur) this.wake(); }
  wake() { if (this.state !== 'doze' && this.state !== 'wake') return; if (this.state === 'doze') { this.set('wake', 2.6); this.say('talk', { key: 'wake' }); } else if (this.t >= this.dur) { this.sat = false; this.nextChore(); } else this.look = Math.sin(this.t * 2.2) * 0.9; }
  nextChore() { this.look = 0; const c = pick(['chop', 'wash', 'stew'].filter(k => k !== this.job)); this.job = c; this.turns = 0; this.path = []; this.set('walk'); }
  walk(dt) { const c = CHORES[this.job]; if (this.goTo(c.x, c.z, dt, G.walk)) { this.yaw += angle(this.yaw, c.yaw) * Math.min(1, 7 * dt); if (Math.abs(angle(this.yaw, c.yaw)) < 0.15) this.set('chore', rnd(...this.day.busy)); } }
  chore(dt) { this.yaw += angle(this.yaw, CHORES[this.job].yaw) * Math.min(1, 7 * dt); this.look = 0; if (this.t >= this.dur) { this.set('cue', this.day.cue); this.say('cue', { chore: this.job }); } }
  cue() { if (this.t >= this.dur) { this.sweep = Math.random() < 0.5 ? 1 : -1; this.base = CHORES[this.job].yaw + PI + rnd(-0.45, 0.45); this.set('glance', rnd(...this.day.look)); this.say('glance'); } }
  glance(dt) { this.yaw += angle(this.yaw, this.base) * Math.min(1, 9 * dt); this.look = Math.sin((this.t / this.dur - 0.2) * PI) * 0.55 * this.sweep; if (this.t >= this.dur) { this.look = 0; if (++this.turns >= 2 && Math.random() < 0.7) this.nextChore(); else this.set('chore', rnd(...this.day.busy)); } }
  hear(dt) { this.toward(this.last, dt, 7); this.look = Math.sin(this.t * 1.7) * 0.18; if (this.t >= this.dur) { this.look = 0; this.alert = Math.min(this.alert, 0.2); this.say('talk', { key: 'odd' }); const c = CHORES[this.job]; if (this.job !== 'doze' && Math.hypot(c.x - this.x, c.z - this.z) < 12) this.set('chore', rnd(...this.day.busy)); else this.nextChore(); } }
  mutter() { if (this.t >= this.dur) { this.alert = 0.15; this.nextChore(); } }
  scream(dt, r) { this.toward(r.p, dt, 5); if (this.t >= G.scream) { this.rage = G.rage; this.alert = 1; this.lostT = 0; this.last = { ...r.p }; this.armed = true; this.set('chase'); this.say('rage'); } }

  // ---------- 追 ----------
  alarm(dt, r, visible) { this.toward(this.last, dt); if (visible) this.last = { ...r.p }; if (this.t >= this.dur) { this.armed = true; this.path = []; this.set('chase'); } }
  chase(dt, r, visible, day) {
    if (visible) { this.last = { ...r.p }; this.lostT = 0; } else this.lostT += dt;
    const p = this.last, d = Math.hypot(p.x - this.x, p.z - this.z), hide = tucked(r.p.x, r.p.z, r.p.y);
    if (this.lostT > G.lose) { this.giveUp(); return; }
    const near = this.goTo(p.x, p.z, dt, G.speed * (this.rage > 0 ? G.rageSpeed : 1) * (d < G.reach * 0.72 && visible ? 0.25 : 1)); if (d < G.reach) this.toward(p, dt);
    if (visible && !hide && r.mode !== 'fly' && r.mode !== 'air' && r.mode !== 'hop' && this.t > 0.12) {
      const h = Math.hypot(r.p.x - this.x, r.p.z - this.z);
      if (h < G.reach && r.p.y < G.reachUp) { this.aim(r, day, day.warn * (this.rage > 0 ? 0.9 : 1), 'slap'); return; }
      if (day.throws && this.throwGap <= 0 && h > G.reach * 1.35 && h < 260) { this.throwGap = 6; this.aim(r, day, Math.max(C.slipper.throwMin, day.warn + 0.2), 'throw'); return; }
    }
    if (!visible && near && this.lostT > 0.5) { const c = tucked(p.x, p.z, p.y) || headroom(p.x, p.z, p.y) < 80; if (c) { this.set('peek', 2.9); this.say('peek'); } else this.set('search', 1.8); }
  }
  // 選落點：第一天打你站的地方，之後會猜你要往哪跑
  aim(r, day, warn, how) {
    const lead = Math.min(24, r.v * warn * day.lead * rnd(0.6, 1.1)), c = { x: r.p.x + r.f.x * lead + rnd(-1.5, 1.5) * (1 - Math.abs(r.n.x)), y: r.p.y + r.f.y * lead, z: r.p.z + r.f.z * lead + rnd(-1.5, 1.5) * (1 - Math.abs(r.n.z)) };
    if (r.n.y) { const s = support(c.x, c.z, r.p.y, 0.8); if (Math.abs(s.h - r.p.y) > 1) { c.x = r.p.x; c.z = r.p.z; } } else { const b = r.wall; if (b) { c.x = clamp(c.x, b.x0, b.x1); c.z = clamp(c.z, b.z0, b.z1); c.y = clamp(c.y, b.y0, Math.min(b.y1, ROOM.h)); } }
    this.slip = { c, n: { ...r.n }, warn, t: 0, how, side: headroom(c.x, c.z, c.y) < 80 && r.n.y > 0, done: false, from: { x: this.x, y: 150, z: this.z }, near: 99 }; this.set(how); this.say('aim', { slip: this.slip });
  }
  strike(r) {   // 拖鞋落地：圓圈裡、貼著那個面，才算打到
    const { c, n } = this.slip, p = r.p, dx = p.x - c.x, dy = p.y - c.y, dz = p.z - c.z, off = dx * n.x + dy * n.y + dz * n.z, d = Math.sqrt(Math.max(0, dx * dx + dy * dy + dz * dz - off * off)), hit = Math.abs(off) < 5 && d < C.slipper.kill;
    this.slip.done = true; this.slip.t = 0; this.say('slap', { c, n, hit, d, off, how: this.slip.how });
  }
  slap(dt, r) { const s = this.slip; s.t += dt; if (!s.done) { this.toward(s.c, dt, 10); if (s.t >= s.warn) this.strike(r); } else if (s.t >= C.slipper.recover) { this.slip = null; if (this.sight(r, true)) this.last = { ...r.p }; this.set('chase'); } }
  throw(dt, r) { const s = this.slip; s.t += dt; if (!s.done) { this.toward(s.c, dt, 10); if (s.t >= s.warn) this.strike(r); } else if (s.t >= 0.5) { this.path = []; this.pathT = 0; this.set('fetch'); this.say('talk', { key: 'fetch' }); } }
  fetch(dt, r, visible) { const c = this.slip.c; if (visible) { this.last = { ...r.p }; this.lostT = 0; } else this.lostT += dt; if (this.goTo(c.x, c.z, dt, 52, 10)) { if (!this.pickT) this.pickT = 0.55; this.pickT -= dt; if (this.pickT <= 0) { this.pickT = 0; this.slip = null; this.set('chase'); } } }
  search(dt, r, visible) { this.look = Math.sin(this.t * 3) * 0.8; if (visible) { this.look = 0; this.last = { ...r.p }; this.lostT = 0; this.set('chase'); } else if (this.t >= this.dur) this.giveUp(); }
  // 趴下來看：你在縫裡亂動就會被看到
  peek(dt, r) { this.toward(this.last, dt, 6); if (this.t > 0.8 && r.still < 0.05 && Math.hypot(r.p.x - this.x, r.p.z - this.z) < 95 && !tucked(r.p.x, r.p.z, r.p.y)) { this.last = { ...r.p }; this.lostT = 0; this.set('chase'); return; } if (this.t >= this.dur) this.giveUp(); }
  giveUp() { this.look = 0; this.slip = null; this.armed = false; this.rage = 0; this.alert = 0.2; this.set('mutter', 1.5); this.say('talk', { key: 'lost' }); this.say('lost'); }
}
