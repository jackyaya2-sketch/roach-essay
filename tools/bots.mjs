// 讓電腦裝成真人玩很多局，量難度：node tools/bots.mjs [局數] [反應秒數] [會停下來的機率] [會不會亂跑]
import { Game } from '../js/game.js';
import { CONFIG as C } from '../js/config.js';
import { bugNav, inHome, HOME, tucked, support, DISHES } from '../js/map.js';
import { inLane } from '../js/gran.js';
const dt = 1 / 60;
export class Bot {
  constructor(o = {}) { this.o = { react: 0.32, care: 0.85, goof: 0.12, panic: 0.1, greed: 0.3, taps: 4, ...o }; this.reset(); }   // greed：看到蟑螂屋裡的香腸會不會走進去；taps：一秒點幾下
  reset() { this.mem = []; this.path = []; this.pathT = 0; this.stage = 0; this.key = ''; this.flee = null; this.stopFor = 0; this.seenState = ''; this.wander = 0; this.stuck = 0; this.last = null; this.tapT = 0; this.panT = 0; this.bait = Math.random() < this.o.greed; }
  // 真人看到的是 react 秒以前的畫面
  see(g) { this.mem.push({ s: g.gran.state, slip: g.gran.slip && !g.gran.slip.done ? g.gran.slip : null }); const n = Math.round(this.o.react / dt); while (this.mem.length > n) this.mem.shift(); return this.mem[0]; }
  goal(g) { const d = g.dish; return { at: d.foot || [d.x, d.z], face: d.face || [0, 0], out: d.out || [0, 1], jump: !!d.jump, floor: !d.face }; }   // 從地上哪一點開始、朝哪邊推、拿到以後往哪邊走下來
  walkTo(g, x, z) { const r = g.roach, k = `${Math.round(x)},${Math.round(z)}`; this.pathT -= dt; if (this.key !== k || this.pathT <= 0) { this.key = k; this.path = bugNav().path(r.p.x, r.p.z, x, z); this.path.push([x, z]); this.pathT = 0.7; } while (this.path.length > 1 && Math.hypot(this.path[0][0] - r.p.x, this.path[0][1] - r.p.z) < 5) this.path.shift(); const [a, b] = this.path[0] || [x, z]; let dx = a - r.p.x, dz = b - r.p.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; if (!this.bait) for (const t of g.traps) { const ex = t.x - r.p.x, ez = t.z - r.p.z, e = Math.hypot(ex, ez), f = ex * dx + ez * dz; if (t.on && e < 30 && f > 0 && Math.abs(ex * dz - ez * dx) < 13) { const sd = ex * dz - ez * dx > 0 ? -1 : 1, nx = dx + dz * sd * 1.2, nz = dz - dx * sd * 1.2, m = Math.hypot(nx, nz); dx = nx / m; dz = nz / m; } } return { x: dx, y: 0, z: dz, power: 1 }; }
  think(g) {
    const r = g.roach, m = this.see(g), stop = { x: 0, y: 0, z: 0, power: 0 }, d = g.dish, p = r.p;
    // 黏住了：一直點；在畚箕裡：反應過來就按飛
    if (r.held === 'trap') { this.tapT += dt; if (this.tapT > 1 / this.o.taps) { this.tapT = 0; return { ...stop, fly: true }; } return stop; }
    if (r.held === 'pan') { this.panT += dt; if (this.panT > this.o.react + 0.25) { this.panT = 0; return { ...stop, fly: Math.random() > this.o.panic }; } return stop; } this.panT = 0;
    // 掃把的路：往旁邊跑出去。熱水：跑出大圈圈
    if (m.slip && !m.slip.done && m.slip.how === 'sweep') { const s = m.slip; if (inLane(s, p, 6) && p.y < 3) { const x = p.x - s.a.x, z = p.z - s.a.z, across = x * s.d.z - z * s.d.x, sd = across >= 0 ? 1 : -1; return { x: s.d.z * sd, y: 0, z: -s.d.x * sd, power: 1 }; } }
    if (m.slip && !m.slip.done && m.slip.how === 'water') { const s = m.slip, dx = p.x - s.c.x, dz = p.z - s.c.z, D = Math.hypot(dx, dz) || 1; if (D < s.r + 8 && p.y < 3) return { x: dx / D, y: 0, z: dz / D, power: 1 }; }
    for (const q of g.puddles) { const dx = p.x - q.x, dz = p.z - q.z, D = Math.hypot(dx, dz) || 1; if (q.hot && D < 66 && p.y < 3) return { x: dx / D, y: 0, z: dz / D, power: 1 }; }
    // 白霧：跑出去
    if (g.inFog && g.clouds.length) { let c = g.clouds[0]; for (const q of g.clouds) if (Math.hypot(q.x - p.x, q.z - p.z) < Math.hypot(c.x - p.x, c.z - p.z)) c = q; const dx = p.x - c.x, dz = p.z - c.z, D = Math.hypot(dx, dz); this.fogT = (this.fogT || 0) + dt; if (this.fogT > this.o.react + 0.3) { if (r.mode === 'climb') return { x: 0, y: -1, z: 0, power: 1 }; return D > 3 ? { x: dx / D, y: 0, z: dz / D, power: 1 } : { x: 0, y: 0, z: 1, power: 1 }; } } else this.fogT = 0;
    // 拖鞋的圓圈：往外跑
    if (m.slip && !m.slip.done && (m.slip.how === 'slap' || m.slip.how === 'throw')) { const s = m.slip, dx = p.x - s.c.x, dy = p.y - s.c.y, dz = p.z - s.c.z, D = Math.hypot(dx, dy, dz); if (D < 17) { if (this.flee !== s) { this.flee = s; this.slow = Math.min(0.8, -Math.log(Math.random() + 1e-9) * this.o.react * 0.32); if (Math.random() < this.o.panic) this.slow += 0.25; const a = D > 2.5 ? Math.atan2(dx, dz) : r.yaw + (Math.random() - 0.5); this.fdir = { x: Math.sin(a), y: r.mode === 'climb' ? (dy >= 0 ? 1 : -1) : 0, z: Math.cos(a), power: 1 }; } this.slow -= dt; return this.slow > 0 ? (this.lastCmd || stop) : this.fdir; } }
    // 菜被白霧蓋住：在霧外面等它散（粗心的人直接衝進去）
    if (!d.got && !g.inFog) for (const c of g.clouds) if (c.t < c.life - 0.8 && Math.hypot(c.x - d.x, c.y - d.y, c.z - d.z) < C.spray.r && Math.hypot(c.x - p.x, (c.y - p.y) * 0.8, c.z - p.z) < C.spray.r + 20) { if (this.fogC !== c) { this.fogC = c; this.fogWait = Math.random() < this.o.care; } if (this.fogWait) return stop; }
    // 阿嬤走過來噴蒼蠅：在菜旁邊就先離開，不然就不要動
    if ((m.s === 'puffgo' || m.s === 'puff') && !d.got) { if (this.seenState !== m.s) { this.seenState = m.s; this.willStop = Math.random() < this.o.care; } if (this.willStop) { const D = Math.hypot(d.x - p.x, d.y - p.y, d.z - p.z); if (D < 75) { if (r.mode === 'climb') return { x: 0, y: -1, z: 0, power: 1 }; const o = this.goal(g).out; return { x: o[0], y: 0, z: o[1], power: 1 }; } if (!tucked(p.x, p.z, p.y)) return stop; } }
    const danger = ['chase', 'slap', 'throw', 'alarm', 'fetch', 'search', 'peek', 'scream', 'spray', 'sweep', 'pour', 'pan'].includes(m.s), eyes = ['cue', 'glance', 'hear', 'wake'].includes(m.s);
    if (r.mode === 'fly' || r.mode === 'air' || r.mode === 'hop') { const o = this.goal(g).out; return d.got ? { x: o[0], y: 0, z: o[1], power: 1 } : { x: r.f.x, y: 0, z: r.f.z, power: 1 }; }
    if (eyes) { if (this.seenState !== m.s) { this.seenState = m.s; this.willStop = Math.random() < this.o.care; } if (this.willStop && !tucked(p.x, p.z, p.y)) return stop; } else this.seenState = m.s;
    if (danger && !d.got && p.y < 5) {   // 被追又還沒拿到菜：躲進縫裡等她走
      if (tucked(p.x, p.z, p.y) && (inHome(p.x, p.z, p.y, -6) || p.z < -199)) return stop; const homeD = Math.hypot(p.x + 162, p.z + 195), toe = Math.abs(p.z + 206); return p.x > -108 && toe < homeD ? this.walkTo(g, Math.max(-100, Math.min(200, p.x)), -208.5) : this.walkTo(g, -162, -200);
    }
    if (Math.random() < this.o.goof * dt) this.wander = 0.5 + Math.random(); if (this.wander > 0) { this.wander -= dt; if (r.mode === 'walk') return { x: Math.sin(this.wander * 9), y: 0, z: Math.cos(this.wander * 7), power: 1 }; }
    if (r.mode === 'climb' && p.y < 3 && (d.key === 'move' || d.key === 'cookie')) return { x: r.n.x, y: -1, z: r.n.z, power: 1 };   // 不小心貼到甕上：下來
    if (d.got && d.key === 'move') return this.walkTo(g, d.foot[0], d.foot[1]);
    if (d.got) { const o = this.goal(g).out; if (p.y > 30) return r.mode === 'climb' ? { x: 0, y: -1, z: 0, power: 1 } : { x: o[0], y: 0, z: o[1], power: 1 }; if (r.mode === 'climb') return { x: 0, y: -1, z: 0, power: 1 }; return this.walkTo(g, -162, -200); }
    const q = this.goal(g); if (q.floor) return this.walkTo(g, d.x, d.z);
    if (r.mode === 'climb') { if (r.wall?.wall) return { x: r.n.x, y: -1, z: r.n.z, power: 1 }; return { x: 0, y: 1, z: 0, power: 1 }; }
    if (p.y > d.y - 1) { const dx = d.x - p.x, dz = d.z - p.z, l = Math.hypot(dx, dz) || 1; return { x: dx / l, y: 0, z: dz / l, power: l < 12 ? 0.5 : 1 }; }
    if (p.y > 4) { return { x: r.f.x, y: 0, z: r.f.z, power: 1 }; }
    if (g.hunger < 0.45) { let best = null, bd = 90; for (const f of g.foods) if (f.y < 1) { const e = Math.hypot(f.x - p.x, f.z - p.z); if (e < bd) { bd = e; best = f; } } if (best) return this.walkTo(g, best.x, best.z); }
    const e = Math.hypot(p.x - q.at[0], p.z - q.at[1]); if (e < 6 || this.near) { this.near = e < 14; const c = { x: q.face[0], y: 0, z: q.face[1], power: 1 }; if (q.jump && r.canGrab()) c.fly = Math.random() < 0.2; return c; }
    return this.walkTo(g, q.at[0], q.at[1]);
  }
}
// 玩一局。cont：死掉以後最多接著寫幾次
export function play(o, g = new Game(), maxT = 1500, cont = 0) {
  const bot = new Bot(o), think = bot.think.bind(bot); bot.think = q => (bot.lastCmd = think(q)); g.start(); let t = 0, used = 0; const log = { days: [], died: [], use: Array.from({ length: 9 }, () => ({})) }, note = (k) => { const u = log.use[g.day]; u[k] = (u[k] || 0) + 1; };
  while (t < maxT) {
    g.step(dt, bot.think(g)); t += dt; for (const e of g.events) { if (e.type === 'g:aim') note(e.slip.how || 'slap'); else if (['cloud', 'stuck', 'swept', 'panOut', 'shell', 'fig', 'fogIn', 'g:scream', 'g:notice'].includes(e.type)) note(e.type.replace('g:', '')); } g.events.length = 0;
    if (g.phase === 'home') { log.days.push(g.time); const c = g.offer(); if (c.length) g.take(c[Math.floor(Math.random() * c.length)].id); g.next(); bot.reset(); }
    if (g.phase === 'done') break;
    if (g.phase === 'dead') { log.died.push([g.day, g.result.end.id]); if (used < cont && g.result.canGo) { used++; g.again(); bot.reset(); } else break; }
  }
  return { t, day: g.day, phase: g.phase, end: g.result?.end.id || 'timeout', score: g.result?.score.n, stats: g.stats, days: log.days, died: log.died, use: log.use, used, chars: g.essay.chars, text: g.essay.text, g };
}
if (typeof process !== 'undefined' && process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  const N = +process.argv[2] || 200, cont = +(process.argv[3] ?? 0), only = process.argv[4], sets = [{ react: 0.55, care: 0.4, goof: 0.6, panic: 0.3, greed: 0.6, taps: 3 }, { react: 0.4, care: 0.75, goof: 0.25, panic: 0.15, greed: 0.3, taps: 4.5 }, { react: 0.28, care: 0.95, goof: 0.05, panic: 0.05, greed: 0.05, taps: 6 }];
  for (const [i, o] of sets.entries()) {
    if (only !== undefined && +only !== i) continue;
    const A = Array.from({ length: N }, () => play(o, new Game(), 1500, cont)), pc = n => (n / N * 100).toFixed(0).padStart(3) + '%', med = a => a.length ? a.slice().sort((x, y) => x - y)[a.length >> 1].toFixed(0) : '-', ends = {}, where = Array(9).fill(0); for (const a of A) for (const [dy, id] of a.died) { ends[id] = (ends[id] || 0) + 1; where[dy]++; }
    const pass = k => A.filter(a => a.days.length > k || a.phase === 'done').length;
    console.log(`${['新手', '普通', '熟手'][i]}（可接著寫 ${cont} 次）過關：${Array.from({ length: 9 }, (_, k) => `${k + 1}天${pc(pass(k))}`).join(' ')}`);
    console.log(`   全破 ${pc(A.filter(a => a.phase === 'done').length)}｜全破花 ${med(A.filter(a => a.phase === 'done').map(a => a.t))} 秒｜一局中位 ${med(A.map(a => a.t))} 秒｜每天秒數 ${Array.from({ length: 9 }, (_, k) => med(A.filter(a => a.days[k]).map(a => a.days[k]))).join(' ')}｜分數 ${med(A.filter(a => a.score).map(a => a.score))}｜字數 ${med(A.map(a => a.chars))}｜卡住 ${A.filter(a => a.end === 'timeout').length}`);
    console.log('   死在哪一天', where.join(' '), '怎麼死', JSON.stringify(Object.fromEntries(Object.entries(ends).sort((a, b) => b[1] - a[1]))));
    { const by = Array.from({ length: 9 }, () => ({})); for (const a of A) for (const [dy, id] of a.died) by[dy][id] = (by[dy][id] || 0) + 1; console.log('   每天怎麼死 ' + by.map((o, d) => Object.keys(o).length ? `${d + 1}:` + Object.entries(o).map(([k, v]) => k + v).join(',') : '').filter(Boolean).join('　')); }
    for (let d = 0; d < 9; d++) { const who = A.filter(a => a.day >= d), u = {}; for (const a of who) for (const k in a.use[d]) u[k] = (u[k] || 0) + a.use[d][k]; if (who.length) console.log(`   第${d + 1}天（${who.length} 局）每局平均：` + Object.entries(u).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / who.length).toFixed(1)}`).join('　')); }
  }
  if (only === undefined) { const a = play(sets[2], new Game(), 1500, 9); console.log('\n（熟手的一篇，' + a.chars + ' 字，' + (a.phase === 'done' ? '全破' : '沒寫完') + '）\n' + a.text.map(p => '　　' + p).join('\n')); }
}
