/** Obstáculos e itens. Obstáculos têm a face frontal em z = 0 e se estendem para -Z. */
import * as THREE from 'three';
import { Node3, TAU, ball, box, extrude, path, pill, polygon, ring, starShape, tooth, tube } from './kit';

const WHITE = '#ffffff', CHROME = '#c4cfdd', RED = '#ff5a5f';

function brush(node: Node3, color: string, light: string, length: number, y: number, z: number) {
  node.add(box(length, 0.17, 0.2, 0.08, 3), color, { at: [0, y, z] }, 'gloss');
  node.add(box(length * 0.32, 0.05, 0.205, 0.02), light, { at: [-length * 0.24, y + 0.075, z] });
  for (let i = 0; i < 6; i++) for (const row of [-1, 0, 1]) {
    node.add(tube(0.036, 0.03, 0.2, 6), i % 2 ? light : WHITE, { at: [length * (0.2 + i * 0.053), y + 0.17, z + row * 0.062] });
  }
}

export function toothbrush(color: string, light: string): Node3 {
  const n = new Node3('toothbrush');
  brush(n, color, light, 1.72, 0.56, -0.25);
  n.mirrored(side => {
    n.add(box(0.2, 0.5, 0.34, 0.05), WHITE, { at: [side * 0.58, 0.25, -0.25] });
    n.add(box(0.205, 0.13, 0.345, 0.03), color, { at: [side * 0.58, 0.27, -0.25] });
  });
  return n;
}

/** Radiografia gigante pendurada: a fresta embaixo pede para rolar. */
export function floss(): Node3 {
  const n = new Node3('floss');
  n.mirrored(side => {
    n.add(tube(0.055, 0.055, 2.75, 12), CHROME, { at: [side * 0.88, 1.37, -0.2] }, 'gloss');
    n.add(tube(0.17, 0.2, 0.1, 16), '#4a5a8c', { at: [side * 0.88, 0.05, -0.2] });
    n.add(ball(0.09, 12), RED, { at: [side * 0.88, 2.78, -0.2] }, 'gloss');
  });
  n.add(box(1.78, 1.62, 0.12, 0.06), '#33508f', { at: [0, 1.8, -0.2] });
  n.add(box(1.6, 1.42, 0.13, 0.03), '#1f2f63', { at: [0, 1.8, -0.2] });
  for (const row of [1, -1]) for (let i = -2; i <= 2; i++) {
    n.add(tooth(0.04, 0.05), i === 1 && row === 1 ? '#ffe45c' : '#a9e4ff', { at: [i * 0.29, 1.8 + row * 0.29, -0.13], scale: [0.29, 0.45 * -row, 0.5] }, 'glow');
  }
  for (let i = -4; i <= 4; i++) n.add(box(0.17, 0.12, 0.14, 0.015), i % 2 ? WHITE : RED, { at: [i * 0.185, 1.02, -0.2] });
  return n;
}

export function hurdle(): Node3 {
  const n = new Node3('hurdle');
  n.mirrored(side => {
    n.add(tube(0.04, 0.04, 1.2, 10), CHROME, { at: [side * 0.72, 0.6, -0.2] }, 'gloss');
    n.add(box(0.14, 0.07, 0.55, 0.03), '#4a5a8c', { at: [side * 0.72, 0.035, -0.2] });
    n.add(ball(0.1, 14), '#ffb52e', { at: [side * 0.72, 1.32, -0.2] }, 'glow');
  });
  n.add(box(1.72, 0.34, 0.13, 0.06), WHITE, { at: [0, 1.05, -0.2] });
  for (let i = -3; i <= 3; i++) {
    n.add(extrude(polygon([[-0.1, -0.15], [0.02, -0.15], [0.1, 0.15], [-0.02, 0.15]]), 0.13, 0.008), RED, { at: [i * 0.235, 1.05, -0.2] });
  }
  return n;
}

