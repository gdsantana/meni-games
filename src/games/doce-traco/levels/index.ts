import { cup, filter, shelf, wall } from "./build";
import { natal } from "./natal";
import type { Level } from "./types";

/** Em ordem de dificuldade. Cada fase acrescenta uma ideia; veja docs/doce-traco/fases.md. */
const cozinha: Level[] = [
  {
    id: 1, name: "Primeira linha", par: 1,
    emitters: [{ x: 100, y: 120, rate: 40 }],
    cups: [cup(250, 500)],
    solids: [],
    hint: { text: "Desenhe um caminho até a caneca", x: 160, y: 220 },
  },
  {
    id: 2, name: "A prateleira", par: 1,
    emitters: [{ x: 270, y: 120, rate: 40 }],
    cups: [cup(50, 480)],
    solids: [shelf(180, 280, 160)],
    hint: { text: "Passe por cima da prateleira", x: 40, y: 190 },
  },
  {
    id: 3, name: "A fresta", par: 1,
    emitters: [{ x: 80, y: 120, rate: 40 }],
    cups: [cup(270, 500)],
    solids: [wall(176, 0, 300), wall(176, 360, 640)],
    hint: { text: "Só há uma passagem", x: 206, y: 210 },
  },
  {
    id: 4, name: "Debaixo do telhado", par: 1,
    emitters: [{ x: 90, y: 120, rate: 40 }],
    cups: [cup(200, 500)],
    solids: [shelf(176, 440, 160)],
    hint: { text: "Entre pelo lado", x: 180, y: 250 },
  },
  {
    id: 5, name: "A escada", par: 2,
    emitters: [{ x: 60, y: 120, rate: 40 }],
    cups: [cup(60, 530, 150)],
    solids: [shelf(0, 220, 250), shelf(114, 360, 246)],
  },
  {
    id: 6, name: "Duas canecas", par: 1,
    emitters: [{ x: 180, y: 120, rate: 40 }],
    cups: [cup(40, 480), cup(260, 480)],
    solids: [],
    hint: { text: "Encha as duas", x: 215, y: 200 },
  },
  {
    id: 7, name: "Alto e baixo", par: 1,
    emitters: [{ x: 180, y: 120, rate: 40 }],
    cups: [cup(270, 250), cup(40, 520)],
    solids: [shelf(62, 380, 160)],
  },
  {
    id: 8, name: "Três cafés", par: 5,
    emitters: [{ x: 100, y: 120, rate: 40 }, { x: 260, y: 120, rate: 40 }],
    cups: [cup(150, 230), cup(30, 500, 150), cup(270, 500, 150)],
    solids: [shelf(0, 350, 110), shelf(250, 350, 110)],
  },
  {
    id: 9, name: "Morango", par: 1,
    emitters: [{ x: 90, y: 120, rate: 40 }],
    cups: [cup(250, 500, 100, "morango")],
    solids: [],
    filters: [filter("morango", 170, 320, 90)],
    hint: { text: "Caneca rosa pede açúcar rosa: passe pelo filtro", x: 170, y: 170 },
  },
  {
    id: 10, name: "Branco e rosa", par: 1,
    emitters: [{ x: 180, y: 120, rate: 40 }],
    cups: [cup(40, 480), cup(260, 480, 100, "morango")],
    solids: [],
    filters: [filter("morango", 224, 340, 90)],
  },
  {
    id: 11, name: "Desvio", par: 2,
    emitters: [{ x: 180, y: 120, rate: 40 }],
    cups: [cup(40, 480, 100, "morango"), cup(240, 480)],
    solids: [],
    filters: [filter("morango", 110, 260, 130)],
    hint: { text: "O branco desvia do filtro", x: 200, y: 160 },
  },
  {
    id: 12, name: "Rosa e verde", par: 3,
    emitters: [{ x: 180, y: 120, rate: 40 }],
    cups: [cup(94, 500, 100, "morango"), cup(206, 500, 100, "limao")],
    solids: [shelf(120, 340, 120)],
    filters: [filter("morango", 50, 300, 70), filter("limao", 240, 300, 70)],
  },
  {
    id: 13, name: "Vale a última cor", par: 2,
    emitters: [{ x: 180, y: 120, rate: 40 }],
    cups: [cup(40, 500, 100, "limao"), cup(260, 500, 100, "morango")],
    solids: [],
    filters: [filter("morango", 130, 220, 100), filter("limao", 130, 360, 100)],
  },
  {
    id: 14, name: "Trocados", par: 2,
    emitters: [{ x: 80, y: 120, rate: 40 }, { x: 280, y: 120, rate: 40 }],
    cups: [cup(40, 500, 100, "limao"), cup(260, 500, 100, "morango")],
    solids: [],
    filters: [filter("morango", 40, 200), filter("limao", 240, 200)],
    hint: { text: "Uma de cada vez", x: 96, y: 250 },
  },
  {
    id: 15, name: "Três destinos", par: 3,
    emitters: [{ x: 180, y: 120, rate: 40 }],
    cups: [cup(270, 260), cup(40, 540, 100, "morango"), cup(200, 520, 100, "limao")],
    solids: [shelf(62, 380, 160)],
    filters: [filter("morango", 24, 430, 60), filter("limao", 230, 420, 90)],
  },
  {
    id: 16, name: "Três sabores", par: 5,
    emitters: [{ x: 60, y: 120, rate: 40 }],
    cups: [cup(34, 500, 100, "limao"), cup(150, 500, 100, "mirtilo"), cup(266, 500, 100, "morango")],
    solids: [],
    filters: [filter("morango", 20, 300), filter("limao", 140, 300), filter("mirtilo", 260, 300)],
  },
  {
    id: 17, name: "De ponta-cabeça", par: 1,
    emitters: [{ x: 100, y: 420, rate: 40 }],
    cups: [cup(250, 90, 100, undefined, { flip: true })],
    solids: [],
    gravity: { x: 290, y: 540 },
    hint: { text: "O botão inverte a gravidade", x: 170, y: 440 },
  },
  {
    id: 18, name: "Sobe e desce", par: 2,
    emitters: [{ x: 180, y: 330, rate: 40 }],
    cups: [cup(60, 90, 100, undefined, { flip: true }), cup(240, 520)],
    solids: [],
    gravity: { x: 60, y: 480 },
  },
  {
    id: 19, name: "Banho de cor", par: 1,
    emitters: [{ x: 180, y: 370, rate: 40 }],
    cups: [cup(84, 530, 100, "morango")],
    solids: [shelf(110, 120, 140)],
    filters: [filter("morango", 130, 230, 100)],
    gravity: { x: 300, y: 480 },
    hint: { text: "Suba, tinja e desça", x: 236, y: 290 },
  },
  {
    id: 20, name: "Volta ao mundo", par: 1,
    emitters: [{ x: 80, y: 360, rate: 40 }],
    cups: [cup(230, 200)],
    solids: [],
    wrap: true,
    hint: { text: "O que cai embaixo volta por cima", x: 150, y: 350 },
  },
  {
    id: 21, name: "Segunda volta", par: 2,
    emitters: [{ x: 80, y: 300, rate: 40 }],
    cups: [cup(270, 200, 100, "morango")],
    solids: [],
    filters: [filter("morango", 200, 540, 90)],
    wrap: true,
  },
  {
    id: 22, name: "Portal", par: 2,
    emitters: [{ x: 80, y: 120, rate: 40 }],
    cups: [cup(270, 500)],
    solids: [wall(180, 0, 640)],
    portals: [{ from: { x: 96, y: 420 }, to: { x: 200, y: 220 }, w: 74 }],
    hint: { text: "O portal leva ao outro lado", x: 206, y: 270 },
  },
  {
    id: 23, name: "Lados trocados", par: 1,
    emitters: [{ x: 180, y: 120, rate: 40 }],
    cups: [cup(30, 520, 100, "limao"), cup(270, 520, 100, "morango")],
    solids: [],
    filters: [filter("limao", 25, 440, 70), filter("morango", 265, 440, 70)],
    portals: [
      { from: { x: 25, y: 300 }, to: { x: 265, y: 380 }, w: 70 },
      { from: { x: 265, y: 300 }, to: { x: 25, y: 380 }, w: 70 },
    ],
  },
  {
    id: 24, name: "Só rosa, por favor", par: 1,
    emitters: [{ x: 180, y: 120, rate: 40 }],
    cups: [cup(60, 500, 100, "morango", { strict: true }), cup(240, 500)],
    solids: [],
    filters: [filter("morango", 60, 340, 60)],
    hint: { text: "Um grão errado na caneca listrada e acabou", x: 204, y: 180 },
  },
  {
    id: 25, name: "Apague", par: 1,
    emitters: [{ x: 180, y: 120, rate: 40 }],
    cups: [cup(150, 500)],
    solids: [],
    lines: [[[100, 250], [180, 330], [260, 250]]],
    erase: true,
    hint: { text: "Agora o dedo apaga", x: 90, y: 390 },
  },
  {
    id: 26, name: "Um corte só", par: 1,
    emitters: [{ x: 100, y: 120, rate: 40 }],
    cups: [cup(70, 500)],
    solids: [shelf(200, 330, 100)],
    lines: [[[60, 190], [260, 300]], [[50, 330], [170, 330]], [[50, 420], [170, 420]]],
    erase: true,
  },
  {
    id: 27, name: "Comporta", par: 2,
    emitters: [{ x: 180, y: 120, rate: 40 }],
    cups: [cup(60, 520, 100, "morango"), cup(230, 520, 100, "limao")],
    solids: [],
    filters: [filter("morango", 58, 460, 70), filter("limao", 232, 460, 70)],
    lines: [
      [[90, 210], [180, 290], [270, 210]],
      [[100, 410], [180, 335], [260, 410]],
      [[56, 438], [134, 438]], [[226, 438], [304, 438]],
    ],
    erase: true,
  },
  {
    id: 28, name: "Banquete", par: 2,
    emitters: [{ x: 180, y: 330, rate: 40 }],
    cups: [
      cup(60, 90, 100, "morango", { flip: true }),
      cup(50, 520), cup(250, 520, 100, "limao"),
    ],
    solids: [shelf(150, 170, 120)],
    filters: [filter("morango", 50, 165), filter("limao", 240, 478)],
    gravity: { x: 300, y: 300 },
  },
];

export type Theme = "cozinha" | "natal";
export interface Pack { theme: Theme; title: string; levels: Level[] }

export const packs: Pack[] = [
  { theme: "cozinha", title: "Cozinha", levels: cozinha },
  { theme: "natal", title: "Natal", levels: natal },
];
export const levels: Level[] = packs.flatMap((p) => p.levels);
export const packOf = (l: Level): Pack => packs.find((p) => p.levels.includes(l))!;
/** Número da fase dentro do pacote, como aparece na tela. */
export const numberOf = (l: Level): number => packOf(l).levels.indexOf(l) + 1;
