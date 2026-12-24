export type QualityMonitor = { sample: (dt: number) => void };

/**
 * Observa a fluidez e pede para reduzir a qualidade quando o aparelho não acompanha.
 * Só desce: subir de novo causaria oscilação visível entre nítido e borrado.
 */
export function createQualityMonitor(onDegrade: () => void, { targetFps = 45, windowFrames = 100, warmupFrames = 60 } = {}): QualityMonitor {
  let frames = -warmupFrames, elapsed = 0;
  return {
    sample(dt) {
      if (++frames <= 0) return;
      elapsed += dt;
      if (frames < windowFrames) return;
      const slow = frames / elapsed < targetFps;
      frames = slow ? -warmupFrames : 0;
      elapsed = 0;
      if (slow) onDegrade();
    },
  };
}
