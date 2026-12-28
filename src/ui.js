'use strict';
const $ = (id) => document.getElementById(id);
const paths = {
  calc: 'M5 2h14v20H5z M8 6h8v3H8z M8 13h1m3 0h.1m3 0h1m-8 4h1m3 0h.1m3 0h1',
  book: 'M12 6Q8 2 2 4v15q6-2 10 2 4-4 10-2V4q-6-2-10 2v15',
  layers: 'M12 2 1 8l11 6 11-6ZM2 12l10 6 10-6M2 16l10 6 10-6',
  folder: 'M2 19V5q0-2 2-2h6l3 3h7q2 0 2 2v11q0 2-2 2H4q-2 0-2-2ZM2 10h20',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 5 2.2q-2 1-2 3M12 17v.3',
  save: 'M5 21V4q0-2 2-2h10q2 0 2 2v17l-7-5Z M9 7h6m-3-3v6',
  reset: 'M3 11a9 9 0 1 1 2 7M3 4v7h7',
  hero: 'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21v-2q0-5 8-5t8 5v2Z',
  target:
    'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM1 12h5m12 0h5M12 1v5m0 12v5M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  sliders: 'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h6m4 0h8M7 4h4v4H7ZM13 10h4v4h-4ZM9 16h4v4H9Z',
  sword: 'M4 20 19 5m-8 8 6 1 5-12-12 5 1 6M4 12l8 8M2 19l3 3',
  blades: 'M3 2l4 1 13 14-3 3L3 6ZM13 20l7-7m-2 5 4 4M2 22l7-7M4 13l7 7M14 8l4-5 4-1-1 4-5 5',
  stats: 'M4 20v-6h3v6ZM11 20V9h3v11ZM18 20V3h3v17Z',
  plus: 'M12 4v16M4 12h16',
  minus: 'M5 12h14',
  x: 'M5 5l14 14M5 19 19 5',
  down: 'm6 9 6 6 6-6',
  right: 'm9 6 6 6-6 6',
  left: 'm15 6-6 6 6 6',
  fire: 'M13 1C13 8 3 9 5 17Q7 22 12 22C5 17 13 13 13 10Q18 16 13 22C23 20 22 10 17 6Q17 10 15 11Q16 4 13 1Z',
  water: 'M12 2C10 6 4 11 5 16a7.2 7.2 0 0 0 14-2C19 10 14 6 12 2ZM8 15q0 3 3 4',
  wind: 'M2 8h10a3 3 0 1 0-3-3M1 12h18a3 3 0 1 0-3-3M4 16h10a3 3 0 1 1-3 3',
  light: 'M12 1 14 9 22 12 14 15 12 23 10 15 2 12 10 9Z M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2',
  dark: 'M20 15A9 9 0 1 1 9 3a8 8 0 0 0 11 12ZM17 2l1 4 4 1-4 1-1 4-1-4-4-1 4-1Z',
  magic: 'M12 1l8 8-8 9-8-9zM12 1v22M4 14l8 9 8-9M4 9h16',
  hp: 'M12 21 3 12C-2 4 8 0 12 7c4-7 14-3 9 5Z',
  chain: 'M10 14a5 5 0 0 1 0-7l4-4a5 5 0 0 1 7 7l-3 3M14 10a5 5 0 0 1 0 7l-4 4a5 5 0 0 1-7-7l3-3',
  edit: 'M3 21l5-1 13-13-4-4L4 16ZM14 6l4 4',
  trash: 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
  swap: 'M3 7h18l-5-5M21 17H3l5 5',
  check: 'm4 12 5 5L20 6',
  pin: 'M4 10l10 10M5 19l5-5M5 10l5-1 5-5 5 5-5 5-1 5',
  shield: 'M12 2 3 6q0 12 9 16 9-4 9-16Z',
  list: 'M3 6h1m4 0h13M3 12h1m4 0h13M3 18h1m4 0h13',
  bolt: 'M14 1 4 14h7l-1 9 10-13h-7Z',
  search: 'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM16 16l6 6',
  download: 'M4 16v5h16v-5M12 2v14m-5-5 5 5 5-5',
  upload: 'M4 16v5h16v-5M12 16V2m-5 5 5-5 5 5',
  grip: 'M9 5v1m0 5v1m0 5v1M15 5v1m0 5v1m0 5v1',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
};
function icon(k, size = 18) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${k === 'grip' ? 3 : 1.75}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k] || paths.light}"/></svg>`;
}
const esc = (s) =>
  String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
const num = (n) => Math.round(n).toLocaleString('ru-RU').replaceAll('\u00a0', ' ');
const pct = (n) => Number(n.toFixed(1)).toLocaleString('ru-RU') + '%';
const btn = (a, html, cls = '', title = '') =>
  `<button type="button" class="${cls}" data-a="${esc(a)}" ${title ? 'title="' + esc(title) + '" aria-label="' + esc(title) + '"' : ''}>${html}</button>`;
const mini = (a, ic, title) => btn(a, icon(ic, 17), 'mini', title);
const portrait = (c, cls = 'avatar') =>
  pictures[c.id]
    ? `<img draggable="false" alt="" class="${cls}" src="data:image/webp;base64,${pictures[c.id]}">`
    : `<span class="${cls} placeholder">${icon('magic', 30)}</span>`;
const option = (opts, sel) =>
  Object.entries(opts)
    .map(([v, n]) => `<option value="${esc(v)}" ${String(sel) === v ? 'selected' : ''}>${esc(n)}</option>`)
    .join('');
const select = (key, opts, val, label) =>
  `<div class="select"><select data-key="${key}" aria-label="${label}">${option(opts, val)}</select>${icon('down', 15)}</div>`;
const group = (key, obj, val) =>
  `<div class="group">${Object.entries(obj)
    .map(([k, n]) => btn(key + ':' + k, esc(n), String(val) === k ? 'on' : ''))
    .join('')}</div>`;
const range = (n) => Array.from({ length: n }, (_, i) => i);
const grades = (n) => range(n).map((i) => '+' + i);
const head = (ic, t, extra = '') => `<div class="section"><h3>${icon(ic, 19)}${t}</h3>${extra}</div>`;
const storageKey = 'bd2:calculator:v1';
let db,
  st,
  saved = [],
  custom = [],
  tab = 'hero',
  view = 'team',
  battle,
  drag = null,
  timer;
const builtin = Object.fromEntries(catalog.map((c) => [c.id, c]));
function rebuild() {
  db = { ...builtin, ...Object.fromEntries(custom.map((c) => [c.id, c])) };
}
function message(str) {
  (modal.open ? modal : document.body).append($('toast'));
  $('toast').textContent = str;
  $('toast').className = 'show';
  clearTimeout(timer);
  timer = setTimeout(() => ($('toast').className = ''), 3200);
}
function payload() {
  return { version: 1, st, saved, custom };
}
function persist() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(payload()));
  } catch {
    message('Хранилище недоступно. Экспортируйте сборки в JSON.');
  }
}
const current = () => st.team[st.pick],
  costume = () => db[current()?.id];
