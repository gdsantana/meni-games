import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseProgress } from '../storage/progress-storage';
import { buyBoard, buyUpgrade, chooseCharacter, createProgress, finishRun, missionsFor, multiplierOf, runOptions } from './progress';

const stats = { distance: 0, coins: 0, jumps: 0, rolls: 0, powers: 0, roofs: 0 };

test('missões acumulam entre corridas e aumentam o multiplicador', () => {
  let progress = createProgress();
  assert.equal(multiplierOf(progress), 1);
  progress = finishRun(progress, { score: 100, boards: 2, stats: { ...stats, coins: 40, jumps: 15, distance: 500 } }).progress;
  assert.equal(progress.missionLevel, 0);
  const result = finishRun(progress, { score: 90.7, boards: 1, stats: { ...stats, coins: 40 } });
  assert.ok(result.levelUp && !result.newBest);
  assert.equal(multiplierOf(result.progress), 2);
  assert.deepEqual(result.progress.missionProgress, [0, 0, 0]);
  assert.equal(result.progress.coins, 80);
  for (let level = 0; level < 40; level++) assert.equal(new Set(missionsFor(level).map(m => m.text)).size, 3);
});

test('a loja cobra o preço e nunca deixa saldo negativo', () => {
  const poor = createProgress();
  assert.equal(buyUpgrade(poor, 'magnet'), poor);
  assert.equal(buyBoard(poor), poor);
  assert.equal(chooseCharacter(poor, 'dino'), poor);
  const rich = { ...poor, coins: 1000 };
  assert.equal(chooseCharacter(rich, 'dino').coins, 0);
  assert.equal(chooseCharacter(rich, 'leo').coins, 1000);
  const upgraded = buyUpgrade(rich, 'magnet');
  assert.equal(upgraded.coins, 850);
  assert.ok(runOptions(upgraded, 1).durations.magnet > runOptions(rich, 1).durations.magnet);
});

test('progresso salvo é validado', () => {
  const progress = createProgress();
  assert.deepEqual(parseProgress(JSON.parse(JSON.stringify(progress))), progress);
  assert.equal(parseProgress(null), null);
  assert.equal(parseProgress({ ...progress, coins: -1 }), null);
  assert.equal(parseProgress({ ...progress, character: 'dino' }), null);
  assert.equal(parseProgress({ ...progress, upgrades: { magnet: 9 } }), null);
});
