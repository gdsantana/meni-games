/** Constantes de jogabilidade. Unidades: metros e segundos. */

export const LANE_WIDTH = 2;
export const LANES = [-1, 0, 1] as const;

export const START_SPEED = 11;
export const MAX_SPEED = 25;
/** Distância característica da aceleração: em ~2,2 km a corrida já está em 63% do ganho. */
const SPEED_SCALE = 2200;

/** A velocidade depende só da distância, então o gerador sabe a que velocidade cada trecho será cruzado. */
export function speedAt(distance: number): number {
  return START_SPEED + (MAX_SPEED - START_SPEED) * (1 - Math.exp(-Math.max(0, distance) / SPEED_SCALE));
}

/** 0 no começo, 1 na velocidade máxima. */
export function difficultyAt(distance: number): number {
  return (speedAt(distance) - START_SPEED) / (MAX_SPEED - START_SPEED);
}

/** Tempo entre linhas de obstáculos: começa folgado e nunca passa do limite de reação. */
export function reactionTimeAt(distance: number): number {
  return 1.15 - 0.45 * difficultyAt(distance);
}

export const LANE_CHANGE_TIME = 0.16;
export const JUMP_HEIGHT = 1.95;
export const SUPER_JUMP_HEIGHT = 3.7;
export const GRAVITY = 38;
export const FAST_FALL_SPEED = 26;
export const ROLL_TIME = 0.62;
/** Toques dados um pouco antes de o movimento ser possível ainda valem. */
export const INPUT_BUFFER = 0.18;

export const PLAYER = { halfWidth: 0.3, halfDepth: 0.25, height: 1.6, rollHeight: 0.7 } as const;

/** Um segundo tropeço dentro desta janela e o Monstro da Cárie alcança. */
export const CHASE_TIME = 5.5;
export const INVULNERABLE_TIME = 1.3;
export const STEP_UP = 0.45;
export const CLIP_TOLERANCE = 0.4;

export const FLY_HEIGHT = 6.4;
export const BOARD_TIME = 25;
export const VIEW_AHEAD = 125;
export const VIEW_BEHIND = 14;

export const TRAIN = { length: 12, height: 2.7 } as const;
export const RAMP_LENGTH = 5.5;

export type BiomeId = 'clinic' | 'city' | 'candy';
export const BIOME_LENGTH = 480;
/** O monstro acorda no mundo dos doces; a clínica é o refúgio no fim do caminho. */
const BIOME_ORDER: BiomeId[] = ['candy', 'city', 'clinic'];

export function biomeAt(distance: number): BiomeId {
  return BIOME_ORDER[Math.floor(Math.max(0, distance) / BIOME_LENGTH) % BIOME_ORDER.length];
}

/** Escalas que mantêm a altura do pulo e encurtam o tempo no ar conforme a corrida acelera. */
export function jumpPhysics(distance: number, height: number) {
  const tempo = 1 + 0.3 * difficultyAt(distance);
  const gravity = GRAVITY * tempo * tempo;
  const velocity = Math.sqrt(2 * gravity * height);
  return { gravity, velocity, airTime: (2 * velocity) / gravity };
}
