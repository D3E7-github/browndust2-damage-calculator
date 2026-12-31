const { test } = require('node:test');
const assert = require('node:assert/strict');
const { defaults, newSlot, runBattle } = require('../src/engine.js');
const db = Object.fromEntries(require('../src/catalog.json').map((c) => [c.id, c]));
function setup(...ids) {
  const s = defaults(db);
  s.team = ids.map((id) => ({ ...newSlot(db[id]), power: 1000, cr: 0, cd: 100 }));
  Object.assign(s.enemy, { def: 0, mres: 0, element: 'none' });
  s.mods.sp = 20;
  return s;
}
const run = (s) => runBattle(s, db);

// Integer independent reference. All inputs in this grid are integers. Integer
// division marks the rounding boundaries, with no intermediate float rounding.
function reference(type, magic, v, crit) {
  const scale = (value, pct) => (value * BigInt(pct)) / 100n;
  const fixed = type === 'fixed';
  const direct = fixed || type === 'pure';
  const hp = type === 'hp' ? 88001 : 70403;
  const atk = scale(1357n, magic ? 173 : 159);
  const power = ['hp', 'hpShield'].includes(type) ? BigInt(Math.min(v.cap, hp)) : atk;
  const base = scale(power, 183) + (type === 'hpShield' ? scale(3456n, 67) : 0n);
  const res = direct ? 0 : Math.min(90, Math.max(0, v.def - (magic ? 13 : 21) - 7));
  const barrier = direct ? 0 : v.barrier;
  const vuln = fixed ? 0 : 35 + (magic ? 18 : 27);
  const cd = crit && !fixed ? 327 : 0;
  if (type === 'constant') return Math.max(1, Number(scale(183n, 100 - v.barrier)));
  let x =
    (base * BigInt(100 + cd) * BigInt(100 - res) * BigInt(100 - barrier) * BigInt(100 + 57 + vuln)) /
    100000000n;
  x = scale(x, v.relation === 'wind' ? 192 : v.relation === 'water' ? 50 : 100);
  x *= BigInt(100 + v.chain * 13);
  if (v.weak !== 0) x = (x * BigInt(100 + v.weak)) / 10000n;
  const value = Number((x * BigInt(100 + v.final)) / (v.weak === 0 ? 10000n : 100n));
  return Math.max(value, 1);
}
test('Six damage types match an independent integer reference across combat modifiers', (t) => {
  let cases = 0;
  for (const type of ['normal', 'fixed', 'pure', 'hp', 'hpShield', 'constant'])
    for (const magic of [false, true]) {
      const record = {
        ...db.Lathel_1,
        magic,
        element: 'fire',
        effects: [
          {
            key: 'hit',
            to: 'enemy',
            when: 'start',
            value: 183,
            hits: 1,
            type,
            ...(type === 'hpShield' ? { guard: 67 } : {}),
          },
        ],
      };
      const data = { ...db, Lathel_1: record };
      const s = setup('Lathel_1');
      Object.assign(s.team[0], {
        power: 1357,
        hp: 70403,
        guard: 3456,
        pierce: 7,
        cr: 43,
        cd: 314,
        prop: 75,
        amp: 19,
      });
      Object.assign(s.enemy, { hp: 88001, evade: 17, crRes: 19, cdRes: 21 });
      Object.assign(s.mods, {
        atk: 59,
        matk: 73,
        prop: 17,
        amp: 38,
        vuln: 35,
        phys: 27,
        mag: 18,
        downDEF: 21,
        downMDEF: 13,
        cr: 14,
        cd: 34,
        step: 13,
      });
      for (const relation of ['none', 'wind', 'water'])
        for (const def of [0, 51, 160])
          for (const barrier of [0, 29, 100])
            for (const chain of [0, 9])
              for (const weak of [0, 125])
                for (const cap of [50000, 120000])
                  for (const final of [-55, 0, 45]) {
                    const v = { def, barrier, relation, chain, weak, cap, final };
                    Object.assign(s.enemy, { element: relation, def, mres: def, barrier, chain, weak });
                    Object.assign(s.mods, { hpCap: cap, final });
                    const h = runBattle(s, data).rows[0];
                    const min = reference(type, magic, v, false),
                      max = reference(type, magic, v, true);
                    const probability = ['fixed', 'constant'].includes(type) ? 0 : 0.38;
                    const avg = (min + (max - min) * probability) * 0.83;
                    const info = JSON.stringify({ type, magic, ...v });
                    assert.equal(h.min, min, info);
                    assert.equal(h.max, max, info);
                    assert.ok(Math.abs(h.avg - avg) < 1e-7, info);
                    cases++;
                  }
    }
  t.diagnostic(cases + ' comparisons of min, max and average damage');
});

