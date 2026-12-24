import { Search } from 'lucide-react';
import type { GameManifest } from '@/platform/catalog/types';

export const manifest: GameManifest = {
  id: 'word-search',
  name: 'Caça-palavras',
  description: 'Encontre palavras escondidas entre as letras.',
  seoDescription: 'Encontre palavras em três dificuldades e temas variados. Jogue no celular com progresso salvo.',
  category: 'puzzle',
  icon: Search,
  accent: 'lavender',
};
