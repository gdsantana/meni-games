import assert from "node:assert/strict";
import { it } from "node:test";
import { grainOf } from "../levels/colors";
import type { Cup, Filter, Level } from "../levels/types";
import { World } from "./world";

const make = (cup: Partial<Cup>, filters: Filter[]): World => new World({
  id: 0, name: "", par: 1, solids: [], filters,
  emitters: [{ x: 100, y: 120, rate: 40 }],
  cups: [{ x: 70, y: 500, w: 60, h: 56, target: 50, ...cup }],
} satisfies Level);
const pink: Filter = { x: 60, y: 200, w: 80, h: 14, color: "morango" };
const green: Filter = { x: 60, y: 300, w: 80, h: 14, color: "limao" };
const run = (w: World) => { for (let i = 0; i < 600; i++) w.step(); return w; };

it("filtro tinge só depois da passagem", () => {
  const w = run(make({ target: 1e6 }, [pink]));
  const color = (from: number, to: number) => new Set(w.grains.subarray((from / 2) * 180, (to / 2) * 180).filter((g) => g > 0));
  assert.deepEqual(color(120, 200), new Set([grainOf("branco")]));
  assert.deepEqual(color(200, 480), new Set([grainOf("morango")]));
});

it("caneca só conta a própria cor", () => {
  assert.equal(run(make({ color: "morango" }, [pink])).won, true);
  for (const [cup, filters] of [[{ color: "morango" }, []], [{}, [pink]], [{ color: "limao" }, [pink]]] as [Partial<Cup>, Filter[]][]) {
    const w = run(make(cup, filters));
    assert.equal(w.cups[0].remaining, 50);
    assert.ok(w.cups[0].wrongAt > 0);
  }
});

it("com dois filtros no caminho vale o último", () => {
  assert.equal(run(make({ color: "limao" }, [pink, green])).won, true);
  assert.equal(run(make({ color: "morango" }, [pink, green])).won, false);
});
