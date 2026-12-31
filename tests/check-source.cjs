'use strict';
// Optional data audit. See AUDIT.md. Parse static facts only: never load or
// execute a remote JS bundle. The calculator and its normal tests are offline.
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const assert = require('node:assert/strict');
const { parse } = require('acorn');
const list = require('../src/catalog.json');
const ranges = require('../src/ranges.json');
const folder = process.argv[2];
assert.ok(folder, 'Pass a directory with the three reference files listed in AUDIT.md');
function snapshot(file) {
  const input = readFileSync(join(folder, file), 'utf8');
  const ast = parse(input, { ecmaVersion: 2024, sourceType: 'module' });
  const values = new Map();
  function read(node) {
    switch (node.type) {
      case 'ArrayExpression':
        return node.elements.map(read);
      case 'Literal':
        return node.value;
      case 'TemplateLiteral':
        if (!node.expressions.length) return node.quasis[0].value.cooked;
        break;
      case 'UnaryExpression':
        if (node.operator === '-') return -read(node.argument);
        if (node.operator === '!') return !read(node.argument);
        break;
      case 'Identifier':
        if (values.has(node.name)) return values.get(node.name);
        break;
      case 'ObjectExpression':
        return Object.fromEntries(node.properties.map((p) => [p.key.name ?? p.key.value, read(p.value)]));
    }
    throw new Error('Unsupported source data at ' + node.start + ' in ' + file);
  }
  for (const node of ast.body) {
    if (node.type === 'VariableDeclaration')
      for (const v of node.declarations) values.set(v.id.name, read(v.init));
    else if (node.type === 'ExportNamedDeclaration')
      return Object.fromEntries(node.specifiers.map((s) => [s.exported.name, values.get(s.local.name)]));
    else throw new Error('Unexpected declaration in ' + file);
  }
  throw new Error('No data in ' + file);
}
const { c: heroes, d: english, a: actions } = snapshot('db-characters-iH25qx0x.js');
const { a: summons, s: summonList } = snapshot('db-summons-UMFtAVH5.js');
const { r: shapes } = snapshot('rangeOffsets-CPy6STwm.js');
const catalog = new Map(list.map((c) => [c.id, c]));
const totals = {
  heroes: heroes.length,
  costumes: 0,
  levels: 0,
  potential: 0,
  burst: 0,
  ranges: Object.keys(ranges).length,
};
const coverage = {};
const skip = (family, id) => {
  (coverage[family] ??= []).push(id);
};
const compact = (s) => s.trim().replace(/\s+/gu, ' ');
const properties = { 火: 'fire', 水: 'water', 風: 'wind', 光: 'light', 暗: 'dark' };
assert.deepEqual(ranges, shapes);
function upgrade(u) {
  const delta = {};
  for (const item of [u, ...(u.extraEffects || [])]) {
    for (const s of item.switches || []) delta[s.target] = s.value;
    if (item.type === 'Rhombus') delta.SP = -1;
    if (item.type === 'Cooldown' && item.value) delta.CD = -Number(item.value.match(/\d+/)[0]);
  }
  if (u.spCost) delta.SP = u.spCost;
  return { delta, plus: u.type === 'Plus' };
}
function verifyEffect(c, key, o) {
  const {
    kind,
    condition: q = {},
    timing: { trigger },
    applyTarget: side,
    target,
    appliedState: status,
  } = o;
  const data = o[kind] || {};
  const context = c.id + ' / ' + key;
  const timing = {
    beforeHit: 'start',
    beforeEachHit: 'start',
    afterAction: 'end',
    afterFirstHit: 'first',
    afterEachHit: 'each',
    onAttacked: 'react',
    onOwnerHitChainGain: 'gain',
  }[trigger];
  const gate =
    q.plusSource === 'burst' ? { burst: q.plusLevel } : q.type === 'plusIsOpend' ? { plus: true } : {};
  if (o.links?.applyScope === 'primaryTarget') gate.main = true;
  if (['fiendHead', 'all'].includes(o.links?.applyScope)) gate.scope = o.links.applyScope;
  function match(key, expected, group = 'combat', rows = c.effects, action = 'key') {
    const fields = Object.entries({ ...gate, ...expected }).filter(([, v]) => v !== undefined);
    const found = rows.find((e) => e[action] === key && fields.every(([k, v]) => e[k] === v));
    assert.ok(found, context + ' expected ' + key + ' ' + JSON.stringify(Object.fromEntries(fields)));
    skip(group, context);
  }
  const marker = (label) =>
    match(
      status.stateType === 'Debuff' ? 'debuffState' : 'buffState',
      {
        label,
        duration: data.duration,
        to: target === 'self' ? 'self' : 'team',
        takenLimit: data.limitCount,
        area: target === 'range' ? true : undefined,
        removable: status.isRemovable,
      },
      'counted states',
    );
  switch (kind) {
    case 'damage': {
      const name = {
        onHit: 'hit',
        turnEndBeforeNextTurn: 'dot',
        afterFirstHit: 'collision',
        onAllyHitMarkedCell: 'mark',
        onCounterAttack: 'counter',
      }[trigger];
      const test = {
        applyDmg_main_sub: 'isMainTarget',
        applyDmg_main_sub_reduce: 'perTarget',
        applyDmg_chainOver: 'chainOver',
        applyDmg_chainUnder: 'chainUnder',
        applyDmg_chainMulti: 'chainMulti',
      }[o.legacy.fnName];
      return match(
        name,
        {
          type: data.damageType,
          hits: data.hitCount,
          value: data.value ?? data.baseValue ?? data.subValue ?? data.falseValue,
          alt: data.trueValue ?? data.mainValue,
          alternateType: data.trueDamageType,
          per: data.perValue ?? data.stackValue,
          fallback: data.fallbackValue,
          guard: data.shieldValue,
          reduce: o.mode === 'mainSubReduce' ? true : undefined,
          test: test ?? (q.type === 'plusIsOpend' ? undefined : q.type),
          threshold: q.threshold,
          duration: data.duration,
          max: data.max,
          dot: data.dotType,
          hitLimit: data.limitCount,
          perHit: data.applyTiming === 'perHit' ? true : undefined,
          from:
            data.fiendAtkType ??
            (data.counterFormulaBase === 'receivedDamageBeforeShield' ? 'received' : undefined),
          stacking: o.mode === 'stack' && data.dotType ? true : undefined,
        },
        'damage',
      );
    }
    case 'resource': {
      if (side === 'enemy') return skip('enemy SP', context);
      const type =
        data.resource === 'CD'
          ? trigger === 'onAttacked'
            ? 'cdTaken'
            : target === 'nextAllyAction'
              ? 'cdNext'
              : 'cdTargets'
          : data.scope === 'skillCost'
            ? data.operation === 'plus'
              ? 'costUp'
              : target === 'range'
                ? 'discount'
                : data.perValue
                  ? 'costTargets'
                  : 'costDown'
            : trigger === 'turnEndBeforeNextTurn'
              ? 'end'
              : trigger === 'onAttacked'
                ? 'taken'
                : data.perValue
                  ? 'hits'
                  : data.operation === 'plus'
                    ? 'gain'
                    : trigger === 'beforeActionPhase'
                      ? 'rampage'
                      : 'use';
      if (data.hitCount != null)
        assert.equal(c.effects.find((e) => e.key === 'hit')?.hits ?? 1, data.hitCount, context);
      return match(
        type,
        { n: type === 'rampage' ? undefined : (data.value ?? data.perValue), duration: data.duration },
        'SP and cooldown',
        c.resource || [],
        'kind',
      );
    }
    case 'modifier': {
      if (trigger === 'onRevive') return skip('post-revive', context);
      if (data.bucket === 'Barrier') return marker('Barrier');
      if (side === 'ally' && status.stateType === 'Debuff')
        return marker(data.statKey ? 'DEF / Magic Resistance Reduction' : 'Vulnerability');
      const k = data.statKey
        ? 'down' + data.statKey.replace('%', '')
        : {
            'ATK%': 'atk',
            'MATK%': 'matk',
            CR: 'cr',
            CDMG: 'cd',
            ADMG: 'prop',
            DMG: side === 'ally' ? 'amp' : 'vuln',
            Chain: 'chain',
            ChainDMG: 'step',
            'Shield%': 'guard',
          }[data.bucket];
      const to =
        side === 'enemy'
          ? 'enemy'
          : { range: 'team', all: 'team', nextAllyAction: 'next', self: 'self' }[target];
      const condition = {};
      if (q.type === 'under' || q.type === 'over') condition.limit = q.type;
      else if (q.type === 'statusAny') condition.if = 'isUnderTarget';
      else if (q.type && q.type !== 'plusIsOpend') {
        const coefficient = q.type.startsWith('per') || o.mode === 'boolean';
        condition[coefficient ? 'test' : 'if'] = q.type;
      }
      return match(
        k,
        {
          to,
          when: timing,
          value: data.value ?? data.falseValue ?? data.baseValue,
          alt: data.trueValue,
          per: data.stackValue,
          duration: data.duration,
          threshold: q.threshold ?? q.minStacks,
          max: data.max,
          filter:
            data.vulnerabilityType === 'basicAttack'
              ? 'basic'
              : (data.vulnerabilityType ?? data.falseVulnerabilityType),
          altFilter: data.trueVulnerabilityType,
          count: data.stackCount,
          takenLimit: data.limitType === 'hit' ? data.limitCount : undefined,
          consumeBasic: data.limitType === 'attack' ? true : undefined,
          stacking: o.mode === 'stack' ? true : undefined,
          ...condition,
        },
        'modifiers',
      );
    }
    case 'state':
      if (trigger === 'onRevive') return skip('post-revive', context);
      if (key === 'stateCounter')
        return match('counter', { duration: data.duration, maxCounter: data.limitCount });
      if (key === 'stateAcceleration') return match('atk', { when: 'gain', triggerDuration: data.duration });
      if (side === 'ally')
        return marker(
          {
            stateTaunt: 'Taunt',
            stateHealImmune: 'Heal Immunity',
            stateEvasion: 'Evasion',
            stateTargetEvasion: 'Target Evasion',
            stateOnAttackedBuff: 'On Attacked',
            stateOnAttackedBuff1: 'On Attacked · ATK',
            stateOnAttackedBuff2: 'On Attacked · Cooldown',
          }[key],
        );
      return match(
        {
          stateConcentratedFire: 'focus',
          stateSilence: 'status',
          stateChainRetention: 'retention',
          stateNightmare: 'mark',
          stateIgnoreEvasionMark: 'ignoreEvade',
        }[key],
        { value: data.value, when: timing, duration: data.duration },
      );
    case 'remove':
      if (key === 'removeModifier' && data.buckets.includes('ATK%'))
        return match('removeStat', { when: timing });
      if (data.statusKinds?.includes('Dot')) return match('cleanDots', { when: timing });
      if (key === 'removeHarmful') return match('amp', { absorb: true });
      if (key === 'removeState') return match(data.dotTypes ? 'cleanBleed' : 'cleanVuln', { when: timing });
      return match(data.shieldKinds === 'EnergyGuard' ? 'dispelGuard' : 'dispel', {
        when: timing,
        allBuffs: data.buckets.includes('All') ? true : undefined,
      });
    case 'update':
      return match(side === 'ally' ? 'extendSelf' : 'extendEnemy', {
        when: timing,
        value: data.value,
        threshold: q.threshold,
        own: data.ownerScope === 'caster' ? true : undefined,
      });
    case 'heal':
      return status
        ? marker(trigger === 'onAttacked' ? 'Heal on Hit' : 'Heal over Time')
        : skip('instant healing', context);
    case 'revive':
      return marker('Revive');
    case 'transform':
      return marker('Transformation');
    case 'field':
      assert.ok(
        c.effects.some(
          (e) => e.duration === data.duration && (data.fieldType === 'domain' ? e.domain : e.aura || c.aura),
        ),
        context,
      );
      return skip('fields', context);
    case 'summon':
      assert.deepEqual(
        c.summons,
        summonList
          .filter((s) => s.costumeId === c.id)
          .map((s) => ({ name: s.enName, range: s.range.split('_').at(-1) })),
        context,
      );
      for (const s of data.summons)
        for (const [i, lvl] of c.levels.entries())
          assert.equal(lvl.SUMMON, Number(summons[s.summonId].level[i].match(/VALUE1:(\d+)/)[1]), context);
      return match(
        c.id === 'Diana_3' ? 'prop' : 'hit',
        { summoned: true, value: 'SUMMON' },
        'immediate summons',
      );
    case 'move':
      return match('collision', { when: timing }, 'manual collisions');
    case 'cost':
      return skip('self HP', context);
    default:
      throw Error(context + ' unclassified');
  }
}

