// 先算好廚房的光：node tools/bake.mjs → assets/light-a.png、light-b.png（家具的頂點、地板、空氣中的亮度都在裡面）
// 四種光分開存：燈、太陽、天光、冰箱底下的小燈泡。廚房的形狀（kitchen.js）改過就要重跑一次。
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { deflateSync } from 'node:zlib'; import { writeFileSync } from 'node:fs'; import os from 'node:os';
const W = 2.1, D = 2.6, H = 2.7, FW = 420, FH = 520, RANGE = [2.2, 5, 2.2, 3], PI = Math.PI;
export const PY = [0.012, 0.05, 0.2, 0.45, 0.77, 0.92, 1.3, 1.8, 2.3], PX = 28, PZ = 35;   // 會動的東西用的亮度格子

function tracer({ node, tv, tri }) {   // 找最近的三角形；tv＝照盒子順序排好的三角形（一個角＋兩條邊）
  const stack = new Int32Array(96), R = new Float64Array(5);   // R：距離、u、v、是不是背面
  const hit = (ox, oy, oz, dx, dy, dz, tmax, any) => {
    const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz, sx = dx < 0 ? 3 : 0, sy = dy < 0 ? 3 : 0, sz = dz < 0 ? 3 : 0; let best = tmax, bi = -1, bu = 0, bv = 0, bk = 0, sp = 1; stack[0] = 0;
    while (sp > 0) {
      const n = stack[--sp] * 8; let t0 = (node[n + sx] - ox) * ix, t1 = (node[n + 3 - sx] - ox) * ix; const c = (node[n + 1 + sy] - oy) * iy, d = (node[n + 4 - sy] - oy) * iy; if (c > t0) t0 = c; if (d < t1) t1 = d; const e = (node[n + 2 + sz] - oz) * iz, f = (node[n + 5 - sz] - oz) * iz; if (e > t0) t0 = e; if (f < t1) t1 = f; if (t0 > t1 || t1 < 0 || t0 > best) continue;
      const cnt = node[n + 7], l = node[n + 6]; if (cnt === 0) { const a = l * 8, b = a + 8; const near = (node[a] + node[a + 3] - node[b] - node[b + 3]) * dx + (node[a + 1] + node[a + 4] - node[b + 1] - node[b + 4]) * dy + (node[a + 2] + node[a + 5] - node[b + 2] - node[b + 5]) * dz < 0; stack[sp++] = near ? l + 1 : l; stack[sp++] = near ? l : l + 1; continue; }
      for (let k = l, o = l * 9, end = l + cnt; k < end; k++, o += 9) {
        const e1x = tv[o + 3], e1y = tv[o + 4], e1z = tv[o + 5], e2x = tv[o + 6], e2y = tv[o + 7], e2z = tv[o + 8], px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (det > -1e-14 && det < 1e-14) continue;
        const inv = 1 / det, tx = ox - tv[o], ty = oy - tv[o + 1], tz = oz - tv[o + 2], u = (tx * px + ty * py + tz * pz) * inv; if (u < 0 || u > 1) continue; const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (dx * qx + dy * qy + dz * qz) * inv; if (v < 0 || u + v > 1) continue;
        const q = (e2x * qx + e2y * qy + e2z * qz) * inv; if (q > 1e-5 && q < best) { best = q; bi = tri[k]; bu = u; bv = v; bk = det < 0 ? 1 : 0; if (any) return bi; }
      }
    }
    R[0] = best; R[1] = bu; R[2] = bv; R[3] = bk; return bi;
  };
  return { hit, R };
}
const basis = (nx, ny, nz) => { const s = nz >= 0 ? 1 : -1, a = -1 / (s + nz), b = nx * ny * a; return [1 + s * nx * nx * a, s * b, -s * nx, b, s + ny * ny * a, -ny]; };
const rad = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };

