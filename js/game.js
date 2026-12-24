// 一局遊戲：九天、食物、鉛筆、今天的菜、修辭卡、地上的麻煩（白霧、蟑螂屋、畚箕、熱水）、作文、怎麼結束。
// 只算規則；畫面和聲音看 events 做反應。阿嬤自己的動作在 gran.js。
import { CONFIG as C } from './config.js';
import { Roach } from './roach.js';
import { Gran, angle, inLane } from './gran.js';
import { Essay } from './essay.js';
import { ENDS, pickEnd, remark, score } from './ends.js';
import { TALK } from './lines.js';
import { CARD, deal } from './powers.js';
import { HOME, ROOM, DISHES, TRAIL, CHORES, POT, inHome, inNook, tucked, headroom, bugNav } from './map.js';

const pick = a => a[Math.floor(Math.random() * a.length)], rnd = (a, b) => a + (b - a) * Math.random(), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const FOOD = { rice: 10, peanut: 25, sausage: 38, onion: 6, seed: 7, shrimp: 13, crumb: 9 };   // 吃了鉛筆多寫幾秒
const SPOT = { table: 'table', counter: 'counter', board: 'counter', stove: 'counter', cooker: 'counter', panel: 'counter', jarsRow: 'counter', fridge: 'fridge', basket: 'fridge', stool: 'stool', tv: 'high', cupboard: 'cupboard', shelf: 'high', hoodBox: 'high', jar: 'jar', rockerSeat: 'rocker', bin: 'bin' };
export const TROUBLE = [null, null, 'spray', 'trap', 'broom', 'water', null, null, null];   // 每一天新出現的麻煩：前一天的三張卡裡，一定有一張剋得了它
const DISHLINE = { sausage: 'sausageBig' }, W = C.water, T = C.trap;

