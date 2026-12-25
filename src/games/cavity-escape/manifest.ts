import { Footprints } from 'lucide-react';
import type { GameManifest } from '@/platform/catalog/types';
import { CoverPreview } from './components/CoverPreview';

export const manifest: GameManifest = {
  id: 'cavity-escape',
  name: 'Fuga da Cárie',
  description: 'Fuja do Monstro da Cárie com a ajuda da Dra. Estrela, a dentista mensageira da Fada do Dente.',
  seoDescription: 'Corrida 3D grátis para celular: fuja do Monstro da Cárie, desvie dos doces, junte moedas da Fada do Dente e conte com a Dra. Estrela, a dentista que ajuda você.',
  category: 'action',
  icon: Footprints,
  accent: 'mint',
  preview: CoverPreview,
  themeColor: '#ffd6ee',
  immersive: true,
};
