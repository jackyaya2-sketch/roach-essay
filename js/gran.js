// 阿嬤：做家事 → 聲音停了 → 回頭看 → 起疑（？）→ 追（！）→ 出手。只算規則，不碰畫面。單位公分。
// 武器六種：藍白拖 slap、丟拖鞋 throw、殺蟲劑 spray、掃把 sweep、滾水 pour（蟑螂屋是擺在地上的，在 game.js）。pw＝玩家手上的修辭卡
import { CONFIG as C } from './config.js';
import { CHORES, granNav, blocked, headroom, tucked, support, BOXES, ROOM } from './map.js';

const G = C.gran, S = C.see, B = C.broom, W = C.water, PI = Math.PI, JOBS = ['chop', 'wash', 'stew'];
const rnd = (a, b) => a + (b - a) * Math.random(), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = a => a[Math.floor(Math.random() * a.length)];
export const angle = (a, b) => { let d = (b - a) % (PI * 2); if (d > PI) d -= PI * 2; if (d < -PI) d += PI * 2; return d; };
const BUSY = new Set(['chore', 'cue', 'walk', 'doze', 'glance', 'mutter', 'wake', 'puffgo', 'puff', 'tidy']), WILD = new Set(['alarm', 'chase', 'slap', 'throw', 'fetch', 'search', 'peek', 'spray', 'sweep', 'pour', 'pan']);
// 在不在掃把要掃的那一條路上
export const inLane = (s, p, pad = 0) => { const x = p.x - s.a.x, z = p.z - s.a.z, along = x * s.d.x + z * s.d.z, across = x * s.d.z - z * s.d.x; return along > -pad && along < s.len + pad && Math.abs(across) < s.half + pad; };

export class Gran {
  constructor() { this.events = []; }
  reset(day, first, pw = new Set()) {
    this.day = day; this.pw = pw; this.t = 0; this.alert = 0; this.rage = 0; this.last = { x: 0, y: 0, z: 0 }; this.lostT = 0; this.path = []; this.pathT = 0; this.turns = 0; this.slip = null; this.armed = false; this.moving = false; this.age = 0; this.screamGap = 0; this.throwGap = 3; this.look = 0; this.sees = false; this.hint = null; this.sat = false;
    this.sprayGap = 3; this.sweepGap = 0; this.waterGap = 2.5; this.hides = 0; this.once = {}; this.sprayed = false; this.chat = 4; this.pickT = 0; this.jobs = day.jobs || JOBS; this.puffT = day.puff ? 2.5 : 0; this.tidied = 0; this.keep = 0; this.guard = null;   // guard＝今天那道菜在哪裡（game.js 會填）
    this.safe = first ? G.safeStart : 4; this.events.length = 0;
    if (first && day.doze) { const c = CHORES.doze; this.x = c.x; this.z = c.z; this.yaw = c.yaw; this.job = 'doze'; this.state = 'doze'; this.sat = true; this.dur = G.safeStart; }
    else { this.job = this.jobs.length < 3 || day.loop ? this.jobs[0] : pick(this.jobs); const c = CHORES[this.job]; this.x = c.x; this.z = c.z; this.yaw = c.yaw; this.sat = !!c.sit; this.state = 'chore'; this.dur = rnd(...day.busy) + 2.5; }
  }
  say(type, o) { this.events.push({ type, ...o }); }
  set(state, dur = 1e9) { if (state !== this.state) this.say('state', { from: this.state, to: state }); this.state = state; this.t = 0; this.dur = dur; }
  // 心情＝標點符號
  get mark() { const s = this.state; return s === 'doze' ? '…' : s === 'scream' ? '‼' : s === 'alarm' || s === 'chase' || s === 'slap' || s === 'throw' || s === 'fetch' || s === 'spray' || s === 'sweep' || s === 'pour' || s === 'pan' ? '！' : s === 'glance' || s === 'hear' || s === 'search' || s === 'peek' || s === 'wake' ? '？' : '，'; }
  get wild() { return WILD.has(this.state); }
  get eye() { return this.sat ? 108 : this.state === 'peek' ? 12 : G.eye; }
  get head() { return { x: this.x + Math.sin(this.yaw) * 6, y: this.eye - 4, z: this.z + Math.cos(this.yaw) * 6 }; }