for (const h of heroes)
  for (const raw of h.costumes) {
    const id = raw.costumeId,
      c = catalog.get(id),
      n = english[id];
    assert.ok(c, id);
    totals.costumes++;
    const { atk, hp, cr, cdmg } = h.maxlevel;
    assert.deepEqual(c.base, { power: +atk, hp: +hp, cr: +cr, cd: +cdmg }, id);
    assert.deepEqual(
      [c.hero, c.name, c.skill, c.stars, c.magic, c.element],
      [h.enName, n.costumeName_en, n.skillName_en, +h.star, h.atkType === '魔', properties[h.attribute]],
      id,
    );
    assert.equal(compact(c.skillText), compact(n.skill_en.join(' ')), id);
    assert.equal(c.range, raw.range.split('_').at(-1), id);
    assert.equal(
      c.target,
      raw.target === '跳過' || (!['跳過', '最前方'].includes(raw.target) && h.atkPosition === '過人')
        ? 'skip'
        : 'front',
      id,
    );
    for (const [i, row] of raw.level.entries()) {
      for (const [k, v] of Object.entries(row))
        assert.equal(c.levels[i][k], Number(v), id + ' +' + i + ' ' + k);
      totals.levels++;
    }
    for (const [group, upgrades] of [
      ['potential', n.skillPotential_en || []],
      ['burst', n.burst_en || []],
    ]) {
      assert.equal(c[group].length, upgrades.length, id + ' ' + group);
      for (const [i, u] of upgrades.entries()) {
        const { delta, plus, range } = c[group][i];
        assert.deepEqual({ delta, plus }, upgrade(u), id + ' ' + group + ' ' + i);
        for (const effect of [u, ...(u.extraEffects || [])])
          if (effect.type === 'Range' && effect.value)
            assert.equal(range, effect.value.split('_').at(-1), id);
        totals[group]++;
      }
    }
    for (const [key, effect] of Object.entries(actions[id].effects)) verifyEffect(c, key, effect);
  }
assert.equal(totals.costumes, list.length);
console.log(totals);
console.table(Object.entries(coverage).map(([category, rows]) => ({ category, records: rows.length })));
console.log('Classified effect records', Object.values(coverage).flat().length);
