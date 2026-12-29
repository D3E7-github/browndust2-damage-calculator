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
  basic: 'Basic Attack',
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
      'takenLimit',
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
    sp: Math.max(0, v.SP) + (s.id === 'Diana_3' && s.summon ? 1 : 0),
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
  const lane = Math.floor(pos / w);
  const diff = (u) => Math.abs(lane - Math.floor(u / w));
  const nearest = cells.slice().sort((x, y) => diff(x) - diff(y) || x - y)[0];
  const row = cells.filter((x) => Math.floor(x / w) === Math.floor(nearest / w));
  const auto = row[c.target === 'skip' && row.length > 1 ? 1 : 0];
  const main = cells.includes(f.aim[i]) ? f.aim[i] : cells.includes(forced) ? forced : auto;
  const area = shapeCells(code, main, w, h);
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
    acceleration: new Map(),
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

// Count distinct affected cells before each action, including cells outside
// the attacker's range. A single target with two stat reductions counts once.
function countResonance(order, session, mods) {
  const weakening = new Set(['downDEF', 'downMDEF', 'downATK', 'downMATK']);
  const weakened = new Set(mods.downDEF || mods.downMDEF ? session.cells : []);
  const marked = new Set();
  for (const [cell, field] of session.fields) {
    for (const effect of field.active) {
      if (effect.until <= session.time) continue;
      if (weakening.has(effect.key) && effect.n) weakened.add(cell);
      if (effect.key === 'ignoreEvade') marked.add(cell);
    }
  }
  for (const a of order) {
    a.weakened = weakened.size + a.s.weak;
    a.marked = marked.size + a.s.marks;
    for (const e of a.effects) {
      const set = weakening.has(e.key) && e.value ? weakened : e.key === 'ignoreEvade' ? marked : null;
      if (set) for (const cell of a.area.hits) if (!e.main || cell === a.area.main) set.add(cell);
    }
  }
}

