'use strict';
// Each slot describes one action. Catalog records contain no executable code.

const ELEMENTS = {
  fire: 'Fire',
  water: 'Water',
  wind: 'Wind',
  light: 'Light',
  dark: 'Dark',
  none: 'Neutral',
};
const STRONG = { fire: 'wind', wind: 'water', water: 'fire', light: 'dark', dark: 'light' };
const TYPES = {
  normal: 'Normal DMG',
  fixed: 'Fixed DMG',
  pure: 'Pure DMG',
  hp: 'Enemy Max HP',
  hpShield: 'Max HP + Energy Guard',
  constant: 'Constant DMG',
};
const KEYS = {
  ignoreEvade: 'Ignore Evasion',
  hit: 'Hit',
  dot: 'DoT',
  atk: 'ATK',
  matk: 'MATK',
  cr: 'Crit Rate',
  cd: 'Crit DMG',
  prop: 'Property DMG',
  amp: 'Augmentation',
  vuln: 'Vulnerability',
  downDEF: 'DEF Reduction',
  downMDEF: 'Magic Resistance Reduction',
  chain: 'Chain Reinforcement',
  step: 'Chain DMG',
  guard: 'Energy Guard',
  downATK: 'ATK Reduction',
  downMATK: 'MATK Reduction',
  focus: 'Concentrated Fire',
  dispel: 'Remove Barrier',
  dispelGuard: 'Remove Energy Guard',
  cleanVuln: 'Remove Vulnerability',
  cleanDots: 'Remove DoT',
  removeStat: 'Remove Stat Reinforcement',
  cleanBleed: 'Remove Bleed',
  mark: 'Nightmare',
  collision: 'Knockback',
  counter: 'Counter',
  status: 'Debuff',
  buffState: 'Buff',
  debuffState: 'Debuff',
  summon: 'Summon',
  retention: 'Chain Retention',
  extendEnemy: 'Extend Debuffs',
  extendSelf: 'Extend Buffs',
};
const FILTERS = {
  all: 'All',
  physical: 'Physical',
  basic: 'Basic Attack',
  magic: 'Magic',
  dot: 'DoT',
  summon: 'Summon',
  ...ELEMENTS,
};
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
// Protect exact integer boundaries from floating point drift without rounding
// otherwise valid fractional damage up at large values.
const floor = (v) => Math.floor(+v.toPrecision(15));
const sum = (list, fn) => list.reduce((s, item) => s + fn(item), 0);
const boost = (v) => Math.max(0, 1 + v / 100);
const blankTotals = () => ({ avg: 0, min: 0, max: 0 });
function addTo(t, h) {
  for (const k of ['avg', 'min', 'max']) t[k] += h[k];
}
function newSlot(c) {
  return {
    id: c.id,
    ...c.base,
    prop: 50,
    guard: 0,
    amp: 0,
    lvl: 5,
    pots: c.potential.map(() => true),
    burst: 0,
    mode: 'skill',
    summon: true,
    changes: {},
    stacks: 0,
    taken: 0,
    received: 0,
    extraSP: 0,
    weak: 0,
    marks: 0,
    buffs: 0,
    initialDots: 0,
    clean: 0,
    coverage: 0,
    exclude: [],
    bonusChain: 0,
    pierce: 0,
  };
}
function defaults(data) {
  const team = ['Helena_2', 'Diana_1', 'Eclipse_2', 'Levia_1', 'Loen_2'].map((id, i) => ({
    ...newSlot(data[id]),
    power: [1310, 1290, 1720, 1850, 2100][i],
    hp: [6300, 8100, 5700, 4650, 5400][i],
    cr: [10, 10, 12, 15, 12][i],
    cd: [170, 180, 405, 460, 525][i],
    prop: [50, 50, 65, 70, 80][i],
  }));
  return {
    team,
    pick: 4,
    enemy: {
      element: 'wind',
      hp: 1000000,
      def: 30,
      mres: 40,
      barrier: 0,
      guard: 0,
      weak: 0,
      chain: 0,
      targets: 1,
      power: 1500,
      powerBuff: 0,
      magic: false,
      dot: false,
      focus: false,
      bleed: 0,
      debuffs: 0,
      evade: 0,
      crRes: 0,
      cdRes: 0,
      main: true,
      collision: false,
    },
    mods: {
      atk: 0,
      matk: 0,
      cr: 0,
      cd: 0,
      prop: 0,
      amp: 0,
      vuln: 0,
      phys: 0,
      mag: 0,
      dot: 0,
      downDEF: 0,
      downMDEF: 0,
      step: 10,
      chain: 0,
      final: 0,
      disadvantage: 50,
      hpCap: 50000,
      atkCap: 100000,
      ticks: 1,
      sp: 15,
    },
    profiles: {},
    formation: newFormation(),
    plan: newPlan(),
  };
}
function resolve(c, s) {
  if (s.mode !== 'skill')
    return {
      sp: 0,
      cd: 0,
      resource: [],
      effects:
        s.mode === 'basic'
          ? [{ key: 'hit', to: 'enemy', type: 'normal', value: 100, hits: 1, when: 'start' }]
          : [],
    };
  const v = { ...c.levels[s.lvl] },
    pots = c.potential.filter((_, i) => s.pots[i]);
  for (const u of [...pots, ...c.burst.slice(0, s.burst)]) {
    for (const [k, d] of Object.entries(u.delta)) v[k] = (v[k] || 0) + d;
  }
  const effects = [];
  c.effects.forEach((effect, index) => {
    if (effect.summoned && !s.summon) return;
    if ((effect.plus && !pots.some((x) => x.plus)) || effect.burst > s.burst) return;
    const e = { ...effect, index };
    for (const k of [
      'value',
      'alt',
      'guard',
      'hits',
      'per',
      'count',
      'threshold',
      'mult',
      'fallback',
      'maxCounter',
      'takenLimit',
      'triggerDuration',
      'triggerLimit',
      'duration',
    ]) {
      if (typeof e[k] === 'string') e[k] = v[e[k]] ?? 0;
    }
    const edit = s.changes[index];
    if (edit?.off) return;
    if (edit)
      for (const k of ['value', 'hits', 'alt', 'per', 'guard']) if (Number.isFinite(edit[k])) e[k] = edit[k];
    // Custom HP + Energy Guard effects expose one per-level coefficient.
    // Built-in effects can specify separate multipliers for the two terms.
    if (e.type === 'hpShield') e.guard ??= e.value;
    effects.push(e);
  });
  const resource = (c.resource || [])
    .filter((r) => (!r.plus || pots.some((x) => x.plus)) && !(r.burst > s.burst))
    .map((r) => ({
      ...r,
      duration: typeof r.duration === 'string' ? v[r.duration] : r.duration,
      n: typeof r.n === 'string' ? v[r.n] : r.n,
    }));
  return {
    resource,
    values: v,
    sp: Math.max(0, v.SP) + (s.summon ? c.summonSP || 0 : 0),
    cd: Math.max(0, v.CD),
    effects,
  };
}
// Row-major cells. The ally field faces right. X = 0 on the boss is the front column.
const MAX_SP = 20;
const MAX_TARGETS = 81; // The manual target count remains independent of the board.
const PATTERNS = typeof module === 'undefined' ? gameRanges : require('./ranges.json');
function newFormation(guild = false) {
  return {
    enabled: false,
    guild,
    positions: guild ? [7, 12, 11, 13, 17] : [1, 5, 4, 6, 9],
    aim: [-1, -1, -1, -1, -1],
    cells: guild
      ? [100, -1, -1, -1, 0, -1, 0, 0, 0, -1, 0, 0, 100, 100, -1, -1, 0, 0, 0, -1, 100, -1, -1, -1, 0]
      : [-1, -1, 100, 0, 0, 200, 100, 0, -1, -1, 100, 0],
  };
}
function newPlan() {
  return {
    turns: 1,
    stride: 2,
    regen: 6,
    rampage: 'action',
    basic: 1,
    frames: [],
    moves: Array.from({ length: 5 }, () => []),
  };
}
// Visual order maps to stable team slots. Effects and cooldowns follow their owners.
function frameFor(state, turn) {
  return (
    state.plan?.frames?.[turn] ?? {
      order: state.team.map((_, i) => i),
      positions: state.formation?.positions,
      aim: state.formation?.aim,
    }
  );
}
function cellName(index, width) {
  return String.fromCharCode(65 + (index % width)) + (1 + Math.floor(index / width));
}
function shapeCells(code, anchor, width, height) {
  return PATTERNS[code].flatMap(([dx, dy]) => {
    const x = (anchor % width) + dx,
      y = Math.floor(anchor / width) + dy;
    return x >= 0 && x < width && y >= 0 && y < height ? [y * width + x] : [];
  });
}
function targetsFor(state) {
  const f = state.formation;
  return f?.enabled
    ? f.cells.flatMap((v, i) => (v >= 0 ? [i] : []))
    : Array.from({ length: state.enemy.targets }, (_, i) => i);
}
function rangeCode(c, s) {
  if (s.mode !== 'skill') return '007';
  let code = c.range || '007';
  c.potential.forEach((v, i) => {
    if (s.pots[i] && v.range) code = v.range;
  });
  for (const v of c.burst.slice(0, s.burst)) if (v.range) code = v.range;
  return code;
}
function activeSummons(c, s) {
  return s.summon && s.mode === 'skill' ? c.summons || [] : [];
}
function rangePattern(c, s) {
  const summons = activeSummons(c, s);
  if (!summons.length) return PATTERNS[rangeCode(c, s)];
  const mask = new Map();
  for (const entry of summons) for (const offset of PATTERNS[entry.range]) mask.set(String(offset), offset);
  return [...mask.values()];
}
function targeting(state, a, cells, forced = -1) {
  const { s, c, i, effects } = a,
    f = state.formation;
  if (!f?.enabled) {
    const hits = cells.slice(0, s.mode === 'basic' ? 1 : s.coverage || cells.length);
    return { hits, main: state.enemy.main ? hits[0] : -1, allies: null };
  }
  const w = f.guild ? 5 : 4,
    h = f.guild ? 5 : 3,
    pos = f.positions[i];
  const summons = activeSummons(c, s);
  const code = summons[0]?.range || rangeCode(c, s);
  const manual = f.summonCenters?.[i];
  const anchors = manual?.id === c.id && summons.length ? manual.cells : [];
  const allies = shapeCells(code, anchors[0] >= 0 ? anchors[0] : pos, w, h);
  const isOffensive = effects.some((e) => e.to === 'enemy' || e.key === 'counter');
  if (!isOffensive) return { hits: [], main: -1, allies };
  const lane = Math.floor(pos / w);
  const diff = (u) => Math.abs(lane - Math.floor(u / w));
  const nearest = cells.slice().sort((x, y) => diff(x) - diff(y) || x - y)[0];
  const row = cells.filter((x) => Math.floor(x / w) === Math.floor(nearest / w));
  const auto = row[c.target === 'skip' && row.length > 1 ? 1 : 0];
  const main = cells.includes(f.aim[i]) ? f.aim[i] : cells.includes(forced) ? forced : auto;
  if (summons.length) {
    const perSummon = summons.map((summon, j) =>
      shapeCells(summon.range, cells.includes(anchors[j]) ? anchors[j] : main, w, h).filter((k) =>
        cells.includes(k),
      ),
    );
    const hits = cells.filter((k) => perSummon.some((area) => area.includes(k)));
    return { hits, main: cells.includes(anchors[0]) ? anchors[0] : main, allies, perSummon };
  }
  const area = shapeCells(code, main, w, h);
  const hits = cells.filter((k) => area.includes(k));
  return { hits, main, allies };
}
function inRange(state, source, slot, aura = source.c.aura) {
  const f = state.formation;
  if (!f?.enabled) return true;
  if (aura) {
    const w = f.guild ? 5 : 4,
      h = f.guild ? 5 : 3;
    return shapeCells(rangeCode(source.c, source.s), f.positions[source.i], w, h).includes(f.positions[slot]);
  }
  return source.area.allies.includes(source.castPositions[slot]);
}
function plannedSlot(state, data, i, turn) {
  const base = state.team[i];
  if (!base) return null;
  const id = state.plan?.moves[i]?.[turn];
  if (!id || id === 'auto') return base;
  if (id === 'basic' || id === 'off') return { ...base, mode: id, extraSP: 0 };
  const c = data[id];
  if (!c || c.hero !== data[base.id].hero) return base;
  return costumeSlot(state, data, i, id);
}
function costumeSlot(state, data, i, id) {
  const base = state.team[i];
  if (id === base.id) return { ...base, mode: 'skill' };
  const c = data[id];
  const profile = state.profiles[id];
  return profile
    ? { ...profile, mode: 'skill' }
    : {
        ...newSlot(c),
        power: base.power,
        hp: base.hp,
        cr: base.cr,
        cd: base.cd,
        prop: base.prop,
        guard: base.guard,
        amp: base.amp,
      };
}
function actor(s, i, data) {
  if (!s) return null;
  const c = data[s.id];
  return { s, i, c, ...resolve(c, s), ...blankTotals(), rows: [], events: [], warnings: [] };
}
function runBattle(state, data) {
  const { team, enemy, mods } = state;
  const plan = state.plan || newPlan(),
    cells = targetsFor(state);
  const session = {
    cells,
    plan,
    time: 0,
    round: 0,
    sp: clamp(mods.sp, 0, MAX_SP),
    bossHP: enemy.hp + enemy.guard,
    bossGuard: enemy.guard,
    ready: new Map(),
    resources: [],
    fields: new Map(),
    allies: team.map(() => []),
    reactions: [],
    focus: -1,
    focusUntil: 0,
  };
  const party = team.map((s, i) => actor(s, i, data));
  const summary = {
    ...blankTotals(),
    party,
    turns: [],
    rows: [],
    sp: 0,
    restored: 0,
    shortfall: 0,
    warnings: [],
    cells,
  };
  for (let turn = 0; turn < plan.turns; turn++) {
    session.round = turn;
    session.time = turn * plan.stride;
    if (turn) session.sp = clamp(session.sp + plan.regen, 0, MAX_SP);
    const r = runTurn(state, data, session);
    session.sp = r.remaining;
    summary.turns.push(r);
    addTo(summary, r);
    for (const a of r.party.filter(Boolean)) {
      const p = party[a.i];
      addTo(p, a);
      for (const row of a.rows) p.rows.push(row);
      p.events.push(...a.events);
      p.warnings = [...new Set([...p.warnings, ...a.warnings])];
      if (!turn) {
        p.cost = a.cost;
        p.gain = a.gain;
        p.area = a.area;
      }
    }
    // Legal custom skills can exceed the JS argument limit on large groups.
    for (const row of r.rows) summary.rows.push(row);
    summary.warnings = [...new Set([...summary.warnings, ...r.warnings])];
    summary.sp += r.sp;
    summary.restored += r.restored;
    summary.shortfall = Math.max(summary.shortfall, r.shortfall);
    summary.remaining = r.remaining;
    summary.chains = r.chains;
    summary.health = r.health;
    summary.bossHP = r.bossHP;
  }
  return summary;
}
const lasts = (time, duration) => (duration < 0 ? Infinity : time + Math.max(1, duration || 1));
// Reserve just enough SP to execute the remaining scheduled actions. Refunds
// cannot be spent before the action that grants them. Reapply the cap when
// Rampage creates room for refunds that would otherwise have been lost.
function settleRampage(participants, result, timing) {
  let reserve = 0;
  for (let i = participants.length - 1; i >= 0; i--) {
    const a = participants[i];
    if (a.rampage === 0) {
      const free = Math.max(0, a.available - a.cost - reserve);
      a.rampage = timing === 'planned' ? Math.min(free, Math.max(0, result.start - result.sp)) : free;
      a.cost += a.rampage;
      result.sp += a.rampage;
    }
    reserve = a.cost + Math.max(0, reserve - (a.refund || 0));
  }
  result.remaining = result.start;
  result.restored = 0;
  for (const a of participants) {
    a.available = result.remaining;
    result.remaining -= a.cost;
    a.gain = clamp(a.refund || 0, 0, MAX_SP - result.remaining);
    result.remaining += a.gain;
    result.restored += a.gain;
  }
}