test('Pure DMG bypasses both DEF and Barrier but retains Vulnerability, Crit and Augmentation', () => {
  const s = setup('Ventana_2');
  Object.assign(s.enemy, { focus: true, def: 90, barrier: 80 });
  s.mods.vuln = 50;
  s.mods.amp = 25;
  const r = run(s).rows[0];
  assert.deepEqual(
    [r.type, r.res, r.barrier, r.targetBarrier, r.min, r.max],
    ['pure', 0, 0, 80, 31500, 63000],
  );
  s.enemy.focus = false;
  const regular = run(s).rows[0];
  assert.deepEqual([regular.type, regular.min], ['normal', 630]);
});

test('Gray Poison uses the requested enemy stat, its matching reduction and the minimum DoT on mismatch', () => {
  for (const [id, magic] of [
    ['Gray_1', false],
    ['Gray_3', true],
  ]) {
    const s = setup('Rafina_4', id);
    Object.assign(s.enemy, { power: 2000, magic, def: 40, mres: 50 });
    s.mods.atk = 200;
    s.mods.matk = 120;
    s.mods.step = 0;
    const dot = run(s).party[1].rows.at(-1);
    assert.deepEqual(
      [dot.fromEnemy, dot.power, dot.base, dot.res, dot.min],
      [magic ? 'MATK' : 'ATK', 1300, 5525, magic ? 50 : 40, magic ? 2762 : 3315],
    );
    s.enemy.magic = !magic;
    const miss = run(s).party[1].rows.at(-1);
    assert.deepEqual([miss.power, miss.min, miss.max], [0, 1, 1]);
  }
});

test('Manual reductions + Vulnerability count for Rafina; removal and expiration update subsequent skills', () => {
  const s = setup('Rafina_4', 'Levia_3', 'Blade_3');
  s.team[0].burst = 1;
  Object.assign(s.mods, { downDEF: 10, downMDEF: 10, mag: 20, dot: 30, vuln: 10 });
  s.enemy.debuffs = 2;
  const r = run(s);
  const h = r.party[0].rows[0];
  assert.equal(h.scaling.count, 10);
  assert.equal(h.coef, 480);
  assert.equal(h.vuln, 35);
  assert.equal(r.party[1].rows[0].coef, 1200);
  assert.equal(r.party[2].rows[0].scaling.count, 6);
  assert.equal(r.party[2].rows[0].vuln, 0);
  const x = setup('Rafina_4', 'Blade_3');
  x.team[0].burst = 1;
  x.plan.turns = 4;
  x.plan.moves[0] = ['auto', 'off', 'off', 'off'];
  const data = { ...db, Blade_3: { ...db.Blade_3, levels: db.Blade_3.levels.map((l) => ({ ...l, CD: 0 })) } };
  assert.deepEqual(
    runBattle(x, data).party[1].rows.map((v) => v.scaling.count),
    [3, 3, 2, 0],
  );
});

test('Status counts distinguish grouped Buffs, healing, discounts, auras, domains and extra inputs', () => {
  const s = setup('Teresse_2', 'Helena_2', 'Diana_1', 'Refithea_3', 'Nebris_3');
  // Medical Club = ATK/MATK as one + regen. B-Rank = MATK, CR, regen.
  // Diana's Aura is one icon. Poolside Fairy = Property + cost reduction.
  const r = run(s).party[4].rows[0];
  assert.equal(r.scaling.count, 8);
  assert.equal(r.coef, 80 + 30 * 8);
  assert.equal(r.scaling.statuses.filter((name) => name.startsWith('Diana')).length, 1);
  s.team[0].exclude = ['Nebris'];
  assert.equal(run(s).party[4].rows[0].scaling.count, 6);
  const d = setup('Eleaneer_3', 'Nebris_3', 'Rafina_4');
  const domain = run(d);
  assert.equal(domain.party[1].rows[0].scaling.count, 0);
  assert.ok(domain.party[1].rows[0].power > 1000);
  assert.equal(domain.party[2].rows[0].scaling.count, 2);
  assert.ok(domain.party[2].rows[0].vuln > 0);
  d.team[1].buffs = 2;
  d.mods.amp = 50;
  d.mods.cr = 10;
  assert.equal(run(d).party[1].rows[0].scaling.count, 4);
});

