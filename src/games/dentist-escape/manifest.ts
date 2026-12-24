import { Footprints } from 'lucide-react';
import type { GameManifest } from '@/platform/catalog/types';
import { CoverPreview } from './components/CoverPreview';

export const manifest: GameManifest = {
  id: 'dentist-escape',
  name: 'Fuga da Dentista',
  description: 'Corra, pule e role para salvar seus dentinhos do boticão.',
  seoDescription: 'Corrida 3D grátis para celular: fuja da odontopediatra, desvie dos obstáculos, junte moedas da Fada do Dente e salve seus dentes.',
  category: 'action',
  icon: Footprints,
  accent: 'mint',
  preview: CoverPreview,
  themeColor: '#8fd8ff',
  immersive: true,
};
