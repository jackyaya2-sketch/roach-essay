// 一局遊戲：三天、食物、鉛筆、今天的菜、作文、怎麼結束。只算規則；畫面和聲音看 events 做反應。
import { CONFIG as C } from './config.js';
import { Roach } from './roach.js';
import { Gran } from './gran.js';
import { Essay } from './essay.js';
import { ENDS, pickEnd, remark, score } from './ends.js';
import { TALK } from './lines.js';
import { HOME, DISHES, TRAIL, CHORES, BOXES, inHome, tucked, headroom, support, bugNav } from './map.js';

const pick = a => a[Math.floor(Math.random() * a.length)], rnd = (a, b) => a + (b - a) * Math.random();
export const FOOD = { rice: 10, peanut: 25, sausage: 38, onion: 6, seed: 7, shrimp: 13 };   // 吃了鉛筆多寫幾秒
const CUE = { chop: 'cueChop', wash: 'cueWash', stew: 'cueStew' }, SPOT = { table: 'table', counter: 'counter', board: 'counter', stove: 'counter', cooker: 'counter', panel: 'counter', jarsRow: 'counter', fridge: 'fridge', basket: 'fridge', stool: 'stool', tv: 'high', cupboard: 'high', shelf: 'high', hoodBox: 'high' };

export class Game {
  constructor({ recent = [] } = {}) { this.roach = new Roach(); this.gran = new Gran(); this.essay = new Essay(recent); this.events = []; this.phase = 'idle'; this.runs = 0; this.foods = []; this.day = 0; this.hunger = 1; this.dish = null; this.stats = {}; this.time = 0; }
  say(type, o) { this.events.push({ type, ...o }); }
  start() { this.runs++; this.essay.begin(); this.late = false; this.stats = { eat: 0, fly: 0, scare: 0, near: 0, stillT: 0, up: 0, seen: 0, time: 0, days: 0, dishes: 0, slaps: 0, gems: 0 }; this.hunger = C.hunger.start; this.openDay(0); }
  again() { this.late = true; this.essay.end = null; this.essay.paras.length = this.day; this.hunger = Math.max(this.hunger, C.hunger.start); this.openDay(this.day); }   // 從死掉那天接著寫
  next() { this.openDay(this.day + 1); }
  openDay(i) {
    this.day = i; this.cfg = C.days[i]; this.time = 0; this.phase = 'play'; this.idle = 0; this.flags = {}; this.landT = 9; this.wildRun = 0; this.fallH = 0; this.dropT = 2; this.low = false; this.hideT = 0; this.stillMark = 0; this.runLen = 0; this.missT = 0;
    this.roach.reset([HOME.start[0], 0, HOME.start[1]], 0); this.gran.reset(this.cfg, i === 0); if (i === 0 && this.runs > 2) this.gran.dur = rnd(10, 15);
    const d = DISHES[this.cfg.dish]; this.dish = { key: this.cfg.dish, ...d, got: false }; this.foods = []; this.scatter(i); this.essay.day(i); this.say('day', { day: i });
  }
  addFood(type, x, y, z, o = {}) { const f = { type, x, y, z, ry: Math.random() * 6.28, born: this.time, ...o }; this.foods.push(f); this.say('food', { food: f }); return f; }
  scatter(i) {
    if (i === 0) TRAIL.forEach(([x, y, z], k) => this.addFood(k === 4 ? 'peanut' : k === 8 ? 'shrimp' : 'rice', x, y, z));
    const nav = bugNav(), kinds = ['rice', 'rice', 'rice', 'onion', 'seed', 'peanut', 'shrimp', 'rice', 'sausage'], far = (x, z) => this.foods.every(f => Math.hypot(f.x - x, f.z - z) > 17);
    for (let k = 0, n = 0; k < 900 && n < (i ? 20 : 15); k++) { const near = n < 7, x = near ? rnd(-90, 170) : rnd(-190, 190), z = near ? rnd(-192, -115) : rnd(-180, 230); if (!nav.ok(x, z) || inHome(x, z, 0, 20) || !far(x, z)) continue; this.addFood(n === 3 ? 'sausage' : pick(kinds), x, 0, z); n++; }
    for (const [x, y, z, t] of [[76, 74, 44, 'peanut'], [130, 74, -26, 'seed'], [120, 74, 40, 'rice'], [-88, 88.5, -212, 'rice'], [22, 88.5, -204, 'onion'], [-40, 91.3, -214, 'sausage'], [-140, 197, -194, 'peanut'], [100, 46.2, 88, 'rice']]) this.addFood(t, x, y, z);
  }

