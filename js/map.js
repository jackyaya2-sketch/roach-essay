// 廚房的地圖：碰撞、可以躲的縫、阿嬤走的路、東西放哪裡。單位公分，只有數字、不碰畫面，
// 所以電腦可以不開畫面就高速試玩幾百局（tools/bots.mjs）。家具的樣子在 kitchen.js，兩邊的位置要一致。
export const ROOM = { x0: -210, x1: 210, z0: -260, z1: 260, h: 270 };
export const AT = {   // 家具擺在哪（公分）。kitchen.js 也讀這裡
  fridge: [-162, -219], counter: [49, -228], hood: [95, -240], table: [95, 10], tv: [-184, 72], rocker: [-66, 152], cupboard: [183, 196], jars: [164, 82], bin: [182, -166], bucket: [186, -60], broom: [-198, -120],
  stools: [[95, 88, 0.12], [16, 14, 0.3], [170, -4, 0.2], [100, -68, 0.15]],
};
const boxes = [];
// climb：可不可以爬、hop：爬到這裡會自動翻上去的東西、top：上面可不可以站
const box = (id, x0, x1, y0, y1, z0, z1, o = {}) => { const b = { id, x0, x1, y0, y1, z0, z1, climb: true, top: true, ...o }; boxes.push(b); return b; };

// 四面牆（厚厚的，才不會穿出去）
box('wallL', -240, -210, 0, 400, -300, 300, { top: false, wall: true }); box('wallR', 210, 240, 0, 400, -300, 300, { top: false, wall: true });
box('wallB', -300, 300, 0, 400, -290, -260, { top: false, wall: true }); box('wallF', -300, 300, 0, 400, 260, 290, { top: false, wall: true });

// 冰箱：墊高 7 公分，底下是家
box('fridge', -201, -123, 7, 197, -262, -184);
for (const x of [-193, -131]) for (const z of [-246, -196]) box('fridgeLeg', x - 2.4, x + 2.4, 0, 7, z - 2.4, z + 2.4, { climb: false, top: false });
box('basket', -173, -141, 197, 210, -241, -208);
export const HOME = { x0: -199, x1: -125, z0: -256, z1: -187, door: [-162, -180], start: [-162, -201] };

// 流理台：底下一條 10 公分高的縫可以躲。最左邊的側板一直到地上，可以從那裡爬
box('counter', -109, 212, 10, 88.5, -262, -196); box('toe', -109, 212, 0, 10, -262, -215, { climb: false, top: false }); box('panel', -111.5, -108.5, 0, 88.5, -262, -196);
for (let i = 1; i <= 3; i++) { const x = -105 + i * 102.7; box('toeLeg', x - 2.5, x + 2.5, 0, 10, -207.5, -202.5, { climb: false, top: false }); }
box('stove', 115, 187, 88.5, 94, -249, -203); box('pot', 119.5, 148.5, 94, 118, -243.5, -214.5, { climb: false, top: false }); box('kettle', 157, 180, 94, 116, -240, -218, { climb: false, top: false });
box('cooker', 176, 212, 88.5, 112, -247, -215); box('board', -50, -8, 88.5, 91.3, -236.5, -207.5); box('jarsRow', 3.5, 35.5, 88.5, 101, -262, -246.5); box('soy', 97.6, 104.4, 88.5, 110, -251.4, -244.6, { climb: false, top: false });
box('hoodBox', 75, 155, 138, 152, -262, -217); box('shelf', -45, 212, 152, 225, -262, -224);

// 餐桌、四張紅椅子
{ const [x, z] = AT.table; box('table', x - 51, x + 51, 70, 74, z - 51, z + 51); for (const a of [-1, 1]) for (const b of [-1, 1]) box('tableLeg', x + a * 42.5 - 3, x + a * 42.5 + 3, 0, 70, z + b * 42.5 - 3, z + b * 42.5 + 3, { top: false }); box('bowl', x - 4, x + 26, 74, 86, z - 23, z + 7, { climb: false, top: false }); }
for (const [x, z, r] of AT.stools) { const c = Math.cos(r), s = Math.sin(r); box('stool', x - 17, x + 17, 42.7, 46.2, z - 17, z + 17); for (const a of [-1, 1]) for (const b of [-1, 1]) { const u = (a * c + b * s) * 16, v = (b * c - a * s) * 16; box('stoolLeg', x + u - 2.4, x + u + 2.4, 0, 42.7, z + v - 2.4, z + v + 2.4, { top: false }); } }

