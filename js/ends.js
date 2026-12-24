// 結尾（第二階段 18 種）、小瑋老師的評語、分數。when 由上往下比對，第一個符合的就是這次的結尾（越特別的放越前面）。
import { CONFIG as C } from './config.js';
const S = C.score;
export const ENDS = [
  { id: 'feast', name: '吃到年夜飯', good: true, when: d => d.how === 'finish', line: () => '我吃到一口魚，跟我想的一樣好吃。', say: ['感人。但老師今晚不敢關燈睡覺。', '年年有餘，你吃的就是那個餘。', '從尾牙寫到除夕，首尾呼應，很完整。', '家和萬事興。請打掃冰箱底下。'] },
  { id: 'late', name: '沒趕上開飯', when: d => d.how === 'late', line: () => '大家開動了。我在冰箱底下，聽他們吃得很開心。', say: ['結尾很安靜，老師讀了兩次。', '沒有吃到魚，可是寫到了年夜飯。', '遲到要寫悔過書，這一篇就算是。', '年年有餘，明年還有。'] },
  { id: 'starve', name: '餓死', when: d => d.how === 'starve', line: () => '我的肚子叫了一整天，後來它就不叫了。', say: ['內容空洞，肚子也是。', '粒粒皆辛苦，你一粒都沒吃。', '巧婦難為無米之炊，蟑螂也是。', '老師請你吃便當，下次早點說。'] },
  { id: 'pot', name: '滷鍋', when: d => d.how === 'pot', line: () => '滷汁很溫暖，我決定住下來。', say: ['很入味。老師今天中午吃素。', '請不要把自己寫成配料。', '這一鍋，老師和阿嬤都不敢吃了。', '主角融入環境，融入得太徹底。'] },
  { id: 'trap', name: '蟑螂屋', when: d => d.stuck, line: () => '裡面已經有三位同學，他們說：歡迎。', say: ['內容停滯不前。', '黏著度很高，可惜黏的是你。', '路邊的房子不要隨便進去。', '結尾很有歸屬感，老師有點難過。'] },
  { id: 'spray', name: '殺蟲劑', when: d => d.how === 'spray', line: () => '阿嬤變成了兩個，兩個都很生氣。', say: ['氣氛營造得太濃，老師有點嗆。', '請先離開現場，再寫心得。', '憋氣的時間可以再練習。', '香水的描寫很逼真，老師打了噴嚏。'] },
  { id: 'boil', name: '滾水', when: d => d.how === 'boil', line: () => '我洗了人生中最熱的一次澡。', say: ['有溫度的文章。', '洗澡請先試水溫。', '熱情洋溢，過於洋溢。', '這一篇很燙手，老師改得很快。'] },
  { id: 'broom', name: '掃把', when: d => d.how === 'broom', line: () => '阿嬤把我掃出門外，還跟我說再見。', say: ['有禮貌的結尾。', '被掃地出門，成語用對了。', '除舊布新，你是舊的那一個。', '出門記得帶翅膀。'] },
  { id: 'greet', name: '跟阿嬤打招呼', when: d => d.rage, line: () => '我只是想靠近一點，跟她說新年快樂。', say: ['想像力豐富，請家長到校一趟。', '打招呼請保持社交距離。', '聲音的描寫很好，隔壁班都聽到了。', '熱情是優點，對象要選對。'] },
  { id: 'door', name: '家門口', when: d => d.homeDist < 55, line: () => '我看到我家的門了。它離我只有一點點。', say: ['只差一步，老師也覺得可惜。', '遠方的家，寫得很近。', '結尾停在門口，留下想像空間。', '感人，但沒有加分。'] },
  { id: 'greedy', name: '不放手', when: d => d.carry, line: d => `我抱著${d.dish}，到最後都沒有放手。`, say: ['捨不得，是這篇的主題。', '取捨是一輩子的功課。', '東西阿嬤撿回去了，沒有浪費。', '把吃的看得比命重，老師懂。'] },
  { id: 'wall', name: '貼在牆上', when: d => d.side, line: d => (d.place === 'fridge' ? '現在我是冰箱門上的一個磁鐵。' : '現在我是牆上的一朵花。'), say: ['很有立體感。', '平面設計有天分。', '掛起來的作品，通常要先裱框。', '老師沒有拿給美術老師看。'] },
  { id: 'dish', name: '一道菜', when: d => d.place === 'table' || d.place === 'counter' || d.place === 'board', line: () => '我站在菜的旁邊，變成了一道菜。', say: ['餐桌禮儀待加強。', '色香味俱全，老師不敢看。', '請不要把自己寫進菜單。', '老師今天中午吃素。'] },
  { id: 'throw', name: '飛來的拖鞋', when: d => d.how === 'throw', line: () => '我以為我跑得比拖鞋快。', say: ['自信是好事，要適量。', '轉折來得太突然。', '請算出拖鞋的速度，並寫出單位。', '拖鞋的描寫很生動，可惜只有一次。'] },
  { id: 'under', name: '桌子底下', when: d => d.under, line: () => '我以為桌子底下比較安全。', say: ['地震要躲桌下，阿嬤不行。', '防災觀念正確，對象錯誤。', '場景選得好，躲得不夠裡面。', '桌子盡力了。'] },
  { id: 'pilot', name: '降落地點', when: d => d.landed < 1.2, line: () => '我剛剛才降落，還沒有跟空姐說謝謝。', say: ['降落地點請事先規劃。', '文章有起飛，沒有著落。', '著地的部分寫得太用力。', '下次請選靠走道的位子。'] },
  { id: 'dead', name: '裝死', when: d => d.still > 0.7, line: () => '我以為只要不動，她就看不到我。', say: ['裝死裝得太像了。', '演技滿分，劇情零分。', '請分清楚裝死和等死。', '不動如山，山也被打了。'] },
  { id: 'short', name: '才剛開始', when: d => d.time < 14, line: () => '我的作文才剛開始。', say: ['開門見山，山是拖鞋。', '字數不足。', '短，但是有力。', '這篇是老師今天改得最快的一篇。'] },
  { id: 'slap', name: '藍白拖', when: () => true, line: () => '我抬起頭，看到天空是藍白色的。', say: ['結尾太倉促。', '結尾很有壓迫感。', '文章寫得很平，人物也是。', '首尾呼應：開頭有拖鞋，結尾也有。', '天空的顏色觀察入微。'] },
];
export const pickEnd = d => ENDS.find(e => e.when(d));
// 老師會看你怎麼玩：挑一個最誇張的來說
export function remark(s) {
  const all = [];
  if (s.eat >= 5) all.push([s.eat / 6, `全文共出現 ${s.eat} 次「吃」。`]);
  if (s.fly >= 2) all.push([s.fly / 2.2, `你一共飛了 ${s.fly} 次。老師數過了。`]);
  if (s.scare >= 1) all.push([s.scare * 1.3, `你嚇到阿嬤 ${s.scare} 次，請自己去道歉。`]);
  if (s.near >= 2) all.push([s.near / 2.4, `你躲過 ${s.near} 次拖鞋，體育成績不錯。`]);
  if (s.stillT >= 14) all.push([s.stillT / 16, `中間有 ${Math.round(s.stillT)} 秒都在發呆，老師也跟著發呆。`]);
  if (s.up >= 180) all.push([s.up / 260, `你總共爬了 ${(s.up / 100).toFixed(1)} 公尺。有戴帽子，很好。`]);
  if (s.seen === 0 && s.time > 25) all.push([2, '全文沒有被發現一次，老師一度以為你缺交。']);
  if (s.figs >= 3) all.push([s.figs / 2.2, `你用了 ${s.figs} 次修辭，老師圈得手很痠。`]);
  if (s.traps >= 2) all.push([s.traps * 1.1, `你走進蟑螂屋 ${s.traps} 次。第二次是為什麼？`]);
  if (s.fogT >= 5) all.push([s.fogT / 4, `你在白霧裡待了 ${Math.round(s.fogT)} 秒，憋氣可以參加校隊。`]);
  if (s.late >= 2) all.push([s.late * 0.9, `這一篇補交了 ${s.late} 次，老師的紅筆快沒水了。`]);
  if (s.eat === 0 && s.time > 20) all.push([1.2, '全文沒有提到吃，老師有點擔心你。']);
  all.sort((a, b) => b[0] - a[0]);
  return all.length ? all[0][1] : ['字很整齊，可是格子外面有腳印。', '請不要在作業簿上留下腳印。', '字跡工整，六隻手一起寫的嗎？'][Math.floor(Math.random() * 3)];
}
export function score(s) { const n = Math.max(0, Math.min(100, S.base + S.day * s.days + S.dish * s.dishes + S.scare * Math.min(S.scareMax, s.scare) + S.fig * Math.min(S.figMax, s.figs) - S.late * s.late)); return { n, grade: n < 60 ? '丁' : n < 70 ? '丙' : n < 80 ? '乙' : n < 90 ? '甲' : '優', stamp: s.late ? '補交' : n < 60 ? '重寫' : n < 70 ? '及格' : n < 80 ? '有進步' : n < 90 ? '佳作' : '優' }; }
