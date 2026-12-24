import type { Random } from './random';

export type Lane = -1 | 0 | 1;

export type ObstacleKind =
  | 'toothbrush' // baixo: pular
  | 'floss' // alto: rolar por baixo
  | 'hurdle' // barra no meio: pular ou rolar
  | 'chair' // bloqueia a faixa
  | 'cabinet' // bloqueia a faixa
  | 'train' // trem-pasta: bloqueia, mas dá para correr no teto
  | 'ramp'; // sobe até o teto do trem

export type Obstacle = {
  id: number;
  kind: ObstacleKind;
  lane: Lane;
  /** Posição da face frontal ao longo da pista. Para trens em movimento, o ponto de encontro com o jogador. */
  start: number;
  length: number;
  bottom: number;
  top: number;
  width: number;
  /** Metros que o trem anda na direção do jogador para cada metro que o jogador corre. 0 = parado. */
  approach: number;
  variant: number;
  /** Já atropelado ou perdoado: não colide mais. */
  passed: boolean;
};

export type PowerKind = 'magnet' | 'shoes' | 'double' | 'wings';
export type PickupKind = 'coin' | PowerKind | 'board';

export type Pickup = {
  id: number;
  kind: PickupKind;
  x: number;
  y: number;
  d: number;
  /** Sendo puxada pelo ímã. */
  pulled: boolean;
};

export type Action = 'left' | 'right' | 'up' | 'down' | 'board';
export type HintKind = 'side' | 'up' | 'down';

export type GameEvent =
  | { type: 'lane'; direction: -1 | 1 }
  | { type: 'jump'; super: boolean }
  | { type: 'land' }
  | { type: 'roll' }
  | { type: 'coin'; x: number; y: number }
  | { type: 'power'; kind: PowerKind | 'board' }
  | { type: 'powerEnd'; kind: PowerKind | 'board' }
  | { type: 'boardStart' }
  | { type: 'boardBreak' }
  | { type: 'stumble'; obstacle: number }
  | { type: 'escaped' }
  | { type: 'caught' };

export type RunStats = { distance: number; coins: number; jumps: number; rolls: number; powers: number; roofs: number };

export type RunOptions = {
  seed: number;
  multiplier: number;
  boards: number;
  /** Duração de cada poder, já com melhorias da loja. */
  durations: Record<PowerKind, number>;
  tutorial: boolean;
};

export type Player = {
  lane: Lane;
  previousLane: Lane;
  x: number;
  y: number;
  vy: number;
  grounded: boolean;
  roll: number;
  onRoof: boolean;
};

export type RunState = {
  options: RunOptions;
  random: Random;
  time: number;
  distance: number;
  speed: number;
  score: number;
  player: Player;
  obstacles: Obstacle[];
  pickups: Pickup[];
  /** Tempo restante de cada poder. O voo é medido em distância, em `flyUntil`. */
  powers: Record<PowerKind | 'board', number>;
  flyUntil: number;
  boards: number;
  chase: number;
  invulnerable: number;
  buffer: { action: 'up' | 'down'; time: number } | null;
  stats: RunStats;
  events: GameEvent[];
  over: boolean;
  hints: { d: number; kind: HintKind }[];
  track: TrackCursor;
};

export type TrackCursor = {
  /** Até onde a pista já foi gerada. */
  end: number;
  /** Faixa por onde passa o caminho garantido. */
  path: Lane;
  nextPower: number;
  sections: number;
  nextId: number;
  /** Trechos que devem ficar livres, como a área de pouso do voo. */
  clear: { from: number; to: number }[];
};