export function chair(color: string, dark: string): Node3 {
  const n = new Node3('chair');
  n.add(tube(0.42, 0.48, 0.1, 28), '#e7edf5', { at: [0, 0.05, -0.85] }, 'gloss');
  n.add(tube(0.15, 0.2, 0.4, 18), CHROME, { at: [0, 0.28, -0.85] }, 'gloss');
  n.add(box(0.95, 0.24, 1.0, 0.1, 3), color, { at: [0, 0.6, -0.72] });
  n.add(box(0.8, 0.18, 0.42, 0.08, 3), color, { at: [0, 0.42, -0.2], turn: [0.6, 0, 0] });
  n.add(box(0.95, 1.05, 0.26, 0.11, 3), color, { at: [0, 1.12, -1.3], turn: [-0.24, 0, 0] });
  n.add(box(0.7, 0.72, 0.1, 0.05), dark, { at: [0, 1.12, -1.17], turn: [-0.24, 0, 0] });
  n.add(box(0.7, 0.12, 0.7, 0.05), dark, { at: [0, 0.7, -0.68] });
  n.add(box(0.5, 0.28, 0.2, 0.09, 3), dark, { at: [0, 1.79, -1.42], turn: [-0.24, 0, 0] });
  n.mirrored(side => {
    n.add(box(0.13, 0.1, 0.72, 0.05), WHITE, { at: [side * 0.56, 0.9, -0.8] }, 'gloss');
    n.add(tube(0.035, 0.035, 0.28, 10), CHROME, { at: [side * 0.56, 0.76, -1.0] }, 'gloss');
  });
  // Refletor
  n.add(path([[0.6, 0.6, -1.4], [0.74, 1.3, -1.45], [0.62, 1.95, -1.2], [0.3, 2.02, -0.8]], 0.035, 20), CHROME, {}, 'gloss');
  n.add(tube(0.15, 0.24, 0.13, 22), WHITE, { at: [0.24, 1.98, -0.7], turn: [0.5, 0, 0.2] }, 'gloss');
  n.add(tube(0.19, 0.2, 0.03, 22), '#fff4b0', { at: [0.225, 1.92, -0.67], turn: [0.5, 0, 0.2] }, 'glow');
  // Bandeja e cuspideira
  n.add(tube(0.2, 0.13, 0.12, 20), WHITE, { at: [-0.66, 0.98, -0.42] }, 'gloss');
  n.add(tube(0.15, 0.15, 0.02, 20), '#8fdcff', { at: [-0.66, 1.035, -0.42] }, 'glow');
  n.add(tube(0.03, 0.05, 0.95, 10), CHROME, { at: [-0.66, 0.47, -0.42] }, 'gloss');
  return n;
}

export function cabinet(): Node3 {
  const n = new Node3('cabinet');
  n.add(box(1.55, 1.45, 1.1, 0.07), '#ffffff', { at: [0, 0.82, -0.6] });
  n.add(box(1.62, 0.09, 1.18, 0.03), '#ff9fbd', { at: [0, 1.57, -0.6] });
  n.add(box(1.45, 0.12, 1.0, 0.02), '#6b7a99', { at: [0, 0.07, -0.6] });
  const colors = ['#8fdcff', '#ffd166', '#b8a1f5', '#8ee3b5', '#ff9fbd', '#8fdcff'];
  for (let i = 0; i < 6; i++) {
    const x = (i % 2 ? 0.38 : -0.38), y = 0.4 + Math.floor(i / 2) * 0.43;
    n.add(box(0.7, 0.38, 0.08, 0.03), colors[i], { at: [x, y, -0.04] });
    n.add(pill(0.025, 0.2), WHITE, { at: [x, y + 0.05, 0.015], turn: [0, 0, Math.PI / 2] }, 'gloss');
  }
  // Enxaguantes, copo com escovas e pote
  n.add(box(0.28, 0.42, 0.2, 0.06), '#38c6a5', { at: [-0.5, 1.82, -0.5] }, 'gloss');
  n.add(tube(0.07, 0.07, 0.14, 14), WHITE, { at: [-0.5, 2.1, -0.5] });
  n.add(box(0.24, 0.34, 0.2, 0.06), '#5b9bff', { at: [-0.15, 1.78, -0.7] }, 'gloss');
  n.add(tube(0.06, 0.06, 0.12, 14), WHITE, { at: [-0.15, 2.0, -0.7] });
  n.add(tube(0.16, 0.13, 0.32, 18), '#ffd166', { at: [0.42, 1.77, -0.5] }, 'gloss');
  [[0.36, '#ff5d8f', 0.18], [0.48, '#46c2f0', -0.16], [0.42, '#7ed957', 0]].forEach(([x, c, t], i) => {
    n.add(pill(0.025, 0.42, 8), c as string, { at: [x as number, 2.02, -0.5 + (i - 1) * 0.06], turn: [0, 0, t as number] }, 'gloss');
    n.add(box(0.07, 0.12, 0.06, 0.015), WHITE, { at: [(x as number) - (t as number) * 0.22, 2.23, -0.5 + (i - 1) * 0.06], turn: [0, 0, t as number] });
  });
  return n;
}

