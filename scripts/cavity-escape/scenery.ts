/** Cenários em blocos de 20 m (de z = 0 a z = -20) que se repetem ao longo da pista. */
import { Node3, TAU, ball, box, cone, dice, dome, extrude, path, pill, polygon, ring, tooth, tube } from './kit';

const L = 20, WHITE = '#ffffff';
const slab = (w: number, h: number, d: number) => box(w, h, d, 0);

function lanes(n: Node3, base: string, alternate: string, edge: string) {
  n.add(slab(7, 0.2, L), base, { at: [0, -0.1, -L / 2] });
  for (let lane = -1; lane <= 1; lane++) for (let i = 0; i < 5; i++) {
    n.add(slab(1.8, 0.02, 1.9), alternate, { at: [lane * 2, 0.0, -1 - i * 4 - (lane === 0 ? 2 : 0)] });
  }
  n.mirrored(side => n.add(slab(0.22, 0.2, L), edge, { at: [side * 3.35, 0.02, -L / 2] }));
}

function plant(n: Node3, x: number, z: number, scale = 1) {
  n.add(tube(0.3, 0.22, 0.45, 16), '#ff9f7a', { at: [x, 0.23 * scale, z], scale });
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU;
    n.add(ball(0.2, 10), i % 2 ? '#3fae6a' : '#5cc97f', { at: [x + Math.cos(a) * 0.2 * scale, (0.85 + (i % 3) * 0.12) * scale, z + Math.sin(a) * 0.2 * scale], scale: [0.55 * scale, 1.9 * scale, 0.55 * scale], turn: [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5] });
  }
}

