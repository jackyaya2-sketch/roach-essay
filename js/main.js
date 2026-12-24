// 主程式：標題 → 開場（只有第一次）→ 三天 → 結局。規則在 game.js、畫面在 view.js
import { CONFIG as C } from './config.js';
import { Game, ENDS } from './game.js';
import { View } from './view.js';
import { Input } from './input.js';
import { Hud } from './hud.js';
import * as S from './sound.js';
import './nozoom.js';
const $ = s => document.querySelector(s), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wait = ms => new Promise(r => setTimeout(r, ms));
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('roach-' + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('roach-' + k, JSON.stringify(v)); } catch { /* 無痕模式不能存，照玩 */ } } };
const opt = { calm: matchMedia('(prefers-reduced-motion: reduce)').matches ? '1' : '0', mute: '0', ...store.get('opt', {}) }, game = new Game({ recent: store.get('recent', []) }), view = new View($('#view')), input = new Input($('#pad'), $('#joy'), $('#fly')), hud = new Hud(red => S.play(red ? 'red' : 'pencil'));
const buzz = n => { if (navigator.userActivation?.hasBeenActive ?? true) navigator.vibrate?.(n); };
let state = 'title', t = 0, dead = 0, homeT = 0, slow = 1, fear = 0, ready = false, stepT = 0, back = 'title', titleT = 1, freeze = 0, typing = null;
const show = (id, on = true) => { $(id).hidden = !on; }, screen = id => { for (const s of ['#title', '#intro', '#dayend', '#over', '#menu']) show(s, s === id); };
function apply() { delete opt.cam; view.cam.calm = opt.calm === '1'; S.setMute(opt.mute === '1'); for (const g of document.querySelectorAll('.seg')) for (const b of g.children) b.classList.toggle('on', b.dataset.v === opt[g.dataset.k]); store.set('opt', opt); }
for (const g of document.querySelectorAll('.seg')) g.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; opt[g.dataset.k] = b.dataset.v; apply(); S.play('button'); });

// ---------- 流程 ----------
function play(on = true) { state = on ? 'play' : state; input.enabled = on; input.clear(); show('#hud', on); }
function begin(how = 'start') { screen(null); if (how === 'start') game.start(); else if (how === 'again') game.again(); else game.next(); dead = 0; homeT = 0; slow = 1; fear = 0; freeze = 0; hud.reset(); hud.day(C.days[game.day]); hud.last = {}; events(); view.day(game.day, game); view.cam.reset(0); view.cam.dive = 1; play(); today(); const seen = store.get('moves', 0); $('#hud').classList.toggle('fresh', seen < 2); if (seen < 2 && game.day === 0) tip(matchMedia('(pointer:fine)').matches ? 'WASD 跑，空白鍵飛，滑鼠拖曳看旁邊' : '拇指按這裡，往上推'); }
let todayT = 0, todayKeep = false; const WHERE = ['在餐桌上', '在流理台上', '在冰箱頂上']; function today() { const d = game.dish; big(`把<b>${d.name}</b>搬回家<small>${WHERE[game.day]}，跟著黃色箭頭走</small>`); todayT = 3.6; todayKeep = false; }
  function big(html) { $('#today').innerHTML = `<span>${html}</span>`; $('#today').classList.add('on'); hud.big = $('#today span').getBoundingClientRect(); }   // 記住大字在哪裡，路標會自己讓開
// 只有前幾次會出現的大字：她要回頭了、拖鞋要下來了
  const HINT = { 'g:cue': ['別動！', 3], 'g:aim': ['往亮的地方跑！', 2] }; function hint(k) { const [text, max] = HINT[k], n = store.get('h' + k, 0); if (n >= max || game.roach.mode === 'fly') return; store.set('h' + k, n + 1); big(`<b>${text}</b>`); todayT = 1.1; todayKeep = true; }
