# 假如我是一隻蟑螂

**點這裡直接玩：https://jackyaya2-sketch.github.io/roach-essay/**

手機、電腦都可以，不用安裝。

![假如我是一隻蟑螂](assets/share.jpg)

作文題目是「假如我是一隻蟑螂」。你住在阿嬤家的冰箱底下，快過年了，要把好料搬回家。你怎麼玩，作文就怎麼寫。被拖鞋打到，作文就寫到這裡，小瑋老師會改分數。

## 怎麼玩

|  | 手機 | 電腦 |
|---|---|---|
| 跑 | 左手拇指按住往前推 | WASD 或方向鍵 |
| 慢慢走 | 輕輕推 | 按住 Shift |
| 飛、爬上去 | 右下角的按鈕 | 空白鍵 |
| 看旁邊 | 右手滑 | 滑鼠拖曳 |
| 裝死 | 放開手 | 放開鍵盤 |

- 跟著黃色箭頭走，拿到菜再搬回冰箱底下。
- 阿嬤回頭的時候不要動。
- 你看到的就是蟑螂看到的。腳下突然變暗，表示拖鞋要打下來了，往亮的地方跑。
- 容易暈的話，在右上角的暫停裡打開「減少晃動」。

現在是第一階段的試玩版，只有前三天，聲音是暫時的。

## 在自己的電腦上跑

需要 [Node.js](https://nodejs.org/)。

```bash
node tools/serve.mjs
```

打開 http://localhost:8093/ 就能玩。同一個 Wi-Fi 的手機，可以開畫面上印出來的另一個網址。

## 檔案在哪裡

| 資料夾 | 內容 |
|---|---|
| `js/` | 遊戲程式。要調難度，改 `config.js`；要改句子，改 `lines.js` 和 `ends.js` |
| `assets/` | 事先算好的光線、封面圖 |
| `tools/` | `bake.mjs` 重算光線（改過廚房擺設要重跑）、`bots.mjs` 讓機器人試玩幾百局、`build.mjs` 打包、`signs.html` 檢查各種螢幕大小的路標會不會疊到東西、`soak.html` 讓機器人在手機瀏覽器裡一直玩，看會不會當機 |
| `docs/` | 打包好的版本，網頁就是用這裡的檔案 |

## 用到的東西

- [three.js](https://threejs.org/)，MIT 授權
- [芫荽 Iansui](https://github.com/ButTaiwan/iansui) 字型，SIL Open Font License，從 Google Fonts 載入