  step(dt, cmd) {
    if (this.phase !== 'play') return; const r = this.roach, g = this.gran, st = this.stats, y0 = r.p.y;
    this.time += dt; st.time += dt; this.landT += dt; r.update(dt, cmd); g.update(dt, r);
    if (r.mode === 'climb' && r.p.y > y0) st.up += r.p.y - y0;
    for (const e of r.events) this.onRoach(e); r.events.length = 0;
    for (const e of g.events) this.onGran(e); g.events.length = 0;
    if (this.phase !== 'play') return;
    // 吃東西、拿菜
    for (let i = this.foods.length - 1; i >= 0; i--) { const f = this.foods[i]; if (this.time - f.born < 0.35 && f.fall) continue; const dx = f.x - r.p.x, dy = f.y - r.p.y, dz = f.z - r.p.z; if (dx * dx + dy * dy * 1.5 + dz * dz < 20) { this.foods.splice(i, 1); this.eat(f); } }
    const d = this.dish; if (!d.got && Math.hypot(d.x - r.p.x, (d.y - r.p.y) * 1.2, d.z - r.p.z) < 5.6) { d.got = true; r.carry = d.key; this.say('dish', { key: d.key }); this.essay.write(d.key === 'sausage' ? 'sausageBig' : d.key, { urgent: true, must: true }); this.essay.write('carry', { hold: 1.8 }); this.missT = 1.6; }
    if (this.missT > 0 && (this.missT -= dt) <= 0 && this.gran.state !== 'doze') { const was = g.state; g.notice({ x: d.x, y: d.y, z: d.z }, d.key); if (g.state === 'hear' && was !== 'hear') this.essay.write('missing', { urgent: true }); }
    const home = inHome(r.p.x, r.p.z, r.p.y); if (home && r.carry) { this.homeWith(d); return; }
    if (home && this.time > 6 && !this.flags.empty) { this.flags.empty = true; this.essay.write('empty'); }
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
    // 切菜會掉蔥花
    if (g.state === 'chore') { this.dropT -= dt; if (this.dropT <= 0) { this.dropT = rnd(2.2, 4.2); if (this.foods.filter(f => f.fall).length < 6) this.addFood(g.job === 'chop' ? pick(['onion', 'onion', 'sausage']) : g.job === 'stew' ? 'shrimp' : 'rice', g.x + rnd(-34, 34), 0, g.z + rnd(-12, 26), { fall: true }); } }
  }
  eat(f) {
    const n = ++this.stats.eat; this.hunger = Math.min(1, this.hunger + FOOD[f.type] / C.hunger.full); this.say('eat', { food: f }); this.essay.write(f.type); if (n === 9 || n === 16) this.essay.red('food');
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
  }
  onGran(e) {
    const r = this.roach, st = this.stats, E = this.essay; this.say('g:' + e.type, e);
    const hid = inHome(r.p.x, r.p.z, r.p.y);
    if (e.type === 'cue') E.write(CUE[e.chore], { urgent: true });
    else if (e.type === 'talk') { this.talk(e.key); if (e.key === 'wake') E.write('wake', { urgent: true }); else if (e.key === 'odd' && this.flags.noticed) { this.flags.noticed = false; E.write('odd'); } else if (e.key === 'lost') E.write('lost'); else if (e.key === 'fetch') E.write('fetch'); }
    else if (e.type === 'notice') { this.talk('notice'); if (!hid) { this.flags.noticed = true; E.write('notice', { urgent: true }); } }
    else if (e.type === 'alarm') { st.seen++; this.wildRun = 0; this.flags.laps = false; this.talk('alarm'); E.write('alarm', { urgent: true }); }
    else if (e.type === 'peek') { this.talk('peek'); E.write('peek', { urgent: true }); }
    else if (e.type === 'scream') { st.scare++; this.talk('scream'); E.write('scream', { urgent: true }); const g = this.gran; for (let i = 0; i < 4; i++) { const a = Math.random() * 6.28, q = rnd(28, 55), x = Math.max(-200, Math.min(200, g.x + Math.sin(a) * q)), z = Math.max(-190, Math.min(250, g.z + Math.cos(a) * q)); if (bugNav().ok(x, z)) this.addFood('peanut', x, 0, z, { fall: true }); } }
    else if (e.type === 'rage') this.talk('rage');
    else if (e.type === 'aim') { if (e.slip.how === 'throw') E.write('throw', { urgent: true }); }
    else if (e.type === 'slap') {
      st.slaps++; if (e.hit) { this.talk('hit'); this.over({ how: e.how, slip: e }); return; }
      if (e.d < 21 && Math.abs(e.off) < 14) { st.near++; E.write('near', { urgent: true }); this.say('near'); } if (Math.random() < 0.6) this.talk('miss');
    }
  }
  talk(key) { const a = TALK[key]; if (a) this.say('talk', { text: pick(a), key }); }
  homeWith(d) {
    const st = this.stats; st.days++; st.dishes++; this.roach.carry = null; this.hunger = Math.min(1, this.hunger + 0.3); this.essay.write('home' + this.day, { urgent: true, must: true }); this.phase = 'home'; this.say('home', { day: this.day });
    if (this.day >= C.days.length - 1) this.over({ how: 'finish' });
  }
  over(o) {
    const r = this.roach, p = r.p, g = this.gran, st = this.stats; st.gems = this.essay.gems.size;
    const d = { still: r.still, place: r.place, side: r.mode === 'climb', carry: !!r.carry, dish: this.dish.name, landed: this.landT, time: st.time, rage: g.rage > 0, under: headroom(p.x, p.z, p.y) < 80 && r.mode === 'walk', homeDist: p.y < 12 ? Math.hypot(p.x - HOME.door[0], p.z - HOME.door[1]) : 999, ...o };
    const end = pickEnd(d); this.essay.finish(end.line(d)); this.result = { end, line: end.line(d), say: pick(end.say), remark: remark(st), score: score(st), chars: this.essay.chars, day: this.day, late: this.late, canGo: !end.good && this.day > 0 && !this.late };
    this.phase = end.good ? 'done' : 'dead'; this.say('over', { d, result: this.result });
  }
}
export { ENDS };
