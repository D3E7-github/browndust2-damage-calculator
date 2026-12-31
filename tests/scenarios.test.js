const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  defaults,
  newFormation,
  newSlot,
  resolve,
  runBattle,
  targeting,
  rangeCode,
} = require('../src/engine.js');
const catalog = require('../src/catalog.json');
const patterns = require('../src/ranges.json');
const db = Object.fromEntries(catalog.map((c) => [c.id, c]));
const run = (s) => runBattle(s, db);
function setup(...ids) {
  const s = defaults(db);
  s.team = ids.map((id) => ({ ...newSlot(db[id]), power: 1000, cr: 0, cd: 100 }));
  Object.assign(s.enemy, { def: 0, mres: 0, element: 'none' });
  s.mods.sp = 20;
  return s;
}
function boss(s, parts) {
  s.formation.enabled = true;
  s.formation.cells.fill(-1);
  for (const [k, v] of Object.entries(parts)) s.formation.cells[k] = v;
}
test('One shared shield loses each hit exactly once, even across parts and turns', () => {
  const s = setup('Kry_1', 'Loen_1');
  s.team.forEach((x) => (x.mode = 'basic'));
  s.enemy.guard = 4500;
  s.plan.turns = 3;
  boss(s, { 0: 0, 4: 100 });
  const r = run(s);
  assert.deepEqual(
    r.turns.map((t) => t.bossHP),
    [1001500, 998500, 995500],
  );
  assert.deepEqual(r.health, [995500, 995500]);
  s.team[1] = null;
  boss(s, { 0: 0 });
  const one = run(s);
  s.formation.enabled = false;
  assert.deepEqual(
    one.turns.map((t) => t.bossHP),
    run(s).turns.map((t) => t.health[0]),
  );
  s.enemy.targets = 2;
  s.team[0].coverage = 1;
  assert.deepEqual(run(s).health, [1001500, 1004500]);
});
test('Shield removal respects the action sequence even when the cell order is reversed', () => {
  const s = setup('Kry_1', 'Scheherazade_1');
  s.team[0].mode = 'basic';
  s.enemy.guard = 8000;
  boss(s, { 0: 0, 11: 0 });
  for (const aim of [
    [0, 11],
    [11, 0],
  ]) {
    s.formation.aim = aim;
    const r = run(s);
    assert.equal(r.avg, 1000 + 3400 + 3740 + 4080);
    assert.equal(r.bossHP, s.enemy.hp - 3740 - 4080);
  }
  const t = setup('Rafina_1');
  t.enemy.guard = 999999;
  t.enemy.barrier = 50;
  boss(t, { 4: 0 });
  const hit = run(t);
  assert.equal(hit.rows[0].barrier, 0);
  assert.equal(hit.bossHP, t.enemy.hp - hit.avg);
});
test('Concentrated Fire counts once, Nightmare counts once, and both expire', () => {
  const s = setup('Rigenette_1', 'Sonya_2', 'Blade_3');
  assert.equal(run(s).party[2].rows[0].coef, 600 + 160 * 2);
  s.team[1].mode = 'off';
  assert.equal(run(s).party[2].rows[0].coef, 760);
  const t = setup('Rigenette_1', 'Palette_2');
  t.enemy.debuffs = 5;
  assert.equal(run(t).party[1].rows[0].coef, 65);
  t.enemy.debuffs = 6;
  assert.equal(run(t).party[1].rows[0].coef, 200);
  s.team[1].mode = 'skill';
  s.plan.turns = 4;
  s.plan.moves[0] = s.plan.moves[1] = ['auto', 'off', 'off', 'off'];
  s.plan.moves[2] = ['off', 'off', 'off', 'auto'];
  assert.equal(run(s).turns[3].party[2].rows[0].coef, 600);
});
test('Cooldown reduction and Augmentation reach the same next attacker past a support', () => {
  const s = setup('Helena_3', 'Diana_1', 'Loen_1');
  s.plan.turns = 2;
  s.plan.moves[0] = s.plan.moves[1] = ['off', 'auto'];
  const a = run(s).turns[1].party[2];
  assert.equal(a.s.mode, 'skill');
  assert.equal(a.rows[0].amp, 200);
  s.plan.moves[0][1] = 'off';
  assert.equal(run(s).turns[1].party[2].s.mode, 'basic');
});
test('A pending Cooldown reduction previews an attack from Skip without consuming it', () => {
  const s = setup('Helena_3', 'Loen_1', 'Levia_1');
  // Use two different eligible allies. Only one of them can spend the effect.
  s.plan.turns = 2;
  s.plan.moves[0] = ['off', 'auto'];
  s.plan.moves[1] = ['auto', 'off'];
  const passed = run(s).turns[1].party;
  assert.equal(passed[1].cooldowns.Loen_1, undefined);
  assert.equal(passed[1].s.mode, 'off');
  assert.equal(passed[2].rows[0].amp, 200);
  s.plan.moves[1][1] = 'Loen_1';
  const chosen = run(s).turns[1].party;
  assert.equal(chosen[1].s.mode, 'skill');
  assert.equal(chosen[1].rows[0].amp, 200);
  assert.equal(chosen[2].rows[0].amp, 0);
  s.plan.moves[0][1] = 'off';
  s.plan.moves[1][1] = 'off';
  assert.ok(run(s).turns[1].party[1].cooldowns.Loen_1 > 0);
});
test('Hit details expose both HP and Energy Guard terms and preserve the original source', () => {
  const s = setup('Granhildr_3');
  Object.assign(s.team[0], { hp: 11111, guard: 3333 });
  const row = run(s).rows[0];
  assert.equal(row.costume, db.Granhildr_3.name);
  assert.equal(row.guardPower, 3333);
  assert.ok(row.guardCoef > 0);
  assert.equal(row.base, Math.floor((11111 * row.coef) / 100) + Math.floor((3333 * row.guardCoef) / 100));
  const custom = structuredClone(db.Granhildr_3);
  delete custom.effects[0].guard;
  const customHit = runBattle(s, { ...db, Granhildr_3: custom }).rows[0];
  assert.equal(customHit.guardCoef, customHit.coef);
  s.team[0].mode = 'basic';
  const basic = run(s).rows[0];
  assert.equal(basic.guardPower, 0);
  assert.equal(basic.costume, 'Basic Attack');
});
test('Custom After First Hit team buffs apply to attacks in other lanes, debuffs do not', () => {
  const s = setup('Loen_1', 'Levia_1');
  boss(s, { 0: 0, 11: 0 });
  s.formation.aim = [0, 11];
  const custom = structuredClone(db.Loen_1);
  custom.range = '007';
  custom.potential = [];
  custom.effects.push(
    { key: 'matk', when: 'first', to: 'team', value: 50, duration: 2 },
    { key: 'vuln', when: 'first', to: 'enemy', value: 70, duration: 2 },
  );
  const data = { ...db, Loen_1: custom };
  const r = runBattle(s, data);
  assert.equal(r.party[0].rows[0].power, 1000);
  const hit = r.party[1].rows.find((x) => x.cell === 11);
  assert.equal(hit.power, 1500);
  assert.equal(
    hit.sources.some((x) => x.includes('Loen · Vulnerability')),
    false,
  );
});
test('Tyr uses the actual SP cost after reductions or increases', () => {
  const s = setup('Refithea_3', 'Tyr_2');
  let a = run(s).party[1];
  assert.equal(a.cost, 3);
  assert.equal(a.rows[0].coef, 300 + 3 * 220);
  s.team[0].mode = 'off';
  s.plan.turns = 2;
  s.plan.moves[1] = ['Tyr_1', 'Tyr_2'];
  a = run(s).turns[1].party[1];
  assert.equal(a.cost, 6);
  assert.equal(a.rows[0].coef, 300 + 6 * 220);
});
test('Valze counts a Bleed inflicted by another ally just once', () => {
  const s = setup('Dalvi_1', 'Valze_2');
  assert.equal(run(s).party[1].rows.at(-1).amp, 10);
  s.enemy.dot = true;
  assert.equal(run(s).party[1].rows.at(-1).amp, 15);
});
test('Every upgrade combination, including intermediate Burst and mixed Potential', (t) => {
  let count = 0;
  for (const c of catalog) {
    const s = setup(c.id);
    const slot = s.team[0];
    slot.received = 300;
    slot.taken = 2;
    for (let lvl = 0; lvl < 6; lvl++)
      for (let mask = 0; mask < 2 ** c.potential.length; mask++)
        for (let burst = 0; burst <= c.burst.length; burst++) {
          Object.assign(slot, { lvl, pots: c.potential.map((_, i) => Boolean(mask & (1 << i))), burst });
          const result = run(s),
            a = result.turns[0].party[0];
          const label = [c.id, lvl, mask, burst].join('/');
          assert.ok(patterns[rangeCode(c, slot)], label);
          assert.equal(a.s.mode, 'skill', label);
          assert.ok(Number.isInteger(a.cost) && a.cost >= 0 && a.cost <= 20, label);
          assert.ok(Number.isInteger(a.cooldown) && a.cooldown >= 0, label);
          assert.ok(result.remaining >= 0 && result.remaining <= 20, label);
          assert.ok([result.min, result.max, result.avg, result.bossHP].every(Number.isFinite), label);
          assert.ok(result.avg >= 0 && result.min <= result.avg && result.avg <= result.max, label);
          assert.equal(
            result.rows.filter((h) => h.label.startsWith('Hit ')).length,
            a.effects.filter((e) => e.key === 'hit').reduce((n, e) => n + e.hits, 0),
            label,
          );
          count++;
        }
  }
  t.diagnostic(count + ' upgrade combinations');
});
test('Each Range at every possible Main Target on both full grids clips without wrapping', (t) => {
  let count = 0;
  const s = setup('Kry_1'),
    base = db.Kry_1;
  for (const guild of [false, true]) {
    const f = (s.formation = newFormation(guild));
    f.enabled = true;
    f.cells.fill(0);
    const cells = f.cells.map((_, i) => i),
      w = guild ? 5 : 4;
    for (const [code, offsets] of Object.entries(patterns)) {
      const c = { ...base, range: code, potential: [] };
      const a = { c, s: newSlot(c), i: 0, ...resolve(c, newSlot(c)) };
      const shape = new Set(offsets.map(String));
      assert.equal(shape.size, offsets.length, code);
      for (const k of cells) {
        f.aim[0] = k;
        const expected = cells.filter((j) =>
          shape.has(String([(j % w) - (k % w), Math.floor(j / w) - Math.floor(k / w)])),
        );
        const area = targeting(s, a, cells);
        assert.equal(area.main, k);
        assert.deepEqual(area.hits, expected, code + ' at ' + k);
        assert.ok(area.hits.includes(k), code);
        count++;
      }
    }
  }
  t.diagnostic(count + ' placements');
});

