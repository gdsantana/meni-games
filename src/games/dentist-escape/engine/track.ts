import { JUMP_HEIGHT, LANE_WIDTH, LANES, RAMP_LENGTH, TRAIN, VIEW_AHEAD, difficultyAt, jumpPhysics, reactionTimeAt, speedAt } from './config';
import { chance, integer, next, pick, weighted } from './random';
import type { Lane, Obstacle, ObstacleKind, PickupKind, PowerKind, RunState } from './types';

/**
 * A pista é montada em seções. Cada seção mantém um "caminho": uma faixa que muda no máximo
 * uma posição por linha e nunca recebe um bloqueio intransponível. As outras faixas são livres
 * para complicar. Assim toda corrida é vencível, e o espaço entre linhas é medido em tempo de
 * reação, não em metros. `track.test.ts` confere isso com um robô.
 */

const SHAPES: Record<ObstacleKind, { length: number; bottom: number; top: number; width: number }> = {
  toothbrush: { length: 0.5, bottom: 0, top: 0.85, width: 1.7 },
  floss: { length: 0.4, bottom: 0.95, top: 2.7, width: 1.8 },
  hurdle: { length: 0.4, bottom: 0.85, top: 1.25, width: 1.7 },
  chair: { length: 1.7, bottom: 0, top: 2.1, width: 1.6 },
  cabinet: { length: 1.2, bottom: 0, top: 2.3, width: 1.6 },
  train: { length: TRAIN.length, bottom: 0, top: TRAIN.height, width: 1.7 },
  ramp: { length: RAMP_LENGTH, bottom: 0, top: TRAIN.height, width: 1.7 },
};

const POWERS: readonly (readonly [PowerKind | 'board', number])[] = [
  ['magnet', 3], ['shoes', 2.5], ['double', 2.5], ['wings', 1.6], ['board', 0.8],
];

/** Trecho da pista em que o jogador divide espaço com o obstáculo. */
export function encounter(o: Obstacle): { from: number; to: number } {
  return { from: o.start, to: o.start + o.length / (1 + o.approach) };
}

/** Posição atual da face frontal; trens em movimento avançam enquanto o jogador corre. */
export function obstacleStart(o: Obstacle, distance: number): number {
  return o.approach === 0 ? o.start : o.start + Math.min(60, o.start - distance) * o.approach;
}

function isCleared(state: RunState, from: number, to: number): boolean {
  return state.track.clear.some(zone => from < zone.to && to > zone.from);
}

function addObstacle(state: RunState, kind: ObstacleKind, lane: Lane, start: number, approach = 0) {
  const o: Obstacle = { id: state.track.nextId++, kind, lane, start, ...SHAPES[kind], approach, variant: integer(state.random, 0, 2), passed: false };
  const { from, to } = encounter(o);
  if (!isCleared(state, from, to)) state.obstacles.push(o);
}

export function addPickup(state: RunState, kind: PickupKind, lane: number, d: number, y = 0.75) {
  state.pickups.push({ id: state.track.nextId++, kind, x: lane * LANE_WIDTH, y, d, pulled: false });
}

function coinLine(state: RunState, lane: Lane, from: number, to: number, y = 0.75) {
  const spacing = 1.7 + 0.7 * difficultyAt(from);
  for (let d = from; d <= to; d += spacing) addPickup(state, 'coin', lane, d, y);
}

/** Arco de moedas que segue exatamente a parábola do pulo. */
function coinArc(state: RunState, lane: Lane, center: number) {
  const { gravity, velocity, airTime } = jumpPhysics(center, JUMP_HEIGHT);
  const speed = speedAt(center);
  for (let i = 1; i <= 5; i++) {
    const t = (airTime * i) / 6;
    addPickup(state, 'coin', lane, center + (t - airTime / 2) * speed, 0.75 + velocity * t - (gravity * t * t) / 2);
  }
}

function neighbors(lane: Lane): Lane[] {
  return LANES.filter(l => Math.abs(l - lane) <= 1);
}

function gapAt(d: number): number {
  return speedAt(d) * reactionTimeAt(d);
}

function maybePower(state: RunState, lane: Lane, d: number) {
  if (d < state.track.nextPower) return;
  addPickup(state, weighted(state.random, POWERS), lane, d, 1);
  state.track.nextPower = d + 190 + next(state.random) * 150;
}

/** Linhas finas de obstáculos, uma decisão por linha. */
function rowsSection(state: RunState) {
  const { random, track } = state;
  const rows = integer(random, 3, 6);
  for (let row = 0; row < rows; row++) {
    const d = track.end;
    const hard = difficultyAt(d);
    const lane = pick(random, neighbors(track.path));
    const gap = gapAt(d);
    // Quanto mais adiante, menos o caminho garantido fica totalmente livre.
    const onPath = weighted<ObstacleKind | null>(random, [[null, 1.1 - hard * 0.6], ['toothbrush', 0.5 + hard * 0.3], ['floss', 0.4 + hard * 0.3], ['hurdle', 0.4]]);
    if (onPath) addObstacle(state, onPath, lane, d);
    for (const other of LANES) {
      if (other === lane) continue;
      const kind = weighted<ObstacleKind | null>(random, [[null, 1.1 - hard * 0.7], ['chair', 0.7 + hard * 0.3], ['cabinet', 0.7 + hard * 0.3], ['toothbrush', 0.5], ['floss', 0.5], ['hurdle', 0.3]]);
      if (kind) addObstacle(state, kind, other, d);
    }
    if (chance(random, 0.75)) {
      if (onPath === 'toothbrush') coinArc(state, lane, d + 0.25);
      else if (onPath === 'floss') coinLine(state, lane, d - 3, d + 3, 0.45);
      else if (onPath === null) coinLine(state, lane, d - 3, d + 3);
    }
    maybePower(state, lane, d + gap / 2);
    track.path = lane;
    track.end = d + gap;
  }
}

