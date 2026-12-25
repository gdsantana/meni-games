interface Handlers {
  start(x: number, y: number): void;
  move(x: number, y: number): void;
  end(): void;
}

/** Um dedo por vez: toques extras são ignorados. Coordenadas em px de CSS. */
export function bindPointer(el: HTMLElement, h: Handlers, signal: AbortSignal) {
  let active: number | null = null;

  el.addEventListener("pointerdown", (e) => {
    if (active !== null || e.button !== 0) return;
    active = e.pointerId;
    el.setPointerCapture(e.pointerId);
    h.start(e.clientX, e.clientY);
  }, { signal });
  el.addEventListener("pointermove", (e) => {
    if (e.pointerId !== active) return;
    // Os pontos intermediários deixam curvas rápidas fiéis ao dedo.
    const points = e.getCoalescedEvents?.() ?? [];
    for (const p of points.length ? points : [e]) h.move(p.clientX, p.clientY);
  }, { signal });
  const end = (e: PointerEvent) => {
    if (e.pointerId !== active) return;
    active = null;
    h.end();
  };
  el.addEventListener("pointerup", end, { signal });
  el.addEventListener("pointercancel", end, { signal });
  el.addEventListener("lostpointercapture", end, { signal });

  // touch-action sozinho não segura o puxar-para-recarregar em todo iOS.
  for (const type of ["touchstart", "touchmove"]) {
    el.addEventListener(type, (e) => e.preventDefault(), { passive: false, signal });
  }
  // Zoom de pinça do Safari.
  document.addEventListener("gesturestart", (e) => e.preventDefault(), { signal });
}