test('Randomized ten-turn parties conserve SP, damage and health on all field types', (t) => {
  // A fixed seed makes every failing plan reproducible.
  let seed = 45271;
  function rand(n) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return Math.floor((seed * n) / 4294967296);
  }
  const pick = (xs) => xs[rand(xs.length)];
  const shuffle = (xs) => {
    const out = xs.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = rand(i + 1);
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  const heroes = new Map();
  for (const c of catalog) {
    if (!heroes.has(c.hero)) heroes.set(c.hero, []);
    heroes.get(c.hero).push(c.id);
  }
  const partySlots = [0, 1, 2, 3, 4];
  const near = (x, y, msg) =>
    assert.ok(Math.abs(x - y) < Math.max(1, Math.abs(y)) * 1e-10, msg + ' ' + x + ' != ' + y);
  const cases = 1000;
  for (let idx = 0; idx < cases; idx++) {
    const costumes = shuffle([...heroes.values()]).slice(0, 5);
    const s = setup(...costumes.map(pick));
    const f = (s.formation = newFormation(idx % 3 === 2));
    f.enabled = idx % 3 !== 0;
    f.cells = f.cells.map(() => pick([-1, -1, 0, 0, 50, 100, 200]));
    f.cells[rand(f.cells.length)] = 100;
    const cells = f.cells.flatMap((x, i) => (x < 0 ? [] : [i]));
    Object.assign(s.enemy, {
      targets: 1 + rand(8),
      hp: 100000 + rand(5000000),
      guard: rand(1000000),
      barrier: rand(101),
      def: rand(110),
      mres: rand(110),
      evade: rand(101),
      crRes: rand(60),
      cdRes: rand(90),
      element: pick(['wind', 'dark', 'light', 'fire', 'water', 'none']),
      dot: !!rand(2),
      bleed: rand(6),
      chain: rand(12),
      weak: rand(200),
      collision: true,
    });
    Object.assign(s.mods, { sp: rand(21), step: rand(20), chain: rand(3), atk: rand(250), matk: rand(100) });
    Object.assign(s.plan, { turns: 10, stride: 1 + rand(2), regen: rand(15), basic: rand(5) });
    for (const i of partySlots) {
      if (rand(12) === 0) {
        s.team[i] = null;
        continue;
      }
      for (const id of costumes[i]) {
        const c = db[id],
          slot = newSlot(c);
        Object.assign(slot, {
          power: rand(4000),
          cd: rand(750),
          cr: rand(101),
          lvl: rand(6),
          burst: rand(c.burst.length + 1),
          pots: c.potential.map(() => !!rand(2)),
          extraSP: rand(3),
          stacks: rand(15),
          taken: rand(6),
          received: rand(10000),
          coverage: rand(6),
        });
        if (id === s.team[i].id) s.team[i] = slot;
        else s.profiles[id] = slot;
      }
      s.plan.moves[i] = Array.from({ length: 10 }, () => pick(['off', 'basic', 'auto', ...costumes[i]]));
    }
    s.plan.frames = Array.from({ length: 10 }, () => ({
      positions: shuffle(f.cells.map((_, i) => i)).slice(0, 5),
      order: shuffle(partySlots),
      aim: partySlots.map(() => (rand(2) ? -1 : pick(cells))),
    }));
    const snapshot = JSON.stringify(s);
    const r = run(s);
    assert.equal(JSON.stringify(s), snapshot);
    let lastHP = s.enemy.hp + s.enemy.guard,
      sp = s.mods.sp;
    for (const turn of r.turns) {
      const context = 'case ' + idx + ' turn ' + turn.round;
      assert.equal(turn.start, sp, context);
      for (const i of turn.order) {
        const a = turn.party[i];
        if (!a) continue;
        assert.equal(a.available, sp, context);
        assert.ok(a.cost >= 0 && a.cost <= sp, context);
        if (a.s.mode === 'skill') assert.equal(a.cooldowns[a.c.id], undefined, context);
        else assert.equal(a.cost, 0, context);
        sp += a.gain - a.cost;
        assert.ok(sp >= 0 && sp <= 20, context);
        if (f.enabled && a.area) {
          assert.ok(
            a.area.hits.every((cell) => f.cells[cell] >= 0),
            context,
          );
          if (a.area.hits.length) assert.ok(a.area.hits.includes(a.area.main), context);
        }
      }
      assert.ok(turn.remaining >= sp && turn.remaining <= 20, context);
      assert.equal(turn.remaining, turn.start - turn.sp + turn.restored, context);
      sp = Math.min(20, turn.remaining + s.plan.regen);
      assert.ok(turn.bossHP >= 0 && turn.bossHP <= lastHP, context);
      if (f.enabled) assert.ok(turn.bossHP <= Math.max(0, lastHP - turn.avg) + 0.00001, context);
      lastHP = turn.bossHP;
      for (const h of turn.rows) {
        assert.ok(h.min >= 0 && h.max >= h.min && h.avg >= 0 && h.avg <= h.max + 1e-5, context);
        assert.ok(h.chain >= 0 && h.res >= 0 && h.res <= 90, context);
        if (f.enabled) assert.equal(h.weakPoint, f.cells[h.cell], context);
      }
      for (const k of ['avg', 'min', 'max']) {
        near(
          turn[k],
          turn.rows.reduce((a, h) => a + h[k], 0),
          context,
        );
        near(
          turn[k],
          turn.party.reduce((a, x) => a + (x?.[k] ?? 0), 0),
          context,
        );
      }
    }
    near(
      r.avg,
      r.party.reduce((a, x) => a + (x?.avg ?? 0), 0),
      'case ' + idx,
    );
  }
  t.diagnostic(cases + ' ten-turn plans');
});