export function clinic(variant: number): Node3 {
  const n = new Node3('clinic');
  lanes(n, '#dff3f7', '#c6e8f0', '#ff9fbd');
  const wall = ['#ffd9e4', '#d8f0e4', '#e4dcfb'][variant], trim = ['#ff9fbd', '#6fcfa5', '#a78bfa'][variant];
  n.mirrored(side => {
    n.add(slab(2, 0.2, L), '#f3fafc', { at: [side * 4.45, -0.1, -L / 2] });
    n.add(slab(0.3, 5, L), wall, { at: [side * 5.5, 2.5, -L / 2] });
    n.add(slab(0.36, 1.1, L), WHITE, { at: [side * 5.5, 0.55, -L / 2] });
    n.add(slab(0.42, 0.12, L), trim, { at: [side * 5.5, 1.15, -L / 2] });
    n.add(slab(0.5, 0.25, L), trim, { at: [side * 5.5, 5.05, -L / 2] });
  });
  const door = (side: number, z: number, color: string) => {
    n.add(box(0.2, 3.1, 1.9, 0.04), WHITE, { at: [side * 5.36, 1.55, z] });
    n.add(box(0.2, 2.9, 1.6, 0.04), color, { at: [side * 5.3, 1.45, z] });
    n.add(tube(0.36, 0.36, 0.08, 24), '#bdeaff', { at: [side * 5.2, 2.15, z], turn: [0, 0, Math.PI / 2] }, 'gloss');
    n.add(ring(0.36, 0.05), WHITE, { at: [side * 5.18, 2.15, z], turn: [0, Math.PI / 2, 0] });
    n.add(ball(0.09, 10), '#ffd34d', { at: [side * 5.15, 1.3, z + 0.6] }, 'gloss');
    n.add(box(0.12, 0.5, 1.1, 0.04), trim, { at: [side * 5.34, 3.6, z] });
    n.add(tooth(0.06, 0.05), WHITE, { at: [side * 5.24, 3.6, z], turn: [0, -side * Math.PI / 2, 0], scale: 0.36 });
  };
  const poster = (side: number, z: number, back: string, icon: string) => {
    n.add(box(0.08, 1.7, 1.35, 0.03), WHITE, { at: [side * 5.33, 2.7, z] });
    n.add(box(0.08, 1.5, 1.15, 0.03), back, { at: [side * 5.3, 2.7, z] });
    n.add(tooth(0.08, 0.08), icon, { at: [side * 5.22, 2.75, z], turn: [0, -side * Math.PI / 2, 0], scale: 0.8 }, 'gloss');
    for (const e of [-1, 1]) n.add(ball(0.05, 10), '#2b1b2e', { at: [side * 5.09, 2.88, z + e * 0.14] });
    n.add(ring(0.09, 0.022, Math.PI, 12), '#2b1b2e', { at: [side * 5.08, 2.74, z], turn: [Math.PI, side * Math.PI / 2, 0] });
  };
  const bench = (side: number, z: number, color: string) => {
    for (let i = -1; i <= 1; i++) {
      n.add(box(0.62, 0.14, 0.66, 0.06), color, { at: [side * 4.75, 0.52, z + i * 0.72] });
      n.add(box(0.14, 0.66, 0.66, 0.06), color, { at: [side * 5.08, 0.92, z + i * 0.72] });
    }
    n.add(slab(0.1, 0.45, 2), '#8fa0b8', { at: [side * 4.8, 0.22, z] });
  };
  const window = (side: number, z: number) => {
    n.add(box(0.14, 2, 2.8, 0.05), WHITE, { at: [side * 5.36, 2.85, z] });
    n.add(box(0.14, 1.75, 2.55, 0.03), '#9fe0ff', { at: [side * 5.32, 2.85, z] }, 'glow');
    n.add(slab(0.16, 1.8, 0.09), WHITE, { at: [side * 5.3, 2.85, z] });
    n.add(slab(0.16, 0.09, 2.6), WHITE, { at: [side * 5.3, 2.85, z] });
  };
  if (variant === 0) {
    door(-1, -5, '#5cc8e8'); poster(-1, -10, '#ffe08a', WHITE); bench(-1, -14.5, '#ff8fb1');
    window(1, -5); plant(n, 4.7, -9); door(1, -13, '#ffb25c'); poster(1, -17, '#b9f0d6', WHITE);
  } else if (variant === 1) {
    window(-1, -5); plant(n, -4.7, -8.4, 1.2); door(-1, -12, '#ff8fb1'); poster(-1, -17, '#c9d8ff', WHITE);
    poster(1, -3.5, '#ffc9d8', WHITE); bench(1, -8, '#5cc8e8'); poster(1, -12.5, '#ffe08a', WHITE); door(1, -17, '#8d7bf0');
  } else {
    bench(-1, -4, '#ffc857'); window(-1, -10); door(-1, -16, '#6fcfa5');
    door(1, -4, '#ff8fb1'); window(1, -10); plant(n, 4.7, -13); plant(n, 4.7, -14.4, 0.8); poster(1, -17, '#c9d8ff', WHITE);
  }
  // Luminárias penduradas na parede
  n.mirrored(side => { for (const z of [-1, -11]) { n.add(ball(0.2, 14), '#fff6cf', { at: [side * 5.1, 4.3, z] }, 'glow'); n.add(box(0.3, 0.08, 0.3, 0.03), trim, { at: [side * 5.2, 4.52, z] }); } });
  return n;
}

function tree(n: Node3, x: number, z: number, s: number, leaf: string, light: string) {
  n.add(tube(0.13, 0.19, 1.5, 10), '#a9724a', { at: [x, 0.75 * s, z], scale: s });
  n.add(ball(0.85, 16), leaf, { at: [x, 2.1 * s, z], scale: s });
  n.add(ball(0.6, 14), light, { at: [x - 0.35 * s, 2.6 * s, z + 0.3 * s], scale: s });
  n.add(ball(0.55, 14), leaf, { at: [x + 0.5 * s, 2.45 * s, z + 0.1], scale: s });
}