function runTurn(state, data, session) {
  const { round, time, plan, cells, ready } = session;
  const frame = frameFor(state, round);
  const party = state.team.map((_, i) => {
    const s = plannedSlot(state, data, i, round);
    const response = frame.incoming?.[i];
    return actor(
      s && response
        ? { ...s, taken: response.taken ?? s.taken, received: response.received ?? s.received }
        : s,
      i,
      data,
    );
  });
  state = {
    ...state,
    formation: {
      ...state.formation,
      positions: frame.positions,
      aim: frame.aim,
      summonCenters: frame.summonCenters,
    },
  };
  const participants = frame.order.map((i) => party[i]).filter(Boolean);
  const order = participants.filter((a) => a.s.mode !== 'off');
  const result = {
    ...blankTotals(),
    round,
    time,
    party,
    order: frame.order,
    rows: [],
    chains: [],
    cells,
    start: session.sp,
    sp: 0,
    restored: 0,
    remaining: session.sp,
    shortfall: 0,
    health: [],
    warnings: [],
  };
  const warn = (a, msg) => {
    if (!a.warnings.includes(msg)) {
      a.warnings.push(msg);
      result.warnings.push(a.c.hero + ' · ' + msg);
    }
  };

  let focusCell = session.focusUntil > time ? session.focus : -1;
  session.resources = session.resources.filter((r) => r.until > time);
  // SP & cooldown checks use the effective range and the actual action chosen for this turn.
  // Capture legal choices at this exact point, including earlier cooldown reductions.
  // Keep Next-Attacking Ally effects together, skipping supports and passes.
  const attacks = (a) => a.effects.some((e) => e.key === 'hit');
  const nextAttacker = (a) => order.slice(order.indexOf(a) + 1).find(attacks);
  let pendingReduction = 0;
  function reduceCooldown(a) {
    for (const [id, at] of ready) if (data[id].hero === a.c.hero) ready.set(id, at - pendingReduction);
    pendingReduction = 0;
  }
  for (const a of participants) {
    // An attacker can be selected straight from Skip or a support costume.
    // Preview the reduction per candidate, consuming it only for the real action.
    a.cooldowns = Object.fromEntries(
      [...ready]
        .filter(([id, at]) => data[id].hero === a.c.hero && at > time)
        .map(([id, at]) => {
          const eligible = pendingReduction && attacks(resolve(data[id], costumeSlot(state, data, a.i, id)));
          return [id, at - time - (eligible ? pendingReduction : 0)];
        })
        .filter(([, left]) => left > 0),
    );
    if (pendingReduction && attacks(a)) reduceCooldown(a);
    a.available = result.remaining;
    if (a.s.mode === 'off') {
      a.cost = a.gain = 0;
      continue;
    }
    a.requested = a.s.id;
    a.castPositions = frame.positions;
    a.area = targeting(state, a, cells, focusCell);
    const costModifiers = session.resources.filter((r) => r.owners.includes(a.i) && r.kind !== 'end');
    const offset = sum(costModifiers, (r) => r.delta);
    const rampage = a.resource.some((r) => r.kind === 'rampage');
    const skillCost = a.s.mode === 'skill' ? Math.max(0, a.sp + offset) + (rampage ? 0 : a.s.extraSP) : 0;
    const cost = skillCost + sum(a.resource, (r) => (r.kind === 'use' ? r.n : 0));
    const wait = a.cooldowns[a.c.id] || 0;
    a.reason = '';
    if (a.s.mode === 'skill' && (wait || result.remaining < cost)) {
      a.reason = wait ? 'Cooldown · ' + wait + ' Turns' : 'SP · ' + result.remaining + ' / ' + cost;
      // A support without a usable skill becomes the next attacker too.
      if (pendingReduction) reduceCooldown(a);
      const basic = { ...a.s, mode: 'basic', extraSP: 0 };
      Object.assign(a, { s: basic }, resolve(a.c, basic));
      a.area = targeting(state, a, cells, focusCell);
    }
    const skill = a.s.mode === 'skill';
    a.cost = skill ? cost : 0;
    a.gain = skill ? 0 : plan.basic;
    const targets = a.area.hits.length,
      hits = sum(a.effects, (e) => (e.key === 'hit' ? e.hits : 0));
    let reduction = 0;
    // A cleanse affects the planned SP of subsequent skills immediately.
    // The corresponding status count is computed at execution, before removal.
    if (a.effects.some((e) => e.absorb)) {
      session.resources = session.resources.filter(
        (r) =>
          r.kind !== 'costUp' ||
          !r.owners.some((i) => inRange(state, a, i) && !a.s.exclude.includes(party[i].c.hero)),
      );
    }
    a.appliedResources = [];
    for (const r of a.resource) {
      if (r.kind === 'rampage') {
        a.rampage = 0;
        continue;
      }
      if (r.kind === 'use') continue;
      if (r.kind === 'cdNext') {
        pendingReduction += r.n;
      } else if (r.kind === 'cdTargets') reduction += r.n * targets;
      else if (r.kind === 'cdTaken' || r.kind === 'taken')
        continue; // Resolved after the team's actions
      else if (['discount', 'costTargets', 'costUp', 'costDown', 'end'].includes(r.kind)) {
        const owners =
          r.kind === 'discount'
            ? party
                .filter((x) => x && inRange(state, a, x.i) && !a.s.exclude.includes(x.c.hero))
                .map((x) => x.i)
            : [a.i];
        const delta = r.kind === 'costUp' ? r.n : r.kind === 'costTargets' ? -r.n * targets : -r.n;
        session.resources = session.resources.filter((v) => v.id !== a.c.id || v.kind !== r.kind);
        const modifier = { ...r, owners, delta, id: a.c.id, until: lasts(time, r.duration) };
        session.resources.push(modifier);
        a.appliedResources.push(modifier);
      } else a.gain += r.n * (r.kind === 'hits' ? Math.max(1, hits) * targets : 1);
    }
    if (skill) ready.set(a.c.id, time + Math.max(0, a.cd - reduction) + 1);
    a.cooldown = skill ? Math.max(0, a.cd - reduction) : 0;
    const focus = a.effects.find((e) => e.key === 'focus');
    if (focus && a.area.main >= 0) {
      session.focus = focusCell = a.area.main;
      session.focusUntil = lasts(time, focus.duration);
    }
    for (const e of a.effects)
      if (e.key === 'extendEnemy' && !e.own && a.area.hits.includes(focusCell) && session.focusUntil > time)
        session.focusUntil += e.value;
    result.sp += a.cost;
    result.remaining -= a.cost;
    result.shortfall = Math.max(result.shortfall, -result.remaining);
    a.refund = a.gain;
    a.gain = clamp(a.refund, 0, MAX_SP - result.remaining);
    result.remaining += a.gain;
    result.restored += a.gain;
  }
  if (participants.some((a) => a.rampage === 0)) settleRampage(participants, result, plan.rampage);

  return executeTurn(state, session, result, order, nextAttacker, warn);
}

