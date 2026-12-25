import { cup, filter, shelf, wall } from "./build";
import type { Level } from "./types";

/** Pacote de Natal. Os ids começam em 101 para não colidir com os da cozinha. */
export const natal: Level[] = [
  {
    id: 101, name: "Pinheiro", par: 2,
    emitters: [{ x: 180, y: 120, rate: 40 }],
    cups: [cup(24, 500), cup(276, 500)],
    solids: [wall(174, 352, 440)],
    lines: [[[112, 262], [180, 180], [248, 262]], [[100, 350], [180, 255], [260, 350]], [[100, 350], [260, 350]]],
  },
  {
    id: 102, name: "Chaminé", par: 1,
    emitters: [{ x: 60, y: 120, rate: 40 }],
    cups: [cup(150, 540)],
    solids: [wall(136, 310, 500), wall(212, 310, 500)],
    lines: [[[40, 420], [138, 322]], [[222, 322], [320, 420]]],
  },
  {
    id: 103, name: "Presente", par: 1,
    emitters: [{ x: 180, y: 120, rate: 40 }],
    cups: [cup(150, 480)],
    solids: [wall(98, 340, 580), wall(250, 340, 580), shelf(98, 568, 164)],
    lines: [
      [[92, 330], [268, 330]],
      [[180, 325], [130, 270], [110, 300], [180, 325], [230, 270], [250, 300], [180, 325]],
    ],
    erase: true,
  },
  {
    id: 104, name: "Pisca-pisca", par: 4,
    emitters: [{ x: 180, y: 120, rate: 40 }],
    cups: [cup(40, 510, 100, "morango"), cup(260, 510, 100, "limao")],
    solids: [],
    filters: [filter("limao", 50, 285, 70), filter("morango", 240, 285, 70)],
  },
  {
    id: 105, name: "Neve que sobe", par: 1,
    emitters: [{ x: 280, y: 420, rate: 40 }],
    cups: [cup(60, 90, 100, "mirtilo", { flip: true })],
    solids: [shelf(150, 170, 210)],
    filters: [filter("mirtilo", 60, 190, 60)],
    gravity: { x: 80, y: 520 },
  },
  {
    id: 106, name: "Bengala doce", par: 2,
    emitters: [{ x: 60, y: 120, rate: 40 }],
    cups: [cup(260, 500, 100, "morango", { strict: true })],
    solids: [],
    filters: [filter("morango", 30, 380, 70)],
    portals: [{ from: { x: 200, y: 290 }, to: { x: 30, y: 330 }, w: 70 }],
  },
  {
    id: 107, name: "Trenó", par: 1,
    emitters: [{ x: 180, y: 330, rate: 40 }],
    cups: [cup(40, 180, 100, "morango"), cup(260, 180, 100, "limao")],
    solids: [],
    filters: [filter("morango", 40, 530), filter("limao", 240, 530)],
    wrap: true,
  },
  {
    id: 108, name: "Ceia", par: 3,
    emitters: [{ x: 80, y: 270, rate: 25 }, { x: 280, y: 270, rate: 25 }],
    cups: [cup(150, 90, 100, undefined, { flip: true }), cup(40, 530, 100, "morango"), cup(260, 530, 100, "limao")],
    solids: [],
    filters: [filter("limao", 40, 338), filter("morango", 240, 338)],
    gravity: { x: 180, y: 270 },
  },
];