function house(n: Node3, side: number, z: number, w: number, h: number, color: string, roof: string, accent: string) {
  const x = side * 8.1, front = side * 6.45;
  n.add(box(3.4, h, w, 0.1), color, { at: [x, h / 2, z] });
  const shape = polygon([[-1.95, 0], [1.95, 0], [0, 1.5]]);
  n.add(extrude(shape, w + 0.3, 0.05), roof, { at: [x, h, z] });
  n.add(box(0.12, 1.75, 1.0, 0.05), accent, { at: [front, 0.88, z - w * 0.22] });
  n.add(ball(0.06, 8), '#ffd34d', { at: [front - side * 0.08, 0.85, z - w * 0.22 + 0.33] }, 'gloss');
  for (let floor = 0; floor < Math.floor(h / 1.7); floor++) for (const dz of [-0.22, 0.24]) {
    if (floor === 0 && dz < 0) continue;
    n.add(box(0.12, 1.05, 0.95, 0.04), WHITE, { at: [front, 1.35 + floor * 1.7, z + dz * w] });
    n.add(box(0.12, 0.85, 0.75, 0.03), '#8fd9f7', { at: [front - side * 0.03, 1.35 + floor * 1.7, z + dz * w] }, 'gloss');
    n.add(box(0.3, 0.16, 1, 0.04), accent, { at: [front - side * 0.08, 0.8 + floor * 1.7, z + dz * w] });
  }
}

export function city(variant: number): Node3 {
  const n = new Node3('city');
  lanes(n, '#8b93b8', '#9aa2c6', '#fff3c9');
  const random = dice(41 + variant * 97);
  n.mirrored(side => {
    n.add(slab(2.6, 0.24, L), '#f3e3d3', { at: [side * 4.75, -0.06, -L / 2] });
    for (let i = 0; i < 10; i++) n.add(slab(2.6, 0.02, 0.06), '#dcc8b6', { at: [side * 4.75, 0.065, -1 - i * 2] });
    n.add(slab(34, 0.2, L), '#8fdc7c', { at: [side * 23, -0.12, -L / 2] });
  });
  const colors = [['#ffb3c7', '#ff6f91', '#8d5bd1'], ['#ffe08a', '#ff9447', '#3aa7d8'], ['#a8e6cf', '#3fae8c', '#ff6f91'], ['#bcd4ff', '#5b7be8', '#ff9447'], ['#e2c6ff', '#8d5bd1', '#3fae8c']];
  let index = variant * 2;
  n.mirrored(side => {
    for (const z of [-3.6, -10.2, -16.8]) {
      const [c, r, a] = colors[index++ % colors.length];
      if (variant === 1 && z === -10.2) {
        tree(n, side * 7.2, z - 1.4, 1.35, '#4fbf6b', '#7ddb86'); tree(n, side * 8.6, z + 1.3, 1.1, '#5ecb78', '#92e597');
      } else house(n, side, z, 5.2 + random() * 0.7, 3.4 + Math.floor(random() * 3) * 1.55, c, r, a);
    }
    for (const z of [-0.8, -13.4]) {
      n.add(tube(0.06, 0.08, 3.6, 10), '#5b6690', { at: [side * 5.5, 1.8, z] });
      n.add(path([[side * 5.5, 3.5, z], [side * 5.35, 3.9, z], [side * 4.8, 3.95, z]], 0.05, 10, 8), '#5b6690');
      n.add(ball(0.17, 12), '#fff3b8', { at: [side * 4.75, 3.82, z] }, 'glow');
    }
    n.add(ball(0.42, 14), '#5ecb78', { at: [side * 5.55, 0.4, -7] }); n.add(ball(0.3, 12), '#7ddb86', { at: [side * 5.5, 0.35, -7.6] });
  });
  if (variant === 0) {
    n.add(tube(0.16, 0.18, 0.6, 14), '#ff5a5f', { at: [4.1, 0.33, -8.8] }).add(dome(0.17, Math.PI / 2, 14), '#ff5a5f', { at: [4.1, 0.63, -8.8] });
  } else if (variant === 2) {
    n.add(box(0.7, 1.1, 0.6, 0.12, 3), '#3aa7d8', { at: [-4.8, 0.65, -9.4] }).add(box(0.5, 0.1, 0.05, 0.02), WHITE, { at: [-4.45, 0.95, -9.4], turn: [0, Math.PI / 2, 0] });
  }
  return n;
}

