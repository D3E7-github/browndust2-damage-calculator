'use strict';
let selectedTurn = 0,
  paint = 'weak',
  weakBonus = 100,
  allyDrag = null;
function frame(t = selectedTurn) {
  return (st.plan.frames[t] ??= structuredClone(frameFor(st, t)));
}
function selectedProfile(i = st.pick) {
  const base = st.team[i];
  if (!base) return null;
  const planned = plannedSlot(st, db, i, selectedTurn);
  if (planned.id === base.id) return base;
  return (st.profiles[planned.id] ??= planned);
}
function editActor() {
  const a = actor(plannedSlot(st, db, st.pick, selectedTurn), st.pick, db);
  if (!a) return null;
  const actual = battle.turns[selectedTurn].party[st.pick];
  a.warnings = actual.warnings.slice();
  if (actual.reason)
    a.warnings.push(actual.reason + (st.plan.strict ? ' → Basic Attack' : ' · ограничение отключено'));
  return a;
}
function resetSlot(i) {
  st.plan.moves[i] = [];
  for (const entry of [st.formation, ...st.plan.frames])
    if (entry) {
      entry.aim[i] = -1;
      entry.practiceAim[i] = -1;
    }
}
// Only the result list scrolls. A phone keyboard can shrink the visible viewport
// without changing the layout viewport used by <dialog>.
function fitSearch() {
  const dlg = document.querySelector('dialog.searchDialog[open]');
  if (!dlg) return;
  const vp = window.visualViewport;
  const h = vp?.height || innerHeight,
    w = vp?.width || innerWidth;
  dlg.style.setProperty('--visible-w', w + 'px');
  dlg.style.setProperty('--visible-left', (vp?.offsetLeft || 0) + 'px');
  document.getElementById('query').placeholder = w < 540 ? 'Поиск' : 'Поиск по имени или костюму';
  dlg.style.setProperty('--visible-h', h + 'px');
  dlg.style.setProperty('--visible-top', (vp?.offsetTop || 0) + 'px');
  dlg.classList.toggle('short', h < 430);
  dlg.classList.toggle('tiny', h < 275);
}
window.visualViewport?.addEventListener('resize', fitSearch);
window.visualViewport?.addEventListener('scroll', fitSearch);
window.addEventListener('resize', fitSearch);

