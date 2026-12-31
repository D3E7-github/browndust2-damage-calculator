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
const num = (n) =>
  Math.abs(n) > Number.MAX_SAFE_INTEGER
    ? '≈ ' + n.toExponential(4).replace('.', ',')
    : Math.round(n).toLocaleString('ru-RU').replaceAll('\u00a0', ' ');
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
  tab = 'plan',
  view = 'team',
  logScope = 'team',
  battle,
  returnTab = 'plan',
  timer;
const builtin = Object.fromEntries(catalog.map((c) => [c.id, c]));
function rebuild() {
  db = { ...builtin, ...Object.fromEntries(custom.map((c) => [c.id, c])) };
}
function dismissMessage() {
  $('toast').className = '';
  $('toast').querySelector('button')?.remove();
  clearTimeout(timer);
}
function message(str, undo) {
  dismissMessage();
  const toast = $('toast');
  (modal.open ? modal : document.body).append(toast);
  toast.textContent = str;
  toast.className = 'show';
  if (undo) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Отменить';
    button.onclick = () => {
      dismissMessage();
      undo();
    };
    toast.append(button);
  }
  timer = setTimeout(dismissMessage, undo ? 7500 : 3200);
}
function undoAfterChange(label, before) {
  const snapshot = JSON.stringify(st);
  message(label, () => {
    if (JSON.stringify(st) !== snapshot) return message('Расчёт уже изменился');
    st = before;
    render();
  });
}
function payload() {
  return { version: 1, st, saved, custom, selectedTurn };
}
// Compare the previous bytes before writing. A fresh default party must never
// replace an unreadable session or an edit from another open tab.
let storageIssue = '',
  lastStored = null;
