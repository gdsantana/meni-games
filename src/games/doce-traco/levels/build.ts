import type { SugarColor } from "./colors";
import type { Cup, Filter, Rect } from "./types";

export const cup = (x: number, y: number, target = 100, color?: SugarColor, extra: Partial<Cup> = {}): Cup =>
  ({ x, y, w: 60, h: 56, target, color, ...extra });
export const filter = (color: SugarColor, x: number, y: number, w = 80): Filter => ({ x, y, w, h: 14, color });
/** Prateleira. */
export const shelf = (x: number, y: number, w: number): Rect => ({ x, y, w, h: 12 });
/** Parede vertical, de y0 a y1. */
export const wall = (x: number, y0: number, y1: number): Rect => ({ x, y: y0, w: 12, h: y1 - y0 });