if (!isMainThread) {
  const w = workerData, { hit, R } = tracer({ node: new Float32Array(w.node), tv: new Float32Array(w.tv), tri: new Uint32Array(w.tri) }), { pts, nrm, from, to, step, ro, off0, nv, hits, huv, direct, bad, sun, win, bulb, glow } = w, HS = {}, H = n => HS[n] ||= Array.from({ length: n }, (_, i) => [(i + 0.5) / n, rad(i + 1, 2)]);
  let seed = from * 7919 + 13; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let p = from; p < to; p += step) {
    let nx = nrm[p * 3], ny = nrm[p * 3 + 1], nz = nrm[p * 3 + 2]; const ball = nx === 0 && ny === 0 && nz === 0, off = ball ? 0 : p < nv ? off0[p] : 0.0007;
    if (p < nv) {   // 薄片（毛巾、葉子、門簾）：看哪一面比較空，就算那一面的光
      const see = q => { const b = basis(nx * q, ny * q, nz * q); let d = 0, k = 0; for (const [u, v] of H(12)) { const a = v * 2 * PI, s = Math.sqrt(u) * 0.95, c = Math.sqrt(1 - s * s), x = Math.cos(a) * s, y = Math.sin(a) * s, dx = b[0] * x + b[3] * y + nx * q * c, dy = b[1] * x + b[4] * y + ny * q * c, dz = b[2] * x + b[5] * y + nz * q * c, t = hit(pts[p * 3] + nx * q * 0.0009, pts[p * 3 + 1] + ny * q * 0.0009, pts[p * 3 + 2] + nz * q * 0.0009, dx, dy, dz, 9, false); if (t >= 0) { d += Math.min(1, R[0]); if (R[3]) k++; } } return k > 3 ? -1 : d / 12; };
      const a = see(1); if (a < 0.2) { const b = see(-1); if (b > Math.max(a, 0) * 2 + 0.03) { nx = -nx; ny = -ny; nz = -nz; } } if (a >= 0 && a < 0.012 && w.wall[p]) bad[p] = 1;
    }
    const ox = pts[p * 3] + nx * off, oy = pts[p * 3 + 1] + ny * off, oz = pts[p * 3 + 2] + nz * off, B = basis(nx, ny, ball ? 1 : nz), r1 = rnd(), r2 = rnd(), N = ro[p + 1] - ro[p], H1 = H(N); let back = 0;
    for (let i = 0; i < N; i++) {   // 往四面八方看出去，記下看到哪個三角形
      const u = (H1[i][0] + r1) % 1, a = ((H1[i][1] + r2) % 1) * 2 * PI; let dx, dy, dz;
      if (ball) { const z = 1 - 2 * u, s = Math.sqrt(1 - z * z); dx = Math.cos(a) * s; dy = z; dz = Math.sin(a) * s; } else { const s = Math.sqrt(u), c = Math.sqrt(1 - u), x = Math.cos(a) * s, y = Math.sin(a) * s; dx = B[0] * x + B[3] * y + nx * c; dy = B[1] * x + B[4] * y + ny * c; dz = B[2] * x + B[5] * y + nz * c; }
      let t = hit(ox, oy, oz, dx, dy, dz, 9, false); const T = R[0], k = ro[p] + i; const tf = dy < 0 ? -oy / dy : 9; if (tf < T) { t = -2; huv[k * 2] = Math.min(65535, (ox + dx * tf + W) / (2 * W) * 65535); huv[k * 2 + 1] = Math.min(65535, (oz + dz * tf + D) / (2 * D) * 65535); } else if (t >= 0) { huv[k * 2] = R[1] * 65535; huv[k * 2 + 1] = R[2] * 65535; if (R[3]) { back++; if (w.lit[t]) t = -1; } } hits[k] = t;
    }
    if (back > N * 0.3) bad[p] = 1;
    // 燈：天花板上的圓燈
    let L = 0; for (let i = 0; i < 20; i++) { const q = Math.sqrt((i + rnd()) / 20) * bulb[3], a = rnd() * 2 * PI, x = bulb[0] + Math.cos(a) * q - ox, y = bulb[1] - 0.045 - oy, z = bulb[2] + Math.sin(a) * q - oz, d = Math.hypot(x, y, z), c = ball ? 0.7 : (x * nx + y * ny + z * nz) / d; if (c > 0 && y > 0 && hit(ox, oy, oz, x / d, y / d, z / d, d - 0.002, true) < 0) L += c * (y / d) * 6.5 / (d * d); } direct[p * 4] = L / 20;
    // 太陽：從右牆的窗戶斜斜進來
    let S = 0; for (let i = 0; i < 12; i++) { const j = 0.006, dx = sun[0], dy = sun[1] + (rnd() - 0.5) * j, dz = sun[2] + (rnd() - 0.5) * j, c = ball ? 0.42 : dx * nx + dy * ny + dz * nz; if (c <= 0) continue; const t = (W - ox) / dx, y = oy + dy * t, z = oz + dz * t; if (y < win.y0 || y > win.y1 || z < win.z0 || z > win.z1) continue; const zc = z - (win.z0 + win.z1) / 2, yc = y - (win.y0 + win.y1) / 2, w2 = (win.z1 - win.z0) / 2, bar = (zc + w2 - 0.06) / ((2 * w2 - 0.12) / 10); if (Math.abs(zc) < 0.025 || Math.abs(yc - 0.02) < 0.025 || Math.abs(bar - Math.round(bar)) * ((2 * w2 - 0.12) / 10) < 0.006) continue; if (hit(ox, oy, oz, dx, dy, dz, Math.max(0, t - 0.09), true) < 0) S += c * 3; } direct[p * 4 + 1] = S / 12;
    // 冰箱底下的小燈泡
    if (oy < 0.3 && ox < -1 && oz < -1.2) { let Q = 0; for (const [x0, y0, z0] of glow) { const x = x0 - ox, y = y0 - oy, z = z0 - oz, d = Math.hypot(x, y, z), c = ball ? 0.6 : (x * nx + y * ny + z * nz) / d; if (hit(ox, oy, oz, x / d, y / d, z / d, Math.max(0.001, d - 0.006), true) < 0) Q += Math.max(0, c) * 0.0016 / (d * d + 0.0003) + Math.max(0, (c + 0.5) / 1.5) * 0.03 * Math.exp(-4 * d); } direct[p * 4 + 3] = Q; }
  }
  parentPort.postMessage('ok');
} else {
  const T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1) + 's', ...a);
  const { pieces, SUNWIN, SUNDIR, BULB, HOMEAT } = await import('../js/kitchen.js');
  const list = pieces(), nv = list.reduce((a, [, k]) => a + k.p.length / 3, 0), nt = list.reduce((a, [, k]) => a + k.i.length / 3, 0), sab = n => new SharedArrayBuffer(n);
  const pos = new Float32Array(nv * 3), idx = new Uint32Array(nt * 3), alb = new Float32Array(nv), sky = new Float32Array(nt), nr = new Float32Array(nv * 3), wall = new Uint8Array(nv), lit = new Uint8Array(nt); { let v = 0, t = 0; const lin = x => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4); for (const [name, k] of list) { pos.set(k.p, v * 3); nr.set(k.n, v * 3); if (name === 'shell') wall.fill(1, v, v + k.p.length / 3); for (let i = 0; i < k.p.length / 3; i++) alb[v + i] = Math.min(0.85, 0.3 * lin(k.c[i * 4]) + 0.55 * lin(k.c[i * 4 + 1]) + 0.15 * lin(k.c[i * 4 + 2])); for (let i = 0; i < k.i.length; i += 3) { idx[t * 3] = v + k.i[i]; idx[t * 3 + 1] = v + k.i[i + 1]; idx[t * 3 + 2] = v + k.i[i + 2]; if (k.m[k.i[i] * 4 + 2] >= 0.5) { sky[t] = k.m[k.i[i] * 4 + 3] * 2; lit[t] = 1; } t++; } v += k.p.length / 3; } }
  // 分層盒子
  const cen = new Float32Array(nt * 3), bb = new Float32Array(nt * 6); for (let t = 0; t < nt; t++) for (let a = 0; a < 3; a++) { const x = pos[idx[t * 3] * 3 + a], y = pos[idx[t * 3 + 1] * 3 + a], z = pos[idx[t * 3 + 2] * 3 + a]; bb[t * 6 + a] = Math.min(x, y, z) - 1e-6; bb[t * 6 + 3 + a] = Math.max(x, y, z) + 1e-6; cen[t * 3 + a] = (x + y + z) / 3; }
  const node = new Float32Array(nt * 2 * 8), tri = new Uint32Array(nt); for (let i = 0; i < nt; i++) tri[i] = i; let nn = 1; const todo = [[0, 0, nt]];
  const K = 16, cnt = new Int32Array(K), BB = new Float64Array(K * 6), RA = new Float64Array(K), RN = new Int32Array(K), e6 = new Float64Array(6), area = () => { const X = Math.max(0, e6[3] - e6[0]), Y = Math.max(0, e6[4] - e6[1]), Z = Math.max(0, e6[5] - e6[2]); return X * Y + Y * Z + Z * X; }, clear = () => { e6[0] = e6[1] = e6[2] = 1e9; e6[3] = e6[4] = e6[5] = -1e9; }, grow = k => { for (let j = 0; j < 3; j++) { if (BB[k + j] < e6[j]) e6[j] = BB[k + j]; if (BB[k + 3 + j] > e6[3 + j]) e6[3 + j] = BB[k + 3 + j]; } };
  while (todo.length) {
    const [n, a, b] = todo.pop(), o = n * 8; let best = 1e30, ba = -1, bs = 0;
    for (let q = 0; q < 3; q++) {
      let mn = 1e9, mx = -1e9, cm = 1e9, cx = -1e9; for (let i = a; i < b; i++) { const t = tri[i], x = bb[t * 6 + q], y = bb[t * 6 + 3 + q], c = cen[t * 3 + q]; if (x < mn) mn = x; if (y > mx) mx = y; if (c < cm) cm = c; if (c > cx) cx = c; } node[o + q] = mn; node[o + 3 + q] = mx; const w = cx - cm; if (b - a <= 4 || w < 1e-7) continue;
      cnt.fill(0); for (let k = 0; k < K; k++) { BB[k * 6] = BB[k * 6 + 1] = BB[k * 6 + 2] = 1e9; BB[k * 6 + 3] = BB[k * 6 + 4] = BB[k * 6 + 5] = -1e9; } const sc = K / w * 0.99999;
      for (let i = a; i < b; i++) { const t = tri[i] * 6, k = Math.floor((cen[tri[i] * 3 + q] - cm) * sc), z = k * 6; cnt[k]++; for (let j = 0; j < 3; j++) { if (bb[t + j] < BB[z + j]) BB[z + j] = bb[t + j]; if (bb[t + 3 + j] > BB[z + 3 + j]) BB[z + 3 + j] = bb[t + 3 + j]; } }
      clear(); let m = 0; for (let k = K - 1; k > 0; k--) { m += cnt[k]; grow(k * 6); RN[k] = m; RA[k] = area(); } clear(); m = 0; for (let k = 0; k < K - 1; k++) { m += cnt[k]; grow(k * 6); if (!m || !RN[k + 1]) continue; const s = m * area() + RN[k + 1] * RA[k + 1]; if (s < best) { best = s; ba = q; bs = cm + (k + 1) / sc; } }
    }
    if (b - a <= 4) { node[o + 6] = a; node[o + 7] = b - a; continue; }
    let i = a, j = b - 1; if (ba >= 0) while (i <= j) { if (cen[tri[i] * 3 + ba] < bs) i++; else { const t = tri[i]; tri[i] = tri[j]; tri[j--] = t; } } if (i === a || i === b) i = (a + b) >> 1; const l = nn; nn += 2; node[o + 6] = l; node[o + 7] = 0; todo.push([l, a, i], [l + 1, i, b]);
  }
  const tv = new Float32Array(nt * 9); for (let k = 0; k < nt; k++) for (let a = 0; a < 3; a++) { const t = tri[k] * 3, x = pos[idx[t] * 3 + a]; tv[k * 9 + a] = x; tv[k * 9 + 3 + a] = pos[idx[t + 1] * 3 + a] - x; tv[k * 9 + 6 + a] = pos[idx[t + 2] * 3 + a] - x; }
  log('三角形', nt, '頂點', nv, '盒子', nn);
  // 要算的點：頂點、地板每公分一點、空氣中的格子
  const nf = FW * FH, np = PX * PZ * PY.length, n = nv + nf + np, pts = new Float32Array(sab(n * 12)), nrm = new Float32Array(sab(n * 12)); pts.set(pos); nrm.set(nr);
  for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) { const p = nv + j * FW + i; pts[p * 3] = -W + (i + 0.5) / FW * 2 * W; pts[p * 3 + 1] = 0; pts[p * 3 + 2] = -D + (j + 0.5) / FH * 2 * D; nrm[p * 3 + 1] = 1; } for (let y = 0; y < PY.length; y++) for (let j = 0; j < PZ; j++) for (let i = 0; i < PX; i++) { const p = nv + nf + (y * PZ + j) * PX + i; pts[p * 3] = -W + (i + 0.5) / PX * 2 * W; pts[p * 3 + 1] = PY[y]; pts[p * 3 + 2] = -D + (j + 0.5) / PZ * 2 * D; }
  // 離表面多遠開始看：大東西遠一點，縫才不會全黑
  const off0 = new Float32Array(nv).fill(1), acc = new Float32Array(nv), num = new Uint16Array(nv); for (let t = 0; t < nt; t++) for (let a = 0; a < 3; a++) { const i = idx[t * 3 + a], j = idx[t * 3 + (a + 1) % 3], d = Math.hypot(pos[i * 3] - pos[j * 3], pos[i * 3 + 1] - pos[j * 3 + 1], pos[i * 3 + 2] - pos[j * 3 + 2]); acc[i] += d; acc[j] += d; num[i]++; num[j]++; } for (let v = 0; v < nv; v++) off0[v] = Math.max(0.0006, Math.min(0.009, acc[v] / Math.max(1, num[v]) * 0.09));
  const rays = +process.argv[2] || 96, ro = new Uint32Array(sab(n * 4 + 4)); for (let p = 0; p < n; p++) ro[p + 1] = ro[p] + (p < nv ? (wall[p] ? rays * 5 : rays * 1.5 | 0) : p < nv + nf ? rays * 0.75 | 0 : rays * 2); const NR = ro[n], hits = new Int32Array(sab(NR * 4)), huv = new Uint16Array(sab(NR * 4)), direct = new Float32Array(sab(n * 16)), bad = new Uint8Array(sab(n)), sl = Math.hypot(...SUNDIR), glow = Array.from({ length: 10 }, (_, i) => { const t = (i + 0.5) / 10; return [HOMEAT[0] + (-260 + 520 * t) * 0.001, (64 - Math.abs(Math.sin(t * PI * 5)) * 11 - 7) * 0.001, HOMEAT[1] + 0.012]; });
  const cpu = Math.max(2, Math.min(4, os.cpus().length - 1)); await Promise.all(Array.from({ length: cpu }, (_, i) => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { node, tv, tri, pts, nrm, from: i, to: n, step: cpu, ro, off0, nv, wall, lit, hits, huv, direct, bad, sun: SUNDIR.map(v => v / sl), win: SUNWIN, bulb: BULB, glow } }); w.on('message', ok); w.on('error', no); })));
  log('光線', (NR / 1e6).toFixed(0) + '百萬條');
  // 埋在別的東西裡面的點：跟鄰居借光
  const link = Array.from({ length: nv }, () => null); for (let t = 0; t < nt; t++) for (let a = 0; a < 3; a++) { const v = idx[t * 3 + a]; if (bad[v]) (link[v] ||= []).push(idx[t * 3 + (a + 1) % 3], idx[t * 3 + (a + 2) % 3]); }
  const fix = L => { for (let r = 0; r < 4; r++) { const done = []; for (let v = 0; v < nv; v++) if (bad[v] === 1 && link[v]) { let c = 0; const s = [0, 0, 0, 0]; for (const w of link[v]) if (bad[w] !== 1) { c++; for (let q = 0; q < 4; q++) s[q] += L[w * 4 + q]; } if (c) done.push([v, s.map(x => x / c)]); } for (const [v, s] of done) { for (let q = 0; q < 4; q++) L[v * 4 + q] = s[q]; bad[v] = 2; } } for (let v = 0; v < nv; v++) if (bad[v] === 2) bad[v] = 1; };
  // 彈來彈去：每一輪把看到的東西的亮度加回來
  let L = new Float32Array(direct); fix(L); const FA = 0.62;
  for (let it = 0; it < 4; it++) {
    const M = new Float32Array(n * 4); for (let p = 0; p < n; p++) { let a = 0, b = 0, c = 0, d = 0; for (let k = ro[p], e = ro[p + 1]; k < e; k++) { const t = hits[k]; if (t === -1) continue; const u = huv[k * 2] / 65535, v = huv[k * 2 + 1] / 65535; if (t === -2) { const f = (nv + Math.min(FH - 1, Math.floor(v * FH)) * FW + Math.min(FW - 1, Math.floor(u * FW))) * 4; a += L[f] * FA; b += L[f + 1] * FA; c += L[f + 2] * FA; d += L[f + 3] * FA; continue; } if (sky[t]) c += sky[t] * 8.5; const A = idx[t * 3], B = idx[t * 3 + 1], C = idx[t * 3 + 2], w = 1 - u - v, al = alb[A]; a += al * (L[A * 4] * w + L[B * 4] * u + L[C * 4] * v); b += al * (L[A * 4 + 1] * w + L[B * 4 + 1] * u + L[C * 4 + 1] * v); c += al * (L[A * 4 + 2] * w + L[B * 4 + 2] * u + L[C * 4 + 2] * v); d += al * (L[A * 4 + 3] * w + L[B * 4 + 3] * u + L[C * 4 + 3] * v); } const N = ro[p + 1] - ro[p]; M[p * 4] = direct[p * 4] + a / N; M[p * 4 + 1] = direct[p * 4 + 1] + b / N; M[p * 4 + 2] = direct[p * 4 + 2] + c / N; M[p * 4 + 3] = direct[p * 4 + 3] + d / N; } L = M; fix(L);
  }
  // 家具和牆去雜點：同一個面、同樣深淺的鄰居互相平均
  { const ea = [], eb = [], same = (a, b) => nr[a * 3] * nr[b * 3] + nr[a * 3 + 1] * nr[b * 3 + 1] + nr[a * 3 + 2] * nr[b * 3 + 2] > 0.96; for (let t = 0; t < nt; t++) for (let a = 0; a < 3; a++) { const i = idx[t * 3 + a], j = idx[t * 3 + (a + 1) % 3]; if (same(i, j)) { ea.push(i); eb.push(j); } }
    for (let r = 0; r < 3; r++) { const S = new Float32Array(nv * 4), N = new Float32Array(nv * 4); for (let e = 0; e < ea.length; e++) { const i = ea[e], j = eb[e], k = wall[i] ? 0.6 : 0.28; for (const q of [0, 2, 3]) { const x = L[i * 4 + q], y = L[j * 4 + q], w = Math.exp(-(((x - y) / (0.05 + (x + y) * k)) ** 2)); S[i * 4 + q] += y * w; N[i * 4 + q] += w; S[j * 4 + q] += x * w; N[j * 4 + q] += w; } } for (let v = 0; v < nv; v++) for (const q of [0, 2, 3]) { const o = v * 4 + q; L[o] = (L[o] * 1.5 + S[o]) / (1.5 + N[o]); } } }
  // 地板去雜點（同樣深淺的鄰居平均；太陽和近處的影子邊緣保留）
  { for (let r = 0; r < 2; r++) { const F = L.slice(nv * 4, (nv + nf) * 4); for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) for (const q of [0, 2, 3]) { const o = (j * FW + i) * 4 + q; let s = 0, c = 0; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) { const a = i + x, b = j + y; if (a < 0 || b < 0 || a >= FW || b >= FH) continue; const v = F[(b * FW + a) * 4 + q], w = Math.exp(-(x * x + y * y) * 0.25 - ((v - F[o]) / (0.08 + F[o] * 0.22)) ** 2); s += v * w; c += w; } L[nv * 4 + o] = s / c; } } }
  { const o = nv + nf; for (let r = 0; r < 8; r++) { const add = []; for (let y = 0; y < PY.length; y++) for (let j = 0; j < PZ; j++) for (let i = 0; i < PX; i++) { const p = o + (y * PZ + j) * PX + i; if (bad[p] !== 1) continue; let c = 0; const s = [0, 0, 0, 0]; for (const [a, b, e] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const x = i + a, z = j + b, h = y + e; if (x < 0 || z < 0 || h < 0 || x >= PX || z >= PZ || h >= PY.length) continue; const q = o + (h * PZ + z) * PX + x; if (bad[q] !== 1) { c++; for (let k = 0; k < 4; k++) s[k] += L[q * 4 + k]; } } if (c) add.push([p, s.map(v => v / c)]); } for (const [p, s] of add) { for (let k = 0; k < 4; k++) L[p * 4 + k] = s[k]; bad[p] = 0; } } }
  const avg = (a, b, q) => { let s = 0; for (let i = a; i < b; i++) s += L[i * 4 + q]; return (s / (b - a)).toFixed(3); }; log('平均 燈/太陽/天光/小燈泡　頂點', [0, 1, 2, 3].map(q => avg(0, nv, q)).join(' '), '地板', [0, 1, 2, 3].map(q => avg(nv, nv + nf, q)).join(' '), '格子', [0, 1, 2, 3].map(q => avg(nv + nf, n, q)).join(' '), '埋住的點', bad.slice(0, nv).reduce((a, b) => a + b, 0));
  // 存成圖：每一格一個點，一張放燈、太陽、天光，一張放小燈泡
  const IW = 512, IH = Math.ceil(n / IW), A = Buffer.alloc((IW * 3 + 1) * IH), B = Buffer.alloc((IW + 1) * IH), enc = (v, r) => Math.max(0, Math.min(255, Math.round(Math.sqrt(Math.max(0, v) / r) * 255)));
  // 相鄰的點放在一起、存差值，檔案比較小：PNG 的「減左邊」濾鏡
  for (let y = 0; y < IH; y++) { const a = y * (IW * 3 + 1), b = y * (IW + 1); A[a] = 1; B[b] = 1; const pr = [0, 0, 0, 0]; for (let x = 0; x < IW; x++) { const p = y * IW + x, v = p < n ? [0, 1, 2, 3].map(q => enc(L[p * 4 + q], RANGE[q])) : [0, 0, 0, 0]; for (let q = 0; q < 3; q++) A[a + 1 + x * 3 + q] = (v[q] - pr[q]) & 255; B[b + 1 + x] = (v[3] - pr[3]) & 255; for (let q = 0; q < 4; q++) pr[q] = v[q]; } }
  const crcT = Array.from({ length: 256 }, (_, i) => { for (let k = 0; k < 8; k++) i = i & 1 ? (i >>> 1) ^ 0xedb88320 : i >>> 1; return i >>> 0; }), crc = b => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }, chunk = (t, d) => { const o = Buffer.alloc(12 + d.length); o.writeUInt32BE(d.length); o.write(t, 4, 'latin1'); d.copy(o, 8); o.writeUInt32BE(crc(o.subarray(4, 8 + d.length)), 8 + d.length); return o; };
  const png = (raw, type) => { const h = Buffer.alloc(13); h.writeUInt32BE(IW); h.writeUInt32BE(IH, 4); h[8] = 8; h[9] = type; return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', h), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]); }, out = new URL('../assets/', import.meta.url).pathname; const a = png(A, 2), b = png(B, 0); writeFileSync(out + 'light-a.png', a); writeFileSync(out + 'light-b.png', b);
  log('存檔', (a.length / 1024).toFixed(0) + 'KB', (b.length / 1024).toFixed(0) + 'KB'); process.exit(0);
}
