export type FrameLoop = { start: () => void; stop: () => void };

/** Laço de quadros com tempo decorrido em segundos, limitado para que uma aba retomada não dê um salto. */
export function createFrameLoop(onFrame: (dt: number) => void, maxStep = 0.05): FrameLoop {
  let handle = 0, previous = 0;
  const frame = (now: number) => {
    handle = requestAnimationFrame(frame);
    const dt = Math.min(maxStep, Math.max(0, (now - previous) / 1000));
    previous = now;
    onFrame(dt);
  };
  return {
    start() { if (!handle) { previous = performance.now(); handle = requestAnimationFrame(frame); } },
    stop() { cancelAnimationFrame(handle); handle = 0; },
  };
}