function lollipop(n: Node3, x: number, z: number, h: number, a: string, b: string) {
  n.add(tube(0.08, 0.08, h, 10), WHITE, { at: [x, h / 2, z] });
  n.add(tube(0.78, 0.78, 0.28, 30), a, { at: [x, h + 0.5, z], turn: [Math.PI / 2, 0, 0] }, 'gloss');
  const spiral: [number, number, number][] = [];
  for (let i = 0; i <= 26; i++) { const t = (i / 26) * TAU * 2.1, r = 0.06 + (i / 26) * 0.6; spiral.push([Math.cos(t) * r, Math.sin(t) * r, 0]); }
  n.add(path(spiral, 0.055, 40, 5), b, { at: [x, h + 0.5, z + 0.13] }, 'gloss');
}
function cane(n: Node3, side: number, z: number) {
  const points: [number, number, number][] = [[side * 4.6, 0, z], [side * 4.6, 1.6, z], [side * 4.6, 2.7, z], [side * 4.35, 3.2, z], [side * 3.95, 3.15, z], [side * 3.85, 2.75, z]];
  n.add(path(points, 0.14, 16, 8), WHITE, {}, 'gloss');
  for (let i = 0; i < 6; i++) n.add(ring(0.12, 0.05, TAU, 14), '#ff4f6d', { at: [side * 4.6, 0.3 + i * 0.45, z], turn: [Math.PI / 2 + 0.35, 0, 0] }, 'gloss');
}
function gumdrop(n: Node3, x: number, z: number, s: number, color: string) {
  n.add(dome(0.7, Math.PI / 2, 18), color, { at: [x, 0, z], scale: [s, s * 1.3, s] }, 'gloss');
}
function iceCream(n: Node3, x: number, z: number, colors: string[]) {
  n.add(cone(0.85, 2.4, 18), '#e9a760', { at: [x, 1.2, z], turn: [Math.PI, 0, 0] });
  colors.forEach((c, i) => n.add(ball(0.85 - i * 0.16, 18), c, { at: [x, 2.65 + i * 0.95, z] }));
  n.add(ball(0.17, 12), '#ff3b5c', { at: [x, 2.65 + colors.length * 0.95 - 0.15, z] }, 'gloss');
}
function donut(n: Node3, x: number, z: number, icing: string) {
  n.add(ring(0.95, 0.42, TAU, 30), '#e0a05c', { at: [x, 1.35, z] });
  n.add(ring(0.95, 0.4, TAU, 30), icing, { at: [x, 1.35, z + 0.09] }, 'gloss');
  const random = dice(Math.round(Math.abs(x * 10 + z * 7)) + 5), sprinkles = [WHITE, '#ffd34d', '#5cc8e8', '#7ed957'];
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; const r = 0.8 + random() * 0.3; n.add(pill(0.03, 0.09, 5), sprinkles[i % 4], { at: [x + Math.cos(a) * r, 1.35 + Math.sin(a) * r, z + 0.48], turn: [0, 0, random() * 3] }); }
}

