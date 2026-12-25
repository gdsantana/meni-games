import type { Level } from "../levels/types";
import { World } from "../engine/world";
import type { Path, Step } from "./solutions";

export const draw = (w: World, path: Path) => {
  w.beginStroke(...path[0]);
  path.slice(1).forEach((p) => w.extendStroke(...p));
  w.endStroke();
};

const filled = (w: World) => w.cups.filter((c) => c.remaining === 0).length;

/** Executa os passos e devolve os segundos até vencer, ou -1. */
export const play = (level: Level, steps: Step[], seed = 1, limit = 40) => {
  const w = new World(level, seed);
  let ticks = 0;
  let seen = 0;
  const wait = (done: () => boolean) => {
    while (!done() && ticks < limit * 60) { w.step(); ticks++; }
    return done();
  };
  for (const s of steps) {
    if (Array.isArray(s)) draw(w, s);
    else if (s === "girar") w.flip();
    else if (typeof s === "object") { const until = ticks + s.s * 60; wait(() => ticks >= until); }
    else {
      seen++;
      if (!wait(() => filled(w) >= seen)) return -1;
      if (typeof s === "number") for (let i = 0; i < s; i++) w.undo();
    }
  }
  return wait(() => w.won) ? ticks / 60 : -1;
};