test('Aquila’s self debuff counts as one weakened unit, and is absorbed once, excluding Heal Immunity', () => {
  const s = setup('Aquila_2', 'Elise_3', 'Granadair_2', 'Nebris_3');
  s.team[0].burst = 2;
  const t = run(s).turns[0];
  assert.equal(t.party[1].rows[0].amp, 110);
  assert.equal(t.party[2].absorbed, 1);
  assert.equal(t.party[3].rows[0].amp, 130);
  s.plan.frames = [{ order: [0, 2, 1, 3] }];
  assert.equal(run(s).party[1].rows[0].amp, 230);
  s.team[2].exclude = ['Aquila'];
  assert.equal(run(s).turns[0].party[2].absorbed, 0);
  assert.equal(run(s).party[1].rows[0].amp, 230);
});

test('Cleanse on an ally removes SP cost increases in the next planned action', () => {
  const s = setup('Tyr_1', 'Granadair_2');
  s.plan.turns = 2;
  s.plan.moves[0] = ['auto', 'Tyr_2'];
  s.plan.moves[1] = ['auto', 'off'];
  const r = run(s);
  assert.equal(r.turns[0].party[1].absorbed, 1);
  assert.equal(r.turns[1].party[0].cost, 4);
  s.team[1].exclude = ['Tyr'];
  assert.equal(run(s).turns[1].party[0].cost, 6);
});

test('Valze Bloodfever counts all affected cells, survives changing lanes, and nonstacking DoT refreshes', () => {
  const s = setup('Dalvi_1', 'Valze_2', 'Blade_3');
  s.enemy.targets = 3;
  s.team[0].coverage = 1;
  const valze = run(s).party[1].rows.filter((h) => h.label.startsWith('Bleed'));
  assert.deepEqual(
    valze.map((h) => h.amp),
    [20, 20, 20],
  );
  // One Valze Bleed on each of three cells plus one Dalvi Bleed.
  s.plan.turns = 2;
  s.plan.moves[1] = ['auto', 'Valze_1'];
  s.plan.moves[0] = ['auto', 'off'];
  const phase = run(s).turns[1];
  assert.equal(phase.party[1].rows[0].coef, 30 * 9);
  assert.ok(
    phase.party[1].rows
      .filter((h) => h.costume === db.Valze_1.name && h.label.startsWith('Bleed'))
      .every((h) => h.coef === 400),
  );
  const g = setup('Gray_2');
  g.team[0].burst = 1;
  assert.equal(run(g).rows.at(-1).coef, 300);
  const l = setup('Liatris_1');
  assert.equal(run(l).rows.at(-1).coef, 225);
});

test('Celia Burst threshold includes her first two debuffs but not the gated Vulnerability itself', () => {
  const s = setup('Celia_2');
  s.team[0].burst = 2;
  assert.ok(run(s).rows.every((h) => h.vuln === 0));
  s.enemy.debuffs = 1;
  const r = run(s);
  assert.equal(r.rows[0].vuln, 0);
  assert.equal(r.rows[1].vuln, 50);
  s.team[0].pots.fill(false);
  assert.equal(run(s).rows[1].vuln, 0);
});

test('Acceleration checks 24 stacks at phase start rather than gaining the condition mid-skill', () => {
  for (const initial of [23, 24, 25]) {
    const s = setup('Luvencia_3');
    s.team[0].stacks = initial;
    const r = run(s);
    assert.ok(r.rows.every((h) => h.step === (initial >= 24 ? 20 : 10)));
    assert.equal(r.rows[0].power, 1000 + initial * 30);
    assert.equal(r.rows[1].power, 1000 + (initial + 1) * 30);
  }
});

test('Per-turn responses spend Counter charges exactly once and use damage before Energy Guard', () => {
  const s = setup('Granhildr_1');
  s.plan.turns = 4;
  s.plan.moves[0] = ['auto', 'off', 'off', 'off'];
  s.plan.frames = [0, 2, 6, 3].map((taken, i) => ({
    order: [0],
    incoming: [{ taken, received: 100 * (i + 1) }],
  }));
  const snapshot = structuredClone(s);
  const r = run(s);
  assert.deepEqual(
    r.turns.map((t) => t.rows.length),
    [0, 2, 5, 0],
  );
  assert.deepEqual(
    r.turns.map((t) => t.avg),
    [0, 2 * 830, 5 * 1245, 0],
  );
  assert.deepEqual(s, snapshot);
  const x = setup('Sylvia_1');
  x.plan.turns = 3;
  x.plan.moves[0] = ['auto', 'basic', 'off'];
  x.team[0].taken = 2;
  const counters = run(x).turns.map((t) => t.rows.filter((h) => h.label === 'Counter'));
  assert.deepEqual(
    counters.map((list) => list.length),
    [2, 2, 0],
  );
  assert.equal(counters[1][0].costume, db.Sylvia_1.name);
});

