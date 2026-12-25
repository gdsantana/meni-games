'use client';

import dynamic from 'next/dynamic';
import type { ComponentType } from 'react';

/**
 * Cada jogo é carregado sob demanda: abrir o Sudoku nunca baixa o motor 3D.
 * As chamadas a `dynamic` precisam ser literais para o empacotador separar os arquivos.
 */
const loaders: Record<string, ComponentType> = {
  'cavity-escape': dynamic(() => import('@/games/cavity-escape'), { ssr: false, loading: () => <p role="status" className="grid min-h-dvh place-items-center bg-[#ffd9e6] font-bold text-[#3a2140]">Chamando a Fada do Dente…</p> }),
  'doce-traco': dynamic(() => import('@/games/doce-traco')),
  logic: dynamic(() => import('@/games/logic')),
  sudoku: dynamic(() => import('@/games/sudoku')),
  'word-search': dynamic(() => import('@/games/word-search')),
};

export const loadableGameIds = Object.keys(loaders);

export function GameLoader({ id }: { id: string }) {
  const Game = loaders[id];
  if (!Game) throw new Error(`O jogo "${id}" está no catálogo, mas não tem carregador em GameLoader.tsx.`);
  return <Game />;
}
