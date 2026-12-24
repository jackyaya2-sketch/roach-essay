// 主程式：標題 → 開場（只有第一次）→ 九天（每天回家挑一張修辭卡）→ 結局。規則在 game.js、畫面在 view.js
import { CONFIG as C } from './config.js';
import { Game, ENDS, TROUBLE } from './game.js';
import { inLane } from './gran.js';
import { CARD, deal } from './powers.js';
import { View } from './view.js';
import { Input } from './input.js';
import { Hud } from './hud.js';
import { drawCard, shareText } from './card.js';
import * as S from './sound.js';
import './nozoom.js';
const $ = s => document.querySelector(s), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wait = ms => new Promise(r => setTimeout(r, ms)), NUM = '一二三四五六七八九';
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('roach-' + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('roach-' + k, JSON.stringify(v)); } catch { /* 無痕模式不能存，照玩 */ } } };
const opt = { calm: matchMedia('(prefers-reduced-motion: reduce)').matches ? '1' : '0', mute: '0', ...store.get('opt', {}) }, game = new Game({ recent: store.get('recent', []) }), view = new View($('#view')), input = new Input($('#pad'), $('#joy'), $('#fly')), hud = new Hud(red => S.play(red ? 'red' : 'pencil'));
const buzz = n => { if (navigator.userActivation?.hasBeenActive ?? true) navigator.vibrate?.(n); };
let state = 'title', t = 0, dead = 0, homeT = 0, slow = 1, fear = 0, ready = false, stepT = 0, back = 'title', titleT = 1, freeze = 0, typing = null, photo = null, card = null;
const show = (id, on = true) => { $(id).hidden = !on; }, screen = id => { for (const s of ['#title', '#intro', '#dayend', '#over', '#menu', '#share']) show(s, s === id); };
function apply() { delete opt.cam; view.cam.calm = opt.calm === '1'; S.setMute(opt.mute === '1'); for (const g of document.querySelectorAll('.seg')) for (const b of g.children) b.classList.toggle('on', b.dataset.v === opt[g.dataset.k]); store.set('opt', opt); }
for (const g of document.querySelectorAll('.seg')) g.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; opt[g.dataset.k] = b.dataset.v; apply(); S.play('button'); });
const saved = () => { const s = store.get('save', null); return s && s.v === 2 && s.day > 0 && s.day < C.days.length ? s : null; };

