/** Obstáculos e itens. Obstáculos têm a face frontal em z = 0 e se estendem para -Z. */
import * as THREE from 'three';
import { Node3, TAU, ball, box, cone, dome, extrude, path, pill, polygon, ring, starShape, tooth, tube } from './kit';

const WHITE = '#ffffff', RED = '#ff5a5f', INK = '#2b1b2e';

/** Cara emburrada: os doces enfeitiçados pelo monstro são o que se deve evitar. */
function grumpy(n: Node3, y: number, z: number, size: number) {
  n.mirrored(side => {
    n.add(ball(0.1 * size, 14), WHITE, { at: [side * 0.17 * size, y, z], scale: [1, 1.15, 0.45] }, 'gloss');
    n.add(ball(0.052 * size, 12), INK, { at: [side * 0.15 * size, y - 0.015 * size, z + 0.035 * size], scale: [1, 1.15, 0.5] }, 'gloss');
    n.add(pill(0.022 * size, 0.13 * size), INK, { at: [side * 0.17 * size, y + 0.15 * size, z + 0.02 * size], turn: [0, 0, Math.PI / 2 + side * 0.4] });
  });
  n.add(ring(0.08 * size, 0.02 * size, Math.PI, 12), INK, { at: [0, y - 0.24 * size, z + 0.02 * size] });
}

/** Bengala doce deitada sobre duas jujubas. */
export function cane(color: string, drop: string): Node3 {
  const n = new Node3('cane');
  n.add(pill(0.12, 1.46, 14), WHITE, { at: [0, 0.6, -0.25], turn: [0, 0, Math.PI / 2] }, 'gloss');
  for (let i = -4; i <= 4; i++) n.add(ring(0.095, 0.045, TAU, 16), color, { at: [i * 0.175, 0.6, -0.25], turn: [0, Math.PI / 2 + 0.45, 0] }, 'gloss');
  n.mirrored(side => {
    n.add(dome(0.27, Math.PI / 2, 16), drop, { at: [side * 0.55, 0, -0.25], scale: [1, 1.95, 0.9] }, 'gloss');
    n.add(ball(0.13, 12), color, { at: [side * 0.13, 0.74, -0.25], scale: [1.1, 0.75, 0.6], turn: [0, 0, side * 0.35] }, 'gloss');
  });
  n.add(ball(0.065, 10), drop, { at: [0, 0.73, -0.2] }, 'gloss');
  return n;
}

/** Barra de chocolate pendurada: a fresta embaixo pede para rolar. */
export function chocolate(): Node3 {
  const n = new Node3('chocolate');
  n.mirrored(side => {
    n.add(tube(0.065, 0.065, 2.75, 12), WHITE, { at: [side * 0.88, 1.37, -0.2] }, 'gloss');
    for (let i = 0; i < 7; i++) n.add(ring(0.055, 0.028, TAU, 12), RED, { at: [side * 0.88, 0.3 + i * 0.38, -0.2], turn: [Math.PI / 2 + 0.4, 0, 0] }, 'gloss');
    n.add(dome(0.2, Math.PI / 2, 14), '#a66bff', { at: [side * 0.88, 0, -0.2] }, 'gloss');
    n.add(ball(0.11, 12), RED, { at: [side * 0.88, 2.8, -0.2] }, 'gloss');
  });
  n.add(box(1.7, 1.45, 0.14, 0.05), '#6b3a20', { at: [0, 1.85, -0.2] }, 'gloss');
  for (const row of [0, 1, 2]) for (let i = 0; i < 4; i++) n.add(box(0.36, 0.38, 0.12, 0.05), '#8a4d2b', { at: [(i - 1.5) * 0.4, 1.42 + row * 0.43, -0.12] }, 'gloss');
  // Embalagem rasgada no alto e a faixa que marca a altura livre.
  n.add(box(1.76, 0.36, 0.22, 0.05), '#ffc93c', { at: [0, 2.5, -0.2] }, 'gloss');
  for (let i = -4; i <= 4; i++) n.add(cone(0.1, 0.14, 4), '#ffc93c', { at: [i * 0.195, 2.3, -0.13], turn: [Math.PI, 0, 0], scale: [1, 1, 0.5] }, 'gloss');
  for (let i = -4; i <= 4; i++) n.add(box(0.17, 0.14, 0.16, 0.015), i % 2 ? WHITE : RED, { at: [i * 0.185, 1.03, -0.2] });
  return n;
}