test('Recovery at phase end expires after four phases and respects the SP cap', () => {
  const s = setup('Granadair_1');
  s.plan.regen = 0;
  s.mods.sp = 1;
  s.plan.turns = 6;
  s.plan.moves[0] = ['auto', 'off', 'off', 'off', 'off', 'off'];
  assert.deepEqual(
    run(s).turns.map((t) => t.remaining),
    [2, 4, 4, 4, 4, 4],
  );
  s.plan.stride = 1;
  assert.deepEqual(
    run(s).turns.map((t) => t.remaining),
    [1, 2, 3, 4, 4, 4],
  );
  s.mods.sp = 20;
  assert.deepEqual(
    run(s).turns.map((t) => t.remaining),
    [20, 20, 20, 20, 20, 20],
  );
});
test('Bloodfever stacks from the previous costume contribute to Valze hits until expiry', () => {
  const s = setup('Valze_2');
  s.plan.turns = 2;
  s.plan.moves[0] = ['Valze_2', 'Valze_1'];
  assert.equal(run(s).turns[1].rows[0].coef, 30 * 6);
  s.plan.turns = 4;
  s.plan.moves[0] = ['Valze_2', 'off', 'off', 'Valze_1'];
  assert.equal(run(s).turns[3].rows[0].coef, 30 * 5);
});
test('An unavailable support skill becomes the next actual attack for Helena', () => {
  const s = setup('Helena_3', 'Diana_1', 'Loen_1');
  s.plan.turns = 2;
  s.plan.moves[0] = ['off', 'auto'];
  const party = run(s).turns[1].party;
  assert.equal(party[1].rows[0].amp, 200);
  assert.equal(party[2].rows[0].amp, 0);
  assert.equal(party[2].s.mode, 'basic');
});

