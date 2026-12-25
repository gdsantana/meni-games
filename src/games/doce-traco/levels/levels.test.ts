import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { levels, packs } from "./index";
import { WORLD_H, WORLD_W } from "../engine/constants";
import { World } from "../engine/world";
import { play } from "../testing/play";
import { solutions, type Step } from "../testing/solutions";

it("fases são numeradas em sequência em cada pacote", () => {
  packs.forEach((p, k) => assert.deepEqual(p.levels.map((l) => l.id), p.levels.map((_, i) => k * 100 + i + 1)));
});

for (const level of levels) describe(`fase ${level.id}: ${level.name}`, () => {
  it("tem solução com qualquer semente", () => {
    for (let seed = 1; seed <= 3; seed++) assert.ok(play(level, solutions[level.id], seed) > 0, `semente ${seed}`);
  });

  it("a solução cumpre a meta de linhas", () => {
    assert.ok(solutions[level.id].filter(Array.isArray).length <= level.par);
  });

  it("não se resolve sozinha: nenhuma caneca recebe açúcar sem desenho", () => {
    const w = new World(level, 1);
    for (let i = 0; i < 30 * 60; i++) {
      w.step();
      if (level.gravity && i % 600 === 599) w.flip();
    }
    assert.equal(w.won, false);
    // Sem mexer em nada, nenhuma caneca deveria sequer começar a encher.
    if (!level.gravity) assert.deepEqual(w.cups.map((c) => c.remaining), level.cups.map((c) => c.target));
  });

  it("cabe na tela, com as canecas longe das bordas", () => {
    for (const c of level.cups) {
      assert.ok(c.x >= 24);
      assert.ok(c.x + c.w <= WORLD_W - 24);
      assert.ok(c.y + c.h <= WORLD_H - 24);
    }
  });
});

it("canecas podem ser enchidas uma de cada vez, com desfazer", () => {
  const oneByOne: Record<number, Step[]> = {
    6: [[[200, 290], [70, 430]], 1, [[160, 290], [292, 430]]],
    7: [[[150, 145], [290, 238]], 1, [[210, 200], [52, 330]]],
  };
  for (const [id, steps] of Object.entries(oneByOne)) {
    assert.ok(play(levels[Number(id) - 1], steps) > 0, `fase ${id}`);
  }
});