// ---------- 流程 ----------
function play(on = true) { state = on ? 'play' : state; input.enabled = on; input.clear(); show('#hud', on); }
// how：start 從頭、again 從死掉那天接著寫、next 下一天、load 讀存檔
function begin(how = 'start', sv = null) {
  screen(null); if (how === 'start') game.start(); else if (how === 'again') game.again(); else if (how === 'load') game.load(sv); else game.next(); store.set('save', game.save());
  dead = 0; homeT = 0; slow = 1; fear = 0; freeze = 0; photo = null; hud.reset(); hud.day(game.cfg); hud.cards(game.cards); hud.last = {}; events(); view.day(game.day, game); if (game.roach.carry) carry(game.roach.carry); view.cam.reset(0); view.cam.dive = 1; play(); today();
  const seen = store.get('moves', 0); $('#hud').classList.toggle('fresh', seen < 2); if (seen < 2 && game.day === 0) tip(matchMedia('(pointer:fine)').matches ? 'WASD 跑，空白鍵飛，滑鼠拖曳看旁邊' : '拇指按這裡，往上推');
}
const carry = key => { view.roach.carry(key ? view.plate(key, 'back') : null); view.self.carry(key ? view.plate(key, 'eyes') : null); };
// 每天一開始的大字：今天要搬什麼、今天要小心什麼
const WARN = [null, '今天阿嬤會把拖鞋丟過來', '看到她搖罐子，就離開那裡', '地上的小紙屋不要進去', '阿嬤在大掃除，家裡不能待', '她提水壺過來，就跑遠或爬高', '餅乾很重，抱著飛不動', '阿嬤就坐在旁邊，慢慢走', '100 秒內要拿到魚，阿嬤要來端菜了'];
let todayT = 0, todayMin = 0, todayKeep = false;
function today() { const d = game.dish, i = game.day, w = WARN[i] ? `<small class="warn">${WARN[i]}</small>` : ''; big(d.key === 'move' ? `把<b>家當</b>搬到米甕後面${w}` : d.key === 'fish' ? `開飯前把<b>魚</b>搬回家<small>${d.where}</small>${w}` : `把<b>${d.name}</b>搬回家<small>${d.where}${i ? '' : '，跟著黃色箭頭走'}</small>${w}`); todayT = w ? 5.2 : 3.6; todayMin = w ? 2.8 : 0; todayKeep = false; }
function big(html) { $('#today').innerHTML = `<span>${html}</span>`; $('#today').classList.add('on'); hud.big = $('#today span').getBoundingClientRect(); }   // 記住大字在哪裡，路標會自己讓開
// 只有前幾次會出現的大字
const HINT = { 'g:cue': ['別動！', 3], 'g:flies': ['阿嬤走過來了，別動！', 2], 'g:aim': ['往亮的地方跑！', 2], sweep: ['掃把來了，往旁邊跑！', 3], water: ['熱水！跑遠一點', 3], 'g:shake': ['要噴了，快離開！', 3] };
function hint(k) { const [text, max] = HINT[k], n = store.get('h' + k, 0); if (n >= max || game.roach.mode === 'fly') return; store.set('h' + k, n + 1); big(`<b>${text}</b>`); todayT = 1.2; todayMin = 0; todayKeep = true; }
let tipT = 0; function tip(s, d = 6) { $('#tip').textContent = s; $('#tip').classList.add('on'); tipT = d; }
async function intro() {
  state = 'intro'; screen('#intro'); const p = $('#intro .grid'), el = $('#intro'); let skip = false; const go = () => { skip = true; }; el.addEventListener('pointerdown', go); el.classList.remove('hit'); p.textContent = '';
  for (const [s, ms] of [['題目：假如我是一隻蟑螂\n', 420], ['　　假如我是一隻蟑螂，我會', 300], ['好好', 260]]) { for (const ch of s) { if (skip) break; p.textContent += ch; if (ch.trim()) S.play('pencil'); await wait(48); } if (!skip) await wait(ms); }
  S.play('whoosh'); await wait(skip ? 0 : 60); el.classList.add('hit'); await wait(150); S.play('slap'); buzz(60); await wait(420); el.removeEventListener('pointerdown', go); store.set('intro', 1); begin(); view.cam.shake(1);
}
// 三張修辭卡。list：卡片；day：明天是第幾天（0 起算）；done(id)：挑好了
function picks(list, day, done) {
  const box = $('#picks'), what = { spray: '殺蟲劑', trap: '蟑螂屋', broom: '掃把', water: '滾水' }[TROUBLE[day]]; box.innerHTML = ''; box.classList.remove('ready'); $('#dayend .pickt').hidden = !list.length; box.hidden = !list.length;
  for (const c of list) { const b = document.createElement('button'); b.className = 'card'; b.innerHTML = `<b>${c.name}</b><span>${c.does}</span>${c.beats && c.beats === TROUBLE[day] ? `<i>明天有${what}</i>` : ''}`; b.onclick = () => { if (!box.classList.contains('ready')) return; box.classList.remove('ready'); S.play('card'); buzz(20); done(c.id); }; box.append(b); }
  setTimeout(() => box.classList.add('ready'), 650);   // 剛到家手指還在按，先等一下才能挑
}
function finishDay() {   // 帶著菜回到家：看一下家裡，再看今天這一段，然後挑卡
  state = 'home'; input.enabled = false; show('#hud', false); homeT = 0.001; view.cam.snap = true; const moved = game.dish.key === 'move', last = game.phase === 'done'; if (!moved) carry(null); view.stock(game.got); S.play('home'); if (!last) store.set('save', game.saveNext());
  setTimeout(() => { if (state !== 'home') return; const d = game.cfg; screen('#dayend'); $('#dayend h2').textContent = `${d.date}　${d.name}`; $('#next').hidden = !last; type($('#dayend .lines'), game.essay.text[game.day] || ''); picks(last ? [] : game.offer(), game.day + 1, id => { clearInterval(typing); game.take(id); begin('next'); }); }, 1500);
}
// 上次寫到一半：先把昨天沒挑的卡挑完，再接著寫
function resume() {
  const sv = saved(); if (!sv) return; S.unlock(); S.play('button'); const list = sv.pick ? deal(sv.cards, 3, TROUBLE[sv.day]) : []; if (!list.length) { begin('load', sv); return; }
  const d = C.days[sv.day - 1], p = sv.essay.paras[sv.day - 1] || []; screen('#dayend'); $('#dayend h2').textContent = `${d.date}　${d.name}`; $('#next').hidden = true; clearInterval(typing); $('#dayend .lines').textContent = p.map(l => l.text).join(''); picks(list, sv.day, id => { sv.cards.push(id); sv.pick = false; begin('load', sv); });
}
function type(el, text, cps = 55) { clearInterval(typing); el.textContent = ''; const a = [...text]; let i = 0; const t0 = performance.now(); typing = setInterval(() => { const n = Math.min(a.length, Math.floor((performance.now() - t0) / 1000 * cps)); if (n > i) { el.textContent = a.slice(0, i = n).join(''); el.scrollTop = 1e6; S.play('pencil'); } if (i >= a.length) clearInterval(typing); }, 30); }
// 結局畫面：評語和按鈕一定要看得到，稿紙有幾格高就看剩下多少地方（4～14 格）
function fitOver() {
  if ($('#over').hidden) return; const box = $('#over .essay'), v = $('.vert'), mk = $('#over .mark'), say = $('#over .say'), keep = [...say.childNodes]; box.style.flex = box.style.height = v.style.height = mk.style.minHeight = '';
  if (over.full) { say.textContent = over.full[0]; const m = document.createElement('small'); m.textContent = over.full[1]; say.append(m); }   // 先用整段評語量高度，字才不會一邊寫一邊把按鈕往下推
  const c = parseFloat(getComputedStyle(v).fontSize) / 0.8, rows = clamp(Math.floor((box.clientHeight - 30) / c), 4, 14); mk.style.minHeight = mk.offsetHeight + 'px'; v.style.height = rows * c + 2 + 'px'; box.style.flex = 'none'; box.style.height = rows * c + 30 + 'px'; say.replaceChildren(...keep); box.scrollLeft = -1e6;
}
function over() {
  const r = game.result, good = r.end.good; photo = good ? view.snap(game, { home: 1 }, 1000, 520, 1.45) : view.snap(game, { fear: 0, dead: Math.max(dead, 0.6) });   // 最後一刻拍一張，分享圖卡要用
  state = 'over'; input.enabled = false; show('#hud', false); screen('#over'); const v = $('.vert'), found = new Set(store.get('ends', [])), fresh = !found.has(r.end.id); found.add(r.end.id); store.set('ends', [...found]); store.set('recent', game.essay.recent);
  if (good || !r.canGo) store.set('save', null); else { const s = game.save(); s.late = game.late + 1; s.stats.late = s.late; store.set('save', s); }   // 關掉再回來接著寫，一樣算補交
  v.innerHTML = ''; const h = document.createElement('p'); h.textContent = '　假如我是一隻蟑螂'; v.append(h); for (const para of game.essay.parts) { const p = document.createElement('p'); for (const q of para) { if (q.fig) { const e = document.createElement('em'); e.textContent = q.text; p.append(e); } else p.append(q.text); if (q.end) p.className = 'end'; } v.append(p); }
  const say = $('#over .say'), sc = $('#over .score'), st = $('#over .stamp'), thanks = store.get('thanks', 0), n = game.stats; say.textContent = ''; sc.style.visibility = st.style.visibility = 'hidden'; $('#over .score b').textContent = r.score.n; st.textContent = thanks && good ? '甲上' : r.score.stamp;
  $('#over .name').innerHTML = `結尾「${r.end.name}」${fresh ? '（第一次寫到）' : ''}　收集 ${found.size}／${ENDS.length} 種<br>寫到第${NUM[r.day]}天　搬回 ${r.got.length} 道菜　用了 ${n.figs} 次修辭　全文 ${game.essay.chars} 字`;
  const go = $('#goon'), ag = $('#again'); if (r.canGo) { ag.textContent = `從第${NUM[r.day]}天接著寫`; ag.dataset.how = 'again'; go.hidden = false; go.textContent = '從頭再寫一篇'; $('#over .cost').hidden = false; } else { ag.textContent = '再寫一篇'; ag.dataset.how = 'start'; go.hidden = true; $('#over .cost').hidden = true; }
  $('#donate').hidden = !C.DONATE_URL; over.full = [r.say, r.remark + '　小瑋老師']; fitOver(); requestAnimationFrame(() => { $('#over .essay').scrollLeft = -1e6; }); card = null; const data = { result: r, stats: n, chars: game.essay.chars, ends: found.size, total: ENDS.length, photo, stamp: st.textContent, cards: r.cards.map(id => CARD[id].name) }; drawCard(data).then(c => { if (state === 'over') card = c; }).catch(e => console.warn('圖卡畫不出來', e));
  const id = over.id = Math.random(); (async () => { const ok = () => over.id === id && state === 'over'; await wait(280); let s = ''; for (const c of r.say) { if (!ok()) return; say.textContent = s += c; S.play('red'); await wait(42); } const m = document.createElement('small'), by = document.createElement('span'); by.textContent = '小瑋老師'; by.style.whiteSpace = 'nowrap'; m.append(r.remark + '　', by); await wait(160); if (!ok()) return; say.append(m); S.play('red'); await wait(260); if (!ok()) return; for (const e of [sc, st]) { e.style.visibility = ''; e.classList.remove('slam'); void e.offsetWidth; e.classList.add('slam'); S.play('stamp'); await wait(240); if (!ok()) return; } })();
}
// 分享：手機能直接傳圖就直接傳；不能（LINE 裡面常常不行）就把圖放大，長按存起來
async function share() {
  S.play('paper'); const r = game.result; if (!r) return; const text = shareText(r, C.SITE_URL || location.href.split('?')[0]);
  if (card?.file && navigator.canShare?.({ files: [card.file] })) { try { await navigator.share({ files: [card.file], text }); return; } catch (e) { if (e?.name === 'AbortError') return; } }
  const img = $('#share img'); if (card) { img.src = card.url; $('#save').href = card.url; } show('#share .pic', !!card); show('#save', !!card); $('#line').href = 'https://line.me/R/share?text=' + encodeURIComponent(text); $('#share .hint').textContent = !card ? '圖卡做不出來，傳連結給朋友也可以' : /Line\//i.test(navigator.userAgent) ? '長按圖片存起來。存不了的話，點右上角用瀏覽器打開' : '長按圖片可以存起來'; $('#copy').textContent = '複製連結'; $('#copy').onclick = async () => { try { await navigator.clipboard.writeText(text); $('#copy').textContent = '複製好了'; } catch { prompt('把這段文字複製起來', text); } }; show('#share');
}
$('#start').onclick = () => { if (!ready) return; S.unlock(); S.play('button'); if (store.get('intro', 0)) begin(); else intro(); }; $('#cont').onclick = () => { if (ready) resume(); };
$('#next').onclick = () => { clearInterval(typing); S.play('paper'); if (game.phase === 'done') over(); };
$('#again').onclick = () => { S.unlock(); S.play('paper'); begin($('#again').dataset.how || 'start'); }; $('#goon').onclick = () => { S.play('paper'); begin('start'); };
$('#share-btn').onclick = share; $('#shut').onclick = () => { S.play('button'); show('#share', false); };
$('#donate').onclick = () => { S.play('button'); if (!C.DONATE_URL) return; window.open(C.DONATE_URL, '_blank', 'noopener'); store.set('thanks', 1); const st = $('#over .stamp'); st.textContent = '甲上'; st.classList.remove('slam'); void st.offsetWidth; st.classList.add('slam'); S.play('stamp'); };
const menu = () => { if (state === 'menu') return; back = state; state = 'menu'; input.enabled = false; input.clear(); show('#menu'); show('#restart', back === 'play'); $('#resume').textContent = back === 'play' ? '繼續寫' : '好了'; $('#menu h2').textContent = back === 'play' ? '休息一下' : '設定'; };
$('#pause').onclick = menu; $('#opt').onclick = () => { S.unlock(); menu(); }; $('#resume').onclick = () => { S.unlock(); show('#menu', false); state = back; if (back === 'play') { input.enabled = true; last = performance.now(); } }; $('#restart').onclick = () => { S.play('paper'); show('#menu', false); begin('start'); };
addEventListener('keydown', e => { if (e.code === 'Escape') { if (!$('#share').hidden) $('#shut').click(); else if (state === 'play') menu(); else if (state === 'menu') $('#resume').click(); } else if (/^(Digit|Numpad)[123]$/.test(e.code) && !$('#dayend').hidden) $('#picks').children[+e.code.slice(-1) - 1]?.click(); else if (e.code === 'Enter' || e.code === 'Space') { const b = { title: '#start', home: '#next', over: '#again' }[state]; if (b && !$(b).hidden && !$(b).closest('.screen').hidden && $('#share').hidden && document.activeElement?.tagName !== 'BUTTON') { e.preventDefault(); $(b).click(); } } });
document.addEventListener('visibilitychange', () => { S.pause(document.hidden); if (document.hidden && state === 'play') menu(); }); addEventListener('resize', () => { view.resize(); if (hud.big) hud.big = $('#today span').getBoundingClientRect(); fitOver(); }); for (const n of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(n, () => S.unlock(), { capture: true, passive: true }); $('#view').addEventListener('webglcontextrestored', () => view.relight());

// ---------- 規則發生的事 → 聲音、碎屑、震動 ----------
const CRUMB = { rice: '#fffdf4', peanut: '#e0ab64', sausage: '#c2473a', onion: '#8fd05a', seed: '#4a3f3a', shrimp: '#f29a76', crumb: '#d9a560' };
function events() {
  const r = game.roach, g = game.gran, V = view, near = (x, z) => Math.hypot(x - r.p.x, z - r.p.z);
  for (const e of game.events) {
    const t = e.type; if (t === 'eat') { S.play('eat'); const f = e.food; V.food.burst(f.x * 0.01, f.y * 0.01 + 0.006, f.z * 0.01, 7, CRUMB[f.type], { speed: 0.13, up: 0.32, size: 1.7 }); V.self.grab = 1; }
    else if (t === 'dish') { S.play('dish'); carry(e.key); V.self.grab = 1; buzz(30); } else if (t === 'home') { if (game.phase !== 'done') finishDay(); }
    else if (t === 'talk') { $('#talk').innerHTML = ''; const s = document.createElement('span'); s.textContent = e.text; $('#talk').append(s); $('#talk').classList.add('on'); hud.said = 1.6; if (!['scream', 'rage', 'alarm', 'shake', 'sweep', 'pour'].includes(e.key)) S.play(e.key === 'notice' ? 'huh' : 'mumble'); } else if (t === 'hungry') S.play('low'); else if (t === 'near') { S.play('near'); slow = 0.32; buzz(25); }
    else if (t === 'r:step') S.play('tick'); else if (t === 'r:land') { S.play('land'); V.roach.sq = 1; if (e.hard > 40) V.food.burst(r.p.x * 0.01, r.p.y * 0.01, r.p.z * 0.01, 8, '#d8cfbf', { flat: true, speed: 0.22, up: 0.05, size: 3 }); } else if (t === 'r:hop' || t === 'r:climb') S.play('hop'); else if (t === 'r:cling') { S.play('cling'); V.roach.sq = 1; } else if (t === 'r:fly') S.play('whoosh'); else if (t === 'r:tired') { S.play('tired'); tip('翅膀還在休息', 1.2); } else if (t === 'r:heavy') { S.play('tired'); tip('餅乾太重，飛不動', 1.4); }
    else if (t === 'g:notice') S.play('notice'); else if (t === 'g:alarm') S.play('alarm'); else if (t === 'g:scream') { S.play('scream'); V.cam.shake(0.6); } else if (t === 'g:rage') S.play('rage'); else if (t === 'g:lost') S.play('gone');
    else if (t === 'g:cue' || t === 'g:flies') hint(t); else if (t === 'g:aim') { const h = e.slip.how; if (h === 'sweep') { if (inLane(e.slip, r.p, 30) && r.p.y < 6) hint('sweep'); S.play('raise', near(g.x, g.z)); } else if (h === 'water') { hint('water'); S.play('kettle'); } else hint(t); }
    else if (t === 'g:slap') { S.play('slap'); const d = Math.hypot(e.c.x - r.p.x, e.c.y - r.p.y, e.c.z - r.p.z); V.cam.shake(clamp(1.15 - d / 160, 0.15, 1)); V.food.burst(e.c.x * 0.01, e.c.y * 0.01, e.c.z * 0.01, 16, '#e6ddcc', { flat: true, speed: 0.62, up: 0.12, size: 7, life: 0.5 }); buzz(e.hit ? 90 : 35); }
    // 第二階段的新東西
    else if (t === 'g:shake') { S.play('shake'); if (!e.routine || Math.hypot(g.guard.x - r.p.x, (g.guard.y + 10 - r.p.y) * 0.8, g.guard.z - r.p.z) < C.spray.r + 14) hint(t); } else if (t === 'cloud') { S.play('spray'); V.haz.jet({ x: g.x + Math.sin(g.yaw) * 30, y: 118, z: g.z + Math.cos(g.yaw) * 30 }, { x: e.c.x, y: e.c.y + 12, z: e.c.z }); V.haz.cloud(e.c, e.life); } else if (t === 'fogIn') { S.play('cough'); buzz(30); }
    else if (t === 'stuck') { S.play('stuck'); buzz(70); V.cam.shake(0.35); } else if (t === 'kick') { S.play('kick'); buzz(15); V.cam.shake(0.16); V.self.grab = 1; } else if (t === 'unstuck') { S.play('pop'); buzz(40); }
    else if (t === 'shell') { S.play('shell'); V.food.burst(e.p.x * 0.01, e.p.y * 0.01 + 0.01, e.p.z * 0.01, 14, '#8a5a34', { speed: 0.3, up: 0.5, size: 3.2, life: 0.6 }); tip('脫了一層殼，逃過一次！', 1.8); buzz(40); }
    else if (t === 'g:swish') { S.play('sweep', near(g.x, g.z)); V.haz.dust(e.slip); if (e.hit || inLane(e.slip, r.p, 45)) V.cam.shake(e.hit ? 0.8 : 0.3); } else if (t === 'swept') { S.play('pan'); buzz(80); } else if (t === 'panOut') { tip('飛出來了！', 1.2); }
    else if (t === 'splash') { S.play('splash', near(e.c.x, e.c.z)); V.haz.steam(e.c.x, 3, e.c.z, 14, 6); V.cam.shake(clamp(0.7 - near(e.c.x, e.c.z) / 300, 0.1, 0.6)); }
    else if (t === 'fig') { S.play('fig'); hud.fig(e.id, e.name); } else if (t === 'soon') { S.play('soon'); big('<b>快開飯了！</b>'); todayT = 1.4; todayMin = 0; todayKeep = true; }
    else if (t === 'over') { if (e.result.end.good) finishDay(); else { dead = 0.001; freeze = 0.1; input.enabled = false; S.play(e.d.how === 'boil' ? 'splash' : 'dead'); const slowEnd = ['starve', 'late', 'spray', 'pot'].includes(e.d.how), id = game.runs + '-' + game.day + '-' + (over.n = (over.n || 0) + 1); events.id = id; setTimeout(() => { if (events.id === id && state === 'play') over(); }, slowEnd ? 1500 : 1150); } }
  }
  game.events.length = 0;
}
view.onBoom = () => { if (state === 'play') S.play('boom'); };
// ---------- 每一格 ----------
let last = performance.now(), acc = 0, sec = -1; const H = 1 / 60, NOOK = { c: [197.9, 4.6, 76], t: [199.5, 1.9, 96] };
function frame(now) {
  requestAnimationFrame(frame); const raw = Math.min(0.25, (now - last) / 1000); last = now; let dt = Math.min(raw, 1 / 15); if (!ready) return; if (document.hidden) return; view.pace(raw); t += dt;
  if (state === 'menu') { return; }
  if (state === 'play') {
    const s = input.read(); if (input.any && s.mag > 0.3) { stepT += dt; if (stepT > 1.2 && $('#hud').classList.contains('fresh')) { $('#hud').classList.remove('fresh'); $('#tip').classList.remove('on'); store.set('moves', store.get('moves', 0) + 1); stepT = 0; } } if (tipT > 0 && (tipT -= dt) <= 0) $('#tip').classList.remove('on'); todayMin -= dt; if (todayT > 0 && ((todayT -= dt) <= 0 || !todayKeep && todayMin <= 0 && game.roach.p.z > -150)) { todayT = 0; hud.big = null; $('#today').classList.remove('on'); }
    if (freeze > 0) { freeze -= dt; dt = 0.0001; } slow += (1 - slow) * Math.min(1, dt * 3.2); const k = dt * slow; if (!dead) { acc = Math.min(acc + k, 0.12); const cmd = view.cam.command(s, game.roach, dt); while (acc >= H) { game.step(H, cmd); cmd.fly = false; acc -= H; events(); if (state !== 'play' || dead) break; } if (cmd.fly) input.flyDown = true; } else dead += dt;
    const g = game.gran, r = game.roach, d = Math.hypot(g.x - r.p.x, g.z - r.p.z); if (g.wild && tipT > 0.01 && !r.held || dead) { tipT = 0; $('#tip').classList.remove('on'); } fear += ((g.wild && d < 200 || g.slip && (!g.slip.routine || inLane(g.slip, r.p, 40) && r.p.y < 6) || r.held || game.inFog ? 1 : g.state === 'glance' || g.state === 'hear' ? 0.45 : 0) - fear) * Math.min(1, dt * 7); if (state === 'play') { view.frame(game, k, { fear, dead }); hud.update(game, view, dt, !dead); }
    if (game.cfg.timer && !dead && !game.dish.got) { const n = Math.ceil(game.left); if (n !== sec) { sec = n; if (n <= 10 && n > 0) S.play('count'); } }
    for (const e of view.gran.events) { S.play(e, d); if (e === 'stomp' && d < 170) view.cam.shake(0.34 * (1 - d / 190)); } view.gran.events.length = 0; S.ambience(game, dt, !dead);
  } else if (state === 'home') { const a = homeT, nook = game.dish.key === 'move', w = Math.max(0, 0.5 - homeT) * 12; homeT += dt; if (nook) game.roach.reset([199.5, 0, 97 + w], Math.PI + Math.sin(homeT * 1.4) * 0.24); else game.roach.reset([-161.5, 0, -246 - w], Math.sin(homeT * 1.4) * 0.24); if (a > 0.7 && homeT < 4.2 && Math.floor(a / 0.5) !== Math.floor(homeT / 0.5)) { view.roach.sq = 1; S.play('eat'); } view.frame(game, dt, { home: $('#dayend').hidden ? 1 : clamp(1 - $('#dayend .sheet').offsetHeight / innerHeight, 0.2, 1), shot: nook ? NOOK : null }); S.ambience(game, dt, false); }
  else if (state === 'title') { titleT += dt; game.gran.t += dt; view.frame(game, dt, { title: titleT }); }
  if (state === 'over' || state === 'intro') S.ambience(game, dt, false);
}
// 字型、光線檔、模型同時準備，誰先好誰先做。字型分成好幾包下載（一包太大 Google 會整套丟過來）
async function font() { await Promise.all([...document.querySelectorAll('link.font')].map(l => l.media === 'all' ? 0 : new Promise(r => { l.addEventListener('load', r); l.addEventListener('error', r); }))); await Promise.all([...document.fonts].filter(f => /Iansui/.test(f.family)).map(f => f.load().catch(() => {}))); }
async function boot() {
  apply(); game.openDay(0); game.events.length = 0; game.essay.queue.length = 0; const go = $('#start'), f = Promise.race([font().catch(() => {}), wait(6000)]);   // 沒有字型就用手機的楷體
  try { await view.load(f, p => { go.textContent = `準備稿紙 ${Math.round(p * 100)}%`; performance.mark('p' + p); }); } catch (e) { console.error(e); go.textContent = '載入失敗，請重新整理'; return; }
  view.day(0, game); game.roach.reset([-108, 0, -121], 0.66); view.cam.snap = true; ready = true; last = performance.now(); go.disabled = false; go.textContent = '開始寫'; const sv = saved(); if (sv) { $('#cont').hidden = false; $('#cont').textContent = `接著寫（第${NUM[sv.day]}天）`; go.textContent = '從頭寫'; go.className = 'small'; }
  requestAnimationFrame(() => requestAnimationFrame(() => $('#cover')?.classList.add('gone'))); $('#cover')?.addEventListener('transitionend', e => e.target.remove());
  if (new URLSearchParams(location.search).has('debug')) window.dbg = { game, view, input, hud, S, begin, over, share, finishDay, opt, apply, C, store, get state() { return state; }, set state(v) { state = v; last = performance.now(); }, get card() { return card; } };
}
requestAnimationFrame(frame); boot();
