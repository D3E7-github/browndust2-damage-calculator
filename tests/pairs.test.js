const { test } = require('node:test');
const assert = require('node:assert/strict');
const { defaults, newSlot, runBattle } = require('../src/engine.js');
const catalog = require('../src/catalog.json');
const db = Object.fromEntries(catalog.map((c) => [c.id, c]));
function maxed(c) {
  return {
    ...newSlot(c),
    burst: c.burst.length,
    power: 1863,
    cr: 36,
    cd: 283,
    taken: 2,
    received: 2700,
    clean: 2,
  };
}
function primary(result) {
  return result.party[0].rows
    .filter((h) => h.label.startsWith('Hit '))
    .map((h) => [h.coef, h.amp, h.vuln, h.power, h.crit, h.cd, h.chain, h.min, h.avg, h.max]);
}

test('Every ordered pair of different heroes at maximum upgrades preserves causality and SP', (t) => {
  const s = defaults(db);
  s.mods.sp = 20;
  Object.assign(s.enemy, { barrier: 13, def: 37, mres: 41, chain: 3, bleed: 1, debuffs: 1, weak: 25 });
  let pairs = 0;
  for (const first of catalog) {
    s.team = [maxed(first)];
    const solo = runBattle(s, db);
    const expected = primary(solo);
    for (const second of catalog) {
      if (first.hero === second.hero) continue;
      pairs++;
      s.team[1] = maxed(second);
      const r = runBattle(s, db);
      const label = first.id + ' -> ' + second.id;
      // Later casts may increase DoT ticks, trigger Nightmare or affect a
      // counter, but cannot change a previous direct hit. Rampage reserves SP.
      if (!first.resource?.some((x) => x.kind === 'rampage')) assert.deepEqual(primary(r), expected, label);
      assert.equal(r.remaining, 20 - r.sp + r.restored, label);
      assert.ok(r.remaining >= 0 && r.remaining <= 20, label);
      for (const a of r.turns[0].party) {
        assert.ok(a.cost <= a.available, label);
        assert.equal(a.s.mode, 'skill', label);
      }
      assert.ok(Number.isFinite(r.avg) && r.min <= r.avg + 1e-7 && r.avg <= r.max + 1e-7, label);
      for (const h of r.rows) {
        assert.ok(h.crit >= 0 && h.crit <= 100 && h.res >= 0 && h.res <= 90 && h.chain >= 0, label);
        assert.ok(Number.isSafeInteger(h.min) && Number.isSafeInteger(h.max) && h.min <= h.max, label);
      }
    }
  }
  t.diagnostic(pairs + ' ordered max-upgrade pairs');
});
