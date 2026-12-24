// 收集遊戲裡用到的每一個中文字，字型只下載這些字（整套字型有好幾 MB）。node tools/chars.mjs 會印出字數
import { readFileSync, writeFileSync } from 'node:fs';
const root = new URL('..', import.meta.url), FILES = ['index.html', 'js/main.js', 'js/hud.js', 'js/lines.js', 'js/ends.js', 'js/essay.js', 'js/game.js', 'js/gran.js', 'js/config.js', 'js/draw.js', 'js/powers.js', 'js/card.js', 'js/map.js'];
export function chars() {
  const s = new Set('0123456789.／/%'); for (const f of FILES) { const t = readFileSync(new URL(f, root), 'utf8').replace(/^\s*\/\/.*$/gm, '').replace(/\s{2,}\/\/ .*$/gm, '').replace(/<!--[\s\S]*?-->/g, ''); for (const c of t) if (/[\u3000-\u30ff\u3400-\u9fff\uff00-\uffef…—‼「」『』]/u.test(c)) s.add(c); } return [...s].sort().join('');
}
// 一次要太多字（網址超過七千多個字元）Google 會不理你、整套丟過來，所以切成幾包；每一包自己知道管哪些字，瀏覽器會自己拼起來
const PACK = 540, URL0 = 'https://fonts.googleapis.com/css2?family=Iansui&display=swap&text=';
export const links = () => { const c = [...chars()], out = []; for (let i = 0; i < c.length; i += PACK) out.push(URL0 + encodeURIComponent(c.slice(i, i + PACK).join(''))); return out; };
if (process.argv[1]?.endsWith('chars.mjs')) { const c = chars(); console.log([...c].length, '個字，分成', links().length, '包，網址最長', Math.max(...links().map(u => u.length))); if (process.argv[2] === 'show') console.log(c); }
// 把網址寫進 index.html（<!--font--> 和 <!--/font--> 中間）
export function write() { const p = new URL('index.html', root), t = readFileSync(p, 'utf8'), tags = links().map(u => `<link class="font" rel="stylesheet" media="print" onload="this.media='all'" href="${u.replace(/&/g, '&amp;')}">`).join('\n'), n = t.replace(/<!--font-->[\s\S]*?<!--\/font-->/, `<!--font-->\n${tags}\n<!--/font-->`); if (n !== t) writeFileSync(p, n); return n !== t; }
if (process.argv[2] === 'write') console.log(write() ? '字型網址更新了' : '字型網址沒有變');
