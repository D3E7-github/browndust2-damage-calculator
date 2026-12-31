const { test } = require('node:test');
const assert = require('node:assert/strict');
const { defaults, newSlot, runBattle, rangeCode, resolve } = require('../src/engine.js');
const db = Object.fromEntries(require('../src/catalog.json').map((c) => [c.id, c]));
const run = (s) => runBattle(s, db);

function team(...ids) {
  const state = defaults(db);
  state.team = ids.map((id) => ({ ...newSlot(db[id]), power: 1000, cr: 0 }));
  Object.assign(state.enemy, { element: 'none', def: 0, mres: 0 });
  state.mods.sp = 20;
  return state;
}

test('Geared Patroller • System Lockdown has two priority Debuffs, three with Burst', () => {
  const s = team('Rafina_4');
  const base = run(s);
  assert.equal(base.sp, 3);
  assert.deepEqual(
    base.rows.map((r) => r.coef),
    [240, 240, 240, 240],
  );
  assert.deepEqual(
    base.rows.map((r) => r.avg),
    [2400, 2640, 2880, 3120],
  );
  assert.equal(base.avg, 11040);
  s.team[0].burst = 3;
  const full = run(s);
  assert.equal(full.sp, 6);
  assert.deepEqual(
    full.rows.map((r) => r.coef),
    [360, 360, 360, 360],
  );
  assert.deepEqual(
    full.rows.map((r) => r.avg),
    [4500, 4950, 5400, 5850],
  );
  assert.equal(full.avg, 20700);
});

test('Rafina • independent damage check at 6 levels × 8 Potential masks × 4 Burst tiers', () => {
  const s = team('Rafina_4');
  const a = s.team[0];
  for (let lvl = 0; lvl < 6; lvl++)
    for (let bits = 0; bits < 8; bits++)
      for (let burst = 0; burst <= 3; burst++) {
        a.lvl = lvl;
        a.burst = burst;
        a.pots = [1, 2, 4].map((b) => !!(bits & b));
        const r = run(s);
        const base = [100, 100, 100, 120, 120, 140][lvl] + 20 * Number(a.pots[0]) + 20 * Number(a.pots[1]);
        const per = [20, 20, 25, 25, 30, 30][lvl] + [0, 0, 15, 30][burst];
        const coefficient = base + per * (burst ? 3 : 2);
        assert.equal(r.sp, (lvl === 0 ? 4 : 3) + burst);
        assert.equal(r.turns[0].party[0].cooldown, 5);
        assert.equal(rangeCode(db[a.id], a), bits & 4 ? '011' : '015');
        assert.equal(r.rows.length, 4);
        for (const [hit, row] of r.rows.entries()) {
          assert.equal(row.vuln, burst ? 25 : 0);
          assert.equal(row.coef, coefficient);
          assert.equal(
            row.avg,
            Math.floor((Math.floor(coefficient * (burst ? 12.5 : 10)) * (10 + hit)) / 10),
          );
        }
      }
});

test('Rafina • Skip and Potential hit six or nine cells, the Weak Point only doubles one', () => {
  const s = team('Rafina_4');
  const a = s.team[0];
  s.formation.enabled = true;
  s.formation.positions[0] = 4;
  s.formation.cells.fill(0);
  s.formation.cells[5] = 100;
  for (const expanded of [false, true]) {
    a.pots[2] = expanded;
    const r = run(s);
    assert.equal(r.party[0].area.main, 5);
    assert.deepEqual(r.party[0].area.hits, expanded ? [0, 1, 2, 4, 5, 6, 8, 9, 10] : [1, 2, 5, 6, 9, 10]);
    assert.equal(r.avg, 11040 * (expanded ? 10 : 7));
    assert.equal(r.sp, 3);
  }
});

test('Rafina • duration, order, target coverage, stacking groups and Cooldown fallback', () => {
  const s = team('Olstein_2', 'Rafina_4', 'Blade_3');
  s.team[1].burst = 1;
  s.team[0].coverage = 1;
  s.enemy.targets = 2;
  const r = run(s);
  assert.deepEqual(
    r.party[1].rows.filter((row) => row.label === 'Hit 1').map((row) => row.coef),
    [300, 270],
  );
  const hit = resolve(db.Blade_3, s.team[2]).effects.find((e) => e.key === 'hit');
  assert.deepEqual(
    r.party[2].rows.map((row) => row.coef),
    [hit.value + 4 * hit.per, hit.value + 3 * hit.per],
  );
  s.team[0].mode = 'off';
  s.enemy.targets = 1;
  s.team[2].mode = 'basic';
  s.plan.turns = 4;
  const turns = run(s).turns;
  assert.deepEqual(
    turns.map((t) => t.party[1].s.mode),
    ['skill', 'basic', 'basic', 'skill'],
  );
  assert.deepEqual(
    turns.map((t) => t.party[2].rows[0].vuln),
    [25, 25, 0, 25],
  );
  s.plan.frames[0] = { order: [2, 1, 0], positions: s.formation.positions, aim: s.formation.aim };
  assert.equal(run(s).turns[0].party[2].rows[0].vuln, 0);
  s.mods.sp = 3;
  assert.equal(run(s).turns[0].party[1].s.mode, 'skill'); // +1 SP from Blade's preceding Basic Attack
  s.mods.sp = 2;
  assert.equal(run(s).turns[0].party[1].s.mode, 'basic');
});

test('Shrine Maiden of Purification • three Burst levels alter the right Augmentation and its duration', () => {
  const s = team('Granadair_2', 'Rafina_4');
  s.team[1].mode = 'basic';
  s.team[0].clean = 20;
  s.plan.turns = 5;
  s.plan.moves[0] = ['auto', 'off', 'off', 'off', 'off'];
  for (let b = 0; b <= 3; b++) {
    s.team[0].burst = b;
    const r = run(s),
      max = [120, 135, 150, 150][b] + 150;
    assert.equal(r.sp, 3 + b);
    assert.deepEqual(
      r.rows.map((x) => x.amp),
      [max, max, max, b === 3 ? 150 : 0, 0],
    );
  }
});
