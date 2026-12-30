'use strict';
/* BONKSTORM 3D — js3: СИМУЛЯЦИЯ (чистая математика XZ, без Three.js) */
(() => {
const D = B.DATA, BAL = D.BAL;
let eid = 1;
const G = B.game = {
  mode: 'menu', phase: 'field', speed: B.save.speed || 1, acc: 0, quality: B.save.quality | 0,
  sel: { hero: 'knight', loc: 0, diff: B.save.diff || 1, daily: false, curse: false, bots: B.save.bots || 0 },
  cheats: { god: false, x10dmg: false, magnet: false, fastportal: false, nocd: false, xpgain: false },
  cheatRun: false, daily: false, dailySeed: 0, runBuild: null, pendingBuild: null, fromCode: false, lastCode: '',
  heroId: 'knight', locIdx: 0, startLoc: 0, diff: 1, loop: 0, loc: D.LOCATIONS[0],
  time: 0, totalTime: 0, timeScale: 1, kills: 0, gold: 0, banked: false, locsDone: 0,
  level: 1, xp: 0, xpNext: BAL.xpNeed(1), rerolls: BAL.baseRerolls, cards: [], cardFloor: 0, chestMode: false, cardMode: 'level',
  player: null, weapons: [], pass: {}, relics: [], relicMods: {}, turrets: [], minions: [], bots: [],
  enemies: [], shots: [], bullets: [], gems: [], coins: [], drops: [], telegraphs: [],
  slashes: [], novas: [], zaps: [], delayed: [], grid: new Map(),
  portal: null, boss: null, bossIntro: 0, transition: null, dying: 0, winTimer: 0, hurtFlash: 0, hurtDir: 0, hurtDirT: 0,
  cam: { shake: 0, fov: 75, dip: 0 }, dir: { spawnT: 1, waveIdx: 0, eliteIdx: 0, miniIdx: 0 },
  buildDirty: true, dashSerial: 0, stats: {}, vampStacks: 0, reviveUsed: false, vmKick: 0,
  combo: 0, comboT: -9, pickStreak: 0, bestCombo: 0, longestPick: 0,
  echoDay: null, curse: null, curseOffer: null, rune: null, echo: null, lastWave: [],
  loopRelicPending: false, waveFirstPick: false, hitMark: 0, killMark: 0,
  swordsBroken: 0, firstHitBoss: 0, bossHitOnce: false, damageTakenLoc: 0, achT: 0, stepT: 0
};
const pv = id => (G.pass[id] ? G.pass[id].v : 0);
const rv = id => (G.relicMods[id] || 0);
const hero = () => D.HEROES.find(h => h.id === G.heroId) || D.HEROES[0];
const diff = () => D.DIFFS[B.clamp(G.diff, 0, 2)];
const cheat = k => !G.daily && !!G.cheats[k];
const cheatsOn = () => !G.daily && Object.keys(G.cheats).some(k => G.cheats[k]);
const loopHp = () => 1 + G.loop * BAL.loopHp;
const loopDmg = () => 1 + G.loop * BAL.loopDmg;
const loopGold = () => 1 + G.loop * BAL.loopGold;
const comboMul = () => 1 + G.combo * BAL.comboMul;
const S = () => B.save.stats;
const enemyCap = () => D.QUALITY[B.clamp(G.quality, 0, 2)].enemyCap;

function bumpCombo() {
  if (G.totalTime - G.comboT > BAL.comboWindow) G.combo = 0;
  G.comboT = G.totalTime;
  G.combo = Math.min(BAL.comboCap, G.combo + 1);
  if (G.combo > G.bestCombo) G.bestCombo = G.combo;
  G.pickStreak++;
  if (G.pickStreak > G.longestPick) G.longestPick = G.pickStreak;
}
function breakCombo() { G.combo = 0; G.pickStreak = 0; }

function recalcStats() {
  const h = hero(), t = h.traits, st = G.stats;
  const m = G.daily ? { hp: 0, dmg: 0, spd: 0, mag: 0, luck: 0, rer: 0 } : B.save.meta;
  const oldMax = st.maxhp || 0;
  st.maxhp = Math.max(30, Math.round(h.hp + m.hp * 12 + pv('hp') + G.vampStacks + rv('hp')));
  st.spd   = h.spd * (1 + m.spd * .03) * (1 + pv('spd') / 100) * (1 + (t.spdBonus || 0)) * Math.max(.35, 1 + rv('spd') / 100);
  st.dmg   = (1 + m.dmg * .05) * (1 + pv('dmg') / 100) * Math.max(.2, 1 + rv('dmg') / 100) * (cheat('x10dmg') ? 10 : 1);
  st.cd    = (t.cd || 1) / (1 + pv('haste') / 100) / Math.max(.35, 1 + rv('haste') / 100) * (cheat('nocd') ? .12 : 1);
  st.mag   = BAL.magBase * (t.mag || 1) * (1 + m.mag * .15) * (1 + pv('mag') / 100) * Math.max(.3, 1 + rv('mag') / 100) * (cheat('magnet') ? 22 : 1);
  st.armor = (t.armor || 0) + pv('armor') + rv('armor');
  st.crit  = B.clamp(.05 + (t.crit || 0) + pv('crit') / 100 + rv('crit') / 100, 0, .95);
  st.regen = Math.max(0, pv('regen') + rv('regen')) / 10;
  st.xp    = Math.max(.2, 1 + pv('xp') / 100 + rv('xp') / 100) * (cheat('xpgain') ? 5 : 1);
  st.luck  = m.luck * .10 + (pv('luck') + rv('luck')) / 100;
  st.area  = (t.area || 1) * (1 + pv('area') / 100) * Math.max(.4, 1 + rv('area') / 100);
  st.dashDmg = t.dashDmg || 0;
  st.dashHeal = t.dashHeal || 0;
  st.bossDmg = 1 + (t.bossDmg || 0) + pv('bossDmg') / 100;
  st.goldMul = 1 + pv('greed') / 100;
  st.vamp = (t.vampirism || 0) + pv('vampirism');
  st.thorns = pv('thorns');
  if (G.rune && G.rune.id === 'mag') st.mag *= 1.2;
  const E = G.echoDay;
  if (E) {
    if (E.s === 'spd') st.spd *= 1 + E.v;
    else if (E.s === 'dmg') st.dmg *= 1 + E.v;
    else if (E.s === 'mag') st.mag *= 1 + E.v;
    else if (E.s === 'gold') st.goldMul *= 1 + E.v;
  }
  if (G.curse && G.curse.reward === 'xp') st.xp *= 1.05;
  if (G.player) {
    if (st.maxhp > oldMax) G.player.hp += (st.maxhp - oldMax);
    G.player.hp = B.clamp(G.player.hp, 0, st.maxhp);
  }
}
function wstat(w) {
  const d = D.WEAPONS[w.id]; if (!d) return { cd: 1, dmg: 1 };
  const s = {};
  for (let i = 0; i < Math.min(w.lvl, d.lv.length); i++) Object.assign(s, d.lv[i]);
  const fg = G.daily ? 0 : (B.save.forge[w.id] | 0);
  s.dmg = Math.max(1, Math.round(s.dmg * (1 + w.bonus) * (1 + fg * D.FORGE_STEP) * G.stats.dmg));
  if (s.splash) s.splash *= G.stats.area;
  if (s.r) s.r *= G.stats.area;
  if (s.range) s.range *= G.stats.area;
  return s;
}
function cdOf(w, s) {
  let cd = Math.max(BAL.minWeaponCd, (s.cd || 1) * G.stats.cd);
  if (G.curse && G.curse.id === 'cd' && G.curse.weapon === w.id) cd *= 2;
  return cd;
}
function rebuildGrid() {
  G.grid.clear();
  for (const e of G.enemies) {
    if (e.dead) continue;
    const k = Math.floor(e.x / 6) + Math.floor(e.z / 6) * 4096;
    let a = G.grid.get(k); if (!a) { a = []; G.grid.set(k, a); } a.push(e);
  }
}
function forNear(x, z, r, fn) {
  const x0 = Math.floor((x - r) / 6), x1 = Math.floor((x + r) / 6), z0 = Math.floor((z - r) / 6), z1 = Math.floor((z + r) / 6);
  for (let cz = z0; cz <= z1; cz++) for (let cx = x0; cx <= x1; cx++) {
    const a = G.grid.get(cx + cz * 4096);
    if (a) for (let i = 0; i < a.length; i++) fn(a[i]);
  }
}
function nearest(x, z, maxR, excl) {
  let best = null, bd = maxR * maxR;
  for (const e of G.enemies) {
    if (e.dead || (excl && excl.has(e.id))) continue;
    const d = B.d2(x, z, e.x, e.z);
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}
function delay(t, fn) { B.cap(G.delayed, { t, fn }, BAL.delayCap); }
function removeAt(arr, i) { arr[i] = arr[arr.length - 1]; arr.pop(); }
function clampUnit(u, pad) {
  if (G.phase === 'boss' || G.phase === 'won') {
    const d = Math.hypot(u.x, u.z) || 1;
    if (d > BAL.arenaR - pad) { u.x *= (BAL.arenaR - pad) / d; u.z *= (BAL.arenaR - pad) / d; }
  } else {
    u.x = B.clamp(u.x, -BAL.worldR + pad, BAL.worldR - pad);
    u.z = B.clamp(u.z, -BAL.worldR + pad, BAL.worldR - pad);
  }
}
function checkAch() {
  const s = S(); const got = [];
  for (const a of D.ACHIEVEMENTS) {
    if (B.save.ach[a.id]) continue;
    let ok = false;
    try { ok = !!a.test(G, s); } catch (e) { ok = false; }
    if (ok) { B.save.ach[a.id] = 1; got.push(a); }
  }
  if (got.length) {
    B.persist(); B.audio.play('ach');
    for (const a of got) B.ui.achToast(a);
    B.ui.syncAchCount();
  }
}
function clearWorld(keepAllies) {
  G.enemies.length = 0; G.shots.length = 0; G.bullets.length = 0;
  G.gems.length = 0; G.coins.length = 0; G.drops.length = 0; G.telegraphs.length = 0;
  G.slashes.length = 0; G.novas.length = 0; G.zaps.length = 0; G.delayed.length = 0;
  G.turrets.length = 0;
  if (!keepAllies) G.minions.length = 0;
  G.portal = null; G.boss = null; G.transition = null; G.bossIntro = 0; G.echo = null;
}
function resetField() {
  clearWorld(false);
  G.time = 0; G.phase = 'field'; G.timeScale = 1; G.dying = 0; G.winTimer = 0;
  G.dir = { spawnT: .8, waveIdx: 0, eliteIdx: 0, miniIdx: 0 };
  G.lastWave = []; G.waveFirstPick = true; G.damageTakenLoc = 0; G.bossHitOnce = false;
  if (G.player) { G.player.x = 0; G.player.z = 0; G.player.iframe = 1.2; G.player.slowT = 0; G.player.dashT = 0; }
  placeBots(true);
  G.cam.shake = 0; G.cam.dip = 0;
  B.ui.hideBossBar(); G.buildDirty = true;
}
G.makeCode = () => {
  const w = G.weapons.map(x => x.id + ':' + x.lvl + (x.evolved ? 'e' : '')).join(',');
  const p = Object.keys(G.pass).map(id => id + ':' + G.pass[id].n).join(',');
  return G.heroId + '|' + w + '|' + p + '|' + G.locIdx;
};
G.parseCode = str => {
  try {
    const parts = String(str).trim().replace(/^#?b=/, '').split('|');
    const h = D.HEROES.find(x => x.id === parts[0]); if (!h) return null;
    const weapons = [];
    for (const s of (parts[1] || '').split(',')) {
      if (!s) continue;
      const m = s.match(/^([a-zA-Z]+):([1-5])(e?)$/);
      if (m && D.WEAPONS[m[1]]) weapons.push({ id: m[1], lvl: +m[2], evolved: m[3] === 'e' });
    }
    const pass = {};
    for (const s of (parts[2] || '').split(',')) {
      if (!s) continue;
      const m = s.match(/^([a-zA-Z]+):(\d+)$/);
      if (m && D.PASSIVES.some(p => p.id === m[1])) pass[m[1]] = +m[2];
    }
    const loc = B.clamp(parseInt(parts[3] || '0', 10) || 0, 0, D.LOCATIONS.length - 1);
    if (!weapons.length) weapons.push({ id: h.weapon, lvl: 1, evolved: false });
    return { hero: h.id, loc, build: { weapons: weapons.slice(0, BAL.weaponSlots), pass } };
  } catch (e) { return null; }
};
function applyBuild(b) {
  const ws = [];
  for (const w of (b.weapons || []).slice(0, BAL.weaponSlots)) {
    if (D.WEAPONS[w.id]) ws.push({ id: w.id, lvl: B.clamp(w.lvl | 0, 1, 5), t: .3, bonus: w.evolved ? 1 : 0, a: 0, evolved: !!w.evolved, blades: null });
  }
  if (ws.length) G.weapons = ws;
  for (const id in (b.pass || {})) {
    const p = D.PASSIVES.find(x => x.id === id); if (!p) continue;
    const n = B.clamp(b.pass[id] | 0, 1, p.max);
    G.pass[id] = { n, v: p.base * n };
  }
  let ups = 0;
  for (const w of G.weapons) ups += (w.lvl - 1) + (w.evolved ? 1 : 0);
  for (const id in G.pass) ups += G.pass[id].n;
  G.level = 1 + ups; G.xp = 0; G.xpNext = BAL.xpNeed(G.level);
}
function spawnBots(n) {
  G.bots.length = 0;
  for (let i = 0; i < n; i++) {
    const def = D.BOTS[i % D.BOTS.length];
    G.bots.push({ id: i, name: def.name, color: def.color, kind: def.kind, shot: def.shot,
      x: 0, y: 0, z: 0, hp: 1, maxhp: 1, t: B.rand(.2, .9), face: 0, bob: B.rand(0, 6),
      iframe: 1.2, flash: 0, down: false, downT: 0, revive: 0, seed: B.rand(0, 10) });
  }
  scaleBots(true);
}
function scaleBots(full) {
  for (const b of G.bots) {
    b.maxhp = 60 + G.level * 7;
    if (full || b.hp > b.maxhp) b.hp = b.maxhp;
    if (full) { b.down = false; b.downT = 0; b.revive = 0; b.iframe = 1.2; }
  }
}
function placeBots(full) {
  const p = G.player; if (!p) return;
  for (let i = 0; i < G.bots.length; i++) {
    const a = i / Math.max(1, G.bots.length) * B.TAU;
    G.bots[i].x = p.x + Math.cos(a) * 3.6;
    G.bots[i].z = p.z + Math.sin(a) * 3.6;
  }
  scaleBots(full);
}
function botUp(b) {
  b.down = false; b.hp = Math.round(b.maxhp * .6); b.iframe = 1.6; b.revive = 0; b.downT = 0;
  B.fx.ring(b.x, .1, b.z, b.color, 4, .5); B.fx.burst(b.x, 1, b.z, b.color, 14, 7);
  B.audio.play('revive'); B.ui.announce('🫂 ' + b.name + ' в строю', 'good');
}
function hurtBot(b, dmg) {
  if (b.down || b.iframe > 0) return;
  const d = Math.max(1, Math.round(dmg));
  b.hp -= d; b.iframe = .6; b.flash = 1;
  B.fx.text(b.x, 2.1, b.z, '-' + d, '#ff9f43');
  if (b.hp <= 0) {
    b.hp = 0; b.down = true; b.downT = BAL.botDownTime; b.revive = 0;
    B.fx.burst(b.x, 1, b.z, b.color, 18, 8); B.audio.play('hurt');
    B.ui.announce('🤝 ' + b.name + ' пал<small>встань рядом, чтобы поднять</small>', 'danger');
  }
}
function botAttack(b, tgt, a, dmg) {
  if (b.kind === 'melee') {
    B.cap(G.slashes, { x: b.x, z: b.z, ang: a, arc: 2.2, range: 5.6, dmg, t: 0, ttl: .2, bossHit: true, ally: true }, BAL.slashCap);
    for (const e of G.enemies) {
      if (e.dead) continue;
      if (B.d2(b.x, b.z, e.x, e.z) < (5.6 + e.r) ** 2 && Math.abs(B.angDiff(a, B.angTo(b.x, b.z, e.x, e.z))) < 1.1) damageEnemy(e, dmg, a, 11);
    }
    if (G.boss && B.d2(b.x, b.z, G.boss.x, G.boss.z) < (5.6 + G.boss.r) ** 2) damageBoss(dmg);
    B.audio.play('slash');
  } else {
    B.cap(G.shots, { type: b.shot, x: b.x, y: 1.3, z: b.z, vx: Math.cos(a) * 29, vz: Math.sin(a) * 29,
      dmg, pierce: 1, hit: new Set(), ttl: 1.1, r: .3, ally: true, sp: 29, splash: 2.9, target: tgt, trailT: 0 }, BAL.shotCap);
    B.audio.play('shoot');
  }
}
function updateBots(dt) {
  const p = G.player;
  for (let i = 0; i < G.bots.length; i++) {
    const b = G.bots[i];
    b.iframe -= dt; b.flash = Math.max(0, b.flash - dt * 5); b.bob += dt * 8;
    if (b.down) {
      b.downT -= dt;
      if (B.d2(b.x, b.z, p.x, p.z) < BAL.botReviveR * BAL.botReviveR) {
        b.revive += dt;
        if (b.revive >= BAL.botReviveTime) { botUp(b); continue; }
      } else b.revive = Math.max(0, b.revive - dt * .5);
      if (b.downT <= 0) botUp(b);
      continue;
    }
    const melee = b.kind === 'melee';
    const range = melee ? 5.4 : 18;
    const dmg = (7 + G.level * 1.3) * (melee ? 1.5 : 1);
    const tgt = nearest(b.x, b.z, 28);
    let tx, tz;
    if (tgt) {
      const d = Math.sqrt(B.d2(b.x, b.z, tgt.x, tgt.z));
      const a = B.angTo(b.x, b.z, tgt.x, tgt.z);
      b.face = a;
      if (d > range * .8) { tx = tgt.x; tz = tgt.z; } else { tx = b.x; tz = b.z; }
      b.t -= dt;
      if (d <= range && b.t <= 0) {
        b.t = Math.max(.35, (melee ? 1.0 : 1.15) - Math.min(.45, G.level * .012));
        botAttack(b, tgt, a, dmg);
      }
    } else {
      const ang = i / Math.max(1, G.bots.length) * B.TAU + G.totalTime * .25;
      tx = p.x + Math.cos(ang) * 4.2; tz = p.z + Math.sin(ang) * 4.2;
      b.face = B.angTo(b.x, b.z, tx, tz);
      b.t -= dt;
    }
    const dd = Math.sqrt(B.d2(b.x, b.z, tx, tz));
    if (dd > .3) {
      const sp = Math.min(13 + G.level * .1, dd * 4);
      const a2 = B.angTo(b.x, b.z, tx, tz);
      b.x += Math.cos(a2) * sp * dt; b.z += Math.sin(a2) * sp * dt;
    }
    if (b.iframe <= 0) forNear(b.x, b.z, 3, e => {
      if (e.dead || b.iframe > 0 || b.down) return;
      if (B.d2(b.x, b.z, e.x, e.z) < (e.r + .8) ** 2) hurtBot(b, e.dmg * .55);
    });
    clampUnit(b, 1.4);
  }
}
G.startRun = (heroId, locIdx, diffIdx, opts) => {
  opts = opts || {};
  G.daily = !!opts.daily;
  G.dailySeed = G.daily ? B.dailyToday().seed : 0;
  G.cheatRun = cheatsOn();
  G.runBuild = (!G.daily && opts.build) ? opts.build : null;
  G.fromCode = !!G.runBuild;
  G.heroId = D.HEROES.some(h => h.id === heroId) ? heroId : 'knight';
  G.locIdx = G.daily ? 0 : B.clamp(locIdx | 0, 0, D.LOCATIONS.length - 1);
  G.startLoc = G.locIdx;
  G.diff = G.daily ? 1 : B.clamp(diffIdx | 0, 0, 2);
  G.loop = 0; G.loc = D.LOCATIONS[G.locIdx];
  G.gold = 0; G.kills = 0; G.locsDone = 0; G.banked = false; G.vampStacks = 0; G.reviveUsed = false;
  G.level = 1; G.xp = 0; G.xpNext = BAL.xpNeed(1); G.totalTime = 0; G.acc = 0;
  G.pass = {}; G.relics = []; G.relicMods = {}; G.rune = null; G.curse = null; G.curseOffer = null;
  G.combo = 0; G.comboT = -9; G.pickStreak = 0; G.bestCombo = 0; G.longestPick = 0;
  G.swordsBroken = 0; G.firstHitBoss = 0; G.loopRelicPending = false; G.cardMode = 'level';
  G.hitMark = 0; G.killMark = 0; G.hurtDirT = 0; G.vmKick = 0; G.achT = 0; G.stepT = 0;
  G.echoDay = G.daily ? null : D.ECHOES[B.daySeed() % D.ECHOES.length];
  G.rerolls = BAL.baseRerolls + (G.daily ? 0 : B.save.meta.rer);
  G.weapons = [{ id: hero().weapon, lvl: 1, t: .4, bonus: 0, a: 0, evolved: false, blades: null }];
  G.minions.length = 0;
  if (G.runBuild) applyBuild(G.runBuild);
  G.player = { x: 0, y: 0, z: 0, r: BAL.playerR, hp: 1, bob: 0, moving: false, face: 0,
    dashT: 0, dashCd: 0, dashVx: 1, dashVz: 0, iframe: 0, flash: 0, slowT: 0, trailT: 0 };
  spawnBots(G.daily ? 0 : B.clamp(G.sel.bots | 0, 0, 4));
  recalcStats(); G.player.hp = G.stats.maxhp;
  if (G.daily) B.seedStart(G.dailySeed); else B.seedOff();
  B.fx.clear(); B.input.resetLook();
  B.render.onLocation(G.loc);
  resetField();
  const s = S();
  s.runs++; s.heroes[G.heroId] = 1;
  if (G.daily) s.daily++;
  if (G.bots.length >= 4) s.coop4++;
  B.persist();
  B.audio.setMode(G.loc.music); B.ui.showRun();
  const note = G.daily ? '🗓️ Ежедневный #' + G.dailySeed + ' • все равны'
    : (G.fromCode ? '📋 сборка из кода' : diff().n + (G.cheatRun ? ' • 👾 ЧИТЫ' : ''));
  B.ui.announce(`${G.loc.icon} ${G.loc.name}<small>${G.loc.sub} • ${note}</small>`, 'info');
  const wantCurse = !G.daily && (G.sel.curse || Math.random() < BAL.curseChance);
  if (wantCurse && rollCurseOffer()) { G.mode = 'curse'; B.audio.play('curse'); B.ui.showCurse(); }
  else G.offerRune();
  checkAch();
};
G.musicMode = () => G.phase === 'boss' ? 'boss' : G.loc.music;
G.pause = () => { if (G.mode !== 'run') return; G.mode = 'pause'; G.acc = 0; B.audio.setMode('off'); B.input.unlock(); B.ui.showPause(); };
G.resume = () => { if (G.mode !== 'pause') return; G.mode = 'run'; B.audio.setMode(G.musicMode()); B.ui.hidePause(); B.input.lock2(); };
function bankGold() {
  if (G.cheatRun) return;
  if (!G.banked && G.gold > 0) { B.save.gold += G.gold; G.banked = true; B.persist(); }
}
G.restart = () => { bankGold(); G.startRun(G.heroId, G.startLoc, G.diff, { daily: G.daily, build: G.runBuild }); };
G.toMenu = () => {
  bankGold(); clearWorld(false); B.fx.clear(); B.seedOff(); B.input.unlock();
  G.weapons.length = 0; G.bots.length = 0; G.player = null; G.mode = 'menu';
  G.curse = null; G.rune = null; G.echo = null;
  G.loc = D.LOCATIONS[0]; B.render.onLocation(G.loc);
  B.audio.setMode('menu'); B.ui.showMenu();
};
function endRun(win) {
  if (G.mode === 'win' || G.mode === 'over') return;
  bankGold(); B.seedOff(); B.input.unlock();
  G.lastCode = G.makeCode();
  const s = S();
  if (!G.cheatRun) s.gold += G.gold;
  s.loopMax = Math.max(s.loopMax, G.loop);
  s.comboMax = Math.max(s.comboMax, G.bestCombo);
  if (G.daily) {
    const t = B.dailyToday(), d = B.dailyLoad();
    if (d.seed !== t.seed) { d.seed = t.seed; d.date = t.label; d.plays = 0; d.best = { lvl: 0, kills: 0, locs: 0, gold: 0 }; }
    d.plays++;
    const sc = o => (o.locs || 0) * 1e6 + (o.kills || 0) * 1e3 + (o.lvl || 0);
    const cur = { lvl: G.level, kills: G.kills, locs: G.locsDone, gold: G.gold };
    if (sc(cur) > sc(d.best)) d.best = cur;
    B.dailySave(d);
  } else if (!G.cheatRun) {
    const b = B.save.best;
    b.lvl = Math.max(b.lvl, G.level); b.kills = Math.max(b.kills, G.kills); b.locs = Math.max(b.locs, G.locsDone);
  }
  B.persist(); checkAch();
  G.timeScale = 1; G.dying = 0; G.winTimer = 0;
  G.curse = null; G.rune = null; G.echo = null;
  G.mode = win ? 'win' : 'over';
  B.audio.setMode('off'); B.ui.showEnd(win);
}
G.nextLocation = () => {
  if (G.locIdx < D.LOCATIONS.length - 1) G.locIdx++;
  else { G.loop++; G.locIdx = 0; G.loopRelicPending = true; }
  G.loc = D.LOCATIONS[G.locIdx];
  G.rune = null;
  B.render.onLocation(G.loc);
  resetField(); recalcStats();
  G.player.hp = Math.min(G.stats.maxhp, G.player.hp + G.stats.maxhp * .5);
  B.audio.setMode(G.loc.music); B.ui.showRun();
  B.ui.announce(`${G.loc.icon} ${G.loc.name}<small>${G.loop ? 'ПЕТЛЯ +' + G.loop + ' — враги крепче, золота больше, реликвия в подарок' : G.loc.sub}</small>`, 'info');
  G.offerRune();
};
function cursePool() {
  const pool = [];
  for (const c of D.CURSES) {
    if (c.id === 'gold' && G.pass.greed) continue;
    if (c.id === 'cd' && !G.weapons.some(w => D.WEAPONS[w.id] && D.WEAPONS[w.id].lv[0].cd)) continue;
    pool.push(c);
  }
  return pool;
}
function pickCurse(exclude) {
  const pool = cursePool().filter(c => !exclude || c.id !== exclude);
  if (!pool.length) return null;
  const base = B.pick(pool);
  const c = { id: base.id, icon: base.icon, name: base.name, desc: base.desc, reward: base.reward, rt: base.rt };
  if (c.id === 'cd') {
    const cands = G.weapons.filter(w => D.WEAPONS[w.id] && D.WEAPONS[w.id].lv[0].cd);
    if (!cands.length) return null;
    c.weapon = B.pick(cands).id;
    c.desc = 'Перезарядка «' + D.WEAPONS[c.weapon].name + '» ×2';
  }
  return c;
}
function rollCurseOffer() { G.curseOffer = pickCurse(null); return !!G.curseOffer; }
G.rerollCurse = () => {
  if (G.mode !== 'curse' || G.rerolls <= 0) return;
  const next = pickCurse(G.curseOffer ? G.curseOffer.id : null);
  if (!next) return;
  G.rerolls--; G.curseOffer = next; B.audio.play('ui'); B.ui.showCurse();
};
G.acceptCurse = () => {
  if (G.mode !== 'curse' || !G.curseOffer) return;
  G.curse = G.curseOffer; G.curseOffer = null;
  if (G.curse.reward === 'reroll') G.rerolls++;
  S().curses++; B.persist();
  recalcStats(); G.buildDirty = true;
  B.audio.play('curse');
  B.ui.announce(`${G.curse.icon} ${G.curse.name}<small>${G.curse.desc} • ${G.curse.rt}</small>`, 'danger');
  B.ui.hideCurse(); checkAch(); G.offerRune();
};
G.declineCurse = () => { if (G.mode !== 'curse') return; G.curseOffer = null; B.audio.play('ui'); B.ui.hideCurse(); G.offerRune(); };
G.offerRune = () => {
  if (G.daily) { G.mode = 'run'; B.input.lock2(); return; }
  G.cardMode = 'rune'; G.chestMode = false; G.cardFloor = 0;
  G.cards = D.RUNES.map(r => ({ t: 'rune', rune: r, rar: 1, rarName: 'РУНА', icon: r.icon, name: r.name,
    lvlText: G.loc.icon + ' ' + G.loc.name, desc: r.desc + '<br><span class="hint">действует до конца локации</span>' }));
  G.mode = 'rune'; B.audio.play('rune'); B.input.unlock(); B.ui.showLevelUp();
};
function rollRarity(floor) {
  const luck = G.stats.luck || 0;
  const w = [62, 26 * (1 + luck * .6), 9 * (1 + luck * 1.2), 3 * (1 + luck * 1.8)];
  for (let i = 0; i < floor && i < 4; i++) w[i] = 0;
  let sum = w[0] + w[1] + w[2] + w[3];
  if (sum <= 0) return 3;
  let r = Math.random() * sum;
  for (let i = 0; i < 4; i++) { r -= w[i]; if (r <= 0) return i; }
  return 3;
}
const canEvolve = w => !w.evolved && w.lvl >= 5 && D.WEAPONS[w.id] && D.WEAPONS[w.id].evoReq && !!G.pass[D.WEAPONS[w.id].evoReq];
function relicCard() {
  const avail = D.RELICS.filter(r => !G.relics.some(x => x.id === r.id));
  if (!avail.length) return null;
  const r = B.pick(avail);
  return { t: 'relic', relic: r, rar: 2, rarName: 'РЕЛИКВИЯ', icon: r.icon, name: r.name,
    lvlText: 'дар и цена', desc: '<b class="plus">' + r.plus.t + '</b><br><b class="minus">' + r.minus.t + '</b>' };
}
function rollCards(n, floor) {
  floor = floor || 0;
  const pool = [];
  for (const w of G.weapons) if (canEvolve(w)) pool.push({ t: 'evo', id: w.id, w: 120 });
  for (const w of G.weapons) if (w.lvl < 5 && !w.evolved) pool.push({ t: 'wl', id: w.id, w: 3 });
  if (G.weapons.length < BAL.weaponSlots) for (const id in D.WEAPONS) if (!G.weapons.some(w => w.id === id)) pool.push({ t: 'wn', id, w: 2.2 });
  for (const p of D.PASSIVES) { const st = G.pass[p.id]; if (!st || st.n < p.max) pool.push({ t: 'p', id: p.id, w: 2 }); }
  const cards = [];
  let guard = 0;
  while (cards.length < n && pool.length && guard++ < 60) {
    let sum = 0; for (const c of pool) sum += c.w;
    let r = Math.random() * sum, idx = 0;
    for (let i = 0; i < pool.length; i++) { r -= pool[i].w; if (r <= 0) { idx = i; break; } }
    cards.push(pool.splice(idx, 1)[0]);
  }
  const fillers = [{ t: 'gold' }, { t: 'heal' }, { t: 'rer' }];
  while (cards.length < n && fillers.length) cards.push(fillers.shift());
  const out = cards.map(c => {
    const rar = c.t === 'evo' ? 4 : rollRarity(floor);
    const R = D.RARITIES[rar];
    const card = Object.assign({}, c, { rar });
    if (c.t === 'evo') {
      const d = D.WEAPONS[c.id];
      card.icon = '🌟'; card.name = d.evoName; card.lvlText = 'ЭВОЛЮЦИЯ ОРУЖИЯ';
      card.desc = `${d.name} обретает истинную форму: +100% урона и мощный визуал.`;
    } else if (c.t === 'wl') {
      const w = G.weapons.find(x => x.id === c.id), d = D.WEAPONS[c.id];
      card.icon = d.icon; card.name = d.name; card.lvlText = `Уровень ${w.lvl} → ${w.lvl + 1}`;
      card.desc = d.desc + (rar > 0 ? ` Бонус редкости: +${[0, 8, 16, 25][rar]}% урона.` : '');
    } else if (c.t === 'wn') {
      const d = D.WEAPONS[c.id];
      card.icon = d.icon; card.name = d.name; card.lvlText = '✨ НОВОЕ ОРУЖИЕ';
      card.desc = d.desc + (rar > 0 ? ` Бонус редкости: +${[0, 8, 16, 25][rar]}% урона.` : '');
    } else if (c.t === 'p') {
      const p = D.PASSIVES.find(x => x.id === c.id);
      card.val = Math.max(1, Math.round(p.base * R.m));
      card.icon = p.icon; card.name = p.n;
      const st = G.pass[c.id];
      card.lvlText = st ? `Стак ${st.n} → ${st.n + 1}` : 'Новый пассив';
      card.desc = p.d(card.val);
    } else if (c.t === 'gold') {
      card.icon = '🪙'; card.name = 'Мешок золота'; card.lvlText = 'Утешительный приз';
      card.val = Math.round(25 * R.m); card.desc = `+${card.val} золота в копилку забега.`;
    } else if (c.t === 'heal') {
      card.icon = '🧪'; card.name = 'Эликсир жизни'; card.lvlText = 'Утешительный приз';
      card.val = Math.round(20 * R.m); card.desc = `Восстановить ${card.val}% макс. HP.`;
    } else {
      card.icon = '🎲'; card.name = 'Кости Судьбы'; card.lvlText = 'Утешительный приз';
      card.desc = '+2 реролла улучшений.';
    }
    return card;
  });
  const force = G.loopRelicPending;
  if (!G.chestMode && G.relics.length < BAL.relicCap && (force || Math.random() < BAL.relicChance)) {
    const rc = relicCard();
    if (rc && out.length) { out[B.randi(0, out.length - 1)] = rc; G.loopRelicPending = false; }
  }
  return out;
}
function openLevelUp(chest) {
  if (G.mode !== 'run' || G.dying > 0) return;
  G.mode = 'levelup'; G.cardMode = chest ? 'chest' : 'level';
  G.chestMode = !!chest; G.cardFloor = chest ? 2 : 0;
  G.cards = rollCards(3, G.cardFloor);
  G.cam.fov += 3;
  B.fx.ring(G.player.x, .1, G.player.z, chest ? '#ffb02e' : '#7dff3f', 7, .5);
  B.audio.play(chest ? 'chest' : 'level');
  B.input.unlock(); B.ui.showLevelUp();
}
G.reroll = () => {
  if (G.mode !== 'levelup' || G.rerolls <= 0) return;
  if (G.daily) B.seedOn();
  G.rerolls--; G.cards = rollCards(3, G.cardFloor);
  if (G.daily) B.seedOff();
  B.audio.play('ui'); B.ui.showLevelUp();
};
G.applyCard = i => {
  const c = G.cards[i];
  if (!c || (G.mode !== 'levelup' && G.mode !== 'rune')) return;
  if (G.daily) B.seedOn();
  const bonus = [0, .08, .16, .25, 0][c.rar] || 0;
  if (c.t === 'rune') {
    G.rune = c.rune; S().runes++; B.persist();
    recalcStats(); G.buildDirty = true;
    B.audio.play('rune');
    B.ui.announce(`${c.rune.icon} ${c.rune.name}<small>${c.rune.desc}</small>`, 'info');
    if (G.daily) B.seedOff();
    G.mode = 'run'; G.cardMode = 'level'; B.ui.hideLevelUp(); B.input.lock2();
    return;
  }
  if (c.t === 'evo') {
    const w = G.weapons.find(x => x.id === c.id);
    if (w) { w.evolved = true; w.lvl = 5; w.bonus += 1; B.ui.announce(`🌟 ЭВОЛЮЦИЯ!<small>${D.WEAPONS[c.id].evoName}</small>`, 'good'); }
  } else if (c.t === 'wl') {
    const w = G.weapons.find(x => x.id === c.id);
    if (w) { w.lvl = Math.min(5, w.lvl + 1); w.bonus += bonus; G.swordsBroken++; }
  } else if (c.t === 'wn') {
    if (G.weapons.length < BAL.weaponSlots) G.weapons.push({ id: c.id, lvl: 1, t: .3, bonus, a: 0, evolved: false, blades: null });
  } else if (c.t === 'p') {
    const st = G.pass[c.id] || (G.pass[c.id] = { n: 0, v: 0 });
    st.n++; st.v += c.val;
  } else if (c.t === 'relic') {
    const r = c.relic;
    G.relics.push({ id: r.id, name: r.name, icon: r.icon, plus: r.plus.t, minus: r.minus.t });
    for (const e of [r.plus, r.minus]) G.relicMods[e.s] = (G.relicMods[e.s] || 0) + e.v;
    B.ui.announce(`${r.icon} РЕЛИКВИЯ: ${r.name}<small><b class="plus">${r.plus.t}</b> • <b class="minus">${r.minus.t}</b></small>`, 'info');
  } else if (c.t === 'gold') {
    G.gold += c.val; B.fx.text(G.player.x, 2.4, G.player.z, '+' + c.val + ' 🪙', '#ffb02e');
  } else if (c.t === 'heal') {
    const h = Math.round(G.stats.maxhp * c.val / 100);
    G.player.hp = Math.min(G.stats.maxhp, G.player.hp + h);
    B.fx.text(G.player.x, 2.4, G.player.z, '+' + h, '#7dff3f'); B.audio.play('heal');
  } else { G.rerolls += 2; }
  recalcStats(); G.buildDirty = true;
  B.audio.play('card');
  B.fx.burst(G.player.x, 1.2, G.player.z, D.RARITIES[c.rar].c, 20, 8);
  if (G.daily) B.seedOff();
  G.mode = 'run'; B.ui.hideLevelUp(); B.input.lock2();
  checkAch();
};
function checkLevel() {
  if (G.mode === 'run' && G.dying <= 0 && G.xp >= G.xpNext) {
    G.xp -= G.xpNext; G.level++; G.xpNext = BAL.xpNeed(G.level);
    scaleBots(true); openLevelUp(false);
  }
}
function damageEnemy(e, dmg, ang, knock) {
  if (!e || e.dead) return;
  let crit = false;
  if (Math.random() < G.stats.crit) { dmg *= 2; crit = true; }
  dmg = Math.max(1, Math.round(dmg));
  e.hp -= dmg; e.flash = 1; G.hitMark = .16;
  B.fx.text(e.x, e.y + e.r * 1.9, e.z, dmg + (crit ? '!' : ''), crit ? '#ffb02e' : '#fff', crit);
  if (knock && ang !== undefined) { const m = e.mass || 1; e.kx += Math.cos(ang) * knock / m; e.kz += Math.sin(ang) * knock / m; }
  B.audio.play('hit');
  if (e.hp <= 0) killEnemy(e);
}
function damageBoss(dmg) {
  const b = G.boss;
  if (!b || b.dead || G.bossIntro > 0) return;
  let crit = false;
  if (Math.random() < G.stats.crit) { dmg *= 2; crit = true; }
  dmg *= G.stats.bossDmg;
  if (!G.bossHitOnce) {
    if (G.curse && G.curse.id === 'boss') dmg *= .85;
    if (G.rune && G.rune.id === 'boss') dmg *= 1.3;
  }
  dmg = Math.max(1, Math.round(dmg));
  if (!G.bossHitOnce) { G.bossHitOnce = true; G.firstHitBoss = Math.round(dmg / b.maxhp * 100); }
  b.hp -= dmg; b.flash = 1; G.hitMark = .16;
  B.fx.text(b.x + B.rand(-1, 1), b.r * 2.4, b.z + B.rand(-1, 1), dmg + (crit ? '!' : ''), crit ? '#ffb02e' : '#fff', crit);
  B.audio.play('hit');
  if (b.hp <= 0) { b.dead = true; bossKilled(); }
}
function killEnemy(e) {
  if (e.dead) return;
  e.dead = true; G.kills++; S().kills++; G.killMark = .22;
  if (G.stats.vamp > 0 && G.vampStacks < 30) {
    const add = Math.min(G.stats.vamp, 30 - G.vampStacks);
    G.vampStacks += add; recalcStats();
    G.player.hp = Math.min(G.stats.maxhp, G.player.hp + add);
    B.fx.text(G.player.x, 2.6, G.player.z, '+' + add + ' HP', '#ff3fa4');
  }
  const col = G.loc.ecol[e.type] || '#fff';
  B.fx.burst(e.x, e.y + e.r, e.z, col, e.mini ? 30 : e.elite ? 22 : 10, e.mini ? 13 : 8);
  B.audio.play('pop');
  spawnGem(e.x, e.z, e.xp);
  if (e.mini) {
    for (let i = 0; i < 3; i++) spawnGem(e.x + B.rand(-2, 2), e.z + B.rand(-2, 2), 3);
    for (let i = 0; i < 8; i++) spawnCoin(e.x, e.z, false);
  } else if (e.elite) {
    B.cap(G.drops, { kind: 'chest', x: e.x, z: e.z, t: 0 }, 20);
    for (let i = 0; i < 6; i++) spawnCoin(e.x, e.z, false);
    const E = G.echoDay;
    if (E && E.s === 'coin' && Math.random() < E.v) spawnCoin(e.x, e.z, false);
  } else {
    if (Math.random() < (e.goldC || .14) * (1 + G.stats.luck * .5)) spawnCoin(e.x, e.z, true);
    if (Math.random() < .03) B.cap(G.drops, { kind: 'heart', x: e.x, z: e.z, t: 0 }, 20);
  }
}
function damagePlayer(raw, src) {
  const p = G.player;
  if (!p || p.iframe > 0 || G.dying > 0 || G.transition || G.mode !== 'run') return;
  if (cheat('god')) { p.iframe = .5; B.fx.text(p.x, 2.4, p.z, 'IMMORTAL', '#3fd9ff'); return; }
  const dmg = Math.max(1, Math.round(raw) - G.stats.armor);
  p.hp -= dmg; p.iframe = .7; p.flash = 1;
  G.damageTakenLoc += dmg; breakCombo();
  G.hurtFlash = 1; G.cam.shake = Math.max(G.cam.shake, .55);
  if (src && typeof src.x === 'number') { G.hurtDir = B.angTo(p.x, p.z, src.x, src.z); G.hurtDirT = 1; }
  B.fx.text(p.x, 2.2, p.z, '-' + dmg, '#ff4655', true);
  B.fx.burst(p.x, 1.2, p.z, '#ff4655', 12, 7);
  B.audio.play('hurt');
  /* шипы отражают только в живого врага с id — не в пулю и не в босса */
  if (G.stats.thorns > 0 && src && src.id !== undefined && !src.dead && typeof src.hp === 'number')
    damageEnemy(src, G.stats.thorns * G.stats.dmg, B.angTo(p.x, p.z, src.x, src.z), 8);
  if (p.hp <= 0) {
    if (G.pass.revive && !G.reviveUsed) {
      G.reviveUsed = true;
      p.hp = Math.round(G.stats.maxhp * .5); p.iframe = 2.5;
      B.fx.ring(p.x, .1, p.z, '#7dff3f', 12, .8); B.fx.burst(p.x, 1.2, p.z, '#7dff3f', 40, 12);
      B.ui.announce('😇 ВТОРОЕ ДЫХАНИЕ!<small>смерть отступила… один раз</small>', 'good');
      B.audio.play('heal'); return;
    }
    p.hp = 0; G.dying = 1.5; G.timeScale = .3;
    B.fx.burst(p.x, 1.2, p.z, '#ffb02e', 40, 14); B.fx.ring(p.x, .1, p.z, '#ff4655', 9, .8);
    B.audio.play('dead'); B.audio.setMode('off');
  }
}
function spawnGem(x, z, v) {
  if (G.gems.length >= BAL.gemCap) { const g = G.gems.shift(); G.xp += g.v * G.stats.xp; }
  G.gems.push({ x: x + B.rand(-.5, .5), z: z + B.rand(-.5, .5), v, t: B.rand(0, 6), pull: false, vx: 0, vz: 0 });
}
function spawnCoin(x, z, wave) {
  B.cap(G.coins, { x: x + B.rand(-.8, .8), z: z + B.rand(-.8, .8), v: B.randi(1, 3), t: B.rand(0, 6), pull: false, vx: 0, vz: 0, wave: !!wave }, BAL.coinCap);
}
function updatePickups(dt) {
  const p = G.player, mag2 = G.stats.mag * G.stats.mag;
  const pullAll = !!G.transition || G.phase === 'won';
  const collect = (arr, fn) => {
    for (let i = arr.length - 1; i >= 0; i--) {
      const o = arr[i]; o.t += dt;
      const dd = B.d2(o.x, o.z, p.x, p.z);
      if (pullAll || o.pull || dd < mag2) {
        o.pull = true;
        const a = B.angTo(o.x, o.z, p.x, p.z), k = 1 - Math.exp(-10 * dt);
        o.vx = B.lerp(o.vx, Math.cos(a) * 46, k); o.vz = B.lerp(o.vz, Math.sin(a) * 46, k);
        o.x += o.vx * dt; o.z += o.vz * dt;
      }
      if (dd < BAL.pickupR * BAL.pickupR) { fn(o); removeAt(arr, i); }
    }
  };
  collect(G.gems, g => {
    bumpCombo();
    let v = g.v * G.stats.xp * comboMul();
    const E = G.echoDay;
    if (E && E.s === 'xp1' && G.waveFirstPick) { v += E.v; G.waveFirstPick = false; B.fx.text(p.x, 2.9, p.z, '+1 ✨', '#3fd9ff'); }
    G.xp += v; B.audio.play('pick');
  });
  collect(G.coins, c => {
    bumpCombo();
    let mul = diff().gold * loopGold() * G.stats.goldMul * comboMul();
    if (G.curse && G.curse.id === 'gold' && c.wave) mul *= .9;
    const v = Math.max(1, Math.round(c.v * mul));
    G.gold += v; B.audio.play('coin'); B.fx.text(p.x, 2.3, p.z, '+' + v, '#ffd166');
  });
  for (let i = G.drops.length - 1; i >= 0; i--) {
    const o = G.drops[i]; o.t += dt;
    if (B.d2(o.x, o.z, p.x, p.z) < 2.2 * 2.2) {
      removeAt(G.drops, i);
      if (o.kind === 'heart') {
        p.hp = Math.min(G.stats.maxhp, p.hp + 15);
        B.fx.text(p.x, 2.3, p.z, '+15 ❤', '#7dff3f'); B.audio.play('heal');
      } else {
        const g = Math.round(B.randi(10, 25) * G.stats.goldMul);
        G.gold += g; B.fx.text(p.x, 2.8, p.z, '+' + g + ' 🪙', '#ffb02e', true);
        openLevelUp(true); return;
      }
    }
  }
}
function spawnEnemy(type, x, z, o) {
  o = o || {};
  const d = D.ENEMIES[type] || D.ENEMIES.slime, t = G.time;
  const curseHp = (G.curse && G.curse.id === 'hp') ? 1.08 : 1;
  const hpM = G.loc.hpM * diff().hp * loopHp() * curseHp * (o.echo ? BAL.echoHpMul : 1) * (1 + t / 60 * .32) * (o.elite ? 6 : o.mini ? 16 : 1);
  const dmgM = G.loc.dmgM * diff().dmg * loopDmg() * (1 + t / 240) * (o.elite ? 1.5 : o.mini ? 1.6 : 1);
  const e = {
    id: eid++, type, x, z, y: type === 'imp' ? 1.2 : 0,
    hp: Math.round(d.hp * hpM), maxhp: Math.round(d.hp * hpM),
    r: d.r * (o.elite ? 1.35 : o.mini ? 1.6 : 1), sp: d.sp * (1 + t / 600),
    dmg: d.dmg * dmgM, xp: o.mini ? 8 : o.elite ? 3 : d.xp, mass: (d.mass || 1) * (o.mini ? 3 : 1),
    seed: B.rand(0, 10), flash: 0, kx: 0, kz: 0, slowT: 0, slowF: 0, orbitCd: 0, face: 0,
    shootT: B.rand(1.2, 2.8), radT: 3, elite: !!o.elite, mini: !!o.mini, dead: false,
    goldC: d.gold, dashHit: -1
  };
  G.enemies.push(e);
  return e;
}
function spawnAtEdge(type, o) {
  const p = G.player, r0 = 34;
  for (let tries = 0; tries < 6; tries++) {
    const a = B.rand(0, B.TAU), r = r0 + B.rand(0, 9);
    const x = B.clamp(p.x + Math.cos(a) * r, -BAL.worldR + 3, BAL.worldR - 3);
    const z = B.clamp(p.z + Math.sin(a) * r, -BAL.worldR + 3, BAL.worldR - 3);
    if (B.d2(x, z, p.x, p.z) > 16 * 16) return spawnEnemy(type, x, z, o);
  }
  const a = B.angTo(p.x, p.z, 0, 0);
  return spawnEnemy(type, B.clamp(p.x + Math.cos(a) * r0, -BAL.worldR + 3, BAL.worldR - 3), B.clamp(p.z + Math.sin(a) * r0, -BAL.worldR + 3, BAL.worldR - 3), o);
}
function eBullet(x, z, ang, sp, dmg, color) {
  B.cap(G.bullets, { x, y: 1.25, z, vx: Math.cos(ang) * sp, vz: Math.sin(ang) * sp, r: .38, dmg, ttl: 5, color: color || '#ff4d6d' }, BAL.bulletCap);
}
function updateEnemies(dt) {
  const p = G.player, arena = G.phase === 'boss' || G.phase === 'won';
  const echo = G.echo;
  for (const e of G.enemies) {
    if (e.dead) continue;
    e.flash = Math.max(0, e.flash - dt * 6); e.orbitCd -= dt; e.slowT -= dt;
    const sf = e.slowT > 0 ? 1 - e.slowF : 1;
    let tx = p.x, tz = p.z;
    if (echo && B.d2(e.x, e.z, echo.x, echo.z) < BAL.echoR * BAL.echoR) { tx = echo.x; tz = echo.z; }
    const a = B.angTo(e.x, e.z, tx, tz), d = Math.sqrt(B.d2(e.x, e.z, tx, tz));
    const dp = Math.sqrt(B.d2(e.x, e.z, p.x, p.z));
    e.face = a;
    let mx = Math.cos(a), mz = Math.sin(a);
    if (e.type === 'imp') {
      const w = Math.sin(G.totalTime * 6 + e.seed) * .7;
      mx += Math.cos(a + Math.PI / 2) * w; mz += Math.sin(a + Math.PI / 2) * w;
      e.y = 1.15 + Math.sin(G.totalTime * 3 + e.seed) * .28;
    }
    if (e.type === 'shaman') {
      if (d < 12) { mx = -mx; mz = -mz; }
      else if (d < 17) { mx = Math.cos(a + Math.PI / 2); mz = Math.sin(a + Math.PI / 2); }
      e.shootT -= dt;
      if (e.shootT <= 0 && dp < 38) {
        eBullet(e.x, e.z, B.angTo(e.x, e.z, p.x, p.z), D.ENEMIES.shaman.shoot.sp, e.dmg);
        e.shootT = D.ENEMIES.shaman.shoot.cd * B.rand(.9, 1.2);
        B.audio.play('shoot');
      }
    }
    if (e.mini) {
      e.radT -= dt;
      if (e.radT <= 0) { e.radT = 4.5; for (let i = 0; i < 10; i++) eBullet(e.x, e.z, i / 10 * B.TAU, 9.4, e.dmg * .6); B.audio.play('fire'); }
    }
    const l = Math.hypot(mx, mz) || 1;
    e.x += (mx / l * e.sp * sf + e.kx) * dt;
    e.z += (mz / l * e.sp * sf + e.kz) * dt;
    const kd = Math.exp(-6 * dt); e.kx *= kd; e.kz *= kd;
    const cell = G.grid.get(Math.floor(e.x / 6) + Math.floor(e.z / 6) * 4096);
    if (cell) for (let i = 0; i < Math.min(3, cell.length); i++) {
      const o = cell[i]; if (o === e || o.dead) continue;
      const dd = B.d2(e.x, e.z, o.x, o.z), min = (e.r + o.r) * .85;
      if (dd < min * min && dd > .01) {
        const dl = Math.sqrt(dd), push = (min - dl) * .5;
        e.x += (e.x - o.x) / dl * push; e.z += (e.z - o.z) / dl * push;
      }
    }
    if (arena) { const dc = Math.hypot(e.x, e.z) || 1; if (dc > BAL.arenaR - 1.4) { e.x *= (BAL.arenaR - 1.4) / dc; e.z *= (BAL.arenaR - 1.4) / dc; } }
    else { e.x = B.clamp(e.x, -BAL.worldR + 1.4, BAL.worldR - 1.4); e.z = B.clamp(e.z, -BAL.worldR + 1.4, BAL.worldR - 1.4); }
    if (dp < e.r + p.r) { damagePlayer(e.dmg, e); e.kx -= Math.cos(a) * 7; e.kz -= Math.sin(a) * 7; }
    if (!arena && B.d2(e.x, e.z, p.x, p.z) > 78 * 78) e.dead = true;
  }
  for (let i = G.enemies.length - 1; i >= 0; i--) if (G.enemies[i].dead) removeAt(G.enemies, i);
}
function fireWeapon(w, s) {
  const p = G.player;
  const fwd = B.input.look.yaw;
  const aim = t => t ? B.angTo(p.x, p.z, t.x, t.z) : -fwd - Math.PI / 2;
  switch (w.id) {
    case 'sword': case 'scythe': {
      const t = nearest(p.x, p.z, s.range + 3); if (!t) return false;
      const ang = aim(t);
      const swing = a => {
        B.cap(G.slashes, { x: p.x, z: p.z, ang: a, arc: s.arc, range: s.range, dmg: s.dmg, t: 0, ttl: .2, bossHit: false, wide: w.id === 'scythe' }, BAL.slashCap);
        for (const e of G.enemies) {
          if (e.dead) continue;
          if (B.d2(p.x, p.z, e.x, e.z) < (s.range + e.r) ** 2 && Math.abs(B.angDiff(a, B.angTo(p.x, p.z, e.x, e.z))) < s.arc / 2)
            damageEnemy(e, s.dmg, a, 16);
        }
        B.audio.play('slash');
      };
      swing(ang);
      if (s.double) delay(.13, () => { if (G.mode === 'run' && G.player) swing(ang + Math.PI); });
      G.vmKick = 1;
      return true;
    }
    case 'fireball': {
      const t = nearest(p.x, p.z, 40); if (!t) return false;
      for (let i = 0; i < s.n; i++) delay(i * .12, () => {
        if (G.mode !== 'run' || !G.player) return;
        const tt = nearest(p.x, p.z, 40);
        const a = aim(tt);
        B.cap(G.shots, { type: 'fire', x: p.x, y: 1.35, z: p.z, vx: Math.cos(a) * s.sp, vz: Math.sin(a) * s.sp, sp: s.sp,
          dmg: s.dmg, splash: s.splash, target: tt, ttl: 2.4, r: .45, trailT: 0 }, BAL.shotCap);
        B.audio.play('fire');
      });
      G.vmKick = 1;
      return true;
    }
    case 'arrows': case 'daggers': {
      const t = nearest(p.x, p.z, 40); if (!t) return false;
      const base = aim(t), dag = w.id === 'daggers';
      for (let i = 0; i < s.n; i++) {
        const a = dag ? base + B.rand(-s.spread / 2, s.spread / 2) : base + (i - (s.n - 1) / 2) * .14;
        B.cap(G.shots, { type: dag ? 'dagger' : 'arrow', x: p.x, y: 1.35, z: p.z, vx: Math.cos(a) * s.sp, vz: Math.sin(a) * s.sp,
          dmg: s.dmg, pierce: s.pierce || 1, hit: new Set(), ttl: dag ? .85 : 1.15, r: dag ? .26 : .3, sp: s.sp }, BAL.shotCap);
      }
      B.audio.play('shoot'); G.vmKick = 1;
      return true;
    }
    case 'lightning': {
      let cur = nearest(p.x, p.z, s.range); if (!cur) return false;
      const pts = [{ x: p.x, y: 1.4, z: p.z }], seen = new Set();
      for (let i = 0; i < s.chains && cur; i++) {
        seen.add(cur.id); pts.push({ x: cur.x, y: cur.y + cur.r, z: cur.z });
        damageEnemy(cur, s.dmg);
        cur = nearest(cur.x, cur.z, s.jump, seen);
      }
      B.cap(G.zaps, { pts, dmg: s.dmg, t: 0, ttl: .18, bossHit: false }, BAL.zapCap);
      B.audio.play('zap'); G.vmKick = 1;
      return true;
    }
    case 'frost': {
      if (!nearest(p.x, p.z, s.r + 2)) return false;
      B.cap(G.novas, { x: p.x, z: p.z, max: s.r, dmg: s.dmg, t: 0, ttl: .45, bossHit: false, hostile: false }, BAL.novaCap);
      for (const e of G.enemies) {
        if (!e.dead && B.d2(p.x, p.z, e.x, e.z) < (s.r + e.r) ** 2) {
          damageEnemy(e, s.dmg, B.angTo(p.x, p.z, e.x, e.z), 7);
          e.slowT = s.dur; e.slowF = s.slow;
        }
      }
      B.audio.play('frost'); G.vmKick = 1;
      return true;
    }
    case 'turret': {
      if (G.turrets.length >= BAL.turretCap) G.turrets.shift();
      const a = -fwd - Math.PI / 2 + B.rand(-.6, .6), rr = B.rand(1.6, 3.2);
      G.turrets.push({ x: p.x + Math.cos(a) * rr, z: p.z + Math.sin(a) * rr, hp: s.hp, maxhp: s.hp,
        dmg: s.dmg, fire: s.fire || 1, t: .2, dur: s.dur, range: s.range, face: a });
      B.audio.play('ui'); G.vmKick = 1;
      return true;
    }
    case 'summon': {
      const cap = Math.min(s.max, BAL.minionHardCap);
      if (G.minions.length >= cap) return false;
      const a = B.rand(0, B.TAU);
      G.minions.push({ x: p.x + Math.cos(a) * 2.2, z: p.z + Math.sin(a) * 2.2, hp: s.hp, maxhp: s.hp,
        dmg: s.dmg, dur: s.dur, atkT: .3, atkCd: .9, seed: B.rand(0, 10), face: a });
      B.fx.burst(p.x + Math.cos(a) * 2.2, .6, p.z + Math.sin(a) * 2.2, '#10b981', 12, 6);
      B.audio.play('pop'); G.vmKick = 1;
      return true;
    }
    case 'aura': {
      if (!nearest(p.x, p.z, s.r + 2)) return false;
      B.cap(G.novas, { x: p.x, z: p.z, max: s.r, dmg: s.dmg, t: 0, ttl: .35, bossHit: false, hostile: false, toxic: true }, BAL.novaCap);
      for (const e of G.enemies) if (!e.dead && B.d2(p.x, p.z, e.x, e.z) < (s.r + e.r) ** 2) damageEnemy(e, s.dmg, B.angTo(p.x, p.z, e.x, e.z), 2.5);
      return true;
    }
  }
  return false;
}
function updateWeapons(dt) {
  const p = G.player;
  G.vmKick = Math.max(0, G.vmKick - dt * 5);
  for (const w of G.weapons) {
    const s = wstat(w);
    if (w.id === 'orbit') {
      w.a = (w.a || 0) + (s.rot || 2.6) * dt;
      const blades = [];
      for (let i = 0; i < s.n; i++) { const a = w.a + i / s.n * B.TAU; blades.push({ x: p.x + Math.cos(a) * s.r, y: 1.1, z: p.z + Math.sin(a) * s.r, a }); }
      w.blades = blades;
      forNear(p.x, p.z, s.r + 2.5, e => {
        if (e.dead || e.orbitCd > 0) return;
        for (const b of blades) if (B.d2(b.x, b.z, e.x, e.z) < (e.r + .8) ** 2) {
          e.orbitCd = .35; damageEnemy(e, s.dmg, B.angTo(p.x, p.z, e.x, e.z), 9); break;
        }
      });
      continue;
    }
    w.t -= dt;
    if (w.t <= 0) w.t = fireWeapon(w, s) ? cdOf(w, s) : .2;
  }
  for (let i = G.turrets.length - 1; i >= 0; i--) {
    const tr = G.turrets[i];
    tr.dur -= dt; tr.t -= dt;
    if (tr.dur <= 0 || tr.hp <= 0) { B.fx.burst(tr.x, .6, tr.z, '#f59e0b', 10, 6); removeAt(G.turrets, i); continue; }
    if (tr.t <= 0) {
      const tgt = nearest(tr.x, tr.z, tr.range);
      if (tgt) {
        const a = B.angTo(tr.x, tr.z, tgt.x, tgt.z); tr.face = a;
        B.cap(G.shots, { type: 'arrow', x: tr.x, y: 1.1, z: tr.z, vx: Math.cos(a) * 29, vz: Math.sin(a) * 29,
          dmg: tr.dmg, pierce: 1, hit: new Set(), ttl: 1, r: .26, sp: 29 }, BAL.shotCap);
        tr.t = Math.max(.12, tr.fire * G.stats.cd);
        B.audio.play('shoot');
      } else tr.t = .2;
    }
  }
  for (let i = G.minions.length - 1; i >= 0; i--) {
    const m = G.minions[i];
    m.dur -= dt; m.atkT -= dt;
    if (m.dur <= 0 || m.hp <= 0) { B.fx.burst(m.x, .8, m.z, '#6b7280', 8, 5); removeAt(G.minions, i); continue; }
    const tgt = nearest(m.x, m.z, 21);
    if (tgt) {
      const a = B.angTo(m.x, m.z, tgt.x, tgt.z), d = Math.sqrt(B.d2(m.x, m.z, tgt.x, tgt.z));
      m.face = a;
      if (d > 1.7) { m.x += Math.cos(a) * 9.4 * dt; m.z += Math.sin(a) * 9.4 * dt; }
      else if (m.atkT <= 0) { damageEnemy(tgt, m.dmg * G.stats.dmg, a, 6); m.atkT = m.atkCd; B.fx.burst(tgt.x, 1, tgt.z, '#fff', 4, 4); }
    } else {
      const ap = B.angTo(m.x, m.z, p.x, p.z); m.face = ap;
      if (B.d2(m.x, m.z, p.x, p.z) > 4.4 * 4.4) { m.x += Math.cos(ap) * 8 * dt; m.z += Math.sin(ap) * 8 * dt; }
    }
  }
  updateBots(dt);
}
function explode(x, z, r, dmg) {
  B.fx.burst(x, .8, z, '#ff9f43', 16, 11); B.fx.ring(x, .1, z, '#ffb02e', r, .35);
  G.cam.shake = Math.max(G.cam.shake, .22);
  if (dmg > 0) {
    forNear(x, z, r + 2, e => { if (!e.dead && B.d2(x, z, e.x, e.z) < (r + e.r) ** 2) damageEnemy(e, dmg, B.angTo(x, z, e.x, e.z), 11); });
    const b = G.boss;
    if (b && B.d2(x, z, b.x, b.z) < (r + b.r) ** 2) damageBoss(dmg * .6);
  }
  B.audio.play('boom');
}
function updateShots(dt) {
  for (let i = G.shots.length - 1; i >= 0; i--) {
    const s = G.shots[i]; s.ttl -= dt;
    if (s.type === 'fire') {
      if (!s.target || s.target.dead) s.target = nearest(s.x, s.z, 20);
      if (s.target) {
        const cur = Math.atan2(s.vz, s.vx), want = B.angTo(s.x, s.z, s.target.x, s.target.z);
        const na = cur + B.clamp(B.angDiff(cur, want), -5 * dt, 5 * dt);
        const sp = s.sp || Math.hypot(s.vx, s.vz) || 21;
        s.vx = Math.cos(na) * sp; s.vz = Math.sin(na) * sp;
      }
      s.trailT -= dt;
      if (s.trailT <= 0) { s.trailT = .04; B.fx.glow(s.x, s.y, s.z, '#ff9f43', .5, .3); }
    }
    s.x += s.vx * dt; s.z += s.vz * dt;
    let dead = s.ttl <= 0, hitSomething = false;
    forNear(s.x, s.z, 3, e => {
      if (e.dead || (hitSomething && s.type === 'fire')) return;
      if (B.d2(s.x, s.z, e.x, e.z) > (e.r + s.r) ** 2) return;
      if (s.type === 'fire') { hitSomething = true; dead = true; }
      else if (!s.hit.has(e.id)) {
        s.hit.add(e.id);
        damageEnemy(e, s.dmg, Math.atan2(s.vz, s.vx), 6);
        if (s.hit.size > s.pierce) dead = true;
      }
    });
    if (dead) {
      if (s.type === 'fire') explode(s.x, s.z, s.splash || 3, hitSomething ? s.dmg : s.dmg * .7);
      removeAt(G.shots, i);
    }
  }
}
function updateBullets(dt) {
  const p = G.player, arena = G.phase === 'boss' || G.phase === 'won';
  for (let i = G.bullets.length - 1; i >= 0; i--) {
    const bu = G.bullets[i]; bu.ttl -= dt;
    bu.x += bu.vx * dt; bu.z += bu.vz * dt;
    let dead = bu.ttl <= 0;
    if (arena && Math.hypot(bu.x, bu.z) > BAL.arenaR + 3) dead = true;
    if (!dead) for (let mi = G.minions.length - 1; mi >= 0; mi--) {
      const m = G.minions[mi];
      if (B.d2(bu.x, bu.z, m.x, m.z) < (bu.r + .7) ** 2) { m.hp -= bu.dmg; dead = true; B.fx.burst(m.x, .9, m.z, '#ff4655', 4, 4); break; }
    }
    if (!dead) for (let bi = 0; bi < G.bots.length; bi++) {
      const bo = G.bots[bi];
      if (bo.down) continue;
      if (B.d2(bu.x, bu.z, bo.x, bo.z) < (bu.r + .8) ** 2) { hurtBot(bo, bu.dmg * .7); dead = true; break; }
    }
    if (!dead && B.d2(bu.x, bu.z, p.x, p.z) < (bu.r + p.r) ** 2) { damagePlayer(bu.dmg, bu); dead = true; }
    if (dead) removeAt(G.bullets, i);
  }
}
function updatePlayer(dt) {
  const p = G.player, st = G.stats;
  p.iframe -= dt; p.flash = Math.max(0, p.flash - dt * 5); p.slowT -= dt; p.dashCd -= dt;
  if (st.regen > 0 && p.hp > 0) p.hp = Math.min(st.maxhp, p.hp + st.regen * dt);
  const ax = B.input.axis();
  const wantDash = B.input.takeDash();
  const yaw = B.input.look.yaw;
  p.face = -yaw - Math.PI / 2;
  if (G.transition) { p.moving = false; return; }
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  const rx = Math.cos(yaw), rz = -Math.sin(yaw);
  if (wantDash && p.dashCd <= 0) {
    let dx = fx * ax.y + rx * ax.x, dz = fz * ax.y + rz * ax.x;
    if (Math.hypot(dx, dz) < .1) { dx = fx; dz = fz; }
    const n = Math.hypot(dx, dz) || 1;
    p.dashVx = dx / n; p.dashVz = dz / n;
    p.dashT = BAL.dashT; p.dashCd = BAL.dashCd; p.iframe = Math.max(p.iframe, .32);
    G.dashSerial++; G.cam.fov += 9; G.cam.dip = .18;
    B.audio.play('dash'); B.fx.burst(p.x, .9, p.z, hero().color2, 12, 7);
    if (st.dashHeal > 0) { p.hp = Math.min(st.maxhp, p.hp + st.dashHeal); B.fx.text(p.x, 2.3, p.z, '+' + st.dashHeal, '#7dff3f'); }
  }
  let vx, vz;
  if (p.dashT > 0) {
    p.dashT -= dt; vx = p.dashVx * BAL.dashSp; vz = p.dashVz * BAL.dashSp;
    p.trailT -= dt;
    if (p.trailT <= 0) { p.trailT = .025; B.fx.glow(p.x, 1, p.z, hero().color2, .8, .3); }
    if (st.dashDmg > 0) forNear(p.x, p.z, 3.5, e => {
      if (!e.dead && e.dashHit !== G.dashSerial && B.d2(p.x, p.z, e.x, e.z) < (e.r + 1.6) ** 2) {
        e.dashHit = G.dashSerial;
        damageEnemy(e, st.dashDmg * st.dmg, B.angTo(p.x, p.z, e.x, e.z), 20);
      }
    });
  } else {
    const slow = p.slowT > 0 ? .55 : 1;
    vx = (fx * ax.y + rx * ax.x) * st.spd * slow;
    vz = (fz * ax.y + rz * ax.x) * st.spd * slow;
  }
  p.moving = Math.hypot(vx, vz) > .6;
  p.x += vx * dt; p.z += vz * dt;
  clampUnit(p, 1.6);
  p.bob += dt * (p.moving ? 11 : 3);
  if (p.moving) {
    G.stepT -= dt;
    if (G.stepT <= 0) { G.stepT = .42; B.audio.play('step'); }
  }
}
function spawnEchoWave() {
  const p = G.player, a = B.rand(0, B.TAU);
  G.echo = { x: B.clamp(p.x + Math.cos(a) * BAL.echoDist, -BAL.worldR + 5, BAL.worldR - 5),
    z: B.clamp(p.z + Math.sin(a) * BAL.echoDist, -BAL.worldR + 5, BAL.worldR - 5), t: BAL.echoDur, pulse: 0 };
  for (const type of G.lastWave) spawnAtEdge(type, { echo: true });
  B.fx.ring(G.echo.x, .1, G.echo.z, '#8b5cf6', 9, .7);
  B.ui.announce('🌊 ЭХО-ВОЛНА<small>тень прошлой волны тянет врагов к приманке</small>', 'info');
  B.audio.play('elite');
}
function director(dt) {
  const d = G.dir, t = G.time, loc = G.loc, cap = enemyCap();
  d.spawnT -= dt;
  if (d.spawnT <= 0 && G.enemies.length < cap) {
    d.spawnT = B.lerp(1.15, .34, B.clamp(t / loc.dur, 0, 1)) / diff().spawn / (1 + G.loop * .25);
    const batch = Math.min(5, 1 + Math.floor(t / 45) + (G.loop > 0 ? 1 : 0));
    for (let i = 0; i < batch && G.enemies.length < cap; i++) {
      const w = [['slime', 5]];
      if (t > 15) w.push(['imp', 3 + t / 60]);
      if (t > 40) w.push(['brute', 2]);
      if (t > 70) w.push(['shaman', 1.6]);
      let sum = 0; for (const x of w) sum += x[1];
      let r = Math.random() * sum, type = 'slime';
      for (const x of w) { r -= x[1]; if (r <= 0) { type = x[0]; break; } }
      spawnAtEdge(type);
    }
  }
  if (d.waveIdx < BAL.waves.length && t >= BAL.waves[d.waveIdx]) {
    d.waveIdx++;
    B.ui.announce(`⚔️ ВОЛНА ${d.waveIdx + 1}<small>враги становятся сильнее</small>`, 'danger');
    B.audio.play('elite');
    const comp = [];
    for (let i = 0; i < 6; i++) { comp.push('imp'); spawnAtEdge('imp'); }
    if (G.rune && G.rune.id === 'wave') {
      const miss = G.stats.maxhp - G.player.hp;
      if (miss > 0) {
        const h = Math.round(miss * .2);
        G.player.hp = Math.min(G.stats.maxhp, G.player.hp + h);
        B.fx.text(G.player.x, 2.7, G.player.z, '+' + h + ' 💚', '#7dff3f'); B.audio.play('heal');
      }
    }
    G.waveFirstPick = true;
    if (G.phase !== 'boss' && d.waveIdx % BAL.echoEvery === 0 && G.lastWave.length) spawnEchoWave();
    G.lastWave = comp;
  }
  if (d.eliteIdx < BAL.elites.length && t >= BAL.elites[d.eliteIdx]) {
    d.eliteIdx++;
    spawnAtEdge(B.pick(['brute', 'slime']), { elite: true });
    B.ui.announce('⚠️ ЭЛИТА ПОЯВИЛАСЬ<small>убейте её — выпадет сундук с эпическим лутом</small>', 'danger');
    B.audio.play('elite');
  }
  if (d.miniIdx < BAL.minis.length && t >= BAL.minis[d.miniIdx]) {
    d.miniIdx++;
    spawnAtEdge('brute', { mini: true });
    B.ui.announce('👹 СТРАЖ ВОЛНЫ<small>мини-босс вышел на охоту</small>', 'danger');
    B.audio.play('roar'); G.cam.shake = Math.max(G.cam.shake, .4);
  }
  const portalTime = cheat('fastportal') ? 5 : loc.dur;
  if (t >= portalTime && !G.portal) {
    const a = B.rand(0, B.TAU);
    G.portal = { x: B.clamp(G.player.x + Math.cos(a) * BAL.portalDist, -BAL.worldR + 8, BAL.worldR - 8),
      z: B.clamp(G.player.z + Math.sin(a) * BAL.portalDist, -BAL.worldR + 8, BAL.worldR - 8), t: 0, pulseT: 0 };
    G.phase = 'portal';
    B.ui.announce('🌀 ПОРТАЛ ОТКРЫТ!<small>найдите его по радару и войдите</small>', 'good');
    B.audio.play('portal'); B.fx.ring(G.portal.x, .1, G.portal.z, '#3fd9ff', 14, .8);
  }
}
function updateEcho(dt) {
  if (!G.echo) return;
  G.echo.t -= dt; G.echo.pulse -= dt;
  if (G.echo.pulse <= 0) { G.echo.pulse = .55; B.fx.ring(G.echo.x, .1, G.echo.z, '#8b5cf6', 7, .5); }
  if (G.echo.t <= 0) G.echo = null;
}
function updatePortal(dt) {
  const po = G.portal; if (!po) return;
  po.t += dt; po.pulseT -= dt;
  if (po.pulseT <= 0) {
    po.pulseT = 2.2; B.fx.ring(po.x, .1, po.z, '#3fd9ff', 7, .6);
    if (B.d2(po.x, po.z, G.player.x, G.player.z) < 55 * 55) B.audio.play('pulse');
  }
  for (let i = 0; i < 2; i++) {
    const a = B.rand(0, B.TAU), r = B.rand(2.4, 4.4);
    B.fx.glow(po.x + Math.cos(a) * r, B.rand(.4, 3.4), po.z + Math.sin(a) * r, '#3fd9ff', .4, .5, -Math.cos(a) * 5, 0, -Math.sin(a) * 5);
  }
  if (!G.transition && B.d2(po.x, po.z, G.player.x, G.player.z) < 3.2 * 3.2) {
    G.transition = { t: 0, dur: 1, fired: false };
    B.audio.play('portal');
    for (const g of G.gems) g.pull = true;
    for (const c of G.coins) c.pull = true;
  }
}
function setupBoss() {
  const keep = G.minions.slice();
  clearWorld(true);
  G.minions = keep;
  G.phase = 'boss'; G.portal = null; G.bossHitOnce = false;
  const bd = G.loc.boss, hp = Math.round(bd.hp * diff().hp * loopHp());
  G.boss = { x: 0, y: 0, z: -8, hp, maxhp: hp, r: bd.r, def: bd, phase: 0, idx: 0, atkT: 2.4, tick: 0,
    dmg: bd.dmg * diff().dmg * loopDmg(), emitter: null, charge: null, bob: 0, flash: 0, dead: false, dashHit: -1, face: 0 };
  G.player.x = 0; G.player.z = BAL.arenaR - 9; G.player.iframe = 1.6; G.player.slowT = 0;
  B.input.look.yaw = 0; B.input.look.pitch = 0;
  for (const m of G.minions) { m.x = G.player.x + B.rand(-3, 3); m.z = G.player.z + B.rand(-3, 3); }
  placeBots(false);
  G.cam.shake = .7; G.bossIntro = 1.5;
  B.render.buildArena(G.loc);
  B.ui.showBossBar(bd);
  B.ui.announce(`👑 ${bd.name}<small>${bd.title}</small>`, 'danger');
  B.audio.play('roar'); B.audio.setMode('boss');
}
function bossPattern(b, name) {
  const p = G.player, ph = b.phase, dmg = b.dmg;
  switch (name) {
    case 'radial': {
      const n = 10 + ph * 4, sp = 9.4 + ph * 1.6;
      for (let w = 0; w < 3; w++) delay(w * .4, () => {
        if (!G.boss || G.mode !== 'run') return;
        const off = B.rand(0, B.TAU);
        for (let i = 0; i < n; i++) eBullet(b.x, b.z, off + i / n * B.TAU, sp, dmg * .6);
        B.audio.play('fire');
      });
      break;
    }
    case 'fan': {
      const n = 5 + ph * 2, a = B.angTo(b.x, b.z, p.x, p.z);
      for (let i = 0; i < n; i++) eBullet(b.x, b.z, a + (i - (n - 1) / 2) * (.9 / n), 15.3, dmg * .7);
      B.audio.play('fire');
      break;
    }
    case 'charge': {
      const a = B.angTo(b.x, b.z, p.x, p.z);
      B.cap(G.telegraphs, { shape: 'line', x: b.x, z: b.z, ang: a, len: 29, w: b.r * 1.6, t: 0, dur: .65, color: '#ffb02e',
        fn: () => { if (!G.boss) return; b.charge = { vx: Math.cos(a) * 32.5, vz: Math.sin(a) * 32.5, t: .6 }; B.audio.play('dash'); } }, BAL.teleCap);
      break;
    }
    case 'summon': {
      const n = 4 + ph * 2;
      for (let i = 0; i < n && G.enemies.length < 24; i++) {
        const a = i / n * B.TAU;
        spawnEnemy(B.pick(['slime', 'imp']), b.x + Math.cos(a) * (b.r + 5), b.z + Math.sin(a) * (b.r + 5));
      }
      B.audio.play('elite');
      break;
    }
    case 'meteors': {
      const n = 5 + ph * 2;
      for (let i = 0; i < n; i++) delay(i * .12, () => {
        if (!G.boss || G.mode !== 'run') return;
        const x = p.x + B.rand(-12, 12), z = p.z + B.rand(-12, 12);
        B.cap(G.telegraphs, { shape: 'circle', x, z, r: 4, t: 0, dur: .95, color: '#ff4655',
          fn: () => {
            B.fx.burst(x, .6, z, '#ff9f43', 18, 12); B.fx.ring(x, .1, z, '#ff4655', 4, .3);
            G.cam.shake = Math.max(G.cam.shake, .3); B.audio.play('boom');
            if (B.d2(x, z, p.x, p.z) < 16) damagePlayer(dmg * .9);
          } }, BAL.teleCap);
      });
      break;
    }
    case 'ring': {
      const gap = B.randi(0, 17);
      for (let i = 0; i < 18; i++) {
        if (i === gap || i === (gap + 1) % 18 || i === (gap + 2) % 18) continue;
        eBullet(b.x, b.z, i / 18 * B.TAU, 10.9, dmg * .6);
      }
      B.audio.play('fire');
      break;
    }
    case 'blink': {
      B.fx.burst(b.x, b.r, b.z, b.def.color2, 22, 12);
      const a = B.rand(0, B.TAU);
      let nx = p.x + Math.cos(a) * 15, nz = p.z + Math.sin(a) * 15;
      const dc = Math.hypot(nx, nz) || 1;
      if (dc > BAL.arenaR - 6) { nx *= (BAL.arenaR - 6) / dc; nz *= (BAL.arenaR - 6) / dc; }
      b.x = nx; b.z = nz;
      B.fx.burst(b.x, b.r, b.z, b.def.color2, 22, 12);
      delay(.3, () => { if (G.boss && G.mode === 'run') bossPattern(b, 'fan'); });
      B.audio.play('frost');
      break;
    }
    case 'nova': {
      B.cap(G.telegraphs, { shape: 'circle', x: b.x, z: b.z, r: 16.3, t: 0, dur: .85, color: '#ff4655',
        fn: () => {
          B.cap(G.novas, { x: b.x, z: b.z, max: 16.3, t: 0, ttl: .5, hostile: true }, BAL.novaCap);
          B.audio.play('frost');
          if (B.d2(b.x, b.z, p.x, p.z) < 16.3 * 16.3) { damagePlayer(dmg * .5); p.slowT = 1.4; }
        } }, BAL.teleCap);
      break;
    }
    case 'spiral':
      b.emitter = { t: 2.4, acc: 0, rate: 9 + ph * 3, ang: B.rand(0, B.TAU), arms: ph >= 2 ? 2 : 1 };
      break;
  }
}
function updateBoss(dt) {
  const b = G.boss, p = G.player;
  if (!b) return;
  if (G.bossIntro > 0) { G.bossIntro -= dt; return; }
  b.bob += dt; b.flash = Math.max(0, b.flash - dt * 6);
  const frac = b.hp / b.maxhp, want = frac < .33 ? 2 : frac < .66 ? 1 : 0;
  if (want > b.phase) {
    b.phase = want; b.atkT = 1; b.idx = 0;
    B.ui.announce(`💢 ${b.def.name} В ЯРОСТИ!<small>фаза ${want + 1} — атаки быстрее</small>`, 'danger');
    B.audio.play('roar'); G.cam.shake = .8;
    for (let i = 0; i < 14; i++) eBullet(b.x, b.z, i / 14 * B.TAU, 11.9, b.dmg * .6);
    B.ui.bossPhase(want);
  }
  if (b.charge) {
    b.x += b.charge.vx * dt; b.z += b.charge.vz * dt; b.charge.t -= dt;
    B.fx.glow(b.x, b.r, b.z, b.def.color, 1.2, .3);
    if (b.charge.t <= 0) { b.charge = null; G.cam.shake = Math.max(G.cam.shake, .5); B.audio.play('boom'); }
  } else {
    const a = B.angTo(b.x, b.z, p.x, p.z), d = Math.sqrt(B.d2(b.x, b.z, p.x, p.z));
    b.face = a;
    if (d > 8) { b.x += Math.cos(a) * 2.6 * dt; b.z += Math.sin(a) * 2.6 * dt; }
  }
  const dc = Math.hypot(b.x, b.z) || 1;
  if (dc > BAL.arenaR - b.r - .6) { b.x *= (BAL.arenaR - b.r - .6) / dc; b.z *= (BAL.arenaR - b.r - .6) / dc; }
  if (b.emitter) {
    const em = b.emitter; em.t -= dt; em.acc += dt;
    let guard = 0;
    while (em.acc > 1 / em.rate && guard++ < 12) {
      em.acc -= 1 / em.rate; em.ang += .42;
      for (let k = 0; k < em.arms; k++) eBullet(b.x, b.z, em.ang + k * Math.PI, 10.3, b.dmg * .55);
    }
    if (em.t <= 0) b.emitter = null;
  } else if (!b.charge) {
    b.atkT -= dt;
    if (b.atkT <= 0) {
      const ph = b.def.phases[Math.min(b.phase, b.def.phases.length - 1)];
      bossPattern(b, ph.list[b.idx++ % ph.list.length]);
      b.atkT = ph.iv * B.rand(.9, 1.1);
    }
  }
  if (B.d2(b.x, b.z, p.x, p.z) < (b.r + p.r) ** 2) damagePlayer(b.dmg, b);
}
function bossCombat(dt) {
  const b = G.boss, p = G.player;
  if (!b || G.bossIntro > 0) return;
  for (let i = G.shots.length - 1; i >= 0; i--) {
    const s = G.shots[i];
    if (B.d2(s.x, s.z, b.x, b.z) < (b.r + s.r) ** 2) {
      if (s.type === 'fire') { explode(s.x, s.z, s.splash || 3, 0); damageBoss(s.dmg); removeAt(G.shots, i); }
      else if (!s.hit.has('boss')) {
        s.hit.add('boss'); damageBoss(s.dmg);
        if (s.hit.size > s.pierce) removeAt(G.shots, i);
      }
    }
    if (!G.boss) return;
  }
  for (const sl of G.slashes) {
    if (sl.bossHit || sl.t > .16) continue;
    if (B.d2(sl.x, sl.z, b.x, b.z) < (sl.range + b.r) ** 2 && Math.abs(B.angDiff(sl.ang, B.angTo(sl.x, sl.z, b.x, b.z))) < sl.arc / 2) {
      sl.bossHit = true; damageBoss(sl.dmg);
      if (!G.boss) return;
    }
  }
  for (const n of G.novas) {
    if (n.hostile || n.bossHit || n.t > .2) continue;
    if (B.d2(n.x, n.z, b.x, b.z) < (n.max + b.r) ** 2) { n.bossHit = true; damageBoss(n.dmg || 0); if (!G.boss) return; }
  }
  for (const z of G.zaps) {
    if (z.bossHit || z.t > .1) continue;
    const last = z.pts[z.pts.length - 1];
    if (B.d2(last.x, last.z, b.x, b.z) < (b.r + 3) ** 2) { z.bossHit = true; damageBoss(z.dmg || 0); if (!G.boss) return; }
  }
  b.tick -= dt;
  if (b.tick <= 0) {
    b.tick = .25;
    for (const w of G.weapons) {
      if (w.id === 'orbit' && w.blades) {
        const s = wstat(w);
        for (const bl of w.blades) if (B.d2(bl.x, bl.z, b.x, b.z) < (b.r + .8) ** 2) { damageBoss(s.dmg * .5); break; }
        if (!G.boss) return;
      }
    }
    for (const m of G.minions) {
      if (m.atkT <= 0 && B.d2(m.x, m.z, b.x, b.z) < (b.r + 1.2) ** 2) {
        damageBoss(m.dmg * G.stats.dmg); m.atkT = m.atkCd;
        B.fx.burst(b.x, 1.4, b.z, '#fff', 4, 4);
        if (!G.boss) return;
      }
    }
    if (p.dashT > 0 && G.stats.dashDmg > 0 && b.dashHit !== G.dashSerial && B.d2(p.x, p.z, b.x, b.z) < (b.r + 1.6) ** 2) {
      b.dashHit = G.dashSerial; damageBoss(G.stats.dashDmg * G.stats.dmg);
    }
  }
}
function bossKilled() {
  const b = G.boss; if (!b) return;
  B.fx.burst(b.x, b.r, b.z, b.def.color, 60, 18); B.fx.burst(b.x, b.r, b.z, '#ffb02e', 40, 14);
  B.fx.ring(b.x, .1, b.z, '#ffffff', 22, 1);
  G.cam.shake = 1.1; G.timeScale = .4; G.phase = 'won'; G.winTimer = 1.8;
  for (let i = 0; i < 20; i++) spawnGem(b.x + B.rand(-5, 5), b.z + B.rand(-5, 5), 3);
  for (let i = 0; i < 26; i++) spawnCoin(b.x, b.z, false);
  G.boss = null; G.enemies.length = 0; G.bullets.length = 0; G.telegraphs.length = 0; G.echo = null;
  B.ui.hideBossBar(); B.audio.play('win'); B.audio.setMode('off');
  G.locsDone++;
  const s = S();
  s.bosses++;
  if (G.curse) s.curseWins++;
  if (G.bots.length) s.coopWins++;
  if (G.damageTakenLoc === 0) s.flawless++;
  if (!G.cheatRun && !G.daily) B.save.unlocked = Math.max(B.save.unlocked, Math.min(D.LOCATIONS.length, G.locIdx + 2));
  B.persist(); checkAch();
  B.ui.announce('🏆 ЛОКАЦИЯ ПРОЙДЕНА!<small>' + D.WIN_LINES[Math.min(G.locIdx, D.WIN_LINES.length - 1)] + '</small>', 'good');
}
function updateTelegraphs(dt) {
  for (let i = G.telegraphs.length - 1; i >= 0; i--) {
    const t = G.telegraphs[i]; t.t += dt;
    if (t.t >= t.dur) { removeAt(G.telegraphs, i); t.fn(); }
  }
}
G.update = raw => {
  if (G.mode !== 'run' || !G.player) return;
  if (G.dying > 0) {
    G.dying -= raw; B.fx.update(raw);
    if (G.dying <= 0) endRun(false);
    return;
  }
  if (G.winTimer > 0) {
    G.winTimer -= raw;
    if (G.winTimer <= 0) { endRun(true); return; }
  }
  if (G.transition) {
    G.transition.t += raw;
    if (!G.transition.fired && G.transition.t >= G.transition.dur / 2) { G.transition.fired = true; setupBoss(); }
    if (G.transition && G.transition.t >= G.transition.dur) G.transition = null;
  }
  const dt = raw * G.timeScale;
  G.totalTime += dt;
  if (G.phase === 'field' || G.phase === 'portal') G.time += dt;
  if (G.combo > 0 && G.totalTime - G.comboT > BAL.comboWindow) G.combo = 0;
  G.hitMark = Math.max(0, G.hitMark - dt);
  G.killMark = Math.max(0, G.killMark - dt);
  G.hurtDirT = Math.max(0, G.hurtDirT - dt);
  for (let i = G.delayed.length - 1; i >= 0; i--) {
    const d = G.delayed[i]; d.t -= dt;
    if (d.t <= 0) { removeAt(G.delayed, i); d.fn(); }
  }
  updatePlayer(dt);
  rebuildGrid();
  updateWeapons(dt);
  updateEnemies(dt);
  updateShots(dt);
  updateBullets(dt);
  updatePickups(dt);
  updateTelegraphs(dt);
  updateEcho(dt);
  if (G.boss) { updateBoss(dt); bossCombat(dt); }
  if (G.portal) updatePortal(dt);
  if ((G.phase === 'field' || G.phase === 'portal') && !G.transition) director(dt);
  for (const arr of [G.slashes, G.novas, G.zaps]) {
    for (let i = arr.length - 1; i >= 0; i--) { arr[i].t += dt; if (arr[i].t >= arr[i].ttl) removeAt(arr, i); }
  }
  B.fx.update(dt);
  G.cam.shake *= Math.exp(-6 * dt);
  G.cam.dip *= Math.exp(-7 * dt);
  G.cam.fov = B.lerp(G.cam.fov, 75, 1 - Math.exp(-5 * dt));
  G.achT -= dt;
  if (G.achT <= 0) { G.achT = 1; checkAch(); }
  checkLevel();
};
G.setQuality = q => {
  G.quality = B.clamp(q | 0, 0, 2);
  B.save.quality = G.quality; B.persist();
  if (B.render && B.render.applyQuality) B.render.applyQuality();
};
})();