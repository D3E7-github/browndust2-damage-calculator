const { test } = require('node:test');
const assert = require('node:assert/strict');
const { defaults, resolve, newSlot, runBattle } = require('../src/engine.js');
const list = require('../src/catalog.json');
const db = Object.fromEntries(list.map((c) => [c.id, c]));
function setup(...ids) {
  const s = defaults(db);
  s.team = ids.map((id) => ({ ...newSlot(db[id]), power: 1000, cr: 0, cd: 100 }));
  Object.assign(s.enemy, { def: 0, mres: 0, element: 'none' });
  return s;
}
const run = (s) => runBattle(s, db);
test('Catalog IDs, upgrade values and all six levels are usable', () => {
  assert.equal(new Set(list.map((x) => x.id)).size, list.length);
  for (const c of list) {
    assert.equal(c.levels.length, 6);
    for (let lvl = 0; lvl < 6; lvl++)
      for (const maxed of [true, false]) {
        const st = setup(c.id),
          u = st.team[0];
        Object.assign(u, {
          lvl,
          pots: c.potential.map(() => maxed),
          burst: maxed ? c.burst.length : 0,
          taken: 3,
          received: 500,
        });
        st.enemy.targets = 2;
        st.enemy.collision = true;
        for (const effect of c.effects) {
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
            if (typeof effect[k] === 'string')
              assert.ok(Number.isFinite(c.levels[lvl][effect[k]]), c.id + ' ' + k);
          }
        }
        const r = run(st);
        for (const v of [r.avg, r.min, r.max, r.remaining, ...r.health]) assert.ok(Number.isFinite(v), c.id);
        assert.ok(r.max >= r.min && r.avg >= 0, c.id);
        assert.ok(
          r.rows.every((h) => h.max >= h.min && h.avg >= 0),
          c.id,
        );
      }
  }
});
test('Expected damage interpolates crit and evasion, one basic attack', () => {
  const s = setup('Kry_1');
  Object.assign(s.team[0], { mode: 'basic', cr: 50 });
  Object.assign(s.enemy, { def: 50, evade: 20 });
  const r = run(s);
  assert.deepEqual([r.min, r.max, r.avg, r.sp], [500, 1000, 600, 0]);
});
test('Order, magic attack buff, aura coverage and element', () => {
  const s = setup('Helena_2', 'Diana_1', 'Loen_1');
  s.enemy.element = 'wind';
  const h = run(s).rows[0];
  assert.deepEqual([h.power, h.elem, h.crit, h.min], [2150, 270, 80, 79550]);
  s.team[1].exclude = ['Loen'];
  assert.equal(run(s).rows[0].elem, 50);
  s.team.reverse();
  assert.equal(run(s).min, 15000);
  s.enemy.element = 'water';
  assert.equal(run(s).min, 5000);
});
test('After-first-hit vulnerability affects only later physical hits', () => {
  const s = setup('Rafina_3', 'Loen_1');
  assert.deepEqual(
    run(s).rows.map((h) => h.min),
    [1400, 3080, 3360, 13000],
  );
});
test('Magic defense is reduced before first hit, SP refunds follow hit count', () => {
  const s = setup('Eclipse_2');
  s.enemy.mres = 60;
  const r = run(s);
  assert.deepEqual(
    r.rows.map((x) => x.min),
    [1320, 1452, 1584],
  );
  assert.equal(r.restored, 3);
  assert.equal(r.remaining, s.mods.sp);
});
test('Fixed damage, attack stacking, barrier and crit immunity', () => {
  const s = setup('Lathel_3', 'Justia_1');
  Object.assign(s.enemy, { def: 90, barrier: 20 });
  s.team[1].cr = 100;
  s.mods.vuln = 100;
  const r = run(s);
  assert.equal(r.avg, 13000);
  assert.equal(r.min, r.max);
});
test('Focus switches damage type and removes mitigation for pure', () => {
  const s = setup('Ventana_2');
  s.enemy.def = 70;
  assert.equal(run(s).min, 5400);
  s.enemy.focus = true;
  const h = run(s).rows[0];
  assert.equal(h.type, 'pure');
  assert.equal(h.max, 36000);
});
test('Chain conditions distinguish current chain from resulting chain', () => {
  const s = setup('Teresse_3', 'Hikage_1');
  const r = run(s);
  assert.deepEqual(
    r.rows.slice(5, 7).map((h) => h.amp),
    [200, 0],
  );
  const e = setup('Eris_1');
  e.enemy.chain = 6;
  assert.equal(run(e).rows[0].coef, 1100);
  e.enemy.chain = 7;
  assert.equal(run(e).rows[0].coef, 650);
});
test('Every third hit and main vs secondary target', () => {
  const s = setup('Luvencia_2');
  assert.deepEqual(
    run(s)
      .rows.slice(0, 4)
      .map((h) => h.coef),
    [80, 80, 160, 80],
  );
  const t = setup('Luvencia_1');
  t.enemy.targets = 2;
  const r = run(t);
  assert.equal(r.rows[0].coef, 150);
  assert.equal(r.rows[8].coef, 70);
});
test('Target HP cap, DoT stacks and disabled ticks', () => {
  const s = setup('Angelica_2');
  assert.equal(run(s).rows[0].min, 14500);
  const x = setup('Liatris_1');
  const r = run(x);
  assert.equal(r.rows[5].min, 3375);
  assert.equal(r.chains[0], 5);
  x.mods.ticks = 0;
  assert.equal(run(x).rows.length, 5);
});
test('Manual override, potential, burst, summon and skipped actions', () => {
  const s = setup('Loen_1');
  const u = s.team[0];
  u.pots.fill(false);
  assert.equal(run(s).min, 8500);
  u.burst = 1;
  assert.equal(run(s).min, 17000);
  u.changes[0] = { value: 100 };
  assert.equal(run(s).min, 2000);
  u.mode = 'off';
  assert.equal(run(s).avg, 0);
  const m = setup('Morpeah_1');
  assert.equal(run(m).rows.length, 2);
  m.team[0].summon = false;
  assert.equal(run(m).rows.length, 0);
});
test('Costume values and team remain unchanged by repeated calculations', () => {
  const s = defaults(db),
    copy = structuredClone(s);
  assert.equal(run(s).avg, run(s).avg);
  assert.deepEqual(s, copy);
  assert.equal(resolve(db.Helena_2, s.team[0]).sp, 1);
});