function sky() {
  let seed = 715;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const stars = range(360)
    .map((i) => {
      let x = rand() * 1600,
        y = rand() * 620,
        r = rand() * 1.25;
      return i % 16
        ? `<circle cx="${x}" cy="${y}" r="${r}" opacity="${rand() * 0.7}"/>`
        : `<path d="M${x} ${y}l1 -5 1 5 4 1-4 1-1 5-1-5-4-1Z" opacity=".55"/>`;
    })
    .join('');
  $('sky').innerHTML =
    `<svg viewBox="0 0 1600 800" preserveAspectRatio="xMidYMin slice"><g fill="#e0daff">${stars}</g>
  <g stroke="#c3b4ff" fill="none" opacity=".17"><path d="M0 180 65 134 194 185 142 47 375 104 422 55M1300 0 1234 83 1450 155 1502 36 1582 120 1600 115M1492 445 1560 332 1528 508 1600 629"/></g>
  <path fill="#131524" d="M0 240l36 68 18-20 81 95 83 2 77 218 1000 0 16-153 57-16 83-119 17 26 44-119 27 43 48-86 13 4v640H0Z"/>
  <path fill="#0c0e1b" d="M0 333l28 28 10-76 9 67 19 24 6-77 9 86 41 16 30 157 1280 0 80-180 15-6 1-50 13-44 12 43 2 37 15-3 10-106 10 101 10 4v480H0Z"/></svg>`;
}
function sigil() {
  const ring = range(24)
    .map(
      (i) =>
        `<g transform="rotate(${i * 15})"><path d="M0-108V-98M-3-94 0-97 3-94 0-91Z"/>${i % 3 ? '' : '<path d="M0-117 6-94 0-72-6-94Z"/>'}</g>`,
    )
    .join('');
  return `<svg class="sigil" viewBox="-130 -130 260 260" stroke="currentColor" fill="none"><g opacity=".62">${ring}
  <circle r="104"/><circle r="100"/><circle r="86"/><circle r="81"/><circle r="60"/><path d="M0-91 91 0 0 91-91 0ZM-64-64H64V64H-64Z"/></g>
  <g opacity=".9" transform="rotate(32)" stroke-width="2"><path d="M0-81 9-51 6 28H-6L-9-51ZM0-64V22M-34 19-16 27 0 24 16 27 34 19 24 33 0 38-24 33ZM-4 38V62L0 71 4 62V38M0 22 8 31 0 40-8 31Z"/></g></svg>`;
}
function drawTeam() {
  $('squad').innerHTML = st.team
    .map((s, i) => {
      if (!s) return btn('add:' + i, icon('plus', 29) + 'Добавить', 'member empty');
      const c = db[s.id];
      return `<div class="member ${c.element} ${st.pick === i ? 'chosen' : ''} ${s.mode === 'off' ? 'muted' : ''}" draggable="true" data-slot="${i}">
      ${portrait(c, 'face')}<button class="pick" data-a="pick:${i}" aria-pressed="${st.pick === i}" aria-label="${esc(c.hero + ' ' + c.name)}">
      <span class="order">${i + 1}</span><span class="element" title="${ELEMENTS[c.element]}">${icon(c.element, 19)}</span>
      <span class="who"><b>${esc(c.hero)}</b><small>${esc(c.name)}</small></span><span class="grade">${s.mode === 'skill' ? '+' + s.lvl : s.mode === 'basic' ? 'ATK' : '—'}</span></button>
      <div class="move">${i ? mini('back:' + i, 'left', 'Раньше') : ''}${mini('order', 'grip', 'Порядок действий')}${i < 4 ? mini('forward:' + i, 'right', 'Позже') : ''}</div></div>`;
    })
    .join('');
}
function field(key, label, val, min = 0, max = 10000, suffix = '%', ic = '', step = 1) {
  return `<label class="field"><span>${ic ? icon(ic, 15) : ''}${label}</span><span class="input"><input type="number" inputmode="decimal" step="${step}" min="${min}" max="${max}" data-key="${key}" value="${val}">${suffix ? '<em>' + suffix + '</em>' : ''}</span></label>`;
}
const fields = (prefix, obj, items) =>
  items.map(([k, label, ...args]) => field(prefix + '.' + k, label, obj[k], ...args)).join('');
const tick = (key, title, on) =>
  `<label class="tick"><input type="checkbox" data-key="${esc(key)}" ${on ? 'checked' : ''}><span>${esc(title)}</span></label>`;
const fold = (title, body, id) =>
  `<details id="${id}"><summary>${title}${icon('down', 16)}</summary><div class="inner">${body}</div></details>`;
