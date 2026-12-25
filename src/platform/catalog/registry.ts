import { manifest as cavityEscape } from '@/games/cavity-escape/manifest';
import { manifest as doceTraco } from '@/games/doce-traco/manifest';
import { manifest as logic } from '@/games/logic/manifest';
import { manifest as sudoku } from '@/games/sudoku/manifest';
import { manifest as wordSearch } from '@/games/word-search/manifest';
import type { GameCategory, GameManifest } from './types';

/** Catálogo da plataforma, na ordem em que os jogos aparecem na home. */
export const games: readonly GameManifest[] = [cavityEscape, doceTraco, sudoku, logic, wordSearch];

export const categories: readonly { id: GameCategory; name: string }[] = [
  { id: 'action', name: 'Para se mexer' },
  { id: 'puzzle', name: 'Para pensar com calma' },
];

export function getGame(id: string): GameManifest | undefined {
  return games.find(game => game.id === id);
}

export function gameHref(game: Pick<GameManifest, 'id'>): string {
  return `/games/${game.id}`;
}
