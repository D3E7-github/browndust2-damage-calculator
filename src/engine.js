'use strict';
// Each slot describes one action. Catalog records contain no executable code.
const ELEMENTS = {
  fire: 'Огонь',
  water: 'Вода',
  wind: 'Ветер',
  light: 'Свет',
  dark: 'Тьма',
  none: 'Нейтральная',
};
const STRONG = { fire: 'wind', wind: 'water', water: 'fire', light: 'dark', dark: 'light' };
const TYPES = {
  normal: 'Обычный',
  fixed: 'Фиксированный',
  pure: 'Чистый',
  hp: 'От HP цели',
  hpShield: 'От HP и щита',
  constant: 'Константа',
};
const KEYS = {
  ignoreEvade: 'Отмена уклонения',
  hit: 'Удар',
  dot: 'Периодический урон',
  atk: 'ATK',
  matk: 'MATK',
  cr: 'Шанс крита',
  cd: 'Крит. урон',
  prop: 'Урон стихии',
  amp: 'Усиление урона',
  vuln: 'Уязвимость',
  downDEF: 'Снижение DEF',
  downMDEF: 'Снижение M.RES',
  chain: 'Цепи за удар',
  step: 'Урон за цепь',
  guard: 'Энергощит',
  downATK: 'Снижение ATK',
  downMATK: 'Снижение MATK',
  focus: 'Фокус',
  dispel: 'Снятие барьера',
  cleanVuln: 'Снятие уязвимости',
  cleanBleed: 'Снятие кровотечения',
  mark: 'Кошмар',
  collision: 'Столкновение',
  counter: 'Контратака',
  status: 'Дебафф',
  summon: 'Призыв',
};
const FILTERS = {
  all: 'Все',
  physical: 'Физический',
  magic: 'Магический',
  dot: 'DoT',
  summon: 'Призыв',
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
    .map((r) => ({ ...r, n: typeof r.n === 'string' ? v[r.n] : r.n }));
  return {
    resource,
    sp: Math.max(0, v.SP) + (s.id === 'Diana_3' && s.summon ? 1 : 0),
    cd: Math.max(0, v.CD),
    effects,
  };
}
function runBattle(state, data) {
  const { enemy: b, mods: g } = state;
  const party = state.team.map(
    (s, i) =>
      s && {
        s,
        i,
        c: data[s.id],
        ...resolve(data[s.id], s),
        ...blankTotals(),
        rows: [],
        events: [],
        warnings: [],
      },
  );
  const order = party.filter((a) => a && a.s.mode !== 'off');
  const result = {
    ...blankTotals(),
    party,
    rows: [],
    chains: [],
    sp: 0,
    restored: 0,
    remaining: g.sp,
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
  // SP estimates keep casts in the requested order, even when resources run out.
  let discount = 0,
    deferred = 0;
  for (const a of order) {
    const hits = sum(a.effects, (e) => (e.key === 'hit' ? e.hits : 0));
    const targets = Math.min(a.s.coverage || b.targets, b.targets);
    a.cost = Math.max(0, a.sp - discount) + a.s.extraSP;
    a.gain = 0;
    for (const r of a.resource) {
      if (r.kind === 'discount') discount += r.n;
      else if (r.kind === 'use') a.cost += r.n;
      else if (r.kind === 'end') deferred += r.n;
      else
        a.gain +=
          r.n * (r.kind === 'hits' ? Math.max(1, hits) * targets : r.kind === 'taken' ? a.s.taken : 1);
    }
    result.sp += a.cost;
    result.remaining -= a.cost;
    result.shortfall = Math.max(result.shortfall, -result.remaining);
    result.remaining += a.gain;
    result.restored += a.gain;
  }
  result.restored += deferred;
  result.remaining += deferred;
  // Separate target states allow main/secondary effects to diverge without a map.
  for (let target = 0; target < b.targets; target++) {
    const main = target === 0 && b.main;
    let manualVuln = true,
      chain = b.chain,
      barrier = b.barrier,
      focus = b.focus,
      guard = b.guard,
      bleed = b.bleed;
    let active = [],
      dots = [],
      marks = [],
      lost = 0,
      otherDot = b.dot,
      extraDebuffs = b.debuffs;
    const hasDot = () => bleed > 0 || otherDot || dots.length > 0;
    const isVulnerable = () =>
      (manualVuln && g.vuln + g.mag + g.phys + g.dot > 0) || active.some((z) => z.key === 'vuln');
    const groups = (list) => new Set(list.map((z) => z.group || z)).size;
    const debuffs = () =>
      extraDebuffs +
      groups(active.filter((z) => z.to === 'enemy')) +
      dots.length +
      Number(otherDot) +
      Number(focus) +
      Number(b.bleed > 0);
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
          (z.to === 'enemy' ||
            (z.to === 'team' && !z.source.s.exclude.includes(a.c.hero)) ||
            z.owner === a) &&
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
          return focus;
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
      if (e.reduce) return (main ? e.alt : n) - e.per * Math.min(s.coverage || b.targets, b.targets);
      const units = {
        perTarget: s.coverage ? Math.min(b.targets, s.coverage) : b.targets,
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
    function apply(a, when) {
      for (const e of a.effects) {
        if (
          e.when !== when ||
          ['hit', 'dot', 'mark', 'collision', 'counter', 'summon'].includes(e.key) ||
          (e.main && !main) ||
          (e.if && !check(e.if, a, e))
        )
          continue;
        if (e.key === 'dispel') {
          barrier = guard = 0;
          continue;
        }
        if (e.key === 'focus') {
          focus = true;
          continue;
        }
        if (e.key === 'cleanVuln') {
          manualVuln = false;
          active = active.filter((z) => z.key !== 'vuln');
          continue;
        }
        if (e.key === 'cleanBleed') {
          bleed = 0;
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
        const z = { ...e, n, filter, source: a, owner };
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
        if (b.weak) v = floor(v * boost(b.weak));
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
      a.rows.push(row);
      result.rows.push(row);
      addTo(a, row);
      addTo(result, row);
      const absorbed = Math.min(avg, guard);
      guard -= absorbed;
      lost += avg - absorbed;
    }
    for (const a of order) {
      const { s, effects } = a;
      if (s.coverage && target >= s.coverage) continue;
      if (effects.some((e) => e.key === 'collision') && target > 0) {
        if (target === 1 && b.collision) {
          const collision = effects.find((e) => e.key === 'collision');
          strike(a, collision, 'Столкновение', collision.value);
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
      apply(a, 'start');
      apply(a, 'react');
      apply(a, 'gain');
      if (effects.some((e) => e.summoned))
        warn(a, 'Призыв действует сразу после вызова с параметрами владельца.');
      if (effects.some((e) => e.key === 'counter' || e.when === 'react'))
        warn(a, 'Реакции зависят от заданного числа входящих атак.');
      if (effects.some((e) => e.key === 'collision'))
        warn(a, 'Столкновение учитывается на второй цели при включённом столкновении.');
      if (effects.some((e) => ['perCostSp', 'perStatWeakeningTarget', 'perMarkTarget'].includes(e.test)))
        warn(a, 'Проверьте счётчики в условиях навыка.');
      let hits = 0;
      for (const e of effects.filter((e) => e.key === 'hit')) {
        for (let i = 0; i < e.hits; i++) {
          const inc = gain(a);
          strike(a, e, 'Удар ' + ++hits, Math.max(0, amount(a, e)));
          for (const m of marks) strike(m.a, m.e, 'Кошмар', m.e.value);
          chain += inc;
          if (hits === 1) apply(a, 'first');
          apply(a, 'each');
          for (const z of active)
            if (z.source === a && z.when === 'gain') z.n = Math.min(z.max * z.value, z.n + inc * z.value);
        }
      }
      for (const e of effects) {
        if (e.key === 'dot') {
          const stacks = e.stacking ? Math.min(e.max || 99, s.stacks + hits) : e.perHit ? hits : e.hits || 1;
          dots.push({ a, e, stacks });
          if (e.dot === 'bleed') bleed += stacks;
        }
        if (e.key === 'mark') marks.push({ a, e });
        if (e.key === 'counter')
          for (let j = 0; j < Math.min(s.taken, e.maxCounter ?? 40); j++) strike(a, e, 'Контратака', e.value);
      }
      apply(a, 'end');
    }
    for (let i = 1; i <= g.ticks; i++)
      for (const d of dots) strike(d.a, d.e, 'DoT ' + i + ' × ' + d.stacks, d.e.value * d.stacks);
    result.chains.push(chain);
    result.health.push(Math.max(0, b.hp + guard - lost));
  }
  return result;
}
if (typeof module !== 'undefined') module.exports = { runBattle, newSlot, defaults, resolve };
