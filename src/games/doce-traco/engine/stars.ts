export const MAX_STARS = 3;

/** 3 estrelas até a meta, 2 com até duas linhas a mais, 1 por vencer. Linhas desfeitas contam. */
export const starsFor = (drawn: number, par: number) => (drawn <= par ? 3 : drawn <= par + 2 ? 2 : 1);