// 電視、搖椅、菜櫥、陶甕、廚餘桶、水桶
{ const [x, z] = AT.tv; box('tv', x - 21, x + 23, 36, 92, z - 45, z + 45); for (const a of [-1, 1]) for (const b of [-1, 1]) box('tvLeg', x + a * 15 - 1.8, x + a * 15 + 1.8, 0, 36, z + b * 34 - 1.8, z + b * 34 + 1.8, { top: false }); }
{ const [x, z] = AT.rocker; box('rockerSeat', x - 27, x + 30, 42, 50, z - 30, z + 30); box('rockerBack', x - 44, x - 27, 48, 124, z - 30, z + 30, { climb: false, top: false }); for (const a of [-1, 1]) for (const b of [-1, 1]) box('rockerLeg', x + a * 22 - 2.2, x + a * 22 + 2.2, 0, 42, z + b * 27 - 2.2, z + b * 27 + 2.2, { top: false }); }
{ const [x, z] = AT.cupboard; box('cupboard', x - 22, x + 29, 16, 164, z - 52, z + 52); for (const a of [-1, 1]) for (const b of [-1, 1]) box('cupboardLeg', x + a * 18.5 - 3, x + a * 18.5 + 3, 0, 16, z + b * 47.5 - 3, z + b * 47.5 + 3, { climb: false, top: false }); }
{ const [x, z] = AT.jars; for (const [a, b, r, h] of [[3, -27, 25, 59], [5, 24, 20.5, 49], [-30, 4, 15.5, 37]]) box('jar', x + a - r * 0.86, x + a + r * 0.86, 0, h, z + b - r * 0.86, z + b + r * 0.86); }
{ const [x, z] = AT.bin; box('bin', x - 14.5, x + 14.5, 0, 36, z - 14.5, z + 14.5); }
{ const [x, z] = AT.bucket; box('bucket', x - 13, x + 13, 0, 26, z - 13, z + 13); }
export const BOXES = boxes;

// ---------- 查詢 ----------
const inXZ = (b, x, z, r = 0) => x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r;
// 腳下最高的檯面（不高過 y + step）
export function support(x, z, y, step = 0.8) { let h = 0, on = null; for (const b of boxes) if (b.top && b.y1 <= y + step && b.y1 > h && inXZ(b, x, z)) { h = b.y1; on = b; } return { h, on }; }
// 頭頂還有多高的空間
export function headroom(x, z, y) { let c = 400; for (const b of boxes) if (b.y1 > y + 0.5 && inXZ(b, x, z)) c = Math.min(c, Math.max(0, b.y0 - y)); return c; }
export const tucked = (x, z, y) => headroom(x, z, y) < 20;       // 躲在縫裡：阿嬤的拖鞋打不到
export const inHome = (x, z, y, pad = 0) => y < 7 && x > HOME.x0 - pad && x < HOME.x1 + pad && z > HOME.z0 - pad && z < HOME.z1 + pad;
// 兩點之間有沒有東西擋住（skip：不算的那個東西）
export function blocked(ax, ay, az, bx, by, bz, skip = null) {
  const dx = bx - ax, dy = by - ay, dz = bz - az;
  for (const b of boxes) {
    if (b === skip || b.wall) continue;
    let t0 = 0, t1 = 1;
    if (Math.abs(dx) < 1e-6) { if (ax < b.x0 || ax > b.x1) continue; } else { let p = (b.x0 - ax) / dx, q = (b.x1 - ax) / dx; if (p > q) { const s = p; p = q; q = s; } if (p > t0) t0 = p; if (q < t1) t1 = q; if (t0 > t1) continue; }
    if (Math.abs(dy) < 1e-6) { if (ay < b.y0 || ay > b.y1) continue; } else { let p = (b.y0 - ay) / dy, q = (b.y1 - ay) / dy; if (p > q) { const s = p; p = q; q = s; } if (p > t0) t0 = p; if (q < t1) t1 = q; if (t0 > t1) continue; }
    if (Math.abs(dz) < 1e-6) { if (az < b.z0 || az > b.z1) continue; } else { let p = (b.z0 - az) / dz, q = (b.z1 - az) / dz; if (p > q) { const s = p; p = q; q = s; } if (p > t0) t0 = p; if (q < t1) t1 = q; if (t0 > t1) continue; }
    if (t1 - t0 > 1e-4) return b;
  }
  return null;
}