/** Barreira de alcaçuz: dá para pular ou rolar. */
export function hurdle(): Node3 {
  const n = new Node3('hurdle');
  n.mirrored(side => {
    n.add(tube(0.04, 0.04, 1.2, 10), WHITE, { at: [side * 0.72, 0.6, -0.2] }, 'gloss');
    n.add(dome(0.2, Math.PI / 2, 14), '#46c2f0', { at: [side * 0.72, 0, -0.2], scale: [1, 0.7, 1.2] }, 'gloss');
    n.add(tube(0.17, 0.17, 0.09, 20), '#ffb52e', { at: [side * 0.72, 1.36, -0.2], turn: [Math.PI / 2, 0, 0] }, 'gloss');
    n.add(ring(0.085, 0.022, Math.PI * 1.6, 14), WHITE, { at: [side * 0.72, 1.36, -0.15] }, 'gloss');
  });
  n.add(box(1.72, 0.34, 0.13, 0.06), WHITE, { at: [0, 1.05, -0.2] });
  for (let i = -3; i <= 3; i++) {
    n.add(extrude(polygon([[-0.1, -0.15], [0.02, -0.15], [0.1, 0.15], [-0.02, 0.15]]), 0.13, 0.008), RED, { at: [i * 0.235, 1.05, -0.2] });
  }
  return n;
}

/** Bolo de dois andares. */
export function cake(dough: string, icing: string): Node3 {
  const n = new Node3('cake');
  const z = -0.85;
  n.add(tube(0.84, 0.84, 0.08, 30), '#e7edf5', { at: [0, 0.04, z] }, 'gloss');
  n.add(tube(0.76, 0.76, 0.86, 30), dough, { at: [0, 0.5, z] });
  n.add(tube(0.775, 0.775, 0.12, 30), '#fff3d6', { at: [0, 0.4, z] });
  n.add(tube(0.79, 0.79, 0.2, 30), icing, { at: [0, 0.92, z] }, 'gloss');
  for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; n.add(pill(0.085, 0.06 + (i % 3) * 0.07, 8), icing, { at: [Math.cos(a) * 0.74, 0.8 - (i % 3) * 0.03, z + Math.sin(a) * 0.74] }, 'gloss'); }
  n.add(tube(0.5, 0.5, 0.55, 26), dough, { at: [0, 1.28, z] });
  n.add(tube(0.53, 0.53, 0.16, 26), icing, { at: [0, 1.56, z] }, 'gloss');
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; n.add(pill(0.07, 0.05 + (i % 2) * 0.07, 8), icing, { at: [Math.cos(a) * 0.49, 1.46, z + Math.sin(a) * 0.49] }, 'gloss'); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; n.add(ball(0.075, 10), WHITE, { at: [Math.cos(a) * 0.4, 1.67, z + Math.sin(a) * 0.4] }); }
  n.add(ball(0.17, 16), '#e8274b', { at: [0, 1.8, z] }, 'gloss');
  n.add(path([[0, 1.92, z], [0.04, 2.02, z], [0.13, 2.08, z]], 0.018, 8, 6), '#4c8a3a');
  grumpy(n, 0.62, -0.06, 1.15);
  return n;
}

/** Copão de refrigerante. */
export function soda(): Node3 {
  const n = new Node3('soda');
  const z = -0.6;
  n.add(tube(0.62, 0.47, 1.55, 28), RED, { at: [0, 0.78, z] }, 'gloss');
  n.add(tube(0.595, 0.535, 0.62, 28), WHITE, { at: [0, 0.86, z], scale: [1.02, 1, 1.02] }, 'gloss');
  n.add(tube(0.66, 0.66, 0.12, 28), WHITE, { at: [0, 1.6, z] }, 'gloss');
  n.add(dome(0.58, Math.PI / 2, 24), '#ffd3e0', { at: [0, 1.64, z], scale: [1, 0.55, 1] }, 'gloss');
  n.add(path([[0.1, 1.7, z], [0.16, 2.12, z], [0.24, 2.24, z], [0.46, 2.27, z]], 0.05, 16), '#46c2f0', {}, 'gloss');
  for (const [x, y, s] of [[-0.3, 0.25, 0.07], [0.22, 0.2, 0.05], [0.34, 0.36, 0.06], [-0.12, 0.33, 0.04]]) n.add(ball(s, 10), '#ff9aa0', { at: [x, y, z + Math.sqrt(0.5 * 0.5 - x * x)] }, 'gloss');
  grumpy(n, 0.96, -0.015, 1.05);
  return n;
}