function runTurn(state, data, session) {
  const { enemy: b, mods: g } = state;
  const { round, time, plan, cells, ready } = session;
  const party = state.team.map((_, i) => actor(plannedSlot(state, data, i, round), i, data));
  const frame = frameFor(state, round);
  state = { ...state, formation: { ...state.formation, positions: frame.positions, aim: frame.aim } };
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
  const multi = plan.turns > 1;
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
    for (const r of a.resource) {
      if (r.kind === 'rampage') {
        a.rampage = 0;
        continue;
      }
      if (r.kind === 'use') continue;
      if (r.kind === 'cdNext') {
        pendingReduction += r.n;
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
    a.refund = a.gain;
    a.gain = clamp(a.refund, 0, MAX_SP - result.remaining);
    result.remaining += a.gain;
    result.restored += a.gain;
  }
  if (participants.some((a) => a.rampage === 0)) settleRampage(participants, result, plan.rampage);
  if (order.some((a) => a.effects.some((e) => ['perStatWeakeningTarget', 'perMarkTarget'].includes(e.test))))
    countResonance(order, session, g);
  const deferred = clamp(
    sum(session.resources, (r) =>
      r.kind === 'end' ? r.n * Math.min(multi ? plan.stride : 1, r.until - time) : 0,
    ),
    0,
    MAX_SP - result.remaining,
  );
  result.restored += deferred;
  result.remaining += deferred;
  // The engine visits one cell at a time. Resolve a shared shield in action
  // order, separating damage before and after the first hit of each skill.
  // Acceleration belongs to its owner. A hit covering several cells grants
  // the largest chain increase of that hit once, even when the owner moves.
  for (const a of order) {
    const trigger = a.effects.find((e) => e.when === 'gain' && e.triggerDuration);
    let record = session.acceleration.get(a.i);
    if (record) record.stacks = record.stacks.filter((x) => x.until > time);
    if (trigger) {
      const stacks = record?.stacks || [];
      if (!stacks.length && a.s.stacks) stacks.push({ n: a.s.stacks, until: lasts(time, trigger.duration) });
      record = { trigger, source: a, until: lasts(time, trigger.triggerDuration), stacks };
      session.acceleration.set(a.i, record);
    }
    if (record) {
      a.acceleration = sum(record.stacks, (x) => x.n);
      if (record.until > time) a.chainGains = [];
    }
  }
  const shared = state.formation?.enabled;
  const damageByStage = Array(order.length * 2 + 1).fill(0);
  let dispelStage = Infinity;
  // Every boss part has its own debuffs, chain and DoT clock.
  for (let target = 0; target < cells.length; target++) {
    const cell = cells[target],
      prev = session.fields.get(cell);
    const weakPoint = state.formation?.enabled ? state.formation.cells[cell] : b.weak;
    let stage = 0;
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
    for (const [owner, record] of session.acceleration) {
      const a = party[owner];
      if (!a) continue;
      const e = record.trigger;
      let stacks = a.acceleration ?? sum(record.stacks, (x) => (x.until > time ? x.n : 0));
      if (!stacks && !a.chainGains) continue;
      active.push({
        ...e,
        owner,
        source: record.source,
        n: Math.min(stacks, e.max) * e.value,
        until: time + plan.stride,
      });
    }
    let bleed = (prev?.bleedBase ?? b.bleed) + sum(dots, (d) => (d.e.dot === 'bleed' ? d.stacks : 0));
    let bleedBase = prev?.bleedBase ?? b.bleed;
    const focus = () => b.focus || active.some((z) => z.key === 'focus');
    const hasDot = () => bleed > 0 || otherDot || dots.length > 0;
    const isVulnerable = () =>
      (manualVuln && g.vuln + g.mag + g.phys + g.dot > 0) || active.some((z) => z.key === 'vuln');
    const groups = (list) => new Set(list.map((z) => z.group || z)).size;
    const debuffs = () =>
      extraDebuffs +
      groups(active.filter((z) => z.to === 'enemy' && z.key !== 'focus')) +
      marks.length +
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
      (!dot && z.filter === 'basic' && a.s.mode === 'basic') ||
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
          return (a.acceleration ?? a.s.stacks) > 24;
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
      if (e.per == null && !e.stacking && e.test !== 'perStatusTotal' && e.test !== 'perHitTargetDot')
        return n;
      const units = {
        perTarget: a.area.hits.length,
        perBuff: countBuffs(a),
        perDebuff: e.to === 'team' ? s.clean : debuffs(),
        perMarkTarget: a.marked,
        perStatWeakeningTarget: a.weakened,
        perCostSp: e.spSource === 'rampage' ? a.rampage : a.cost,
        perHitTargetDot: dots.length + Number(otherDot) + Number(bleedBase > 0),
        perStatusTotal:
          s.id === 'Valze_1'
            ? sum(buffs(a, true), (z) => (z.group === 'Bloodfever' && z.value ? z.n / z.value : 0))
            : bleed,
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
        if (e.key === 'dispel' || e.key === 'dispelGuard') {
          if (shared) dispelStage = Math.min(dispelStage, stage);
          if (e.key === 'dispel') barrier = 0;
          guard = 0;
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
        const owner = e.to === 'self' ? a : e.to === 'next' ? nextAttacker(a) : null;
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
      if (shared) {
        damageByStage[stage] += avg;
        return;
      }
      const absorbed = Math.min(avg, guard);
      guard -= absorbed;
      lost += avg - absorbed;
    }
    for (const [index, a] of order.entries()) {
      stage = index * 2;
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
      if (!a.chainGains) apply(a, 'gain', !connects);
      if (effects.some((e) => e.summoned)) warn(a, 'Summon действует сразу с параметрами владельца.');
      if (effects.some((e) => e.key === 'counter' || e.when === 'react'))
        warn(a, 'Реакции зависят от заданного числа входящих атак.');
      if (effects.some((e) => e.key === 'collision'))
        warn(a, 'Knockback DMG доступен в режиме простых целей при включённом столкновении.');
      const consumeBasic = (z) => !(z.consumeBasic && z.owner === a.i);
      if (!connects) {
        if (s.mode === 'basic') active = active.filter(consumeBasic);
        // A buff granted after the first hit follows allies even if their
        // targets differ from the caster's. Enemy debuffs stay on hit cells.
        if (attacks(a) && a.area.hits.length) apply(a, 'first', true);
        apply(a, 'end', true);
        continue;
      }
      let hits = 0;
      for (const e of effects.filter((e) => e.key === 'hit')) {
        for (let i = 0; i < e.hits; i++) {
          const inc = gain(a);
          strike(a, e, 'Hit ' + ++hits, Math.max(0, amount(a, e)));
          for (const m of marks) strike(m.a, m.e, 'Nightmare', m.e.value);
          if (a.chainGains) a.chainGains[hits - 1] = Math.max(a.chainGains[hits - 1] || 0, inc);
          chain += inc;
          if (dots.some((d) => d.left != null)) dots = dots.filter((d) => d.left == null || --d.left > 0);
          if (hits === 1) {
            stage++;
            apply(a, 'first');
          }
          apply(a, 'each');
          for (const z of active)
            if (z.source.i === a.i && z.when === 'gain' && (!z.triggerDuration || a.chainGains))
              z.n = Math.min(z.max * z.value, z.n + inc * z.value);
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
          const left = e.hitLimit == null ? null : e.hitLimit - hits;
          if (left != null && left <= 0) continue;
          dots.push({ a, e, stacks, left, until: lasts(time, e.duration) });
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
      if (s.mode === 'basic') active = active.filter(consumeBasic);
    }

    stage = order.length * 2;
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

    // Hits Taken represents the response after the allied phase.
    active = active.filter((z) => {
      if (z.triggerDuration) return false;
      if (z.takenLimit == null) return true;
      z.takenLimit -= party[z.owner]?.s.taken || 0;
      return z.takenLimit > 0;
    });
    session.fields.set(cell, { manualVuln, barrier, guard, active, dots, marks, lost, retained, bleedBase });
    result.chains.push(lastChain);
    if (!shared) result.health.push(Math.max(0, b.hp + guard - lost));
  }
  for (const a of order) {
    if (!a.chainGains?.length) continue;
    const record = session.acceleration.get(a.i);
    record.stacks.push({ n: sum(a.chainGains, (x) => x), until: lasts(time, record.trigger.duration) });
  }
  if (shared) {
    for (const [stage, dmg] of damageByStage.entries()) {
      if (stage === dispelStage) {
        session.bossHP -= session.bossGuard;
        session.bossGuard = 0;
      }
      session.bossGuard = Math.max(0, session.bossGuard - dmg);
      session.bossHP = Math.max(0, session.bossHP - dmg);
    }
    result.bossHP = session.bossHP;
    result.health = cells.map(() => result.bossHP);
  } else result.bossHP = result.health[0];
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
