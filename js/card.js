// 分享圖卡：一張直的圖（1080×1350），上面是最後一刻的照片、作文的最後一句、老師的紅字和分數。
// 全部用 canvas 畫，不用伺服器。回傳 { url（給 <img> 長按存圖）, file（給手機的分享選單）}
import { CONFIG as C } from './config.js';
const NUM = '一二三四五六七八九', RED = '#d22f24', INK = '#2b3040', GREY = '#6b6458';
const KAI = (px, w = 400) => `${w} ${px}px Iansui, "Kaiti TC", "BiauKaiTC", "DFKai-SB", serif`, SANS = (px, w = 600) => `${w} ${px}px "PingFang TC", "Noto Sans TC", "Microsoft JhengHei", sans-serif`;
export const site = () => (C.SITE_URL || location.href.split('?')[0]).replace(/^https?:\/\//, '').replace(/\/$/, '');
export const shareText = (r, url) => `我寫的作文〈假如我是一隻蟑螂〉被老師打了 ${r.score.n} 分，結尾是「${r.end.name}」。你怎麼玩，作文就怎麼寫：${url}`;
// 中文一個字一個字斷行；標點不放在行頭
function wrap(x, text, max) { const out = []; let line = ''; for (const ch of text) { if (line && x.measureText(line + ch).width > max && !/[，。！？、」）：；]/.test(ch)) { out.push(line); line = ch; } else line += ch; } if (line) out.push(line); return out; }
function rr(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
export async function drawCard({ result: r, ends, total, photo, stamp, cards = [] }) {
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), say = r.say, note = r.remark + '　小瑋老師', foot = `結尾「${r.end.name}」（收集 ${ends}／${total}）　寫到第${NUM[r.day]}天　搬回 ${r.got.length} 道菜`, fig = cards.length ? '修辭：' + cards.join('、') : '';
  try { await Promise.race([document.fonts.load(KAI(48), '假如我是一隻蟑螂' + r.line + say + note + stamp + r.score.n), new Promise(q => setTimeout(q, 2500))]); } catch { /* 沒有字型就用手機的楷體 */ }
  x.fillStyle = '#e6dcc4'; x.fillRect(0, 0, W, H); x.save(); x.shadowColor = 'rgba(60,40,10,.28)'; x.shadowBlur = 26; x.shadowOffsetY = 8; x.fillStyle = '#fffef7'; rr(x, 30, 30, W - 60, H - 60, 20); x.fill(); x.restore();
  // 題目
  x.textBaseline = 'alphabetic'; x.fillStyle = INK; x.font = KAI(80); x.fillText('假如我是一隻蟑螂', 80, 146); x.font = KAI(36); x.fillStyle = GREY; x.textAlign = 'right'; x.fillText('三年二班　蟑螂', W - 84, 140); x.textAlign = 'left';
  // 先算下面的字要多高，剩下的都給照片。字要大：這張圖在手機上只有三分之一大
  const chars0 = [...r.line].length, cols = chars0 > 15 && chars0 <= 17 ? chars0 : 15, cell = Math.min(60, Math.floor(920 / cols)), gx = (W - cols * cell) / 2, chars = [...r.line], rows = Math.max(1, Math.ceil(chars.length / cols)), gridH = rows * (cell + 12);
  x.font = KAI(62); const sayL = wrap(x, say, 640); x.font = KAI(40); const noteL = wrap(x, note, 650), markH = Math.max(sayL.length * 78 + noteL.length * 54 + 18, 262), footH = fig ? 158 : 108, top = 180, room = H - 58 - footH - markH - 22 - gridH - 30 - top, ph = photo ? Math.max(260, Math.min(620, room - 34)) : 0;
  let y = top;
  if (photo) { const pw = 968, k = Math.max(pw / photo.width, ph / photo.height), sw = pw / k, sh = ph / k; x.save(); x.translate(W / 2, y + ph / 2 + 12); x.rotate(-0.012); x.shadowColor = 'rgba(40,25,5,.35)'; x.shadowBlur = 18; x.shadowOffsetY = 6; x.fillStyle = '#fff'; x.fillRect(-pw / 2 - 12, -ph / 2 - 12, pw + 24, ph + 24); x.shadowColor = 'transparent'; x.drawImage(photo, (photo.width - sw) / 2, (photo.height - sh) / 2, sw, sh, -pw / 2, -ph / 2, pw, ph); x.restore(); y += ph + 24 + 30; } else y += 20;
  // 最後一句：寫在稿紙格子裡
  x.font = KAI(Math.round(cell * 0.8)); x.textAlign = 'center'; for (let j = 0; j < rows; j++) { const yy = y + j * (cell + 12); x.strokeStyle = '#8ec7a4'; x.lineWidth = 2; x.strokeRect(gx, yy, cols * cell, cell); x.strokeStyle = '#c3e2cf'; x.lineWidth = 1; x.beginPath(); for (let i = 1; i < cols; i++) { x.moveTo(gx + i * cell, yy); x.lineTo(gx + i * cell, yy + cell); } x.stroke(); x.fillStyle = INK; for (let i = 0; i < cols; i++) { const ch = chars[j * cols + i]; if (!ch) break; const p = /[，。！？、]/.test(ch); x.fillText(ch, gx + (i + (p ? 0.3 : 0.5)) * cell, yy + cell * (p ? 0.86 : 0.79)); } }
  y += gridH + 22;
  // 老師的紅字、分數、章
  x.textAlign = 'left'; x.fillStyle = RED; x.font = KAI(62); let ty = y + 62; for (const l of sayL) { x.fillText(l, 84, ty); ty += 78; } x.font = KAI(40); ty -= 10; for (const l of noteL) { x.fillText(l, 84, ty); ty += 54; }
  x.save(); x.translate(880, y + 112); x.rotate(-0.1); x.textAlign = 'center'; x.font = KAI(184); x.fillText(String(r.score.n), 0, 46); const w = Math.max(150, x.measureText(String(r.score.n)).width + 20); x.fillRect(-w / 2, 64, w, 5); x.fillRect(-w / 2, 76, w, 5); x.restore();
  x.save(); x.translate(896, y + markH - 22); x.rotate(0.12); x.font = KAI(50); x.textAlign = 'center'; const sw2 = x.measureText(stamp).width + 46; x.strokeStyle = RED; x.lineWidth = 6; rr(x, -sw2 / 2, -50, sw2, 72, 12); x.stroke(); x.fillText(stamp, 0, 4); x.restore();
  // 最下面：這一篇的紀錄、網址（LINE 裡的圖不能點，所以網址要大到看得清楚）
  const fy = H - 58, fit = (t, px, wt, max = W - 168) => { x.font = SANS(px, wt); const m = x.measureText(t).width; if (m > max) x.font = SANS(Math.floor(px * max / m), wt); }; x.textAlign = 'left'; x.fillStyle = GREY; if (fig) { fit(fig, 33, 500); x.fillText(fig, 84, fy - 106); } fit(foot, 33, 500); x.fillText(foot, 84, fy - 56); x.fillStyle = INK; fit('換你寫一篇 → ' + site(), 38, 700); x.fillText('換你寫一篇 → ' + site(), 84, fy);
  const url = c.toDataURL('image/jpeg', 0.88); let file = null; try { const blob = await new Promise(q => c.toBlob(q, 'image/jpeg', 0.88)); if (blob && typeof File === 'function') file = new File([blob], '假如我是一隻蟑螂.jpg', { type: 'image/jpeg' }); } catch { /* 有的瀏覽器做不出檔案，就只給圖 */ }
  return { url, file, canvas: c };
}