test('Every costume supports ten turns on both grids without mutating its plan', () => {
  const { newFormation } = require('../src/engine.js');
  for (const c of list) {
    const s = setup(c.id);
    s.team[0].burst = c.burst.length;
    s.plan.turns = 10;
    s.mods.sp = 200;
    for (const guild of [false, true]) {
      s.formation = { ...newFormation(guild), enabled: true };
      const snapshot = structuredClone(s);
      const r = run(s);
      assert.equal(r.turns.length, 10, c.id);
      assert.ok([r.avg, r.max, r.min, r.bossHP, r.remaining].every(Number.isFinite), c.id);
      assert.equal(
        r.avg,
        r.turns.reduce((n, t) => n + t.avg, 0),
        c.id,
      );
      assert.deepEqual(s, snapshot);
    }
  }
});
test('Order determines the actual recipient of buffs and SP, while cooldown follows the costume', () => {
  const s = setup('Helena_2', 'Loen_1');
  s.plan.turns = 4;
  s.plan.frames = [{ order: [1, 0] }, { order: [0, 1] }, { order: [1, 0] }, { order: [0, 1] }];
  s.plan.moves[0] = ['auto', 'off', 'off', 'off'];
  s.plan.moves[1] = ['auto', 'Loen_2', 'Loen_1', 'Loen_1'];
  const r = run(s);
  assert.deepEqual(
    r.turns.map((t) => t.party[1].s.id),
    ['Loen_1', 'Loen_2', 'Loen_1', 'Loen_1'],
  );
  assert.deepEqual(
    r.turns.map((t) => t.party[1].s.mode),
    ['skill', 'skill', 'skill', 'basic'],
  );
  assert.deepEqual(
    r.turns.map((t) => t.party[1].rows[0].power),
    [1000, 3150, 2000, 1000],
  );
  assert.match(r.turns[3].party[1].reason, /Cooldown/);
  assert.equal(r.party[1].avg, r.avg);
  s.mods.sp = 1;
  const first = run(s).turns[0];
  assert.deepEqual(
    first.party.map((a) => a.s.mode),
    ['skill', 'basic'],
  );
  assert.equal(first.remaining, 1);
  assert.match(first.party[1].reason, /SP/);
  s.plan.strict = false;
  assert.equal(run(s).turns[0].party[1].s.mode, 'skill');
});
test('Per-turn targeting accounts for lanes, independent weak points, and each cell’s chain', () => {
  const s = setup('Kry_1', 'Loen_1');
  s.team.forEach((x) => (x.mode = 'basic'));
  s.plan.turns = 3;
  s.formation.enabled = true;
  s.formation.cells = [0, 100, -1, -1, 200, -1, -1, -1, -1, -1, -1, -1];
  s.plan.frames = [
    { positions: [0, 1], order: [0, 1], aim: [-1, -1] },
    { positions: [4, 0], order: [1, 0], aim: [-1, 4] },
    { positions: [0, 4], order: [0, 1], aim: [1, -1] },
  ];
  const r = run(s);
  assert.deepEqual(
    r.turns.map((t) => t.party.map((a) => a.area.main)),
    [
      [0, 1],
      [4, 4],
      [1, 4],
    ],
  );
  assert.deepEqual(
    r.turns.map((t) => t.party.map((a) => a.min)),
    [
      [1000, 2000],
      [3300, 3000],
      [2000, 3000],
    ],
  );
  assert.deepEqual(
    r.turns.map((t) => t.chains),
    [
      [1, 1, 0],
      [0, 0, 2],
      [0, 1, 1],
    ],
  );
  assert.equal(r.bossHP, s.enemy.hp - r.avg);
});
test('Aura follows new positions, while already cast ordinary buffs follow the recipients', () => {
  const s = setup('Diana_1', 'Teresse_2', 'Loen_1');
  s.enemy.element = 'wind';
  s.team[2].mode = 'basic';
  s.plan.turns = 3;
  s.formation.enabled = true;
  s.plan.frames = [
    [0, 1, 2],
    [0, 1, 11],
    [0, 1, 3],
  ].map((positions) => ({ positions, aim: [-1, -1, -1], order: [0, 1, 2] }));
  s.plan.moves[0] = s.plan.moves[1] = ['auto', 'off', 'off'];
  const series = run(s).turns.map((t) => t.party[2].rows[0]);
  assert.deepEqual(
    series.map((x) => x.elem),
    [270, 50, 270],
  );
  assert.ok(series[0].power > 1000);
  assert.equal(series[1].power, series[0].power);
  assert.equal(series[2].power, 1000);
});
test('DoT lasts for its phase duration and credits the caster even when skipping', () => {
  const s = setup('Liatris_1');
  s.plan.turns = 4;
  s.plan.moves[0] = ['auto', 'off', 'off', 'off'];
  const r = run(s);
  assert.deepEqual(
    r.turns.map((t) => t.rows.filter((h) => h.label.includes('Burn')).map((h) => h.phase)),
    [[0, 1], [2, 3], [4], []],
  );
  assert.ok(r.turns[1].party[0].avg > 0);
  assert.equal(r.turns[3].avg, 0);
});