/** Mascote da clínica: um dente sorridente em cima de um pedestal. */
export function mascot(): Node3 {
  const n = new Node3('mascot');
  n.add(tube(0.72, 0.78, 0.28, 30), '#ff8fb1', { at: [0, 0.14, -0.6] });
  n.add(tube(0.6, 0.6, 0.06, 30), WHITE, { at: [0, 0.31, -0.6] });
  n.add(tooth(0.42, 0.2, 'hero'), WHITE, { at: [0, 1.3, -0.6], scale: [1.5, 1.72, 1] }, 'gloss');
  n.mirrored(side => {
    n.add(ball(0.11, 16), '#2b1b2e', { at: [side * 0.26, 1.62, -0.18], scale: [0.85, 1.25, 0.5] }, 'gloss');
    n.add(ball(0.035, 10), WHITE, { at: [side * 0.26 + 0.03, 1.68, -0.12] }, 'glow');
    n.add(ball(0.09, 12), '#ffb3c6', { at: [side * 0.46, 1.42, -0.2], scale: [1, 0.7, 0.4] });
  });
  n.add(ring(0.14, 0.03, Math.PI), '#b3264a', { at: [0, 1.47, -0.18], turn: [0, 0, Math.PI] });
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
      n.add(tooth(0.05, 0.05), WHITE, { at: [side * 0.85, 1.2, -1.6 - i * 2.9], turn: [0, Math.PI / 2, 0], scale: [0.42, 0.42, 0.5] });
    }
    for (let i = 0; i < 6; i++) {
      n.add(tube(0.27, 0.27, 0.16, 14), '#3d4a6b', { at: [side * 0.64, 0.28, -1.1 - i * 1.95], turn: [0, 0, Math.PI / 2] });
      n.add(tube(0.12, 0.12, 0.18, 8), '#ffd34d', { at: [side * 0.65, 0.28, -1.1 - i * 1.95], turn: [0, 0, Math.PI / 2] }, 'gloss');
    }
  });
  n.add(box(1.4, 0.35, L - 0.6, 0.06), '#4a5a8c', { at: [0, 0.42, mid] });
  // Frente: a tampa do tubo. Nos trens em movimento ela vira um rosto bravo com faróis.
  n.add(tube(0.55, 0.6, 0.16, 32), s.cap, { at: [0, 1.3, -0.02], turn: [Math.PI / 2, 0, 0] }, 'gloss');
  for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; n.add(box(0.07, 0.07, 0.17, 0.02), s.cap, { at: [Math.cos(a) * 0.6, 1.3 + Math.sin(a) * 0.6, -0.02], turn: [0, 0, a] }, 'gloss'); }
  if (moving) {
    n.mirrored(side => {
      n.add(ball(0.24, 20), '#fffbe0', { at: [side * 0.42, 2.08, -0.02], scale: [1, 1, 0.4] }, 'glow');
      n.add(ball(0.1, 14), '#2b1b2e', { at: [side * 0.36, 2.03, 0.07], scale: [1, 1, 0.4] }, 'gloss');
      n.add(box(0.5, 0.11, 0.1, 0.04), s.cap, { at: [side * 0.42, 2.34, 0.06], turn: [0, 0, side * 0.32] });
    });
    n.add(extrude(polygon([[-0.36, 0.1], [0.36, 0.1], [0.28, -0.14], [-0.28, -0.14]]), 0.04, 0.03), '#7a1838', { at: [0, 1.28, 0.08] });
    for (let i = -2; i <= 2; i++) n.add(box(0.12, 0.13, 0.05, 0.02), WHITE, { at: [i * 0.135, 1.33, 0.12] }, 'gloss');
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

function wingShape() {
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
