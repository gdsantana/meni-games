import type { LucideIcon } from 'lucide-react';
import type { ComponentType } from 'react';

/** Seções da home. A ordem de exibição vem de `categories` em `registry.ts`. */
export type GameCategory = 'puzzle' | 'action';

/**
 * Cartão de visita de um jogo. É o único contrato entre um jogo e a plataforma:
 * a home, as rotas e os metadados de SEO são derivados daqui.
 *
 * O manifesto é importado pela home, então não pode importar código do jogo além da ilustração.
 */
export type GameManifest = {
  /** Identificador estável: nome da pasta, da rota (`/games/<id>`) e da chave de armazenamento. */
  id: string;
  name: string;
  /** Frase curta exibida no cartão da home. */
  description: string;
  /** Descrição para buscadores e compartilhamento. */
  seoDescription: string;
  category: GameCategory;
  icon: LucideIcon;
  accent: 'pink' | 'lavender' | 'peach' | 'mint';
  /** Ilustração estática opcional. Jogos com ilustração ganham um cartão grande na home. */
  preview?: ComponentType;
  /** Cor da barra do navegador enquanto o jogo está aberto. */
  themeColor?: string;
  /** Jogos em tela cheia bloqueiam o zoom por pinça, que conflita com os gestos. */
  immersive?: boolean;
};
