#!/usr/bin/env node
/* BONKSTORM 3D — headless-симуляция баланса (js3 не зависит от Three.js).
   node sim.js [забеги=36] [минуты=20] [ботов=0] */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const RUNS = Math.max(6, parseInt(process.argv[2] || '36', 10));
const MINUTES = Math.max(1, parseFloat(process.argv[3] || '20'));
const BOTS = Math.max(0, Math.min(4, parseInt(process.argv[4] || '0', 10)));
const DIR = __dirname;
global.window = global;
global.innerWidth = 1280; global.innerHeight = 720;
global.addEventListener = () => {};
global.performance = { now: () => Date.now() };
const store = {};
global.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
global.document = { addEventListener() {}, getElementById() { return null; }, createElement() { return { getContext: () => null, width: 0, height: 0, style: {} }; }, body: { classList: { add() {}, toggle() {}, contains: () => false }, appendChild() {} }, hidden: false };
global.navigator = {};
global.location = { hash: '', protocol: 'file:', pathname: '/index.html', origin: 'null', search: '' };
for (const f of ['js1.js', 'js2.js', 'js3.js']) vm.runInThisContext(fs.readFileSync(path.join(DIR, f), 'utf8'), { filename: f });
const B = global.BONK, G = B.game, D = B.DATA;
B.view.w = 1280; B.view.h = 720;
B.audio = { ensure() {}, setMode() {}, play() {}, setMuted() {} };
B.render = { onLocation() {}, buildArena() {}, onResize() {}, applyQuality() {} };
B.fx = { p: [], f: [], burst() {}, ring() {}, glow() {}, text() {}, update() {}, clear() {} };
B.input.lock2 = () => {}; B.input.unlock = () => {};
B.ui = { announce() {}, showRun() {}, showMenu() {}, showPause() {}, hidePause() {}, showLevelUp() {}, hideLevelUp() {},
  showEnd() {}, showBossBar() {}, hideBossBar() {}, bossPhase() {}, joyHide() {}, joyShow() {}, joyMove() {},
  syncSound() {}, showCurse() {}, hideCurse() {}, achToast() {}, syncAchCount() {}, syncLockHint() {} };
G.sel.bots = BOTS;
function pick() {
  const cs = G.cards;
  let i = cs.findIndex(c => c.t === 'evo');
  if (i < 0) i = cs.findIndex(c => c.t === 'relic');
  if (i < 0) i = cs.findIndex(c => c.t === 'wl');
  if (i < 0) i = cs.findIndex(c => c.t === 'wn');
  if (i < 0) i = cs.findIndex(c => c.t === 'p');
  if (i < 0) i = 0;
  G.applyCard(i);
}
const heroes = D.HEROES.map(h => h.id);
const stats = D.LOCATIONS.map(() => ({ n: 0, lvl: 0, gold: 0, evo: 0, boss: 0, clear: 0, time: 0, combo: 0, relic: 0 }));
const t0 = Date.now();
for (let r = 0; r < RUNS; r++) {
  const loc = r % D.LOCATIONS.length, hero = heroes[((r / D.LOCATIONS.length) | 0) % heroes.length];
  G.startRun(hero, loc, 1, {});
  Math.random = B.rng(0xC0FFEE + r * 7919);
  if (G.mode === 'curse') { G.declineCurse(); Math.random = B.rng(0xC0FFEE + r * 7919); }
  if (G.mode === 'rune') { G.applyCard(0); Math.random = B.rng(0xC0FFEE + r * 7919); }
  const steps = MINUTES * 60 * 60;
  let boss = false, guard = 0;
  for (let i = 0; i < steps && guard < steps * 3; i++) {
    guard++;
    if (G.mode === 'levelup') { pick(); continue; }
    if (G.mode === 'rune') { G.applyCard(0); continue; }
    if (G.mode === 'curse') { G.declineCurse(); continue; }
    if (G.mode === 'win') { G.nextLocation(); continue; }
    if (G.mode === 'over') break;
    G.update(1 / 60);
    if (G.phase === 'boss') boss = true;
  }
  const s = stats[loc];
  s.n++; s.lvl += G.level; s.gold += G.gold; s.evo += G.weapons.filter(w => w.evolved).length;
  s.boss += boss ? 1 : 0; s.clear += G.locsDone; s.time += G.totalTime;
  s.combo += G.bestCombo; s.relic += G.relics.length;
}
console.log('BONKSTORM 3D sim: ' + RUNS + ' забегов × до ' + MINUTES + ' мин, отряд ' + BOTS + ', ' + ((Date.now() - t0) / 1000).toFixed(1) + 's');
console.log('локация                | ур.смерти | золото | эвол | релик | Жар | до босса | локаций | время');
D.LOCATIONS.forEach((l, i) => {
  const s = stats[i];
  console.log((l.icon + ' ' + l.name).padEnd(22) + ' | ' + (s.lvl / s.n).toFixed(1).padStart(9) + ' | ' + (s.gold / s.n).toFixed(0).padStart(6) +
    ' | ' + (s.evo / s.n).toFixed(2).padStart(4) + ' | ' + (s.relic / s.n).toFixed(2).padStart(5) + ' | ' + (s.combo / s.n).toFixed(0).padStart(3) +
    ' | ' + (Math.round(s.boss / s.n * 100) + '%').padStart(8) + ' | ' + (s.clear / s.n).toFixed(2).padStart(7) + ' | ' + B.fmt(s.time / s.n));
});
let ach = 0; for (const a of D.ACHIEVEMENTS) if (B.save.ach[a.id]) ach++;
console.log('Достижений открыто за прогон: ' + ach + '/' + D.ACHIEVEMENTS.length);