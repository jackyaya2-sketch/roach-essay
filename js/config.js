// 所有可以調的數字都在這裡。長度是公分、時間是秒、速度是每秒公分。
export const CONFIG = {
  roach: {
    run: 44, walk: 15, accel: 9,          // 跑、慢走、多快跟上搖桿
    carry: 0.78, climb: 0.85,             // 搬菜、爬牆時的速度倍率
    fly: 3, flyCool: 12, flySpeed: 82, flyUp: 66, flyDown: 26, flyMin: 0.5, wobble: 0.38,   // 飛 3 秒、休息 12 秒、會歪
    fallMax: 125, gravity: 420,           // 掉下來像落葉，不會受傷
    size: 1.7, tall: 2.7,
  },
  cam: {                                  // 第一視角：眼睛離地 2 公分
    eye: 2.0, fov: 84, runFov: 5, flyFov: 10, spin: 15,        // 跑起來、飛起來視野會張開一點；轉身一秒最多轉幾弧度
    danger: { up: 1.5, down: 0.2, fov: 12, time: 0.15 },       // 拖鞋的影子罩住你：抬頭、張大眼睛，看得到圈圈的邊
    dive: { back: 10.5, up: 6.2, time: 1.0 },                  // 每天開場從背後鑽進眼睛裡
  },
  slipper: { ring: 12.5, kill: 10.6, recover: 0.6, draw: 0.55, throwMin: 1.25 },   // 圓圈半徑、真正會打到的範圍、收手、抽拖鞋
  spray: { shake: 0.95, r: 44, life: 8, deadly: 4, slow: 0.55, gap: 9, puffLife: 5.5 },   // 搖多久才噴、白霧多大、留多久、憋氣幾秒、霧裡多慢、隔多久才再噴；puffLife＝噴蒼蠅的霧比較薄，留比較短
  trap: { w: 5, l: 8.5, kicks: 7, hear: 170 },                                      // 蟑螂屋的半寬、半長（公分）、要掙扎幾下、掙扎聲傳多遠
  broom: { warn: 1.5, half: 42, len: 220, gap: 3.6, pan: 1.8, tidy: { warn: 1.7, half: 38, len: 200, n: 2 } },   // 掃把：先看到一條路多久、路多寬多長、被掃進畚箕後有幾秒可以飛出來。tidy＝大掃除那天她本來就在掃的路（每站掃 n 次）
  water: { warn: 1.1, r0: 12, r1: 56, grow: 1.3, hot: 2.0, gap: 6.5 },              // 滾水：倒下來前多久、一開始多大、最後多大、幾秒流到最大、之後還燙幾秒
  gran: {
    speed: 86, walk: 62, reach: 74, reachUp: 205, listen: 2.5, lose: 6, scream: 1.5, rage: 6, rageSpeed: 1.3,
    see: 310, fov: 78, busyFov: 46, safeStart: 15, eye: 146,
  },
  see: { still: 0.045, walk: 0.5, run: 1, fly: 1.5, dark: 0.55, rate: 2.5, fade: 0.2 },   // 她多容易看到你
  hear: { run: 95, land: 60, fly: 150, rate: 0.55 },
  hunger: { full: 90, start: 0.62, low: 14 },      // 鉛筆寫多久會用完
  // 每一天：影子多久才打下來、聲音停多久才回頭、回頭看多久、中間做家事多久、會不會往你要跑的方向打、眼睛多利
  // jobs：這一天做哪些家事（map.js 的 CHORES）。throws 丟拖鞋、spray 殺蟲劑、traps 蟑螂屋幾個、broom 掃把、water 滾水
  days: [
    { date: '臘月十六', name: '尾牙', left: 13, dish: 'powder', warn: 1.2, cue: 0.95, look: [1.5, 2.0], busy: [5.5, 8], lead: 0, eye: 0.85, doze: true },
    { date: '臘月十八', name: '辦年貨', left: 11, dish: 'melon', warn: 1.1, cue: 0.8, look: [1.7, 2.3], busy: [5, 7.5], lead: 0.35, eye: 1.05, throws: true },
    { date: '臘月廿一', name: '灌香腸', left: 8, dish: 'sausage', warn: 1.05, cue: 0.7, look: [1.8, 2.6], busy: [4.5, 7], lead: 0.6, eye: 1.2, throws: true, spray: true, puff: [11, 14], puffAt: [-140, -132] },   // puff＝每隔幾秒走到冰箱前面（puffAt）噴一下香腸旁邊的蒼蠅
    { date: '臘月廿四', name: '送神', left: 5, dish: 'ball', warn: 1.02, cue: 0.7, look: [1.8, 2.6], busy: [4.5, 7], lead: 0.6, eye: 1.2, throws: true, spray: true, traps: 2 },
    { date: '臘月廿五', name: '大掃除', left: 4, dish: 'move', warn: 1.02, cue: 0.6, look: [1.2, 1.7], busy: [1.8, 3.2], lead: 0.5, eye: 1.1, broom: true, jobs: ['sw1', 'sw2', 'sw3', 'sw4'], loop: true, swap: true },
    { date: '臘月廿六', name: '炊粿', left: 3, dish: 'cake', warn: 1.0, cue: 0.7, look: [1.8, 2.6], busy: [4.5, 7], lead: 0.6, eye: 0.62, fog: true, water: true, traps: 2, jobs: ['steam', 'wash', 'chop'] },
    { date: '臘月廿七', name: '孫子回來', left: 2, dish: 'cookie', warn: 0.98, cue: 0.65, look: [1.9, 2.7], busy: [4.5, 6.5], lead: 0.7, eye: 1.25, throws: true, spray: true, traps: 3 },
    { date: '臘月廿八', name: '小年夜', left: 1, dish: 'pork', warn: 0.98, cue: 1.0, look: [2.0, 2.8], busy: [8, 12], lead: 0.7, eye: 0.6, dark: true, throws: true, spray: true, traps: 2, jobs: ['tv'] },
    { date: '臘月廿九', name: '除夕', left: 0, dish: 'fish', warn: 0.95, cue: 0.65, look: [1.6, 2.2], busy: [3, 4.5], lead: 0.75, eye: 1.25, timer: 100, throws: true, spray: true, traps: 2, jobs: ['stew', 'serve'], swap: true },
  ],
  essay: { strip: 14, speed: 17, hold: 1.25, perDay: 7, noRepeat: 5, idle: 12 },   // 稿紙條 14 格、每秒寫幾個字、一句最少停多久
  score: { base: 50, day: 3, dish: 1, scare: 2, scareMax: 4, fig: 1, figMax: 7, late: 4 },   // 有交就 50 分；一天 3、一道菜 1、嚇阿嬤一次 2（最多 4 次）、修辭用出來一次 1（最多 7）；補交一次扣 4
  DONATE_URL: '',
  SITE_URL: 'https://jackyaya2-sketch.github.io/roach-essay/',
};