// ---------- 走路用的格子（阿嬤走 10 公分一格；機器人用 6 公分一格的蟑螂版） ----------
function grid(cell, r, solid) {
  const w = Math.round((ROOM.x1 - ROOM.x0) / cell), h = Math.round((ROOM.z1 - ROOM.z0) / cell), free = new Uint8Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = ROOM.x0 + (i + 0.5) * cell, z = ROOM.z0 + (j + 0.5) * cell; free[j * w + i] = x > ROOM.x0 + r && x < ROOM.x1 - r && z > ROOM.z0 + r && z < ROOM.z1 - r && !boxes.some(b => solid(b) && inXZ(b, x, z, r)) ? 1 : 0; }
  const cx = x => Math.max(0, Math.min(w - 1, Math.floor((x - ROOM.x0) / cell))), cz = z => Math.max(0, Math.min(h - 1, Math.floor((z - ROOM.z0) / cell))), px = i => ROOM.x0 + (i % w + 0.5) * cell, pz = i => ROOM.z0 + (Math.floor(i / w) + 0.5) * cell;
  const nearest = (x, z) => { const i0 = cx(x), j0 = cz(z); if (free[j0 * w + i0]) return j0 * w + i0; let best = -1, bd = 1e9; for (let r2 = 1; r2 < 14 && best < 0; r2++) for (let j = -r2; j <= r2; j++) for (let i = -r2; i <= r2; i++) { const a = i0 + i, b = j0 + j; if (a < 0 || b < 0 || a >= w || b >= h || !free[b * w + a]) continue; const d = Math.hypot(px(b * w + a) - x, pz(b * w + a) - z); if (d < bd) { bd = d; best = b * w + a; } } return best; };
  const prev = new Int32Array(w * h), cost = new Float32Array(w * h);
  // 從 a 走到 b，回傳轉彎點 [[x, z], …]；走不到就回傳空的
  function path(ax, az, bx, bz) {
    const s = nearest(ax, az), t = nearest(bx, bz); if (s < 0 || t < 0) return []; if (s === t) return [[px(t), pz(t)]];
    prev.fill(-1); cost.fill(1e9); cost[s] = 0; const open = [[0, s]]; const H = i => Math.hypot(px(i) - px(t), pz(i) - pz(t)) / cell;
    while (open.length) {
      let k = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[k][0]) k = i; const [, c] = open.splice(k, 1)[0]; if (c === t) break;
      const i = c % w, j = Math.floor(c / w);
      for (const [a, b, d] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]]) { const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= w || y >= h) continue; const n = y * w + x; if (!free[n] || (a && b && (!free[j * w + x] || !free[y * w + i]))) continue; const g = cost[c] + d; if (g < cost[n] - 1e-6) { cost[n] = g; prev[n] = c; open.push([g + H(n), n]); } }
    }
    if (prev[t] < 0) return [];
    const pts = []; for (let c = t; c !== s; c = prev[c]) pts.push(c); pts.reverse();
    const out = []; let from = s; for (let k = 0; k < pts.length; k++) if (k === pts.length - 1 || !straight(from, pts[k + 1])) { out.push([px(pts[k]), pz(pts[k])]); from = pts[k]; } return out;
  }
  const straight = (a, b) => { const x0 = px(a), z0 = pz(a), x1 = px(b), z1 = pz(b), n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / (cell * 0.5)); for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / n, z = z0 + (z1 - z0) * k / n; if (!free[cz(z) * w + cx(x)]) return false; } return true; };
  return { cell, w, h, free, path, nearest, px, pz, ok: (x, z) => !!free[cz(z) * w + cx(x)] };
}
export const granNav = grid(10, 17, b => b.y0 < 140 && b.y1 > 8 && !b.wall && b.id !== 'hoodBox' && b.id !== 'shelf');
let bug = null; export const bugNav = () => bug || (bug = grid(6, 2.6, b => b.y0 < 2.6 && !b.wall));

