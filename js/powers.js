// 修辭卡：每天回家三張挑一張。卡片上是修辭的名字、一句例句、效果。
// 用出來的時候，例句會寫進作文（紅筆圈起來），老師加一分。效果寫在 game.js、gran.js 裡，找卡片的 id 就找得到。
// short：寫在稿紙條上的（最多 14 格）；line：寫進作文的；more：第二次、第三次用的時候換一句；beats：剋哪一種麻煩；daily：一天只能用一次
export const CARDS = [
  { id: 'ask', name: '設問', short: '拖鞋會打到我嗎？', line: '拖鞋會打到我嗎？不會。', more: [['阿嬤看得到我嗎？', '阿嬤看得到我嗎？看不到。'], ['我會怕嗎？才不怕。', '我會怕嗎？我才不怕，我只是腳在抖。']], does: '拖鞋的影子多停一下才打下來' },
  { id: 'wow', name: '感嘆', short: '好險啊！', line: '好險啊！', more: [['哇，風好大啊！', '哇，風好大啊！'], ['天啊，我還活著！', '天啊，我還活著！']], does: '差一點被打到以後，3 秒內跑得飛快' },
  { id: 'rep', name: '類疊', short: '我跑啊跑，跑啊跑。', line: '我跑啊跑，跑啊跑。', more: [['一塊磁磚又一塊磁磚。', '我跑過一塊磁磚，又跑過一塊磁磚。'], ['腳一直動、一直動。', '我的腳一直動、一直動、一直動。']], does: '一直跑會越跑越快，在白霧裡也不會變慢', beats: 'spray' },
  { id: 'shell', name: '借代', short: '藍白色追著我跑。', line: '藍白色追著我跑。', more: [['老花眼鏡轉過來了。', '那副老花眼鏡又轉過來了。'], ['花布衫生氣了。', '花布衫生氣了。']], does: '脫一層殼替你挨一下，也能脫殼逃出蟑螂屋', beats: 'trap', daily: true },
  { id: 'sense', name: '摹寫', short: '我聞到滷肉香，聽到拖鞋聲。', line: '我聞到滷肉香，聽到拖鞋聲。', more: [['地板冰冰，醬油鹹鹹。', '地板冰冰的，醬油的味道鹹鹹的。'], ['啪噠啪噠，拖鞋走路。', '我聽到啪噠啪噠，那是拖鞋在走路。']], does: '聲音停了以後，阿嬤慢 1 秒才回頭' },
  { id: 'small', name: '映襯', short: '阿嬤很大，我很小。', line: '阿嬤很大，我很小。', more: [['她腳步重，我腳步輕。', '阿嬤的腳步很重，我的腳步很輕。'], ['廚房很亮，我這裡暗。', '廚房很亮，我躲的地方很暗。']], does: '身體變小：圈圈小一號，掃把掃不到你', beats: 'broom' },
  { id: 'chain', name: '頂真', short: '桌上有碗，碗裡有飯。', line: '我飛到桌上，桌上有碗，碗裡有飯。', more: [['米變力氣，力氣變翅膀。', '我吃了米，米變成力氣，力氣變成翅膀。'], ['米旁有我，我後有阿嬤。', '地上有米，米旁邊有我，我後面有阿嬤。']], does: '每吃一口，翅膀少休息 5 秒', beats: 'water' },
  { id: 'like', name: '譬喻', short: '我像一顆黑棗。', line: '我像一顆黑棗。', more: [['我像一顆鈕扣。', '我像一顆掉在地上的鈕扣。'], ['我像一粒很大的芝麻。', '我像一粒很大的芝麻。']], does: '被追的時候不動 1 秒，她會以為你是黑棗', daily: true },
  { id: 'big', name: '誇飾', short: '我的翅膀有十公里那麼長。', line: '我的翅膀有十公里那麼長。', more: [['叫聲把屋頂掀開了。', '阿嬤的叫聲把屋頂掀開了。'], ['我飛得比飛機還要高。', '我飛得比飛機還要高。']], does: '飛起來嚇人的範圍兩倍大，她多叫 1 秒' },
  { id: 'wave', name: '擬人', short: '我站起來，跟阿嬤說早安。', line: '我站起來，跟阿嬤說早安。', more: [['我跟阿嬤敬禮。', '我舉起一隻腳，跟阿嬤敬禮。'], ['我鞠躬說打擾了。', '我跟阿嬤鞠躬，說打擾了。']], does: '被看到的時候揮揮手，她會愣住 2 秒', daily: true },
];
export const CARD = Object.fromEntries(CARDS.map(c => [c.id, c]));
// 從還沒有的卡片裡抽 n 張；next：明天的新麻煩，剋得了它的那一張一定在裡面（挑能力才有意義）
export function deal(own, n = 3, next = null, rand = Math.random) {
  const left = CARDS.filter(c => !own.includes(c.id)), out = [], must = next && left.find(c => c.beats === next); if (must) out.push(must);
  const rest = left.filter(c => c !== must); while (out.length < n && rest.length) out.push(rest.splice(Math.floor(rand() * rest.length), 1)[0]);
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; } return out;
}