let tipT = 0; function tip(s, d = 6) { $('#tip').textContent = s; $('#tip').classList.add('on'); tipT = d; }
async function intro() {
  state = 'intro'; screen('#intro'); const p = $('#intro .grid'), el = $('#intro'); let skip = false; const go = () => { skip = true; }; el.addEventListener('pointerdown', go); el.classList.remove('hit'); p.textContent = '';
  for (const [s, ms] of [['題目：假如我是一隻蟑螂\n', 420], ['　　假如我是一隻蟑螂，我會', 300], ['好好', 260]]) { for (const ch of s) { if (skip) break; p.textContent += ch; if (ch.trim()) S.play('pencil'); await wait(48); } if (!skip) await wait(ms); }
  S.play('whoosh'); await wait(skip ? 0 : 60); el.classList.add('hit'); await wait(150); S.play('slap'); buzz(60); await wait(420); el.removeEventListener('pointerdown', go); store.set('intro', 1); begin(); view.cam.shake(1);
}
function finishDay() {   // 帶著菜回到家：看一下家裡，再看今天這一段
  state = 'home'; input.enabled = false; show('#hud', false); homeT = 0.001; view.cam.snap = true; view.roach.carry(null); view.self.carry(null); view.stock(game.day + 1); S.play('home'); const last = game.phase === 'done';
  setTimeout(() => { if (state !== 'home') return; const d = C.days[game.day]; screen('#dayend'); $('#dayend h2').textContent = `${d.date}　${d.name}`; $('#next').textContent = last ? '交作文' : '下一天'; type($('#dayend .lines'), game.essay.text[game.day] || ''); }, 1500);
}
function type(el, text, cps = 55) { clearInterval(typing); el.textContent = ''; const a = [...text]; let i = 0; const t0 = performance.now(); typing = setInterval(() => { const n = Math.min(a.length, Math.floor((performance.now() - t0) / 1000 * cps)); if (n > i) { el.textContent = a.slice(0, i = n).join(''); el.scrollTop = 1e6; S.play('pencil'); } if (i >= a.length) clearInterval(typing); }, 30); }
function over() {
  state = 'over'; input.enabled = false; show('#hud', false); screen('#over'); const r = game.result, v = $('.vert'), text = game.essay.text, found = new Set(store.get('ends', [])), fresh = !found.has(r.end.id); found.add(r.end.id); store.set('ends', [...found]); store.set('recent', game.essay.recent);
  v.innerHTML = ''; const h = document.createElement('p'); h.textContent = '　假如我是一隻蟑螂'; v.append(h); text.forEach((s, i) => { const p = document.createElement('p'); p.textContent = s; if (i === text.length - 1) p.className = 'end'; v.append(p); }); const box = $('#over .essay'); requestAnimationFrame(() => { box.scrollLeft = -1e6; });
  const say = $('#over .say'), sc = $('#over .score'), st = $('#over .stamp'); say.textContent = ''; sc.style.visibility = st.style.visibility = 'hidden'; $('#over .score b').textContent = r.score.n; st.textContent = r.late ? '遲交' : r.score.stamp; $('#over .name').innerHTML = `結尾「${r.end.name}」${fresh ? '（第一次寫到）' : ''}<br>收集 ${found.size}／${ENDS.length} 種　全文 ${game.essay.chars} 字`; $('#goon').hidden = !r.canGo; $('#goon').textContent = `從${['第一天', '第二天', '第三天'][r.day]}接著寫（算遲交）`;
  const id = over.id = Math.random(); (async () => { const ok = () => over.id === id && state === 'over'; await wait(280); let s = ''; for (const c of r.say) { if (!ok()) return; say.textContent = s += c; S.play('red'); await wait(42); } const m = document.createElement('small'); m.textContent = r.remark + '　小瑋老師'; await wait(160); if (!ok()) return; say.append(m); S.play('red'); await wait(260); if (!ok()) return; for (const e of [sc, st]) { e.style.visibility = ''; e.classList.remove('slam'); void e.offsetWidth; e.classList.add('slam'); S.play('stamp'); await wait(240); if (!ok()) return; } })();
}
$('#start').onclick = () => { if (!ready) return; S.unlock(); S.play('button'); if (store.get('intro', 0)) begin(); else intro(); };
$('#next').onclick = () => { clearInterval(typing); S.play('paper'); if (game.phase === 'done') over(); else begin('next'); };
$('#again').onclick = () => { S.unlock(); S.play('paper'); begin(); }; $('#goon').onclick = () => { S.play('paper'); begin('again'); };
const menu = () => { if (state === 'menu') return; back = state; state = 'menu'; input.enabled = false; input.clear(); show('#menu'); show('#restart', back === 'play'); $('#resume').textContent = back === 'play' ? '繼續寫' : '好了'; $('#menu h2').textContent = back === 'play' ? '休息一下' : '設定'; };
$('#pause').onclick = menu; $('#opt').onclick = () => { S.unlock(); menu(); }; $('#resume').onclick = () => { S.unlock(); show('#menu', false); state = back; if (back === 'play') { input.enabled = true; last = performance.now(); } }; $('#restart').onclick = () => { S.play('paper'); begin(); };
addEventListener('keydown', e => { if (e.code === 'Escape') { if (state === 'play') menu(); else if (state === 'menu') $('#resume').click(); } else if (e.code === 'Enter' || e.code === 'Space') { const b = { title: '#start', home: '#next', over: '#again' }[state]; if (b && !$(b).closest('.screen').hidden && document.activeElement?.tagName !== 'BUTTON') { e.preventDefault(); $(b).click(); } } });
document.addEventListener('visibilitychange', () => { S.pause(document.hidden); if (document.hidden && state === 'play') menu(); }); addEventListener('resize', () => { view.resize(); if (hud.big) hud.big = $('#today span').getBoundingClientRect(); }); for (const n of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(n, () => S.unlock(), { capture: true, passive: true }); $('#view').addEventListener('webglcontextrestored', () => view.relight());

// ---------- 規則發生的事 → 聲音、碎屑、震動 ----------
function events() {
  const r = game.roach, g = game.gran, V = view, far = () => Math.hypot(g.x - r.p.x, g.z - r.p.z);
  for (const e of game.events) {
    const t = e.type; if (t === 'eat') { S.play('eat'); const f = e.food; V.food.burst(f.x * 0.01, f.y * 0.01 + 0.006, f.z * 0.01, 7, { rice: '#fffdf4', peanut: '#e0ab64', sausage: '#c2473a', onion: '#8fd05a', seed: '#4a3f3a', shrimp: '#f29a76' }[f.type], { speed: 0.13, up: 0.32, size: 1.7 }); V.self.grab = 1; }
    else if (t === 'dish') { S.play('dish'); V.roach.carry(V.plate(game.day, 'back')); V.self.carry(V.plate(game.day, 'eyes')); V.self.grab = 1; buzz(30); } else if (t === 'home') { if (game.phase !== 'done') finishDay(); }
    else if (t === 'talk') { $('#talk').innerHTML = ''; const s = document.createElement('span'); s.textContent = e.text; $('#talk').append(s); $('#talk').classList.add('on'); hud.said = 1.6; if (e.key !== 'scream' && e.key !== 'rage' && e.key !== 'alarm') S.play(e.key === 'notice' ? 'huh' : 'mumble'); } else if (t === 'hungry') S.play('low'); else if (t === 'near') { S.play('near'); slow = 0.32; buzz(25); }
    else if (t === 'r:step') S.play('tick'); else if (t === 'r:land') { S.play('land'); V.roach.sq = 1; if (e.hard > 40) V.food.burst(r.p.x * 0.01, r.p.y * 0.01, r.p.z * 0.01, 8, '#d8cfbf', { flat: true, speed: 0.22, up: 0.05, size: 3 }); } else if (t === 'r:hop' || t === 'r:climb') S.play('hop'); else if (t === 'r:cling') { S.play('cling'); V.roach.sq = 1; } else if (t === 'r:fly') S.play('whoosh'); else if (t === 'r:tired') { S.play('tired'); tip('翅膀還在休息', 1.2); }
    else if (t === 'g:notice') S.play('notice'); else if (t === 'g:alarm') S.play('alarm'); else if (t === 'g:scream') { S.play('scream'); V.cam.shake(0.6); } else if (t === 'g:rage') S.play('rage'); else if (t === 'g:lost') S.play('gone');
    else if (t === 'g:cue' || t === 'g:aim') hint(t);
    else if (t === 'g:slap') { S.play('slap'); const d = Math.hypot(e.c.x - r.p.x, e.c.y - r.p.y, e.c.z - r.p.z); V.cam.shake(clamp(1.15 - d / 160, 0.15, 1)); V.food.burst(e.c.x * 0.01, e.c.y * 0.01, e.c.z * 0.01, 16, '#e6ddcc', { flat: true, speed: 0.62, up: 0.12, size: 7, life: 0.5 }); buzz(e.hit ? 90 : 35); }
    else if (t === 'over') { if (e.result.end.good) finishDay(); else { dead = 0.001; freeze = 0.1; input.enabled = false; S.play('dead'); const n = 1150, id = game.runs + '-' + game.day + '-' + (over.n = (over.n || 0) + 1); events.id = id; setTimeout(() => { if (events.id === id && state === 'play') over(); }, e.d.how === 'starve' ? 1500 : n); } }
  }
  game.events.length = 0;
}
// ---------- 每一格 ----------
let last = performance.now(), acc = 0; const H = 1 / 60;
function frame(now) {
  requestAnimationFrame(frame); const raw = Math.min(0.25, (now - last) / 1000); last = now; let dt = Math.min(raw, 1 / 15); if (!ready) return; if (document.hidden) return; view.pace(raw); t += dt;
  if (state === 'menu') { return; }
  if (state === 'play') {
    const s = input.read(); if (input.any && s.mag > 0.3) { stepT += dt; if (stepT > 1.2 && $('#hud').classList.contains('fresh')) { $('#hud').classList.remove('fresh'); $('#tip').classList.remove('on'); store.set('moves', store.get('moves', 0) + 1); stepT = 0; } } if (tipT > 0 && (tipT -= dt) <= 0) $('#tip').classList.remove('on'); if (todayT > 0 && ((todayT -= dt) <= 0 || !todayKeep && game.roach.p.z > -150)) { todayT = 0; hud.big = null; $('#today').classList.remove('on'); }
    if (freeze > 0) { freeze -= dt; dt = 0.0001; } slow += (1 - slow) * Math.min(1, dt * 3.2); const k = dt * slow; if (!dead) { acc = Math.min(acc + k, 0.12); const cmd = view.cam.command(s, game.roach, dt); while (acc >= H) { game.step(H, cmd); cmd.fly = false; acc -= H; events(); if (state !== 'play' || dead) break; } if (cmd.fly) input.flyDown = true; } else dead += dt;
    const g = game.gran, r = game.roach, d = Math.hypot(g.x - r.p.x, g.z - r.p.z); if (g.wild && tipT > 0.01 || dead) { tipT = 0; $('#tip').classList.remove('on'); } fear += ((g.wild && d < 200 || g.slip ? 1 : g.state === 'glance' || g.state === 'hear' ? 0.45 : 0) - fear) * Math.min(1, dt * 7); if (state === 'play') { view.frame(game, k, { fear, dead }); hud.update(game, view, dt, !dead); }
    for (const e of view.gran.events) { S.play(e, d); if (e === 'stomp' && d < 170) view.cam.shake(0.34 * (1 - d / 190)); } view.gran.events.length = 0; S.ambience(game, dt, !dead);
  } else if (state === 'home') { const a = homeT; homeT += dt; game.roach.reset([-161.5, 0, -246 - Math.max(0, 0.5 - homeT) * 12], Math.sin(homeT * 1.4) * 0.24); if (a > 0.7 && homeT < 4.2 && Math.floor(a / 0.5) !== Math.floor(homeT / 0.5)) { view.roach.sq = 1; S.play('eat'); } view.frame(game, dt, { home: $('#dayend').hidden ? 1 : 1 - $('#dayend .sheet').offsetHeight / innerHeight }); S.ambience(game, dt, false); }
  else if (state === 'title') { titleT += dt; game.gran.t += dt; view.frame(game, dt, { title: titleT }); }
  if (state === 'over' || state === 'intro') S.ambience(game, dt, false);
}
// 字型、光線檔、模型同時準備，誰先好誰先做
async function font() { const l = $('#font'); if (l && l.media !== 'all') await new Promise(r => { l.addEventListener('load', r); l.addEventListener('error', r); }); await document.fonts.load('30px Iansui', '假如我是一隻蟑螂'); }
async function boot() {
  apply(); game.openDay(0); game.events.length = 0; game.essay.queue.length = 0; const go = $('#start'), f = Promise.race([font().catch(() => {}), wait(6000)]);   // 沒有字型就用手機的楷體
  try { await view.load(f, p => { go.textContent = `準備稿紙 ${Math.round(p * 100)}%`; performance.mark('p' + p); }); } catch (e) { console.error(e); go.textContent = '載入失敗，請重新整理'; return; }
  view.day(0, game); game.roach.reset([-108, 0, -121], 0.66); view.cam.snap = true; ready = true; last = performance.now(); go.disabled = false; go.textContent = '開始寫'; requestAnimationFrame(() => requestAnimationFrame(() => $('#cover')?.classList.add('gone'))); $('#cover')?.addEventListener('transitionend', e => e.target.remove());
  if (new URLSearchParams(location.search).has('debug')) window.dbg = { game, view, input, hud, S, begin, over, opt, apply, C, get state() { return state; }, set state(v) { state = v; last = performance.now(); } };
}
requestAnimationFrame(frame); boot();
