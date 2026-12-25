import assert from "node:assert/strict";
import { beforeEach, it } from "node:test";
import { starsFor } from "../engine/stars";
import { GameStorage, savedGame } from "./game-storage";

let store: Map<string, string>;
const stub = (value: unknown) => Object.defineProperty(globalThis, "localStorage", { value, configurable: true });
beforeEach(() => {
  store = new Map();
  stub({ getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) });
});

it("estrelas caem conforme as linhas passam da meta", () => {
  assert.deepEqual([1, 2, 3, 4, 9].map((n) => starsFor(n, 1)), [3, 2, 2, 1, 1]);
});

it("guarda o melhor resultado e as preferências de som", () => {
  const s = new GameStorage();
  s.complete(2, 3);
  s.toggleSound("music");
  s.complete(2, 1);
  const again = new GameStorage();
  assert.deepEqual([again.stars(2), again.stars(3)], [3, 0]);
  assert.deepEqual(again.sound, { music: false, effects: true });
});

it("ignora dados corrompidos, de outra versão e falta de armazenamento", () => {
  for (const bad of ["{", "null", '{"version":1,"data":3}', '{"version":1,"data":{"stars":{"1":99}}}', '{"version":2,"data":{"stars":{"1":3}}}']) {
    store.set(savedGame.key, bad);
    assert.equal(new GameStorage().stars(1), 0);
  }
  stub(undefined);
  const s = new GameStorage();
  s.complete(1, 2);
  assert.equal(s.stars(1), 2);
});
