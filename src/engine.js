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
  cleanVuln: 'Remove Vulnerability',
  cleanBleed: 'Remove Bleed',
  mark: 'Nightmare',
  collision: 'Knockback',
  counter: 'Counter',
  status: 'Debuff',
  summon: 'Summon',
  retention: 'Chain Retention',
  extendEnemy: 'Extend Debuffs',
  extendSelf: 'Extend Buffs',
};
const FILTERS = {
  all: 'All',
  physical: 'Physical',
  magic: 'Magic',
  dot: 'DoT',
  summon: 'Summon',
  ...ELEMENTS,
};
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const floor = (v) => Math.floor(+v.toPrecision(14));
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
      'duration',
    ]) {
      if (typeof e[k] === 'string') e[k] = v[e[k]] ?? 0;
    }
    const edit = s.changes[index];
    if (edit?.off) return;
    if (edit)
      for (const k of ['value', 'hits', 'alt', 'per', 'guard']) if (Number.isFinite(edit[k])) e[k] = edit[k];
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
    sp: Math.max(0, v.SP) + (s.id === 'Diana_3' && s.summon ? 1 : 0),
    cd: Math.max(0, v.CD),
    effects,
  };
}
// Row-major cells. The ally field faces right. X = 0 on the boss is the front column.
const PATTERNS = typeof module === 'undefined' ? gameRanges : require('./ranges.json');
// Full Range is a separate practice board. The ally grid always uses the selected game mode.
const PRACTICE_WIDTH = 9;
const PRACTICE_CELLS = PRACTICE_WIDTH ** 2;
const PRACTICE_CENTER = Math.floor(PRACTICE_CELLS / 2);
const autoTargets = () => Array(5).fill(-1);
function bossBoard(f, setup = f) {
  return f.practice
    ? { width: PRACTICE_WIDTH, height: PRACTICE_WIDTH, cells: f.practiceCells, aim: setup.practiceAim }
    : { width: f.guild ? 5 : 4, height: f.guild ? 5 : 3, cells: f.cells, aim: setup.aim };
}
function newFormation(guild = false) {
  return {
    enabled: false,
    guild,
    positions: guild ? [7, 12, 11, 13, 17] : [1, 5, 4, 6, 9],
    aim: autoTargets(),
    practice: false,
    practiceAim: autoTargets(),
    practiceCells: Array(PRACTICE_CELLS).fill(0),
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
    basic: 1,
    strict: true,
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
      practiceAim: state.formation?.practiceAim,
    }
  );
}
function cellName(index, width) {
  return String.fromCharCode(65 + (index % width)) + (1 + Math.floor(index / width));
}
function shapeCells(code, anchor, width, height) {
  if (code === 'all') return Array.from({ length: width * height }, (_, i) => i);
  return PATTERNS[code].flatMap(([dx, dy]) => {
    const x = (anchor % width) + dx,
      y = Math.floor(anchor / width) + dy;
    return x >= 0 && x < width && y >= 0 && y < height ? [y * width + x] : [];
  });
}
function targetsFor(state) {
  const f = state.formation;
  return f?.enabled
    ? bossBoard(f).cells.flatMap((v, i) => (v >= 0 ? [i] : []))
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
function targeting(state, a, cells, forced = -1) {
  const { s, c, i, effects } = a,
    f = state.formation;
  if (!f?.enabled) {
    const hits = cells.slice(0, s.coverage || cells.length);
    return { hits, main: state.enemy.main ? hits[0] : -1, allies: null };
  }
  const w = f.guild ? 5 : 4,
    h = f.guild ? 5 : 3,
    pos = f.positions[i];
  const code = rangeCode(c, s);
  const allies = shapeCells(code, pos, w, h);
  const isOffensive = effects.some((e) => e.to === 'enemy' || e.key === 'counter');
  if (!isOffensive) return { hits: [], main: -1, allies };
  const board = bossBoard(f);
  const lane = Math.floor(pos / w);
  const diff = (u) => Math.abs(lane - Math.floor(u / w));
  let main = cells.includes(board.aim[i]) ? board.aim[i] : forced;
  if (!cells.includes(main)) {
    if (f.practice) {
      // If the centre was erased, aim at the closest remaining part.
      const mid = Math.floor(PRACTICE_WIDTH / 2);
      const distance = (k) =>
        Math.abs((k % PRACTICE_WIDTH) - mid) + Math.abs(Math.floor(k / PRACTICE_WIDTH) - mid);
      main = cells.reduce((best, k) => (distance(k) < distance(best) ? k : best));
    } else {
      const nearest = cells.slice().sort((x, y) => diff(x) - diff(y) || x - y)[0];
      const row = cells.filter((x) => Math.floor(x / w) === Math.floor(nearest / w));
      main = row[c.target === 'skip' && row.length > 1 ? 1 : 0];
    }
  }
  const area = shapeCells(code, main, board.width, board.height);
  const hits = cells.filter((k) => area.includes(k));
  return { hits, main, allies };
}
function inRange(state, source, slot) {
  const f = state.formation;
  if (!f?.enabled) return true;
  if (source.c.aura) {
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
  if (id === base.id) return { ...base, mode: 'skill' };
  const c = data[id];
  if (!c || c.hero !== data[base.id].hero) return base;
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
    sp: mods.sp,
    ready: new Map(),
    resources: [],
    fields: new Map(),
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
    if (turn) session.sp += plan.regen;
    const r = runTurn(state, data, session);
    session.sp = r.remaining;
    summary.turns.push(r);
    addTo(summary, r);
    for (const a of r.party.filter(Boolean)) {
      const p = party[a.i];
      addTo(p, a);
      p.rows.push(...a.rows);
      p.events.push(...a.events);
      p.warnings = [...new Set([...p.warnings, ...a.warnings])];
      if (!turn) {
        p.cost = a.cost;
        p.gain = a.gain;
        p.area = a.area;
      }
    }
    summary.rows.push(...r.rows);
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
function runTurn(state, data, session) {
  const { enemy: b, mods: g } = state;
  const { round, time, plan, cells, ready } = session;
  const party = state.team.map((_, i) => actor(plannedSlot(state, data, i, round), i, data));
  const frame = frameFor(state, round);
  state = {
    ...state,
    formation: {
      ...state.formation,
      positions: frame.positions,
      aim: frame.aim,
      practiceAim: frame.practiceAim ?? state.formation?.practiceAim,
    },
  };
  const order = frame.order.map((i) => party[i]).filter((a) => a && a.s.mode !== 'off');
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
  const multi = plan.turns > 1;
  let focusCell = session.focusUntil > time ? session.focus : -1;
  session.resources = session.resources.filter((r) => r.until > time);
  // SP & cooldown checks use the effective range and the actual action chosen for this turn.
  for (const a of order) {
    a.requested = a.s.id;
    a.castPositions = frame.positions;
    a.area = targeting(state, a, cells, focusCell);
    const costModifiers = session.resources.filter((r) => r.owners.includes(a.i) && r.kind !== 'end');
    const offset = sum(costModifiers, (r) => r.delta);
    const skillCost = a.s.mode === 'skill' ? Math.max(0, a.sp + offset) + a.s.extraSP : 0;
    const cost = skillCost + sum(a.resource, (r) => (r.kind === 'use' ? r.n : 0));
    const wait = Math.max(0, (ready.get(a.c.id) || 0) - time);
    a.reason = '';
    a.available = result.remaining;
    if (multi && a.s.mode === 'skill' && (wait || result.remaining < cost)) {
      a.reason = wait ? 'Cooldown · ' + wait : 'SP · ' + result.remaining + ' / ' + cost;
      if (plan.strict) {
        const basic = { ...a.s, mode: 'basic', extraSP: 0 };
        Object.assign(a, { s: basic }, resolve(a.c, basic));
        a.area = targeting(state, a, cells, focusCell);
      }
    }
    const skill = a.s.mode === 'skill';
    a.cost = skill ? cost : 0;
    a.gain = multi && !skill ? plan.basic : 0;
    const targets = a.area.hits.length,
      hits = sum(a.effects, (e) => (e.key === 'hit' ? e.hits : 0));
    let reduction = 0;
    for (const r of a.resource) {
      if (r.kind === 'use') continue;
      if (r.kind === 'cdNext') {
        const next = order[order.indexOf(a) + 1];
        if (next)
          for (const id of ready.keys())
            if (data[id].hero === next.c.hero) ready.set(id, ready.get(id) - r.n);
      } else if (r.kind === 'cdTargets') reduction += r.n * targets;
      else if (r.kind === 'cdTaken') reduction += r.n * a.s.taken;
      else if (['discount', 'costTargets', 'costUp', 'costDown', 'end'].includes(r.kind)) {
        const owners =
          r.kind === 'discount'
            ? party
                .filter((x) => x && inRange(state, a, x.i) && !a.s.exclude.includes(x.c.hero))
                .map((x) => x.i)
            : [a.i];
        const delta = r.kind === 'costUp' ? r.n : r.kind === 'costTargets' ? -r.n * targets : -r.n;
        session.resources = session.resources.filter((v) => v.id !== a.c.id || v.kind !== r.kind);
        session.resources.push({ ...r, owners, delta, id: a.c.id, until: lasts(time, r.duration) });
      } else
        a.gain +=
          r.n * (r.kind === 'hits' ? Math.max(1, hits) * targets : r.kind === 'taken' ? a.s.taken : 1);
    }
    if (skill) ready.set(a.c.id, time + Math.max(0, a.cd - reduction) + 1);
    a.cooldown = skill ? Math.max(0, a.cd - reduction) : 0;
    const focus = a.effects.find((e) => e.key === 'focus');
    if (focus && a.area.main >= 0) {
      session.focus = focusCell = a.area.main;
      session.focusUntil = lasts(time, focus.duration);
    }
    result.sp += a.cost;
    result.remaining -= a.cost;
    result.shortfall = Math.max(result.shortfall, -result.remaining);
    result.remaining += a.gain;
    result.restored += a.gain;
  }
  const deferred = sum(session.resources, (r) => (r.kind === 'end' ? r.n : 0));
  result.restored += deferred;
  result.remaining += deferred;
  // Every boss part has its own debuffs, chain and DoT clock.
  const boss = state.formation?.enabled ? bossBoard(state.formation) : null;
  for (let target = 0; target < cells.length; target++) {
    const cell = cells[target],
      prev = session.fields.get(cell);
    const weakPoint = boss ? boss.cells[cell] : b.weak;
    let main = false,
      now = time;
    let manualVuln = prev?.manualVuln ?? true,
      chain = round ? prev?.retained || 0 : b.chain,
      barrier = prev?.barrier ?? b.barrier,
      guard = prev?.guard ?? b.guard;
    let active = (prev?.active || []).filter((z) => z.until > time),
      dots = (prev?.dots || []).filter((z) => z.until > time),
      marks = (prev?.marks || []).filter((z) => z.until > time),
      lost = prev?.lost || 0,
      otherDot = b.dot,
      extraDebuffs = b.debuffs;
    let bleed = (prev?.bleedBase ?? b.bleed) + sum(dots, (d) => (d.e.dot === 'bleed' ? d.stacks : 0));
    let bleedBase = prev?.bleedBase ?? b.bleed;
    const focus = () => b.focus || active.some((z) => z.key === 'focus');
    const hasDot = () => bleed > 0 || otherDot || dots.length > 0;
    const isVulnerable = () =>
      (manualVuln && g.vuln + g.mag + g.phys + g.dot > 0) || active.some((z) => z.key === 'vuln');
    const groups = (list) => new Set(list.map((z) => z.group || z)).size;
    const debuffs = () =>
      extraDebuffs +
      groups(active.filter((z) => z.to === 'enemy')) +
      dots.length +
      Number(otherDot) +
      Number(focus()) +
      Number(bleedBase > 0);
    const matches = (z, a, dot) =>
      !z.filter ||
      z.filter === 'all' ||
      z.filter === a.c.element ||
      z.filter === (a.c.magic ? 'magic' : 'physical') ||
      (dot && z.filter === 'dot') ||
      (z.filter === 'summon' && a.effects.some((e) => e.summoned));
    function buffs(a, dot = false) {
      return active.filter(
        (z) =>
          (z.since ?? 0) <= now &&
          z.until > now &&
          (z.to === 'enemy' ||
            (z.to === 'team' &&
              (!z.area || inRange(state, z.source, a.i)) &&
              !z.source.s.exclude.includes(a.c.hero)) ||
            z.owner === a.i) &&
          (!z.onlyLight || a.c.element === 'light') &&
          matches(z, a, dot) &&
          (!z.limit || (z.limit === 'under' ? chain <= z.threshold : chain >= z.threshold)),
      );
    }
    const total = (list, key) => sum(list, (z) => (z.key === key ? z.n : 0));
    const atk = (a, list) =>
      floor(a.s.power * boost((a.c.magic ? g.matk : g.atk) + total(list, a.c.magic ? 'matk' : 'atk')));
    const countBuffs = (a) => a.s.buffs + groups(buffs(a).filter((z) => z.to !== 'enemy'));
    const gain = (a) => 1 + g.chain + a.s.bonusChain + total(buffs(a), 'chain');
    function check(test, a, e) {
      switch (test) {
        case 'isMainTarget':
          return main;
        case 'chainMulti':
          return (chain + gain(a)) % e.threshold === 0;
        case 'chainOver':
          return chain + gain(a) >= e.threshold;
        case 'chainUnder':
          return chain + gain(a) <= e.threshold;
        case 'chainOver6':
          return chain + gain(a) >= 6;
        case 'isUnderTarget':
          return focus();
        case 'targetIsATK':
          return !b.magic;
        case 'debuffCountThreshold':
          return debuffs() >= e.threshold;
        case 'buffCountThreshold':
          return countBuffs(a) >= e.threshold;
        case 'isUnderDot':
        case 'hitTargetUnderDot':
          return hasDot();
        case 'isVulnerability':
          return isVulnerable();
        case 'stateStackAtLeast':
          return a.s.stacks > 24;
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
    function amount(a, e) {
      const s = a.s,
        n = e.value;
      if (e.alt != null && !e.reduce) return check(e.test, a, e) ? e.alt : n;
      if (e.reduce) return (main ? e.alt : n) - e.per * a.area.hits.length;
      const units = {
        perTarget: a.area.hits.length,
        perBuff: countBuffs(a),
        perDebuff: e.to === 'team' ? s.clean : debuffs(),
        perMarkTarget: s.marks,
        perStatWeakeningTarget: s.weak,
        perCostSp: s.extraSP + (s.id === 'Tyr_2' ? a.sp : 0),
        perHitTargetDot: dots.length + Number(otherDot) + Number(bleed > 0),
        perStatusTotal:
          s.id === 'Valze_1' ? Math.min(20, s.stacks + (a.effects.find((x) => x.count)?.count || 0)) : bleed,
      }[e.test];
      if (e.test === 'perHitTargetDot') return n * Math.min(e.max, s.stacks + units + 1);
      if (e.test === 'perStatusTotal') return units ? units * e.per : e.fallback || 0;
      if (e.per != null)
        return n + (e.reduce ? -1 : 1) * e.per * Math.min(e.max ?? 1e6, (units || 0) * (e.mult || 1));
      if (e.stacking)
        return (
          n *
          Math.min(
            e.max ?? 1e6,
            e.when === 'react'
              ? s.taken
              : e.when === 'gain'
                ? s.stacks
                : units != null
                  ? units
                  : s.stacks + (e.count ?? 1),
          )
        );
      return n;
    }
    function apply(a, when, allyOnly = false) {
      for (const e of a.effects) {
        if (
          e.when !== when ||
          (allyOnly && e.to === 'enemy') ||
          ['hit', 'dot', 'mark', 'collision', 'counter', 'summon'].includes(e.key) ||
          (e.main && !main) ||
          (e.if && !check(e.if, a, e))
        )
          continue;
        if (e.key === 'dispel') {
          barrier = guard = 0;
          continue;
        }
        if (e.key === 'extendEnemy' || e.key === 'extendSelf') {
          if (e.key === 'extendEnemy') {
            for (const z of active)
              if (z.to === 'enemy' && (!e.own || z.source.i === a.i)) z.until += e.value;
            for (const d of [...dots, ...marks]) if (!e.own || d.a.i === a.i) d.until += e.value;
          } else {
            for (const z of buffs(a))
              if (z.to !== 'enemy') {
                if (z.to === 'team')
                  active.push({ ...z, owner: a.i, to: 'self', since: z.until, until: z.until + e.value });
                else z.until += e.value;
              }
          }
          continue;
        }
        if (e.key === 'cleanVuln') {
          manualVuln = false;
          active = active.filter((z) => z.key !== 'vuln');
          continue;
        }
        if (e.key === 'cleanBleed') {
          bleedBase = bleed = 0;
          dots = dots.filter((d) => d.e.dot !== 'bleed');
          continue;
        }
        let n = amount(a, e);
        let filter = e.altFilter && check(e.test, a, e) ? e.altFilter : e.filter;
        const owner =
          e.to === 'self'
            ? a
            : e.to === 'next'
              ? order.slice(order.indexOf(a) + 1).find((x) => x.effects.some((v) => v.key === 'hit'))
              : null;
        if (e.key === 'guard' && e.from !== 'ownHP')
          n = floor((n * (e.from === 'power' ? atk(a, buffs(a)) : a.s.hp)) / 100);
        if (e.domain) active = active.filter((z) => !z.domain || z.source === a);
        const same = (z) => z.source.c.id === a.c.id && z.index === e.index && z.owner === owner?.i;
        const old = active.find(same);
        if (e.stacking && old && !e.per && e.when !== 'gain')
          n = Math.min(e.max * e.value, old.n + n - e.value * a.s.stacks);
        active = active.filter((z) => !same(z));
        const z = { ...e, n, filter, source: a, owner: owner?.i, until: lasts(time, e.duration) };
        if (e.test === 'targetIsLight') active.push({ ...z, n: e.alt - n, onlyLight: true });
        active.push(z);
        if (target === 0) a.events.push({ key: e.key, n, to: e.to, when, filter });
      }
    }
    function strike(a, e, label, coef) {
      const { s, c } = a,
        dot = e.key === 'dot',
        list = buffs(a, dot),
        type = e.alternateType && check(e.test, a, e) ? e.alternateType : e.type;
      const direct = type === 'fixed' || type === 'pure',
        physical = !c.magic;
      let power = atk(a, list);
      if (e.from === 'atk' || e.from === 'matk')
        power = floor(b.power * boost(-total(list, e.from === 'atk' ? 'downATK' : 'downMATK')));
      if (e.from === 'received') power = s.received;
      if (type === 'hp') power = Math.min(g.hpCap, b.hp);
      if (type === 'hpShield') power = Math.min(g.hpCap, s.hp);
      if (type !== 'hp' && type !== 'hpShield') power = Math.min(g.atkCap, power);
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
      const vuln = direct
        ? 0
        : (manualVuln ? g.vuln + (physical ? g.phys : g.mag) + (dot ? g.dot : 0) : 0) + total(list, 'vuln');
      const crit =
        type === 'fixed' || type === 'constant'
          ? 0
          : clamp(s.cr + g.cr + total(list, 'cr') - b.crRes, 0, 100);
      const cd = Math.max(0, s.cd + g.cd + total(list, 'cd') - b.cdRes);
      const step = g.step + total(list, 'step');
      const hitChance =
        dot ||
        (s.id === 'Wiggle_1' && s.mode === 'skill') ||
        e.summoned ||
        active.some((z) => z.key === 'ignoreEvade')
          ? 1
          : 1 - b.evade / 100;
      function damage(isCrit) {
        if (type === 'constant') return coef;
        let v = floor(base * boost(isCrit ? cd : 0) * boost(-res) * boost(-barrier) * boost(amp + vuln));
        v = floor(v * boost(elem));
        v = v * boost(chain * step);
        if (weakPoint) v = floor(v * boost(weakPoint));
        return base > 0 ? Math.max(1, floor(v * boost(g.final))) : 0;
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
            return !direct;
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
        hero: c.hero,
        i: a.i,
        chain,
        step,
        power,
        coef,
        base,
        res,
        barrier,
        elem,
        vuln,
        amp,
        crit,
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
      party[a.i].rows.push(row);
      result.rows.push(row);
      addTo(party[a.i], row);
      addTo(result, row);
      const absorbed = Math.min(avg, guard);
      guard -= absorbed;
      lost += avg - absorbed;
    }
    for (const a of order) {
      const { s, effects } = a;
      main = a.area.main === cell;
      const connects = a.area.hits.includes(cell);
      if (effects.some((e) => e.key === 'collision') && !main) {
        if (!state.formation?.enabled && target === 1 && b.collision) {
          const collision = effects.find((e) => e.key === 'collision');
          strike(a, collision, 'Knockback', collision.value);
        }
        continue;
      }
      a.statsAtStart = !!(
        s.buffs ||
        g.atk ||
        g.matk ||
        g.cr ||
        g.cd ||
        g.prop ||
        buffs(a).some((z) => ['atk', 'matk', 'cr', 'cd', 'prop'].includes(z.key))
      );
      a.ampAtStart = !!(s.amp || g.amp || total(buffs(a), 'amp'));
      apply(a, 'start', !connects);
      apply(a, 'react', !connects);
      apply(a, 'gain', !connects);
      if (effects.some((e) => e.summoned)) warn(a, 'Summon действует сразу с параметрами владельца.');
      if (effects.some((e) => e.key === 'counter' || e.when === 'react'))
        warn(a, 'Реакции зависят от заданного числа входящих атак.');
      if (effects.some((e) => e.key === 'collision'))
        warn(a, 'Knockback DMG доступен в режиме простых целей при включённом столкновении.');
      if (effects.some((e) => ['perCostSp', 'perStatWeakeningTarget', 'perMarkTarget'].includes(e.test)))
        warn(a, 'Проверьте дополнительные условия Skill.');
      if (!connects) {
        apply(a, 'end', true);
        continue;
      }
      let hits = 0;
      for (const e of effects.filter((e) => e.key === 'hit')) {
        for (let i = 0; i < e.hits; i++) {
          const inc = gain(a);
          strike(a, e, 'Hit ' + ++hits, Math.max(0, amount(a, e)));
          for (const m of marks) strike(m.a, m.e, 'Nightmare', m.e.value);
          chain += inc;
          if (hits === 1) apply(a, 'first');
          apply(a, 'each');
          for (const z of active)
            if (z.source.i === a.i && z.when === 'gain') z.n = Math.min(z.max * z.value, z.n + inc * z.value);
        }
      }
      for (const e of effects) {
        if (e.key === 'dot') {
          const same = (d) => d.a.c.id === a.c.id && d.e.index === e.index;
          const old = dots.find(same);
          dots = dots.filter((d) => !same(d));
          if (old && old.e.dot === 'bleed') bleed -= old.stacks;
          const stacks = e.stacking
            ? Math.min(e.max || 99, (old?.stacks ?? s.stacks) + hits)
            : e.perHit
              ? hits
              : e.hits || 1;
          dots.push({ a, e, stacks, until: lasts(time, e.duration) });
          if (e.dot === 'bleed') bleed += stacks;
        }
        if (e.key === 'mark') {
          marks = marks.filter((m) => m.a.c.id !== a.c.id);
          marks.push({ a, e, until: lasts(time, e.duration) });
        }
        if (e.key === 'counter')
          for (let j = 0; j < Math.min(s.taken, e.maxCounter ?? 40); j++) strike(a, e, 'Counter', e.value);
      }
      apply(a, 'end');
    }

    const lastChain = chain;
    const retained = active.some((z) => z.key === 'retention')
      ? Math.min(chain, total(active, 'retention'))
      : 0;
    const ticks = multi ? plan.stride : g.ticks;
    for (let i = 0; i < ticks; i++) {
      if (multi) now = time + i;
      if (i && multi) chain = retained;
      for (const d of dots)
        if (now < d.until)
          strike(
            d.a,
            d.e,
            (d.e.dot ? d.e.dot[0].toUpperCase() + d.e.dot.slice(1) : 'DoT') + ' × ' + d.stacks,
            d.e.value * d.stacks,
          );
    }

    session.fields.set(cell, { manualVuln, barrier, guard, active, dots, marks, lost, retained, bleedBase });
    result.chains.push(lastChain);
    result.health.push(Math.max(0, b.hp + guard - lost));
  }
  session.damage = (session.damage || 0) + result.avg;
  result.bossHP = Math.max(
    0,
    b.hp -
      session.damage +
      Math.min(
        b.guard,
        sum([...session.fields.values()], (v) => v.guard),
      ),
  );
  return result;
}
if (typeof module !== 'undefined')
  module.exports = {
    runBattle,
    newSlot,
    defaults,
    resolve,
    targetsFor,
    bossBoard,
    shapeCells,
    PRACTICE_WIDTH,
    PRACTICE_CELLS,
    PRACTICE_CENTER,
    targeting,
    newFormation,
    newPlan,
    frameFor,
    rangeCode,
    cellName,
    plannedSlot,
  };