/** Máquina de chicletes. */
export function gumballs(): Node3 {
  const n = new Node3('gumballs');
  const z = -0.6, colors = [RED, '#46c2f0', '#ffd34d', '#7ed957', '#a66bff', '#ff8fc0'];
  n.add(tube(0.4, 0.56, 0.75, 26), '#a66bff', { at: [0, 0.38, z] }, 'gloss');
  n.add(tube(0.6, 0.62, 0.12, 26), '#7d4bc4', { at: [0, 0.06, z] }, 'gloss');
  n.add(tube(0.46, 0.46, 0.1, 26), '#ffc93c', { at: [0, 0.78, z] }, 'gloss');
  n.add(ball(0.56, 24), '#dff4ff', { at: [0, 1.32, z] }, 'gloss');
  for (let i = 0; i < 46; i++) {
    // Espiral de Fibonacci: distribui as bolinhas pela esfera sem amontoar.
    const h = 1 - (i + 0.5) / 23, a = i * 2.39996, r = Math.sqrt(1 - h * h);
    if (h > 0.55) continue;
    n.add(ball(0.12, 9), colors[i % 6], { at: [Math.cos(a) * r * 0.5, 1.32 + h * 0.5, z + Math.sin(a) * r * 0.5] }, 'gloss');
  }
  n.add(dome(0.42, 1.2, 22), '#a66bff', { at: [0, 1.56, z] }, 'gloss');
  n.add(ball(0.11, 12), '#ffc93c', { at: [0, 2.05, z] }, 'gloss');
  grumpy(n, 0.46, -0.1, 0.9);
  return n;
}

export type TrainStyle = { body: string; stripe: string; cap: string };

/** Trem-pasta: um tubo de creme dental sobre rodas, com o teto plano para correr em cima. */
export function train(s: TrainStyle, moving: boolean): Node3 {
  const n = new Node3('train');
  const L = 12, mid = -L / 2;
  n.add(box(1.66, 2.1, L - 0.12, 0.26, 4), s.body, { at: [0, 1.55, mid] }, 'gloss');
  n.add(box(1.5, 0.06, L - 0.5, 0.02), WHITE, { at: [0, 2.65, mid] });
  for (let i = 0; i < 8; i++) n.add(box(1.1, 0.03, 0.18, 0.01), s.stripe, { at: [0, 2.69, -1.2 - i * 1.38] });
  n.mirrored(side => {
    n.add(box(0.05, 0.5, L - 0.9, 0.02), s.stripe, { at: [side * 0.825, 1.2, mid] });
    n.add(box(0.05, 0.13, L - 0.9, 0.02), WHITE, { at: [side * 0.83, 1.62, mid] });
    for (let i = 0; i < 4; i++) {
      n.add(box(0.05, 0.42, 1.5, 0.02), '#5fc4ef', { at: [side * 0.82, 2.06, -1.6 - i * 2.9] }, 'gloss');
      if (moving) n.add(ball(0.2, 14), ['#9be04a', '#ff5d8f', '#ffd34d', '#46c2f0'][i], { at: [side * 0.83, 1.2, -1.6 - i * 2.9], scale: [0.35, 1, 1] }, 'gloss');
      else n.add(tooth(0.05, 0.05), WHITE, { at: [side * 0.85, 1.2, -1.6 - i * 2.9], turn: [0, Math.PI / 2, 0], scale: [0.42, 0.42, 0.5] });
    }
    for (let i = 0; i < 6; i++) {
      n.add(tube(0.27, 0.27, 0.16, 14), '#3d4a6b', { at: [side * 0.64, 0.28, -1.1 - i * 1.95], turn: [0, 0, Math.PI / 2] });
      n.add(tube(0.12, 0.12, 0.18, 8), '#ffd34d', { at: [side * 0.65, 0.28, -1.1 - i * 1.95], turn: [0, 0, Math.PI / 2] }, 'gloss');
    }
  });
  n.add(box(1.4, 0.35, L - 0.6, 0.06), '#4a5a8c', { at: [0, 0.42, mid] });
  // Frente: a tampa do tubo. Nos trens do monstro ela vira um rosto bravo com dentes cariados.
  n.add(tube(0.55, 0.6, 0.16, 32), s.cap, { at: [0, 1.3, -0.02], turn: [Math.PI / 2, 0, 0] }, 'gloss');
  for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; n.add(box(0.07, 0.07, 0.17, 0.02), s.cap, { at: [Math.cos(a) * 0.6, 1.3 + Math.sin(a) * 0.6, -0.02], turn: [0, 0, a] }, 'gloss'); }
  if (moving) {
    n.mirrored(side => {
      n.add(ball(0.24, 20), '#fffbe0', { at: [side * 0.42, 2.08, -0.02], scale: [1, 1, 0.4] }, 'glow');
      n.add(ball(0.1, 14), '#2b1b2e', { at: [side * 0.36, 2.03, 0.07], scale: [1, 1, 0.4] }, 'gloss');
      n.add(box(0.5, 0.11, 0.1, 0.04), s.cap, { at: [side * 0.42, 2.34, 0.06], turn: [0, 0, side * 0.32] });
    });
    n.add(extrude(polygon([[-0.36, 0.1], [0.36, 0.1], [0.28, -0.14], [-0.28, -0.14]]), 0.04, 0.03), '#7a1838', { at: [0, 1.28, 0.08] });
    for (let i = -2; i <= 2; i++) n.add(box(0.12, i % 2 ? 0.1 : 0.15, 0.05, 0.02), i === 1 ? '#a9803a' : '#f0dc8a', { at: [i * 0.135, 1.33, 0.12] }, 'gloss');
  } else {
    n.add(box(1.05, 0.46, 0.08, 0.12, 3), '#5fc4ef', { at: [0, 2.13, -0.04] }, 'gloss');
    n.add(tooth(0.05, 0.05), WHITE, { at: [0, 1.3, 0.08], scale: [0.62, 0.62, 0.6] }, 'gloss');
  }
  return n;
}