export function candy(variant: number): Node3 {
  const n = new Node3('candy');
  lanes(n, '#f6b8d6', '#fbd0e4', WHITE);
  n.mirrored(side => {
    n.add(slab(34, 0.2, L), '#a9f0d8', { at: [side * 20.5, -0.1, -L / 2] });
    for (let i = 0; i < 8; i++) n.add(ball(0.3, 10), i % 2 ? '#fff3b8' : WHITE, { at: [side * 3.75, 0.02, -1.2 - i * 2.5], scale: [1, 0.6, 1] });
  });
  cane(n, 1, -2.5); cane(n, -1, -12.5);
  if (variant === 0) {
    lollipop(n, -5.4, -4, 2.6, '#ff6fa3', WHITE); lollipop(n, -6.9, -6.6, 1.8, '#5cc8e8', '#fff3b8'); iceCream(n, -7.2, -15.6, ['#ffc2d9', '#c9f2e0']);
    donut(n, 6.4, -8, '#ff8fc0'); gumdrop(n, 5, -13, 0.9, '#a66bff'); gumdrop(n, 6.3, -14.4, 1.3, '#ffb52e'); lollipop(n, 6.4, -18.4, 2.9, '#a66bff', WHITE);
  } else if (variant === 1) {
    donut(n, -6.4, -6, '#8a4b2a'); gumdrop(n, -5.1, -9.4, 1, '#ff6f91'); gumdrop(n, -6.8, -16.4, 1.5, '#7ed957'); lollipop(n, -5.6, -18.4, 2.2, '#ffb52e', WHITE);
    iceCream(n, 6.6, -7.4, ['#fff0b3', '#ffc2d9', '#d9c6ff']); lollipop(n, 5.6, -12, 2.4, '#ff5a7f', WHITE); lollipop(n, 7.2, -14, 3.2, '#46c2a5', WHITE); gumdrop(n, 5.4, -17, 1.1, '#5cc8e8');
  } else {
    iceCream(n, -6.8, -4.4, ['#8a4b2a', '#fff0d9']); lollipop(n, -5.6, -8.4, 2.8, '#7ed957', WHITE); donut(n, -6.8, -16.6, '#c9a1ff');
    gumdrop(n, 5.2, -6.4, 1.2, '#ff8fc0'); gumdrop(n, 6.8, -7.4, 1.7, '#5cc8e8'); lollipop(n, 5.7, -11.6, 2.3, '#ff6fa3', '#fff3b8'); donut(n, 6.7, -16.6, '#ffd34d');
  }
  for (const side of [1, -1]) for (let i = 0; i < 3; i++) n.add(ball(2.6, 16), ['#c4f5e4', '#ffd6e8', '#fff1c4'][(i + variant) % 3], { at: [side * (13 + i * 2.4), -0.4, -3 - i * 6.5], scale: [1.5, 1.1, 1.4] });
  return n;
}

/** Portal entre cenários. */
export function gate(): Node3 {
  const n = new Node3('gate');
  n.mirrored(side => {
    n.add(box(1.1, 6.4, 1.2, 0.15, 3), '#ff8fb1', { at: [side * 4.3, 3.2, 0] });
    n.add(box(1.2, 0.5, 1.3, 0.1), WHITE, { at: [side * 4.3, 0.5, 0] });
    for (let i = 0; i < 4; i++) n.add(box(1.14, 0.35, 1.24, 0.06), WHITE, { at: [side * 4.3, 1.7 + i * 1.15, 0] });
  });
  n.add(box(9.9, 1.7, 1.3, 0.3, 3), '#ff6f9a', { at: [0, 9.4, 0] });
  n.mirrored(side => n.add(box(0.8, 3.2, 0.9, 0.15, 3), '#ff8fb1', { at: [side * 4.3, 7.6, 0] }));
  for (let i = -4; i <= 4; i++) n.add(ball(0.14, 10), i % 2 ? '#fff3b8' : '#8ff3ff', { at: [i * 1.05, 8.75, 0.68] }, 'glow');
  n.add(tooth(0.5, 0.2, 'hero'), WHITE, { at: [0, 9.6, 0.55], scale: [2.3, 2.3, 1] }, 'gloss');
  n.mirrored(side => n.add(ball(0.16, 14), '#2b1b2e', { at: [side * 0.38, 9.95, 1.0], scale: [0.85, 1.25, 0.5] }, 'gloss'));
  n.add(ring(0.24, 0.05, Math.PI), '#b3264a', { at: [0, 9.72, 1.02], turn: [0, 0, Math.PI] });
  return n;
}
