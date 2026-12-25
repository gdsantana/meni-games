import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { categories, games, getGame } from './registry';

const src = join(import.meta.dirname, '../..');

test('todo jogo do catálogo tem pasta, ponto de entrada e carregador', () => {
  assert.equal(new Set(games.map(game => game.id)).size, games.length);
  const loader = readFileSync(join(src, 'platform/catalog/GameLoader.tsx'), 'utf8');
  for (const game of games) {
    assert.ok(existsSync(join(src, 'games', game.id, 'index.ts')), `${game.id}: falta index.ts`);
    assert.ok(loader.includes(`import('@/games/${game.id}')`), `${game.id}: falta o carregador`);
    assert.ok(categories.some(category => category.id === game.category), `${game.id}: categoria desconhecida`);
    assert.equal(getGame(game.id), game);
  }
  const folders = readdirSync(join(src, 'games'));
  assert.deepEqual(folders.sort(), games.map(game => game.id).sort(), 'há uma pasta de jogo fora do catálogo');
});
