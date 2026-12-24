export type SwipeDirection = 'left' | 'right' | 'up' | 'down';
export type SwipeHandlers = { onSwipe: (direction: SwipeDirection) => void; onDoubleTap?: () => void };

const THRESHOLD = 20;
const DOUBLE_TAP_MS = 300;

/**
 * Gestos de deslizar que respondem durante o movimento, sem esperar o dedo levantar.
 * Um mesmo toque pode emendar gestos em direções diferentes, como esquerda e depois cima.
 */
export function listenToSwipes(element: HTMLElement, { onSwipe, onDoubleTap }: SwipeHandlers): () => void {
  let touch: { id: number; x: number; y: number; last: SwipeDirection | null; swiped: boolean } | null = null;
  let lastTap = 0;

  const down = (event: PointerEvent) => {
    if (touch || (event.pointerType === 'mouse' && event.button !== 0)) return;
    touch = { id: event.pointerId, x: event.clientX, y: event.clientY, last: null, swiped: false };
    try { element.setPointerCapture(event.pointerId); } catch { /* O toque pode já ter terminado. */ }
  };
  const move = (event: PointerEvent) => {
    if (!touch || touch.id !== event.pointerId) return;
    const dx = event.clientX - touch.x, dy = event.clientY - touch.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < THRESHOLD) return;
    const direction = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    touch.x = event.clientX;
    touch.y = event.clientY;
    if (direction === touch.last) return;
    touch.last = direction;
    touch.swiped = true;
    onSwipe(direction);
  };
  const up = (event: PointerEvent) => {
    if (!touch || touch.id !== event.pointerId) return;
    if (!touch.swiped && event.type === 'pointerup') {
      if (event.timeStamp - lastTap < DOUBLE_TAP_MS) { onDoubleTap?.(); lastTap = 0; } else lastTap = event.timeStamp;
    }
    touch = null;
  };
  element.addEventListener('pointerdown', down);
  element.addEventListener('pointermove', move);
  element.addEventListener('pointerup', up);
  element.addEventListener('pointercancel', up);
  return () => {
    element.removeEventListener('pointerdown', down);
    element.removeEventListener('pointermove', move);
    element.removeEventListener('pointerup', up);
    element.removeEventListener('pointercancel', up);
  };
}
