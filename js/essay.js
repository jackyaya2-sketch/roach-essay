// 作文系統：你做一件事 → 短句馬上寫在稿紙條上、長句收進今天這一段。同一篇不重複，最近五篇寫過的先避開。
import { CONFIG as C } from './config.js';
import { LINES, RED } from './lines.js';
const E = C.essay, pick = a => a[Math.floor(Math.random() * a.length)];
const FREE = /^(day|goal|home|cue)|^(wake|carry|empty|tired|powder|melon|sausageBig|missing|ball|move|cake|cookie|pork|fish|soon)$/;   // 每篇都會出現的句子，不算重複

export class Essay {
  constructor(recent = []) { this.recent = recent; this.begin(); }
  begin() { this.paras = []; this.used = new Set(); this.count = {}; this.today = {}; this.queue = []; this.end = null; this.figN = {}; }
  day(i) { this.today = {}; this.paras.length = i; this.paras.push([]); this.write('day' + i, { must: true }); this.write('goal' + i, { hold: 2.6 }); }
  // key：發生什麼事。urgent：危險，馬上蓋掉現在的字；must：一定寫進作文
  write(key, { urgent = false, must = false, hold = 0 } = {}) {
    const all = LINES[key]; if (!all) return null;
    const n = this.count[key] = (this.count[key] || 0) + 1, t = this.today[key] = (this.today[key] || 0) + 1, old = new Set(this.recent.flat());
    const nth = all.filter(l => l[2] === n), free = all.filter(l => !l[2]), fresh = free.filter(l => !this.used.has(l[0])), best = fresh.filter(l => !old.has(l[0]));
    const line = pick(nth.length ? nth : best.length ? best : fresh.length ? fresh : free.length ? free : all); this.used.add(line[0]);
    const para = this.paras[this.paras.length - 1];
    if (line[1] && para && (must || (t <= 2 && para.length < E.perDay)) && !this.paras.some(q => q.some(p => p.text === line[1]))) para.push({ text: line[1], key });
    this.push(line[0], { urgent, hold }); return line;
  }
  // 修辭用出來了：例句寫進作文，老師用紅筆圈起來
  figure(card) { const all = [[card.short, card.line], ...(card.more || [])], n = this.figN[card.id] = (this.figN[card.id] || 0) + 1, [short, line] = all[(n - 1) % all.length], para = this.paras[this.paras.length - 1]; if (para && !this.paras.some(q => q.some(p => p.text === line))) para.push({ text: line, key: card.id, fig: card.name }); this.push(short, { urgent: true, hold: 1.1 }); this.push(pick(RED.fig), { red: true }); }
  red(kind) { this.push(pick(RED[kind]), { red: true }); }
  push(text, { urgent = false, red = false, hold = 0 } = {}) { if (urgent) this.queue = this.queue.filter(q => q.urgent && q.text !== text); else if (this.queue.length >= 2) this.queue.splice(0, this.queue.length - 1); this.queue.push({ text, urgent, red, hold }); }
  finish(text) { this.end = text; this.recent.push([...this.used].filter(s => !Object.entries(LINES).some(([k, a]) => FREE.test(k) && a.some(l => l[0] === s)))); while (this.recent.length > E.noRepeat) this.recent.shift(); }
  // 整篇：每段一個字串
  get text() { const p = this.paras.map(q => q.map(l => l.text).join('')).filter(Boolean); if (this.end) p.push(this.end); return p; }
  // 整篇，分開每一句：[{ text, fig（修辭的名字）, end（最後一句）}]，一段一個陣列。畫稿紙用
  get parts() { const p = this.paras.map(q => q.map(l => ({ text: l.text, fig: l.fig || '' }))).filter(q => q.length); if (this.end) p.push([{ text: this.end, end: true }]); return p; }
  get chars() { return this.text.join('').length; }
  // 存檔：只存寫到昨天為止的
  save(days) { return { paras: this.paras.slice(0, days), used: [...this.used], count: this.count, figN: this.figN }; }
  load(s) { this.begin(); this.paras = (s.paras || []).map(q => q.map(l => ({ ...l }))); this.used = new Set(s.used || []); this.count = { ...(s.count || {}) }; this.figN = { ...(s.figN || {}) }; }
}