  // 看得多清楚（0 看不到，1 站在面前跑）。any：已經在追了，只管有沒有東西擋住
  sight(r, any = false) {
    const h = this.head, p = r.p, tx = p.x + r.n.x * 2, ty = p.y + r.n.y * 2 + 0.3, tz = p.z + r.n.z * 2, dx = tx - h.x, dz = tz - h.z, d = Math.hypot(dx, ty - h.y, dz);
    if (d > G.see * (any ? 1.4 : this.day.fog ? 0.6 : 1)) return 0;
    const half = (any ? 125 : BUSY.has(this.state) && this.state !== 'glance' && this.state !== 'wake' ? G.busyFov : G.fov) * PI / 180, a = Math.abs(angle(this.yaw + this.look, Math.atan2(dx, dz))), flat = Math.hypot(dx, dz);
    const edge = flat < 14 ? 1 : clamp((half - a) / (half * 0.2), 0, 1); if (!edge) return 0;
    if (blocked(h.x, h.y, h.z, tx, ty, tz)) return 0;
    if (any) return 1;
    const m = r.mode === 'fly' || r.mode === 'air' ? S.fly : r.still > 0.12 ? S.still : r.gait === 'walk' ? S.walk : S.run;
    const flies = (this.state === 'puffgo' || this.state === 'puff') && Math.hypot(p.x - this.guard.x, p.y - this.guard.y, p.z - this.guard.z) > 70 ? 0.35 : 1;   // 去噴蒼蠅的時候眼睛盯著菜旁邊：離菜遠就不太會被看到
    return edge * m * flies * clamp(1.3 - d / G.see, 0.2, 1.15) * (headroom(p.x, p.z, p.y) < 80 ? S.dark : 1) * this.day.eye * (this.pw.has('small') ? 0.75 : 1) * (BUSY.has(this.state) && this.state !== 'glance' && this.state !== 'wake' ? 0.5 : 1);
  }
  // 聽到聲音：radius 公分內會注意到，power 多大聲
  listen(p, radius, power) {
    if (this.wild || this.state === 'scream') return; const work = CHORES[this.job], mask = this.state === 'chore' || this.state === 'doze' ? 1 - work.loud * 0.6 : 1, d = Math.hypot(p.x - this.x, p.z - this.z), R = radius * mask * (this.day.hear || 1);
    if (d < R) { this.alert = Math.min(this.age < this.safe ? 0.92 : 1.2, this.alert + power * (1 - d / R)); this.last = { ...p }; }
  }
  notice(p, line) { if (!this.wild && this.state !== 'scream' && this.state !== 'doze') { this.slip = null; this.last = { ...p }; this.alert = Math.max(this.alert, 0.5); this.set('hear', G.listen); this.say('talk', { key: line }); } }