test('Full Range fits every offensive pattern, including upgrades, on an independent 9×9 boss', () => {
  const { PRACTICE_CENTER, rangeCode, newFormation } = require('../src/engine.js');
  const patterns = require('../src/ranges.json');
  for (const c of list) {
    for (const maxed of [false, true]) {
      const s = setup(c.id);
      s.formation = { ...newFormation(maxed), enabled: true, practice: true };
      const u = s.team[0];
      u.pots.fill(maxed);
      u.burst = maxed ? c.burst.length : 0;
      const a = run(s).turns[0].party[0];
      assert.deepEqual(
        a.area.allies,
        run({ ...s, formation: { ...s.formation, practice: false } }).turns[0].party[0].area.allies,
      );
      if (!a.effects.some((e) => e.to === 'enemy' || e.key === 'counter')) continue;
      assert.equal(a.area.main, PRACTICE_CENTER, c.id);
      assert.equal(a.area.hits.length, patterns[rangeCode(c, u)].length, c.id);
    }
  }
});
test('Practice field has its own weak points, action aim, and cell coordinates', () => {
  const s = setup('Liatris_2');
  s.plan.turns = 2;
  s.plan.strict = false;
  s.plan.frames = [
    { order: [0], positions: [0], aim: [4], practiceAim: [-1] },
    { order: [0], positions: [0], aim: [4], practiceAim: [0] },
  ];
  s.formation.enabled = s.formation.practice = true;
  s.formation.practiceCells[40] = 150;
  const r = run(s);
  assert.deepEqual(r.turns[0].party[0].area.hits, [37, 38, 39, 40, 41, 42, 43]);
  assert.deepEqual(r.turns[1].party[0].area.hits, [0, 1, 2, 3]);
  assert.equal(r.rows.find((x) => x.cell === 40).weakPoint, 150);
  s.formation.practice = false;
  const normal = run(s);
  assert.equal(normal.turns[0].party[0].area.main, 4);
  assert.equal(normal.cells.length, 8);
});
test('All covers the full practice board even when manually targeting an edge', () => {
  const s = setup('Eleaneer_3');
  s.formation.enabled = s.formation.practice = true;
  s.formation.practiceAim[0] = 0;
  assert.equal(run(s).turns[0].party[0].area.hits.length, 81);
});