// Allies carry one set of effects independently of the cells they attack.
// Enemy effects, DoT and Chain belong to a cell. Resolve a hit across its
// entire range before triggering any "after first hit" or "after hit" effects.
function executeTurn(state, session, result, order, nextAttacker, warn) {
  const { enemy: b, mods: g } = state;
  const { cells, time, round, plan, allies } = session;
  const { party } = result;
  const shared = state.formation?.enabled;
  const multi = plan.turns > 1;
  let now = time;
  const alive = (z) => z.until > now;
  const fields = cells.map((cell, target) => {
    const prev = session.fields.get(cell);
    const f = {
      cell,
      target,
      rows: [],
      weakPoint: shared ? state.formation.cells[cell] : b.weak,
      chain: round ? prev.retained : b.chain,
      manualVuln: prev?.manualVuln ?? true,
      dispelled: prev?.dispelled ?? false,
      powerBuff: prev?.powerBuff ?? b.powerBuff ?? 0,
      barrier: prev?.barrier ?? b.barrier,
      guard: prev?.guard ?? b.guard,
      lost: prev?.lost || 0,
      bleedBase: prev?.bleedBase ?? b.bleed,
      active: prev?.active.filter(alive) ?? [],
      dots: prev?.dots.filter(alive) ?? [],
      marks: prev?.marks.filter(alive) ?? [],
    };
    session.fields.set(cell, f);
    return f;
  });
  for (let i = 0; i < allies.length; i++) allies[i] = allies[i].filter(alive);
  if (!round)
    for (const a of party)
      if (a?.s.initialDots)
        allies[a.i].push({
          key: 'debuffState',
          label: 'Incoming DoT',
          source: a,
          owner: a.i,
          index: 'initialDots',
          harmful: true,
          dotCount: a.s.initialDots,
          n: 0,
          until: Infinity,
        });
  session.reactions = session.reactions.filter(alive);
  const targetFields = (a) => a.area.hits.map((cell) => session.fields.get(cell)).filter(Boolean);
  const isMain = (a, f) => a.area.main === f?.cell;
  const focus = (f) => b.focus || f.active.some((z) => z.key === 'focus' && alive(z));
  const hasDot = (f) => !!(f.bleedBase || b.dot || f.dots.some(alive));
  const stacksOfBleed = (f) =>
    f.bleedBase + sum(f.dots, (d) => (alive(d) && d.e.dot === 'bleed' ? d.stacks : 0));
  const vulnerable = (f) =>
    (f.manualVuln && g.vuln + g.mag + g.phys + g.dot > 0) ||
    f.active.some((z) => z.key === 'vuln' && alive(z));
  function allyEffects(i) {
    return allies[i].filter((z) => alive(z) && (!z.aura || inRange(state, z.source, i, true)));
  }
  function buffs(a, f, dot = false, magic = a.c.magic) {
    const valid = (z) =>
      (!z.filter ||
        z.filter === 'all' ||
        z.filter === a.c.element ||
        z.filter === (magic ? 'magic' : 'physical') ||
        (dot && z.filter === 'dot') ||
        (!dot && z.filter === 'basic' && a.s.mode === 'basic') ||
        (z.filter === 'summon' && a.effects.some((e) => e.summoned))) &&
      (!z.limit || (z.limit === 'under' ? (f?.chain || 0) <= z.threshold : (f?.chain || 0) >= z.threshold));
    const list = allyEffects(a.i).filter(valid);
    if (f) for (const z of f.active) if (alive(z) && valid(z)) list.push(z);
    return list;
  }
  const total = (list, key) => sum(list, (z) => (z.key === key ? z.n : 0));
  const atk = (a, list) =>
    floor(a.s.power * boost((a.c.magic ? g.matk : g.atk) + total(list, a.c.magic ? 'matk' : 'atk')));
  const gain = (a, f) => 1 + g.chain + a.s.bonusChain + total(buffs(a, f), 'chain');
  const statKeys = ['atk', 'matk', 'cr', 'cd', 'prop'];
  const weakening = ['downATK', 'downMATK', 'downDEF', 'downMDEF'];
  // A single icon can change two stats. Numerical filters affect damage,
  // not whether the icon exists. Domain fields aren't unit statuses.
  function grouped(list) {
    const unique = new Map();
    for (const z of list) {
      if (z.domain || !alive(z)) continue;
      const key = z.group || z;
      if (!unique.has(key)) unique.set(key, z);
    }
    return [...unique.values()];
  }
  const effectName = (z) => z.source.c.hero + ' · ' + (z.label || KEYS[z.key]);
  function buffNames(a) {
    const names = grouped(allyEffects(a.i).filter((z) => !z.harmful)).map(effectName);
    for (const k of [...statKeys, 'amp', 'chain']) if (g[k] > 0) names.push(KEYS[k]);
    if (a.s.amp > 0) names.push('Augmentation · ' + a.c.hero);
    if (a.s.guard > 0) names.push('Energy Guard');
    if (a.s.bonusChain > 0) names.push('Chain Reinforcement');
    return names;
  }
  function debuffNames(f) {
    const names = grouped(f.active.filter((z) => z.key !== 'focus')).map(effectName);
    if (focus(f)) names.push('Concentrated Fire');
    for (const m of f.marks) if (alive(m)) names.push(m.a.c.hero + ' · Nightmare');
    for (const d of f.dots) if (alive(d)) names.push(d.a.c.hero + ' · ' + dotName(d.e));
    if (b.dot) names.push('DoT');
    if (f.bleedBase > 0) names.push('Bleed');
    if (g.downDEF > 0) names.push('DEF Reduction');
    if (g.downMDEF > 0) names.push('Magic Resistance Reduction');
    if (f.manualVuln) {
      if (g.vuln > 0) names.push('Vulnerability');
      if (g.phys > 0) names.push('Physical Vulnerability');
      if (g.mag > 0) names.push('Magic Vulnerability');
      if (g.dot > 0) names.push('DoT Vulnerability');
    }
    return names;
  }
  const countBuffs = (a) => buffNames(a).length + a.s.buffs;
  const debuffs = (f) => debuffNames(f).length + b.debuffs;
  function check(test, a, e, f) {
    switch (test) {
      case 'isMainTarget':
        return isMain(a, f);
      case 'chainMulti':
        return (f.chain + gain(a, f)) % e.threshold === 0;
      case 'chainOver':
        return f.chain + gain(a, f) >= e.threshold;
      case 'chainUnder':
        return f.chain + gain(a, f) <= e.threshold;
      case 'chainOver6':
        return f.chain + gain(a, f) >= 6;
      case 'isUnderTarget':
        return focus(f);
      case 'targetIsATK':
        return !b.magic;
      case 'debuffCountThreshold':
        return debuffs(f) >= e.threshold;
      case 'buffCountThreshold':
        return countBuffs(a) >= e.threshold;
      case 'hitTargetUnderDot':
        return targetFields(a).some(hasDot);
      case 'isUnderDot':
        return hasDot(f);
      case 'isVulnerability':
        return vulnerable(f);
      case 'stateStackAtLeast':
        return a.acceleration >= e.threshold;
      case 'hasStatBuffs':
        return a.statsAtStart;
      case 'noStatBuffs':
        return !a.statsAtStart;
      case 'hasAugmentationBuffs':
        return a.ampAtStart;
      case 'noAugmentationBuffs':
        return !a.ampAtStart;
      default:
        return false;
    }
  }
  function units(a, e, f) {
    switch (e.test) {
      case 'perTarget':
        return a.area.hits.length;
      case 'perBuff':
        return countBuffs(a);
      case 'perDebuff':
        return e.absorb ? a.absorbed : debuffs(f);
      case 'perMarkTarget':
        return (
          a.s.marks + fields.filter((x) => x.active.some((z) => z.key === 'ignoreEvade' && alive(z))).length
        );
      case 'perStatWeakeningTarget':
        return (
          a.s.weak +
          fields.filter(
            (x) =>
              g.downDEF || g.downMDEF || x.active.some((z) => weakening.includes(z.key) && z.n && alive(z)),
          ).length +
          allies.filter((list) => list.some((z) => z.weakening && alive(z))).length
        );
      case 'perCostSp':
        return e.spSource === 'rampage' ? a.rampage : a.cost;
      case 'perHitTargetDot':
        return sum(
          targetFields(a),
          (x) => x.dots.filter(alive).length + Number(b.dot) + Number(x.bleedBase > 0),
        );
      case 'perStatusTotal':
        return a.s.id === 'Valze_1'
          ? sum(allyEffects(a.i), (z) => (z.group === 'Bloodfever' ? z.stacks : 0))
          : stacksOfBleed(f);
      default:
        return e.count ?? 1;
    }
  }
  function amount(a, e, f) {
    const n = e.value ?? 0;
    if (e.reduce) return (isMain(a, f) ? e.alt : n) - e.per * a.area.hits.length;
    if (e.alt != null) return check(e.test, a, e, f) ? e.alt : n;
    if (e.per == null) return n;
    const count = units(a, e, f);
    if (e.test === 'perStatusTotal') return count ? count * e.per : e.fallback || 0;
    return n + e.per * Math.min(e.max ?? Infinity, count * (e.mult ?? 1));
  }
  function scaling(a, e, f, coef) {
    if (e.per == null && e.test !== 'debuffCountThreshold') return null;
    const statuses =
      e.test === 'perBuff'
        ? buffNames(a)
        : ['perDebuff', 'debuffCountThreshold'].includes(e.test)
          ? debuffNames(f)
          : [];
    const extra = e.test === 'perBuff' ? a.s.buffs : b.debuffs;
    if (extra && ['perDebuff', 'perBuff', 'debuffCountThreshold'].includes(e.test))
      statuses.push((e.test === 'perBuff' ? 'Other Buffs' : 'Other Debuffs') + ' × ' + extra);
    const count = e.test === 'debuffCountThreshold' ? debuffs(f) : units(a, e, f);
    const label = {
      perDebuff: 'Debuff',
      perBuff: 'Buff',
      perCostSp: 'SP',
      perTarget: 'Targets',
      perStatusTotal: a.s.id === 'Valze_1' ? 'Bloodfever' : 'Bleed',
      debuffCountThreshold: 'Debuff',
    }[e.test];
    const base = e.test === 'perStatusTotal' ? 0 : e.reduce && isMain(a, f) ? e.alt : e.value;
    return { label, count, base, coef, per: e.per, reduce: e.reduce, threshold: e.threshold, statuses };
  }
  function recipients(a, e) {
    if (e.to === 'next') {
      const next = nextAttacker(a);
      return next ? [next] : [];
    }
    if (e.to !== 'team') return [a];
    // Ordinary buffs attach at cast time. Aura recipients are evaluated from
    // live positions on every turn, even if they started outside the area.
    return party.filter(
      (x) =>
        x && !a.s.exclude.includes(x.c.hero) && (!e.area || e.aura || a.c.aura || inRange(state, a, x.i)),
    );
  }
  function applyStatus(a, e, list, f, owner, increment) {
    const same = (z) => z.source.c.id === a.c.id && z.index === e.index;
    const pos = list.findIndex(same);
    const old = pos >= 0 && alive(list[pos]) ? list[pos] : null;
    let n = 0,
      stacks = 1;
    if (e.stacking) {
      const delta = increment ?? units(a, e, f) * (e.mult ?? 1);
      if (!delta) return;
      const initial = old?.stacks ?? (e.test && e.test !== 'perHitTargetDot' ? 0 : a.s.stacks);
      stacks = Math.min(e.max ?? 99, initial + delta);
      n = e.per != null ? (e.value ?? 0) + e.per * stacks : e.value * stacks;
    } else if (e.test === 'targetIsLight') n = owner.c.element === 'light' ? e.alt : e.value;
    else n = amount(a, e, f);
    if (e.key === 'guard' && e.from !== 'ownHP')
      n = floor((n * (e.from === 'power' ? atk(a, buffs(a, f)) : a.s.hp)) / 100);
    if (e.healing && list.some((z) => z.healImmune && alive(z))) return;
    if (e.healImmune) for (let j = list.length - 1; j >= 0; j--) if (list[j].healing) list.splice(j, 1);
    const filter = e.altFilter && check(e.test, a, e, f) ? e.altFilter : e.filter;
    const z = {
      ...e,
      n,
      stacks,
      filter,
      source: a,
      owner: owner?.i,
      until: lasts(now, e.duration),
      harmful: e.key === 'debuffState',
      aura: !!(e.aura || (a.c.aura && e.area)),
    };
    const current = list.findIndex(same);
    if (current === -1) list.push(z);
    else list[current] = z;
    if (!a.events.some((v) => v.index === e.index))
      a.events.push({ index: e.index, key: e.key, n, to: e.to, when: e.when, filter });
  }
  function extendAlly(a, e) {
    for (const z of allyEffects(a.i)) {
      if (z.harmful || z.aura || z.domain) continue;
      z.until += e.value;
      if (z.resource) {
        const r = z.resource;
        // A shared discount can be extended for one recipient only.
        if (r.owners.length > 1) {
          r.owners = r.owners.filter((i) => i !== a.i);
          z.resource = { ...r, owners: [a.i], until: z.until };
          session.resources.push(z.resource);
        } else r.until = z.until;
      }
    }
    for (const r of session.reactions) if (r.source.i === a.i && alive(r)) r.until += e.value;
  }
  function applyEnemy(a, e, f, increment) {
    if ((e.main && !isMain(a, f)) || (e.if && !check(e.if, a, e, f))) return;
    switch (e.key) {
      case 'dispel':
      case 'dispelGuard':
        if (e.key === 'dispel') f.barrier = 0;
        if (e.allBuffs) {
          f.dispelled = true;
          f.powerBuff = 0;
        }
        if (shared) {
          session.bossHP = Math.max(0, session.bossHP - session.bossGuard);
          session.bossGuard = 0;
        } else f.guard = 0;
        return;
      case 'removeStat':
        f.powerBuff = 0;
        return;
      case 'extendEnemy':
        for (const z of [...f.active, ...f.dots, ...f.marks]) {
          if (alive(z) && !z.domain && (!e.own || (z.source || z.a).i === a.i)) z.until += e.value;
        }
        return;
      case 'cleanVuln':
        f.manualVuln = false;
        f.active = f.active.filter((z) => z.key !== 'vuln' || z.domain);
        return;
      case 'cleanBleed':
        f.bleedBase = 0;
        f.dots = f.dots.filter((d) => d.e.dot !== 'bleed');
        return;
      case 'mark':
        f.marks = f.marks.filter((m) => m.a.c.id !== a.c.id);
        f.marks.push({ a, e, until: lasts(now, e.duration) });
        return;
      default:
        applyStatus(a, e, f.active, f, null, increment);
    }
  }
  function apply(a, when, targets, only = null, increment) {
    for (const e of only ? [only] : a.effects) {
      if (e.when !== when || ['hit', 'dot', 'collision', 'counter', 'summon'].includes(e.key)) continue;
      if (e.to === 'enemy') {
        for (const f of e.domain ? fields : targets) applyEnemy(a, e, f, increment);
        continue;
      }
      const main = session.fields.get(a.area.main);
      if (e.if && !check(e.if, a, e, main)) continue;
      if (e.key === 'extendSelf') {
        extendAlly(a, e);
        continue;
      }
      const owners = recipients(a, e);
      if (e.key === 'cleanDots') {
        for (const owner of owners) allies[owner.i] = allies[owner.i].filter((z) => !z.dotCount);
        continue;
      }
      if (e.absorb) {
        a.absorbed = a.s.clean;
        for (const owner of owners) {
          const removed = allyEffects(owner.i).filter((z) => z.harmful && z.removable !== false);
          a.absorbed += sum(grouped(removed), (z) => z.dotCount || 1);
          allies[owner.i] = allies[owner.i].filter((z) => !removed.includes(z));
        }
      }
      for (const owner of owners) applyStatus(a, e, allies[owner.i], main, owner, increment);
    }
  }
  const dotName = (e) => (e.dot ? e.dot[0].toUpperCase() + e.dot.slice(1) : 'DoT');
  function applyDot(a, e, f, hits) {
    const same = (d) => d.a.c.id === a.c.id && d.e.index === e.index;
    const old = f.dots.find(same);
    f.dots = f.dots.filter((d) => !same(d));
    const stacks = e.stacking
      ? Math.min(e.max || 99, (old?.stacks ?? a.s.stacks) + Math.max(1, hits))
      : e.hits || 1;
    const left = e.hitLimit == null ? null : e.hitLimit - hits;
    if (left != null && left <= 0) return;
    f.dots.push({ a, e, stacks, left, until: lasts(now, e.duration) });
  }
  // Acceleration gains the largest Chain increase of one hit once, regardless
  // of area. Each group of newly acquired stacks keeps its own expiry.
  function addAcceleration(owner, trigger, inc) {
    const { source, e } = trigger;
    const list = allies[owner];
    const start = sum(list, (z) => (z.group === e.group && alive(z) ? z.stacks : 0));
    const stacks = Math.min(inc, e.max - start);
    if (stacks <= 0) return;
    const until = lasts(now, e.duration);
    const current = list.find((z) => z.group === e.group && z.until === until);
    if (current) {
      current.stacks += stacks;
      current.n += stacks * e.value;
    } else list.push({ ...e, owner, source, stacks, n: stacks * e.value, until });
  }
  function remember(a, e, duration, limit) {
    const id = a.c.id + '-' + (e.kind || e.index);
    session.reactions = session.reactions.filter((x) => x.id !== id);
    const trigger = { id, source: a, e, left: limit ?? Infinity, until: lasts(time, duration) };
    session.reactions.push(trigger);
    return trigger;
  }
  function addMarker(a, id, owner, label, duration, harmful = false, resource = null) {
    if (!duration) return;
    const index = 'state-' + id;
    const list = allies[owner];
    const old = list.findIndex((z) => z.source.c.id === a.c.id && z.index === index);
    if (old !== -1) list.splice(old, 1);
    list.push({
      key: harmful ? 'debuffState' : 'buffState',
      label,
      harmful,
      source: a,
      index,
      n: 0,
      resource,
      owner,
      until: lasts(time, duration),
    });
  }
  function arm(a) {
    for (const e of a.effects) {
      if (e.when === 'gain' && e.triggerDuration) {
        const trigger = remember(a, e, e.triggerDuration);
        addMarker(a, e.index, a.i, 'Acceleration', e.triggerDuration);
        if (!allyEffects(a.i).some((z) => z.group === e.group)) addAcceleration(a.i, trigger, a.s.stacks);
      }
      if (e.when === 'react') remember(a, e, e.triggerDuration, e.triggerLimit);
      if (e.key === 'counter') {
        remember(a, e, e.duration, e.maxCounter);
        addMarker(a, e.index, a.i, 'Counter', e.duration);
      }
    }
    for (const r of a.resource)
      if (['taken', 'cdTaken'].includes(r.kind)) {
        remember(a, r, r.duration);
        if (r.kind === 'taken') addMarker(a, r.kind, a.i, 'SP Recovery', r.duration);
      }
    for (const r of a.appliedResources || []) {
      const label = {
        discount: 'SP Cost Reduction',
        costTargets: 'SP Cost Reduction',
        costUp: 'SP Cost Increase',
        costDown: 'SP Cost Reduction',
        end: 'SP Recovery',
      }[r.kind];
      for (const i of r.owners) addMarker(a, r.kind, i, label, r.duration, r.kind === 'costUp', r);
    }
    a.acceleration = sum(allyEffects(a.i), (z) => (z.when === 'gain' ? z.stacks : 0));
  }
  function strike(a, e, f, label, coef) {
    const { cell, target, weakPoint, chain, manualVuln, barrier } = f;
    const { s, c } = a,
      dot = e.key === 'dot',
      fromEnemy = e.from === 'atk' || e.from === 'matk',
      magic = fromEnemy ? e.from === 'matk' : c.magic,
      list = buffs(a, f, dot, magic),
      type = e.alternateType && check(e.test, a, e, f) ? e.alternateType : e.type;
    const direct = type === 'fixed' || type === 'pure',
      physical = !magic,
      mitigation = direct ? 0 : barrier;
    let power = atk(a, list);
    if (fromEnemy)
      power =
        b.magic === magic
          ? floor(b.power * boost(f.powerBuff - total(list, magic ? 'downMATK' : 'downATK')))
          : 0;
    if (e.from === 'received') power = party[a.i].s.received;
    if (type === 'hp') power = Math.min(g.hpCap, b.hp);
    if (type === 'hpShield') power = Math.min(g.hpCap, s.hp);
    if (type !== 'hp' && type !== 'hpShield' && e.from !== 'received') power = Math.min(g.atkCap, power);
    const shield =
      s.guard +
      sum(list, (z) => (z.key === 'guard' ? (z.from === 'ownHP' ? floor((s.hp * z.n) / 100) : z.n) : 0));
    const base =
      type === 'constant'
        ? coef
        : floor((power * coef) / 100) + (e.guard ? floor((shield * e.guard) / 100) : 0);
    const res = direct
      ? 0
      : clamp(
          (physical
            ? b.def - g.downDEF - total(list, 'downDEF')
            : b.mres - g.downMDEF - total(list, 'downMDEF')) - s.pierce,
          0,
          90,
        );
    const strong = STRONG[c.element] === b.element,
      weak = !strong && STRONG[b.element] === c.element;
    const elem = strong ? s.prop + g.prop + total(list, 'prop') : weak ? -g.disadvantage : 0;
    const amp = g.amp + s.amp + total(list, 'amp');
    const vuln =
      type === 'fixed'
        ? 0
        : (manualVuln ? g.vuln + (physical ? g.phys : g.mag) + (dot ? g.dot : 0) : 0) + total(list, 'vuln');
    const canCrit = type !== 'fixed' && type !== 'constant';
    const rawCrit = s.cr + g.cr + total(list, 'cr') - b.crRes;
    const crit = canCrit ? clamp(rawCrit, 0, 100) : 0;
    // Excess Crit Rate converts into Crit DMG after all rate modifiers.
    const overflow = canCrit ? Math.round(Math.max(0, rawCrit - 100) * 600) / 100 : 0;
    const cd = canCrit ? Math.max(0, s.cd + g.cd + total(list, 'cd') + overflow - b.cdRes) : 0;
    const step = g.step + total(list, 'step');
    const hitChance =
      dot ||
      (s.id === 'Wiggle_1' && s.mode === 'skill') ||
      e.summoned ||
      list.some((z) => z.key === 'ignoreEvade')
        ? 1
        : 1 - (f.dispelled ? 0 : b.evade) / 100;
    function damage(isCrit) {
      if (type === 'constant') return Math.max(1, floor(coef * boost(-mitigation)));
      let v = floor(base * boost(isCrit ? cd : 0) * boost(-res) * boost(-mitigation) * boost(amp + vuln));
      v = floor(v * boost(elem));
      v = v * boost(chain * step);
      if (weakPoint) v = floor(v * boost(weakPoint));
      return base > 0 || dot ? Math.max(1, floor(v * boost(g.final))) : 0;
    }
    const min = damage(false),
      max = damage(type !== 'fixed'),
      avg = (min + ((max - min) * crit) / 100) * hitChance;
    const applied = list.filter((z) => {
      if (!z.n || type === 'constant') return false;
      switch (z.key) {
        case 'atk':
        case 'matk':
          return z.key === (physical ? 'atk' : 'matk') && !['hp', 'hpShield'].includes(type) && !e.from;
        case 'prop':
          return strong;
        case 'cr':
        case 'cd':
          return type !== 'fixed';
        case 'downDEF':
        case 'downMDEF':
          return !direct && z.key === (physical ? 'downDEF' : 'downMDEF');
        case 'vuln':
          return type !== 'fixed';
        case 'guard':
          return !!e.guard;
        case 'downATK':
        case 'downMATK':
          return z.key === 'down' + e.from?.toUpperCase();
        case 'amp':
        case 'chain':
        case 'step':
        case 'ignoreEvade':
          return true;
        default:
          return false;
      }
    });
    const row = {
      target,
      cell,
      weakPoint,
      round,
      phase: now,
      label,
      scaling: scaling(a, e, f, coef),
      hero: c.hero,
      costume: s.mode === 'basic' ? 'Basic Attack' : c.name,
      guardPower: e.guard ? shield : 0,
      guardCoef: e.guard || 0,
      i: a.i,
      chain,
      step,
      power,
      coef,
      base,
      res,
      barrier: mitigation,
      targetBarrier: barrier,
      fromEnemy: fromEnemy ? e.from.toUpperCase() : null,
      enemyPowerBuff: fromEnemy && magic === b.magic ? f.powerBuff : 0,
      elem,
      vuln,
      amp,
      crit,
      rawCrit,
      overflow,
      cd,
      type,
      min,
      max,
      avg,
      hitChance,
      sources: applied.map(
        (z) =>
          z.source.c.hero +
          ' · ' +
          KEYS[z.key] +
          ' +' +
          z.n +
          (z.key === 'chain' || (z.key === 'guard' && z.from !== 'ownHP') ? '' : '%'),
      ),
    };

    f.rows.push(row);
    addTo(party[a.i], row);
    addTo(result, row);
    if (shared) {
      session.bossGuard = Math.max(0, session.bossGuard - avg);
      session.bossHP = Math.max(0, session.bossHP - avg);
    } else {
      const absorbed = Math.min(avg, f.guard);
      f.guard -= absorbed;
      f.lost += avg - absorbed;
    }
  }
  for (const a of order) {
    const { s, effects } = a;
    const targets = targetFields(a);
    const collision = effects.find((e) => e.key === 'collision');
    const hitsOn = collision ? targets.filter((f) => isMain(a, f)) : targets;
    const before = allyEffects(a.i);
    a.statsAtStart =
      statKeys.some((k) => g[k] > 0) || before.some((z) => statKeys.includes(z.key) && z.n > 0);
    a.ampAtStart = !!(s.amp || g.amp || before.some((z) => z.key === 'amp' && z.n > 0));
    if (effects.some((e) => e.domain)) {
      for (let i = 0; i < allies.length; i++) allies[i] = allies[i].filter((z) => !z.domain);
      for (const f of fields) f.active = f.active.filter((z) => !z.domain);
    }
    arm(a);
    apply(a, 'start', hitsOn);
    if (effects.some((e) => e.summoned)) warn(a, 'Summon действует сразу с параметрами владельца.');
    if (
      effects.some((e) => e.key === 'counter' || e.when === 'react') ||
      a.resource.some((r) => ['taken', 'cdTaken'].includes(r.kind))
    )
      warn(a, 'Реакции после действий отряда зависят от Hits Taken.');
    if (collision) warn(a, 'Knockback DMG доступен в режиме простых целей при включённом столкновении.');
    let hits = 0;
    for (const e of effects) {
      if (e.key !== 'hit') continue;
      for (let h = 0; h < e.hits; h++) {
        ++hits;
        let highestGain = 0;
        const connected = [];
        const summon = e.summoned ? a.c.summons?.[h] : null;
        const mask = a.area.perSummon?.[h];
        for (const f of hitsOn) {
          if (mask && !mask.includes(f.cell)) continue;
          if ((e.main && !isMain(a, f)) || (e.if && !check(e.if, a, e, f))) continue;
          const inc = gain(a, f);
          strike(a, e, f, 'Hit ' + hits + (summon ? ' · ' + summon.name : ''), Math.max(0, amount(a, e, f)));
          for (const m of f.marks) if (alive(m)) strike(m.a, m.e, f, 'Nightmare', m.e.value);
          f.chain += inc;
          highestGain = Math.max(highestGain, inc);
          if (f.dots.some((d) => d.left != null))
            f.dots = f.dots.filter((d) => d.left == null || --d.left > 0);
          connected.push(f);
        }
        if (!connected.length) continue;
        if (hits === 1) {
          apply(a, 'first', connected);
          if (collision && !shared && fields.length > 1 && b.collision)
            strike(a, collision, fields[1], 'Knockback', collision.value);
        }
        for (const dot of effects)
          if (dot.key === 'dot' && dot.perHit) for (const f of connected) applyDot(a, dot, f, 1);
        apply(a, 'each', connected);
        for (const trigger of session.reactions)
          if (trigger.source.i === a.i && trigger.e.when === 'gain' && alive(trigger))
            addAcceleration(a.i, trigger, highestGain);
      }
    }
    for (const e of effects)
      if (e.key === 'dot' && !e.perHit) {
        for (const f of hitsOn)
          if ((!e.main || isMain(a, f)) && (!e.if || check(e.if, a, e, f))) applyDot(a, e, f, hits);
      }
    apply(a, 'end', hitsOn);
    if (s.mode === 'basic' && hitsOn.length) allies[a.i] = allies[a.i].filter((z) => !z.consumeBasic);
  }

  for (const f of fields) {
    result.chains.push(f.chain);
    f.retained = Math.min(f.chain, total(f.active.filter(alive), 'retention'));
  }
  function credit(n) {
    const restored = clamp(n, 0, MAX_SP - result.remaining);
    result.restored += restored;
    result.remaining += restored;
    return restored;
  }
  function respond() {
    // Incoming attacks are manual. Resolve them after the party, so a response
    // can't fund an earlier skill or strengthen the hit that set it up.
    for (const r of session.reactions) {
      const { source: a, e } = r;
      const taken = Math.min(r.left, party[a.i].s.taken);
      if (!alive(r) || !taken || e.when === 'gain') continue;
      r.left -= taken;
      if (e.kind === 'taken') {
        party[a.i].reactiveGain = credit(e.n * taken);
      } else if (e.kind === 'cdTaken') {
        const id = a.c.id;
        session.ready.set(id, session.ready.get(id) - e.n * taken);
      } else if (e.key === 'counter') {
        const respondingTo = e.scope === 'all' ? fields : [session.fields.get(a.area.main) ?? fields[0]];
        for (let j = 0; j < taken; j++) for (const f of respondingTo) strike(a, e, f, 'Counter', e.value);
        if (!r.left)
          allies[a.i] = allies[a.i].filter((z) => !(z.source === a && z.index === 'state-' + e.index));
      } else {
        const affected =
          e.scope === 'fiendHead' ? [session.fields.get(a.area.main) ?? fields[0]] : targetFields(a);
        apply(a, 'react', affected, e, taken);
      }
    }
    session.reactions = session.reactions.filter((r) => r.left > 0 && alive(r));
    for (let i = 0; i < allies.length; i++)
      allies[i] = allies[i].filter((z) => {
        if (z.takenLimit == null) return true;
        z.takenLimit -= party[i]?.s.taken || 0;
        return z.takenLimit > 0;
      });
  }
  function tickDots() {
    for (const f of fields)
      for (const d of f.dots)
        if (alive(d)) strike(d.a, d.e, f, dotName(d.e) + ' × ' + d.stacks, d.e.value * d.stacks);
  }
  const phases = multi ? plan.stride : 1;
  for (let phase = 0; phase < phases; phase++) {
    now = time + phase;
    if (phase) for (const f of fields) f.chain = f.retained;
    if (phase === 1) respond();
    for (let tick = 0; tick < (multi ? 1 : g.ticks); tick++) tickDots();
    if (phases === 1) respond();
    credit(sum(session.resources, (r) => (r.kind === 'end' && alive(r) ? r.n : 0)));
  }
  // Keep the public damage log grouped by target, in chronological order.
  for (const f of fields) {
    for (const row of f.rows) {
      result.rows.push(row);
      party[row.i].rows.push(row);
    }
    f.rows = [];
    result.health.push(shared ? session.bossHP : Math.max(0, b.hp + f.guard - f.lost));
  }
  result.bossHP = shared ? session.bossHP : result.health[0];
  return result;
}
if (typeof module !== 'undefined')
  module.exports = {
    runBattle,
    MAX_SP,
    costumeSlot,
    newSlot,
    defaults,
    resolve,
    targetsFor,
    targeting,
    newFormation,
    newPlan,
    frameFor,
    rangeCode,
    cellName,
    plannedSlot,
  };
