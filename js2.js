'use strict';
/* BONKSTORM 3D — js2: ДАННЫЕ И БАЛАНС (единицы — метры 3D-мира) */
B.DATA = {
  RARITIES: [
    { id: 'common',    name: 'Обычная',     c: '#9fb4c8', w: 62, m: 1 },
    { id: 'rare',      name: 'Редкая',      c: '#3fd9ff', w: 26, m: 1.6 },
    { id: 'epic',      name: 'Эпическая',   c: '#ff3fa4', w: 9,  m: 2.3 },
    { id: 'legendary', name: 'Легендарная', c: '#ffb02e', w: 3,  m: 3.2 },
    { id: 'evolution', name: 'ЭВОЛЮЦИЯ',    c: '#ffd700', w: 0,  m: 5 }
  ],
  HEROES: [
    { id: 'knight', name: 'Бонк-Рыцарь', tag: 'Танк • ближний бой', icon: '🛡️', hp: 130, spd: 12.8, weapon: 'sword', color: '#ffb02e', color2: '#8fa8c8',
      passiveName: 'Латы', passiveDesc: '+2 брони. Рывок таранит врагов (15 урона).', traits: { armor: 2, dashDmg: 15 } },
    { id: 'mage', name: 'Астральный Маг', tag: 'Маг • урон по площади', icon: '🔮', hp: 85, spd: 13.4, weapon: 'fireball', color: '#8b5cf6', color2: '#3fd9ff',
      passiveName: 'Поток', passiveDesc: 'Перезарядка −10%, область +10%.', traits: { cd: .9, area: 1.1 } },
    { id: 'archer', name: 'Лучница Ветра', tag: 'Стрелок • криты', icon: '🏹', hp: 95, spd: 14.7, weapon: 'arrows', color: '#3fae6a', color2: '#ffb02e',
      passiveName: 'Соколиный глаз', passiveDesc: '+10% крит, радиус подбора +25%.', traits: { crit: .10, mag: 1.25 } },
    { id: 'shadow', name: 'Тень', tag: 'Ассасин • скорость', icon: '🥷', hp: 90, spd: 16.2, weapon: 'daggers', color: '#a855f7', color2: '#c4b5fd',
      passiveName: 'Мираж', passiveDesc: 'Рывок лечит 5 HP. +15% скорость бега.', traits: { dashHeal: 5, spdBonus: .15 } },
    { id: 'engineer', name: 'Инженер', tag: 'Техно • турели', icon: '🔫', hp: 110, spd: 11.9, weapon: 'turret', color: '#f59e0b', color2: '#fbbf24',
      passiveName: 'Оверклок', passiveDesc: '+25% урона по боссам.', traits: { bossDmg: .25 } },
    { id: 'necro', name: 'Некромант', tag: 'Призыв • миньоны', icon: '🩸', hp: 100, spd: 12.5, weapon: 'summon', color: '#10b981', color2: '#6ee7b7',
      passiveName: 'Жнец', passiveDesc: 'Убийства дают +1 к макс. HP (до +30).', traits: { vampirism: 1 } }
  ],
  BOTS: [
    { name: 'Вектор',  color: '#3fae6a', kind: 'ranged', shot: 'arrow' },
    { name: 'Искра',   color: '#8b5cf6', kind: 'ranged', shot: 'fire' },
    { name: 'Кремень', color: '#ffb02e', kind: 'melee',  shot: 'arrow' },
    { name: 'Полынь',  color: '#a855f7', kind: 'ranged', shot: 'dagger' }
  ],
  WEAPONS: {
    sword: { name: 'Клинок Бонка', icon: '🗡️', desc: 'Рубящая дуга, отбрасывает врагов.', evoReq: 'dmg', evoName: 'Клинок Тысячи Истин', lv: [
      { cd: .95, dmg: 14, range: 6.2, arc: 2.0 }, { cd: .88, dmg: 19, range: 6.9, arc: 2.2 }, { cd: .80, dmg: 26, range: 7.5, arc: 2.5 },
      { cd: .72, dmg: 34, range: 8.2, arc: 2.8 }, { cd: .62, dmg: 45, range: 9.0, arc: 3.1, double: true } ] },
    fireball: { name: 'Огненный шар', icon: '🔥', desc: 'Самонаведение и взрыв по площади.', evoReq: 'area', evoName: 'Солнечная Вспышка', lv: [
      { cd: 1.5, dmg: 24, splash: 3.8, n: 1, sp: 21 }, { cd: 1.4, dmg: 32, splash: 4.4 }, { cd: 1.3, dmg: 40, splash: 5.0, n: 2 },
      { cd: 1.15, dmg: 52, splash: 5.8 }, { cd: 1.0, dmg: 68, splash: 6.9, n: 3 } ] },
    arrows: { name: 'Стрелы Ветра', icon: '🏹', desc: 'Быстрые пробивающие стрелы.', evoReq: 'crit', evoName: 'Дождь Артемиды', lv: [
      { cd: .60, dmg: 10, n: 1, pierce: 1, sp: 34 }, { cd: .55, dmg: 13, n: 2 }, { cd: .50, dmg: 17, pierce: 2 },
      { cd: .44, dmg: 22, n: 3 }, { cd: .38, dmg: 29, pierce: 3 } ] },
    orbit: { name: 'Орбитальные клинки', icon: '🌀', desc: 'Клинки вращаются вокруг героя.', evoReq: 'haste', evoName: 'Пила Судьбы', lv: [
      { n: 2, r: 5.3, dmg: 12, rot: 2.6 }, { n: 2, r: 5.9, dmg: 17, rot: 2.8 }, { n: 3, r: 6.6, dmg: 22, rot: 3.0 },
      { n: 3, r: 7.2, dmg: 30, rot: 3.2 }, { n: 4, r: 8.0, dmg: 40, rot: 3.5 } ] },
    lightning: { name: 'Цепная молния', icon: '⚡', desc: 'Бьёт и перескакивает по цепочке.', evoReq: 'luck', evoName: 'Гнев Зевса', lv: [
      { cd: 2.3, dmg: 20, chains: 3, range: 17.5, jump: 12 }, { cd: 2.1, dmg: 28, chains: 4 }, { cd: 1.9, dmg: 38, chains: 5 },
      { cd: 1.7, dmg: 50, chains: 6 }, { cd: 1.5, dmg: 66, chains: 8 } ] },
    frost: { name: 'Ледяная нова', icon: '❄️', desc: 'Волна холода: урон и замедление.', evoReq: 'armor', evoName: 'Абсолютный Ноль', lv: [
      { cd: 4.2, dmg: 10, r: 9.4, slow: .42, dur: 2 }, { cd: 3.9, dmg: 15, r: 10.6, slow: .48 }, { cd: 3.6, dmg: 21, r: 11.9, slow: .54 },
      { cd: 3.2, dmg: 28, r: 13.4, slow: .60 }, { cd: 2.8, dmg: 38, r: 15.3, slow: .68 } ] },
    daggers: { name: 'Теневые кинжалы', icon: '🔪', desc: 'Быстрый веер ножей.', evoReq: 'spd', evoName: 'Танец Теней', lv: [
      { cd: .40, dmg: 8, n: 2, sp: 26, spread: .4 }, { cd: .38, dmg: 11, n: 2 }, { cd: .35, dmg: 14, n: 3 },
      { cd: .32, dmg: 18, n: 3 }, { cd: .28, dmg: 24, n: 4 } ] },
    turret: { name: 'Боевая турель', icon: '🔫', desc: 'Ставит турель, она стреляет сама.', evoReq: 'bossDmg', evoName: 'Лазерная Установка', lv: [
      { cd: 4.0, dmg: 12, range: 16, hp: 40, dur: 12, fire: 1.1 }, { cd: 3.8, dmg: 16, hp: 60, fire: 1.0 }, { cd: 3.6, dmg: 22, hp: 90, fire: .9 },
      { cd: 3.4, dmg: 30, hp: 130, fire: .8 }, { cd: 3.2, dmg: 40, hp: 180, fire: .65 } ] },
    summon: { name: 'Призыв скелета', icon: '💀', desc: 'Скелеты сами бегут и бьют врагов.', evoReq: 'vampirism', evoName: 'Армия Мертвых', lv: [
      { cd: 3.0, dmg: 8, hp: 30, dur: 18, max: 2 }, { cd: 2.8, dmg: 12, hp: 45, max: 3 }, { cd: 2.5, dmg: 16, hp: 60, max: 4 },
      { cd: 2.2, dmg: 22, hp: 80, max: 5 }, { cd: 1.8, dmg: 30, hp: 110, max: 6 } ] },
    scythe: { name: 'Коса Жнеца', icon: '🌙', desc: 'Широкий размашистый удар.', evoReq: 'greed', evoName: 'Жатва Душ', lv: [
      { cd: 1.4, dmg: 18, range: 8.1, arc: 3.0 }, { cd: 1.3, dmg: 24, range: 8.8 }, { cd: 1.2, dmg: 32, range: 9.4 },
      { cd: 1.1, dmg: 42, range: 10.3 }, { cd: 1.0, dmg: 55, range: 11.3, arc: 4.0, double: true } ] },
    aura: { name: 'Токсичная аура', icon: '☣️', desc: 'Постоянный урон вокруг героя.', evoReq: 'regen', evoName: 'Чумной Шторм', lv: [
      { cd: 1.0, dmg: 5, r: 5.3 }, { cd: .9, dmg: 7, r: 5.9 }, { cd: .8, dmg: 10, r: 6.6 },
      { cd: .7, dmg: 14, r: 7.4 }, { cd: .6, dmg: 19, r: 8.2 } ] }
  },
  PASSIVES: [
    { id: 'hp',        n: 'Сердце Титана',     icon: '❤️', base: 20, max: 5, d: v => `+${v} макс. HP (и лечение)` },
    { id: 'dmg',       n: 'Ярость Бонка',      icon: '💪', base: 12, max: 5, d: v => `+${v}% урона всего оружия` },
    { id: 'haste',     n: 'Берсерк-ритм',      icon: '⏱️', base: 7,  max: 5, d: v => `+${v}% скорость атаки` },
    { id: 'spd',       n: 'Сапоги Ветра',      icon: '👟', base: 6,  max: 5, d: v => `+${v}% скорость бега` },
    { id: 'mag',       n: 'Магнит Душ',        icon: '🧲', base: 25, max: 5, d: v => `+${v}% радиус подбора` },
    { id: 'armor',     n: 'Обсидиановая кожа', icon: '🛡️', base: 1,  max: 5, d: v => `+${v} брони` },
    { id: 'crit',      n: 'Точный удар',       icon: '🎯', base: 6,  max: 5, d: v => `+${v}% шанс крита (×2)` },
    { id: 'regen',     n: 'Живая кровь',       icon: '💚', base: 6,  max: 5, d: v => `+${(v / 10).toFixed(1)} HP/сек` },
    { id: 'xp',        n: 'Древняя мудрость',  icon: '📖', base: 10, max: 5, d: v => `+${v}% опыта` },
    { id: 'luck',      n: 'Клевер Хаоса',      icon: '🍀', base: 8,  max: 5, d: v => `+${v}% удачи (редкости)` },
    { id: 'area',      n: 'Расширение',        icon: '💥', base: 10, max: 5, d: v => `+${v}% область атак` },
    { id: 'bossDmg',   n: 'Охотник',           icon: '👹', base: 15, max: 5, d: v => `+${v}% урона боссам` },
    { id: 'greed',     n: 'Жадность',          icon: '💰', base: 20, max: 5, d: v => `+${v}% золота` },
    { id: 'vampirism', n: 'Вампиризм',         icon: '🩸', base: 1,  max: 3, d: v => `+${v} HP за каждое убийство` },
    { id: 'thorns',    n: 'Шипы Возмездия',    icon: '🌵', base: 10, max: 5, d: v => `Отражает ${v} урона атакующему` },
    { id: 'revive',    n: 'Второе дыхание',    icon: '😇', base: 1,  max: 1, d: v => `Один раз спасает от смерти (+50% HP)` }
  ],
  RELICS: [
    { id: 'bloodpact', name: 'Кровавый договор', icon: '🩸', plus: { s: 'dmg',   v: 25,  t: '+25% урона' },            minus: { s: 'hp',    v: -25, t: '−25 макс. HP' } },
    { id: 'chrono',    name: 'Хроно-якорь',      icon: '⏳', plus: { s: 'haste', v: 20,  t: '+20% скорость атаки' },   minus: { s: 'spd',   v: -12, t: '−12% скорость бега' } },
    { id: 'stormmag',  name: 'Магнитная буря',   icon: '🧲', plus: { s: 'mag',   v: 60,  t: '+60% радиус подбора' },   minus: { s: 'dmg',   v: -10, t: '−10% урона' } },
    { id: 'turtle',    name: 'Панцирь черепахи', icon: '🐢', plus: { s: 'armor', v: 3,   t: '+3 брони' },              minus: { s: 'spd',   v: -15, t: '−15% скорость бега' } },
    { id: 'lens',      name: 'Линза хаоса',      icon: '🔍', plus: { s: 'crit',  v: 15,  t: '+15% шанс крита' },       minus: { s: 'area',  v: -15, t: '−15% область атак' } },
    { id: 'idol',      name: 'Жадный идол',      icon: '🗿', plus: { s: 'xp',    v: 30,  t: '+30% опыта' },            minus: { s: 'mag',   v: -20, t: '−20% радиус подбора' } },
    { id: 'clover',    name: 'Клевер разлома',   icon: '🍀', plus: { s: 'luck',  v: 25,  t: '+25% удачи' },            minus: { s: 'haste', v: -10, t: '−10% скорость атаки' } },
    { id: 'vampseal',  name: 'Вампирская печать',icon: '🦇', plus: { s: 'regen', v: 15,  t: '+1.5 HP/сек' },           minus: { s: 'dmg',   v: -12, t: '−12% урона' } },
    { id: 'titanring', name: 'Титановый обруч',  icon: '💍', plus: { s: 'hp',    v: 40,  t: '+40 макс. HP' },          minus: { s: 'mag',   v: -15, t: '−15% радиус подбора' } },
    { id: 'stormsign', name: 'Штормовой знак',   icon: '🌪️', plus: { s: 'area',  v: 25,  t: '+25% область атак' },     minus: { s: 'armor', v: -1,  t: '−1 брони' } }
  ],
  ECHOES: [
    { id: 'coin',  icon: '🪙', name: 'Монетный дождь', desc: 'Элиты чаще роняют вторую монету',    s: 'coin', v: .10 },
    { id: 'spark', icon: '✨', name: 'Искра опыта',    desc: 'Первый подбор в волне даёт +1 опыт', s: 'xp1',  v: 1 },
    { id: 'wind',  icon: '🌬️', name: 'Тёплый ветер',   desc: '+3% скорость бега',                  s: 'spd',  v: .03 },
    { id: 'stone', icon: '🪨', name: 'Гулкий камень',  desc: '+5% радиус подбора',                 s: 'mag',  v: .05 },
    { id: 'ember', icon: '🔥', name: 'Тлеющий след',   desc: '+2% урона',                          s: 'dmg',  v: .02 },
    { id: 'vein',  icon: '💰', name: 'Тихая жила',     desc: '+4% золота',                         s: 'gold', v: .04 }
  ],
  CURSES: [
    { id: 'cd',   icon: '🐌', name: 'Ржавый механизм', desc: 'Перезарядка одного оружия ×2',  reward: 'reroll', rt: '+1 реролл в этом забеге' },
    { id: 'gold', icon: '🕳️', name: 'Дырявый кошель',  desc: '−10% золота с волновых врагов', reward: 'xp',     rt: '+5% опыта в этом забеге' },
    { id: 'hp',   icon: '🩸', name: 'Кровь врага',     desc: '+8% HP всем врагам',            reward: 'reroll', rt: '+1 реролл в этом забеге' },
    { id: 'boss', icon: '🛡️', name: 'Щит босса',       desc: 'Первый удар по боссу −15%',     reward: 'xp',     rt: '+5% опыта в этом забеге' }
  ],
  RUNES: [
    { id: 'mag',  icon: '🧲', name: 'Руна притяжения',     desc: '+20% радиус подбора на этой локации' },
    { id: 'boss', icon: '🗡️', name: 'Руна первого удара',  desc: 'Первый удар по боссу +30% урона' },
    { id: 'wave', icon: '💚', name: 'Руна восстановления', desc: 'При смене волны +20% потерянного HP' }
  ],
  ACHIEVEMENTS: [
    { id: 'first_blood', icon: '🩸', name: 'Первый бонк',      desc: 'Убей первого врага',           test: (G, S) => S.kills >= 1 },
    { id: 'kill100',     icon: '💀', name: 'Сотня',            desc: '100 убийств за забег',         test: G => G.kills >= 100 },
    { id: 'kill400',     icon: '☠️', name: 'Четыре сотни',     desc: '400 убийств за забег',         test: G => G.kills >= 400 },
    { id: 'lvl10',       icon: '⬆️', name: 'Десятка',          desc: 'Достигни 10 уровня',           test: G => G.level >= 10 },
    { id: 'lvl20',       icon: '🔟', name: 'Двадцатка',        desc: 'Достигни 20 уровня',           test: G => G.level >= 20 },
    { id: 'lvl30',       icon: '🏅', name: 'Тридцатка',        desc: 'Достигни 30 уровня',           test: G => G.level >= 30 },
    { id: 'combo20',     icon: '⚡', name: 'Жар ×20',          desc: 'Набери комбо подбора 20',      test: G => G.bestCombo >= 20 },
    { id: 'combo50',     icon: '🔥', name: 'Жар ×50',          desc: 'Набери комбо подбора 50',      test: G => G.bestCombo >= 50 },
    { id: 'streak75',    icon: '🧲', name: 'Серия 75',         desc: '75 подборов подряд без урона', test: G => G.longestPick >= 75 },
    { id: 'gold300',     icon: '🪙', name: 'Три сотни',        desc: '300 золота за забег',          test: G => G.gold >= 300 },
    { id: 'gold1000',    icon: '💰', name: 'Казна',            desc: '1000 золота за забег',         test: G => G.gold >= 1000 },
    { id: 'evolve1',     icon: '🌟', name: 'Эволюция',         desc: 'Эволюционируй оружие',         test: G => G.weapons.some(w => w.evolved) },
    { id: 'evolve3',     icon: '✨', name: 'Три эволюции',     desc: '3 эволюции за один забег',     test: G => G.weapons.filter(w => w.evolved).length >= 3 },
    { id: 'relic3',      icon: '🎭', name: 'Коллекционер',     desc: 'Собери 3 реликвии за забег',   test: G => G.relics.length >= 3 },
    { id: 'relic6',      icon: '🃏', name: 'Полная рука',      desc: 'Собери 6 реликвий за забег',   test: G => G.relics.length >= 6 },
    { id: 'curse_take',  icon: '🕯️', name: 'Проклятый',        desc: 'Прими проклятие забега',       test: (G, S) => S.curses >= 1 },
    { id: 'curse_win',   icon: '🦇', name: 'Проклятая победа', desc: 'Пройди локацию с проклятием',  test: (G, S) => S.curseWins >= 1 },
    { id: 'rune_take',   icon: '🪬', name: 'Рунный знак',      desc: 'Прими руну локации',           test: (G, S) => S.runes >= 1 },
    { id: 'boss1',       icon: '👑', name: 'Цареубийца',       desc: 'Победи первого босса',         test: (G, S) => S.bosses >= 1 },
    { id: 'boss5',       icon: '🏰', name: 'Пять корон',       desc: 'Победи 5 боссов',              test: (G, S) => S.bosses >= 5 },
    { id: 'loc3',        icon: '🗺️', name: 'Три земли',        desc: '3 локации за один забег',      test: G => G.locsDone >= 3 },
    { id: 'loc6',        icon: '🌍', name: 'Все земли',        desc: '6 локаций за один забег',      test: G => G.locsDone >= 6 },
    { id: 'loop1',       icon: '🔁', name: 'Петля',            desc: 'Войди в петлю +1',             test: G => G.loop >= 1 },
    { id: 'loop3',       icon: '♾️', name: 'Тройная петля',    desc: 'Дойди до петли +3',            test: G => G.loop >= 3 },
    { id: 'flawless',    icon: '🛡️', name: 'Неприкасаемый',    desc: 'Пройди локацию без урона',     test: (G, S) => S.flawless >= 1 },
    { id: 'coop4',       icon: '🤝', name: 'Отряд',            desc: 'Начни забег с 4 помощниками',  test: (G, S) => S.coop4 >= 1 },
    { id: 'coop_win',    icon: '🫂', name: 'Плечом к плечу',   desc: 'Пройди локацию с отрядом',     test: (G, S) => S.coopWins >= 1 },
    { id: 'daily_play',  icon: '🗓️', name: 'Ежедневник',       desc: 'Сыграй ежедневный забег',      test: (G, S) => S.daily >= 1 },
    { id: 'forge5',      icon: '⚒️', name: 'Кузнец',           desc: 'Заточи оружие до 5 в кузне',   test: () => Object.keys(B.save.forge || {}).some(k => (B.save.forge[k] | 0) >= 5) },
    { id: 'allhero',     icon: '🎪', name: 'Все герои',        desc: 'Сыграй каждым из 6 героев',    test: (G, S) => Object.keys(S.heroes || {}).length >= 6 }
  ],
  ENEMIES: {
    slime:  { hp: 22, sp: 4.4, dmg: 8,  xp: 1, r: .85, gold: .14, mass: 1 },
    imp:    { hp: 13, sp: 9.4, dmg: 6,  xp: 1, r: .68, gold: .14, mass: .7 },
    brute:  { hp: 95, sp: 2.9, dmg: 16, xp: 3, r: 1.4, gold: .32, mass: 3 },
    shaman: { hp: 34, sp: 3.6, dmg: 10, xp: 3, r: .8,  gold: .32, mass: 1, shoot: { cd: 2.6, sp: 13.4 } }
  },
  LOCATIONS: [
    { name: 'Изумрудные Руины', sub: 'Мшистые камни помнят старых богов', icon: '🌿', dur: 150, hpM: 1, dmgM: 1, decor: 'ruins', music: 'f0',
      sky: ['#0a1a12', '#123a24', '#2b6b45'], fog: '#12301f', fogD: .017,
      ground: { base: '#101d15', tile: '#16281c', stone: '#1f3a28', accent: '#4ade80', rune: '#86efac' },
      light: { sky: '#8affc4', gnd: '#0d2417', key: '#bfffd8', rim: '#4ade80', keyI: 1.15, rimI: .7 },
      ecol: { slime: '#4ade80', imp: '#a3e635', brute: '#2f855a', shaman: '#34d399' },
      boss: { name: 'Древний Корень', title: 'Хранитель Руин', hp: 2400, dmg: 18, r: 3.4, color: '#4ade80', color2: '#a3e635', kind: 'root',
        phases: [ { iv: 3.4, list: ['radial', 'summon'] }, { iv: 2.7, list: ['fan', 'charge', 'radial'] }, { iv: 2.1, list: ['spiral', 'meteors', 'ring'] } ] } },
    { name: 'Пепельные Пустоши', sub: 'Здесь даже камни горят', icon: '🌋', dur: 165, hpM: 1.7, dmgM: 1.45, decor: 'ash', music: 'f1',
      sky: ['#180709', '#4a1210', '#b03a12'], fog: '#3a1410', fogD: .021,
      ground: { base: '#1d1114', tile: '#291619', stone: '#3a1d1e', accent: '#fb923c', rune: '#fbbf24' },
      light: { sky: '#ffb27a', gnd: '#2a0d0a', key: '#ffd0a0', rim: '#ff5a2a', keyI: 1.2, rimI: .95 },
      ecol: { slime: '#f87171', imp: '#fb923c', brute: '#b45309', shaman: '#fbbf24' },
      boss: { name: 'Пепельный Титан', title: 'Сердце Вулкана', hp: 4200, dmg: 24, r: 3.8, color: '#f87171', color2: '#fbbf24', kind: 'titan',
        phases: [ { iv: 3.2, list: ['radial', 'meteors'] }, { iv: 2.6, list: ['fan', 'charge', 'ring'] }, { iv: 2.0, list: ['spiral', 'meteors', 'charge', 'radial'] } ] } },
    { name: 'Ледяной Разлом', sub: 'Тишина, от которой звенит в ушах', icon: '🧊', dur: 180, hpM: 2.6, dmgM: 1.9, decor: 'ice', music: 'f2',
      sky: ['#050b18', '#0e2440', '#2f6f9e'], fog: '#0e2036', fogD: .019,
      ground: { base: '#0e1626', tile: '#141f33', stone: '#1b2c47', accent: '#38bdf8', rune: '#7dd3fc' },
      light: { sky: '#bfe9ff', gnd: '#0a1526', key: '#e6f7ff', rim: '#38bdf8', keyI: 1.25, rimI: .85 },
      ecol: { slime: '#38bdf8', imp: '#818cf8', brute: '#0ea5e9', shaman: '#a5f3fc' },
      boss: { name: 'Ледяная Королева', title: 'Голос Вечной Зимы', hp: 6400, dmg: 30, r: 3.3, color: '#38bdf8', color2: '#a5f3fc', kind: 'queen',
        phases: [ { iv: 3.0, list: ['fan', 'blink'] }, { iv: 2.4, list: ['ring', 'nova', 'summon'] }, { iv: 1.9, list: ['spiral', 'fan', 'blink', 'meteors'] } ] } },
    { name: 'Ржавый Механизм', sub: 'Шестерни времени скрипят', icon: '⚙️', dur: 190, hpM: 3.5, dmgM: 2.4, decor: 'tech', music: 'f3',
      sky: ['#12100e', '#33291f', '#8a6428'], fog: '#2a231b', fogD: .022,
      ground: { base: '#1c1917', tile: '#292524', stone: '#44403c', accent: '#d97706', rune: '#f59e0b' },
      light: { sky: '#ffd9a0', gnd: '#211c16', key: '#ffe6bd', rim: '#d97706', keyI: 1.1, rimI: .9 },
      ecol: { slime: '#a8a29e', imp: '#d97706', brute: '#78350f', shaman: '#fbbf24' },
      boss: { name: 'Главный Инженер', title: 'Архитектор Хаоса', hp: 9000, dmg: 38, r: 3.6, color: '#d97706', color2: '#fbbf24', kind: 'mech',
        phases: [ { iv: 2.8, list: ['radial', 'summon'] }, { iv: 2.2, list: ['fan', 'charge', 'ring'] }, { iv: 1.8, list: ['spiral', 'meteors', 'blink'] } ] } },
    { name: 'Бездна Теней', sub: 'Свет здесь умирает', icon: '🌑', dur: 200, hpM: 4.5, dmgM: 3.0, decor: 'void', music: 'f4',
      sky: ['#07040f', '#1b1140', '#4c2a86'], fog: '#150c2c', fogD: .026,
      ground: { base: '#0f0720', tile: '#1e1b4b', stone: '#312e81', accent: '#a855f7', rune: '#c084fc' },
      light: { sky: '#c9a6ff', gnd: '#0d0722', key: '#d9c2ff', rim: '#a855f7', keyI: .95, rimI: 1.15 },
      ecol: { slime: '#818cf8', imp: '#a855f7', brute: '#4c1d95', shaman: '#e879f9' },
      boss: { name: 'Пожиратель Света', title: 'Тень Без Дна', hp: 13000, dmg: 45, r: 3.9, color: '#a855f7', color2: '#e879f9', kind: 'void',
        phases: [ { iv: 2.5, list: ['blink', 'fan'] }, { iv: 2.0, list: ['nova', 'summon', 'ring'] }, { iv: 1.6, list: ['spiral', 'meteors', 'charge', 'blink'] } ] } },
    { name: 'Солнечный Шпиль', sub: 'Финальное испытание', icon: '☀️', dur: 220, hpM: 6.0, dmgM: 4.0, decor: 'spire', music: 'f5',
      sky: ['#2a1403', '#8a5a08', '#f5c542'], fog: '#6b4408', fogD: .015,
      ground: { base: '#422006', tile: '#713f12', stone: '#a16207', accent: '#fde047', rune: '#fef08a' },
      light: { sky: '#fff3c4', gnd: '#3a2205', key: '#fffbe8', rim: '#fde047', keyI: 1.45, rimI: .8 },
      ecol: { slime: '#fde047', imp: '#facc15', brute: '#ca8a04', shaman: '#fef9c3' },
      boss: { name: 'Солнечный Бог', title: 'Конец Пути', hp: 20000, dmg: 55, r: 4.1, color: '#fde047', color2: '#ffffff', kind: 'sun',
        phases: [ { iv: 2.2, list: ['radial', 'fan'] }, { iv: 1.8, list: ['charge', 'ring', 'summon'] }, { iv: 1.4, list: ['spiral', 'meteors', 'blink', 'nova'] } ] } }
  ],
  DIFFS: [
    { n: 'Лёгкий',  icon: '🌿', hp: .75,  dmg: .7,  gold: .8,  spawn: .9 },
    { n: 'Обычный', icon: '⚔️', hp: 1,    dmg: 1,   gold: 1,   spawn: 1 },
    { n: 'Кошмар',  icon: '💀', hp: 1.35, dmg: 1.3, gold: 1.5, spawn: 1.2 }
  ],
  META: [
    { id: 'hp',   n: 'Живучесть',   icon: '❤️', d: '+12 макс. HP за уровень',    max: 5 },
    { id: 'dmg',  n: 'Сила',        icon: '💪', d: '+5% урона за уровень',       max: 5 },
    { id: 'spd',  n: 'Прыть',       icon: '👟', d: '+3% скорость за уровень',    max: 5 },
    { id: 'mag',  n: 'Магнетизм',   icon: '🧲', d: '+15% радиус подбора за ур.', max: 5 },
    { id: 'luck', n: 'Удача',       icon: '🍀', d: '+10% удачи за уровень',      max: 5 },
    { id: 'rer',  n: 'Второй шанс', icon: '🎲', d: '+1 реролл в каждом забеге',  max: 5 }
  ],
  META_COST: l => Math.round(40 * Math.pow(l + 1, 1.7)),
  FORGE_MAX: 5, FORGE_STEP: .05,
  QUALITY: [
    { n: 'Низкое',  dpr: 1,   enemyCap: 65,  props: 42, stars: 0,   particles: 320 },
    { n: 'Среднее', dpr: 1.5, enemyCap: 95,  props: 72, stars: 170, particles: 560 },
    { n: 'Высокое', dpr: 2,   enemyCap: 120, props: 96, stars: 300, particles: 760 }
  ],
  BAL: {
    xpNeed: l => Math.floor(6 + 4 * l + Math.pow(l, 1.55)),
    gemCap: 240, coinCap: 200, worldR: 82, arenaR: 33, portalDist: 45,
    elites: [45, 105], minis: [60, 120], waves: [30, 60, 90, 120],
    dashCd: 2.2, dashT: .16, dashSp: 39, playerR: .5, pickupR: 1.5, magBase: 4.4,
    baseRerolls: 3, weaponSlots: 4, turretCap: 6, minionHardCap: 8,
    shotCap: 420, bulletCap: 520, slashCap: 40, novaCap: 24, zapCap: 24, teleCap: 60, delayCap: 220,
    minWeaponCd: .07, relicChance: .22, relicCap: 6,
    comboWindow: .45, comboMul: .02, comboCap: 99,
    curseChance: .12,
    echoEvery: 2, echoHpMul: 1.18, echoR: 10, echoDur: 3, echoDist: 16,
    loopHp: .06, loopDmg: .04, loopGold: .25,
    botReviveR: 3.2, botReviveTime: 1.6, botDownTime: 12, botR: .85,
    eyeH: 1.7, radarRange: 42
  },
  CHEATS: [
    { id: 'god',        name: 'Бессмертие (God Mode)', desc: 'Урон по вам не проходит' },
    { id: 'x10dmg',     name: 'Урон ×10',              desc: 'Уничтожай всё с одного удара' },
    { id: 'magnet',     name: 'Мега-Магнит',           desc: 'Лут летит со всей карты' },
    { id: 'fastportal', name: 'Быстрый портал',        desc: 'Портал открывается через 5 секунд' },
    { id: 'nocd',       name: 'Без перезарядки',       desc: 'Оружие палит почти без пауз' },
    { id: 'xpgain',     name: 'Опыт ×5',               desc: 'Уровни сыпятся дождём' }
  ],
  DEATH_LINES: ['Хаос победил… на этот раз.', 'Сферы опыта рассыпались в пыль…', 'Даже легенды падают. Вставай!', 'Арена запомнит этот бонк.', 'Не хватило одного рывка…'],
  WIN_LINES: ['Корень повержен. Пустоши дышат жаром…', 'Титан остыл. Впереди — вечная зима…', 'Королева растаяла. Механизм просыпается…', 'Инженер пал. Бездна зовёт…', 'Тьма рассеялась. Солнце ждёт!', 'Бог пал. Ты — новая легенда!']
};