import { Coffee } from 'lucide-react';
import type { GameManifest } from '@/platform/catalog/types';
import { CoverPreview } from './components/CoverPreview';

export const manifest: GameManifest = {
  id: 'doce-traco',
  name: 'Doce Traço',
  description: 'Desenhe linhas e leve o açúcar até a caneca certa.',
  seoDescription: 'Desenhe linhas e leve o açúcar até a caneca certa. São 36 fases, com cores, gravidade e portais, e progresso salvo.',
  category: 'puzzle',
  icon: Coffee,
  accent: 'mint',
  preview: CoverPreview,
  themeColor: '#0f4a50',
  immersive: true,
};
