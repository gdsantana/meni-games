import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { levels } from "../levels";
import type { Level } from "../levels/types";
import { CELL, COLS, ROWS } from "./constants";
import { World } from "./world";

const level01 = levels[0];

const run = (w: World, seconds: number) => { for (let i = 0; i < seconds * 60; i++) w.step(); };
const line = (w: World, ...pts: [number, number][]) => {
  w.beginStroke(...pts[0]);
  pts.slice(1).forEach((p) => w.extendStroke(...p));
  w.endStroke();
};
/** Passos até vencer, ou -1. */
const solve = (w: World, seconds = 30) => {
  for (let i = 1; i <= seconds * 60; i++) { w.step(); if (w.won) return i; }
  return -1;
};
const reference: [number, number][] = [[80, 290], [262, 470]];
const grainsBelow = (w: World, y: number) =>
  w.grains.subarray(Math.floor(y / CELL) * COLS).reduce((a, g) => a + (g ? 1 : 0), 0);

describe("level 1", () => {
  it("não enche a caneca se nada for desenhado", () => {
    const w = new World(level01);
    run(w, 30);
    assert.equal(w.cups[0].remaining, 100);
  });

  it("é vencido por uma rampa, sempre igual para a mesma semente", () => {
    const steps = [1, 1].map((seed) => { const w = new World(level01, seed); line(w, ...reference); return solve(w); });
    assert.ok(steps[0] > 0);
    assert.equal(steps[1], steps[0]);
  });

  it("é vencido com qualquer semente e por caminhos diferentes", () => {
    const paths: [number, number][][] = [
      reference,
      [[85, 400], [265, 485]],
      [[85, 180], [150, 300], [270, 440]],
    ];
    for (const path of paths) for (let seed = 1; seed <= 10; seed++) {
      const w = new World(level01, seed);
      line(w, ...path);
      assert.ok(solve(w) > 0, `semente ${seed}, caminho ${path}`);
    }
  });
});

describe("física", () => {
  it("açúcar não atravessa linha feita com um único movimento longo", () => {
    for (const [a, b] of [[300, 300], [250, 350], [120, 600]]) {
      // V fechado: tudo que cai tem de ficar dentro.
      const w = new World({ ...level01, cups: [] } as Level);
      w.step();
      line(w, [20, a - 60], [100, b], [190, a - 60]);
      run(w, 20);
      assert.ok(w.grainCount > 300);
      assert.equal(grainsBelow(w, b + 8), 0);
    }
  });

  it("rampa de 10° escorre e linha plana segura", () => {
    const reached = (drop: number) => {
      const w = new World({ ...level01, cups: [] } as Level);
      line(w, [20, 300], [280, 300 + drop]);
      let out = 0;
      for (let i = 0; i < 900; i++) { w.step(); out += grainsBelow(w, 500); }
      return out;
    };
    assert.ok(reached(260 * Math.tan((10 * Math.PI) / 180)) > 0);
    assert.equal(reached(0), 0);
  });

  it("mantém a contagem de grãos coerente com a grade", () => {
    const w = new World(level01);
    line(w, ...reference);
    run(w, 3);
    line(w, [70, 250], [130, 250]); // por cima do açúcar caindo
    run(w, 3);
    assert.equal(w.grains.reduce((a, g) => a + (g ? 1 : 0), 0), w.grainCount);
    assert.equal(w.grains.some((g, c) => g > 0 && w.solid[c] > 0), false);
  });
});

describe("desenho", () => {
  it("desfazer remove só o último traço, mesmo com cruzamento", () => {
    const w = new World(level01);
    line(w, [50, 300], [200, 300]);
    const before = w.solid.slice();
    line(w, [120, 220], [120, 380]);
    w.undo();
    assert.equal(w.strokes.length, 1);
    assert.deepEqual(w.solid, before);
  });

  it("ignora toque acidental", () => {
    const w = new World(level01);
    const before = w.solid.slice();
    line(w, [100, 300], [102, 301]);
    assert.equal(w.strokes.length, 0);
    assert.deepEqual(w.solid, before);
  });

  it("conta linhas desfeitas, mas não toques acidentais", () => {
    const w = new World(level01);
    line(w, [50, 300], [200, 300]);
    w.undo();
    line(w, [100, 300], [102, 301]);
    line(w, [50, 300], [200, 300]);
    assert.equal(w.drawn, 2);
  });

  it("não desenha sobre a caneca e parte a linha ali", () => {
    const w = new World(level01);
    const before = w.solid.slice();
    line(w, [200, 530], [350, 530]);
    assert.equal(w.strokes[0].runs.length, 2);
    const c = Math.floor(530 / CELL) * COLS + Math.floor(280 / CELL);
    assert.equal(w.solid[c], before[c]);
  });

  it("aceita traço que sai da tela", () => {
    const w = new World(level01);
    line(w, [100, 300], [-50, 300], [-50, 900], [500, 900], [500, 300], [300, 300]);
    assert.equal(w.strokes[0].runs.length, 2);
    assert.equal(w.solid.length, COLS * ROWS);
  });
});

it("açúcar que cai no pires escorre para fora", () => {
  const w = new World({ ...level01, emitters: [{ x: 246, y: 110, rate: 20 }] });
  run(w, 10);
  assert.equal(w.cups[0].remaining, 100);
  const row = (500 + 56) / CELL - 1;
  assert.ok(w.grains.subarray((row - 12) * COLS, row * COLS).reduce((a, g) => a + (g ? 1 : 0), 0) < 40);
});
