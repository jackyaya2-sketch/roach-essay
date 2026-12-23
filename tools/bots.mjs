// 讓電腦裝成真人玩很多局，量難度：node tools/bots.mjs [局數] [反應秒數] [會停下來的機率] [會不會亂跑]
import { Game } from '../js/game.js';
import { CONFIG as C } from '../js/config.js';
import { bugNav, inHome, HOME, tucked, support, DISHES } from '../js/map.js';
const dt = 1 / 60;
export class Bot {
  constructor(o = {}) { this.o = { react: 0.32, care: 0.85, goof: 0.12, panic: 0.1, ...o }; this.reset(); }
  reset() { this.mem = []; this.path = []; this.pathT = 0; this.stage = 0; this.key = ''; this.flee = null; this.stopFor = 0; this.seenState = ''; this.wander = 0; this.stuck = 0; this.last = null; }
  // 真人看到的是 react 秒以前的畫面
  see(g) { this.mem.push({ s: g.gran.state, slip: g.gran.slip && !g.gran.slip.done ? g.gran.slip : null }); const n = Math.round(this.o.react / dt); while (this.mem.length > n) this.mem.shift(); return this.mem[0]; }
  goal(g) {   // [起點, 朝哪, 要爬多高, 離開的方向]
    const day = g.day; return day === 0 ? { at: [46.5, -32.5], face: [1, 0], out: [-1, 0] } : day === 1 ? { at: [88, -187], face: [0, -1], out: [0, 1], jump: true } : { at: [-183, -176], face: [0, -1], out: [0, 1], jump: true };
  }
  walkTo(g, x, z) { const r = g.roach, k = `${Math.round(x)},${Math.round(z)}`; this.pathT -= dt; if (this.key !== k || this.pathT <= 0) { this.key = k; this.path = bugNav().path(r.p.x, r.p.z, x, z); this.path.push([x, z]); this.pathT = 0.7; } while (this.path.length > 1 && Math.hypot(this.path[0][0] - r.p.x, this.path[0][1] - r.p.z) < 5) this.path.shift(); const [a, b] = this.path[0] || [x, z], dx = a - r.p.x, dz = b - r.p.z, l = Math.hypot(dx, dz) || 1; return { x: dx / l, y: 0, z: dz / l, power: 1 }; }
  think(g) {
    const r = g.roach, m = this.see(g), stop = { x: 0, y: 0, z: 0, power: 0 }, d = g.dish, p = r.p;
    // 拖鞋的圓圈：往外跑
    if (m.slip && !m.slip.done) { const s = m.slip, dx = p.x - s.c.x, dy = p.y - s.c.y, dz = p.z - s.c.z, D = Math.hypot(dx, dy, dz); if (D < 17) { if (this.flee !== s) { this.flee = s; this.slow = Math.min(0.8, -Math.log(Math.random() + 1e-9) * this.o.react * 0.32); if (Math.random() < this.o.panic) this.slow += 0.25; const a = D > 2.5 ? Math.atan2(dx, dz) : r.yaw + (Math.random() - 0.5); this.fdir = { x: Math.sin(a), y: r.mode === 'climb' ? (dy >= 0 ? 1 : -1) : 0, z: Math.cos(a), power: 1 }; } this.slow -= dt; return this.slow > 0 ? (this.lastCmd || stop) : this.fdir; } }
    const danger = ['chase', 'slap', 'throw', 'alarm', 'fetch', 'search', 'peek', 'scream'].includes(m.s), eyes = ['cue', 'glance', 'hear', 'wake'].includes(m.s);
    if (r.mode === 'fly' || r.mode === 'air' || r.mode === 'hop') { const o = this.goal(g).out; return d.got ? { x: o[0], y: 0, z: o[1], power: 1 } : { x: r.f.x, y: 0, z: r.f.z, power: 1 }; }
    if (eyes) { if (this.seenState !== m.s) { this.seenState = m.s; this.willStop = Math.random() < this.o.care; } if (this.willStop && !tucked(p.x, p.z, p.y)) return stop; } else this.seenState = m.s;
    if (danger && !d.got && p.y < 5) {   // 被追又還沒拿到菜：躲進縫裡等她走
      if (tucked(p.x, p.z, p.y) && (inHome(p.x, p.z, p.y, -6) || p.z < -199)) return stop; const homeD = Math.hypot(p.x + 162, p.z + 195), toe = Math.abs(p.z + 206); return p.x > -108 && toe < homeD ? this.walkTo(g, Math.max(-100, Math.min(200, p.x)), -208.5) : this.walkTo(g, -162, -200);
    }
    if (Math.random() < this.o.goof * dt) this.wander = 0.5 + Math.random(); if (this.wander > 0) { this.wander -= dt; if (r.mode === 'walk') return { x: Math.sin(this.wander * 9), y: 0, z: Math.cos(this.wander * 7), power: 1 }; }
    if (d.got) { const o = this.goal(g).out; if (p.y > 30) return r.mode === 'climb' ? { x: 0, y: -1, z: 0, power: 1 } : { x: o[0], y: 0, z: o[1], power: 1 }; if (r.mode === 'climb') return { x: 0, y: -1, z: 0, power: 1 }; return this.walkTo(g, -162, -200); }
    const q = this.goal(g);
    if (r.mode === 'climb') { if (r.wall?.wall) return { x: r.n.x, y: -1, z: r.n.z, power: 1 }; return { x: 0, y: 1, z: 0, power: 1 }; }
    if (p.y > d.y - 1) { const dx = d.x - p.x, dz = d.z - p.z, l = Math.hypot(dx, dz) || 1; return { x: dx / l, y: 0, z: dz / l, power: l < 12 ? 0.5 : 1 }; }
    if (p.y > 4) { return { x: r.f.x, y: 0, z: r.f.z, power: 1 }; }
    if (g.hunger < 0.45) { let best = null, bd = 90; for (const f of g.foods) if (f.y < 1) { const e = Math.hypot(f.x - p.x, f.z - p.z); if (e < bd) { bd = e; best = f; } } if (best) return this.walkTo(g, best.x, best.z); }
    const e = Math.hypot(p.x - q.at[0], p.z - q.at[1]); if (e < 6 || this.near) { this.near = e < 14; const c = { x: q.face[0], y: 0, z: q.face[1], power: 1 }; if (q.jump && r.canGrab()) c.fly = Math.random() < 0.2; return c; }
    return this.walkTo(g, q.at[0], q.at[1]);
  }
}
export function play(o, g = new Game(), maxT = 240) {
  const bot = new Bot(o), think = bot.think.bind(bot); bot.think = q => (bot.lastCmd = think(q)); g.start(); let t = 0; const log = { days: [], ends: null, seen15: true };
  while (t < maxT) { g.step(dt, bot.think(g)); t += dt; g.events.length = 0; if (g.phase === 'home') { log.days.push(g.time); g.next(); bot.reset(); } if (g.phase === 'dead' || g.phase === 'done') break; }
  return { t, day: g.day, phase: g.phase, end: g.result?.end.id || 'timeout', score: g.result?.score.n, stats: g.stats, days: log.days, chars: g.essay.chars, text: g.essay.text, g };
}
if (typeof process !== 'undefined' && process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  const N = +process.argv[2] || 200, sets = process.argv[3] ? [{ react: +process.argv[3], care: +(process.argv[4] ?? 0.85), goof: +(process.argv[5] ?? 0.12) }] : [{ react: 0.55, care: 0.4, goof: 0.6, panic: 0.3 }, { react: 0.4, care: 0.75, goof: 0.25, panic: 0.15 }, { react: 0.28, care: 0.95, goof: 0.05, panic: 0.05 }];
  for (const [i, o] of sets.entries()) {
    const A = Array.from({ length: N }, () => play(o)), pc = n => (n / N * 100).toFixed(0) + '%', med = a => a.length ? a.slice().sort((x, y) => x - y)[a.length >> 1].toFixed(1) : '-', ends = {}; for (const a of A) ends[a.end] = (ends[a.end] || 0) + 1;
    console.log(`${['新手', '普通', '熟手'][i] || '自訂'} 反應${o.react} 會停${o.care}｜15 秒還活著 ${pc(A.filter(a => a.t > 15).length)}｜第一天過關 ${pc(A.filter(a => a.days.length > 0 || a.phase === 'done').length)}、第二天 ${pc(A.filter(a => a.days.length > 1 || a.phase === 'done').length)}、三天全過 ${pc(A.filter(a => a.phase === 'done').length)}｜一局中位 ${med(A.map(a => a.t))} 秒｜每天 ${[0, 1].map(k => med(A.filter(a => a.days[k]).map(a => a.days[k]))).join('、')}｜分數 ${med(A.filter(a => a.score).map(a => a.score))}｜字數 ${med(A.map(a => a.chars))}`);
    console.log('   結尾', JSON.stringify(ends), '拖鞋', med(A.map(a => a.stats.slaps)), '躲過', med(A.map(a => a.stats.near)), '被發現', med(A.map(a => a.stats.seen)), '吃', med(A.map(a => a.stats.eat)));
  }
  console.log('\n' + play(sets[sets.length - 1]).text.map(p => '　　' + p).join('\n'));
}