  update(dt, r) {
    this.t += dt; this.age += dt; this.moving = false; if (this.rage > 0) this.rage -= dt; if (this.screamGap > 0) this.screamGap -= dt; if (this.throwGap > 0) this.throwGap -= dt; if (this.sprayGap > 0) this.sprayGap -= dt; if (this.sweepGap > 0) this.sweepGap -= dt; if (this.waterGap > 0) this.waterGap -= dt; if (this.puffT > 0) this.puffT -= dt;
    const day = this.day, st = this.state, visible = this.wild ? this.sight(r, true) > 0 : false; this.sees = visible;
    // 飛到臉旁邊：尖叫
    const h = this.head, dist = Math.hypot(r.p.x - h.x, r.p.y - h.y, r.p.z - h.z);
    const big = this.pw.has('big');   // 誇飾：嚇人的範圍兩倍，多叫 1 秒
    if (r.mode === 'fly' && dist < (big ? 120 : 60) && this.screamGap <= 0 && st !== 'scream' && st !== 'slap' && st !== 'peek' && st !== 'pan') { this.sat = false; this.screamGap = 8; this.last = { ...r.p }; this.slip = null; this.set('scream', G.scream + (big ? 1 : 0)); this.say('scream'); return; }
    // 譬喻：被追的時候不動 1 秒，她會以為你是黑棗（一天一次）
    if ((st === 'chase' || st === 'search') && this.pw.has('like') && !this.once.like && r.still > 1 && (r.mode === 'walk' || r.mode === 'climb') && Math.hypot(r.p.x - this.x, r.p.z - this.z) > 30) { this.once.like = true; this.say('date'); this.giveUp('date'); return; }
    if (!this.wild && st !== 'scream') {   // 還沒發現：看到、聽到就越來越懷疑
      const v = this.sight(r) * S.rate; this.sees = v > 0.02;
      if (v > 0.16) { this.alert += v * dt; this.last = { ...r.p }; } else this.alert -= S.fade * dt;
      this.alert = clamp(this.alert, 0, this.age < this.safe ? 0.92 : 1.2);
      if (this.alert >= 1) { this.begin(r); return; }
      if (this.alert >= 0.5 && st !== 'hear' && st !== 'puffgo' && st !== 'puff') { if (st === 'doze') { this.wake(); return; } this.slip = null; this.set('hear', G.listen); this.say('notice'); return; }
    }
    this[st]?.(dt, r, visible, day);
  }
  begin(r) { const wave = this.pw.has('wave') && !this.once.wave; this.sat = false; this.slip = null; this.alert = 1; this.last = { ...r.p }; this.lostT = 0; this.set('alarm', (this.armed ? 0.2 : C.slipper.draw) + (wave ? 2 : 0)); this.say('alarm'); if (wave) { this.once.wave = true; this.say('wave'); } }   // 擬人：揮揮手，她愣住 2 秒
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
  nextChore() { this.look = 0; const J = this.jobs, o = J.filter(k => k !== this.job), c = !o.length ? J[0] : this.day.loop ? J[(J.indexOf(this.job) + 1) % J.length] : pick(o), same = c === this.job && this.sat; this.job = c; this.turns = 0; this.path = []; if (same) this.set('chore', rnd(...this.day.busy)); else { this.sat = false; this.set('walk'); } }
  walk(dt) { const c = CHORES[this.job]; if (this.goTo(c.x, c.z, dt, G.walk)) { this.yaw += angle(this.yaw, c.yaw) * Math.min(1, 7 * dt); if (Math.abs(angle(this.yaw, c.yaw)) < 0.15) { if (c.sit) { this.x = c.x; this.z = c.z; this.sat = true; } this.tidied = 0; this.set('chore', rnd(...this.day.busy)); if (this.job === 'serve') this.say('talk', { key: 'serve' }); } } }
  chore(dt) {
    this.yaw += angle(this.yaw, CHORES[this.job].yaw) * Math.min(1, 7 * dt); this.look = 0;
    // 今天本來就會做的事（沒發現你也會做）：灌香腸那天噴蒼蠅、大掃除那天一路掃
    if (this.day.puff && this.puffT <= 0 && this.guard && this.t > 0.6 && !this.sat) { this.path = []; this.set('puffgo'); this.say('flies'); return; }   // 被你打斷的話，回去做事以後會再來一次
    if (this.day.broom && this.job[0] === 's' && this.job[1] === 'w' && this.tidied < B.tidy.n && this.t >= (this.tidied ? 1.1 : 0.7)) { this.keep = Math.max(0.8, this.dur - this.t); this.lane(CHORES[this.job].yaw + (this.tidied ? (Math.random() < 0.5 ? 1 : -1) * rnd(0.8, 1.3) : rnd(-0.25, 0.25))); this.tidied++; return; } if (this.job === 'tv' && (this.chat -= dt) <= 0) { this.chat = rnd(5, 9); this.say('talk', { key: 'tv' }); } if (this.t >= this.dur) { this.set('cue', this.day.cue + (this.pw.has('sense') ? 1 : 0)); this.say('cue', { chore: this.job }); }   // 摹寫：慢 1 秒才回頭
  }
  cue() { if (this.t >= this.dur) { this.swing = Math.random() < 0.5 ? 1 : -1; this.base = CHORES[this.job].yaw + PI + rnd(-0.45, 0.45); this.set('glance', rnd(...this.day.look)); this.say('glance'); } }
  glance(dt) { this.yaw += angle(this.yaw, this.base) * Math.min(1, 9 * dt); this.look = Math.sin((this.t / this.dur - 0.2) * PI) * 0.55 * this.swing; if (this.t >= this.dur) { this.look = 0; if (this.day.swap || ++this.turns >= 2 && Math.random() < 0.7) this.nextChore(); else this.set('chore', rnd(...this.day.busy)); } }
  hear(dt) { this.toward(this.last, dt, 7); this.look = Math.sin(this.t * 1.7) * 0.18; if (this.t >= this.dur) { this.look = 0; this.alert = Math.min(this.alert, 0.2); this.say('talk', { key: 'odd' }); const c = CHORES[this.job]; if (this.job !== 'doze' && Math.hypot(c.x - this.x, c.z - this.z) < 12) this.set('chore', rnd(...this.day.busy)); else this.nextChore(); } }
  mutter() { if (this.t >= this.dur) { this.alert = 0.15; this.nextChore(); } }
  scream(dt, r) { this.toward(r.p, dt, 5); if (this.t >= this.dur) { this.rage = G.rage; this.alert = 1; this.lostT = 0; this.last = { ...r.p }; this.armed = true; this.set('chase'); this.say('rage'); } }