// ---------- 阿嬤在哪裡做家事 ----------
// loud：這件家事多吵（越吵越聽不到你）；sit：坐著做；cue：聲音停下來時作文寫哪一句
export const CHORES = {
  chop: { x: -29, z: -174, yaw: Math.PI, loud: 0.5, name: '切菜', cue: 'cueChop' }, wash: { x: 49, z: -174, yaw: Math.PI, loud: 0.35, name: '洗碗', cue: 'cueWash' }, stew: { x: 131, z: -174, yaw: Math.PI, loud: 0.75, name: '攪滷肉', cue: 'cueStew' },
  doze: { x: 16, z: 14, yaw: Math.PI / 2, loud: 0.4, name: '打瞌睡', sit: true },
  steam: { x: 110, z: -174, yaw: Math.PI, loud: 0.7, name: '炊粿', cue: 'cueSteam' },
  tv: { x: 16, z: 14, yaw: -1.29, loud: 0.55, name: '看電視', sit: true, cue: 'cueTv' },
  serve: { x: 50, z: -66, yaw: 0.2, loud: 0.3, name: '擺碗筷', cue: 'cueServe' },
  // 大掃除：拿著掃把在廚房繞圈
  sw1: { x: -80, z: -110, yaw: 0, loud: 0.45, name: '掃地', cue: 'cueSweep' }, sw2: { x: -70, z: 70, yaw: 0.9, loud: 0.45, name: '掃地', cue: 'cueSweep' }, sw3: { x: 100, z: 150, yaw: 2.6, loud: 0.45, name: '掃地', cue: 'cueSweep' }, sw4: { x: 130, z: -100, yaw: -2.2, loud: 0.45, name: '掃地', cue: 'cueSweep' },
};
// ---------- 九天要搬的東西放在哪裡 ----------
// where：大字怎麼說；foot、face、out、jump 是給機器人試玩用的：從地上哪一點開始、朝哪邊推、拿到以後往哪邊走下來、要不要先跳上去
export const DISHES = {
  powder: { x: 66, y: 74, z: -22, name: '花生粉', where: '在餐桌上', foot: [46.5, -32.5], face: [1, 0], out: [-1, 0] },
  melon: { x: 88, y: 88.5, z: -209, name: '瓜子', where: '在流理台上', foot: [88, -187], face: [0, -1], out: [0, 1], jump: true },
  sausage: { x: -183, y: 197, z: -206, name: '香腸', where: '在冰箱頂上', foot: [-183, -176], face: [0, -1], out: [0, 1], jump: true },
  ball: { x: 186, y: 164, z: 196, name: '湯圓', where: '在菜櫥頂上', foot: [152, 196], face: [1, 0], out: [-1, 0], jump: true },
  move: { x: 199, y: 0, z: 84, name: '家當', where: '', foot: [199, 84] },
  cake: { x: 168, y: 94, z: -209, name: '年糕', where: '在瓦斯爐上', foot: [168, -187], face: [0, -1], out: [0, 1], jump: true },
  cookie: { x: -118, y: 0, z: 128, name: '餅乾', where: '在電視前面的地上', foot: [-118, 128] },
  pork: { x: 52, y: 74, z: 10, name: '滷肉', where: '在阿嬤旁邊的桌上', foot: [46.5, 52.5], face: [1, 0], out: [0, 1] },
  fish: { x: 72, y: 74, z: 34, name: '魚', where: '在餐桌上', foot: [46.5, 52.5], face: [1, 0], out: [-1, 0] },
};
// 大掃除那天躲的地方：米甕和牆壁中間
export const NOOK = { x0: 189, x1: 210, z0: 52, z1: 112 };
export const inNook = (x, z, y) => y < 3 && x > NOOK.x0 && x < NOOK.x1 && z > NOOK.z0 && z < NOOK.z1;
// 滷肉鍋：掉進去就出不來了
export const POT = { x: 134, z: -229, r: 12.5, y: 118 };
// 第一天的碎屑：從家門口一路排到桌腳，再排到花生粉
export const TRAIL = [[-158, 0, -166], [-144, 0, -148], [-126, 0, -133], [-105, 0, -119], [-82, 0, -107], [-57, 0, -96], [-31, 0, -84], [-5, 0, -70], [21, 0, -55], [43, 0, -42], [56, 74, -32]];
// 鏡頭用：從 a 往 b 看，第一個擋住的東西在幾成的地方（1＝沒擋住）。細細的桌腳不算
export function rayT(ax, ay, az, bx, by, bz) {   // 每一格都會算，不要在裡面建陣列或物件：手機會一直堆垃圾
  const dx = bx - ax, dy = by - ay, dz = bz - az; let best = 1;
  for (const b of boxes) {
    if (!b.wall && b.x1 - b.x0 < 9 && b.z1 - b.z0 < 9) continue; let t0 = 0, t1 = 1;
    if (Math.abs(dx) < 1e-6) { if (ax < b.x0 || ax > b.x1) continue; } else { let p = (b.x0 - ax) / dx, q = (b.x1 - ax) / dx; if (p > q) { const s = p; p = q; q = s; } if (p > t0) t0 = p; if (q < t1) t1 = q; if (t0 > t1) continue; }
    if (Math.abs(dy) < 1e-6) { if (ay < b.y0 || ay > b.y1) continue; } else { let p = (b.y0 - ay) / dy, q = (b.y1 - ay) / dy; if (p > q) { const s = p; p = q; q = s; } if (p > t0) t0 = p; if (q < t1) t1 = q; if (t0 > t1) continue; }
    if (Math.abs(dz) < 1e-6) { if (az < b.z0 || az > b.z1) continue; } else { let p = (b.z0 - az) / dz, q = (b.z1 - az) / dz; if (p > q) { const s = p; p = q; q = s; } if (p > t0) t0 = p; if (q < t1) t1 = q; if (t0 > t1) continue; }
    if (t0 > 0 && t0 < best) best = t0;
  }
  return best;
}