const propNames = {
  value: 'Величина',
  hits: 'Удары',
  alt: 'По условию',
  per: 'За единицу',
  guard: 'От щита',
};
function desc(e, c) {
  const k = e.key;
  const condition = {
    isMainTarget: 'основная цель',
    isUnderTarget: 'фокус / насмешка',
    isUnderDot: 'есть DoT',
    targetIsATK: 'физ. цель',
    isVulnerability: 'есть уязвимость',
    chainMulti: 'кратность цепи ' + e.threshold,
    chainOver: 'цепь ≥ ' + e.threshold,
    chainUnder: 'цепь ≤ ' + e.threshold,
    perCostSp: 'за SP',
    perTarget: 'за цель',
    perBuff: 'за бафф',
    perDebuff: 'за дебафф',
    perStatusTotal: 'за стак',
    debuffCountThreshold: 'дебаффов ≥ ' + e.threshold,
  }[e.test];
  if (['hit', 'dot', 'mark', 'collision', 'counter'].includes(k)) {
    const source =
      e.type === 'hp'
        ? 'HP цели'
        : e.type === 'hpShield'
          ? 'HP'
          : e.type === 'constant'
            ? 'ед.'
            : e.from === 'received'
              ? 'вход. урона'
              : e.from
                ? e.from.toUpperCase() + ' цели'
                : c.magic
                  ? 'MATK'
                  : 'ATK';
    return (
      (k === 'hit' ? e.hits + ' × ' : KEYS[k] + ' ') +
      e.value +
      (e.type === 'constant' ? ' ' : '% ') +
      source +
      (e.alt != null ? ' / ' + e.alt + '%' : '') +
      (e.per ? ' ' + (e.reduce ? '−' : '+') + e.per + '%' : '') +
      (e.guard ? ' + ' + e.guard + '% щита' : '') +
      (['fixed', 'pure'].includes(e.type) ? ' · ' + TYPES[e.type] : '') +
      (condition ? ' (' + condition + ')' : '')
    );
  }
  if (['ignoreEvade', 'focus', 'dispel', 'status', 'summon', 'cleanVuln', 'cleanBleed'].includes(k))
    return KEYS[k];
  return (
    KEYS[k] +
    (e.filter && e.filter !== 'all' ? ' (' + FILTERS[e.filter] + ')' : '') +
    ' +' +
    e.value +
    (e.alt != null ? '/' + e.alt : '') +
    (k === 'chain' ? '' : '%') +
    (e.per ? ' + ' + e.per + '% за единицу' : '') +
    (e.limit ? ' · цепь ' + (e.limit === 'under' ? '≤' : '≥') + e.threshold : '')
  );
}
function translate(t) {
  const words = {
    'Skill damage': 'Урон навыка',
    'SP cost': 'Стоимость SP',
    Cooldown: 'Откат',
    turns: 'хода',
    'Property DMG': 'Урон стихии',
    'MATK buff': 'Бонус MATK',
    'ATK buff': 'Бонус ATK',
    'Magic Resistance reduction': 'Снижение M.RES',
    'Vulnerability (Magic)': 'Маг. уязвимость',
    'Vulnerability (Physical)': 'Физ. уязвимость',
    'Crit DMG': 'Крит. урон',
    'Crit Rate': 'Шанс крита',
    DMG: 'Урон',
  };
  for (const [a, b] of Object.entries(words)) t = t.replaceAll(a, b);
  return t;
}
function skillEditor(a) {
  const { s, c, effects } = a;
  const vars = effects
    .map((e) => {
      const params = Object.keys(propNames).filter((k) => e[k] != null);
      if (!params.length) return '';
      return `<div class="override"><b>${desc(e, c)}</b><small>${{ start: 'До удара', first: 'После 1-го удара', end: 'После действия', react: 'При получении удара', gain: 'За цепь', each: 'После удара' }[e.when]} · ${{ enemy: 'цель', team: 'отряд', next: 'следующий союзник', self: 'на себя' }[e.to]}</small><div class="grid">${params.map((k) => field('edit.' + e.index + '.' + k, propNames[k], e[k], k === 'hits' ? 1 : 0, k === 'hits' ? 60 : 100000, k === 'hits' || e.key === 'chain' ? '' : '%')).join('')}</div></div>`;
    })
    .join('');
  const pot = c.potential.map((p, i) => tick('pot.' + i, translate(p.label), s.pots[i])).join('');
  const descriptions = effects.map((e) => desc(e, c)).join('  ·  ');
  return `<div class="skill"><div class="section"><b>${icon('magic', 18)}${esc(c.skill)}</b><span class="sp">${icon('bolt', 14)}${a.sp} SP &nbsp; ${icon('clock', 14)}${a.cd}</span></div>
    <div class="note">${descriptions || 'Нет прямого урона или усиления атаки'}</div></div>
    ${c.effects.some((e) => e.summoned) ? '<div class="checks">' + tick('s.summon', 'Призыв действует в этом ходу', s.summon) + '</div>' : ''}
    ${Object.keys(s.changes).length ? '<p class="warn">Заданы ручные коэффициенты. Они сохраняются при смене уровня.</p>' : ''}
    ${a.warnings.map((x) => '<p class="warn">' + esc(x) + '</p>').join('')}
    ${pot ? '<div class="sub">Потенциал навыка</div><div class="checks">' + pot + '</div>' : ''}
    ${c.burst.length ? '<div class="sub">Пробуждение навыка · Burst</div>' + group('burst', grades(c.burst.length + 1), s.burst) + '<div class="note">' + c.burst.map((u, i) => '<div class="' + (i < s.burst ? 'gold' : '') + '">+' + (i + 1) + ' · ' + esc(translate(u.label)) + '</div>').join('') + '</div>' : ''}
    ${vars ? fold('Коэффициенты навыка', vars + btn('clearEdit', 'Вернуть табличные значения', 'outline'), 'coeff') : ''}`;
}
function heroEditor() {
  const s = current(),
    c = costume(),
    a = battle.party[st.pick];
  if (!s) return btn('add:' + st.pick, 'Выбрать персонажа', 'primary');
  const stats = [
    ['power', c.magic ? 'Маг. атака' : 'Атака', 0, 1000000, '', c.magic ? 'magic' : 'sword'],
    ['cr', 'Шанс крита', 0, 100, '%', 'target', 0.1],
    ['cd', 'Крит. урон', 0, 5000, '%', 'blades', 0.1],
    ['hp', 'Здоровье', 1, 1e8, '', 'hp'],
    ['prop', 'Урон стихии', 0, 2000, '%', 'light', 0.1],
    ['amp', 'Усиление урона', -100, 10000, '%', 'stats', 0.1],
  ];
  const extras = [
    ['guard', 'Энергощит', 0, 1e8, ''],
    ['pierce', 'Пробивание'],
    ['bonusChain', 'Доп. цепи за удар', 0, 50, ''],
    ['coverage', 'Целей (0 = все)', 0, 12, ''],
    ['stacks', 'Стаков до хода', 0, 999, ''],
    ['buffs', 'Других баффов', 0, 999, ''],
    ['taken', 'Входящих ударов', 0, 40, ''],
    ['received', 'Урон за удар', 0, 1e8, ''],
    ['extraSP', 'Доп. расход SP', 0, 99, ''],
    ['marks', 'Мишеней с меткой', 0, 99, ''],
    ['weak', 'Ослаблено целей', 0, 99, ''],
    ['clean', 'Снято дебаффов', 0, 99, ''],
  ];
  return `<div class="selectors">
    <div><div class="label">Персонаж</div>${btn('choose', portrait(c) + '<span>' + esc(c.hero) + '</span>' + icon('down', 16), 'picker ' + c.element)}</div>
    <div><div class="label">Костюм</div>${btn('costumes', '<span>' + esc(c.name) + '</span>' + icon('down', 16), 'picker')}</div></div>
    <div class="levels"><div><div class="label">Уровень костюма</div>${group('lvl', grades(6), s.lvl)}</div>
    <div><div class="label">Действие</div>${select('s.mode', { skill: 'Навык', basic: 'Обычная атака', off: 'Пропустить' }, s.mode, 'Действие')}</div></div>
    <hr>${head('stats', 'Характеристики', btn('base', icon('reset', 14) + 'Базовые', 'link', 'Взять базовые параметры максимального уровня без экипировки'))}
    <div class="grid stats">${fields('s', s, stats)}</div>
    <p class="note">Значения с экипировкой до боевых баффов.</p>
    ${s.mode === 'skill' ? skillEditor(a) : ''}
    ${fold('Условия навыка и дополнительные параметры', '<div class="grid">' + fields('s', s, extras) + '</div><p class="note">Указывайте уже имеющиеся стаки и дополнительные эффекты сверх рассчитанных автоматически. Цели считаются по порядку, начиная с первой.</p>', 'extra')}
    ${a.effects.some((e) => e.to === 'team') ? fold('Кто получает баффы и ауры', '<div class="checks">' + st.team.map((x, i) => (x ? tick('ally.' + i, db[x.id].hero, !s.exclude.includes(db[x.id].hero)) : '')).join('') + '</div>', 'aura') : ''}
    <div class="row end">${!builtin[c.id] ? btn('changeCustom', icon('edit') + 'Изменить костюм', 'ghost') : ''}${btn('order', icon('swap') + 'Порядок', 'ghost')}${btn('remove', icon('trash', 15) + 'Убрать из отряда', 'ghost')}</div>`;
}
function enemyEditor() {
  const b = st.enemy;
  return (
    head('target', 'Параметры противника') +
    `<div class="selectors"><div><div class="label">Стихия</div>${select('enemy.element', ELEMENTS, b.element, 'Стихия врага')}</div><div><div class="label">Тип атаки</div>${select('enemy.magic', { false: 'Физический', true: 'Магический' }, b.magic, 'Тип атаки')}</div></div>
  <div class="grid">${fields('enemy', b, [
    ['hp', 'Максимум HP', 1, 1e12, ''],
    ['def', 'Защита DEF', 0, 500],
    ['mres', 'Маг. защита M.RES', 0, 500],
    ['chain', 'Начальная цепь', 0, 9999, ''],
    ['targets', 'Число целей', 1, 12, ''],
    ['weak', 'Бонус слабой точки'],
    ['barrier', 'Барьер', 0, 100],
    ['guard', 'Энергощит', 0, 1e10, ''],
    ['power', 'Атака врага', 0, 1e7, ''],
    ['crRes', 'Сопр. криту', 0, 100],
    ['cdRes', 'Снижение крит. урона'],
    ['evade', 'Уклонение', 0, 100],
    ['bleed', 'Стаки кровотечения', 0, 99, ''],
    ['debuffs', 'Других дебаффов', 0, 999, ''],
  ])}</div>
  <div class="checks">${tick('enemy.main', 'Первая цель — основная', b.main)}${tick('enemy.dot', 'Есть другой DoT', b.dot)}${tick('enemy.focus', 'Фокус или насмешка', b.focus)}${tick('enemy.collision', 'Столкновение со второй целью', b.collision)}</div>
  <p class="note">У всех целей одинаковые начальные параметры. Вклад каждого навыка зависит от охвата в условиях персонажа. Уклонение меняет средний урон при неизменной цепи.</p>`
  );
}
function modsEditor() {
  return (
    head('sliders', 'Внешние эффекты') +
    '<p class="note">Баффы отряда уже учтены. Здесь задайте только дополнительные эффекты.</p><div class="grid">' +
    fields('mods', st.mods, [
      ['atk', 'ATK', -100],
      ['matk', 'MATK', -100],
      ['prop', 'Урон стихии', -100],
      ['cr', 'Шанс крита', -100],
      ['cd', 'Крит. урон', -1000],
      ['amp', 'Усиление урона', -100],
      ['vuln', 'Уязвимость'],
      ['phys', 'Физ. уязвимость'],
      ['mag', 'Маг. уязвимость'],
      ['dot', 'Уязвимость к DoT'],
      ['downDEF', 'Снижение DEF'],
      ['downMDEF', 'Снижение M.RES'],
      ['final', 'Итоговый бонус', -100],
    ]) +
    '</div><hr>' +
    head('chain', 'Правила расчёта') +
    '<div class="grid">' +
    fields('mods', st.mods, [
      ['step', 'Урон за цепь'],
      ['chain', 'Доп. цепи за удар', 0, 20, ''],
      ['ticks', 'Тики DoT', 0, 20, ''],
      ['disadvantage', 'Штраф стихии', 0, 100],
      ['hpCap', 'Лимит HP навыка', 1, 1e12, ''],
      ['atkCap', 'Лимит атаки', 1, 1e10, ''],
      ['sp', 'Доступно SP', 0, 999, ''],
    ]) +
    '</div><p class="note">Тики DoT считаются при финальных баффах хода. Значение 0 исключает их. Лимиты ограничивают базу навыка, а не здоровье цели.</p>'
  );
}
function drawEditor() {
  const opened = Array.from(document.querySelectorAll('#editor details[open]'), (e) => e.id);
  $('editor').innerHTML =
    '<div class="tabs">' +
    [
      ['hero', 'hero', 'Персонаж'],
      ['enemy', 'target', 'Противник'],
      ['mods', 'sliders', 'Эффекты'],
    ]
      .map(([k, ic, t]) => btn('tab:' + k, icon(ic) + t, tab === k ? 'active' : ''))
      .join('') +
    '</div><div class="body">' +
    (tab === 'hero' ? heroEditor() : tab === 'enemy' ? enemyEditor() : modsEditor()) +
    '</div>';
  for (const id of opened) if ($(id)) $(id).open = true;
}
function drawResult() {
  const r = battle,
    b = st.enemy,
    g = st.mods;
  const members = r.party.filter((a) => a && a.s.mode !== 'off');
  if (view !== 'team' && !members.some((a) => a.i === +view)) view = 'team';
  const p = view === 'team' ? r : r.party[view];
  const options = { team: 'Весь отряд' };
  for (const a of members) options['p' + a.i] = a.c.hero;
  const stats = [
    ['min', 'Без критов'],
    ['max', 'Все криты'],
  ];
  const sorted = members.slice().sort((a, b) => b.avg - a.avg);
  const lines = sorted
    .map((a) => {
      const share = r.avg ? (100 * a.avg) / r.avg : 0;
      return btn(
        'inspect:' + a.i,
        portrait(a.c) +
          `<div><div class="split"><b>${esc(a.c.hero)}</b>${a.rows.length ? '<strong>' + num(a.avg) + '</strong><span>' + pct(share) + '</span>' : '<small>Поддержка</small>'}</div><div class="track"><div style="width:${share}%"></div></div></div>`,
        'contrib ' + a.c.element,
      );
    })
    .join('');
  const summary = `<div class="total panel">${sigil()}
    <div class="section"><h3>${icon('blades', 20)}Средний урон</h3>${select('view', options, view === 'team' ? 'team' : 'p' + view, 'Урон персонажа или отряда')}</div>
    <div class="damage" style="--digits:${num(p.avg).length}">${num(p.avg)}</div>
    <div class="bounds">${stats.map(([k, t]) => `<div><small>${t}</small><b>${num(p[k])}</b></div>`).join('')}</div>
    <div class="metrics"><span>${icon('sword', 16)}${p.rows.filter((x) => x.label.startsWith('Удар')).length} ударов</span><span>${icon('chain', 16)}Цепь ${r.chains[0]}</span><span class="${r.shortfall > 0 ? 'warn' : ''}">${icon('bolt', 16)}${r.sp} / ${g.sp} SP</span></div></div>`;
  $('result').innerHTML =
    summary +
    `<div class="panel contribution">${head('stats', 'Вклад в урон', mini('log', 'list', 'Журнал ударов'))}${lines || '<p class="note">Нет активных персонажей</p>'}
    ${btn('log', 'Разбор по ударам' + icon('right', 16), 'outline wide')}</div>
    <div class="panel info">${head('target', 'Противник', mini('tab:enemy', 'edit', 'Настроить противника'))}
      <div class="split"><span class="tag ${b.element}">${icon(b.element)}${ELEMENTS[b.element]} × ${b.targets}</span><small>DEF ${b.def}% · M.RES ${b.mres}%</small></div>
      <p class="note">Остаток HP и щита первой цели ≈ ${num(r.health[0])}</p>
      ${r.shortfall > 0 ? '<p class="warn">Не хватает ' + r.shortfall + ' SP с учётом восстановления.</p>' : ''}
      ${r.warnings.map((x) => '<p class="warn">' + esc(x) + '</p>').join('')}</div>`;
}
function render() {
  battle = runBattle(st, db);
  drawTeam();
  drawEditor();
  drawResult();
  persist();
  const strip = $('squad'),
    selected = strip.children[st.pick];
  if (selected && strip.scrollWidth > strip.clientWidth) {
    const x = selected.getBoundingClientRect(),
      r = strip.getBoundingClientRect();
    if (x.left < r.left || x.right > r.right) strip.scrollLeft += x.left - r.left - (r.width - x.width) / 2;
  }
}
const modal = $('modal');
function openDialog(title, html, wide = false) {
  document.body.append($('toast'));
  modal.className = wide ? 'big' : '';
  modal.innerHTML = `<div class="dialogHead"><h2 id="modalTitle">${esc(title)}</h2>${mini('close', 'x', 'Закрыть')}</div><div class="dialogBody">${html}</div>`;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
function log() {
  const rows = view === 'team' ? battle.rows : battle.party[view].rows;
  openDialog(
    'Разбор по ударам',
    `<p class="note">Нажмите на удар, чтобы проверить множители. Цепь указана до удара. Урон без ограничения текущим HP.</p>
    <div class="journal">${
      rows
        .map(
          (
            h,
          ) => `<details><summary><span>${esc(h.hero)} · ${h.label} <small>Цель ${h.target + 1} · цепь ${h.chain}</small></span><b>${num(h.avg)}</b>${icon('down', 15)}</summary>
      <div class="inner"><div class="kv">${[
        ['Тип', TYPES[h.type]],
        ['База', h.type === 'constant' ? num(h.base) : num(h.power) + ' × ' + h.coef + '% → ' + num(h.base)],
        ['Защита / барьер', pct(h.res) + ' / ' + pct(h.barrier)],
        ['Усиление / уязвимость', pct(h.amp) + ' / ' + pct(h.vuln)],
        ['Стихия', pct(h.elem)],
        ['Цепь', h.chain + ' × ' + pct(h.step)],
        ['Слабая точка / итоговый бонус', pct(st.enemy.weak) + ' / ' + pct(st.mods.final)],
        ['Шанс крита / крит. урон', pct(h.crit) + ' / ' + pct(h.cd)],
        ['Попадание', pct(h.hitChance * 100)],
        ['Без крита / с критом', num(h.min) + ' / ' + num(h.max)],
        ['Эффекты отряда', h.sources.join('  /  ') || '—'],
      ]
        .map(([n, v]) => '<span>' + n + '</span><b>' + esc(v) + '</b>')
        .join('')}</div></div></details>`,
        )
        .join('') || '<p>Нет атак. Выберите отряд или атакующего персонажа.</p>'
    }</div>
    <h3>Действия отряда</h3>
    <p>Начало · ${st.mods.sp} SP &nbsp; Расход · ${battle.sp} &nbsp; Возврат · ${battle.restored} &nbsp; Остаток · ${battle.remaining}</p>${battle.party.map((a) => (a ? '<p><b>' + esc(a.c.hero) + '</b> · ' + (a.s.mode === 'off' ? 'Пропуск' : '−' + a.cost + ' / +' + a.gain + ' SP') + ' · ' + (a.effects.map((e) => desc(e, a.c)).join(' · ') || 'Нет эффектов на урон') + '</p>' : '')).join('')}`,
    true,
  );
}
function picker(mode = 'all') {
  const c = costume(),
    same = mode === 'same',
    heroes = mode === 'hero';
  openDialog(
    same ? 'Костюмы · ' + c.hero : heroes ? 'Выберите персонажа' : 'Каталог костюмов',
    `<div class="find"><span class="input">${icon('search')}<input id="query" placeholder="Поиск по имени или костюму" aria-label="Поиск" autocomplete="off"></span><select id="elFilter" aria-label="Стихия">${option({ '': 'Все стихии', ...ELEMENTS }, '')}</select></div>
    <div class="section"><small id="count"></small>${btn('custom', icon('plus', 15) + 'Новый костюм', 'link')}</div><div id="choices"></div>`,
    true,
  );
  function list() {
    const q = $('query').value.toLowerCase().trim(),
      el = $('elFilter').value;
    const all = Object.values(db).filter(
      (i) =>
        (!same || i.hero === c.hero) &&
        (!el || i.element === el) &&
        (i.hero + ' ' + i.name).toLowerCase().includes(q),
    );
    const set = new Set();
    const items = all
      .sort((a, b) => a.hero.localeCompare(b.hero))
      .filter((i) => {
        if (heroes && set.has(i.hero)) return false;
        set.add(i.hero);
        return true;
      });
    $('count').textContent = set.size + ' персонажей · ' + all.length + ' костюмов';
    $('choices').innerHTML =
      items
        .map((x) => {
          const used = st.team.some((s, i) => s && i !== st.pick && db[s.id].hero === x.hero);
          return btn(
            'equip:' + x.id,
            portrait(x) +
              `<span><b>${esc(x.hero)}</b><small>${esc(x.name)}</small>${used ? '<small class="gold">Уже в отряде</small>' : ''}</span>${icon(x.element)}`,
            'choice ' + x.element + (x.id === c?.id ? ' selected' : ''),
          );
        })
        .join('') || '<p>Ничего не найдено</p>';
  }
  $('query').oninput = list;
  $('elFilter').onchange = list;
  list();
}
function reorder() {
  openDialog(
    'Порядок действий',
    '<p class="note">Действия выполняются сверху вниз. На компьютере также можно перетаскивать карточки в отряде.</p>' +
      st.team
        .map((s, i) => {
          const c = s && db[s.id];
          return `<div class="reorder"><span>${i + 1}</span>${c ? portrait(c) + esc(c.hero) : 'Пусто'}<div>${i ? mini('back:' + i, 'left', 'Раньше') : ''}${i < 4 ? mini('forward:' + i, 'right', 'Позже') : ''}</div></div>`;
        })
        .join('') +
      btn('close', 'Готово', 'primary wide'),
  );
}
function move(i, j) {
  if (i === j || i < 0 || j < 0 || i > 4 || j > 4) return;
  const idx = range(5);
  idx.splice(j, 0, idx.splice(i, 1)[0]);
  st.team = idx.map((k) => st.team[k]);
  st.pick = idx.indexOf(st.pick);
  if (view !== 'team') view = String(idx.indexOf(+view));
  render();
  if (modal.open) reorder();
}
function equip(id) {
  const c = db[id],
    s = current();
  if (st.team.some((x, i) => x && i !== st.pick && db[x.id].hero === c.hero)) {
    message('Этот персонаж уже в отряде');
    return;
  }
  if (s) st.profiles[s.id] = s;
  const next = structuredClone(st.profiles[id] || newSlot(c));
  if (s && db[s.id].hero === c.hero && !st.profiles[id])
    for (const k of ['power', 'hp', 'cr', 'cd', 'prop']) next[k] = s[k];
  st.team[st.pick] = next;
  tab = 'hero';
  modal.close();
  render();
}
function builds() {
  openDialog(
    'Мои сборки',
    `<div class="row">${btn('save', icon('plus') + 'Сохранить', 'primary')}${btn('export', icon('download', 16) + 'Экспорт', 'ghost')}${btn('import', icon('upload', 16) + 'Импорт', 'ghost')}</div>
    <p class="note">Хранятся в этом браузере. Экспорт JSON включает все сборки, текущий расчёт и свои костюмы.</p>
    ${
      saved
        .map(
          (x, i) =>
            `<div class="reorder"><div class="buildName"><b>${esc(x.name)}</b><small>${num(runBattle(x.state, db).avg)} · ${esc(
              x.state.team
                .filter(Boolean)
                .map((s) => db[s.id].hero)
                .join(', '),
            )}</small></div><div>${btn('load:' + i, 'Открыть', 'link')}${mini('del:' + i, 'trash', 'Удалить')}</div></div>`,
        )
        .join('') || '<p>Нет сохранённых сборок</p>'
    }`,
  );
}
function save() {
  openDialog(
    'Сохранить сборку',
    `<form id="saveForm"><label class="field">Название<input id="buildName" required maxlength="80" value="Сборка ${saved.length + 1}"></label><p class="note">Средний урон отряда · ${num(battle.avg)}</p><button class="primary wide">Сохранить</button></form>`,
  );
  $('buildName').select();
  $('saveForm').onsubmit = (e) => {
    e.preventDefault();
    const name = $('buildName').value.trim();
    if (!name) return;
    saved.unshift({ name, state: structuredClone(st) });
    persist();
    modal.close();
    message('Сборка сохранена');
  };
}
function exportAll() {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(payload(), null, 2)], { type: 'application/json' }));
  a.download = 'brown-dust-builds.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function confirmAction(title, text, label, fn) {
  openDialog(
    title,
    `<p>${esc(text)}</p><div class="row end">${btn('close', 'Отмена', 'ghost')}<button id="accept" class="primary">${esc(label)}</button></div>`,
  );
  $('accept').onclick = () => {
    modal.close();
    fn();
  };
}
function help() {
  openDialog(
    'Как считается урон',
    `<h3>Один ход, до пяти действий</h3>
    <p>Выберите карточку и задайте характеристики с экипировкой до боевых баффов. В стартовом отряде стоят примерные значения. Кнопка «Базовые» подставит параметры максимального уровня без экипировки. Костюмы можно менять отдельно для каждого героя.</p>
    <p>Карточки идут слева направо. Перетащите их или откройте «Порядок». У каждого костюма можно выбрать +0…+5, потенциал и доступный Burst. Если численные данные изменились в игре, поправьте коэффициенты вручную. Ручные значения имеют приоритет до сброса.</p>
    <h3>Формула одного удара</h3>
    <p>База × крит × остаток защиты × остаток барьера × (1 + усиление + уязвимость) × стихия × (1 + цепь до удара × урон за цепь) × слабая точка × итоговый бонус.</p>
    <p>База обычно равна атаке с баффами × коэффициенту навыка. Для отдельных навыков берётся HP, щит или сила противника. Защита после дебаффов ограничена диапазоном 0–90%. Фиксированный и чистый урон игнорируют защиту и уязвимость, фиксированный не критует. Константа не получает множителей. Промежуточные значения округляются вниз на этапах атаки, базы, уязвимости, стихии и итога.</p>
    <p>Среднее учитывает шанс крита и попадания. Крайние значения показывают сценарии без критов и со всеми возможными критами при полном попадании. Урон не обрезается по HP. Щит цели расходуется в оценке оставшегося HP. Счётчик ударов отражает прямые попадания по всем целям, цепь показана для первой.</p>
    <p>Огонь сильнее ветра, ветер сильнее воды, вода сильнее огня. Свет и тьма сильны друг против друга. Урон стихии включает базовые 50% и работает при преимуществе. Штраф за слабую стихию и лимиты меняются во вкладке «Эффекты».</p>
    <h3>Ограничения модели</h3>
    <p>Все союзники по умолчанию в области усиления. Охват настраивается у источника. Вместо карты используются одинаковые цели. Действия идут в заданном порядке без проверки доступности, перезарядки или смерти. В сводке SP указан расход относительно запаса на начало хода. Возврат от навыков и остаток показаны в разборе. Изменения стоимости следующих ходов и генерация SP обычной атакой не включены. Эффекты на несколько ходов, лечение, выживаемость, поведение призывов в последующих ходах и особые правила режимов не симулируются автоматически.</p>
    <p>Для контратак, стаков, отталкивания, расхода дополнительного SP и некоторых условий нужны ручные счётчики. DoT оценивается по финальной цепи и эффектам, без истечения сроков. Уклонение не отменяет цепь и дебаффы. Редкие взаимодействия и округления могут отличаться от клиента.</p>
    <h3>Данные</h3><p>Характеристики, названия, параметры навыков и портреты · <a target="_blank" rel="noopener" href="https://bd2db.souseha.com/en/characters">BD2DB</a>. Порядок множителей сверялся с <a target="_blank" rel="noopener" href="https://bd2db.souseha.com/en/turn-ratio-calculator">Turn Ratio Calculator</a>. Снимок каталога без автообновления. Права на персонажей и иллюстрации принадлежат правообладателям Brown Dust 2. Независимый фанатский проект.</p>`,
    true,
  );
}
const customKeys = [
  'hit',
  'dot',
  'atk',
  'matk',
  'cr',
  'cd',
  'prop',
  'amp',
  'vuln',
  'downDEF',
  'downMDEF',
  'chain',
  'step',
  'focus',
];
function customEditor(edit = false) {
  const c = costume(),
    source = edit && c && !builtin[c.id] ? c : null;
  const keys = Object.fromEntries(customKeys.map((k) => [k, KEYS[k]]));
  openDialog(
    source ? 'Изменить свой костюм' : 'Новый костюм',
    `<form id="creator">
    <div class="selectors">
    <label class="field">Персонаж<input required maxlength="46" id="ch" list="heroes" placeholder="Имя" value="${esc(c?.hero)}"></label>
    <datalist id="heroes">${Array.from(new Set(Object.values(db).map((x) => x.hero)))
      .map((h) => '<option value="' + esc(h) + '"></option>')
      .join('')}</datalist>
    <label class="field">Костюм<input id="cn" required maxlength="60" placeholder="Название" value="${esc(source?.name)}"></label>
    <label class="field">Стихия<select id="ce">${option(ELEMENTS, c?.element)}</select></label>
    <label class="field">Тип<select id="cm">${option({ false: 'Физический', true: 'Магический' }, c?.magic)}</select></label>
    <label class="field">Навык<input id="cs" required maxlength="55" value="${esc(source?.skill || 'Навык')}"></label>
    <label class="field">Расход SP<input type="number" min="0" max="99" id="cp" required value="${source?.levels[0].SP ?? 3}"></label>
    </div><p class="note">Задайте величину каждого эффекта для +0…+5 в процентах или единицах цепи. Для удара укажите коэффициент одного попадания. Первая ячейка заполняет остальные, пока они не изменены.</p>
    <div id="customRows"></div>
    <div class="row">${btn('more', icon('plus', 15) + 'Эффект', 'outline')}<button class="primary">Сохранить и выбрать</button></div></form>`,
    true,
  );
  function add(e = {}, i = 0) {
    const row = document.createElement('div');
    row.className = 'customRow';
    const key = e.key || 'hit';
    row.innerHTML = `<div class="row"><select aria-label="Эффект">${option(keys, key)}</select><div class="opts"></div><button type="button" class="mini" title="Удалить эффект">${icon('x')}</button></div>
    <div class="six">${grades(6)
      .map(
        (grade, j) =>
          `<label class="field">${grade}<input type="number" min="0" max="100000" required step="any" value="${source?.levels[j]['V' + i] ?? 100}"></label>`,
      )
      .join('')}</div>`;
    const type = row.querySelector('select');
    function change() {
      const k = type.value,
        hit = k === 'hit' || k === 'dot',
        enemy = ['downDEF', 'downMDEF', 'vuln', 'focus'].includes(k);
      row.querySelector('.opts').innerHTML = hit
        ? `<select aria-label="Урон">${option(TYPES, e.type)}</select><label>Ударов <input aria-label="Ударов" type="number" min="1" max="60" value="${e.hits || 1}" required></label>`
        : `<select aria-label="Цель">${option(enemy ? { enemy: 'Противник' } : { team: 'Отряд', self: 'На себя', next: 'Следующий' }, e.to)}</select><select aria-label="Момент">${option({ start: 'До удара', first: 'После 1-го', end: 'После навыка' }, e.when)}</select>`;
    }
    type.onchange = change;
    change();
    const nums = Array.from(row.querySelectorAll('.six input'));
    nums.forEach(
      (v, j) =>
        (v.oninput = () => {
          v.dataset.edited = 1;
          if (!j)
            nums.slice(1).forEach((n) => {
              if (!n.dataset.edited) n.value = v.value;
            });
        }),
    );
    row.querySelector('button').onclick = () => row.remove();
    $('customRows').append(row);
  }
  $('modal').querySelector('[data-a="more"]').onclick = () => {
    if ($('customRows').children.length < 12) add();
  };
  if (source) source.effects.forEach(add);
  else add();
  $('creator').onsubmit = (event) => {
    event.preventDefault();
    const hero = $('ch').value.trim(),
      name = $('cn').value.trim(),
      skill = $('cs').value.trim();
    if (!hero || !name || !skill || !$('customRows').children.length)
      return message('Заполните названия и добавьте эффект');
    if (st.team.some((s, i) => s && i !== st.pick && db[s.id].hero === hero))
      return message('Этот герой уже в отряде');
    const id = source?.id || 'user_' + Date.now();
    const levels = range(6).map(() => ({ SP: +$('cp').value, CD: 0 }));
    const effects = Array.from($('customRows').children, (row, i) => {
      const [k, opt, last] = row.querySelectorAll('select,input'),
        key = k.value;
      row.querySelectorAll('.six input').forEach((el, j) => (levels[j]['V' + i] = +el.value));
      return ['hit', 'dot'].includes(key)
        ? { key, to: 'enemy', when: 'start', value: 'V' + i, type: opt.value, hits: +last.value }
        : { key, to: opt.value, when: last.value, value: 'V' + i };
    });
    if (source && source.hero !== hero) return message('Чтобы сменить героя, создайте новый костюм');
    const base = Object.values(db).find((x) => x.hero === hero)?.base || {
      power: 1000,
      cr: 10,
      cd: 50,
      hp: 3000,
    };
    const item = {
      id,
      hero,
      name,
      skill,
      levels,
      effects,
      base,
      element: $('ce').value,
      magic: $('cm').value === 'true',
      potential: [],
      burst: [],
    };
    custom = custom.filter((x) => x.id !== id).concat(item);
    rebuild();
    if (source) {
      current().changes = {};
      for (const b of saved) {
        for (const s of b.state.team) if (s?.id === id) s.changes = {};
        delete b.state.profiles[id];
      }
    }
    equip(id);
  };
}
function validate(p) {
  const assert = (x) => {
    if (!x) throw Error('Некорректный файл сборки');
  };
  assert(p?.version === 1 && Array.isArray(p.custom) && Array.isArray(p.saved));
  const ok = (n) => Number.isFinite(n) && Math.abs(n) <= 1e12;
  for (const c of p.custom) {
    assert(
      typeof c.id === 'string' &&
        /^user_\d+$/.test(c.id) &&
        [c.name, c.hero, c.skill].every((v) => typeof v === 'string' && v.length < 100) &&
        typeof c.element === 'string' &&
        Object.hasOwn(ELEMENTS, c.element) &&
        typeof c.magic === 'boolean',
    );
    assert(
      c.levels.length === 6 &&
        c.levels.every((l) => ok(l.SP) && ok(l.CD) && Object.values(l).every(ok)) &&
        ['cr', 'cd', 'hp', 'power'].every((k) => ok(c.base[k])),
    );
    assert(
      Array.isArray(c.potential) &&
        !c.potential.length &&
        Array.isArray(c.burst) &&
        !c.burst.length &&
        c.effects.length <= 12,
    );
    c.effects.forEach((e, i) => {
      assert(
        customKeys.includes(e.key) &&
          ['team', 'enemy', 'self', 'next'].includes(e.to) &&
          ['start', 'first', 'end'].includes(e.when) &&
          e.value === 'V' + i &&
          c.levels.every((l) => ok(l[e.value])),
      );
      assert(Object.keys(e).every((k) => ['key', 'to', 'when', 'value', 'type', 'hits'].includes(k)));
      if (['hit', 'dot'].includes(e.key))
        assert(Object.hasOwn(TYPES, e.type) && Number.isInteger(e.hits) && e.hits > 0 && e.hits <= 60);
    });
  }
  const data = { ...builtin, ...Object.fromEntries(p.custom.map((c) => [c.id, c])) };
  const check = (v, template) => {
    if (Object.hasOwn(template, 'summon') && v.summon === undefined) v.summon = true;
    for (const [k, val] of Object.entries(template)) {
      if (typeof val === 'number') assert(ok(v[k]));
      else if (typeof val === 'boolean') assert(typeof v[k] === 'boolean');
      else if (Array.isArray(val)) assert(Array.isArray(v[k]));
    }
  };
  const init = defaults(data);
  for (const state of [p.st, ...p.saved.map((v) => v.state)]) {
    assert(
      Array.isArray(state.team) &&
        state.team.length === 5 &&
        range(5).includes(state.pick) &&
        typeof state.enemy.element === 'string' &&
        Object.hasOwn(ELEMENTS, state.enemy.element),
    );
    check(state.enemy, init.enemy);
    check(state.mods, init.mods);
    assert(
      Number.isInteger(state.enemy.targets) &&
        state.enemy.targets >= 1 &&
        state.enemy.targets <= 12 &&
        state.mods.ticks <= 20,
    );
    assert(state.profiles && typeof state.profiles === 'object');
    for (const s of [...state.team, ...Object.values(state.profiles)]) {
      if (s === null) continue;
      assert(
        typeof s.id === 'string' &&
          Object.hasOwn(data, s.id) &&
          ['skill', 'basic', 'off'].includes(s.mode) &&
          range(6).includes(s.lvl) &&
          s.taken <= 40 &&
          s.taken >= 0 &&
          Number.isInteger(s.taken),
      );
      check(s, newSlot(data[s.id]));
      for (const v of Object.values(s.changes))
        for (const [k, n] of Object.entries(v)) assert(ok(n) && (k !== 'hits' || n <= 60));
    }
    assert(isFinite(runBattle(state, data).avg));
  }
  p.saved.forEach((x) => assert(typeof x.name === 'string'));
}
function restore(p) {
  st = p.st;
  custom = p.custom;
  saved = p.saved;
  rebuild();
  view = 'team';
  tab = 'hero';
}
$('restore').onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    if (file.size > 5e6) throw Error();
    const p = JSON.parse(await file.text());
    validate(p);
    confirmAction(
      'Импорт сборок',
      'Локальные сборки, свои костюмы и текущий расчёт будут заменены данными файла.',
      'Импортировать',
      () => {
        restore(p);
        render();
      },
    );
  } catch {
    message('Не удалось прочитать файл сборок версии 1');
  }
};
function handle(action) {
  const [cmd, arg] = action.split(':'),
    i = +arg,
    s = current();
  switch (cmd) {
    case 'calc':
      modal.close();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    case 'close':
      modal.close();
      return;
    case 'pick':
      st.pick = i;
      tab = 'hero';
      if (view !== 'team') view = String(i);
      break;
    case 'inspect':
      st.pick = i;
      view = String(i);
      tab = 'hero';
      break;
    case 'tab':
      tab = arg;
      break;
    case 'lvl':
      s.lvl = i;
      break;
    case 'burst':
      s.burst = i;
      break;
    case 'order':
      return reorder();
    case 'forward':
      return move(i, i + 1);
    case 'back':
      return move(i, i - 1);
    case 'clearEdit':
      s.changes = {};
      break;
    case 'base':
      Object.assign(s, costume().base, { prop: 50, amp: 0, guard: 0 });
      break;
    case 'custom':
      return customEditor();
    case 'changeCustom':
      return customEditor(true);
    case 'choose':
      return picker('hero');
    case 'costumes':
      return picker('same');
    case 'catalog':
      return picker();
    case 'add':
      st.pick = i;
      tab = 'hero';
      render();
      return picker();
    case 'equip':
      return equip(arg);
    case 'remove':
      st.profiles[s.id] = s;
      st.team[st.pick] = null;
      st.pick = Math.max(0, st.team.findIndex(Boolean));
      view = 'team';
      break;
    case 'help':
      return help();
    case 'log':
      return log();
    case 'builds':
      return builds();
    case 'save':
      return save();
    case 'export':
      return exportAll();
    case 'import':
      return $('restore').click();
    case 'load':
      st = structuredClone(saved[i].state);
      view = 'team';
      tab = 'hero';
      modal.close();
      break;
    case 'del':
      return confirmAction('Удаление сборки', 'Удалить «' + saved[i].name + '»?', 'Удалить', () => {
        saved.splice(i, 1);
        persist();
        builds();
      });
    case 'reset':
      return confirmAction(
        'Сбросить расчёт?',
        'Вернуть стартовый отряд и параметры боя. Сохранённые сборки и свои костюмы останутся.',
        'Сбросить',
        () => {
          st = defaults(db);
          view = 'team';
          tab = 'hero';
          render();
        },
      );
    default:
      return;
  }
  render();
  if (cmd === 'inspect' || (cmd === 'tab' && window.innerWidth < 900))
    $('editor').scrollIntoView({ block: 'nearest' });
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-a]');
  if (b) handle(b.dataset.a);
  if (e.target === modal) {
    const r = modal.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) modal.close();
  }
});
function update(el, commit = false) {
  const [group, key, prop] = el.dataset.key.split('.'),
    s = current();
  let v = el.value;
  if (el.type === 'number') {
    if (v === '' && !commit) return;
    v = clamp(Number(v), +el.min, +el.max);
    if (el.step === '1') v = Math.round(v);
    if (commit) el.value = v;
  } else if (el.type === 'checkbox') v = el.checked;
  else if (key === 'magic') v = v === 'true';
  if (group === 'view') {
    view = v.replace(/^p/, '');
    drawResult();
    return;
  }
  if (group === 'edit') {
    s.changes[key] ??= {};
    s.changes[key][prop] = v;
  }
  if (group === 'ally') {
    const hero = db[st.team[key].id].hero;
    s.exclude = s.exclude.filter((n) => n !== hero);
    if (!v) s.exclude.push(hero);
  }
  if (group === 'pot') s.pots[key] = v;
  if (group === 's') s[key] = v;
  if (group === 'enemy' || group === 'mods') st[group][key] = v;
  if (el.type !== 'number') {
    render();
    return;
  }
  battle = runBattle(st, db);
  drawResult();
  persist();
  if (commit && group === 'edit') {
    const a = battle.party[st.pick];
    document.querySelector('.skill .note').textContent = a.effects.map((e) => desc(e, a.c)).join(' · ');
    el.closest('.override').querySelector('b').textContent = desc(
      a.effects.find((e) => e.index === +key),
      a.c,
    );
  }
}
document.addEventListener('input', (e) => {
  if (e.target.dataset.key && e.target.type === 'number') update(e.target);
});
document.addEventListener('change', (e) => {
  if (e.target.dataset.key) update(e.target, true);
});
$('squad').ondragstart = (e) => {
  drag = +e.target.closest('[data-slot]').dataset.slot;
  e.dataTransfer.setData('text/plain', String(drag));
};
$('squad').ondragover = (e) => {
  if (drag !== null) e.preventDefault();
};
$('squad').ondrop = (e) => {
  e.preventDefault();
  const card = e.target.closest('.member');
  if (card && drag !== null) move(drag, [...$('squad').children].indexOf(card));
  drag = null;
};
$('squad').ondragend = () => (drag = null);
$('nav').innerHTML = [
  ['calc', 'calc', 'Калькулятор'],
  ['catalog', 'layers', 'Костюмы'],
  ['builds', 'folder', 'Мои сборки'],
]
  .map(([a, k, n]) => btn(a, icon(k) + n, a === 'calc' ? 'active' : ''))
  .join('');
$('help').innerHTML = icon('help', 19) + '<span>Справка</span>';
$('help').setAttribute('aria-label', 'Справка');
$('actions').innerHTML =
  btn('order', icon('swap', 17) + '<span>Порядок</span>', 'ghost', 'Порядок действий') +
  btn('reset', icon('reset', 17) + '<span>Сбросить</span>', 'ghost', 'Сбросить') +
  btn('save', icon('save', 17) + 'Сохранить сборку', 'primary', 'Сохранить сборку');
rebuild();
st = defaults(db);
try {
  const p = JSON.parse(localStorage.getItem(storageKey));
  if (p) {
    validate(p);
    restore(p);
  }
} catch {
  message('Не удалось восстановить прошлую сессию');
}
sky();
render();
