// 暫用的聲音：全部用 Web Audio 現場合成，沒有音檔。家事的聲音會告訴你阿嬤有沒有在忙；停了就要小心。
import { clamp } from './core.js';
let A = null, out, mute = false, noiseBuf, loops = {}, last = {};
const VOL = 1.5, now = () => A.currentTime;
export function unlock() {
  if (!A) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; A = new AC(); const c = A.createDynamicsCompressor(); c.threshold.value = -18; c.knee.value = 10; c.ratio.value = 9; c.attack.value = 0.002; c.release.value = 0.14; out = A.createGain(); out.gain.value = mute ? 0 : VOL; out.connect(c); c.connect(A.destination); noiseBuf = A.createBuffer(1, A.sampleRate * 1.5, A.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  if (A.state !== 'running') A.resume().catch(() => {});
}
export const setMute = m => { mute = m; if (A) out.gain.setTargetAtTime(m ? 0 : VOL, now(), 0.03); };
export const pause = p => { if (A) (p ? A.suspend() : A.resume()).catch(() => {}); };
function env(g, t, a, v, d) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
function tone(f, d, v = 0.2, { type = 'sine', to = f, at = 0, a = 0.004, dest = out, q = 0 } = {}) { const t = now() + at, o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d); env(g, t, a, v, d); o.connect(g); if (q) { const b = A.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = q; g.connect(b); b.connect(dest); } else g.connect(dest); o.start(t); o.stop(t + a + d + 0.05); }
function noise(d, v = 0.2, { f = 1200, to = f, q = 0.8, type = 'bandpass', at = 0, a = 0.003, dest = out } = {}) { const t = now() + at, s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(); s.buffer = noiseBuf; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); if (to !== f) b.frequency.exponentialRampToValueAtTime(to, t + d); b.Q.value = q; env(g, t, a, v, d); s.connect(b); b.connect(g); g.connect(dest); s.start(t, Math.random()); s.stop(t + a + d + 0.05); }
const every = (k, s) => { const t = now(); if (last[k] && t - last[k] < s) return false; last[k] = t; return true; };
// 一次性的聲音；d＝離你多遠（公分）
const near = d => clamp(1.25 - d / 330, 0.12, 1);
export const FX = {
  eat: () => { for (let i = 0; i < 3; i++) noise(0.045, 0.22, { f: 2600 - i * 300, q: 1.6, at: i * 0.07 }); tone(520, 0.09, 0.1, { to: 780, type: 'triangle', at: 0.05 }); },
  tick: () => { if (every('tick', 0.05)) noise(0.012, 0.035, { f: 4200 + Math.random() * 1600, q: 3 }); },
  step: d => { const k = near(d); noise(0.07, 0.2 * k, { f: 320, q: 0.9 }); noise(0.05, 0.1 * k, { f: 1500, q: 0.7, at: 0.05 }); },
  stomp: d => { const k = near(d); tone(95, 0.13, 0.42 * k, { to: 48 }); noise(0.06, 0.24 * k, { f: 700, q: 0.7 }); },
  slap: () => { noise(0.16, 0.95, { f: 1500, to: 500, q: 0.45 }); tone(150, 0.2, 0.6, { to: 46 }); noise(0.035, 0.7, { f: 4200, q: 0.5 }); },
  whoosh: () => noise(0.2, 0.3, { f: 500, to: 2300, q: 1.2, a: 0.08 }),
  near: () => { tone(880, 0.1, 0.13, { type: 'triangle' }); tone(1320, 0.18, 0.13, { type: 'triangle', at: 0.08 }); },
  hop: () => tone(300, 0.11, 0.14, { to: 620, type: 'triangle' }), land: () => { noise(0.05, 0.12, { f: 900, q: 1 }); tone(190, 0.07, 0.12, { to: 110 }); }, cling: () => noise(0.04, 0.16, { f: 2000, q: 2 }),
  notice: () => { tone(440, 0.09, 0.15, { type: 'square', q: 1500 }); tone(660, 0.2, 0.14, { type: 'square', at: 0.09, to: 720, q: 1700 }); },
  alarm: () => { for (let i = 0; i < 2; i++) tone(740 + i * 250, 0.16, 0.2, { type: 'sawtooth', at: i * 0.1, q: 2200 }); voice(300, 420, 0.42, 0.3); },
  scream: () => { voice(620, 1020, 1.25, 0.5, 9); voice(930, 1500, 1.1, 0.16, 11); }, rage: () => voice(210, 150, 0.7, 0.34, 6), mumble: () => { for (let i = 0; i < 4; i++) voice(210 + Math.random() * 70, 190, 0.11, 0.12, 0, i * 0.15); }, huh: () => voice(240, 390, 0.26, 0.17),
  cue: () => { }, gone: () => tone(300, 0.3, 0.1, { to: 180, type: 'triangle' }), tired: () => { tone(240, 0.08, 0.1, { type: 'triangle' }); tone(190, 0.12, 0.1, { type: 'triangle', at: 0.09 }); },
  dish: () => { [523, 659, 784].forEach((f, i) => tone(f, 0.16, 0.16, { type: 'triangle', at: i * 0.07 })); }, home: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i === 4 ? 0.6 : 0.2, 0.16, { type: 'triangle', at: i * 0.1 })); },
  pencil: () => { if (every('pen', 0.05)) noise(0.032, 0.045, { f: 3300 + Math.random() * 900, q: 1.4 }); }, red: () => noise(0.12, 0.09, { f: 1800, to: 900, q: 1.5 }), stamp: () => { tone(120, 0.14, 0.5, { to: 60 }); noise(0.05, 0.3, { f: 900, q: 0.7 }); }, paper: () => noise(0.25, 0.12, { f: 2600, to: 1200, q: 0.5, a: 0.05 }), dead: () => { tone(330, 0.35, 0.14, { to: 110, type: 'triangle', at: 0.25 }); }, button: () => tone(660, 0.05, 0.08, { type: 'triangle' }), low: () => { tone(392, 0.12, 0.12, { type: 'triangle' }); tone(330, 0.2, 0.12, { type: 'triangle', at: 0.14 }); },
  // 第二階段：修辭卡、殺蟲劑、蟑螂屋、掃把、滾水、除夕
  card: () => { tone(523, 0.08, 0.14, { type: 'triangle' }); tone(784, 0.18, 0.14, { type: 'triangle', at: 0.07 }); noise(0.1, 0.08, { f: 2600, to: 1400, q: 0.6 }); }, fig: () => { tone(988, 0.07, 0.12, { type: 'triangle' }); tone(1319, 0.22, 0.12, { type: 'triangle', at: 0.07 }); },
  shake: () => { for (let i = 0; i < 7; i++) { noise(0.03, 0.22, { f: 3200, q: 3, at: i * 0.12 }); tone(1400, 0.02, 0.08, { type: 'square', at: i * 0.12 + 0.02, q: 3000 }); } },   // 搖罐子：喀啦喀啦
  spray: () => noise(0.75, 0.36, { f: 5200, to: 3600, q: 0.5, type: 'highpass', a: 0.03 }), cough: () => { noise(0.07, 0.2, { f: 700, q: 1.2 }); noise(0.09, 0.18, { f: 600, q: 1.2, at: 0.14 }); },
  stuck: () => { noise(0.14, 0.42, { f: 380, to: 160, q: 1.6 }); tone(140, 0.16, 0.3, { to: 70 }); }, kick: () => noise(0.05, 0.24, { f: 900 + Math.random() * 500, to: 2200, q: 2.2 }), pop: () => { tone(260, 0.09, 0.3, { to: 880 }); noise(0.04, 0.2, { f: 2400, q: 1 }); },
  shell: () => { noise(0.1, 0.3, { f: 1800, to: 3600, q: 1.2 }); tone(660, 0.1, 0.14, { type: 'triangle', at: 0.05 }); tone(990, 0.2, 0.14, { type: 'triangle', at: 0.12 }); },
  raise: d => noise(0.3, 0.16 * near(d ?? 0), { f: 600, to: 1500, q: 1, a: 0.1 }), sweep: d => { const k = near(d ?? 0); noise(0.36, 0.62 * k, { f: 2400, to: 700, q: 0.5, a: 0.02 }); noise(0.2, 0.3 * k, { f: 5000, to: 2500, q: 0.7, at: 0.03 }); },   // 唰
  pan: () => { tone(420, 0.06, 0.3, { type: 'square', q: 1800 }); noise(0.1, 0.4, { f: 1300, q: 1.4 }); tone(300, 0.1, 0.2, { type: 'square', at: 0.09, q: 1500 }); },
  kettle: () => { tone(1700, 0.5, 0.07, { to: 2300, a: 0.1 }); noise(0.5, 0.08, { f: 4200, q: 2, a: 0.1 }); }, splash: d => { const k = near(d ?? 0); noise(0.5, 0.62 * k, { f: 900, to: 2600, q: 0.4, a: 0.01 }); noise(1.1, 0.26 * k, { f: 5200, q: 0.8, type: 'highpass', at: 0.12, a: 0.1 }); },   // 嘩——嘶
  soon: () => { for (let i = 0; i < 3; i++) tone(880, 0.08, 0.16, { type: 'square', at: i * 0.16, q: 2600 }); }, count: () => tone(1000, 0.045, 0.1, { type: 'square', q: 2400 }),
  boom: () => { tone(90, 0.5, 0.2, { to: 40, at: 0.02 }); noise(0.6, 0.12, { f: 500, to: 180, q: 0.6, a: 0.01 }); for (let i = 0; i < 5; i++) noise(0.04, 0.05, { f: 3000 + Math.random() * 2500, q: 2, at: 0.25 + Math.random() * 0.5 }); },   // 遠遠的煙火
};
function voice(f0, f1, d, v, vib = 0, at = 0) {   // 粗粗的人聲：鋸齒波過兩個共鳴
  const t = now() + at, o = A.createOscillator(), g = A.createGain(), a = A.createBiquadFilter(), b = A.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f1, t + d * 0.3); o.frequency.linearRampToValueAtTime(f1 * 0.86, t + d); if (vib) { const l = A.createOscillator(), m = A.createGain(); l.frequency.value = vib; m.gain.value = f1 * 0.05; l.connect(m); m.connect(o.frequency); l.start(t); l.stop(t + d + 0.1); }
  a.type = b.type = 'bandpass'; a.frequency.value = 900; a.Q.value = 3; b.frequency.value = 2300; b.Q.value = 4; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.03); g.gain.setValueAtTime(v, t + d * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(a); o.connect(b); a.connect(g); b.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.05);
}
export const play = (k, ...a) => { if (!A || mute || A.state !== 'running') return; try { FX[k]?.(...a); } catch { /* 沒聲音也要能玩 */ } };
// 一直在響的聲音：家事、打呼、翅膀、滷肉。每一格更新
function loop(k, make) { return loops[k] ||= make(); }
const hum = (f, type, q, gain0 = 0) => { const s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(); s.buffer = noiseBuf; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = gain0; s.connect(b); b.connect(g); g.connect(out); s.start(); return { g, b }; };
export function ambience(game, dt, playing) {
  if (!A || A.state !== 'running') return; const g = game.gran, r = game.roach, d = Math.hypot(g.x - r.p.x, g.z - r.p.z), k = near(d) * (playing ? 1 : 0), busy = g.state === 'chore' || g.state === 'tidy', t = now();
  const water = loop('water', () => hum(1900, 'bandpass', 0.5)), stew = loop('stew', () => hum(420, 'lowpass', 1)), wing = loop('wing', () => { const o = A.createOscillator(), v = A.createGain(); o.type = 'sawtooth'; o.frequency.value = 118; v.gain.value = 0; const f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; o.connect(f); f.connect(v); v.connect(out); o.start(); return { g: v, o }; });
  water.g.gain.setTargetAtTime(busy && g.job === 'wash' ? 0.12 * k : 0, t, 0.05); stew.g.gain.setTargetAtTime((busy && g.job === 'stew' ? 0.16 : 0.03) * k, t, 0.08); wing.g.gain.setTargetAtTime(playing && r.mode === 'fly' ? 0.13 : 0, t, 0.04); wing.o.frequency.setTargetAtTime(118 + Math.sin(t * 9) * 14 + (r.vy > 0 ? 24 : 0), t, 0.03); if (!playing) return;
  if (busy && g.job === 'chop' && every('chop', 0.24)) { noise(0.03, 0.34 * k, { f: 1100, q: 1.4 }); tone(230, 0.05, 0.22 * k, { to: 150 }); } if (busy && g.job === 'stew' && every('stir', 0.9)) { tone(700, 0.05, 0.08 * k, { type: 'triangle' }); noise(0.07, 0.12 * k, { f: 800, q: 2, at: 0.08 }); } if (busy && g.job === 'wash' && every('plate', 1.3)) tone(1500 + Math.random() * 500, 0.09, 0.07 * k, { type: 'triangle' });
  if (busy && g.job[0] === 's' && g.job[1] === 'w' && every('swp', 0.72)) noise(0.3, 0.22 * k, { f: 1900, to: 900, q: 0.6, a: 0.05 });   // 掃地：唰、唰
  if (busy && g.job === 'steam' && every('stm', 1.1)) { noise(0.5, 0.11 * k, { f: 4800, q: 1, type: 'highpass', a: 0.15 }); tone(170 + Math.random() * 60, 0.08, 0.07 * k); }   // 蒸籠：噗嚕噗嚕
  if (busy && g.job === 'tv' && every('tv', 0.4)) voice(180 + Math.random() * 170, 170 + Math.random() * 130, 0.17, 0.05 * k);   // 電視裡的人在講話
  if (busy && g.job === 'serve' && every('srv', 0.95)) tone(1700 + Math.random() * 600, 0.08, 0.09 * k, { type: 'triangle' });   // 擺碗筷
  if (g.state === 'doze' && every('snore', 2.6)) { noise(0.95, 0.24 * k, { f: 190, to: 330, q: 2.4, a: 0.3 }); noise(0.9, 0.12 * k, { f: 900, to: 500, q: 1.5, a: 0.2, at: 1.25 }); }
}