export class Game {
  constructor({ recent = [] } = {}) { this.roach = new Roach(); this.gran = new Gran(); this.essay = new Essay(recent); this.events = []; this.phase = 'idle'; this.runs = 0; this.foods = []; this.day = 0; this.hunger = 1; this.dish = null; this.stats = {}; this.time = 0; this.cards = []; this.got = []; this.late = 0; this.clouds = []; this.traps = []; this.puddles = []; this.once = {}; }
  say(type, o) { this.events.push({ ...o, type }); }   // type 放後面：轉送阿嬤和蟑螂的事情時（g:slap、r:step），名字才不會被原本的 type 蓋掉
  has(id) { return this.cards.includes(id); }
  start() { this.runs++; this.essay.begin(); this.late = 0; this.cards = []; this.got = []; this.stats = { eat: 0, fly: 0, scare: 0, near: 0, stillT: 0, up: 0, seen: 0, time: 0, days: 0, dishes: 0, slaps: 0, figs: 0, traps: 0, fogT: 0, late: 0 }; this.hunger = C.hunger.start; this.openDay(0); }
  again() { this.stats.late = ++this.late; this.essay.end = null; this.hunger = Math.max(this.hunger, C.hunger.start); this.openDay(this.day); }   // 從死掉那天接著寫（補交）
  next() { this.openDay(this.day + 1); }
  // 存檔：存「這一天剛開始」的樣子，關掉網頁再回來可以接著寫
  save() { return { v: 2, day: this.day, cards: [...this.cards], got: [...this.got], hunger: this.startHunger, late: this.late, stats: { ...this.startStats }, essay: this.essay.save(this.day) }; }
  load(s) { this.runs++; this.cards = [...s.cards]; this.got = [...s.got]; this.late = s.late || 0; this.stats = { ...s.stats }; this.hunger = s.hunger; this.essay.load(s.essay); this.openDay(s.day); }
  // 回家挑修辭卡：三張選一張
  offer(day = this.day + 1) { return day > C.days.length - 1 ? [] : deal(this.cards, 3, TROUBLE[day]); }
  take(id) { if (CARD[id] && !this.cards.includes(id)) { this.cards.push(id); this.gran.pw?.add(id); } }
  // 今天寫完了、還沒挑卡就關掉：存成「明天剛開始，先挑一張」
  saveNext() { return { v: 2, day: this.day + 1, cards: [...this.cards], got: [...this.got], hunger: this.hunger, late: this.late, stats: { ...this.stats }, essay: this.essay.save(this.day + 1), pick: true }; }
  openDay(i) {
    const cfg = this.cfg = C.days[i], r = this.roach; this.day = i; this.time = 0; this.phase = 'play'; this.idle = 0; this.flags = {}; this.once = {}; this.landT = 9; this.wildRun = 0; this.fallH = 0; this.dropT = 2; this.low = false; this.hideT = 0; this.stillMark = 0; this.runLen = 0; this.missT = 0;
    this.clouds = []; this.puddles = []; this.traps = []; this.breath = 1; this.inFog = false; this.fogNear = 0; this.pan = null; this.trap = null; this.wowT = 0; this.ramp = 0; this.safeT = 0; this.left = cfg.timer || 0; this.kick = { a: null, on: false }; this.heavy = false; this.startHunger = this.hunger; this.startStats = { ...this.stats };
    r.reset([HOME.start[0], 0, HOME.start[1]], 0); this.gran.reset(cfg, i === 0, new Set(this.cards)); if (i === 0 && this.runs > 2) this.gran.dur = rnd(10, 15);
    const d = DISHES[cfg.dish]; this.dish = { key: cfg.dish, ...d, got: false }; this.gran.guard = { x: d.x, y: d.y, z: d.z, out: d.out || [0, 0] }; this.foods = []; this.setTraps(cfg.traps || 0); this.scatter(i); this.essay.day(i); this.say('day', { day: i });
    if (cfg.dish === 'move') { this.dish.got = true; r.carry = 'move'; this.essay.write('move', { must: true, hold: 1.6 }); }   // 大掃除：一出門就背著家當
  }
  addFood(type, x, y, z, o = {}) { const f = { type, x, y, z, ry: Math.random() * 6.28, born: this.time, ...o }; this.foods.push(f); this.say('food', { food: f }); return f; }
  // 從家門口到今天那道菜的路（地上那一段）：[[x, z], …]、總長
  route() { const d = this.dish, to = d.foot || [d.x, d.z], a = [HOME.door[0], HOME.door[1] + 6], pts = [a, ...bugNav().path(a[0], a[1], to[0], to[1])]; let L = 0; const seg = []; for (let k = 1; k < pts.length; k++) { const l = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); if (l > 0.01) { seg.push([L, l, pts[k - 1], pts[k]]); L += l; } }
    return { L, at: t => { const s = seg.find(q => t <= q[0] + q[1]) || seg[seg.length - 1], u = clamp((t - s[0]) / s[1], 0, 1); return { x: s[2][0] + (s[3][0] - s[2][0]) * u, z: s[2][1] + (s[3][1] - s[2][1]) * u, ry: Math.atan2(s[3][0] - s[2][0], s[3][1] - s[2][1]) }; } }; }
  // 蟑螂屋：放在你今天最會走的那條路上，裡面有一片很香的香腸
  setTraps(n) {
    if (!n) return; const R = this.route(), nav = bugNav(); if (R.L < 140) return;
    for (const f of n === 2 ? [0.42, 0.74] : [0.3, 0.55, 0.8]) { const q = R.at(R.L * (f + rnd(-0.05, 0.05))), side = rnd(-7, 7), x = q.x + Math.cos(q.ry) * side, z = q.z - Math.sin(q.ry) * side; if (inHome(x, z, 0, 45) || !nav.ok(x, z) || !nav.ok(x + 8, z) || !nav.ok(x - 8, z) || !nav.ok(x, z + 8) || !nav.ok(x, z - 8)) continue; const t = { x, z, ry: q.ry + rnd(-0.25, 0.25), on: true }; this.traps.push(t); t.bait = this.addFood('sausage', x, 0.4, z, { bait: true }); }
    this.say('traps', { traps: this.traps });
  }
  inTrap(t, p, pad = 0) { const x = p.x - t.x, z = p.z - t.z, s = Math.sin(t.ry), c = Math.cos(t.ry), along = x * s + z * c, across = x * c - z * s; return Math.abs(along) < T.l + pad && Math.abs(across) < T.w + pad; }
  scatter(i) {
    const nav = bugNav(), clear = (x, z) => !this.traps.some(t => Math.hypot(t.x - x, t.z - z) < 20);
    if (i === 0) TRAIL.forEach(([x, y, z], k) => this.addFood(k === 4 ? 'peanut' : k === 8 ? 'shrimp' : 'rice', x, y, z));
    if (this.dish.key === 'cookie') { const R = this.route(); for (let t = 26; t < R.L - 14; t += 30) { const q = R.at(t), x = q.x + rnd(-5, 5), z = q.z + rnd(-5, 5); if (nav.ok(x, z) && clear(x, z)) this.addFood('crumb', x, 0, z); } }   // 孫子一路掉的餅乾屑
    const kinds = ['rice', 'rice', 'rice', 'onion', 'seed', 'peanut', 'shrimp', 'rice', 'sausage'], far = (x, z) => this.foods.every(f => Math.hypot(f.x - x, f.z - z) > 17);
    for (let k = 0, n = 0; k < 900 && n < (i ? 20 : 15); k++) { const near = n < 7, x = near ? rnd(-90, 170) : rnd(-190, 190), z = near ? rnd(-192, -115) : rnd(-180, 230); if (!nav.ok(x, z) || inHome(x, z, 0, 20) || !far(x, z) || !clear(x, z)) continue; this.addFood(n === 3 ? 'sausage' : pick(kinds), x, 0, z); n++; }
    for (const [x, y, z, t] of [[76, 74, 44, 'peanut'], [130, 74, -26, 'seed'], [120, 74, 40, 'rice'], [-88, 88.5, -212, 'rice'], [22, 88.5, -204, 'onion'], [-40, 91.3, -214, 'sausage'], [-140, 197, -194, 'peanut'], [100, 46.2, 88, 'rice'], [200, 164, 170, 'peanut'], [-180, 92, 60, 'seed']]) if (Math.hypot(x - this.dish.x, z - this.dish.z) > 14) this.addFood(t, x, y, z);
  }
  // 修辭用出來了（每種一天寫一次）：例句進作文、老師加分
  fig(id) { if (!this.has(id) || this.once['f' + id]) return; this.once['f' + id] = true; this.stats.figs++; this.essay.figure(CARD[id]); this.say('fig', { id, name: CARD[id].name }); }

  step(dt, cmd) {
    if (this.phase !== 'play') return; const r = this.roach, g = this.gran, st = this.stats, y0 = r.p.y, cfg = this.cfg;
    this.time += dt; st.time += dt; this.landT += dt; if (this.safeT > 0) this.safeT -= dt;
    if (cfg.timer && !this.dish.got) { this.left = cfg.timer - this.time; if (this.left <= 30 && !this.flags.soon) { this.flags.soon = true; this.essay.write('soon', { urgent: true }); this.say('soon'); } if (this.left <= 0) { this.talk('late'); this.over({ how: 'late' }); return; } }   // 除夕：開飯前要吃到魚
    // 黏住、被掃進畚箕的時候動不了；其他時候算一下現在跑多快
    if (r.held) { if (this.held(dt, cmd)) return; cmd = { ...cmd, power: 0, fly: false }; }
    else { let k = 1; if (this.inFog && !this.has('rep')) k *= C.spray.slow; if (this.wowT > 0) { this.wowT -= dt; k *= 1.6; } if (this.has('rep')) { this.ramp = clamp(this.ramp + (r.gait === 'run' && r.v > 25 ? dt / 3 : -dt * 2), 0, 1); k *= 1 + 0.4 * this.ramp; if (this.ramp >= 1) this.fig('rep'); } if (this.heavy && r.carry) k *= 0.82; r.k = k; }
    // 掉進滷肉鍋
    if ((r.mode === 'air' || r.mode === 'fly') && r.vy < 0 && r.p.y > POT.y - 1 && r.p.y < POT.y + 3 && Math.hypot(r.p.x - POT.x, r.p.z - POT.z) < POT.r) { r.p.y = POT.y - 4; this.over({ how: 'pot' }); return; }
    r.update(dt, cmd); g.update(dt, r);
    if (r.mode === 'climb' && r.p.y > y0) st.up += r.p.y - y0;
    for (const e of r.events) this.onRoach(e); r.events.length = 0;
    for (const e of g.events) this.onGran(e); g.events.length = 0;
    if (this.phase !== 'play') return;
    if (this.hazards(dt)) return;
    // 吃東西、拿菜
    for (let i = this.foods.length - 1; i >= 0; i--) { const f = this.foods[i]; if (this.time - f.born < 0.35 && f.fall) continue; const dx = f.x - r.p.x, dy = f.y - r.p.y, dz = f.z - r.p.z; if (dx * dx + dy * dy * 1.5 + dz * dz < 20) { this.foods.splice(i, 1); this.eat(f); } }
    const d = this.dish; if (!d.got && Math.hypot(d.x - r.p.x, (d.y - r.p.y) * 1.2, d.z - r.p.z) < 5.6) { d.got = true; r.carry = d.key; this.heavy = d.key === 'cookie'; r.noFly = this.heavy; this.say('dish', { key: d.key }); this.essay.write(DISHLINE[d.key] || d.key, { urgent: true, must: true }); this.essay.write('carry', { hold: 1.8 }); this.missT = 1.6; }
    if (this.missT > 0 && (this.missT -= dt) <= 0 && g.state !== 'doze') { const was = g.state; g.notice({ x: d.x, y: d.y, z: d.z }, d.key); if (g.state === 'hear' && was !== 'hear') this.essay.write('missing', { urgent: true }); }
    const home = inHome(r.p.x, r.p.z, r.p.y), there = d.key === 'move' ? inNook(r.p.x, r.p.z, r.p.y) : home; if (there && r.carry && !r.held) { this.homeWith(d); return; }
    if (home && this.time > 6 && !this.flags.empty && !r.carry) { this.flags.empty = true; this.essay.write('empty'); }
    // 鉛筆
    this.hunger -= dt / C.hunger.full; if (this.hunger * C.hunger.full < C.hunger.low && !this.low) { this.low = true; this.essay.write('hungry', { urgent: true }); this.say('hungry'); } if (this.hunger * C.hunger.full > C.hunger.low + 6) this.low = false;
    if (this.hunger <= 0) { this.over({ how: 'starve' }); return; }
    // 不動、躲好、發呆
    const eyes = g.state === 'glance' || g.state === 'hear' || g.state === 'wake' || (g.wild && g.sees), hid = r.mode === 'walk' && tucked(r.p.x, r.p.z, r.p.y);
    if (r.still > 0) st.stillT += dt; if (r.still > 0.9 && eyes && !hid && this.time - this.stillMark > 9) { this.stillMark = this.time; this.essay.write('still'); }
    if (r.still > C.essay.idle && !g.wild && g.state !== 'doze') { this.idle += dt; if (this.idle > 0) { this.idle = -9; this.essay.red(hid ? 'hide' : 'idle'); } } else if (r.still === 0) this.idle = 0;
    if (r.gait === 'run' && r.v > 25) { this.runLen += r.v * dt; if (this.runLen > 150 && !this.flags.run) { this.flags.run = true; this.essay.write('run'); } }
    if (g.wild && hid) { this.hideT += dt; if (this.hideT > 0.5 && !this.flags.hide) { this.flags.hide = true; this.essay.write(home ? 'hideHome' : 'hide', { urgent: true }); } } else { this.hideT = 0; if (!g.wild) this.flags.hide = false; }
    if (g.wild && g.moving) { this.wildRun += dt; if (this.wildRun > 9 && !this.flags.laps) { this.flags.laps = true; this.essay.write('laps'); } }
    // 做家事會掉東西下來
    if (g.state === 'chore' && !g.sat && !cfg.broom) { this.dropT -= dt; if (this.dropT <= 0) { this.dropT = rnd(2.2, 4.2); if (this.foods.filter(f => f.fall).length < 6) this.addFood(g.job === 'chop' ? pick(['onion', 'onion', 'sausage']) : g.job === 'stew' ? 'shrimp' : 'rice', g.x + rnd(-34, 34), 0, g.z + rnd(-12, 26), { fall: true }); } }
  }
  // 黏在蟑螂屋裡、被掃進畚箕。回傳 true＝這一局結束了
  held(dt, cmd) {
    const r = this.roach, g = this.gran, K = this.kick, on = cmd.power > 0.5, a = on ? Math.atan2(cmd.x, cmd.z) : null; let hit = !!cmd.fly;
    if (on && (!K.on || K.a != null && Math.abs(angle(K.a, a)) > 1.7)) { hit = true; K.a = a; } K.on = on; if (!on) K.a = null;   // 連點「飛」、搖桿放開再推、左右甩，都算掙扎一下
    if (r.held === 'trap') {
      const t = this.trap; t.t += dt; if (hit) { t.kicks++; g.listen(r.p, T.hear, 0.2); this.say('kick', { n: t.kicks, need: T.kicks }); }
      if (t.kicks >= T.kicks) this.free('unstuck');
    } else if (r.held === 'pan') {
      const p = this.pan; p.t += dt; const k = Math.min(1, p.t / 0.45), e = k * (2 - k); r.p.x = p.from.x + (p.to.x - p.from.x) * e; r.p.z = p.from.z + (p.to.z - p.from.z) * e;
      if (cmd.fly && p.t > 0.2) {   // 還有一次機會：按「飛」逃出畚箕（不用等翅膀休息）
        this.pan = null; r.held = null; r.cool = 0; r.noFly = false; r.pressFly({ ...cmd, fly: true }); r.noFly = !!this.heavy && !!r.carry; this.safeT = 0.8; this.essay.write('panOut', { urgent: true }); this.say('panOut'); g.slip = null; g.set('chase'); return false; }
      if (p.t >= C.broom.pan) { r.held = null; this.pan = null; this.over({ how: 'broom' }); return this.phase !== 'play'; }
    }
    return false;
  }
  free(line) { const r = this.roach, t = this.trap; if (!t) return; t.trap.on = false; this.trap = null; r.held = null; r.p.x += r.f.x * 12; r.p.z += r.f.z * 12; if (!bugNav().ok(r.p.x, r.p.z)) { r.p.x = t.trap.x; r.p.z = t.trap.z; } this.safeT = Math.max(this.safeT, 0.6); if (line) this.essay.write(line, { urgent: true }); this.say('unstuck', { trap: t.trap }); }
  // 留在地上的麻煩：白霧、熱水、蟑螂屋。回傳 true＝這一局結束了
  hazards(dt) {
    const r = this.roach, g = this.gran, p = r.p, st = this.stats, S = C.spray; let fog = false, nearF = 0;   // nearF＝離白霧多近（0 還遠，1 就在邊邊），畫面會先變白一點
    for (let i = this.clouds.length - 1; i >= 0; i--) { const c = this.clouds[i]; c.t += dt; if (c.t > c.life) { this.clouds.splice(i, 1); continue; } if (c.t < c.life - 0.6) { const D = Math.hypot(p.x - c.x, (p.y - c.y) * 0.8, p.z - c.z); if (D < S.r * Math.min(1, c.t / 0.4)) fog = true; nearF = Math.max(nearF, clamp(1 - (D - S.r) / (S.r * 0.7), 0, 1) * Math.min(1, c.t / 0.4)); } }
    this.fogNear = nearF;
    if (fog) { st.fogT += dt; this.breath -= dt / S.deadly; if (!this.inFog) { this.say('fogIn'); if (!this.flags.fog) { this.flags.fog = true; this.essay.write('fog', { urgent: true }); } } if (this.has('rep')) this.fig('rep'); if (this.breath <= 0) { this.breath = 0; if (this.over({ how: 'spray' })) return true; } }
    else { if (this.inFog) { this.say('fogOut'); if (!this.flags.fogOut) { this.flags.fogOut = true; this.essay.write('fogOut'); } } this.breath = Math.min(1, this.breath + dt / 1.6); }
    this.inFog = fog;
    for (let i = this.puddles.length - 1; i >= 0; i--) {
      const q = this.puddles[i]; q.t += dt; q.r = q.t < W.grow ? W.r0 + (W.r1 - W.r0) * (q.t / W.grow) : W.r1; q.hot = q.t < W.grow + W.hot; if (q.t > W.grow + W.hot + 1.2) { this.puddles.splice(i, 1); continue; }
      const dd = Math.hypot(p.x - q.x, p.z - q.z), low = p.y < 1.2 && (r.mode === 'walk' || r.mode === 'air');
      if (q.hot && dd < q.r + 16 && !q.told && (dd > q.r || !low)) { q.told = true; this.essay.write('hot'); if (this.has('chain') && !low) this.fig('chain'); }
      if (q.hot && low && dd < q.r - 1 && this.safeT <= 0 && !inHome(p.x, p.z, p.y) && this.over({ how: 'boil' })) return true;
    }
    if (!r.held && r.mode === 'walk' && p.y < 1 && this.safeT <= 0) for (const t of this.traps) if (t.on && this.inTrap(t, p)) {
      st.traps++; this.say('stuck', { trap: t });
      if (this.has('shell') && !this.once.shell) { this.once.shell = true; this.trap = { trap: t, kicks: 0, t: 0 }; this.fig('shell'); this.free(null); this.essay.write('shellT', { urgent: true }); this.say('shell', { p: { ...p }, trap: true }); break; }   // 借代：脫殼走人
      r.held = 'trap'; r.p.x = t.x; r.p.z = t.z; r.v = 0; this.trap = { trap: t, kicks: 0, t: 0 }; this.kick = { a: null, on: true }; this.essay.write('stuck', { urgent: true }); g.listen(p, T.hear, 0.45); break;
    }
    return false;
  }
  eat(f) {
    const n = ++this.stats.eat, r = this.roach; this.hunger = Math.min(1, this.hunger + FOOD[f.type] / C.hunger.full); this.say('eat', { food: f }); this.essay.write(f.type); if (n === 9 || n === 16 || n === 30) this.essay.red('food');
    if (this.has('chain') && r.cool > 0) { r.cool = Math.max(0, r.cool - 5); this.fig('chain'); }   // 頂真：吃一口，翅膀少休息 5 秒
  }
  onRoach(e) {
    const r = this.roach, g = this.gran; this.say('r:' + e.type, e);
    if (e.type === 'step') g.listen(r.p, C.hear.run, C.hear.rate * 0.12);
    else if (e.type === 'land') { if (e.fly) this.landT = 0; g.listen(r.p, C.hear.land, 0.25); if (this.fallH > 35) this.essay.write('fall'); this.fallH = 0; }
    else if (e.type === 'fall') this.fallH = e.h;
    else if (e.type === 'fly') { this.stats.fly++; this.fallH = 0; this.essay.write('fly'); g.listen(r.p, C.hear.fly, 0.35); }
    else if (e.type === 'climb' || e.type === 'hop') { if (!this.flags.climb) { this.flags.climb = true; this.essay.write('climb'); } }
    else if (e.type === 'on') { const k = SPOT[e.id]; if (k && !this.flags['on' + k]) { this.flags['on' + k] = true; this.essay.write(k); } }
    else if (e.type === 'tired') this.essay.push('翅膀在休息。', {});
    else if (e.type === 'heavy') this.essay.push('餅乾太重，飛不動。', {});
  }
  onGran(e) {
    const r = this.roach, st = this.stats, E = this.essay; this.say('g:' + e.type, e);
    const hid = inHome(r.p.x, r.p.z, r.p.y);
    if (e.type === 'cue') { E.write(CHORES[e.chore]?.cue, { urgent: true }); this.fig('sense'); }
    else if (e.type === 'talk') { this.talk(e.key); if (e.key === 'wake') E.write('wake', { urgent: true }); else if (e.key === 'odd' && this.flags.noticed) { this.flags.noticed = false; E.write('odd'); } else if (e.key === 'lost') E.write('lost'); else if (e.key === 'fetch') E.write('fetch'); }
    else if (e.type === 'notice') { this.talk('notice'); if (!hid) { this.flags.noticed = true; E.write('notice', { urgent: true }); } }
    else if (e.type === 'alarm') { st.seen++; this.wildRun = 0; this.flags.laps = false; this.talk('alarm'); E.write('alarm', { urgent: true }); }
    else if (e.type === 'wave') { this.talk('wave'); this.fig('wave'); E.write('wave'); }
    else if (e.type === 'date') { this.fig('like'); E.write('date'); }
    else if (e.type === 'peek') { this.talk('peek'); E.write('peek', { urgent: true }); }
    else if (e.type === 'scream') { st.scare++; this.talk('scream'); E.write('scream', { urgent: true }); this.fig('big'); const g = this.gran; for (let i = 0; i < 4; i++) { const a = Math.random() * 6.28, q = rnd(28, 55), x = clamp(g.x + Math.sin(a) * q, -200, 200), z = clamp(g.z + Math.cos(a) * q, -190, 250); if (bugNav().ok(x, z)) this.addFood('peanut', x, 0, z, { fall: true }); } }
    else if (e.type === 'rage') this.talk('rage');
    else if (e.type === 'flies') this.talk('flies');
    else if (e.type === 'shake') { if (!e.routine) { this.talk('shake'); E.write('shake', { urgent: true }); } }
    else if (e.type === 'spray') { const life = e.life || C.spray.life; this.clouds.push({ x: e.c.x, y: e.c.y, z: e.c.z, t: 0, life }); this.say('cloud', { c: e.c, life }); if (e.routine && !this.flags.flies) { this.flags.flies = true; E.write('flies', { urgent: true }); } }
    else if (e.type === 'aim') { const h = e.slip.how; if (h === 'throw') E.write('throw', { urgent: true }); else if (h === 'sweep') { const mine = !e.slip.routine || inLane(e.slip, r.p, 30) && r.p.y < 6; if (!e.slip.routine) this.talk('sweep'); else if (e.slip.first) this.talk('tidy'); if (mine) E.write('sweep', { urgent: true }); else if (!this.flags.tidy) { this.flags.tidy = true; E.write('tidy'); } } else if (h === 'water') { this.talk('pour'); E.write('kettle', { urgent: true }); } if (h === 'slap' || h === 'throw') this.fig('ask'); }
    else if (e.type === 'pour') { this.puddles.push({ x: e.c.x, z: e.c.z, t: 0, r: W.r0, hot: true }); this.say('splash', { c: e.c }); }
    else if (e.type === 'swish') {
      if (e.thru) this.fig('small');
      if (e.hit && this.safeT <= 0) { const s = e.slip, nav = bugNav(), x = r.p.x - s.a.x, z = r.p.z - s.a.z, along = x * s.d.x + z * s.d.z; let far = 0; for (let q = 6; along + q < s.len && q < 150; q += 6) { const X = r.p.x + s.d.x * q, Z = r.p.z + s.d.z * q; if (!nav.ok(X, Z) || X < ROOM.x0 + 6 || X > ROOM.x1 - 6 || Z < ROOM.z0 + 6 || Z > ROOM.z1 - 6) break; far = q; }
        if (r.mode !== 'walk') r.toWalk(r.f); r.p.y = 0; r.held = 'pan'; r.v = 0; this.pan = { t: 0, from: { x: r.p.x, z: r.p.z }, to: { x: r.p.x + s.d.x * far, z: r.p.z + s.d.z * far } }; this.kick = { a: null, on: true }; this.talk('pan'); E.write('swept', { urgent: true }); this.say('swept', { slip: s }); }
      else if (e.hit) this.gran.set('chase');
    }
    else if (e.type === 'slap') {
      st.slaps++; if (e.hit && this.safeT <= 0) { this.talk('hit'); this.over({ how: e.how, slip: e }); return; }
      if (this.has('small') && e.d < C.slipper.kill && Math.abs(e.off) < 5) this.fig('small');   // 映襯：圈圈小一號，剛好沒打到
      if (e.d < 21 && Math.abs(e.off) < 14) { st.near++; E.write('near', { urgent: true }); this.say('near'); if (this.has('wow')) { this.wowT = 3; this.fig('wow'); } } if (Math.random() < 0.6) this.talk('miss');
    }
  }
  talk(key) { const a = TALK[key]; if (a && a.length) this.say('talk', { text: pick(a), key }); }
  homeWith(d) {
    const st = this.stats; st.days++; if (d.key !== 'move') { st.dishes++; this.got.push(d.key); } this.roach.carry = null; this.roach.noFly = false; this.heavy = false; this.hunger = Math.min(1, this.hunger + 0.3); this.essay.write('home' + this.day, { urgent: true, must: true }); this.phase = 'home'; this.say('home', { day: this.day });
    if (this.day >= C.days.length - 1) this.over({ how: 'finish' });
  }
  // 結束這一局。回傳 false＝沒死成（借代：脫一層殼替你挨了這一下）
  over(o) {
    const r = this.roach, p = r.p, g = this.gran, st = this.stats;
    if (!['finish', 'late', 'starve', 'pot'].includes(o.how) && this.has('shell') && !this.once.shell) {
      this.once.shell = true; this.safeT = 1.6; this.pan = null; if (this.trap) this.free(null); r.held = null; this.breath = 1; this.clouds.length = 0; this.inFog = false; this.fig('shell'); this.essay.write('shell', { urgent: true }); g.giveUp('shell'); this.say('shell', { p: { ...p } }); return false;
    }
    const d = { still: r.still, place: r.place, side: r.mode === 'climb', carry: !!r.carry, dish: this.dish.name, landed: this.landT, time: st.time, rage: g.rage > 0, stuck: !!this.trap, under: headroom(p.x, p.z, p.y) < 80 && r.mode === 'walk', homeDist: p.y < 12 ? Math.hypot(p.x - HOME.door[0], p.z - HOME.door[1]) : 999, ...o };
    const end = pickEnd(d); this.essay.finish(end.line(d)); st.late = this.late; this.result = { end, line: end.line(d), say: pick(end.say), remark: remark(st), score: score(st), chars: this.essay.chars, day: this.day, late: this.late, canGo: !end.good && this.day > 0, cards: [...this.cards], got: [...this.got] };
    this.phase = end.good ? 'done' : 'dead'; this.say('over', { d, result: this.result }); return true;
  }
}
export { ENDS };