test('Fallen Wings reproduces the reported party and separates refunded SP from reserved SP', () => {
  const s = defaults(db);
  s.team.splice(1, 1);
  s.team.push(newSlot(db.Olivier_1));
  const t = run(s).turns[0],
    a = t.party[4];
  assert.deepEqual([a.available, a.cost, a.rampage, a.rows[0].coef], [6, 6, 5, 750]);
  assert.deepEqual([Math.round(a.avg), Math.round(t.avg), t.remaining], [29410, 1414613, 0]);
  s.plan.rampage = 'planned';
  const p = run(s).turns[0];
  assert.deepEqual([p.party[4].rampage, p.party[4].rows[0].coef, p.remaining], [2, 450, 3]);
  s.plan.turns = 2;
  const fallback = run(s).turns[1].party[4];
  assert.equal(fallback.s.mode, 'basic');
  assert.equal(fallback.cost, 0);
  assert.equal(fallback.rampage, undefined);
});
test('Rampage works for 0–20 SP, every level, multiple cells and old manual overrides', () => {
  const s = setup('Olivier_1');
  s.team[0].extraSP = 9;
  s.enemy.targets = 3;
  for (let level = 0; level < 6; level++) {
    s.team[0].lvl = level;
    const base = level === 0 ? 2 : 1;
    const { VALUE1, VALUE2 } = db.Olivier_1.levels[level];
    for (let sp = 0; sp <= 20; sp++) {
      s.mods.sp = sp;
      const r = run(s).turns[0],
        a = r.party[0];
      if (sp < base) {
        assert.equal(a.s.mode, 'basic');
        assert.equal(r.remaining, sp + 1);
        continue;
      }
      assert.equal(a.cost, sp);
      assert.equal(r.remaining, 0);
      assert.equal(a.rampage, sp - base);
      assert.equal(a.rows.length, 3);
      for (const hit of a.rows) assert.equal(hit.coef, VALUE1 + 20 + (sp - base) * (VALUE2 + 8));
    }
  }
});
test('Rampage reserves later actions and reapplies the SP cap to their refunds', () => {
  const s = setup('Olivier_1', 'Helena_1', 'Loen_1');
  const a = run(s).turns[0];
  assert.deepEqual(
    a.party.map((x) => x.cost),
    [19, 1, 5],
  );
  assert.deepEqual(
    a.party.map((x) => x.gain),
    [0, 6, 0],
  );
  assert.equal(a.remaining, 1);
  s.plan.frames = [{ order: [1, 0, 2] }];
  const b = run(s).turns[0];
  assert.deepEqual(
    b.party.map((x) => x.cost),
    [15, 1, 5],
  );
  assert.equal(b.remaining, 0);
  s.plan.moves[0] = ['Olivier_2'];
  const c = run(s).turns[0].party[0];
  assert.equal(c.cost, 2);
  assert.equal(c.gain, 1);
  assert.equal(c.rampage, undefined);
});
test('Yozakura augments just one Basic Attack after skipping, even when changing target', () => {
  const s = setup('Yozakura_1');
  boss(s, { 0: 0, 11: 0 });
  s.plan.turns = 4;
  s.plan.moves[0] = ['auto', 'off', 'basic', 'basic'];
  s.plan.frames = [0, 0, 11, 0].map((cell) => ({ order: [0], positions: [0], aim: [cell] }));
  const r = run(s);
  assert.deepEqual(
    r.rows.map((h) => h.amp),
    [0, 0, 0, 1200, 0],
  );
  assert.equal(r.turns[2].avg, 13000);
});
test('Alec Burst strips Energy Guard while leaving Barrier intact on both target types', () => {
  const s = setup('Alec_2');
  Object.assign(s.enemy, { guard: 50000, barrier: 50 });
  for (const shared of [false, true]) {
    if (shared) boss(s, { 4: 0 });
    for (const burst of [0, 1]) {
      s.team[0].burst = burst;
      const r = run(s);
      assert.equal(r.rows[0].targetBarrier, 50);
      assert.equal(r.rows[0].barrier, 0); // Fixed DMG ignores the existing Barrier
      assert.equal(r.bossHP, s.enemy.hp + (burst ? 0 : s.enemy.guard) - r.avg);
    }
  }
});
test('Frostbite from Cynthia expires on hit eight, including her own hits, per cell', () => {
  const s = setup('Cynthia_1', 'Zenith_1');
  s.enemy.targets = 2;
  s.team[1].coverage = 1;
  const r = run(s);
  assert.deepEqual(
    r.rows.filter((h) => h.label.startsWith('Frostbite')).map((h) => h.cell),
    [1],
  );
  s.team[1].changes[0] = { hits: 5 };
  s.plan.turns = 2;
  s.plan.moves[0] = ['auto', 'off'];
  s.plan.moves[1] = ['auto', 'basic'];
  const t = run(s).turns;
  assert.deepEqual(
    t.map((x) => x.rows.filter((h) => h.label.startsWith('Frostbite') && h.cell === 0).length),
    [2, 0],
  );
});
test('Resonance uses distinct active targets in casting order and expires with the status', () => {
  const s = setup('Celia_1', 'Elise_3');
  s.enemy.targets = 5;
  s.team[0].coverage = 3;
  assert.equal(run(s).party[1].rows[0].amp, 130);
  s.plan.frames = [{ order: [1, 0] }];
  assert.equal(run(s).party[1].rows[0].amp, 100);
  const x = setup('Nekyndalia_1');
  x.enemy.targets = 2;
  x.plan.turns = 2;
  x.plan.moves[0] = ['auto', 'Nekyndalia_2'];
  assert.equal(run(x).turns[1].rows[0].step, 14);
  x.plan.turns = 4;
  x.plan.moves[0] = ['auto', 'off', 'off', 'Nekyndalia_2'];
  assert.equal(run(x).turns[3].rows[0].step, 10);
});
test('Ikaruga loses the ATK boost after being hit', () => {
  const s = setup('Ikaruga_1');
  s.plan.turns = 2;
  assert.equal(run(s).turns[1].rows[0].power, 2000);
  s.team[0].taken = 1;
  assert.equal(run(s).turns[0].rows[0].power, 2000);
  assert.equal(run(s).turns[1].rows[0].power, 1000);
});
test('Basic Attack reference across elements, defenses and Evasion for the whole catalog', () => {
  const bonus = { fire: 'wind', wind: 'water', water: 'fire', dark: 'light', light: 'dark' };
  for (const c of catalog) {
    const s = setup(c.id);
    Object.assign(s.team[0], { mode: 'basic', power: 10000, cr: 40, cd: 200, prop: 50 });
    for (const element of [...Object.keys(bonus), 'none'])
      for (const res of [0, 75, 125])
        for (const evade of [0, 25, 100]) {
          Object.assign(s.enemy, {
            element,
            def: c.magic ? 10 : res,
            mres: c.magic ? res : 10,
            evade,
            weak: 100,
          });
          const prop = bonus[c.element] === element ? 1.5 : bonus[element] === c.element ? 0.5 : 1;
          const base = 100 * (100 - Math.min(res, 90)) * prop * 2;
          const r = run(s);
          assert.deepEqual([r.min, r.max, r.avg], [base, 3 * base, base * 1.8 * (1 - evade / 100)], c.id);
        }
  }
});
test('Acceleration follows Luvencia when she changes cells and expires by phase', () => {
  const s = setup('Luvencia_3');
  s.plan.turns = 5;
  s.plan.moves[0] = ['auto', 'basic', 'basic', 'basic', 'basic'];
  s.formation.enabled = true;
  s.formation.cells.fill(0);
  s.plan.frames = [5, 0, 11, 0, 0].map((i) => ({ order: [0], positions: [0], aim: [i] }));
  const r = run(s);
  assert.ok(r.turns[0].rows.length > 8);
  assert.deepEqual(
    r.turns.map((t) => t.rows[0].power),
    [1000, 1240, 1030, 1030, 1000],
  );
  s.team[0].stacks = 25;
  assert.equal(run(s).rows[0].step, 20);
});
test('The original skill text resolves for every costume level and uses supported resource rules', () => {
  const resources = new Set([
    'gain',
    'end',
    'hits',
    'use',
    'costUp',
    'costDown',
    'costTargets',
    'cdNext',
    'cdTaken',
    'cdTargets',
    'taken',
    'discount',
    'rampage',
  ]);
  for (const c of catalog) {
    for (let lvl = 0; lvl < 6; lvl++) {
      const skill = resolve(c, { ...newSlot(c), lvl, burst: c.burst.length });
      for (const [, key] of c.skillText.matchAll(/{(\w+)}/g))
        assert.ok(Number.isFinite(skill.values[key]), c.id + '/' + key);
      for (const r of skill.resource) {
        assert.ok(resources.has(r.kind), c.id);
        if (r.kind !== 'rampage') assert.ok(Number.isFinite(r.n) && r.n >= 0, c.id);
      }
    }
  }
});
