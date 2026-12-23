// 收集遊戲裡用到的每一個中文字，字型只下載這些字（整套字型有好幾 MB）。node tools/chars.mjs 會印出字數
import { readFileSync, writeFileSync } from 'node:fs';
const root = new URL('..', import.meta.url), FILES = ['index.html', 'js/main.js', 'js/hud.js', 'js/lines.js', 'js/ends.js', 'js/essay.js', 'js/game.js', 'js/gran.js', 'js/config.js', 'js/draw.js'];
export function chars() {
  const s = new Set('0123456789.／/%'); for (const f of FILES) { const t = readFileSync(new URL(f, root), 'utf8').replace(/^\s*\/\/.*$/gm, '').replace(/\s{2,}\/\/ .*$/gm, '').replace(/<!--[\s\S]*?-->/g, ''); for (const c of t) if (/[\u3000-\u30ff\u3400-\u9fff\uff00-\uffef…—‼「」『』]/u.test(c)) s.add(c); } return [...s].sort().join('');
}
export const link = () => 'https://fonts.googleapis.com/css2?family=Iansui&display=swap&text=' + encodeURIComponent(chars());
if (process.argv[1]?.endsWith('chars.mjs')) { const c = chars(); console.log([...c].length, '個字，網址長度', link().length); if (process.argv[2]) console.log(c); }
// 把網址寫進 index.html
export function write() { const p = new URL('index.html', root); const t = readFileSync(p, 'utf8'), n = t.replace(/(<link id="font"[^>]*href=")[^"]*"/, (_, a) => a + link().replace(/&/g, '&amp;') + '"'); if (n !== t) writeFileSync(p, n); return n !== t; }
if (process.argv[2] === 'write') console.log(write() ? '字型網址更新了' : '字型網址沒有變');