/** Trens parados formando paredes; às vezes uma rampa leva ao teto cheio de moedas. */
function trainsSection(state: RunState) {
  const { random, track } = state;
  const from = track.end;
  const free = pick(random, neighbors(track.path));
  const cars = integer(random, 2, difficultyAt(from) > 0.5 ? 4 : 3);
  const others = LANES.filter(l => l !== free);
  const rampLane = chance(random, 0.75) ? pick(random, others) : null;
  const length = cars * TRAIN.length;
  for (const lane of others) {
    const hasRamp = lane === rampLane;
    if (!hasRamp && chance(random, 0.3)) continue;
    if (hasRamp) addObstacle(state, 'ramp', lane, from);
    for (let car = 0; car < cars; car++) addObstacle(state, 'train', lane, from + (hasRamp ? RAMP_LENGTH : 0) + car * TRAIN.length);
    if (hasRamp) {
      for (let i = 1; i <= 3; i++) addPickup(state, 'coin', lane, from + (RAMP_LENGTH * i) / 4, 0.75 + (TRAIN.height * i) / 4);
      coinLine(state, lane, from + RAMP_LENGTH + 1, from + RAMP_LENGTH + length - 2, TRAIN.height + 0.75);
      maybePower(state, lane, from + RAMP_LENGTH + length - 1);
    }
  }
  // No corredor livre, obstáculos que se resolvem sem sair da faixa.
  const gap = gapAt(from) * 1.15;
  for (let d = from + gap; d < from + length - 3; d += gap) {
    if (chance(random, 0.65)) addObstacle(state, pick(random, ['toothbrush', 'floss', 'hurdle'] as const), free, d);
    else coinLine(state, free, d - 3, d + 3);
  }
  track.path = free;
  track.end = from + RAMP_LENGTH + length + gapAt(from);
}

/** Um ou dois trens vindo de frente, com espaço de sobra para serem vistos. */
function movingSection(state: RunState) {
  const { random, track } = state;
  const from = track.end + 6;
  const free = pick(random, neighbors(track.path));
  const others = LANES.filter(l => l !== free);
  const approach = 0.45;
  const first = pick(random, others);
  addObstacle(state, 'train', first, from, approach);
  const second = others.find(l => l !== first)!;
  const pair = chance(random, 0.35 + difficultyAt(from) * 0.5);
  if (pair) addObstacle(state, 'train', second, from + gapAt(from) * 0.8, approach);
  coinLine(state, free, from - 4, from + TRAIN.length);
  track.path = free;
  // A faixa do trem precisa ficar vazia até onde ele aparece parado (60 m antes do encontro).
  track.end = from + 60 * approach + TRAIN.length + (pair ? gapAt(from) * 0.8 : 0) + 4;
}

/** Respiro: só moedas, serpenteando entre as faixas. */
function breatherSection(state: RunState) {
  const { random, track } = state;
  for (let i = 0; i < 2; i++) {
    const lane = pick(random, neighbors(track.path));
    coinLine(state, lane, track.end, track.end + 9);
    track.path = lane;
    track.end += 14;
  }
  maybePower(state, track.path, track.end - 3);
  track.end += 4;
}

/** Primeira corrida: uma linha para cada gesto, em todas as faixas. */
function tutorialSection(state: RunState) {
  addObstacle(state, 'chair', 0, 30);
  state.hints.push({ d: 30, kind: 'side' });
  for (const lane of LANES) {
    addObstacle(state, 'toothbrush', lane, 54);
    addObstacle(state, 'floss', lane, 78);
    coinArc(state, lane, 54.25);
  }
  state.hints.push({ d: 54, kind: 'up' }, { d: 78, kind: 'down' });
  state.track.end = 100;
}

export function extendTrack(state: RunState) {
  const { track, random } = state;
  while (track.end < state.distance + VIEW_AHEAD) {
    if (track.sections === 0 && state.options.tutorial) tutorialSection(state);
    else {
      const hard = difficultyAt(track.end);
      const section = track.sections < 2 ? rowsSection : weighted(random, [
        [rowsSection, 4], [trainsSection, 2.6], [movingSection, 0.8 + hard * 1.6], [breatherSection, 1 - hard * 0.5],
      ] as const);
      section(state);
    }
    track.sections++;
  }
}

/** Remove o que o jogador encontraria no trecho e impede que o gerador volte a ocupá-lo. */
export function clearTrack(state: RunState, from: number, to: number) {
  state.track.clear = state.track.clear.filter(zone => zone.to > state.distance);
  state.track.clear.push({ from, to });
  state.obstacles = state.obstacles.filter(o => {
    const zone = encounter(o);
    return zone.to <= from || zone.from >= to;
  });
}