function validateStrategy(state, data, assert) {
  state.formation ??= newFormation();
  state.plan ??= newPlan();
  const f = state.formation,
    p = state.plan;
  const between = (v, max, min = 0) => Number.isInteger(v) && v >= min && v <= max;
  const size = f.guild ? 25 : 12;
  f.practice ??= false;
  f.practiceCells ??= Array(PRACTICE_CELLS).fill(0);
  assert(
    typeof f.practice === 'boolean' &&
      Array.isArray(f.practiceCells) &&
      f.practiceCells.length === PRACTICE_CELLS,
  );
  assert(f.practiceCells.every((v) => between(v, 10000, -1)) && f.practiceCells.some((v) => v >= 0));
  const checkPracticeAim = (entry) => {
    entry.practiceAim ??= autoTargets();
    assert(
      Array.isArray(entry.practiceAim) &&
        entry.practiceAim.length === 5 &&
        entry.practiceAim.every(
          (k) => k === -1 || (between(k, PRACTICE_CELLS - 1) && f.practiceCells[k] >= 0),
        ),
    );
  };
  checkPracticeAim(f);
  assert(typeof f.enabled === 'boolean' && typeof f.guild === 'boolean');
  for (const key of ['positions', 'aim', 'cells'])
    assert(Array.isArray(f[key]) && f[key].length === (key === 'cells' ? size : 5));
  assert(new Set(f.positions).size === 5 && f.positions.every((v) => between(v, size - 1)));
  assert(f.cells.every((v) => between(v, 10000, -1)) && f.cells.some((v) => v >= 0));
  assert(f.aim.every((v) => v === -1 || (between(v, size - 1) && f.cells[v] >= 0)));
  assert(
    between(p.turns, 10, 1) &&
      [1, 2].includes(p.stride) &&
      between(p.regen, 999) &&
      between(p.basic, 99) &&
      typeof p.strict === 'boolean',
  );
  p.frames ??= [];
  assert(Array.isArray(p.frames) && p.frames.length <= 10);
  for (const entry of p.frames) {
    if (entry == null) continue;
    checkPracticeAim(entry);
    for (const k of ['order', 'positions', 'aim']) assert(Array.isArray(entry[k]) && entry[k].length === 5);
    assert(new Set(entry.order).size === 5 && entry.order.every((i) => between(i, 4)));
    assert(new Set(entry.positions).size === 5 && entry.positions.every((i) => between(i, size - 1)));
    assert(entry.aim.every((i) => i === -1 || (between(i, size - 1) && f.cells[i] >= 0)));
  }
  assert(Array.isArray(p.moves) && p.moves.length === 5);
  p.moves.forEach((moves, i) => {
    assert(Array.isArray(moves) && moves.length <= 10);
    for (const id of moves)
      assert(
        id == null ||
          ['auto', 'off', 'basic'].includes(id) ||
          (typeof id === 'string' &&
            Object.hasOwn(data, id) &&
            state.team[i] &&
            data[id].hero === data[state.team[i].id].hero),
      );
  });
}
function turnNavigation() {
  const n = st.plan.turns;
  const tabs = range(10)
    .map((i) => {
      const title = i < n ? 'Ход ' + (i + 1) : 'Продлить план до хода ' + (i + 1);
      return `<button type="button" class="${i === selectedTurn ? 'on' : i >= n ? 'future' : ''}" data-a="turn:${i}" aria-pressed="${i === selectedTurn}" title="${title}" aria-label="${title}">${i + 1}</button>`;
    })
    .join('');
  return `<b>${icon('clock', 16)}Ход</b><div class="group" role="group" aria-label="Ход отряда">${tabs}</div>
    ${select('turnCount', Object.fromEntries(range(10).map((i) => [i + 1, 'Всего · ' + (i + 1)])), n, 'Число ходов')}
    ${selectedTurn ? btn('copyTurn', icon('layers', 16) + '<span>Скопировать предыдущий</span>', 'link', 'Скопировать действия, порядок и позиции предыдущего хода') : ''}`;
}
function setTurns(n) {
  const p = st.plan;
  for (let t = 1; t < n; t++) p.frames[t] ??= structuredClone(frame(t - 1));
  p.turns = n;
  selectedTurn = Math.min(selectedTurn, n - 1);
}
function turnStrip() {
  const peak = Math.max(1, ...battle.turns.map((t) => t.avg));
  return `<div class="turnStrip">${battle.turns
    .map((t) =>
      btn(
        'turn:' + t.round,
        '<span style="height:' +
          Math.max(3, Math.round((t.avg * 100) / peak)) +
          '%"></span><b>' +
          (t.round + 1) +
          '</b>',
        selectedTurn === t.round ? 'chosenTurn' : '',
        'Ход ' + (t.round + 1) + ' · ' + num(t.avg) + ' DMG',
      ),
    )
    .join('')}</div>`;
}
function timeline() {
  const p = st.plan;
  return (
    head('clock', 'Число ходов', btn('clearPlan', icon('reset', 14) + 'Сбросить действия', 'link')) +
    group('turns', Object.fromEntries(range(10).map((i) => [i + 1, i + 1])), p.turns) +
    `<div class="grid turnSetup">
      ${field('mods.sp', 'Start SP', st.mods.sp, 0, 999, '')}
      ${field('plan.regen', 'SP Recovery', p.regen, 0, 999, '')}
      ${field('plan.basic', 'SP / Basic Attack', p.basic, 0, 99, '')}
    </div><div class="stepOptions">${select('plan.stride', { 2: 'Шаг 2 · отряд и босс', 1: 'Шаг 1 · только отряд' }, p.stride, 'Игровые Turns между ходами')}
      ${tick('plan.strict', 'Basic Attack при Cooldown или нехватке SP', p.strict)}</div>
      <p class="note">${p.turns === 1 ? 'Для одного хода сохраняется расчёт всех действий без ограничения по SP. Выберите от 2 до 10 ходов для проверки Cooldown и SP.' : 'Для каждого хода задайте порядок, позиции и Costume. Auto повторяет исходное действие персонажа.'}</p>
      <div id="turnActions">${turnActions()}</div>`
  );
}
function turnActions() {
  const p = st.plan,
    t = battle.turns[selectedTurn];
  let accumulated = sum(battle.turns.slice(0, selectedTurn + 1), (r) => r.avg);
  const items = t.order
    .map((i) => {
      const a = t.party[i];
      if (!a) return '';
      const base = st.team[i],
        c = db[base.id],
        opts = {
          auto:
            'Auto · ' + (base.mode === 'skill' ? c.name : base.mode === 'basic' ? 'Basic Attack' : 'Пропуск'),
          basic: 'Basic Attack',
          off: 'Пропустить',
        };
      for (const entry of Object.values(db))
        if (entry.hero === c.hero) {
          const lvl = entry.id === base.id ? base.lvl : (st.profiles[entry.id]?.lvl ?? 5);
          opts[entry.id] = entry.name + ' +' + lvl;
        }
      const what = p.strict ? 'Basic Attack' : 'Без замены';
      return `<div class="actionLine ${a.c.element}">
      ${portrait(a.c)}
      <div class="actor"><b>${esc(a.c.hero)}</b><small>${a.cost ? '−' + a.cost : '0'} SP${a.gain ? ' · +' + a.gain : ''}</small></div>
      <div class="actChoice">${select('play.' + i, opts, p.moves[i][selectedTurn] || 'auto', 'Ход ' + (selectedTurn + 1) + ' · ' + esc(c.hero))}
        ${a.reason ? '<small class="fallback">' + esc(a.reason) + ' → ' + esc(what) + '</small>' : ''}</div>
      <strong>${num(a.avg)}</strong></div>`;
    })
    .join('');
  return `${turnStrip()}<div class="section"><h3>Ход ${selectedTurn + 1} <small>Turn ${t.time + 1}</small></h3>${btn('turnLog:' + selectedTurn, 'Разбор ' + icon('right', 14), 'link')}</div>
    <div class="turnNumbers"><div><small>DMG за ход</small><b>${num(t.avg)}</b></div><div><small>Суммарный DMG</small><b>${num(accumulated)}</b></div><div><small>SP до / после</small><b class="${t.shortfall ? 'gold' : ''}">${t.start} → ${t.remaining}</b></div></div>
    <div class="turnTools">${btn('order', icon('swap', 16) + 'Порядок', 'link')}${btn('tab:board', icon('layers', 16) + 'Расстановка', 'link')}</div>
    ${items || '<p class="note">Добавьте персонажей в отряд.</p>'}
    <p class="note">Новый Costume получает +5 и параметры исходной карточки. Уровень и характеристики меняются во вкладке «Персонаж» для всех ходов с этим Costume.</p>
    ${selectedTurn ? btn('copyTurn', icon('layers', 16) + 'Скопировать предыдущий ход', 'outline wide') : ''}`;
}
function turnReport() {
  const turns = battle.turns;
  if (turns.length === 1) return '';
  return `<div class="panel contribution rounds">${head('clock', 'DMG по ходам', btn('tab:plan', 'План ' + icon('right', 14), 'link'))}
    ${turns
      .map((t) =>
        btn(
          'turnLog:' + t.round,
          `<span>${t.round + 1}</span><div class="track"><div style="width:${(100 * t.avg) / Math.max(1, ...turns.map((k) => k.avg))}%"></div></div><b>${num(t.avg)}</b><small>${t.remaining} SP</small>`,
          'roundLine',
        ),
      )
      .join('')}</div>`;
}
function boardEditor() {
  const f = { ...st.formation, ...frame() },
    w = f.guild ? 5 : 4,
    board = bossBoard(f),
    cell = (k) => cellName(k, board.width);
  const t = battle.turns[selectedTurn],
    a = t.party[st.pick],
    area = f.enabled ? a?.area : null;
  const h = f.guild ? 5 : 3;
  const classFor = (flag, name) => (flag ? ' ' + name : '');
  const friends = range(w * h)
    .map((k) => {
      const i = f.positions.indexOf(k),
        s = t.party[i]?.s,
        c = s && db[s.id];
      const covered =
        f.enabled &&
        a?.effects.some((e) => e.to === 'team' && (!e.area || area?.allies.includes(k))) &&
        (!s || !a.s.exclude.includes(c.hero));
      return `<button type="button" class="tile unit ${c?.element || ''}${classFor(s && i === st.pick, 'selected')}${classFor(covered, 'covered')}" data-a="unit:${k}" data-cell="${k}" draggable="${!!s}" aria-label="${cellName(k, w)} · ${s ? esc(c.hero) : 'Переместить сюда'}">
      ${s ? portrait(c) + '<span>' + (f.order.indexOf(i) + 1) + '</span>' : cellName(k, w)}</button>`;
    })
    .join('');
  const boss = board.cells
    .map((v, k) => {
      const main = area?.main === k;
      const cls =
        'tile boss' +
        classFor(v >= 1000, 'longNumber') +
        classFor(v < 0, 'vacant') +
        classFor(v > 0, 'weak') +
        classFor(area?.hits.includes(k), 'covered') +
        classFor(main, 'mainTarget');
      const text =
        cell(k) +
        ' · ' +
        (v < 0 ? 'Пусто' : v > 0 ? 'Weak Point +' + v + '%' : 'Normal') +
        (main ? ' · Main Target' : '');
      return btn(
        'zone:' + k,
        `<small>${cell(k)}</small>${v > 0 ? '<b>+' + v + '%</b>' : v < 0 ? '' : icon('shield', 15)}${main ? icon('target', 13) : ''}`,
        cls,
        text,
      );
    })
    .join('');
  const active = board.cells.filter((v) => v >= 0).length;
  const code = a && rangeCode(a.c, a.s);
  const attack = a?.effects.some((e) => e.to === 'enemy' || e.key === 'counter');
  const possible = attack ? PATTERNS[code].length : 0;
  const friendly = a?.effects.some((e) => e.to === 'team');
  const units = friendly
    ? st.team
        .filter(
          (s, i) =>
            s &&
            !a.s.exclude.includes(db[s.id].hero) &&
            a.effects.some((e) => e.to === 'team' && (!e.area || area?.allies.includes(f.positions[i]))),
        )
        .map((s) => db[s.id].hero)
    : [];
  return `${head('target', 'Расстановка' + (st.plan.turns > 1 ? ' · ' + (selectedTurn + 1) : ''), tick('formation.enabled', 'Считать по клеткам', f.enabled))}
    <div class="bossModes">
      ${group('arena', { normal: f.guild ? 'Guild Raid · 5 × 5' : 'Fiend Hunt · 4 × 3', practice: 'Full Range · 9 × 9' }, f.practice ? 'practice' : 'normal')}
    </div>
    <div class="mapSettings">${select('pattern', { '': 'Шаблон босса', ...(!f.practice ? { standard: 'Fiend Hunt · 4 × 3', guild: 'Guild Raid · 5 × 5' } : {}), full: 'Все клетки', single: 'Одна клетка' }, '', 'Шаблон поля')}
    ${attack && a.s.mode === 'skill' ? btn('fitSkill', icon('target', 15) + 'Под Skill', 'link', 'Оставить на поле 9 × 9 только клетки выбранного Skill') : ''}
    ${btn('boardReset', icon('reset', 15) + 'Сбросить', 'link', 'Вернуть шаблон босса')}</div>
    <p class="note">${f.practice ? 'На поле 9 × 9 Auto целится в центр. «Под Skill» оставит только клетки выбранного Range на всех ходах. Обычное поле хранится отдельно.' : 'Выберите героя и нажмите на пустую клетку или перетащите его. Full Range открывает отдельное поле на 81 клетку. «Под Skill» заполняет на нём только Range героя.'}</p>
    ${st.plan.turns > 1 ? turnStrip() : ''}
    <div class="boards ${f.practice ? 'practice' : f.guild ? 'guild' : ''}" style="--width:${w}">
      <div><div class="mapLabel">Отряд <small>→</small></div><div class="board">${friends}</div></div>
      <div><div class="mapLabel">Босс <small>${active} Parts</small>${possible && f.enabled ? '<small class="coverage ' + (area?.hits.length === possible ? 'mint' : 'gold') + '">Range ' + (area?.hits.length || 0) + ' / ' + possible + '</small>' : ''}</div><div class="board" style="--width:${board.width}">${boss}</div></div>
    </div>
    <div class="mapLegend"><span class="mint">◇ Range</span><span class="gold">◆ Weak Point</span><span>${icon('target', 14)} Main Target</span></div>
    <div class="brushes">${group('brush', { weak: 'Weak Point', normal: 'Normal', empty: 'Убрать', aim: 'Main Target' }, paint)}</div>
    <div class="brushInfo">${paint === 'weak' ? field('brush.n', 'Weak Point DMG', weakBonus, 1, 10000, '%') : ''}
      <p class="note">${{ weak: 'Нажмите на клетку, чтобы задать бонус. Повторное нажатие снимает его.', normal: 'Добавьте часть босса без бонуса или сбросьте Weak Point.', empty: 'Скройте клетки, по которым нельзя попасть.', aim: 'Выберите Main Target для текущего героя. Нажмите повторно для Auto.' }[paint]}</p></div>
    ${
      a
        ? `<div class="skill mapReadout"><div class="section"><b>${esc(a.c.hero)} · ${a.s.mode === 'skill' ? esc(a.c.name) : a.s.mode === 'basic' ? 'Basic Attack' : 'Пропуск'}</b>
      ${btn('autoAim', board.aim[st.pick] >= 0 ? 'Auto Target ' + icon('reset', 13) : f.practice ? 'Auto · Центр' : a.c.target === 'skip' ? 'Auto · Skip' : 'Auto · Front', 'link')}</div>
      <div class="note">${a.reason ? '<span class="fallback">' + esc(a.reason) + (st.plan.strict ? ' → Basic Attack' : ' · без замены') + '</span>' : ''}${
        !f.enabled
          ? 'Сейчас используются простые цели. Включите расчёт по клеткам или измените поле.'
          : [
              area?.hits.length
                ? 'Range · ' +
                  (area.hits.length > 20 ? area.hits.length + ' Parts' : area.hits.map(cell).join(', '))
                : '',
              friendly ? 'Buff · ' + esc(units.join(', ') || '—') : '',
              'DMG · ' + num(a.avg),
            ]
              .filter(Boolean)
              .join('<br>')
      }</div></div>`
        : ''
    }
    ${f.enabled ? fold('DMG по частям босса', t.cells.map((k, i) => `<div class="partLine"><b>${cell(k)}</b><span>${board.cells[k] ? '+' + board.cells[k] + '%' : 'Normal'}</span><small>Chain ${t.chains[i]}</small><b>${num(sum(t.rows, (x) => (x.cell === k ? x.avg : 0)))}</b></div>`).join(''), 'parts') : ''}`;
}
function placeUnit(i, k) {
  const f = frame();
  const j = f.positions.indexOf(k);
  if (j >= 0) f.positions[j] = f.positions[i];
  f.positions[i] = k;
  st.pick = i;
  st.formation.enabled = true;
}
function applyPracticePattern(value) {
  const f = st.formation;
  f.enabled = f.practice = true;
  const cells = f.practiceCells;
  if (value === 'fit') {
    const a = battle.turns[selectedTurn].party[st.pick];
    const included = new Set(
      shapeCells(rangeCode(a.c, a.s), PRACTICE_CENTER, PRACTICE_WIDTH, PRACTICE_WIDTH),
    );
    for (let i = 0; i < cells.length; i++) cells[i] = included.has(i) ? Math.max(0, cells[i]) : -1;
    frame().practiceAim[st.pick] = PRACTICE_CENTER;
  } else {
    cells.fill(value === 'single' ? -1 : 0);
    cells[PRACTICE_CENTER] = 0;
  }
  for (const entry of [f, ...st.plan.frames])
    if (entry)
      entry.practiceAim = entry.practiceAim.map((i) => (value !== 'reset' && cells[i] >= 0 ? i : -1));
}
function setPattern(value) {
  if (!value) return;
  if (st.formation.practice) return applyPracticePattern(value);
  const f = st.formation;
  const guild = value === 'guild' || (value !== 'standard' && f.guild);
  const preset = newFormation(guild);
  if (['full', 'single'].includes(value)) {
    preset.cells.fill(value === 'single' ? -1 : 0);
    if (value === 'single') preset.cells[guild ? 10 : 4] = 0;
  }
  for (const entry of [f, ...st.plan.frames]) {
    if (!entry) continue;
    if (f.guild !== guild) {
      // Keep relative positions across board sizes when possible.
      const from = f.guild ? 5 : 4,
        to = guild ? 5 : 4,
        height = guild ? 5 : 3;
      const used = new Set();
      entry.positions = entry.positions.map((k) => {
        const x = k % from,
          y = Math.floor(k / from);
        const dist = (i) => Math.abs((i % to) - x) + Math.abs(Math.floor(i / to) - y);
        const next = range(to * height)
          .filter((i) => !used.has(i))
          .sort((a, b) => dist(a) - dist(b))[0];
        used.add(next);
        return next;
      });
      entry.aim.fill(-1);
    } else entry.aim = entry.aim.map((k) => (preset.cells[k] >= 0 ? k : -1));
  }
  Object.assign(f, { enabled: true, guild, cells: preset.cells });
}
function handleStrategy(cmd, arg) {
  const i = +arg,
    p = st.plan,
    f = st.formation;
  switch (cmd) {
    case 'arena':
      f.practice = arg === 'practice';
      f.enabled = true;
      break;
    case 'fitSkill':
      applyPracticePattern('fit');
      break;
    case 'turns':
      setTurns(i);
      break;
    case 'turn':
      if (i >= p.turns) setTurns(i + 1);
      selectedTurn = i;
      break;
    case 'turnLog':
      log(i);
      return true;
    case 'clearPlan':
      confirmAction(
        'Сбросить действия?',
        'Все ходы вернутся к исходным действиям отряда. Порядок и позиции сохранятся.',
        'Сбросить',
        () => {
          p.moves = newPlan().moves;
          render();
        },
      );
      return true;
    case 'copyTurn':
      p.frames[selectedTurn] = structuredClone(frame(selectedTurn - 1));
      p.moves.forEach((m) => (m[selectedTurn] = m[selectedTurn - 1] || 'auto'));
      break;
    case 'unit': {
      const slot = frame().positions.indexOf(i);
      if (st.team[slot]) st.pick = slot;
      else if (current()) placeUnit(st.pick, i);
      else message('Сначала выберите персонажа');
      break;
    }
    case 'boardReset':
      setPattern(f.practice ? 'reset' : f.guild ? 'guild' : 'standard');
      break;
    case 'autoAim':
      bossBoard(f, frame()).aim[st.pick] = -1;
      break;
    case 'brush':
      paint = arg;
      break;
    case 'zone': {
      const { aim, cells } = bossBoard(f, frame());
      if (paint === 'aim') {
        if (!current() || cells[i] < 0) {
          message('Выберите героя и доступную часть босса');
          return true;
        }
        aim[st.pick] = aim[st.pick] === i ? -1 : i;
      } else {
        if (paint === 'empty' && cells[i] >= 0 && cells.filter((x) => x >= 0).length === 1) {
          message('Оставьте хотя бы одну часть босса');
          return true;
        }
        cells[i] = paint === 'empty' ? -1 : paint === 'weak' && cells[i] !== weakBonus ? weakBonus : 0;
        if (cells[i] === -1)
          for (const e of [f, ...p.frames])
            if (e) {
              const targets = bossBoard(f, e).aim;
              targets.forEach((v, k) => {
                if (v === i) targets[k] = -1;
              });
            }
      }
      f.enabled = true;
      break;
    }
    default:
      return false;
  }
  render();
  if (cmd === 'turn') document.querySelector('#turnNav .on').focus({ preventScroll: true });
  if (cmd === 'copyTurn') message('Скопирован ход ' + selectedTurn);
  return true;
}
function strategyUpdate(group, key, value) {
  if (group === 'brush') {
    weakBonus = value;
    return true;
  }
  if (group === 'turnCount') setTurns(Number(value));
  else if (group === 'pattern') setPattern(value);
  else if (group === 'formation') st.formation.enabled = value;
  else if (group === 'play') {
    st.plan.moves[+key][selectedTurn] = value;
    selectedProfile(+key);
  } else if (group === 'plan' && ['strict', 'stride'].includes(key))
    st.plan[key] = key === 'stride' ? Number(value) : value;
  else return false;
  render();
  return true;
}
document.addEventListener('dragstart', (e) => {
  const k = e.target.closest('.unit')?.dataset.cell;
  if (k == null) return;
  const i = frame().positions.indexOf(+k);
  if (st.team[i]) {
    allyDrag = i;
    e.dataTransfer.setData('text/plain', String(i));
  }
});
document.addEventListener('dragover', (e) => {
  if (allyDrag != null && e.target.closest('.unit')) e.preventDefault();
});
document.addEventListener('drop', (e) => {
  const k = e.target.closest('.unit')?.dataset.cell;
  if (allyDrag != null && k != null) {
    e.preventDefault();
    placeUnit(allyDrag, +k);
    render();
  }
  allyDrag = null;
});
document.addEventListener('dragend', () => (allyDrag = null));