test('Seir SP earned in response cannot fund an earlier ally, expires, and respects the cap', () => {
  const s = setup('Seir_2', 'Rafina_4');
  s.mods.sp = 1;
  s.plan.regen = 0;
  s.plan.turns = 3;
  s.team[0].taken = 2;
  s.plan.moves[0] = ['auto', 'off', 'off'];
  s.plan.moves[1] = ['auto', 'auto', 'off'];
  const r = run(s);
  assert.equal(r.turns[0].party[1].s.mode, 'basic');
  assert.equal(r.turns[1].party[1].s.mode, 'skill');
  assert.deepEqual(
    r.turns.map((t) => t.remaining),
    [7, 10, 10],
  );
  assert.deepEqual(
    r.turns.map((t) => t.party[0].reactiveGain || 0),
    [6, 6, 0],
  );
  s.team[0].taken = 40;
  assert.equal(run(s).turns[0].remaining, 20);
});

test('Seir and Mamonir trigger after the party, neither buffs earlier actions, eight hits consume the trigger', () => {
  const s = setup('Seir_3', 'Mamonir_2', 'Rafina_4');
  s.plan.turns = 6;
  s.plan.moves[0] = s.plan.moves[1] = ['auto', 'off', 'off', 'off', 'off', 'off'];
  s.team[0].taken = 1;
  s.team[1].taken = 3;
  s.team[2].mode = 'basic';
  const hits = run(s).party[2].rows;
  assert.deepEqual(
    hits.map((h) => h.amp),
    [0, 22, 44, 44, 44, 44],
  );
  assert.deepEqual(
    hits.map((h) => h.vuln),
    [0, 150, 300, 400, 400, 0],
  );
  s.team[1].taken = 0;
  s.team[2].mode = 'skill';
  assert.equal(run(s).rows[0].scaling.count, 2);
});

test('Aquila ATK responds to later attacks, CD reduction lasts only two phases', () => {
  const s = setup('Aquila_1');
  s.team[0].taken = 2;
  s.plan.turns = 4;
  const r = run(s).turns;
  assert.deepEqual(
    r.map((t) => t.party[0].s.mode),
    ['skill', 'basic', 'basic', 'skill'],
  );
  assert.deepEqual(
    r.map((t) => t.rows[0].power),
    [1000, 1600, 2200, 2200],
  );
  assert.deepEqual(
    r.map((t) => t.party[0].cooldowns.Aquila_1 || 0),
    [0, 4, 2, 0],
  );
});

test('A dispel removes the target Evasion after its first hit, but removing only Barrier does not', () => {
  const s = setup('Scheherazade_1');
  s.enemy.evade = 40;
  s.plan.turns = 2;
  const hits = run(s).rows;
  assert.equal(hits[0].hitChance, 0.6);
  assert.ok(hits.slice(1).every((h) => h.hitChance === 1));
  const r = setup('Rafina_1');
  r.enemy.evade = 40;
  assert.equal(run(r).rows[0].hitChance, 0.6);
});

