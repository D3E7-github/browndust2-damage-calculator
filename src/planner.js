'use strict';
let selectedTurn = 0,
  paint = 'weak',
  weakBonus = 100,
  allyDrag = null;
function frame(t = selectedTurn) {
  return (st.plan.frames[t] ??= structuredClone(frameFor(st, t)));
}
// Opening a profile must never change a turn's selected action.
let profileId = null;
function selectedProfile(i = st.pick) {
  const base = st.team[i];
  if (!base) return null;
  if (tab !== 'hero' || !profileId || profileId === base.id || db[profileId]?.hero !== db[base.id].hero)
    return base;
  return (st.profiles[profileId] ??= costumeSlot(st, db, i, profileId));
}
function editActor() {
  const s = selectedProfile();
  return s ? actor({ ...s, mode: 'skill' }, st.pick, db) : null;
}
function resetSlot(i) {
  st.plan.moves[i] = [];
  for (const entry of [st.formation, ...st.plan.frames])
    if (entry) {
      entry.aim[i] = -1;
      if (entry.incoming) entry.incoming[i] = null;
      if (entry.summonCenters) entry.summonCenters[i] = null;
    }
}
// Only the result list scrolls. A phone keyboard can shrink the visible viewport
// without changing the layout viewport used by <dialog>.
function fitSearch() {
  const dlg = document.querySelector('dialog.searchDialog[open]');
  const library = document.body.classList.contains('libraryOpen');
  if (!dlg && !library) return;
  const vp = window.visualViewport;
  const h = vp?.height || innerHeight,
    w = vp?.width || innerWidth;
  if (library) {
    const body = document.body;
    body.classList.toggle('compactLibrary', h < 520);
    body.classList.toggle('tinyLibrary', h < 350);
    body.style.setProperty('--library-height', h + 'px');
    body.style.setProperty('--library-top', (vp?.offsetTop || 0) + 'px');
    body.style.setProperty('--library-width', w + 'px');
    body.style.setProperty('--library-left', (vp?.offsetLeft || 0) + 'px');
    $('query').placeholder = w < 540 ? 'Поиск' : 'Поиск по имени или костюму';
  }
  if (!dlg) return;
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

const alliedSummon = (c) => c.effects.some((e) => e.summoned && e.to === 'team');
function validateStrategy(state, data, assert) {
  state.formation ??= newFormation();
  state.plan ??= newPlan();
  const f = state.formation,
    p = state.plan;
  const between = (v, max, min = 0) => Number.isInteger(v) && v >= min && v <= max;
  delete f.practice;
  delete f.practiceCells;
  delete f.practiceAim;
  delete p.strict;
  p.rampage ??= 'action';
  assert(['action', 'planned'].includes(p.rampage));
  state.mods.sp = clamp(state.mods.sp, 0, MAX_SP);
  const size = f.guild ? 25 : 12;
  assert(typeof f.enabled === 'boolean' && typeof f.guild === 'boolean');
  for (const key of ['positions', 'aim', 'cells'])
    assert(Array.isArray(f[key]) && f[key].length === (key === 'cells' ? size : 5));
  assert(new Set(f.positions).size === 5 && f.positions.every((v) => between(v, size - 1)));
  assert(f.cells.every((v) => between(v, 10000, -1)) && f.cells.some((v) => v >= 0));
  assert(f.aim.every((v) => v === -1 || (between(v, size - 1) && f.cells[v] >= 0)));
  assert(
    between(p.turns, 10, 1) && [1, 2].includes(p.stride) && between(p.regen, 999) && between(p.basic, 99),
  );
  p.frames ??= [];
  assert(Array.isArray(p.frames) && p.frames.length <= 10);
  for (const entry of p.frames) {
    if (entry == null) continue;
    delete entry.practiceAim;
    for (const k of ['order', 'positions', 'aim']) assert(Array.isArray(entry[k]) && entry[k].length === 5);
    assert(new Set(entry.order).size === 5 && entry.order.every((i) => between(i, 4)));
    assert(new Set(entry.positions).size === 5 && entry.positions.every((i) => between(i, size - 1)));
    assert(entry.aim.every((i) => i === -1 || (between(i, size - 1) && f.cells[i] >= 0)));
    if (entry.summonCenters != null) {
      assert(Array.isArray(entry.summonCenters) && entry.summonCenters.length === 5);
      for (const [i, entryData] of entry.summonCenters.entries())
        if (entryData != null) {
          const c = data[entryData.id];
          assert(Array.isArray(c?.summons) && c.hero === data[state.team[i]?.id]?.hero);
          assert(Array.isArray(entryData.cells) && entryData.cells.length === c.summons.length);
          assert(
            entryData.cells.every(
              (k) => k === -1 || (between(k, size - 1) && (alliedSummon(c) || f.cells[k] >= 0)),
            ),
          );
        }
    }
    if (entry.incoming != null) {
      assert(Array.isArray(entry.incoming) && entry.incoming.length === 5);
      for (const v of entry.incoming)
        if (v != null) {
          assert(typeof v === 'object' && !Array.isArray(v));
          assert(v.taken == null || between(v.taken, 40));
          assert(v.received == null || between(v.received, 1e8));
        }
    }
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
function turnNavigation(previous) {
  const n = st.plan.turns;
  const delta = Number(previous?.dataset.a.split(':')[1]) - selectedTurn;
  const tabs = range(10)
    .map((i) => {
      const title = i < n ? 'Ход ' + (i + 1) : 'Продлить план до хода ' + (i + 1);
      const marker =
        i === selectedTurn && delta
          ? `<i class="turnMarker" aria-hidden="true" style="--steps:${delta}"></i>`
          : '';
      return `<button type="button" class="${i === selectedTurn ? 'on' : i >= n ? 'future' : ''}" data-a="turn:${i}" aria-pressed="${i === selectedTurn}" title="${title}" aria-label="${title}">${marker}${i + 1}</button>`;
    })
    .join('');
  return `<b>${icon('clock', 16)}Ход</b><div class="group" role="group" aria-label="Ход отряда">${tabs}</div>
    ${select('turnCount', Object.fromEntries(range(10).map((i) => [i + 1, 'Всего · ' + (i + 1)])), n, 'Число ходов')}
    ${selectedTurn ? btn('copyTurn', icon('layers', 16) + '<span>Скопировать предыдущий</span>', 'link', 'Скопировать действия, порядок и позиции предыдущего хода') : ''}`;
}
function setTurns(n) {
  const p = st.plan;
  for (let t = 1; t < n; t++)
    if (!p.frames[t]) {
      p.frames[t] = structuredClone(frame(t - 1));
      delete p.frames[t].incoming;
    }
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
function incomingEditor() {
  const t = battle.turns[selectedTurn];
  const slots = occupiedOrder(t.order);
  if (!slots.length) return '';
  const rows = slots
    .map((i) => {
      const a = t.party[i];
      return `<div class="responseRow"><b>${esc(a.c.hero)}</b>${field('turnTaken.' + i, 'Hits Taken', a.s.taken, 0, 40, '')}${field('turnReceived.' + i, 'DMG Taken / Hit', a.s.received, 0, 1e8, '')}</div>`;
    })
    .join('');
  return fold(
    'Входящие атаки · Ход ' + (selectedTurn + 1),
    `<p class="note">Значения действуют после действий отряда только на этом ходу. Hits Taken запускает Counter и другие реакции. Для Granhildr задайте урон до Energy Guard.</p>${rows}
    ${btn('resetIncoming', icon('reset', 14) + 'Вернуть значения Costume', 'link')}`,
    'incomingRules',
  );
}
function timeline() {
  const p = st.plan;
  return `<div id="turnActions">${turnActions()}</div>
    ${fold(
      'SP и длительность хода',
      `<div class="grid turnSetup">
      ${field('mods.sp', 'Start SP', st.mods.sp, 0, MAX_SP, '')}
      ${field('plan.regen', 'SP Recovery', p.regen, 0, 999, '')}
      ${field('plan.basic', 'SP / Basic Attack', p.basic, 0, 99, '')}
    </div><div class="stepOptions">${select('plan.stride', { 2: 'Шаг 2 · отряд и босс', 1: 'Шаг 1 · только отряд' }, p.stride, 'Игровые Turns между ходами')}</div>
    ${st.team.some((x) => x && db[x.id].hero === 'Olivier') ? '<div class="stepOptions">' + select('plan.rampage', { action: 'Rampage · при действии Olivier', planned: 'Rampage · до действий (BD2DB)' }, p.rampage, 'Момент расхода SP на Rampage') + '</div><p class="note">' + (p.rampage === 'action' ? 'Включены возвраты до действия Olivier. На следующие Skill остаётся нужный запас.' : 'Бонус зависит от Start SP за вычетом стоимости всех действий. Возвраты не усиливают Rampage.') + '</p>' : ''}
    <p class="note">Максимум 20 SP. При нехватке SP или активном Cooldown срабатывает Basic Attack.</p>`,
      'spRules',
    )}
    ${incomingEditor()}
    <div class="row end">${btn('clearPlan', icon('reset', 14) + 'Сбросить действия', 'link')}</div>`;
}
function actionControl(i, a) {
  const base = st.team[i],
    c = db[base.id],
    requested = st.plan.moves[i][selectedTurn] || 'auto';
  const chosen = a.reason ? 'basic' : requested;
  function choice(key, label, id) {
    const wait = id && a.cooldowns[id];
    const text = wait ? label + ' · Cooldown ' + wait + ' T' : label;
    return `<option value="${esc(key)}" ${wait ? 'disabled' : ''} ${chosen === key ? 'selected' : ''}>${esc(text)}</option>`;
  }
  const opts = [
    choice(
      'auto',
      'Auto · ' + (base.mode === 'skill' ? c.name : base.mode === 'basic' ? 'Basic Attack' : 'Пропуск'),
      base.mode === 'skill' ? base.id : null,
    ),
    choice('basic', 'Basic Attack'),
    choice('off', 'Пропустить'),
  ];
  for (const other of Object.values(db))
    if (other.hero === c.hero) {
      const profile = costumeSlot(st, db, i, other.id);
      opts.push(choice(other.id, other.name + ' +' + profile.lvl, other.id));
    }
  return `<div class="select"><select data-key="play.${i}" aria-label="Ход ${selectedTurn + 1} · ${esc(c.hero)}">${opts.join('')}</select>${icon('down', 15)}</div>`;
}
function turnActions() {
  const t = battle.turns[selectedTurn];
  const accumulated = sum(battle.turns.slice(0, selectedTurn + 1), (r) => r.avg);
  const items = occupiedOrder(t.order)
    .map((i, index) => {
      const a = t.party[i];
      return `<div class="actionLine ${a.c.element}" data-actor="${i}">
      ${btn('settings:' + i, portrait(a.c) + '<span>' + (index + 1) + '</span>', 'actionPortrait', 'Настроить ' + a.c.hero)}
      <div class="actor"><b>${esc(a.c.hero)}</b><small title="SP отряда · ${a.available} → ${a.available - a.cost + a.gain}">${a.cost ? '−' + a.cost : '0'} SP${a.gain ? ' · +' + a.gain : ''}</small></div>
      <div class="actChoice">${actionControl(i, a)}
        ${a.rampage != null ? '<small class="rampage">' + rampageDetail(a) + '</small>' : ''}
        ${a.reactiveGain ? '<small class="rampage">On Attacked · +' + a.reactiveGain + ' SP после действий</small>' : ''}
        ${a.absorbed != null ? '<small class="rampage">Removed Debuffs × ' + a.absorbed + '</small>' : ''}
        ${a.reason ? '<small class="fallback">' + esc(a.c.name) + ' · ' + esc(a.reason) + ' → Basic Attack ' + btn('keepBasic:' + i, 'Закрепить', 'keepBasic', 'Оставить Basic Attack на этом ходу даже после пересчёта') + '</small>' : ''}</div>
      <strong>${num(a.avg)}</strong></div>`;
    })
    .join('');
  return `<div class="section"><h3>Ход ${selectedTurn + 1} <small>Turn ${t.time + 1}</small></h3>${btn('teamLog', 'Разбор ' + icon('right', 14), 'link', 'Разбор хода отряда')}</div>
    <div class="turnNumbers"><div><small>DMG за ход</small><b>${num(t.avg)}</b></div><div><small>Суммарный DMG</small><b>${num(accumulated)}</b></div><div><small>SP до / после</small><b class="${t.shortfall ? 'gold' : ''}">${t.start} → ${t.remaining}</b></div></div>
    <div class="turnTools">${btn('order', icon('swap', 16) + 'Порядок', 'link')}${btn('tab:board', icon('layers', 16) + 'Расстановка', 'link')}</div>
    ${items || '<p class="note">Добавьте персонажей в отряд.</p>'}
    <p class="note">Auto использует основной Costume. Нажмите на портрет, чтобы настроить героя. Лимит отряда — 20 SP.</p>
    ${st.team.some((s) => !s) ? btn('add:' + st.team.indexOf(null), icon('plus', 15) + 'Добавить персонажа', 'outline wide') : ''}`;
}
function occupiedOrder(order) {
  return order.filter((i) => st.team[i]);
}
function resultFor(part, scope = view) {
  return scope === 'team' ? part : part.party[scope];
}
function turnReport() {
  const turns = battle.turns;
  if (turns.length === 1) return '';
  const values = turns.map((t) => resultFor(t).avg);
  const peak = Math.max(1, ...values);
  const hero = view === 'team' ? '' : resultFor(battle).c.hero;
  return `<div class="panel contribution rounds">${head('clock', 'DMG по ходам', btn('tab:plan', 'План ' + icon('right', 14), 'link'))}
    ${hero ? '<div class="chartScope"><b>' + esc(hero) + '</b><small>SP отряда</small></div>' : ''}
    ${turns
      .map((t) =>
        btn(
          'turnLog:' + t.round,
          `<span>${t.round + 1}</span><div class="track"><div style="width:${(100 * values[t.round]) / peak}%"></div></div><b>${num(values[t.round])}</b><small>${t.remaining} SP</small>`,
          'roundLine' + (t.round === selectedTurn ? ' current' : ''),
          `Разбор · Ход ${t.round + 1} · ${hero || 'Весь отряд'} · ${num(values[t.round])} DMG · ${t.remaining} SP`,
        ),
      )
      .join('')}</div>`;
}
function summonCenters(a, f, cell) {
  if (!a || !f.enabled) return '';
  const entries = activeSummons(a.c, a.s);
  if (!entries.length) return '';
  const friendly = alliedSummon(a.c);
  const manual = f.summonCenters?.[a.i];
  const choices = { '-1': friendly ? 'Auto · позиция владельца' : 'Auto · Main Target' };
  f.cells.forEach((value, k) => {
    if (friendly || value >= 0) choices['cell' + k] = (friendly ? 'Отряд' : 'Босс') + ' · ' + cell(k);
  });
  return fold(
    'Центры Range для Summon',
    entries
      .map((entry, j) => {
        const anchor = manual?.id === a.c.id ? manual.cells[j] : -1;
        return `<div class="sub">${esc(entry.name)}</div>${select('summonAnchor.' + j, choices, anchor < 0 ? '-1' : 'cell' + anchor, 'Range · ' + esc(entry.name))}`;
      })
      .join('') +
      '<p class="note">Каждый Summon действует сразу. Выберите центр его Range для этого хода.</p>',
    'summonCenters',
  );
}
function boardEditor() {
  const f = { ...st.formation, ...frame() },
    w = f.guild ? 5 : 4,
    cell = (k) => cellName(k, w);
  const t = battle.turns[selectedTurn],
    a = t.party[st.pick],
    area = f.enabled ? a?.area : null;
  const order = occupiedOrder(f.order);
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
      return `<button type="button" class="tile unit ${c?.element || ''}${classFor(s && i === st.pick, 'selected')}${classFor(covered, 'covered')}" data-a="unit:${k}" data-cell="${k}" draggable="false" data-occupied="${!!s}" aria-label="${cell(k)} · ${s ? esc(c.hero) : 'Переместить сюда'}">
      ${s ? portrait(c) + '<span>' + (order.indexOf(i) + 1) + '</span>' : cell(k)}</button>`;
    })
    .join('');
  const boss = f.cells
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
  const active = f.cells.filter((v) => v >= 0).length;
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
    <div class="mapSettings">${select('pattern', { '': 'Выбрать шаблон', standard: 'Fiend Hunt · 4 × 3', guild: 'Guild Raid · 5 × 5', full: 'Все клетки', single: 'Одна клетка' }, '', 'Шаблон поля')}
    ${btn('boardReset', icon('reset', 15) + 'Вернуть шаблон', 'link')}</div>
    <p class="note">Выберите героя и нажмите на пустую клетку. Чтобы поменять героев местами, перетащите одного на другого. Клетки босса общие для всех ходов. Main Target можно менять каждый ход.</p>
    ${st.plan.turns > 1 ? turnStrip() : ''}
    <div class="boards ${f.guild ? 'guild' : ''}" style="--width:${w}">
      <div><div class="mapLabel">Отряд <small>→</small></div><div class="board">${friends}</div></div>
      <div><div class="mapLabel">Босс <small>${active} Parts</small></div><div class="board">${boss}</div></div>
    </div>
    <div class="mapLegend"><span class="mint">◇ Range</span><span class="gold">◆ Weak Point</span><span>${icon('target', 14)} Main Target</span></div>
    <div class="brushes">${group('brush', { weak: 'Weak Point', normal: 'Normal', empty: 'Убрать', aim: 'Main Target' }, paint)}</div>
    <div class="brushInfo">${paint === 'weak' ? field('brush.n', 'Weak Point DMG', weakBonus, 1, 10000, '%') : ''}
      <p class="note">${{ weak: 'Нажмите на клетку, чтобы задать бонус. Повторное нажатие снимает его.', normal: 'Добавьте часть босса без бонуса или сбросьте Weak Point.', empty: 'Скройте клетки, по которым нельзя попасть.', aim: 'Выберите Main Target для текущего героя. Нажмите повторно для Auto.' }[paint]}</p></div>
    ${
      a
        ? `<div class="skill mapReadout"><div class="section"><b>${esc(a.c.hero)} · ${a.s.mode === 'skill' ? esc(a.c.name) : a.s.mode === 'basic' ? 'Basic Attack' : 'Пропуск'}</b>
      ${btn('autoAim', f.aim[st.pick] >= 0 ? 'Auto Target ' + icon('reset', 13) : a.c.target === 'skip' ? 'Auto · Skip' : 'Auto · Front', 'link')}</div>
      <div class="note">${a.reason ? '<span class="fallback">' + esc(a.reason) + ' → Basic Attack' + '</span>' : ''}${
        !f.enabled
          ? 'Сейчас используются простые цели. Включите расчёт по клеткам или измените поле.'
          : [
              area?.perSummon
                ? area.perSummon
                    .map((hits, j) => esc(a.c.summons[j].name) + ' · ' + hits.map(cell).join(', '))
                    .join('<br>')
                : area?.hits.length
                  ? 'Range · ' + area.hits.map(cell).join(', ')
                  : '',
              friendly ? 'Buff · ' + esc(units.join(', ') || '—') : '',
              'DMG · ' + num(a.avg),
            ]
              .filter(Boolean)
              .join('<br>')
      }</div></div>`
        : ''
    }
    ${summonCenters(a, f, cell)}
    ${f.enabled ? fold('DMG по частям босса', t.cells.map((k, i) => `<div class="partLine"><b>${cell(k)}</b><span>${f.cells[k] ? '+' + f.cells[k] + '%' : 'Normal'}</span><small>Chain ${t.chains[i]}</small><b>${num(sum(t.rows, (x) => (x.cell === k ? x.avg : 0)))}</b></div>`).join(''), 'parts') : ''}`;
}
function placeUnit(i, k) {
  const f = frame();
  const j = f.positions.indexOf(k);
  if (j >= 0) f.positions[j] = f.positions[i];
  f.positions[i] = k;
  st.pick = i;
  st.formation.enabled = true;
}
function setPattern(value) {
  const f = st.formation;
  const guild = value === 'guild' || (value !== 'standard' && f.guild);
  const preset = newFormation(guild);
  if (['full', 'single'].includes(value)) {
    preset.cells.fill(value === 'single' ? -1 : 0);
    if (value === 'single') preset.cells[guild ? 10 : 4] = 0;
  }
  for (const entry of [f, ...st.plan.frames]) {
    if (!entry) continue;
    delete entry.summonCenters;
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
    case 'turns':
      setTurns(i);
      break;
    case 'turn':
      if (i >= p.turns) setTurns(i + 1);
      selectedTurn = i;
      break;
    case 'turnLog':
      log(i, 0, modal.open ? logScope : view);
      return true;
    case 'teamLog':
      log(selectedTurn, 0, 'team');
      return true;
    case 'resetIncoming':
      delete frame().incoming;
      break;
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
    case 'keepBasic':
      p.moves[i][selectedTurn] = 'basic';
      break;
    case 'copyTurn': {
      const before = structuredClone(st);
      p.frames[selectedTurn] = structuredClone(frame(selectedTurn - 1));
      p.moves.forEach((m) => (m[selectedTurn] = m[selectedTurn - 1] || 'auto'));
      render();
      undoAfterChange('Скопирован ход ' + selectedTurn, before);
      return true;
    }
    case 'unit': {
      const slot = frame().positions.indexOf(i);
      if (st.team[slot]) st.pick = slot;
      else if (current()) placeUnit(st.pick, i);
      else message('Сначала выберите персонажа');
      break;
    }
    case 'boardReset':
      setPattern(f.guild ? 'guild' : 'standard');
      break;
    case 'autoAim':
      frame().aim[st.pick] = -1;
      break;
    case 'brush':
      paint = arg;
      break;
    case 'zone': {
      const { aim } = frame(),
        { cells } = f;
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
              for (const center of e.summonCenters || [])
                if (center && !alliedSummon(db[center.id]))
                  center.cells = center.cells.map((k) => (k === i ? -1 : k));
              const targets = e.aim;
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
  if (cmd === 'zone') document.querySelector(`.boss[data-a="zone:${i}"]`).classList.add('painted');
  if (cmd === 'turn') document.querySelector('#turnNav .on').focus({ preventScroll: true });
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
  else if (group === 'summonAnchor') {
    const i = st.pick;
    const c = battle.turns[selectedTurn].party[i].c;
    const centers = (frame().summonCenters ??= Array(5).fill(null));
    if (centers[i]?.id !== c.id) centers[i] = { id: c.id, cells: c.summons.map(() => -1) };
    centers[i].cells[Number(key)] = value === '-1' ? -1 : Number(value.slice(4));
  } else if (group === 'play') {
    const i = Number(key),
      base = st.team[i],
      id = value === 'auto' ? base.id : value;
    const wait = battle.turns[selectedTurn].party[i].cooldowns[id];
    if (wait && !(value === 'auto' && base.mode !== 'skill')) {
      message('Cooldown · ' + wait + ' Turns');
    } else {
      st.plan.moves[i][selectedTurn] = value;
      if (db[value] && value !== base.id) st.profiles[value] ??= costumeSlot(st, db, i, value);
    }
  } else if (group === 'plan' && key === 'stride') st.plan.stride = Number(value);
  else if (group === 'plan' && key === 'rampage') st.plan.rampage = value;
  else return false;
  render();
  return true;
}

// Move the board piece as a whole, with identical behaviour for touch, pen and mouse.
function cancelUnitMove() {
  const m = allyDrag;
  if (!m) return;
  allyDrag = null;
  m.tile.classList.remove('moving');
  m.board.classList.remove('placing');
  m.target?.classList.remove('landing');
  m.token?.remove();
  if (m.tile.hasPointerCapture(m.pointer)) m.tile.releasePointerCapture(m.pointer);
}
document.addEventListener('pointerdown', (e) => {
  const tile = e.target.closest('.unit[data-occupied="true"]');
  if (!tile || !e.isPrimary || e.button !== 0 || allyDrag) return;
  const slot = frame().positions.indexOf(Number(tile.dataset.cell));
  if (!st.team[slot]) return;
  allyDrag = { tile, slot, board: tile.closest('.board'), x: e.clientX, y: e.clientY, pointer: e.pointerId };
  tile.setPointerCapture(e.pointerId);
});
document.addEventListener('pointermove', (e) => {
  const m = allyDrag;
  if (!m || m.pointer !== e.pointerId) return;
  if (!m.token) {
    if (Math.hypot(e.clientX - m.x, e.clientY - m.y) < 5) return;
    const c = battle.turns[selectedTurn].party[m.slot].c;
    m.token = document.createElement('div');
    m.token.className = 'moveToken ' + c.element;
    m.token.setAttribute('aria-hidden', 'true');
    m.token.innerHTML = portrait(c) + '<b>' + esc(c.hero) + '</b><small></small>';
    document.body.append(m.token);
    m.tile.classList.add('moving');
    m.board.classList.add('placing');
  }
  m.token.style.left = clamp(e.clientX, 70, innerWidth - 70) + 'px';
  m.token.style.top = clamp(e.clientY, 70, innerHeight - 10) + 'px';
  const tile = document.elementFromPoint(e.clientX, e.clientY)?.closest('.unit');
  m.target?.classList.remove('landing');
  m.target = tile && tile !== m.tile && m.board.contains(tile) ? tile : null;
  m.target?.classList.add('landing');
  const to = Number(m.target?.dataset.cell);
  const other = st.team[frame().positions.indexOf(to)];
  m.token.querySelector('small').textContent = !m.target
    ? 'Выберите клетку'
    : other
      ? 'Обмен · ' + db[other.id].hero
      : 'На ' + cellName(to, st.formation.guild ? 5 : 4);
});
document.addEventListener('pointerup', (e) => {
  const m = allyDrag;
  if (!m || m.pointer !== e.pointerId) return;
  cancelUnitMove();
  if (!m.token) return;
  if (m.target && m.tile.isConnected) placeUnit(m.slot, Number(m.target.dataset.cell));
  // Replace the source node before the synthetic click following pointerup.
  render();
});
for (const evt of ['pointercancel', 'lostpointercapture'])
  document.addEventListener(evt, (e) => {
    if (e.pointerId === allyDrag?.pointer) cancelUnitMove();
  });
window.addEventListener('blur', cancelUnitMove);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') cancelUnitMove();
});
