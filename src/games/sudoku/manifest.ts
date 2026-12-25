import { Grid2X2 } from 'lucide-react';
import type { GameManifest } from '@/platform/catalog/types';
import { SudokuPreview } from './components/SudokuPreview';

export const manifest: GameManifest = {
  id: 'sudoku',
  name: 'Sudoku',
  description: 'Um clássico para exercitar a mente, no seu ritmo.',
  seoDescription: 'Uma pausa para exercitar a mente. Sudoku gratuito, com três dificuldades e progresso salvo.',
  category: 'puzzle',
  icon: Grid2X2,
  accent: 'pink',
  preview: SudokuPreview,
};