  // ---------- 追 ----------
  alarm(dt, r, visible) { this.toward(this.last, dt); if (visible) this.last = { ...r.p }; if (this.t >= this.dur) { this.armed = true; this.path = []; this.set('chase'); } }
  chase(dt, r, visible, day) {
    if (visible) { this.last = { ...r.p }; this.lostT = 0; } else this.lostT += dt;
    const p = this.last, d = Math.hypot(p.x - this.x, p.z - this.z), hide = tucked(r.p.x, r.p.z, r.p.y);
    if (this.lostT > G.lose) { this.giveUp(); return; }
    const near = this.goTo(p.x, p.z, dt, G.speed * (this.rage > 0 ? G.rageSpeed : 1) * (d < G.reach * 0.72 && visible ? 0.25 : 1)); if (d < G.reach) this.toward(p, dt);
    if (visible && !hide && r.mode !== 'fly' && r.mode !== 'air' && r.mode !== 'hop' && this.t > 0.12) {
      const h = Math.hypot(r.p.x - this.x, r.p.z - this.z), ground = r.p.y < 3 && r.mode === 'walk';
      if (day.broom && ground && h < 235 && h > 30 && this.sweepGap <= 0) { this.sweepGap = B.gap; this.aim(r, day, B.warn, 'sweep'); return; }
      if (h < G.reach && r.p.y < G.reachUp) { this.aim(r, day, day.warn * (this.rage > 0 ? 0.9 : 1), 'slap'); return; }
      if (day.water && ground && this.waterGap <= 0 && h > 60 && h < 250) { this.waterGap = W.gap; this.aim(r, day, W.warn, 'water'); return; }
      if (day.throws && this.throwGap <= 0 && h > G.reach * 1.35 && h < 260) { this.throwGap = 6; this.aim(r, day, Math.max(C.slipper.throwMin, day.warn + 0.2), 'throw'); return; }
      if (day.spray && this.sprayGap <= 0 && r.p.y >= G.reachUp && h < 220) { this.startSpray(); return; }   // 爬太高打不到：用噴的
    }
    if (!visible && near && this.lostT > 0.5) {   // 躲進縫裡：第一次趴下來看，第二次直接噴
      const c = tucked(p.x, p.z, p.y) || headroom(p.x, p.z, p.y) < 80;
      if (c && day.spray && this.sprayGap <= 0 && this.hides > 0) this.startSpray(); else if (c) { this.hides++; this.set('peek', 2.9); this.say('peek'); } else this.set('search', 1.8);
    }
  }
  // 選落點：第一天打你站的地方，之後會猜你要往哪跑
  aim(r, day, warn, how) {
    if (how === 'sweep') {   // 掃把：從她腳邊往你那邊掃出一條路
      const dx = r.p.x - this.x, dz = r.p.z - this.z, l = Math.hypot(dx, dz) || 1, d = { x: dx / l, z: dz / l };
      this.slip = { how, a: { x: this.x + d.x * 16, y: 0, z: this.z + d.z * 16 }, d, len: B.len, half: B.half, c: { x: r.p.x, y: 0, z: r.p.z }, n: { x: 0, y: 1, z: 0 }, r: B.half, warn, t: 0, done: false, near: 99 }; this.set('sweep'); this.say('aim', { slip: this.slip }); return;
    }
    const lead = Math.min(24, r.v * warn * day.lead * rnd(0.6, 1.1)), c = { x: r.p.x + r.f.x * lead + rnd(-1.5, 1.5) * (1 - Math.abs(r.n.x)), y: r.p.y + r.f.y * lead, z: r.p.z + r.f.z * lead + rnd(-1.5, 1.5) * (1 - Math.abs(r.n.z)) };
    if (r.n.y) { const s = support(c.x, c.z, r.p.y, 0.8); if (Math.abs(s.h - r.p.y) > 1) { c.x = r.p.x; c.z = r.p.z; } } else { const b = r.wall; if (b) { c.x = clamp(c.x, b.x0, b.x1); c.z = clamp(c.z, b.z0, b.z1); c.y = clamp(c.y, b.y0, Math.min(b.y1, ROOM.h)); } }
    if (how === 'water') { this.slip = { how, c: { x: c.x, y: 0, z: c.z }, n: { x: 0, y: 1, z: 0 }, r: W.r1, warn, t: 0, done: false, from: { x: this.x, y: 120, z: this.z }, near: 99 }; this.set('pour'); this.say('aim', { slip: this.slip }); return; }
    if (this.pw.has('ask')) warn += 0.35;   // 設問：影子多停一下
    this.slip = { c, n: { ...r.n }, r: C.slipper.ring * (this.pw.has('small') ? 0.8 : 1), warn, t: 0, how, side: headroom(c.x, c.z, c.y) < 80 && r.n.y > 0, done: false, from: { x: this.x, y: 150, z: this.z }, near: 99 }; this.set(how); this.say('aim', { slip: this.slip });
  }
  strike(r) {   // 落地：圓圈裡、貼著那個面，才算打到
    const s = this.slip, { c, n } = s, p = r.p; s.done = true; s.t = 0;
    if (s.how === 'sweep') { const on = inLane(s, p) && p.y < 3 && (r.mode === 'walk' || r.mode === 'air' && p.y < 2) && !tucked(p.x, p.z, p.y), thru = on && this.pw.has('small'); this.say('swish', { slip: s, hit: on && !thru, thru }); if (on && !thru) this.set('pan', B.pan); return; }   // 映襯：身體小，從掃把縫鑽過去
    if (s.how === 'water') { this.say('pour', { c }); return; }
    const dx = p.x - c.x, dy = p.y - c.y, dz = p.z - c.z, off = dx * n.x + dy * n.y + dz * n.z, d = Math.sqrt(Math.max(0, dx * dx + dy * dy + dz * dz - off * off)), hit = Math.abs(off) < 5 && d < s.r - (C.slipper.ring - C.slipper.kill);
    this.say('slap', { c, n, hit, d, off, how: s.how });
  }
  slap(dt, r) { const s = this.slip; s.t += dt; if (!s.done) { this.toward(s.c, dt, 10); if (s.t >= s.warn) this.strike(r); } else if (s.t >= C.slipper.recover) { this.slip = null; if (this.sight(r, true)) this.last = { ...r.p }; this.set('chase'); } }
  throw(dt, r) { const s = this.slip; s.t += dt; if (!s.done) { this.toward(s.c, dt, 10); if (s.t >= s.warn) this.strike(r); } else if (s.t >= 0.5) { this.path = []; this.pathT = 0; this.set('fetch'); this.say('talk', { key: 'fetch' }); } }
  sweep(dt, r) { const s = this.slip; if (!s) { this.set('chase'); return; } s.t += dt; if (!s.done) { this.yaw += angle(this.yaw, Math.atan2(s.d.x, s.d.z)) * Math.min(1, 10 * dt); if (s.t >= s.warn) this.strike(r); } else if (s.t >= 0.75) { this.slip = null; if (this.sight(r, true)) this.last = { ...r.p }; this.set('chase'); } }
  pan() { if (this.t >= this.dur) { this.slip = null; this.set('chase'); } }   // 你在畚箕裡：飛不飛得出來看 game.js
  pour(dt, r) { const s = this.slip; if (!s) { this.set('chase'); return; } s.t += dt; if (!s.done) { this.toward(s.c, dt, 10); if (s.t >= s.warn) this.strike(r); } else if (s.t >= 0.9) { this.slip = null; if (this.sight(r, true)) this.last = { ...r.p }; this.set('chase'); } }
  // 殺蟲劑：先搖一搖，再噴出一團白霧，留在原地好幾秒
  // 噴蒼蠅：走到冰箱前面，對著今天那道菜噴，白霧會留在那裡。不是在追你，所以噴完走回去做事。霧往外偏一點，從冰箱頂滿出來，在下面也看得到
  puffgo(dt) { const [x, z] = this.day.puffAt; if (this.goTo(x, z, dt, G.walk, 8)) { this.sprayed = false; this.set('puff'); this.say('shake', { routine: true }); } else if (this.t > 10) { this.path = []; this.set('walk'); } }
  puff(dt) { this.toward(this.guard, dt, 8); if (!this.sprayed && this.t >= C.spray.shake) { this.sprayed = true; this.puffT = rnd(...this.day.puff); const q = this.guard; this.say('spray', { c: { x: q.x + q.out[0] * 14, y: q.y + 10, z: q.z + q.out[1] * 14 }, routine: true, life: C.spray.puffLife }); } if (this.t >= C.spray.shake + 0.9) { this.path = []; this.set('walk'); } }
  // 掃地：朝 yaw 那邊掃出一條路（不會掃到牆外面）。路上有你就掃進畚箕，沒有就繼續掃
  lane(yaw) {
    const T = B.tidy, d = { x: Math.sin(yaw), z: Math.cos(yaw) }, a = { x: this.x + d.x * 22, y: 0, z: this.z + d.z * 22 }; let len = T.len; for (; len > 60; len -= 10) { const ex = a.x + d.x * len, ez = a.z + d.z * len; if (ex > ROOM.x0 + 8 && ex < ROOM.x1 - 8 && ez > ROOM.z0 + 8 && ez < ROOM.z1 - 8) break; }
    this.slip = { how: 'sweep', routine: true, first: !this.tidied, a, d, len, half: T.half, c: { x: a.x + d.x * len / 2, y: 0, z: a.z + d.z * len / 2 }, n: { x: 0, y: 1, z: 0 }, r: T.half, warn: T.warn, t: 0, done: false, near: 99 }; this.set('tidy'); this.say('aim', { slip: this.slip });
  }
  tidy(dt, r) { const s = this.slip; if (!s) { this.set('chore', this.keep); return; } s.t += dt; if (!s.done) { this.yaw += angle(this.yaw, Math.atan2(s.d.x, s.d.z)) * Math.min(1, 10 * dt); if (s.t >= s.warn) this.strike(r); } else if (s.t >= 0.75) { this.slip = null; this.set('chore', this.keep); } }
  startSpray() { this.sprayGap = C.spray.gap; this.sprayed = false; this.set('spray'); this.say('shake'); }
  spray(dt, r, visible) { this.toward(this.last, dt, 8); if (visible) this.last = { ...r.p }; if (!this.sprayed && this.t >= C.spray.shake) { this.sprayed = true; const q = this.last; this.say('spray', { c: { x: q.x, y: q.y, z: q.z } }); } if (this.t >= C.spray.shake + 0.8) { this.lostT = Math.min(this.lostT, 2); this.set('chase'); } }
  fetch(dt, r, visible) { const c = this.slip.c; if (visible) { this.last = { ...r.p }; this.lostT = 0; } else this.lostT += dt; if (this.goTo(c.x, c.z, dt, 52, 10)) { if (!this.pickT) this.pickT = 0.55; this.pickT -= dt; if (this.pickT <= 0) { this.pickT = 0; this.slip = null; this.set('chase'); } } }
  search(dt, r, visible) { this.look = Math.sin(this.t * 3) * 0.8; if (visible) { this.look = 0; this.last = { ...r.p }; this.lostT = 0; this.set('chase'); } else if (this.t >= this.dur) this.giveUp(); }
  // 趴下來看：你在縫裡亂動就會被看到
  peek(dt, r) { this.toward(this.last, dt, 6); if (this.t > 0.8 && r.still < 0.05 && Math.hypot(r.p.x - this.x, r.p.z - this.z) < 95 && !tucked(r.p.x, r.p.z, r.p.y)) { this.last = { ...r.p }; this.lostT = 0; this.set('chase'); return; } if (this.t >= this.dur) this.giveUp(); }
  giveUp(key = 'lost') { this.look = 0; this.slip = null; this.armed = false; this.rage = 0; this.alert = 0.2; this.set('mutter', 1.5); this.say('talk', { key }); this.say('lost'); }
}
