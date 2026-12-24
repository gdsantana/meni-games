import { createVersionedStorage } from '@/platform/storage/versioned-storage';
import { CHARACTERS, MAX_BOARDS, POWER_KINDS, UPGRADE_PRICES, createProgress, type Progress } from '../engine/progress';

const count = (value: unknown, max = Number.MAX_SAFE_INTEGER): value is number => Number.isSafeInteger(value) && (value as number) >= 0 && (value as number) <= max;

export function parseProgress(data: unknown): Progress | null {
  if (!data || typeof data !== 'object') return null;
  const p = data as Progress;
  if (![p.coins, p.best, p.bestDistance, p.runs, p.missionLevel].every(value => count(value)) || !count(p.boards, MAX_BOARDS)) return null;
  const known = CHARACTERS.map(c => c.id);
  if (!Array.isArray(p.owned) || !p.owned.every(id => known.includes(id)) || !p.owned.includes(p.character)) return null;
  if (!p.upgrades || !POWER_KINDS.every(kind => count(p.upgrades[kind], UPGRADE_PRICES.length))) return null;
  if (!Array.isArray(p.missionProgress) || p.missionProgress.length !== 3 || !p.missionProgress.every(value => count(value))) return null;
  return { ...createProgress(), ...p, sound: p.sound !== false };
}

export const progressStorage = createVersionedStorage('dentist-escape', 1, parseProgress);