/** Rampa de creme dental que leva ao teto do trem. */
export function ramp(s: TrainStyle): Node3 {
  const n = new Node3('ramp');
  const L = 5.5, H = 2.7;
  const wedge = (width: number, lift: number) => {
    const g = extrude(polygon([[0, 0], [L, 0], [L, H + lift], [0, 0.03 + lift]]), width, 0);
    return g.applyMatrix4(new THREE.Matrix4().makeRotationY(Math.PI / 2));
  };
  n.add(wedge(1.66, -0.03), s.stripe);
  n.add(wedge(1.36, 0), WHITE);
  const slope = Math.atan2(H, L);
  for (let i = 0; i < 4; i++) {
    const z = -0.95 - i * 1.15, y = (-z / L) * H + 0.05;
    n.add(extrude(polygon([[-0.42, -0.2], [0, 0.12], [0.42, -0.2], [0.42, 0.06], [0, 0.38], [-0.42, 0.06]]), 0.03, 0.01), s.cap, { at: [0, y, z], turn: [-Math.PI / 2 + slope, 0, 0] });
  }
  n.mirrored(side => n.add(pill(0.09, Math.hypot(L, H) - 0.3), s.body, { at: [side * 0.76, H / 2 + 0.06, -L / 2], turn: [-Math.PI / 2 + slope, 0, 0] }, 'gloss'));
  return n;
}

export function coin(): Node3 {
  const n = new Node3('coin');
  n.add(tube(0.3, 0.3, 0.07, 22), '#ffc21a', { turn: [Math.PI / 2, 0, 0] }, 'gloss');
  n.add(new THREE.TorusGeometry(0.285, 0.045, 6, 22), '#ffab0f', {}, 'gloss');
  n.add(extrude(toothSmall(), 0.09, 0.012), '#fff6d6', { scale: [0.34, 0.34, 1] }, 'gloss');
  return n;
}
function toothSmall() {
  return polygon([[0, 0.38], [0.22, 0.46], [0.4, 0.32], [0.38, 0.05], [0.28, -0.2], [0.24, -0.46], [0.12, -0.42], [0.06, -0.14], [-0.06, -0.14], [-0.12, -0.42], [-0.24, -0.46], [-0.28, -0.2], [-0.38, 0.05], [-0.4, 0.32], [-0.22, 0.46]]);
}

