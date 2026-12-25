import type { SugarColor } from "./colors";

export interface Point { x: number; y: number }
export interface Rect extends Point { w: number; h: number }
export type Path = [number, number][];

export interface Emitter extends Point {
  /** `x` e `y` são a ponta do bico. Grãos por segundo. */
  rate: number;
}

/** `x` e `y` são o canto superior esquerdo. */
export interface Cup extends Rect {
  target: number;
  /** Só conta açúcar desta cor. Padrão: branco. */
  color?: SugarColor;
  /** Boca para baixo: recebe o açúcar que sobe. */
  flip?: boolean;
  /** Exclusiva: um grão da cor errada perde a fase. */
  strict?: boolean;
}

/** Tinge o açúcar que passa. Não é sólido; se houver vários no caminho, vale o último. */
export interface Filter extends Rect { color: SugarColor }

/** Só de ida: o que entra em `from` sai em `to`, na mesma posição relativa. */
export interface Portal { from: Point; to: Point; w: number }

export interface Level {
  id: number;
  name: string;
  /** Linhas (ou apagadas) para ganhar 3 estrelas. */
  par: number;
  emitters: Emitter[];
  cups: Cup[];
  solids: Rect[];
  filters?: Filter[];
  portals?: Portal[];
  /** Linhas que já vêm na fase. */
  lines?: Path[];
  /** O dedo apaga as linhas da fase em vez de desenhar. */
  erase?: boolean;
  /** Tem botão de gravidade, com o centro neste ponto. */
  gravity?: Point;
  /** O que sai por baixo volta por cima, e vice-versa. */
  wrap?: boolean;
  /** Dica exibida até o primeiro traço. `x` e `y`: canto superior esquerdo do texto. */
  hint?: { text: string } & Point;
}
