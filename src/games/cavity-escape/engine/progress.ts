import type { PowerKind, RunOptions, RunStats } from './types';

/** Progresso entre corridas: moedas, loja, personagens e missões. */

export type CharacterId = 'bia' | 'leo' | 'nina' | 'dino';

export const CHARACTERS: readonly { id: CharacterId; name: string; description: string; price: number }[] = [
  { id: 'bia', name: 'Bia', description: 'Campeã de esconde-esconde', price: 0 },
  { id: 'leo', name: 'Léo', description: 'Trocou a bala do boné por fio dental', price: 0 },
  { id: 'nina', name: 'Nina', description: 'Tem um dente mole e um plano', price: 400 },
  { id: 'dino', name: 'Dino', description: 'Escova todos os sessenta dentes', price: 1000 },
];

export const POWER_INFO: Record<PowerKind, { name: string; description: string; base: number; perLevel: number }> = {
  magnet: { name: 'Ímã de moedas', description: 'Puxa as moedas das três faixas', base: 8, perLevel: 2 },
  shoes: { name: 'Tênis de chiclete', description: 'Pulos altos o bastante para subir nos trens', base: 9, perLevel: 2 },
  double: { name: 'Sorriso 2×', description: 'Dobra os pontos da corrida', base: 10, perLevel: 2.5 },
  wings: { name: 'Asas da Fada', description: 'Voa com a Dra. Estrela por cima de tudo', base: 5, perLevel: 0.8 },
};
export const POWER_KINDS = Object.keys(POWER_INFO) as PowerKind[];

export const UPGRADE_PRICES = [150, 350, 700, 1200] as const;
export const BOARD_PRICE = 120;
export const MAX_BOARDS = 99;
export const MAX_MULTIPLIER = 15;

export type Progress = {
  coins: number;
  best: number;
  bestDistance: number;
  runs: number;
  boards: number;
  character: CharacterId;
  owned: CharacterId[];
  upgrades: Record<PowerKind, number>;
  /** Nível das missões; o multiplicador de pontos é `missionLevel + 1`. */
  missionLevel: number;
  missionProgress: number[];
  sound: boolean;
};

export function createProgress(): Progress {
  return {
    coins: 0, best: 0, bestDistance: 0, runs: 0, boards: 2, character: 'bia', owned: ['bia', 'leo'],
    upgrades: { magnet: 0, shoes: 0, double: 0, wings: 0 }, missionLevel: 0, missionProgress: [0, 0, 0], sound: true,
  };
}

export type Mission = { stat: keyof RunStats; target: number; /** Vale o melhor de uma corrida, em vez da soma. */ single: boolean; text: string };

const MISSION_POOL: readonly { stat: keyof RunStats; base: number; step: number; single: boolean; text: (n: number) => string }[] = [
  { stat: 'coins', base: 60, step: 60, single: false, text: n => `Junte ${n} moedas` },
  { stat: 'jumps', base: 15, step: 12, single: false, text: n => `Pule ${n} vezes` },
  { stat: 'distance', base: 400, step: 180, single: true, text: n => `Corra ${n} m de uma vez só` },
  { stat: 'rolls', base: 12, step: 10, single: false, text: n => `Role ${n} vezes` },
  { stat: 'powers', base: 3, step: 2, single: false, text: n => `Pegue ${n} poderes` },
  { stat: 'coins', base: 50, step: 25, single: true, text: n => `Junte ${n} moedas em uma corrida` },
  { stat: 'roofs', base: 2, step: 2, single: false, text: n => `Suba em ${n} trens-pasta` },
];

export function missionsFor(level: number): Mission[] {
  return [0, 1, 2].map(i => {
    const entry = MISSION_POOL[(level * 3 + i) % MISSION_POOL.length];
    const target = entry.base + entry.step * level;
    return { stat: entry.stat, target, single: entry.single, text: entry.text(target) };
  });
}

export function missionValue(mission: Mission, stored: number, stats: RunStats): number {
  const value = Math.floor(stats[mission.stat]);
  return Math.min(mission.target, mission.single ? Math.max(stored, value) : stored + value);
}

export function multiplierOf(progress: Progress): number {
  return Math.min(MAX_MULTIPLIER, progress.missionLevel + 1);
}

export function runOptions(progress: Progress, seed: number): RunOptions {
  const durations = Object.fromEntries(POWER_KINDS.map(kind => [kind, POWER_INFO[kind].base + POWER_INFO[kind].perLevel * progress.upgrades[kind]])) as Record<PowerKind, number>;
  return { seed, multiplier: multiplierOf(progress), boards: progress.boards, durations, tutorial: progress.runs === 0 };
}

export type RunResult = { progress: Progress; newBest: boolean; levelUp: boolean };

export function finishRun(progress: Progress, run: { score: number; boards: number; stats: RunStats }): RunResult {
  const missions = missionsFor(progress.missionLevel);
  const values = missions.map((mission, i) => missionValue(mission, progress.missionProgress[i], run.stats));
  const levelUp = values.every((value, i) => value >= missions[i].target);
  const score = Math.floor(run.score);
  return {
    newBest: score > progress.best,
    levelUp,
    progress: {
      ...progress,
      coins: progress.coins + run.stats.coins,
      best: Math.max(progress.best, score),
      bestDistance: Math.max(progress.bestDistance, Math.floor(run.stats.distance)),
      runs: progress.runs + 1,
      boards: Math.min(MAX_BOARDS, run.boards),
      missionLevel: progress.missionLevel + (levelUp ? 1 : 0),
      missionProgress: levelUp ? [0, 0, 0] : values,
    },
  };
}

export function buyUpgrade(progress: Progress, kind: PowerKind): Progress {
  const level = progress.upgrades[kind];
  const price = UPGRADE_PRICES[level];
  if (price === undefined || progress.coins < price) return progress;
  return { ...progress, coins: progress.coins - price, upgrades: { ...progress.upgrades, [kind]: level + 1 } };
}

export function buyBoard(progress: Progress): Progress {
  if (progress.coins < BOARD_PRICE || progress.boards >= MAX_BOARDS) return progress;
  return { ...progress, coins: progress.coins - BOARD_PRICE, boards: progress.boards + 1 };
}

/** Escolhe o personagem, comprando antes se ainda não for do jogador. */
export function chooseCharacter(progress: Progress, id: CharacterId): Progress {
  if (progress.owned.includes(id)) return { ...progress, character: id };
  const { price } = CHARACTERS.find(c => c.id === id)!;
  if (progress.coins < price) return progress;
  return { ...progress, coins: progress.coins - price, owned: [...progress.owned, id], character: id };
}
