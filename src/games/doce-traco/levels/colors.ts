/** Cores do açúcar. A posição + 1 é o valor do grão na grade. */
export const COLORS = ["branco", "morango", "limao", "mirtilo"] as const;
export type SugarColor = (typeof COLORS)[number];
export const grainOf = (c: SugarColor = "branco") => COLORS.indexOf(c) + 1;
