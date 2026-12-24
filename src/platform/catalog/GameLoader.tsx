'use client';

import dynamic from 'next/dynamic';
import type { ComponentType } from 'react';

/**
 * Cada jogo é carregado sob demanda: abrir o Sudoku nunca baixa o motor 3D.
 * As chamadas a `dynamic` precisam ser literais para o empacotador separar os arquivos.
 */
const loaders: Record<string, ComponentType> = {
  'dentist-escape': dynamic(() => import('@/games/dentist-escape'), { ssr: false, loading: () => <p role="status" className="grid min-h-dvh place-items-center bg-[#bfe9ff] font-bold text-[#24506b]">Abrindo a clínica…</p> }),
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
