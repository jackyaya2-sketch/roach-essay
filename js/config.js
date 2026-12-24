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
  gran: {
    speed: 86, walk: 62, reach: 74, reachUp: 205, listen: 2.5, lose: 6, scream: 1.5, rage: 6, rageSpeed: 1.3,
    see: 310, fov: 78, busyFov: 46, safeStart: 15, eye: 146,
  },
  see: { still: 0.045, walk: 0.5, run: 1, fly: 1.5, dark: 0.55, rate: 2.5, fade: 0.2 },   // 她多容易看到你
  hear: { run: 95, land: 60, fly: 150, rate: 0.55 },
  hunger: { full: 90, start: 0.62, low: 14 },      // 鉛筆寫多久會用完
  // 每一天：影子多久才打下來、刀聲停多久才回頭、回頭看多久、中間做家事多久、會不會往你要跑的方向打、眼睛多利
  days: [
    { date: '臘月十六', name: '尾牙', left: 13, dish: 'powder', warn: 1.2, cue: 0.95, look: [1.5, 2.0], busy: [5.5, 8], lead: 0, eye: 0.85, throws: false },
    { date: '臘月十八', name: '辦年貨', left: 11, dish: 'melon', warn: 1.1, cue: 0.8, look: [1.7, 2.3], busy: [5, 7.5], lead: 0.35, eye: 1.05, throws: true },
    { date: '臘月廿一', name: '灌香腸', left: 8, dish: 'sausage', warn: 1.05, cue: 0.7, look: [1.8, 2.6], busy: [4.5, 7], lead: 0.6, eye: 1.2, throws: true },
  ],
  essay: { strip: 14, speed: 17, hold: 1.25, perDay: 7, noRepeat: 5, idle: 12 },   // 稿紙條 14 格、每秒寫幾個字、一句最少停多久
  score: { base: 48, day: 8, dish: 2, scare: 3, scareMax: 3, gemMax: 9 },
  DONATE_URL: '',
  SITE_URL: 'https://jackyaya2-sketch.github.io/roach-essay/',
};