test('Blade counters the full enemy field, Sylvia and Mamonir react only on the indicated part', () => {
  const s = setup('Blade_1', 'Sylvia_1', 'Mamonir_2', 'Rafina_4');
  s.formation.enabled = true;
  s.formation.cells.fill(0);
  s.formation.aim = [0, 5, 5, 5];
  s.team[0].taken = s.team[1].taken = s.team[2].taken = 1;
  s.plan.turns = 2;
  for (let i = 0; i < 3; i++) s.plan.moves[i] = ['auto', 'off'];
  s.plan.moves[3] = ['off', 'auto'];
  const r = run(s);
  const targetCells = (i) => r.turns[0].party[i].rows.filter((h) => h.label === 'Counter').map((h) => h.cell);
  assert.deepEqual(targetCells(0), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  assert.deepEqual(targetCells(1), [5]);
  for (const h of r.turns[1].party[3].rows) {
    assert.equal(h.vuln, h.cell === 5 ? 50 : 0);
    assert.equal(h.coef, h.cell === 5 ? 270 : 240);
  }
});
test('Summon footprints use separate ranges around the selected anchor and one shared Chain per cell', () => {
  const s = setup('Morpeah_1');
  s.formation.enabled = true;
  s.formation.cells.fill(0);
  s.formation.aim = [5];
  s.enemy.evade = 100;
  const r = run(s);
  assert.deepEqual(r.party[0].area.perSummon, [
    [1, 5, 9],
    [5, 6, 7],
  ]);
  assert.equal(r.rows.length, 6);
  assert.ok(r.rows.every((h) => h.hitChance === 1 && h.coef === 700));
  assert.deepEqual(
    r.rows.filter((h) => h.cell === 5).map((h) => h.chain),
    [0, 1],
  );
  assert.equal(r.avg, 42700);
  s.plan.frames = [
    { order: [0], positions: [5], aim: [5], summonCenters: [{ id: 'Morpeah_1', cells: [4, 9] }] },
  ];
  assert.deepEqual(run(s).party[0].area.perSummon, [
    [0, 4, 8],
    [9, 10, 11],
  ]);
  assert.equal(run(s).avg, 42000);
  s.plan.moves[0] = ['Morpeah_2'];
  assert.equal(run(s).rows.length, 9);
  s.team[0].summon = false;
  s.plan.moves[0] = [];
  assert.equal(run(s).rows.length, 0);
  const t = setup('Diana_3', 'Loen_1', 'Levia_1');
  t.formation.enabled = true;
  t.formation.cells.fill(0);
  t.formation.positions = [5, 0, 1];
  t.enemy.element = 'wind';
  const mr = run(t);
  assert.equal(mr.party[1].rows[0].elem, 100);
  assert.equal(mr.party[2].rows[0].elem, 50);
  t.team[0].summon = false;
  const off = run(t);
  assert.equal(off.sp, mr.sp - 1);
  assert.equal(off.party[1].rows[0].elem, 50);
});
test('A fallback Basic Attack hits only one target even when the planned Skill covers many', () => {
  const s = setup('Rafina_4');
  s.enemy.targets = 9;
  s.mods.sp = 0;
  assert.equal(run(s).rows.length, 1);
  s.mods.sp = 3;
  assert.equal(run(s).rows.length, 36);
  s.team[0].coverage = 4;
  assert.equal(run(s).rows.length, 16);
});

test('Excess Crit Rate converts into Crit DMG at 6:1, including team Buffs and resistance boundaries', () => {
  const s = setup('Rafina_4');
  Object.assign(s.team[0], { mode: 'basic', cr: 90, cd: 200 });
  s.enemy.crRes = 10;
  for (const [bonus, rate, overflow, total] of [
    [19, 99, 0, 2980],
    [20, 100, 0, 3000],
    [20.1, 100, 0.6, 3006],
    [30, 100, 60, 3600],
  ]) {
    s.mods.cr = bonus;
    const r = run(s).rows[0];
    assert.deepEqual([r.crit, r.overflow, r.avg], [rate, overflow, total]);
  }
  const u = setup('Helena_2', 'Diana_1', 'Rafina_4');
  u.team[2].cr = 40;
  const h = run(u).rows[0];
  assert.deepEqual(
    [h.rawCrit, h.crit, h.overflow, h.cd, h.min, h.max, h.avg],
    [120, 100, 120, 220, 2400, 7680, 7680],
  );
  const v = setup('Justia_1');
  v.team[0].cr = 150;
  const fixed = run(v).rows[0];
  assert.deepEqual([fixed.crit, fixed.cd, fixed.overflow], [0, 0, 0]);
});

test('Olstein removes a visible enemy ATK buff before Gray ticks, even on a different action', () => {
  const s = setup('Gray_1', 'Olstein_2');
  Object.assign(s.enemy, { power: 2000, powerBuff: 50, targets: 2 });
  s.team[1].coverage = 1;
  const poison = run(s).party[0].rows.filter((h) => h.fromEnemy);
  const reduction = poison[0].sources.find((x) => x.includes('ATK Reduction'));
  assert.ok(reduction);
  assert.equal(poison[0].enemyPowerBuff, 0);
  assert.equal(poison[1].enemyPowerBuff, 50);
  assert.equal(poison[1].power, 3000);
  const reference = setup('Gray_1', 'Olstein_2');
  reference.enemy.power = 2000;
  assert.equal(poison[0].power, run(reference).party[0].rows.at(-1).power);
});
test('Lisianne removes initial allied DoTs before absorption, accounting for range exclusions and turn order', () => {
  const s = setup('Lisianne_1', 'Granadair_2', 'Rafina_4');
  s.team[1].initialDots = 2;
  s.team[2].initialDots = 3;
  s.plan.turns = 4;
  assert.equal(run(s).turns[0].party[1].absorbed, 0);
  s.team[0].exclude = ['Rafina'];
  assert.equal(run(s).turns[0].party[1].absorbed, 3);
  s.plan.frames = [{ order: [1, 0, 2] }];
  const r = run(s);
  assert.equal(r.turns[0].party[1].absorbed, 5);
  assert.equal(r.turns[3].party[1].absorbed, 0);
});
