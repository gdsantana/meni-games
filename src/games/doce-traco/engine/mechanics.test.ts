import assert from "node:assert/strict";
import { it } from "node:test";
import type { Level } from "../levels/types";
import { COLS, MAX_GRAINS_WRAP } from "./constants";
import { World } from "./world";
import { draw } from "../testing/play";

const base: Level = { id: 0, name: "", par: 1, solids: [], cups: [], emitters: [{ x: 100, y: 300, rate: 40 }] };
const run = (w: World, s: number) => { for (let i = 0; i < s * 60; i++) w.step(); return w; };
const count = (w: World, y0 = 0, y1 = 640) => w.grains.subarray((y0 / 2) * COLS, (y1 / 2) * COLS).filter((g) => g > 0).length;
const line = { ...base, lines: [[[50, 400], [150, 400]] as [number, number][]] };

it("gravidade: o açúcar sobe, e só inverte na fase que permite", () => {
  const w = new World({ ...base, gravity: { x: 0, y: 0 } });
  w.flip();
  run(w, 1);
  assert.ok(count(w, 0, 300) > 20);
  assert.equal(count(w, 310, 640), 0);
  const fixed = new World(base);
  fixed.flip();
  assert.equal(fixed.gravity, 1);
});

it("gravidade invertida: a linha segura por baixo", () => {
  const w = new World({ ...base, gravity: { x: 0, y: 0 }, lines: [[[40, 200], [100, 140], [160, 200]]] });
  w.flip();
  run(w, 8);
  assert.ok(count(w) > 250);
  assert.equal(count(w, 0, 130), 0);
});

it("tela contínua: nada se perde, e o bico para no limite", () => {
  const w = run(new World({ ...base, wrap: true }), 60);
  assert.ok(count(w, 0, 280) > 0);
  assert.equal(w.grainCount, MAX_GRAINS_WRAP);
  assert.equal(count(w), w.grainCount);
});

it("portal: leva ao outro lado e guarda a cor", () => {
  const w = run(new World({
    ...base,
    filters: [{ x: 80, y: 330, w: 40, h: 14, color: "limao" }],
    portals: [{ from: { x: 80, y: 400 }, to: { x: 220, y: 100 }, w: 40 }],
  }), 5);
  assert.ok(count(w, 420, 640) > 0);
  for (let c = 0; c < w.grains.length; c++) if (w.grains[c] && c % COLS > 100) assert.equal(w.grains[c], 3);
});

it("caneca exclusiva: um grão errado perde a fase", () => {
  const cup = { x: 70, y: 500, w: 60, h: 56, target: 10, strict: true };
  assert.equal(run(new World({ ...base, cups: [{ ...cup, color: "morango" }] }), 5).lost, true);
  const ok = run(new World({ ...base, cups: [cup] }), 5);
  assert.deepEqual([ok.lost, ok.won], [false, true]);
});

it("apagar abre passagem, conta e pode ser desfeito", () => {
  const w = new World({ ...line, erase: true });
  const before = w.solid.slice();
  run(w, 4);
  assert.equal(count(w, 410, 640), 0);
  draw(w, [[100, 380], [100, 420]]);
  assert.equal(w.fixed[0].runs.length, 2);
  assert.deepEqual([w.drawn, w.canUndo], [1, true]);
  run(w, 2);
  assert.ok(count(w, 410, 640) > 0);
  w.undo();
  assert.deepEqual(w.solid, before);
  assert.deepEqual([w.drawn, w.canUndo], [1, false]);
  assert.equal(count(w), w.grainCount);
});

it("apagar no vazio não conta, e linhas da fase não se apagam fora desse modo", () => {
  const w = new World({ ...line, erase: true });
  draw(w, [[250, 100], [250, 200]]);
  assert.deepEqual([w.drawn, w.canUndo], [0, false]);
  const normal = new World(line);
  draw(normal, [[100, 380], [100, 420]]);
  normal.undo();
  assert.equal(normal.fixed[0].runs.length, 1);
});
