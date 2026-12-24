import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BOT_TICK, planAction } from './bot';
import { LANES, reactionTimeAt, speedAt } from './config';
import { createProgress, runOptions } from './progress';
import { act, advance, createRun, drainEvents } from './simulation';
import { encounter } from './track';

const options = (seed: number, tutorial = false) => ({ ...runOptions(createProgress(), seed), tutorial });

test('toda pista gerada pode ser vencida sem tropeçar, inclusive na velocidade máxima', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const run = createRun(options(seed, seed % 4 === 0));
    // Metade das sementes começa adiantada, para exercitar as velocidades altas.
    if (seed % 2) { run.distance = 6000; run.track.end = 6040; run.obstacles = []; run.pickups = []; run.track.nextPower = 6100; }
    const goal = run.distance + 2500;
    while (run.distance < goal) {
      const action = planAction(run);
      assert.notEqual(action, undefined, `semente ${seed}: sem saída em ${run.distance.toFixed(0)} m`);
      if (action) act(run, action);
      advance(run, BOT_TICK);
      const events = drainEvents(run);
      assert.ok(!run.over && !events.some(e => e.type === 'stumble'), `semente ${seed}: tropeço em ${run.distance.toFixed(0)} m`);
    }
    assert.ok(run.stats.coins > 50);
  }
});

test('o robô reconhece uma parede sem saída', () => {
  const run = createRun(options(1));
  run.obstacles = LANES.map((lane, id) => ({ id, kind: 'chair', lane, start: 10, length: 1.7, bottom: 0, top: 2.1, width: 1.6, approach: 0, variant: 0, passed: false }));
  assert.equal(planAction(run), undefined);
});

test('nunca há três bloqueios lado a lado e o tempo de reação tem piso', () => {
  const heavy = new Set(['chair', 'cabinet', 'train']);
  for (let seed = 100; seed < 160; seed++) {
    const run = createRun(options(seed));
    run.distance = 4000;
    advance(run, 0);
    const blocks = run.obstacles.filter(o => heavy.has(o.kind));
    for (const a of blocks) {
      const zone = encounter(a);
      const lanes = new Set(blocks.filter(b => encounter(b).from < zone.to && encounter(b).to > zone.from).map(b => b.lane));
      assert.ok(lanes.size < LANES.length, `semente ${seed}: parede em ${a.start}`);
    }
  }
  assert.ok(reactionTimeAt(1e6) >= 0.69);
  assert.ok(speedAt(1e6) <= 25);
});

test('a mesma semente gera a mesma pista', () => {
  assert.deepEqual(createRun(options(7)).obstacles, createRun(options(7)).obstacles);
  assert.notDeepEqual(createRun(options(7)).obstacles, createRun(options(8)).obstacles);
});