function storageNotice(issue) {
  if (storageIssue === issue) return;
  storageIssue = issue;
  const notice = $('storageNotice');
  notice.hidden = !issue;
  const descriptions = {
    invalid: 'Не удалось прочитать предыдущую сессию. Исходные данные остались в браузере.',
    changed:
      'Сборки изменились в другой вкладке. Автосохранение приостановлено, чтобы не потерять изменения.',
    write: 'Браузер не смог сохранить изменения. До закрытия вкладки экспортируйте сборки в JSON.',
  };
  notice.innerHTML = issue
    ? `<p>${descriptions[issue]}</p><div class="row">
    ${btn('export', icon('download', 15) + 'Текущий JSON', 'link')}
    ${issue === 'write' ? btn('retryStorage', 'Повторить', 'outline') : (lastStored != null ? btn('backup', icon('download', 15) + 'Исходный JSON', 'link') : '') + btn('replaceStorage', 'Заменить данные', 'outline')}</div>`
    : '';
}
function persist(replace = false) {
  if (!replace && (storageIssue === 'invalid' || storageIssue === 'changed')) return false;
  try {
    const raw = JSON.stringify(payload());
    const previous = localStorage.getItem(storageKey);
    if (previous !== lastStored && previous !== raw) {
      lastStored = previous;
      storageNotice('changed');
      return false;
    }
    if (previous !== raw) localStorage.setItem(storageKey, raw);
    lastStored = raw;
    storageNotice('');
    return true;
  } catch {
    storageNotice('write');
    return false;
  }
}
const current = () => selectedProfile(),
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
function activateNav(action) {
  for (const item of $('nav').children) {
    item.classList.toggle('active', item.dataset.a === action);
    if (item.classList.contains('active')) item.setAttribute('aria-current', 'page');
    else item.removeAttribute('aria-current');
  }
}
function drawTeam() {
  const setup = tab === 'hero';
  document.body.classList.toggle('teamSetup', setup);
  document.querySelector('h1').textContent = setup ? 'Настройки отряда' : 'Калькулятор урона';
  activateNav(setup ? 'tab:hero' : 'calc');
  $('turnNav').innerHTML = setup ? '' : turnNavigation($('turnNav').querySelector('.on'));
  $('squad').innerHTML = setup
    ? st.team
        .map((s, i) => {
          if (!s) return btn('add:' + i, icon('plus', 29) + 'Добавить', 'member empty');
          const chosen = st.pick === i,
            profile = chosen ? current() : s,
            c = db[profile.id];
          return `<div class="member ${c.element} ${chosen ? 'chosen' : ''}" draggable="false">
      ${portrait(c, 'face')}<button class="pick" data-a="pick:${i}" aria-pressed="${chosen}" aria-label="${esc(c.hero + ' ' + c.name)}">
      <span class="element" title="${ELEMENTS[c.element]}">${icon(c.element, 19)}</span>
      <span class="who"><b>${esc(c.hero)}</b><small>${esc(c.name)}</small></span><span class="grade">+${profile.lvl}</span></button>
      ${btn('remove:' + i, icon('x', 16), 'dropMember', 'Убрать ' + c.hero + ' из отряда')}</div>`;
        })
        .join('')
    : '';
}
function profileList() {
  const s = current(),
    base = st.team[st.pick];
  if (!s)
    return `<div class="panel contribution">${head('hero', 'Состав отряда')}<p class="note">Выберите свободное место и добавьте персонажа.</p></div>`;
  const all = Object.values(db).filter((c) => c.hero === db[base.id].hero);
  const items = all
    .map((c) => {
      const p = costumeSlot(st, db, st.pick, c.id);
      const skill = resolve(c, p);
      return btn(
        'profile:' + c.id,
        portrait(c) +
          '<span><b>' +
          esc(c.name) +
          ' +' +
          p.lvl +
          '</b><small>' +
          skill.sp +
          ' SP · ' +
          skill.cd +
          ' CD</small></span>' +
          (c.id === base.id ? '<em>Auto</em>' : ''),
        'profileLine ' + c.element + (s.id === c.id ? ' selected' : ''),
      );
    })
    .join('');
  return `<div class="panel contribution">${head('layers', esc(db[s.id].hero) + ' · Costume')}
    ${items}
    <p class="note">Выберите Costume для редактирования. Его характеристики общие для всех ходов. Auto использует основной Costume, пока он доступен.</p>

    ${btn('calc', icon('left', 16) + 'Вернуться к бою', 'primary wide')}</div>`;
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
  hits: 'Hits',
  alt: 'По условию',
  per: 'За единицу',
  guard: 'Energy Guard',
};
function desc(e, c) {
  const k = e.key;
  if (k === 'buffState' || k === 'debuffState') return e.label + ' · учитывается как ' + KEYS[k];
  if (k === 'status' && e.label) return e.label;
  if (k === 'dispel' && e.allBuffs) return 'Remove Buffs · Barrier, Energy Guard, Evasion';
  const condition = {
    isMainTarget: 'Main Target',
    isUnderTarget: 'Concentrated Fire / Taunt',
    isUnderDot: 'есть DoT',
    targetIsATK: 'Physical',
    isVulnerability: 'Vulnerability',
    chainMulti: 'Chain × ' + e.threshold,
    chainOver: 'Chain ≥ ' + e.threshold,
    chainUnder: 'Chain ≤ ' + e.threshold,
    perCostSp:
      e.spSource === 'rampage' ? 'Rampage · за каждый дополнительный SP' : 'за каждый потраченный SP',
    perTarget: 'за цель',
    perBuff: 'за Buff',
    perDebuff: e.absorb ? 'за снятый Debuff' : 'за Debuff',
    perMarkTarget: 'за Marked Target',
    perStatWeakeningTarget: 'за Weakened Target',
    perHitTargetDot: 'за DoT на всех задетых целях',
    perStatusTotal: 'за Stack',
    debuffCountThreshold: 'Debuffs ≥ ' + e.threshold,
    buffCountThreshold: 'Buffs ≥ ' + e.threshold,
    stateStackAtLeast: 'Acceleration ≥ ' + e.threshold,
    targetIsLight: 'Light',
    chainOver6: 'Chain ≥ 6',
    hasStatBuffs: 'есть Stat Buff',
    noStatBuffs: 'нет Stat Buff',
    hasAugmentationBuffs: 'есть Augmentation',
    noAugmentationBuffs: 'нет Augmentation',
    hitTargetUnderDot: 'есть DoT хотя бы на одной цели',
  }[e.if || e.test];
  if (['hit', 'dot', 'mark', 'collision', 'counter'].includes(k)) {
    const source =
      e.type === 'hp'
        ? 'Enemy Max HP'
        : e.type === 'hpShield'
          ? 'HP'
          : e.type === 'constant'
            ? 'ед.'
            : e.from === 'received'
              ? 'Incoming DMG'
              : e.from
                ? e.from.toUpperCase() + ' цели'
                : c.magic
                  ? 'MATK'
                  : 'ATK';
    return (
      (k === 'hit' ? e.hits + ' × ' : (e.dot ? e.dot[0].toUpperCase() + e.dot.slice(1) : KEYS[k]) + ' ') +
      e.value +
      (e.type === 'constant' ? ' ' : '% ') +
      source +
      (e.alt != null ? ' / ' + e.alt + '%' : '') +
      (e.test === 'perStatusTotal'
        ? ' × ' +
          (c.id === 'Valze_1' ? 'Bloodfever' : 'Bleed') +
          (e.fallback != null ? ' · без Stacks ' + e.fallback + '%' : '')
        : e.per
          ? ' ' + (e.reduce ? '−' : '+') + e.per + '%'
          : '') +
      (e.guard ? ' + ' + e.guard + '% Energy Guard' : '') +
      (['fixed', 'pure'].includes(e.type) ? ' · ' + TYPES[e.type] : '') +
      (e.alternateType ? ' / ' + TYPES[e.alternateType] : '') +
      (condition ? ' (' + condition + ')' : '')
    );
  }
  if (
    [
      'ignoreEvade',
      'focus',
      'dispel',
      'dispelGuard',
      'status',
      'summon',
      'cleanVuln',
      'cleanBleed',
      'removeStat',
      'cleanDots',
    ].includes(k)
  )
    return KEYS[k];
  return (
    KEYS[k] +
    (e.filter && e.filter !== 'all' ? ' (' + FILTERS[e.filter] + ')' : '') +
    ' +' +
    (e.stacking && e.per != null ? e.per : e.value) +
    (e.alt != null ? '/' + e.alt : '') +
    (['retention', 'chain'].includes(k) ? '' : ['extendEnemy', 'extendSelf'].includes(k) ? ' Turns' : '%') +
    (e.mult ? ' × ' + e.mult : '') +
    (e.count ? ' × ' + e.count : '') +
    (condition ? ' (' + condition + ')' : '') +
    (e.stacking && e.max ? ' · до ' + e.max + ' Stacks' : '') +
    (e.limit ? ' · Chain ' + (e.limit === 'under' ? '≤' : '≥') + e.threshold : '')
  );
}
function describeEffect(e, c) {
  return (
    desc(e, c) +
    (e.main ? ' · Main Target' : '') +
    (e.scope === 'all'
      ? ' · все цели'
      : e.scope === 'fiendHead'
        ? ' · голова босса из Main Target'
        : e.scope === 'attacker'
          ? ' · атакующая цель из Main Target'
          : '') +
    (e.when === 'first'
      ? ' · After First Hit'
      : e.when === 'end'
        ? ' · After Action'
        : e.when === 'react'
          ? ' · On Attacked'
          : e.when === 'gain'
            ? ' · On Chain'
            : e.when === 'start' && e.to === 'enemy' && !['hit', 'dot', 'counter'].includes(e.key)
              ? ' · Before Hit'
              : '') +
    (e.perHit && !e.stacking ? ' · обновляется при каждом Hit' : '') +
    (e.duration > 0 ? ' · ' + e.duration + ' Turns' : '') +
    (e.consumeBasic ? ' · на следующую Basic Attack' : '') +
    (e.hitLimit ? ' · до ' + e.hitLimit + ' Hits, включая текущую атаку' : '') +
    (e.takenLimit || e.maxCounter || e.triggerLimit
      ? ' · до ' + (e.takenLimit || e.maxCounter || e.triggerLimit) + ' Hits Taken'
      : '')
  );
}
function skillLines(skill, c) {
  const lines = skill.effects.map((e) => describeEffect(e, c));
  if (c.summons && skill.effects.some((e) => e.summoned))
    for (const summon of c.summons) lines.push(summon.name + ' · Range ' + PATTERNS[summon.range].length);
  for (const { kind, n, duration } of skill.resource) {
    const line = {
      rampage: 'Rampage автоматически расходует свободные SP сверх стоимости Skill.',
      hits: '+' + n + ' SP за каждое попадание по цели',
      gain: '+' + n + ' SP после действия',
      end: '+' + n + ' SP в конце каждой фазы',
      use: 'Дополнительный расход ' + n + ' SP',
      taken: '+' + n + ' SP за каждый полученный удар',
      costTargets: 'Стоимость Skill −' + n + ' SP за каждую цель',
      costUp: 'Стоимость Skill +' + n + ' SP',
      costDown: 'Стоимость Skill −' + n + ' SP',
      discount: 'Стоимость Skill союзников −' + n + ' SP',
      cdNext: 'Cooldown всех Costume следующего атакующего союзника −' + n,
      cdTargets: 'Cooldown −' + n + ' за каждую цель',
      cdTaken: 'Cooldown −' + n + ' за каждый полученный удар',
    }[kind];
    if (line) lines.push(line + (duration > 0 ? ' · ' + duration + ' Turns' : ''));
  }
  return lines;
}
function rampageDetail(a) {
  const e = a.effects.find((e) => e.spSource === 'rampage');
  if (!e || a.rampage == null) return '';
  return (
    'Rampage · ' +
    (a.cost - a.rampage) +
    ' + ' +
    a.rampage +
    ' SP · ' +
    e.value +
    '% + ' +
    a.rampage +
    ' × ' +
    e.per +
    '% = ' +
    (e.value + a.rampage * e.per) +
    '% ' +
    (a.c.magic ? 'MATK' : 'ATK')
  );
}
function skillEditor(a) {
  const { s, c, effects } = a;
  const vars = effects
    .map((e) => {
      const params = Object.keys(propNames).filter((k) => e[k] != null);
      if (!params.length) return '';
      return `<div class="override"><b>${desc(e, c)}</b><small>${{ start: 'Before Hit', first: 'After First Hit', end: 'After Action', react: 'On Attacked', gain: 'On Chain', each: 'After Hit' }[e.when]} · ${{ enemy: 'цель', team: 'отряд', next: 'следующий союзник', self: 'на себя' }[e.to]}</small><div class="grid">${params.map((k) => field('edit.' + e.index + '.' + k, propNames[k], e[k], k === 'hits' ? 1 : 0, k === 'hits' ? 60 : 100000, k === 'hits' || e.key === 'chain' ? '' : '%')).join('')}</div></div>`;
    })
    .join('');
  const pot = c.potential.map((p, i) => tick('pot.' + i, p.label, s.pots[i])).join('');
  const descriptions = skillLines(a, c).join('  ·  ');
  return `<div class="skill"><div class="section"><b>${icon('magic', 18)}${esc(c.skill)}</b><span class="sp">${icon('bolt', 14)}${a.sp} SP &nbsp; ${icon('clock', 14)}${a.cd} CD</span></div>
    <div class="note">${descriptions || 'Нет эффектов, влияющих на DMG'}</div></div>
    ${c.effects.some((e) => e.summoned) ? '<div class="checks">' + tick('s.summon', 'Использовать Summon в этом ходу', s.summon) + '</div>' : ''}
    <p class="warn" id="manualNote" ${Object.keys(s.changes).length ? '' : 'hidden'}>Заданы ручные коэффициенты. Они сохраняются при смене уровня.</p>
    ${a.warnings.map((x) => '<p class="warn">' + esc(x) + '</p>').join('')}
    ${pot ? '<div class="sub">Skill Potential</div><div class="checks">' + pot + '</div>' : ''}
    ${c.burst.length ? '<div class="sub">Burst</div>' + group('burst', grades(c.burst.length + 1), s.burst) + '<div class="note">' + c.burst.map((u, i) => '<div class="' + (i < s.burst ? 'gold' : '') + '">+' + (i + 1) + ' · ' + esc(u.label) + '</div>').join('') + '</div>' : ''}
    ${vars ? fold('Коэффициенты Skill', vars + btn('clearEdit', 'Вернуть табличные значения', 'outline'), 'coeff') : ''}`;
}
function heroEditor() {
  const a = editActor(),
    s = a?.s,
    c = a?.c;
  if (!s) return btn('add:' + st.pick, 'Выбрать персонажа', 'primary');
  const stats = [
    ['power', c.magic ? 'MATK' : 'ATK', 0, 1000000, '', c.magic ? 'magic' : 'sword'],
    ['cr', 'Crit Rate', 0, 1000, '%', 'target', 0.1],
    ['cd', 'Crit DMG', 0, 5000, '%', 'blades', 0.1],
    ['hp', 'HP', 1, 1e8, '', 'hp'],
    ['prop', 'Property DMG', 0, 2000, '%', 'light', 0.1],
    ['amp', 'Augmentation', -100, 10000, '%', 'stats', 0.1],
  ];
  const extras = [
    ['guard', 'Energy Guard', 0, 1e8, ''],
    ['pierce', 'Penetration'],
    ['bonusChain', 'Extra Chain / Hit', 0, 50, ''],
    ...(st.formation.enabled ? [] : [['coverage', 'Целей (0 = все)', 0, MAX_TARGETS, '']]),
    ['stacks', 'Initial Stacks', 0, 999, ''],
    ['buffs', 'Other Buffs', 0, 999, ''],
    ['initialDots', 'Incoming DoT', 0, 99, ''],
    ['taken', 'Hits Taken', 0, 40, ''],
    ['received', 'DMG Taken / Hit', 0, 1e8, ''],
    ...(a.resource.some((r) => r.kind === 'rampage') ? [] : [['extraSP', 'Доп. расход SP', 0, 99, '']]),
    ['marks', 'Marked Targets', 0, 99, ''],
    ['weak', 'Weakened Targets', 0, 99, ''],
    ['clean', 'Removed Debuffs', 0, 99, ''],
  ];
  return `<div class="selectors">
    <div><div class="label">Персонаж</div>${btn('choose', portrait(c) + '<span>' + esc(c.hero) + '</span>' + icon('down', 16), 'picker ' + c.element)}</div>
    <div><div class="label">Costume</div>${btn('costumes', '<span>' + esc(c.name) + '</span>' + icon('down', 16), 'picker')}</div></div>
    <div class="row end">${btn('pickAll', icon('search', 15) + 'Выбрать из всех костюмов', 'link')}</div>
    <div class="levels"><div><div class="label">Costume Level</div>${group('lvl', grades(6), s.lvl)}</div>
    <div class="profileDefault">${st.team[st.pick].id === s.id && st.team[st.pick].mode === 'skill' ? '<span class="gold">Основной · Auto</span>' : btn('makeDefault', 'Сделать основным', 'outline')}</div></div>
    <hr>${head('stats', 'Характеристики', btn('base', icon('reset', 14) + 'Базовые', 'link', 'Взять базовые параметры максимального уровня без экипировки'))}
    <div class="grid stats">${fields('s', s, stats)}</div>
    <p class="note">Введите значения с экипировкой до Buff и до конвертации Crit Rate в Crit DMG. Каждые 1% сверх 100% дают +6% Crit DMG.${st.plan.turns > 1 ? ' Параметры этого Costume общие для всех ходов.' : ''}</p>
    ${s.mode === 'skill' ? skillEditor(a) : ''}
    ${fold('Условия Skill и дополнительные параметры', '<div class="grid">' + fields('s', s, extras) + '</div><p class="note">Укажите дополнительные Stacks и эффекты, которые не учитываются автоматически.</p>', 'extra')}
    ${a.effects.some((e) => e.to === 'team') ? fold('Кого затрагивают Buff и Aura', '<div class="checks">' + st.team.map((x, i) => (x ? tick('ally.' + i, db[x.id].hero, !s.exclude.includes(db[x.id].hero)) : '')).join('') + '</div>', 'aura') : ''}
    <div class="row end">${!builtin[c.id] ? btn('changeCustom', icon('edit') + 'Изменить костюм', 'ghost') : ''}${btn('remove', icon('trash', 15) + 'Убрать из отряда', 'ghost')}</div>`;
}
function enemyEditor() {
  const b = st.enemy;
  return (
    head(
      'target',
      'Параметры противника',
      btn(
        'tab:board',
        st.formation.enabled ? 'Поле · ' + battle.cells.length + ' Parts' : 'Настроить поле',
        'link',
      ),
    ) +
    `<div class="selectors"><div><div class="label">Property</div>${select('enemy.element', ELEMENTS, b.element, 'Enemy Property')}</div><div><div class="label">Attack Type</div>${select('enemy.magic', { false: 'Physical', true: 'Magic' }, b.magic, 'Attack Type')}</div></div>
  <div class="grid">${fields('enemy', b, [
    ['hp', 'Max HP', 1, 1e12, ''],
    ['def', 'DEF', 0, 500],
    ['mres', 'Magic Resistance', 0, 500],
    ['chain', 'Initial Chain', 0, 9999, ''],
    ...(st.formation.enabled
      ? []
      : [
          ['targets', 'Число целей', 1, MAX_TARGETS, ''],
          ['weak', 'Weak Point DMG'],
        ]),
    ['barrier', 'Barrier', 0, 100],
    ['guard', 'Energy Guard', 0, 1e10, ''],
    ['power', 'Enemy ATK / MATK', 0, 1e7, ''],
    ['powerBuff', 'Enemy ATK / MATK Buff', 0, 10000],
    ['crRes', 'Crit Rate Resistance', 0, 100],
    ['cdRes', 'Crit DMG Reduction'],
    ['evade', 'Evasion', 0, 100],
    ['bleed', 'Bleed Stacks', 0, 99, ''],
    ['debuffs', 'Other Debuffs', 0, 999, ''],
  ])}</div>
  <div class="checks">${st.formation.enabled ? '' : tick('enemy.main', 'Первая цель — Main Target', b.main)}${tick('enemy.dot', 'Есть другой DoT', b.dot)}${tick('enemy.focus', 'Concentrated Fire / Taunt', b.focus)}${st.formation.enabled ? '' : tick('enemy.collision', 'Knockback во вторую цель', b.collision)}</div>
  <p class="note">Evasion меняет средний DMG без изменения Chain.</p>`
  );
}
function modsEditor() {
  return (
    head('sliders', 'Внешние эффекты') +
    '<p class="note">Buff отряда уже учтены. Каждая положительная прибавка в этом разделе считается отдельным Buff или Debuff. Final DMG и правила расчёта на счётчики не влияют.</p><div class="grid">' +
    fields('mods', st.mods, [
      ['atk', 'ATK', -100],
      ['matk', 'MATK', -100],
      ['prop', 'Property DMG', -100],
      ['cr', 'Crit Rate', -100],
      ['cd', 'Crit DMG', -1000],
      ['amp', 'Augmentation', -100],
      ['vuln', 'Vulnerability'],
      ['phys', 'Physical Vulnerability'],
      ['mag', 'Magic Vulnerability'],
      ['dot', 'DoT Vulnerability'],
      ['downDEF', 'DEF Reduction'],
      ['downMDEF', 'Magic RES Reduction'],
      ['final', 'Final DMG', -100],
    ]) +
    '</div><hr>' +
    head('chain', 'Правила расчёта') +
    '<div class="grid">' +
    fields('mods', st.mods, [
      ['step', 'Chain DMG'],
      ['chain', 'Extra Chain / Hit', 0, 20, ''],
      ...(st.plan.turns > 1 ? [] : [['ticks', 'DoT Ticks', 0, 20, '']]),
      ['disadvantage', 'Property Penalty', 0, 100],
      ['hpCap', 'HP Cap', 1, 1e12, ''],
      ['atkCap', 'ATK Cap', 1, 1e10, ''],
      ['sp', 'Start SP', 0, MAX_SP, ''],
    ]) +
    '</div><p class="note">DoT Ticks задаются вручную для одного хода. В серии DoT действует до окончания Duration.</p>'
  );
}
function drawEditor() {
  const opened = Array.from(document.querySelectorAll('#editor details[open]'), (e) => e.id);
  $('editor').innerHTML =
    tab === 'hero'
      ? '<div class="body">' + heroEditor() + '</div>'
      : '<div class="tabs">' +
        [
          ['plan', 'clock', 'Ходы'],
          ['board', 'layers', 'Поле'],
          ['enemy', 'target', 'Противник'],
          ['mods', 'sliders', 'Эффекты'],
        ]
          .map(([k, ic, t]) => btn('tab:' + k, icon(ic) + t, tab === k ? 'active' : ''))
          .join('') +
        '</div><div class="body">' +
        { hero: heroEditor, enemy: enemyEditor, mods: modsEditor, board: boardEditor, plan: timeline }[
          tab
        ]() +
        '</div>';
  markTerms($('editor'));
  for (const button of $('editor').querySelectorAll('.group button, .tabs button')) {
    button.setAttribute('aria-pressed', String(button.matches('.active, .on')));
  }
  for (const id of opened) if ($(id)) $(id).open = true;
}
// The panels are re-rendered after a choice. Preserve keyboard focus on the same
// control without scrolling the page or stealing focus from a dialog.
function rememberFocus(root) {
  const old = document.activeElement;
  if (!old || !root.contains(old)) return () => {};
  const key = ['data-key', 'data-preview', 'data-a'].find((name) => old.hasAttribute(name));
  if (!key) return () => {};
  const host = old.closest('[id]')?.id;
  const selector = `[${key}="${CSS.escape(old.getAttribute(key))}"]`;
  return () => {
    if (!old.isConnected) ($(host) || root).querySelector(selector)?.focus({ preventScroll: true });
  };
}
function drawResult() {
  if (tab === 'hero') {
    $('result').innerHTML = profileList();
    markTerms($('result'));
    return;
  }
  const restoreFocus = rememberFocus($('result'));
  const animateBars = !modal.open && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const bars = () => $('result').querySelectorAll('button .track > div');
  const prev = new Map();
  if (animateBars) for (const bar of bars()) prev.set(bar.closest('button').dataset.a, bar.style.width);
  const r = battle,
    b = st.enemy;
  const members = r.party.filter(
    (a) => a && r.turns.some((t) => t.party[a.i].s.mode !== 'off' || t.party[a.i].rows.length),
  );
  const multi = r.turns.length > 1;
  const chainMax = Math.max(...r.turns.flatMap((t) => t.chains));
  if (view !== 'team' && !members.some((a) => a.i === +view)) view = 'team';
  const p = resultFor(r);
  const options = { team: 'Весь отряд' };
  for (const a of members) options['p' + a.i] = a.c.hero;
  const stats = [
    ['min', 'Без Crit'],
    ['max', '100% Crit'],
  ];
  const sorted = members.slice().sort((a, b) => b.avg - a.avg);
  const lines = sorted
    .map((a) => {
      const share = r.avg ? (100 * a.avg) / r.avg : 0;
      return btn(
        'inspect:' + a.i,
        portrait(r.turns[selectedTurn].party[a.i].c) +
          `<div><div class="split"><b>${esc(a.c.hero)}</b>${a.rows.length ? '<strong>' + num(a.avg) + '</strong><span>' + pct(share) + '</span>' : '<small>Support</small>'}</div><div class="track"><div style="width:${share}%"></div></div></div>`,
        'contrib ' + a.c.element + (String(a.i) === view ? ' selected' : ''),
        (String(a.i) === view ? 'Показать весь отряд' : 'Показать DMG · ' + a.c.hero) +
          ' · ' +
          num(a.avg) +
          ' · ' +
          pct(share),
      );
    })
    .join('');
  const summary = `<div class="total panel">${sigil()}
    <div class="section"><h3>${icon('blades', 20)}${multi ? 'Итоговый DMG' : 'Средний DMG'}</h3>${select('view', options, view === 'team' ? 'team' : 'p' + view, 'DMG персонажа или отряда')}</div>
    ${multi ? '<small class="totalScope">За ' + turnCountLabel(r.turns.length) + ' с учётом Crit Rate</small>' : ''}
    <div class="damage" style="--digits:${num(p.avg).length}">${num(p.avg)}</div>
    <div class="bounds">${stats.map(([k, t]) => `<div><small>${t}</small><b>${num(p[k])}</b></div>`).join('')}</div>
    <div class="metrics"><span>${icon('sword', 16)}${p.rows.filter((x) => x.label.startsWith('Hit ')).length} Hits</span><span>${icon('chain', 16)}${multi || st.formation.enabled ? 'Max ' : ''}Chain ${chainMax}</span><span class="${r.shortfall > 0 ? 'warn' : ''}">${icon('bolt', 16)}${r.remaining + ' / ' + MAX_SP + ' SP'}</span></div></div>`;
  $('result').innerHTML =
    summary +
    turnReport() +
    `<div class="panel contribution">${head('stats', 'Вклад в DMG', mini('log', 'list', 'Журнал ударов'))}${lines || '<p class="note">Нет активных персонажей</p>'}
    ${btn('log', 'Разбор по ударам' + (view === 'team' ? '' : ' · ' + esc(p.c.hero)) + icon('right', 16), 'outline wide')}</div>
    <div class="panel info">${head('target', 'Противник', mini('tab:enemy', 'edit', 'Настроить противника'))}
      <div class="split"><span class="tag ${b.element}">${icon(b.element)}${ELEMENTS[b.element]} × ${r.cells.length}</span><small>DEF ${b.def}% · M.RES ${b.mres}%</small></div>
      <p class="note">${st.formation.enabled ? 'Boss HP + Energy Guard' : 'HP + Energy Guard первой цели'} ≈ ${num(st.formation.enabled ? r.bossHP : r.health[0])}</p>
      ${r.shortfall > 0 ? '<p class="warn">Не хватает ' + r.shortfall + ' SP с учётом восстановления.</p>' : ''}
      ${r.warnings.map((x) => '<p class="warn">' + esc(x) + '</p>').join('')}</div>`;
  markTerms($('result'));
  $('result').querySelector('.roundLine.current')?.setAttribute('aria-current', 'step');
  if (prev.size)
    for (const bar of bars()) {
      const from = prev.get(bar.closest('button').dataset.a);
      if (from && from !== bar.style.width)
        bar.animate?.([{ width: from }, { width: bar.style.width }], {
          id: 'damage-share',
          duration: 230,
          easing: 'ease-out',
        });
    }
  restoreFocus();
}
let battleInput, battleCatalog;
function calculate() {
  // Tab changes, hero selection and browsing existing turns do not change a fight.
  const { pick, ...inputs } = st;
  const key = JSON.stringify(inputs);
  if (key === battleInput && db === battleCatalog) return;
  battle = runBattle(st, db);
  battleInput = key;
  battleCatalog = db;
}
function render() {
  const restoreFocus = rememberFocus(document.querySelector('main'));
  if ($('toast').querySelector('button')) dismissMessage();
  document.body.classList.remove('libraryOpen', 'compactLibrary', 'tinyLibrary');
  $('library').hidden = true;
  $('library').replaceChildren();
  document.querySelector('main').hidden = false;
  selectedTurn = clamp(selectedTurn, 0, st.plan.turns - 1);
  calculate();
  drawTeam();
  drawEditor();
  drawResult();
  restoreFocus();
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
  hideTerm();
  if ($('toast').querySelector('button')) dismissMessage();
  document.body.append($('toast'));
  delete modal.dataset.slot;
  modal.className = wide ? 'big' : '';
  modal.innerHTML = `<div class="dialogHead"><h2 id="modalTitle">${esc(title)}</h2>${mini('close', 'x', 'Закрыть')}</div><div class="dialogBody">${html}</div>`;
  markTerms(modal);
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
function turnCountLabel(n) {
  return n + (n === 1 ? ' ход' : n < 5 ? ' хода' : ' ходов');
}

function hitDetails(h) {
  const constant = h.type === 'constant';
  const scale = h.scaling;
  const explanation = [];
  if (scale) {
    const { label, count, base, coef, per, reduce, threshold, statuses } = scale;
    const formula =
      threshold != null
        ? count + (count >= threshold ? ' ≥ ' : ' < ') + threshold + ' → ' + coef + '%'
        : count === 0 && base === 0 && coef > 0
          ? '0 → ' + coef + '%'
          : base + '% ' + (reduce ? '−' : '+') + ' ' + count + ' × ' + per + '% = ' + coef + '%';
    explanation.push([label + ' × ' + count, formula]);
    if (statuses.length) explanation.push(['В счётчике', statuses.join(' / ')]);
  }
  if (h.overflow > 0)
    explanation.push([
      'Crit Rate сверх 100%',
      pct(h.rawCrit - 100) + ' × 6 → +' + pct(h.overflow) + ' Crit DMG',
    ]);
  if (h.fromEnemy)
    explanation.push([h.fromEnemy + ' цели', h.power ? num(h.power) : '0 · минимальный DoT равен 1']);
  if (h.enemyPowerBuff) explanation.push(['Enemy ATK / MATK Buff', pct(h.enemyPowerBuff)]);
  if (h.targetBarrier !== h.barrier)
    explanation.push(['Barrier цели', pct(h.targetBarrier) + ' · игнорируется']);
  const base = constant
    ? num(h.base)
    : num(h.power) +
      ' × ' +
      h.coef +
      '%' +
      (h.guardCoef ? ' + ' + num(h.guardPower) + ' × ' + h.guardCoef + '% Energy Guard' : '') +
      ' → ' +
      num(h.base);
  const fields = [
    ['Действие', h.costume],
    ['Тип', TYPES[h.type]],
    ...explanation,
    ['База', base],
    ...(constant
      ? []
      : [
          ['DEF или M.RES / Barrier', pct(h.res) + ' / ' + pct(h.barrier)],
          ['Augmentation / Vulnerability', pct(h.amp) + ' / ' + pct(h.vuln)],
          ['Property', pct(h.elem)],
          ['Chain', h.chain + ' × ' + pct(h.step)],
          ['Weak Point / Final DMG', pct(h.weakPoint) + ' / ' + pct(st.mods.final)],
          ['Crit Rate / Crit DMG', pct(h.crit) + ' / ' + pct(h.cd)],
        ]),
    ['Попадание', pct(h.hitChance * 100)],
    ['Normal / Crit', num(h.min) + ' / ' + num(h.max)],
    ['Эффекты отряда', h.sources.join('  /  ') || '—'],
  ];
  return `<div class="inner"><div class="kv">${fields
    .map(([n, v]) => '<span>' + n + '</span><b>' + esc(v) + '</b>')
    .join(
      '',
    )}</div><div class="hitEquation">Средний DMG ≈ (${num(h.min)} + (${num(h.max)} − ${num(h.min)}) × ${pct(h.crit)}) × ${pct(h.hitChance * 100)} ≈ ${num(h.avg)}</div></div>`;
}
function log(turn = selectedTurn, page = 0, scope = view) {
  logScope = scope;
  const part = battle.turns[turn],
    result = resultFor(part, scope),
    all = result.rows;
  const rows = all.slice(page * 100, page * 100 + 100);
  openDialog(
    'Разбор по ударам',
    `${
      battle.turns.length > 1
        ? group(
            'turnLog',
            battle.turns.map((t) => t.round + 1),
            turn,
          )
        : ''
    }
    <p class="note logScope">Ход ${turn + 1} · ${scope === 'team' ? 'Весь отряд' : esc(result.c.hero)} · ${num(result.avg)} DMG</p>
    ${all.length > 100 ? '<div class="row">' + (page ? btn('logPage:' + turn + '-' + (page - 1), 'Назад', 'link') : '') + ' ' + (1 + page * 100) + '–' + (page * 100 + rows.length) + ' / ' + all.length + (page * 100 + rows.length < all.length ? btn('logPage:' + turn + '-' + (page + 1), 'Вперёд', 'link') : '') + '</div>' : ''}
    <p class="note">Нажмите на удар, чтобы проверить множители. Chain указана до удара. DMG без ограничения текущим HP.</p>
    <div class="journal">${
      rows
        .map(
          (h) =>
            `<details><summary><span>${esc(h.hero)} · ${h.label} <small>${st.formation.enabled ? cellName(h.cell, st.formation.guild ? 5 : 4) : 'Цель ' + (h.target + 1)} · Turn ${h.phase + 1} · Chain ${h.chain}</small></span><b>${num(h.avg)}</b>${icon('down', 15)}</summary></details>`,
        )
        .join('') || '<p>На этом ходу нет ударов. Действия отряда перечислены ниже.</p>'
    }</div>
    <h3>Действия отряда</h3>
    <p>Начало · ${part.start} SP &nbsp; Расход · ${part.sp} &nbsp; Возврат · ${part.restored} &nbsp; Остаток · ${part.remaining}</p>${part.order
      .map((i) => part.party[i])
      .map((a) =>
        a
          ? '<p><b>' +
            esc(a.c.hero) +
            '</b> · ' +
            (a.s.mode === 'off'
              ? 'Пропуск'
              : (a.s.mode === 'basic' ? 'Basic Attack' : esc(a.c.name)) +
                ' · ' +
                a.available +
                ' → ' +
                (a.available - a.cost + a.gain) +
                ' SP (−' +
                a.cost +
                ' / +' +
                a.gain +
                ')') +
            ' · ' +
            (a.rampage != null
              ? rampageDetail(a)
              : esc(skillLines(a, a.c).join(' · ') || 'Без влияния на DMG')) +
            (a.reactiveGain ? ' · +' + a.reactiveGain + ' SP после действий отряда' : '') +
            (a.absorbed != null ? ' · Removed Debuffs × ' + a.absorbed : '') +
            '</p>'
          : '',
      )
      .join('')}`,
    true,
  );
  // Only build the formula and glossary for rows that the reader opens.
  modal.querySelectorAll('.journal details').forEach((el, i) => {
    el.addEventListener('toggle', () => {
      if (!el.open || el.querySelector('.inner')) return;
      el.insertAdjacentHTML('beforeend', hitDetails(rows[i]));
      markTerms(el.lastElementChild);
    });
  });
}
// The catalog describes possible skill effects, independently of the current turn's SP and cooldowns.
function catalogFacts(c) {
  const s = newSlot(c);
  s.burst = c.burst.length;
  const { effects, resource, sp } = resolve(c, s);
  const hits = sum(effects, (e) => (e.key === 'hit' ? e.hits : 0));
  const tags = new Set(c.traits || []);
  const team = effects.filter((e) => ['team', 'next'].includes(e.to));
  for (const e of effects) {
    if (e.to === 'enemy' || team.includes(e)) tags.add(e.key);
    if (e.type) tags.add(e.type);
    if (e.alternateType) tags.add(e.alternateType);
    if (e.dot) tags.add(e.dot);
    if (e.summoned) tags.add('summon');
  }
  if (effects.some((e) => e.key === 'guard')) tags.add('guard');
  if (tags.has('dispel')) tags.add('dispelGuard');
  if (tags.has('teamBarrier')) tags.add('barrier');
  if (resource.some((r) => ['gain', 'hits', 'end', 'taken', 'discount'].includes(r.kind))) tags.add('sp');
  if (resource.some((r) => r.kind === 'rampage')) tags.add('rampage');
  if (resource.some((r) => r.kind.startsWith('cd'))) tags.add('cooldown');
  if (effects.some((e) => ['hit', 'counter', 'dot', 'mark', 'collision'].includes(e.key))) tags.add('damage');
  if (team.length || ['teamBarrier', 'heal', 'revive', 'sp'].some((k) => tags.has(k))) tags.add('support');
  if (
    effects.some((e) => e.to === 'enemy' && !['hit', 'dot', 'collision', 'counter', 'mark'].includes(e.key))
  )
    tags.add('debuff');
  if (['evasion', 'taunt', 'barrier', 'guard', 'selfHeal'].some((k) => tags.has(k))) tags.add('defense');
  return {
    c,
    tags,
    hits,
    sp,
    area: rangePattern(c, s).length,
    attack: c.magic ? 'magic' : 'physical',
  };
}
function catalogFilters() {
  const item = (id, label, opts) =>
    `<label class="catalogFilter">${label}<select id="${id}Filter" aria-label="${label}">${option({ '': 'All', ...opts }, '')}</select></label>`;
  return `<div id="pickerFilters" hidden>
    <div class="filterGrid">
      ${item('attack', 'Attack Type', { physical: 'Physical', magic: 'Magic' })}
      ${item('role', 'Роль', { damage: 'DPS', support: 'Support', debuff: 'Debuff', defense: 'Defense', heal: 'Heal', summon: 'Summon', counter: 'Counter', dot: 'DoT' })}
      ${item('effect', 'Эффект', { atk: 'ATK Buff', matk: 'MATK Buff', cr: 'Crit Rate Buff', cd: 'Crit DMG Buff', prop: 'Property DMG Buff', amp: 'Augmentation Buff', chain: 'Chain Reinforcement', step: 'Chain DMG', retention: 'Chain Retention', vuln: 'Vulnerability', downDEF: 'DEF Reduction', downMDEF: 'Magic Resistance Reduction', downATK: 'ATK Reduction', downMATK: 'MATK Reduction', sp: 'SP Recovery / Discount', cooldown: 'Cooldown Reduction', rampage: 'Rampage', dispelGuard: 'Remove Energy Guard', focus: 'Concentrated Fire', collision: 'Knockback', dispel: 'Remove Barrier', guard: 'Energy Guard', barrier: 'Barrier', taunt: 'Taunt', evasion: 'Evasion', heal: 'Heal', revive: 'Revive', bleed: 'Bleed', burn: 'Burn', poison: 'Poison' })}
      ${item('rarity', 'Rarity', { 5: '5 ★', 4: '4 ★', 3: '3 ★' })}
      ${item('type', 'DMG Type', { normal: 'Normal DMG', fixed: 'Fixed DMG', pure: 'Pure DMG', hp: 'Enemy Max HP', hpShield: 'Max HP + Energy Guard', constant: 'Constant DMG' })}
      ${item('target', 'Target', { front: 'Front', skip: 'Skip' })}
      ${item('area', 'Range', { 1: 'Single', 2: '2+ Parts', 5: '5+ Parts', 9: '9+ Parts', 13: '13+ Parts' })}
      ${item('hits', 'Hits', { 1: '1 Hit', 2: '2+ Hits', 3: '3+ Hits', 5: '5+ Hits', 8: '8+ Hits' })}
      ${item('sp', 'SP', { 1: '≤ 1 SP', 2: '≤ 2 SP', 3: '≤ 3 SP', 4: '≤ 4 SP' })}
    </div>
    <div class="filterFoot"><small>+5 · Skill Potential и Burst включены. Buff для союзников.</small>
    <button type="button" class="link" id="clearFilters">${icon('reset', 14)}Сбросить</button></div></div>`;
}
function libraryEntry(id) {
  const c = db[id],
    sample = newSlot(c);
  sample.burst = c.burst.length;
  openDialog(c.hero + ' · ' + c.name, '<div id="record"></div>', true);
  function draw() {
    const restoreFocus = rememberFocus($('record'));
    const skill = resolve(c, sample),
      code = rangeCode(c, sample),
      shape = rangePattern(c, sample);
    const r = Math.max(1, ...shape.flat().map(Math.abs)),
      w = r * 2 + 1;
    const cells = new Set(shape.map(([x, y]) => (y + r) * w + x + r));
    const diagram = range(w * w)
      .map(
        (k) =>
          '<i class="' + (k === Math.floor((w * w) / 2) ? 'origin' : cells.has(k) ? 'hit' : '') + '"></i>',
      )
      .join('');
    const sourceOpen = $('skillSource')?.open;
    const reference = c.skillText?.replace(/{(\w+)}/g, (_, key) => skill.values[key]);
    const lines = skillLines(skill, c)
      .map((line) => '<li>' + esc(line) + '</li>')
      .join('');
    const upgrades = c.potential
      .map(
        (u, i) =>
          '<label class="tick"><input type="checkbox" data-preview="' +
          i +
          '" ' +
          (sample.pots[i] ? 'checked' : '') +
          '><span>' +
          esc(u.label) +
          '</span></label>',
      )
      .join('');
    $('record').innerHTML = `<div class="recordHead ${c.element}">${portrait(c)}<div><h3>${esc(c.skill)}</h3>
      <small>${c.stars ? c.stars + '★ · ' : ''}${ELEMENTS[c.element]} · ${c.magic ? 'Magic' : 'Physical'} · ${c.target === 'skip' ? 'Skip' : 'Front'}</small>
      <div class="gold">${skill.sp} SP · ${skill.cd} Cooldown · Range ${code === 'all' ? 'All' : shape.length}</div></div>
      <div class="shape" style="--size:${w}" role="img" aria-label="Range · ${code === 'all' ? 'All' : shape.length}">${diagram}</div></div>
      <div class="sub">Costume Level</div>${group('previewLevel', grades(6), sample.lvl)}
      ${reference ? '<div class="sub">Учитывается в расчёте</div>' : ''}
      <ul class="recordEffects">${lines || '<li>Нет эффектов, влияющих на DMG в калькуляторе.</li>'}</ul>
      ${reference ? fold('Описание Skill · BD2DB', '<p lang="en">' + esc(reference) + '</p><p class="note">Базовое описание с выбранными значениями. Дополнительные эффекты Burst перечислены отдельно. Действия противника, Heal и Revive не моделируются.</p>', 'skillSource') : ''}
      ${upgrades ? '<div class="sub">Skill Potential</div><div class="checks">' + upgrades + '</div>' : ''}
      ${c.burst.length ? '<div class="sub">Burst</div>' + group('previewBurst', grades(c.burst.length + 1), sample.burst) + c.burst.map((u, i) => '<div class="note ' + (i < sample.burst ? 'gold' : '') + '">+' + (i + 1) + ' · ' + esc(u.label) + '</div>').join('') : ''}
      <hr><div class="sub">Базовые характеристики</div>
      <div>${c.magic ? 'MATK' : 'ATK'} ${num(c.base.power)} · HP ${num(c.base.hp)} · Crit Rate ${c.base.cr}% · Crit DMG ${c.base.cd}%</div>
      <p class="note">Предпросмотр не меняет настройки отряда.</p>`;
    if (sourceOpen && $('skillSource')) $('skillSource').open = true;
    markTerms($('record'));
    restoreFocus();
  }
  $('record').onclick = (e) => {
    const button = e.target.closest('button[data-a]');
    if (!button) return;
    e.stopPropagation();
    const [key, value] = button.dataset.a.split(':');
    sample[key === 'previewLevel' ? 'lvl' : 'burst'] = Number(value);
    draw();
  };
  $('record').onchange = (e) => {
    sample.pots[e.target.dataset.preview] = e.target.checked;
    draw();
  };
  draw();
}
function picker(mode = 'all', slot = st.pick) {
  const c = st.team[slot] ? costume() : null,
    same = mode === 'same',
    heroes = mode === 'hero';
  const library = mode === 'library';
  const search = `<div class="find"><span class="input">${icon('search')}<input id="query" placeholder="Поиск по имени или костюму" aria-label="Поиск по имени, Costume или Skill" autocomplete="off" spellcheck="false"><button type="button" id="queryClear" aria-label="Очистить поиск" hidden>${icon('x', 15)}</button></span><select id="elFilter" aria-label="Property">${option({ '': 'Property', ...ELEMENTS }, '')}</select>
    <button id="filterToggle" aria-controls="pickerFilters" type="button" aria-expanded="false" aria-label="Фильтры">${icon('sliders', 17)}<span>Фильтры</span><b hidden></b></button></div>
    ${catalogFilters()}
    <div class="section"><small id="count" role="status"></small>${library ? '<small>+5 · Skill Potential · Burst</small>' : btn('custom', icon('plus', 15) + 'Новый костюм', 'link')}</div><div id="choices"></div>`;
  if (library) {
    document.body.append($('toast'));
    modal.replaceChildren();
    document.querySelector('main').hidden = true;
    activateNav('catalog');
    $('library').hidden = false;
    document.body.classList.add('libraryOpen');
    $('library').innerHTML =
      '<div class="title"><h1>База костюмов</h1>' +
      btn('backLibrary', icon('left', 16) + 'Назад', 'outline') +
      '</div><div class="panel searchDialog">' +
      search +
      '</div>';
    fitSearch();
    window.scrollTo(0, 0);
  } else {
    openDialog(
      same ? 'Костюмы · ' + c.hero : heroes ? 'Выберите персонажа' : 'Каталог костюмов',
      search,
      true,
    );
    modal.classList.add('searchDialog');
    modal.dataset.slot = slot;
    fitSearch();
  }
  const normalize = (s) =>
    s
      .normalize('NFKD')
      .toLowerCase()
      .replace(/\p{M}/gu, '')
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim();
  const entries = Object.values(db)
    .filter((cst) => !same || cst.hero === c.hero)
    .sort((a, b) => a.hero.localeCompare(b.hero))
    .map((x) => ({
      ...catalogFacts(x),
      search: normalize([x.hero, x.name, x.skill, x.hero === 'Rafina' ? 'Рафина' : ''].join(' ')),
    }));
  const controls = [...(library ? $('library') : modal).querySelectorAll('#elFilter,#pickerFilters select')];
  const toggle = $('filterToggle'),
    filters = $('pickerFilters'),
    results = $('choices'),
    query = $('query'),
    clear = $('queryClear');
  toggle.onclick = () => {
    filters.hidden = !filters.hidden;
    toggle.setAttribute('aria-expanded', String(!filters.hidden));
    results.classList.toggle('showStats', !filters.hidden || controls.some((el) => el.value));
  };
  $('clearFilters').onclick = () => {
    controls.forEach((select) => (select.value = ''));
    list();
  };
  function card(entry) {
    // Keep portrait nodes for the lifetime of this picker. Re-parsing every
    // embedded image on each keystroke is the most expensive part of search.
    if (entry.node) return entry.node;
    const { c: x, sp, hits, attack } = entry;
    const used = !library && st.team.some((s, i) => s && i !== slot && db[s.id].hero === x.hero);
    const stars = x.stars ? x.stars + '★' : '';
    const stats =
      (!library && stars ? stars + ' · ' : '') +
      FILTERS[attack] +
      ' · ' +
      sp +
      ' SP' +
      (hits ? ' · ' + hits + (hits === 1 ? ' Hit' : ' Hits') : '');
    const node = document.createElement('button');
    node.type = 'button';
    node.className = 'choice ' + x.element + (!library && x.id === c?.id ? ' selected' : '');
    node.dataset.a = (library ? 'record:' : 'equip:') + x.id;
    node.innerHTML =
      portrait(x) +
      `<span><b>${esc(x.hero)}${library && stars ? ' <em>' + stars + '</em>' : ''}</b><small>${esc(x.name)}</small><small class="filterStats">${stats}</small>${used ? '<small class="gold">Уже в отряде</small>' : ''}</span>${icon(x.element)}`;
    entry.node = node;
    return node;
  }
  function list() {
    results.scrollTop = 0;
    const words = normalize(query.value).split(' ');
    clear.hidden = !query.value;
    const settings = Object.fromEntries(controls.map((el) => [el.id.replace('Filter', ''), el.value]));
    const count = controls.filter((el) => el.value).length;
    const badge = toggle.querySelector('b');
    badge.hidden = !count;
    badge.textContent = String(count);
    results.classList.toggle('showStats', !filters.hidden || count > 0);
    const matchesCount = (n, v) => !v || (v === '1' ? n === 1 : n >= Number(v));
    const all = entries.filter(
      ({ c, tags, attack, sp, area, hits, search }) =>
        (!settings.el || c.element === settings.el) &&
        (!settings.attack || attack === settings.attack) &&
        (!settings.rarity || c.stars === +settings.rarity) &&
        (!settings.target || (c.target || 'front') === settings.target) &&
        (!settings.sp || sp <= +settings.sp) &&
        matchesCount(area, settings.area) &&
        matchesCount(hits, settings.hits) &&
        [settings.role, settings.effect, settings.type].every((v) => !v || tags.has(v)) &&
        words.every((word) => search.includes(word)),
    );
    const set = new Set();
    const items = all.filter(({ c: i }) => {
      if (heroes && set.has(i.hero)) return false;
      set.add(i.hero);
      return true;
    });
    const countLabel = (n, one, few, many) => n + ' ' + { one, few, many }[plural.select(n)];
    $('count').textContent =
      countLabel(set.size, 'персонаж', 'персонажа', 'персонажей') +
      ' · ' +
      countLabel(all.length, 'костюм', 'костюма', 'костюмов');
    if (items.length) results.replaceChildren(...items.map(card));
    else results.innerHTML = '<p>Ничего не найдено. Измените запрос или сбросьте фильтры.</p>';
  }
  const plural = new Intl.PluralRules('ru');
  clear.onclick = () => {
    query.value = '';
    list();
    query.focus({ preventScroll: true });
  };
  query.oninput = list;
  query.onkeydown = (event) => {
    if (event.isComposing) return;
    if (event.key === 'Escape' && query.value) {
      event.preventDefault();
      clear.click();
    } else if (event.key === 'Enter' && results.childElementCount === 1) {
      event.preventDefault();
      results.querySelector('.choice')?.click();
    }
  };
  controls.forEach((el) => (el.onchange = list));
  list();
  if (matchMedia('(pointer: fine)').matches) query.focus({ preventScroll: true });
}
function reorder() {
  const order = occupiedOrder(frame().order);
  if (order.length < 2) return message('Для изменения порядка нужны хотя бы два героя');
  const actionName = (a) =>
    a.s.mode === 'skill' ? a.c.name : a.s.mode === 'basic' ? 'Basic Attack' : 'Пропуск';
  openDialog(
    'Порядок действий · Ход ' + (selectedTurn + 1),
    '<p class="note">Перетащите строку вверх или вниз. Порядок изменится только на этом ходу.</p>' +
      '<div id="actionOrder" role="group" aria-label="Порядок действий">' +
      order
        .map((slot, i) => {
          const a = battle.turns[selectedTurn].party[slot];
          const title = a ? actionName(a) : '';
          return `<button type="button" class="orderRow" data-slot="${slot}" aria-keyshortcuts="ArrowUp ArrowDown" draggable="false">
          <span class="orderIndex">${i + 1}</span>
          ${a ? portrait(a.c) : '<span class="avatar placeholder"></span>'}
          <span class="orderName"><b>${a ? esc(a.c.hero) : 'Пусто'}</b><small>${esc(title)}</small></span>
          ${icon('grip', 22)}</button>`;
        })
        .join('') +
      '</div>' +
      btn('close', 'Готово', 'primary wide'),
  );
  const list = $('actionOrder');
  const rows = () => Array.from(list.children);
  let drag;
  function commit(row, to) {
    const from = order.indexOf(+row.dataset.slot);
    if (from === to || to < 0 || to >= order.length) return;
    order.splice(to, 0, order.splice(from, 1)[0]);
    // Keep references to vacant slots in the saved frame, never in the draggable list.
    frame().order = [...order, ...frame().order.filter((slot) => !st.team[slot])];
    const neighbor = list.children[to];
    if (to > from) neighbor.after(row);
    else neighbor.before(row);
    // Only redraw the battle behind the dialog. Keep the scroll position and keyboard focus.
    render();
    for (const el of rows()) {
      const a = battle.turns[selectedTurn].party[+el.dataset.slot];
      if (a) el.querySelector('small').textContent = actionName(a);
    }
    row.focus({ preventScroll: true });
    row.scrollIntoView({ block: 'nearest' });
  }
  function preview() {
    const { row, from, height, y, offset } = drag;
    const top = list.getBoundingClientRect().top;
    const dy = clamp(y - top - offset, 0, (order.length - 1) * height);
    const to = Math.round(dy / height);
    drag.to = to;
    row.classList.add('dragging');
    rows().forEach((el, i) => {
      const shift = i > from && i <= to ? -1 : i < from && i >= to ? 1 : 0;
      el.style.transform = 'translateY(' + (el === row ? dy - from * height : shift * height) + 'px)';
      el.firstElementChild.textContent = (el === row ? to : i + shift) + 1;
    });
    // In landscape the list can extend below the bottom edge of the dialog.
    const rect = modal.getBoundingClientRect();
    const head = modal.querySelector('.dialogHead').getBoundingClientRect();
    const delta = y < head.bottom + 22 ? -8 : y > rect.bottom - 22 ? 8 : 0;
    const previous = modal.scrollTop;
    if (delta) modal.scrollTop += delta;
    if (previous !== modal.scrollTop) drag.raf = requestAnimationFrame(preview);
  }
  function finish(save) {
    if (!drag) return;
    const { row, pointer, to, raf } = drag;
    drag = null;
    cancelAnimationFrame(raf);
    if (row.hasPointerCapture(pointer)) row.releasePointerCapture(pointer);
    row.classList.remove('dragging');
    for (const el of rows()) el.style.transform = '';
    if (save) commit(row, to);
    rows().forEach((el, i) => (el.firstElementChild.textContent = i + 1));
  }
  list.onpointerdown = (e) => {
    const row = e.target.closest('.orderRow');
    if (!row || !e.isPrimary || e.button !== 0 || drag) return;
    const from = rows().indexOf(row),
      rect = row.getBoundingClientRect();
    drag = {
      row,
      from,
      to: from,
      pointer: e.pointerId,
      y: e.clientY,
      offset: e.clientY - rect.top,
      height: rect.height,
    };
    row.setPointerCapture(e.pointerId);
  };
  list.onpointermove = (e) => {
    if (e.pointerId !== drag?.pointer) return;
    if (!drag.row.classList.contains('dragging') && Math.abs(e.clientY - drag.y) < 4) return;
    drag.y = e.clientY;
    cancelAnimationFrame(drag.raf);
    preview();
  };
  list.onpointerup = (e) => {
    if (e.pointerId === drag?.pointer) finish(true);
  };
  list.onlostpointercapture = list.onpointercancel = (e) => {
    if (e.pointerId === drag?.pointer) finish(false);
  };
  list.onkeydown = (e) => {
    if (drag || !['ArrowUp', 'ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    const row = e.target.closest('.orderRow');
    commit(row, rows().indexOf(row) + (e.key === 'ArrowUp' ? -1 : 1));
    rows().forEach((el, i) => (el.firstElementChild.textContent = i + 1));
  };
  const controller = new AbortController();
  const options = { signal: controller.signal };
  modal.addEventListener(
    'cancel',
    (e) => {
      if (drag) {
        e.preventDefault();
        finish(false);
      }
    },
    options,
  );
  for (const event of ['blur', 'resize']) window.addEventListener(event, () => finish(false), options);
  modal.addEventListener(
    'close',
    () => {
      finish(false);
      controller.abort();
    },
    { once: true },
  );
}
function equip(id, slot = Number(modal.dataset.slot ?? st.pick)) {
  const c = db[id];
  if (st.team.some((x, i) => x && i !== slot && db[x.id].hero === c.hero)) {
    message('Этот персонаж уже в отряде');
    return;
  }
  const base = st.team[slot];
  if (!base || db[base.id].hero !== c.hero) {
    if (base) st.profiles[base.id] = base;
    resetSlot(slot);
    st.team[slot] = { ...structuredClone(st.profiles[id] || newSlot(c)), mode: 'skill' };
  }
  openSetup(slot, id);
  modal.close();
  render();
}
function openSetup(i, id) {
  if (tab !== 'hero') returnTab = tab;
  st.pick = i;
  profileId = id ?? st.team[i]?.id ?? null;
  tab = 'hero';
  view = 'team';
}
function builds() {
  openDialog(
    'Мои сборки',
    `<div class="row">${btn('save', icon('plus') + 'Сохранить', 'primary')}${btn('export', icon('download', 16) + 'Экспорт', 'ghost')}${btn('import', icon('upload', 16) + 'Импорт', 'ghost')}</div>
    <p class="note">${storageIssue ? 'Автосохранение приостановлено. Изменения доступны только в этой вкладке.' : 'Хранятся в этом браузере.'} Экспорт JSON включает все сборки, текущий расчёт и свои костюмы.</p>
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
  const taken = new Set(saved.map((build) => build.name));
  let number = 1;
  while (taken.has('Сборка ' + number)) number++;
  openDialog(
    'Сохранить сборку',
    `<form id="saveForm"><label class="field">Название<input id="buildName" required maxlength="80" value="Сборка ${number}"></label><p class="note">DMG отряда за ${turnCountLabel(battle.turns.length)} · ${num(battle.avg)}</p><button class="primary wide">Сохранить</button></form>`,
  );
  $('buildName').select();
  $('saveForm').onsubmit = (e) => {
    e.preventDefault();
    const name = $('buildName').value.trim();
    if (!name) {
      $('buildName').focus();
      return message('Введите название сборки');
    }
    saved.unshift({ name, state: structuredClone(st), selectedTurn });
    const success = persist();
    modal.close();
    message(success ? 'Сборка сохранена' : 'Сборка доступна только в этой вкладке. Экспортируйте JSON.');
  };
}
function exportAll(raw = JSON.stringify(payload()), name = 'brown-dust-builds.json') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([raw], { type: 'application/json' }));
  a.download = name;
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
    'Как считается DMG',
    `<h3>Отряд и порядок</h3>
    <p>Откройте «Отряд», чтобы набрать до пяти героев и настроить их Costume. Нажмите × для удаления героя из всех ходов. Редактирование параметров действует на все применения этого Costume. Основной Costume используется в режиме Auto. Кнопка «К бою» возвращает к текущему ходу. В «Ходы» задайте действие каждого героя и откройте «Порядок». Перетащите строку героя вверх или вниз. С клавиатуры используйте ↑ и ↓, когда строка в фокусе.</p>
    <p>Наведите курсор на подчёркнутый термин или коснитесь его, чтобы открыть пояснение.</p>
    <h3>Расстановка и Weak Points</h3>
    <p>В «Поле» включите расчёт по клеткам. Выберите персонажа, затем свободное место или перетащите его. Позиция задаёт ряд атаки и охват Aura. Поле босса читается слева направо. При пустом ряде берётся ближайший занятый, при равенстве — верхний. Front выбирает первую клетку, Skip пропускает её, если есть следующая. В режиме Main Target можно указать клетку вручную. Этот выбор важнее Concentrated Fire и автоматического наведения.</p>
    <p>У каждой части босса свои Chain, Weak Point и Debuff. HP и Energy Guard общие для всего босса. Начальные параметры у частей одинаковы. Range обрезается у краёв. Ручные исключения из Buff учитываются и здесь. Шаблоны задают геометрию, характеристики босса редактируются отдельно.</p>
    <h3>План на 1–10 ходов отряда</h3>
    <p>По умолчанию шаг равен двум игровым фазам. При шаге 2 Buff на 4 Turns охватывает два хода отряда. У каждого Costume отдельный Cooldown. Например, при CD 3 после применения в Turn 1 навык доступен с Turn 5. Недоступные варианты заблокированы в списке. В Auto, при копировании и пересчёте несостоявшийся Skill заменяется на Basic Attack с указанием причины.</p>
    <p>У отряда максимум 20 SP. Начисления сверх лимита сгорают сразу. Возврат SP считается после каждой атаки. В серии отложенное восстановление SP срабатывает в конце каждой игровой фазы в пределах Duration. Перед следующим ходом отряда добавляется SP Recovery.</p>
    <p>Rampage у Olivier · Fallen Wings расходует свободные SP. По умолчанию в расчёт входят возвраты до действия Olivier. На следующие запланированные Skill сохраняется необходимый запас. В разделе «SP и длительность хода» можно выбрать расчёт до действий по BD2DB. Тогда возвраты этого хода не усиливают Rampage.</p>
    <h3>Расчёт DMG</h3>
    <p>Base DMG × Crit × (1 − DEF или Magic Resistance) × (1 − Barrier) × (1 + Augmentation + Vulnerability) × Property × (1 + Chain до попадания × Chain DMG) × Weak Point × Final DMG.</p>
    <p>Защита после Debuff ограничена 0–90%. Fixed DMG и Pure DMG игнорируют защиту и Barrier. Vulnerability и Crit действуют на Pure DMG. Fixed DMG игнорирует оба эффекта. При преимуществе учитывается Property DMG, включая базовые 50%. Fire сильнее Wind, Wind сильнее Water, Water сильнее Fire. Light и Dark сильны друг против друга.</p>
    <p>Каждый процентный пункт Crit Rate сверх 100% после Crit Rate Resistance даёт +6% Crit DMG. В настройках вводите Crit DMG до этой конвертации. Среднее учитывает Crit Rate и Evasion. Крайние значения показывают полное попадание. Evasion не прерывает Chain и эффекты. DMG не обрезается по HP. Для множителей конкретного попадания откройте разбор.</p>
    <h3>Ограничения</h3><p>Модель оценивает исходящий DMG без действий ИИ, гибели и лечения. Входящие атаки, часть Stacks, Counter и особые условия задаются вручную. Summon действует сразу с параметрами владельца. DoT в серии рассчитывается в конце каждой фазы с учётом длительности. Редкие взаимодействия, режимы и округления могут отличаться от игры.</p>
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
  const slot = edit ? st.pick : Number(modal.dataset.slot ?? st.pick);
  const c = st.team[slot] ? costume() : null,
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
    <label class="field">Property<select id="ce">${option(ELEMENTS, c?.element)}</select></label>
    <label class="field">Тип<select id="cm">${option({ false: 'Physical', true: 'Magic' }, c?.magic)}</select></label>
    <label class="field">Skill<input id="cs" required maxlength="55" value="${esc(source?.skill || 'Skill')}"></label>
    <label class="field">Cooldown<input type="number" min="0" max="99" id="cool" required value="${source?.levels[0].CD ?? 3}"></label>
    <label class="field">Duration · Turns<input type="number" min="1" max="99" id="duration" required value="${source?.effects[0]?.duration ?? 4}"></label>
    <label class="field">Range<select id="customRange">${option({ '007': 'Single', '004': 'Cross', '005': 'Line', '011': '3 × 3', '031': 'Large Cross', all: 'All' }, source?.range || '007')}</select></label>
    <label class="field">Target<select id="customTarget">${option({ front: 'Front', skip: 'Skip' }, source?.target || 'front')}</select></label>
    <label class="field">Расход SP<input type="number" min="0" max="99" id="cp" required value="${source?.levels[0].SP ?? 3}"></label>
    </div><p class="note">Задайте величину каждого эффекта для +0…+5 в процентах или единицах Chain. Для удара укажите коэффициент одного попадания. У нового эффекта первая ячейка заполняет остальные, пока они не изменены.${source ? ' У сохранённых эффектов уровни редактируются по отдельности.' : ''}</p>
    <div id="customRows"></div>
    <div class="row">${btn('more', icon('plus', 15) + 'Эффект', 'outline')}<button class="primary">Сохранить и выбрать</button></div></form>`,
    true,
  );
  function add(e = {}, i = null) {
    const row = document.createElement('div');
    row.className = 'customRow';
    if (i !== null) row.dataset.effect = i;
    const key = e.key || 'hit';
    row.innerHTML = `<div class="row"><select aria-label="Эффект">${option(keys, key)}</select><div class="opts"></div><button type="button" class="mini" title="Удалить эффект">${icon('x')}</button></div>
    <div class="six">${grades(6)
      .map(
        (grade, j) =>
          `<label class="field">${grade}<input type="number" min="0" max="100000" required step="any" value="${i === null ? 100 : source.levels[j]['V' + i]}"></label>`,
      )
      .join('')}</div>`;
    const type = row.querySelector('select');
    function change() {
      const k = type.value,
        hit = k === 'hit' || k === 'dot',
        enemy = ['downDEF', 'downMDEF', 'vuln', 'focus'].includes(k);
      row.querySelector('.opts').innerHTML = hit
        ? `<select aria-label="Урон">${option(TYPES, e.type)}</select><label>Hits <input aria-label="Hits" type="number" min="1" max="60" value="${e.hits || 1}" required></label>`
        : `<select aria-label="Цель">${option(enemy ? { enemy: 'Противник' } : { team: 'Отряд', self: 'На себя', next: 'Следующий' }, e.to)}</select><select aria-label="Момент">${option({ start: 'Before Hit', first: 'After First Hit', end: 'After Skill' }, e.when)}</select>`;
    }
    type.onchange = change;
    change();
    const nums = Array.from(row.querySelectorAll('.six input'));
    nums.forEach(
      (v, j) =>
        (v.oninput = () => {
          v.dataset.edited = 1;
          if (!j && i === null)
            nums.slice(1).forEach((n) => {
              if (!n.dataset.edited) n.value = v.value;
            });
        }),
    );
    row.querySelector('button').onclick = () => row.remove();
    $('customRows').append(row);
    markTerms(row);
  }
  $('modal').querySelector('[data-a="more"]').onclick = () => {
    if ($('customRows').children.length >= 12) return message('Лимит костюма — 12 эффектов');
    add();
    $('customRows').lastElementChild.querySelector('select').focus();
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
    if (st.team.some((s, i) => s && i !== slot && db[s.id].hero === hero))
      return message('Этот герой уже в отряде');
    const id = source?.id || 'user_' + Date.now();
    const levels = range(6).map(() => ({ SP: +$('cp').value, CD: +$('cool').value }));
    const rows = [...$('customRows').children];
    const effects = rows.map((row, i) => {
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
      effects: effects.map((e) => ({ ...e, duration: +$('duration').value, area: e.to === 'team' })),
      range: $('customRange').value,
      target: $('customTarget').value,
      base,
      element: $('ce').value,
      magic: $('cm').value === 'true',
      potential: [],
      burst: [],
      stars: Object.values(builtin).find((c) => c.hero === hero)?.stars,
    };
    custom = custom.filter((x) => x.id !== id).concat(item);
    rebuild();
    if (source) {
      // Keep manual values attached to surviving effects when rows move. A
      // renamed costume must not wipe overrides from every saved build.
      for (const state of [st, ...saved.map((b) => b.state)]) {
        for (const slot of new Set([...state.team, state.profiles[id]])) {
          if (slot?.id !== id) continue;
          const changes = {};
          rows.forEach((row, i) => {
            const old = row.dataset.effect;
            if (old === undefined || !slot.changes[old]) return;
            const previous = source.effects[old];
            if (previous.key === effects[i].key && previous.type === effects[i].type)
              changes[i] = slot.changes[old];
          });
          slot.changes = changes;
        }
      }
    }
    equip(id, slot);
  };
}
function validate(p) {
  const assert = (x) => {
    if (!x) throw Error('Некорректный файл сборки');
  };
  assert(p?.version === 1 && Array.isArray(p.custom) && Array.isArray(p.saved));
  const ok = (n) => Number.isFinite(n) && Math.abs(n) <= 1e12;
  const integer = (n, low, high) => Number.isInteger(n) && n >= low && n <= high;
  const record = (obj) => obj && typeof obj === 'object' && !Array.isArray(obj);
  assert(new Set(p.custom.map((c) => c.id)).size === p.custom.length);
  for (const c of p.custom) {
    assert(
      typeof c.id === 'string' &&
        /^user_\d+$/.test(c.id) &&
        [c.name, c.hero, c.skill].every((v) => typeof v === 'string' && v.trim() && v.length < 100) &&
        typeof c.element === 'string' &&
        Object.hasOwn(ELEMENTS, c.element) &&
        typeof c.magic === 'boolean',
    );
    assert(
      Array.isArray(c.levels) &&
        c.levels.length === 6 &&
        c.levels.every((l) => integer(l.SP, 0, 99) && integer(l.CD, 0, 99) && Object.values(l).every(ok)) &&
        ['cr', 'cd', 'hp', 'power'].every((k) => ok(c.base[k])),
    );
    assert(
      Array.isArray(c.potential) &&
        !c.potential.length &&
        Array.isArray(c.burst) &&
        !c.burst.length &&
        Array.isArray(c.effects) &&
        integer(c.effects.length, 1, 12),
    );
    assert(c.stars == null || [3, 4, 5].includes(c.stars));
    assert(
      c.traits == null &&
        c.skillText == null &&
        c.resource == null &&
        c.summons == null &&
        c.summonSP == null,
    );
    assert(!c.range || (typeof c.range === 'string' && Object.hasOwn(PATTERNS, c.range)));
    assert(!c.target || ['front', 'skip'].includes(c.target));
    c.effects.forEach((e, i) => {
      assert(
        customKeys.includes(e.key) &&
          ['team', 'enemy', 'self', 'next'].includes(e.to) &&
          ['start', 'first', 'end'].includes(e.when) &&
          e.value === 'V' + i &&
          c.levels.every((l) => ok(l[e.value]) && l[e.value] >= 0 && l[e.value] <= 100000),
      );
      assert(
        Object.keys(e).every((k) =>
          ['key', 'to', 'when', 'value', 'type', 'hits', 'duration', 'area'].includes(k),
        ),
      );
      assert(e.duration == null || (Number.isInteger(e.duration) && e.duration >= 1 && e.duration <= 99));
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
    const members = state.team.filter(Boolean);
    assert(new Set(members.map((s) => data[s.id]?.hero)).size === members.length);
    validateStrategy(state, data, assert);
    state.enemy.powerBuff ??= 0;
    check(state.enemy, init.enemy);
    assert(state.enemy.powerBuff >= 0 && state.enemy.powerBuff <= 10000);
    check(state.mods, init.mods);
    assert(
      Number.isInteger(state.enemy.targets) &&
        state.enemy.targets >= 1 &&
        state.enemy.targets <= MAX_TARGETS &&
        state.enemy.evade >= 0 &&
        state.enemy.evade <= 100 &&
        state.enemy.guard >= 0 &&
        state.enemy.hp > 0 &&
        Number.isInteger(state.mods.sp) &&
        Number.isInteger(state.mods.ticks) &&
        state.mods.ticks >= 0 &&
        state.mods.ticks <= 20,
    );
    assert(record(state.profiles));
    for (const [id, profile] of Object.entries(state.profiles)) assert(profile?.id === id);
    for (const s of [...state.team, ...Object.values(state.profiles)]) {
      if (s === null) continue;
      assert(
        typeof s.id === 'string' &&
          Object.hasOwn(data, s.id) &&
          ['skill', 'basic', 'off'].includes(s.mode) &&
          range(6).includes(s.lvl) &&
          Number.isInteger(s.extraSP) &&
          s.extraSP >= 0 &&
          s.extraSP <= 99 &&
          Number.isInteger(s.burst) &&
          s.burst >= 0 &&
          s.burst <= data[s.id].burst.length &&
          s.taken <= 40 &&
          s.taken >= 0 &&
          Number.isInteger(s.taken),
      );
      s.initialDots ??= 0;
      assert(integer(s.initialDots, 0, 99));
      check(s, newSlot(data[s.id]));
      assert(s.hp > 0 && s.power >= 0 && s.guard >= 0 && s.cr >= 0 && s.cr <= 1000 && s.cd >= 0);
      assert(integer(s.coverage, 0, MAX_TARGETS));
      assert(s.pots.every((v) => typeof v === 'boolean') && s.exclude.every((v) => typeof v === 'string'));
      assert(record(s.changes));
      for (const v of Object.values(s.changes)) {
        assert(record(v));
        for (const [k, n] of Object.entries(v)) {
          if (k === 'off') assert(typeof n === 'boolean' || n === 0 || n === 1);
          else assert(ok(n) && n >= 0 && (k !== 'hits' || integer(n, 1, 60)));
        }
      }
    }
    assert(isFinite(runBattle(state, data).avg));
  }
  p.saved.forEach((x) => assert(typeof x.name === 'string'));
}
function restore(p) {
  selectedTurn = Number.isInteger(p.selectedTurn) ? p.selectedTurn : 0;
  st = p.st;
  custom = p.custom;
  saved = p.saved;
  rebuild();
  view = 'team';
  tab = 'plan';
  profileId = null;
  returnTab = 'plan';
}
$('restore').onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    // UTF-8 exports can be larger than their source in localStorage.
    if (file.size > 16 * 1024 * 1024) return message('Файл сборок больше 16 МБ');
    const p = JSON.parse(await file.text());
    validate(p);
    confirmAction(
      'Импорт сборок',
      'Локальные сборки, свои костюмы и текущий расчёт будут заменены данными файла.',
      'Импортировать',
      () => {
        restore(p);
        persist(true);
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
  if (handleStrategy(cmd, arg)) return;
  switch (cmd) {
    case 'calc':
      tab = tab === 'hero' ? returnTab : 'plan';
      profileId = null;
      window.scrollTo({ top: 0 });
      break;
    case 'close':
      modal.close();
      return;
    case 'settings':
      openSetup(i, battle.turns[selectedTurn].party[i]?.c.id);
      window.scrollTo({ top: 0 });
      break;
    case 'profile':
      profileId = arg;
      break;
    case 'makeDefault': {
      const base = st.team[st.pick];
      st.profiles[base.id] = base;
      st.team[st.pick] = { ...structuredClone(s), mode: 'skill' };
      message('Основной Costume для Auto изменён');
      break;
    }
    case 'pick':
      openSetup(i);
      break;
    case 'inspect':
      view = view === arg ? 'team' : arg;
      drawResult();
      $('result').querySelector('.total').scrollIntoView({ block: 'nearest' });
      return;
    case 'tab':
      if (arg === 'hero') {
        openSetup(st.pick);
        window.scrollTo({ top: 0 });
      } else tab = arg;
      break;
    case 'lvl':
      s.lvl = i;
      break;
    case 'burst':
      s.burst = i;
      break;
    case 'order':
      return reorder();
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
      return picker('library');
    case 'record':
      return libraryEntry(arg);
    case 'backLibrary':
      return render();
    case 'pickAll':
      return picker();
    case 'add':
      return picker('all', i);
    case 'equip':
      return equip(arg);
    case 'remove': {
      const slot = arg === undefined ? st.pick : i,
        old = st.team[slot];
      if (!old) return;
      const before = structuredClone(st);
      st.profiles[old.id] = old;
      st.team[slot] = null;
      resetSlot(slot);
      if (st.pick === slot) st.pick = Math.max(0, st.team.findIndex(Boolean));
      if (view === String(slot)) view = 'team';
      render();
      return undoAfterChange('Из отряда убран герой · ' + db[old.id].hero, before);
    }
    case 'help':
      return help();
    case 'logPage':
      return log(...arg.split('-').map(Number), logScope);
    case 'log':
      return log();
    case 'builds':
      return builds();
    case 'save':
      return save();
    case 'export':
      return exportAll();
    case 'backup':
      return exportAll(lastStored, 'brown-dust-original.json');
    case 'retryStorage':
      return message(persist() ? 'Изменения сохранены' : 'Сохранить не удалось. Экспортируйте JSON.');
    case 'replaceStorage':
      return confirmAction(
        'Заменить данные в браузере?',
        'В браузере останутся только сборки и костюмы из этой вкладки. Если прежние данные нужны, сначала скачайте исходный JSON.',
        'Заменить',
        () => message(persist(true) ? 'Автосохранение включено' : 'Данные не заменены. Проверьте хранилище.'),
      );
    case 'import':
      return $('restore').click();
    case 'load':
      selectedTurn = Number.isInteger(saved[i].selectedTurn) ? saved[i].selectedTurn : 0;
      st = structuredClone(saved[i].state);
      view = 'team';
      tab = 'plan';
      profileId = null;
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
          profileId = null;
          tab = 'plan';
          render();
        },
      );
    default:
      return;
  }
  render();
  if (
    cmd === 'tab' &&
    tab !== 'hero' &&
    (window.innerWidth < 900 || $('editor').getBoundingClientRect().top < 0)
  )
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
  if (strategyUpdate(group, key, v)) return;
  if (group === 'turnTaken' || group === 'turnReceived') {
    const incoming = (frame().incoming ??= Array(5).fill(null));
    const slot = (incoming[key] ??= {});
    slot[group === 'turnTaken' ? 'taken' : 'received'] = v;
  }
  if (group === 'plan' && ['regen', 'basic'].includes(key)) st.plan[key] = v;
  if (group === 'view') {
    view = v.replace(/^p/, '');
    drawResult();
    return;
  }
  if (group === 'edit') {
    $('manualNote').hidden = false;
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
  if ($('toast').querySelector('button')) dismissMessage();
  calculate();
  drawResult();
  if ($('turnActions')) {
    $('turnActions').innerHTML = turnActions();
    markTerms($('turnActions'));
  }
  persist();
  if (commit && group === 'edit') {
    const a = editActor();
    document.querySelector('.skill .note').textContent = skillLines(a, a.c).join(' · ');
    el.closest('.override').querySelector('b').textContent = desc(
      a.effects.find((e) => e.index === +key),
      a.c,
    );
    markTerms($('editor'));
  }
}
document.addEventListener('input', (e) => {
  if (e.target.dataset.key && e.target.type === 'number') update(e.target);
});
document.addEventListener('change', (e) => {
  if (e.target.dataset.key) update(e.target, true);
});
$('nav').innerHTML = [
  ['calc', 'calc', 'Бой'],
  ['tab:hero', 'hero', 'Отряд'],
  ['catalog', 'layers', 'Костюмы'],
  ['builds', 'folder', 'Сборки'],
]
  .map(([a, k, n]) => btn(a, icon(k) + n, a === 'calc' ? 'active' : ''))
  .join('');
$('help').innerHTML = icon('help', 19) + '<span>Справка</span>';
$('help').setAttribute('aria-label', 'Справка');
$('actions').innerHTML =
  btn('calc', icon('left', 17) + '<span>К бою</span>', 'ghost backToBattle', 'Вернуться к бою') +
  btn('order', icon('swap', 17) + '<span>Порядок</span>', 'ghost', 'Порядок действий') +
  btn('reset', icon('reset', 17) + '<span>Сбросить</span>', 'ghost', 'Сбросить') +
  btn('save', icon('save', 17) + 'Сохранить сборку', 'primary', 'Сохранить сборку');
rebuild();
st = defaults(db);
try {
  lastStored = localStorage.getItem(storageKey);
  if (lastStored !== null) {
    const p = JSON.parse(lastStored);
    validate(p);
    restore(p);
  }
} catch {
  storageNotice(lastStored === null ? 'write' : 'invalid');
}
sky();
render();
