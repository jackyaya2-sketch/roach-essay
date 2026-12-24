// 畫面上的東西：稿紙條（正在寫的作文）、鉛筆、心情標點、要去哪裡、飛的按鈕
import { clamp } from './core.js';
import { CONFIG as C } from './config.js';
import { HOME, ROOM, NOOK, bugNav } from './map.js';
import { inLane } from './gran.js';
import { CARD } from './powers.js';
// 站在圈圈裡，往哪個方向最快出去。回傳要轉多少：正的往左、負的往右、0＝直直衝就好（前面沒被擋住，也沒有慢很多）
export function way(p, c, yaw, last, R0 = C.slipper.ring) {
  const R = R0 + 0.5, nav = p.y < 3 ? bugNav() : null, ox = p.x - c.x, oz = p.z - c.z, s0 = nav && !nav.ok(p.x, p.z) ? 7 : 3; let best = 9, turn = 0, front = 9;   // s0：已經貼著牆的話，自己腳下那一格不算擋住
  for (let i = 0; i < 24; i++) { const e = (i - 12) / 12 * Math.PI, a = yaw + e, dx = Math.sin(a), dz = Math.cos(a), b = ox * dx + oz * dz, t = Math.sqrt(Math.max(0, b * b - ox * ox - oz * oz + R * R)) - b; let ok = true; for (let s = s0; nav && ok && s < Math.max(t + 3, s0 + 1); s += 3) { const x = p.x + dx * s, z = p.z + dz * s; ok = x > ROOM.x0 + 1.5 && x < ROOM.x1 - 1.5 && z > ROOM.z0 + 1.5 && z < ROOM.z1 - 1.5 && nav.ok(x, z); } const cost = t / C.roach.run + Math.abs(e) * 0.1 - (last && e * last > 0 ? 0.06 : 0); if (!ok) continue; if (Math.abs(e) < 0.6) front = Math.min(front, cost); if (cost < best) { best = cost; turn = e; } } return front < best + (last ? 0.08 : 0.14) ? 0 : turn;
}
const $ = s => document.querySelector(s), E = C.essay;
export class Hud {
  constructor(onChar) {
    this.onChar = onChar; this.row = $('#row'); this.row.innerHTML = '<i></i>'.repeat(E.strip); this.cells = [...this.row.children]; this.mood = $('#mood'); this.goal = $('#goal'); this.arrow = $('#goal b'); this.goalT = $('#goal span'); this.talk = $('#talk'); this.fly = $('#fly'); this.flyT = $('#fly span'); this.flyR = $('#fly circle'); this.pen = $('#pen'); this.tag = $('#tag'); this.edge = $('#edge'); this.dodge = $('#dodge'); this.cardsEl = $('#cards'); this.breath = $('#breath'); this.held = $('#held'); this.heldT = $('#held b'); this.heldN = $('#held span'); this.fogEl = $('#fog'); this.chips = {}; this.cur = null; this.t = 0; this.shown = 0; this.said = 0; this.goalKey = ''; this.last = {};
  }
  reset() { this.cur = null; this.shown = 0; for (const c of this.cells) { c.textContent = ''; c.className = ''; } this.talk.classList.remove('on'); this.mood.classList.remove('on'); }
  day(cfg) { this.cfg = cfg; this.tag.textContent = `${cfg.date}　${cfg.name}`; this.tag.classList.remove('hot'); }
  // 手上的修辭卡：一張一個小紅圈，用出來的時候跳一下；一天只能用一次的，用過會變淡
  cards(list) { this.cardsEl.innerHTML = ''; this.chips = {}; for (const id of list) { const b = document.createElement('i'); b.textContent = CARD[id].name; this.cardsEl.append(b); this.chips[id] = b; } }
  fig(id) { const b = this.chips[id]; if (!b) return; b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); }
  // 稿紙條：把 essay.queue 一句一句寫出來；危險的句子馬上蓋掉
  write(q, dt) {
    const c = this.cur; if (q.length && (!c || q[0].urgent && !c.urgent || this.shown >= c.len && this.t > (q[0].urgent ? 0.25 : Math.max(E.hold, c.hold)))) { const n = q.shift(); n.chars = [...n.text]; n.len = n.chars.length; this.cur = n; this.shown = 0; this.t = 0; this.acc = 0; this.row.classList.toggle('red', !!n.red); this.cells.forEach((e, i) => { e.textContent = ''; e.className = i < n.len ? '' : ''; }); }
    const k = this.cur; if (!k) return; if (this.shown < k.len) { this.acc += dt * E.speed * (k.urgent ? 2.2 : 1); while (this.acc >= 1 && this.shown < k.len) { this.acc--; const ch = k.chars[this.shown], e = this.cells[this.shown++]; e.textContent = ch; e.className = /[，。！？、]/.test(ch) ? 'p' : ''; this.onChar?.(k.red); } this.t = 0; } else this.t += dt;
  }
  say(text) { this.talk.textContent = text; this.talk.classList.add('on'); this.said = 1.5; }
  set(el, k, v) { if (this.last[k] !== v) { this.last[k] = v; el(v); } }
  // 把世界裡的一點放到畫面上；看不到就貼在邊邊
  place(el, p, view, pad, top, bottom) { const w = view.w, h = view.h; let { x, y } = p, off = p.behind || x < pad || x > w - pad || y < top || y > h - bottom; if (off) { const cx = w / 2, cy = h * 0.45; let dx = x - cx, dy = y - cy; if (p.behind) dy = Math.abs(dy) + h * 0.2; const s = Math.min(dx > 0 ? (w - pad - cx) / dx : dx < 0 ? (pad - cx) / dx : 1e9, dy > 0 ? (h - bottom - cy) / dy : dy < 0 ? (top - cy) / dy : 1e9); x = cx + dx * s; y = cy + dy * s; this.ang = Math.atan2(dy, dx); } 
    const low = h < 480, gap = h < 620 ? 84 : 118; let side = false;   // low：手機橫拿，上下空間少
    if (off && this.ry && Math.abs(x - this.rx) < 88 && y > this.ry - 60 && y < this.ry + gap) y = Math.min(h - 36, this.ry + gap);   // 不要蓋住蟑螂
    if (el === this.mood) { this.mx = x; this.my = y; } else if (el === this.goal && this.mood.classList.contains('on') && Math.abs(x - this.mx) < ((side = low || h < 620 && this.my > h * 0.5) ? this.goalW + 66 : 84) && Math.abs(y - 18 - this.my) < 60) { if (side) x = this.mx + (this.mx < 170 || x >= this.mx && this.mx < w - 170 ? 1 : -1) * (this.goalW + 66); else y = this.my > h * 0.5 ? this.my - 44 : this.my + 78; }   // 兩個牌子不要疊在一起：平常上下排，空間矮就左右排
    const q = this.big; if (el === this.goal && q && x - this.goalW < q.right && x + this.goalW > q.left && y - 35 < q.bottom && y - 9 > q.top) y = q.bottom + 40;   // 也不要疊在大字上
    el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; return off; }
  update(game, view, dt, playing) {
    this.write(game.essay.queue, dt); const r = game.roach, g = game.gran, L = C.hunger, f = clamp(game.hunger, 0, 1), sec = game.hunger * L.full;
    this.set(v => { const len = 14 + v; this.pen.innerHTML = `<rect x="1" y="5" width="14" height="16" rx="4" fill="#ee8c95"/><rect x="14" y="5" width="9" height="16" fill="#c3c9cf"/><rect x="23" y="5" width="${len}" height="16" fill="#f7b92b"/><rect x="23" y="10" width="${len}" height="5" fill="#e39c14"/><path d="M${23 + len} 5l18 8-18 8z" fill="#f0d3a2"/><path d="M${34.5 + len} 10.1l6.5 2.9-6.5 2.9z" fill="#2a2a2e"/>`; }, 'pen', Math.round(f * 110)); this.set(v => this.pen.classList.toggle('low', v), 'low', sec < L.low);
    // 飛／爬
    const grab = playing && r.mode === 'walk' ? r.canGrab() : null, cool = r.mode === 'fly' ? 1 - r.flyT / C.roach.fly : 1 - r.cool / C.roach.flyCool; this.set(v => { this.flyT.textContent = v; this.fly.classList.toggle('grab', v === '爬'); }, 'fly', grab ? '爬' : '飛'); this.set(v => { this.flyR.style.strokeDashoffset = 264 * (1 - v / 60); this.fly.classList.toggle('wait', v < 60 && r.mode !== 'fly' && !grab); }, 'cool', Math.round(clamp(grab || r.held ? 1 : cool, 0, 1) * 60)); if (this.last.gw !== !!grab) { this.last.gw = !!grab; this.fly.classList.toggle('wait', cool < 1 && r.mode !== 'fly' && !grab && !r.held); }
    { const q = view.project(r.p.x * 0.01, r.p.y * 0.01 + 0.01, r.p.z * 0.01); this.rx = q.behind || view.cam.inside ? 0 : q.x; this.ry = q.behind || view.cam.inside ? 0 : q.y; }
    // 阿嬤的心情：標點符號
    const m = g.mark, on = playing, low = view.h < 480;   // low：手機橫拿，上下空間少
     this.mood.classList.toggle('on', on); if (on) { this.set(v => { this.mood.firstElementChild.textContent = v; this.mood.dataset.k = v; this.mood.classList.remove('pop'); void this.mood.offsetWidth; this.mood.classList.add('pop'); }, 'mark', m); const h = view.gran.headPos(view.v2 ||= view.v.clone()), far = Math.max(0.2, h.distanceTo(view.cam.c.position)), q = view.project(h.x, h.y, h.z); if (!q.behind) q.y -= 0.34 / far * view.h / 2 / Math.tan(view.cam.c.fov * Math.PI / 360); const off = this.place(this.mood, q, view, 56, low ? 108 : 122, low ? 160 : 210); this.mood.classList.toggle('off', off); if (off) this.mood.style.setProperty('--a', this.ang + 'rad'); }
    if (this.said > 0 && (this.said -= dt) <= 0) this.talk.classList.remove('on'); if (this.said > 0 && this.mx) { const x = clamp(this.mx, 92, view.w - 92), y = this.my > 172 ? this.my - 48 : this.my + 48; this.talk.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; }
    // 要去哪裡
    const d = game.dish; if (d && playing) { const to = !d.got ? { x: d.x, y: d.y + 7, z: d.z, t: d.name } : d.key === 'move' ? { x: (NOOK.x0 + NOOK.x1) / 2, y: 3, z: 84, t: '米甕後面' } : { x: HOME.door[0], y: 3, z: HOME.door[1] + 4, t: '回家' }, far = Math.hypot(to.x - r.p.x, to.y - r.p.y, to.z - r.p.z); this.set(v => { this.goalT.textContent = v; this.goalW = v.length * 7 + 9; }, 'goal', to.t); const show = far > 24 && !this.near && !r.held; this.goal.classList.toggle('on', show); if (show) { const off = this.place(this.goal, view.project(to.x * 0.01, to.y * 0.01, to.z * 0.01), view, 44 + this.goalW, low ? 122 : 136, low ? 164 : 214); this.goal.classList.toggle('off', off); if (off) { const c = Math.cos(this.ang), n = Math.sin(this.ang), k = Math.min((this.goalW + 5) / Math.max(1e-3, Math.abs(c)), 18 / Math.max(1e-3, Math.abs(n))); this.arrow.style.transform = `translate(${(c * k).toFixed(1)}px, ${(n * k - 22).toFixed(1)}px) rotate(${this.ang.toFixed(3)}rad)`; } else this.arrow.style.transform = ''; } } else this.goal.classList.remove('on');
    // 危險罩在頭上：畫面邊緣變紅
    const sl = g.slip && !g.slip.done ? g.slip : null, s = sl ? sl.t / sl.warn : 0, lane = sl && sl.how === 'sweep', R = sl ? sl.r || C.slipper.ring : 0, floor = r.p.y < 6 && (r.mode === 'walk' || r.mode === 'air'), inside = sl && (lane ? inLane(sl, r.p) && floor : Math.hypot(sl.c.x - r.p.x, sl.c.y - r.p.y, sl.c.z - r.p.z) < R), near = this.near = !!sl && (lane ? inLane(sl, r.p, 28) : Math.hypot(sl.c.x - r.p.x, sl.c.y - r.p.y, sl.c.z - r.p.z) < R + 28); this.edge.style.opacity = near ? (0.25 + s * 0.75).toFixed(2) : g.wild && playing ? 0.18 : 0;
    // 前面不是最快的出路：告訴他往左還是往右
    let e = 0; if (sl && playing && inside && floor) { const yaw = view.cam.yaw + view.cam.turn; if (lane) { const x = r.p.x - sl.a.x, z = r.p.z - sl.a.z, sd = x * sl.d.z - z * sl.d.x >= 0 ? 1 : -1, wx = sl.d.z * sd, wz = -sl.d.x * sd, right = wx * -Math.cos(yaw) + wz * Math.sin(yaw), ahead = wx * Math.sin(yaw) + wz * Math.cos(yaw); e = ahead > 0.82 ? 0 : right > 0 ? -1 : 1; } else if (sl.n.y > 0.5) e = way(r.p, sl.c, yaw, this.last.way, R); } this.last.way = e = Math.sign(e); this.set(v => { this.dodge.className = v; }, 'dodge', e ? e > 0 ? 'l' : 'r' : '');
    // 第二階段：倒數、憋氣、被黏住、畚箕、用過的卡
    const cfg = game.cfg; if (cfg.timer) this.set(v => { this.tag.textContent = v < 0 ? `${cfg.date}　${cfg.name}` : `離開飯還有 ${v} 秒`; this.tag.classList.toggle('hot', v >= 0 && v <= 30); }, 'left', d.got ? -1 : Math.max(0, Math.ceil(game.left)));
    this.set(v => { this.breath.classList.toggle('on', v < 40); this.breath.style.setProperty('--k', (v / 40).toFixed(3)); }, 'breath', playing ? Math.round(clamp(game.breath, 0, 1) * 40) : 40); this.set(v => { this.fogEl.style.opacity = v / 20; }, 'fog', playing && game.inFog ? Math.round(clamp(0.3 + (1 - game.breath) * 0.55, 0, 0.85) * 20) : playing ? Math.round((game.fogNear || 0) * 0.24 * 20) : 0);
    const held = playing ? r.held || '' : ''; this.set(v => { this.held.className = v; this.fly.classList.toggle('now', !!v); this.heldT.textContent = v === 'trap' ? '黏住了！連點「飛」' : v === 'pan' ? '快按「飛」逃出畚箕！' : ''; }, 'held', held);
    if (held === 'trap' && game.trap) this.set(v => { this.heldN.textContent = '●'.repeat(v) + '○'.repeat(Math.max(0, C.trap.kicks - v)); }, 'kicks', Math.min(C.trap.kicks, game.trap.kicks)); else if (held === 'pan' && game.pan) this.set(v => { this.heldN.textContent = '▮'.repeat(v); }, 'pan', Math.max(0, Math.ceil((1 - game.pan.t / C.broom.pan) * 8))); else if (this.last.kicks !== -1) { this.last.kicks = this.last.pan = -1; this.heldN.textContent = ''; }
    this.set(v => { for (const id of ['shell', 'like', 'wave']) this.chips[id]?.classList.toggle('used', v.includes(id)); }, 'used', (game.once.shell ? 'shell ' : '') + (g.once.like ? 'like ' : '') + (g.once.wave ? 'wave' : ''));
  }
}