export function magnet(): Node3 {
  const n = new Node3('magnet');
  n.add(ring(0.25, 0.095, Math.PI, 24), RED, { at: [0, -0.04, 0], turn: [0, 0, Math.PI] }, 'gloss');
  n.mirrored(side => {
    n.add(tube(0.095, 0.095, 0.2, 16), RED, { at: [side * 0.25, 0.06, 0] }, 'gloss');
    n.add(tube(0.1, 0.1, 0.14, 16), '#eef3fa', { at: [side * 0.25, 0.22, 0] }, 'gloss');
  });
  return n;
}

export function shoes(): Node3 {
  const n = new Node3('shoes');
  n.add(box(0.26, 0.2, 0.56, 0.1, 3), '#46c2f0', { at: [0, 0.02, 0] }, 'gloss');
  n.add(box(0.24, 0.26, 0.24, 0.09, 3), '#46c2f0', { at: [0, 0.16, 0.15] }, 'gloss');
  n.add(box(0.29, 0.08, 0.6, 0.035), WHITE, { at: [0, -0.1, 0] });
  for (let i = 0; i < 3; i++) n.add(box(0.2, 0.03, 0.05, 0.012), WHITE, { at: [0, 0.13 + i * 0.045, -0.12 + i * 0.07], turn: [0.6, 0, 0] });
  for (const z of [-0.18, 0.18]) for (let i = 0; i < 3; i++) n.add(ring(0.085, 0.024, TAU, 16), '#ff7eb6', { at: [0, -0.17 - i * 0.055, z], turn: [Math.PI / 2, 0, 0] }, 'gloss');
  return n;
}

export function double(): Node3 {
  const n = new Node3('double');
  n.add(extrude(starShape(0.44, 0.25), 0.1, 0.05), '#a66bff', {}, 'gloss');
  n.add(path([[-0.17, 0.08, 0], [-0.13, 0.14, 0], [-0.05, 0.13, 0], [-0.03, 0.06, 0], [-0.1, -0.03, 0], [-0.17, -0.1, 0]], 0.028, 24, 8), WHITE, { at: [0, 0, 0.11] }, 'glow');
  n.add(pill(0.028, 0.12, 8), WHITE, { at: [-0.095, -0.1, 0.11], turn: [0, 0, Math.PI / 2] }, 'glow');
  n.mirrored(side => n.add(pill(0.026, 0.15, 8), WHITE, { at: [0.1, -0.03, 0.11], turn: [0, 0, side * 0.75] }, 'glow'));
  return n;
}

export function wingShape() {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(0.1, 0.5, 0.6, 0.62, 0.62, 0.32);
  s.bezierCurveTo(0.63, 0.12, 0.4, 0.06, 0.34, 0.02);
  s.bezierCurveTo(0.52, -0.02, 0.5, -0.32, 0.32, -0.32);
  s.bezierCurveTo(0.14, -0.32, 0.05, -0.14, 0, 0);
  return s;
}
/** Asas usadas pelo personagem durante o voo; cada lado bate em torno do centro. */
export function wings(): Node3 {
  const n = new Node3('wings');
  n.mirrored(side => {
    const wing = n.child(side === 1 ? 'wingR' : 'wingL', [side * 0.03, 0, 0]);
    wing.add(extrude(wingShape(), 0.02, 0.02, 8), '#bdf0ff', { scale: [side, 1, 1] }, 'glow');
    wing.add(extrude(wingShape(), 0.05, 0.008, 8), '#ff9ecb', { at: [side * 0.05, 0.02, 0], scale: [side * 0.66, 0.66, 1] }, 'glow');
  });
  n.add(tooth(0.08, 0.06, 'icon'), WHITE, { scale: 0.26 }, 'gloss');
  return n;
}

export function board(): Node3 {
  const n = new Node3('board');
  n.add(box(0.42, 0.09, 1.35, 0.045, 3), '#ff5d8f', {}, 'gloss');
  n.add(box(0.3, 0.03, 0.85, 0.012), '#ffd34d', { at: [0, 0.045, 0.15] });
  for (let i = 0; i < 5; i++) for (const x of [-0.12, 0, 0.12]) n.add(tube(0.03, 0.036, 0.13, 7), i % 2 ? '#bdf0ff' : WHITE, { at: [x, -0.1, -0.6 + i * 0.095] });
  n.mirrored(side => n.add(tube(0.06, 0.09, 0.1, 14), '#8ff3ff', { at: [side * 0.11, -0.08, 0.42] }, 'glow'));
  return n;
}
