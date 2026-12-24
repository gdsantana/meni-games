import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createProgress, runOptions } from './progress';
import { act, advance, createRun, drainEvents, isFlying } from './simulation';
import type { Lane, Obstacle, ObstacleKind, PickupKind, RunState } from './types';

const shapes: Record<string, Partial<Obstacle>> = {
  toothbrush: { length: 0.5, bottom: 0, top: 0.85 }, floss: { length: 0.4, bottom: 0.95, top: 2.7 },
  chair: { length: 1.7, bottom: 0, top: 2.1 }, train: { length: 12, bottom: 0, top: 2.7 }, ramp: { length: 5.5, bottom: 0, top: 2.7 },
};
function emptyRun(...obstacles: [ObstacleKind, Lane, number][]): RunState {
  const run = createRun({ ...runOptions(createProgress(), 1), tutorial: false });
  run.track.end = 1e9;
  run.pickups = [];
  run.obstacles = obstacles.map(([kind, lane, start], id) => ({ id, kind, lane, start, width: 1.7, approach: 0, variant: 0, passed: false, ...shapes[kind] }) as Obstacle);
  return run;
}
function runTo(run: RunState, distance: number) {
  while (run.distance < distance && !run.over) advance(run, 1 / 60);
  return drainEvents(run).map(e => e.type);
}
const drop = (run: RunState, kind: PickupKind, d: number) => run.pickups.push({ id: 999, kind, x: 0, y: 0.8, d, pulled: false });

test('pular passa sobre a escova; rolar passa sob o fio dental', () => {
  const jump = emptyRun(['toothbrush', 0, 12]);
  runTo(jump, 9); act(jump, 'up');
  assert.ok(!runTo(jump, 20).includes('stumble'));
  const roll = emptyRun(['floss', 0, 12]);
  runTo(roll, 10); act(roll, 'down');
  assert.ok(!runTo(roll, 20).includes('stumble'));
});

test('bater em algo leve tropeça; repetir enquanto ela está perto encerra', () => {
  const run = emptyRun(['toothbrush', 0, 12], ['toothbrush', 0, 40]);
  assert.ok(runTo(run, 20).includes('stumble'));
  assert.ok(run.chase > 0 && !run.over);
  assert.ok(runTo(run, 60).includes('caught'));
  assert.ok(run.over);
  const patient = emptyRun(['toothbrush', 0, 12], ['toothbrush', 0, 100]);
  assert.ok(runTo(patient, 95).includes('escaped'));
  runTo(patient, 110);
  assert.equal(patient.over, false);
});

test('bater de frente em algo pesado encerra a corrida', () => {
  const run = emptyRun(['chair', 0, 12]);
  assert.ok(runTo(run, 30).includes('caught'));
});

test('um pulo normal não passa por cima de móveis; o super pulo passa', () => {
  // Em qualquer instante do pulo, a cadeira continua sendo um obstáculo.
  for (let start = 5; start <= 9; start += 0.25) {
    const run = emptyRun(['chair', 0, start]);
    act(run, 'up');
    const events = runTo(run, 14);
    assert.ok(events.includes('caught') || events.includes('stumble'), `passou pela cadeira a ${start} m`);
  }
  const boosted = emptyRun(['chair', 0, 6]);
  boosted.powers.shoes = 5;
  act(boosted, 'up');
  const events = runTo(boosted, 14);
  assert.ok(!events.includes('caught') && !events.includes('stumble'));
});

test('entrar na lateral de um trem devolve para a faixa e conta como tropeço', () => {
  const run = emptyRun(['train', 1, 5]);
  runTo(run, 9); act(run, 'right');
  assert.ok(runTo(run, 14).includes('stumble'));
  assert.equal(run.player.lane, 0);
  assert.equal(run.over, false);
});

test('a rampa leva ao teto do trem e o fim do trem devolve ao chão', () => {
  const run = emptyRun(['ramp', 0, 10], ['train', 0, 15.5]);
  runTo(run, 20);
  assert.ok(Math.abs(run.player.y - 2.7) < 0.01);
  assert.equal(run.stats.roofs, 1);
  runTo(run, 45);
  assert.equal(run.player.y, 0);
  assert.equal(run.over, false);
});

test('a prancha absorve uma batida e abre caminho', () => {
  const run = emptyRun(['chair', 0, 12], ['chair', 0, 18]);
  act(run, 'board');
  assert.equal(run.boards, 1);
  const events = runTo(run, 30);
  assert.ok(events.includes('boardStart') && events.includes('boardBreak'));
  assert.equal(run.over, false);
});

test('pulo pedido pouco antes do pouso é executado ao pousar', () => {
  const run = emptyRun();
  act(run, 'up');
  while (!(run.player.vy < 0 && run.player.y < 0.9)) advance(run, 1 / 60);
  act(run, 'up');
  runTo(run, run.distance + 3);
  assert.equal(run.stats.jumps, 2);
});

test('ímã puxa moedas das outras faixas; asas voam por cima e pousam em pista livre', () => {
  const magnet = emptyRun();
  drop(magnet, 'magnet', 3);
  magnet.pickups.push({ id: 5, kind: 'coin', x: 2, y: 0.75, d: 20, pulled: false });
  runTo(magnet, 25);
  assert.equal(magnet.stats.coins, 1);
  const wings = emptyRun(['chair', 0, 30]);
  drop(wings, 'wings', 3);
  runTo(wings, 30);
  assert.ok(isFlying(wings) && !wings.over);
  runTo(wings, wings.flyUntil + 25);
  assert.equal(wings.over, false);
  assert.equal(wings.player.y, 0);
});
