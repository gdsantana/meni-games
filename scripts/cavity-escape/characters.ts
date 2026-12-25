/** Personagens articulados. O rosto aponta para -Z, a direção da corrida; os pés ficam em y = 0. */
import { wingShape } from './props';
import { Node3, TAU, ball, box, cone, dome, extrude, path, pill, polygon, ring, smileShape, starShape, tooth, tube, lathe } from './kit';

type KidStyle = {
  skin: string; blush: string; hair: string; top: string; trim: string; pants: string; shoes: string; pack: string;
  style: 'puffs' | 'cap' | 'ponytail' | 'dino';
};

export const KIDS: Record<string, KidStyle> = {
  bia: { skin: '#8d5534', blush: '#c4664d', hair: '#2f1c18', top: '#ffc93c', trim: '#ff8a3d', pants: '#5b7be8', shoes: '#ff5d8f', pack: '#ff5d8f', style: 'puffs' },
  leo: { skin: '#f6c39c', blush: '#f09a86', hair: '#6e4122', top: '#38c6a5', trim: '#1f9d83', pants: '#4a5a8c', shoes: '#ff6b4a', pack: '#ffb52e', style: 'cap' },
  nina: { skin: '#fbd3b6', blush: '#f7a090', hair: '#e2592b', top: '#9b7bf0', trim: '#7a58d8', pants: '#ff8fb8', shoes: '#46c2f0', pack: '#46c2f0', style: 'ponytail' },
  dino: { skin: '#dc9f74', blush: '#e58068', hair: '#3b2a24', top: '#6ccb5f', trim: '#ffe08a', pants: '#6ccb5f', shoes: '#ff9d3c', pack: '#6ccb5f', style: 'dino' },
};

function face(head: Node3, s: { skin: string; blush: string; hair: string }) {
  head.mirrored(side => {
    head.add(ball(0.082, 18), '#ffffff', { at: [side * 0.122, 0.0, -0.278], scale: [0.95, 1.22, 0.5], turn: [0, -side * 0.38, 0] }, 'gloss');
    head.add(ball(0.055, 16), '#2b1b2e', { at: [side * 0.115, -0.004, -0.306], scale: [0.95, 1.25, 0.5], turn: [0, -side * 0.38, 0] }, 'gloss');
    head.add(ball(0.018, 10), '#ffffff', { at: [side * 0.115 + 0.018, 0.028, -0.334] }, 'glow');
    head.add(pill(0.014, 0.07), s.hair, { at: [side * 0.125, 0.118, -0.304], turn: [0.25, 0, Math.PI / 2 - side * 0.2] });
    head.add(ball(0.05, 12), s.blush, { at: [side * 0.2, -0.105, -0.232], scale: [1, 0.72, 0.42], turn: [0, -side * 0.7, 0] });
    head.add(ball(0.07, 14), s.skin, { at: [side * 0.33, -0.02, 0.01], scale: [0.6, 1, 0.8] });
  });
  head.add(ball(0.032, 12), s.skin, { at: [0, -0.062, -0.33] });
  // Sorriso aberto com a janelinha do dente que já caiu.
  head.add(extrude(smileShape(0.17, 0.088), 0.016, 0.01, 10, 2), '#8c2340', { at: [0, -0.112, -0.302], turn: [-0.3, 0, 0] });
  head.add(box(0.05, 0.026, 0.02, 0.006), '#ffffff', { at: [-0.032, -0.134, -0.312], turn: [-0.3, 0, 0] }, 'gloss');
  head.add(box(0.034, 0.026, 0.02, 0.006), '#ffffff', { at: [0.046, -0.132, -0.311], turn: [-0.3, 0, 0] }, 'gloss');
  head.add(ball(0.035, 10), '#ff7d93', { at: [0, -0.182, -0.283], scale: [1, 0.45, 0.4] });
}

function hair(head: Node3, s: KidStyle) {
  const cap = (color: string, r = 0.352) => head.add(dome(r, 1.9), color, { turn: [0.82, 0, 0], at: [0, 0.012, 0.012] });
  if (s.style !== 'dino') cap(s.hair);
  if (s.style === 'puffs') {
    head.mirrored(side => {
      const c: [number, number, number] = [side * 0.27, 0.29, 0.07];
      head.add(ball(0.165), s.hair, { at: c });
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU;
        head.add(ball(0.075, 12), s.hair, { at: [c[0] + Math.cos(a) * 0.12, c[1] + Math.sin(a) * 0.12, c[2] + (i % 2 ? 0.075 : -0.055)] });
      }
      head.add(ring(0.085, 0.032), '#ff5d8f', { at: [side * 0.2, 0.215, 0.05], turn: [0.3, side * 1.1, 0] }, 'gloss');
    });
    for (let i = -2; i <= 2; i++) head.add(ball(0.06, 12), s.hair, { at: [i * 0.085, 0.245 - Math.abs(i) * 0.02, -0.25 + Math.abs(i) * 0.02] });
  } else if (s.style === 'cap') {
    head.add(dome(0.372, 1.42), '#ff5a4e', { turn: [0.3, 0, 0], at: [0, 0.035, 0.012] });
    head.add(ring(0.366, 0.018), '#e2443a', { turn: [Math.PI / 2 + 0.3, 0, 0], at: [0, 0.09, 0.028] });
    head.add(ball(0.03, 10), '#ffffff', { at: [0, 0.395, 0.12] });
    // Aba virada para trás, visível durante a corrida.
    head.add(dome(0.24, 1.3), '#ffffff', { at: [0, 0.0, 0.4], scale: [1, 0.22, 0.85], turn: [0.35, 0, 0] });
    head.add(tooth(0.05, 0.03), '#ffffff', { at: [0, 0.24, 0.345], scale: 0.2, turn: [-0.62, 0, 0] });
    head.add(ball(0.09, 12), s.hair, { at: [0.07, 0.165, -0.285], scale: [1.3, 0.55, 0.6], turn: [0.3, 0, -0.25] });
    head.add(ball(0.07, 12), s.hair, { at: [-0.09, 0.17, -0.28], scale: [1.2, 0.5, 0.6], turn: [0.3, 0, 0.3] });
  } else if (s.style === 'ponytail') {
    head.add(ring(0.075, 0.034), '#46c2f0', { at: [0, 0.2, 0.32], turn: [0.5, 0, 0] }, 'gloss');
    const tail = head.child('tail', [0, 0.21, 0.34]);
    tail.add(ball(0.12), s.hair, { at: [0, -0.01, 0.07] });
    tail.add(ball(0.13), s.hair, { at: [0, -0.12, 0.13], scale: [1, 1.1, 0.95] });
    tail.add(ball(0.12), s.hair, { at: [0, -0.26, 0.14], scale: [1, 1.2, 0.9] });
    tail.add(cone(0.105, 0.24), s.hair, { at: [0, -0.42, 0.12], turn: [Math.PI, 0, 0] });
    head.add(ball(0.14), s.hair, { at: [0.1, 0.22, -0.2], scale: [1.35, 0.6, 0.75], turn: [0.3, 0.3, -0.35] });
    head.add(ball(0.11), s.hair, { at: [-0.13, 0.215, -0.2], scale: [1.2, 0.6, 0.75], turn: [0.3, -0.3, 0.4] });
  } else {
    head.add(dome(0.385, 1.9), s.top, { turn: [0.86, 0, 0], at: [0, 0.015, 0.02] });
    head.mirrored(side => {
      head.add(ball(0.085), s.top, { at: [side * 0.17, 0.35, -0.1] });
      head.add(ball(0.058, 14), '#ffffff', { at: [side * 0.175, 0.375, -0.15] }, 'gloss');
      head.add(ball(0.032, 12), '#2b1b2e', { at: [side * 0.172, 0.385, -0.193] }, 'gloss');
    });
    for (let i = 0; i < 4; i++) {
      const a = 0.25 + i * 0.52;
      head.add(cone(0.085, 0.17, 4), '#ff9d3c', { at: [0, 0.02 + Math.cos(a) * 0.43, 0.02 + Math.sin(a) * 0.43], turn: [a, 0, 0], scale: [0.55, 1, 1] });
    }
  }
}

function shoe(node: Node3, color: string) {
  node.add(box(0.135, 0.1, 0.25, 0.05, 3), color, { at: [0, -0.2, -0.035] });
  node.add(box(0.15, 0.045, 0.275, 0.02), '#ffffff', { at: [0, -0.25, -0.035] });
  node.add(box(0.07, 0.03, 0.09, 0.012), '#ffffff', { at: [0, -0.15, -0.07], turn: [0.3, 0, 0] });
}

export function kid(id: string): Node3 {
  const s = KIDS[id];
  const root = new Node3('kid');
  const hips = root.child('hips', [0, 0.52, 0]);
  hips.add(ball(0.17), s.pants, { scale: [1.05, 0.75, 0.85] });

  const torso = hips.child('torso', [0, 0.05, 0]);
  torso.add(lathe([[0, -0.05], [0.17, -0.05], [0.195, 0.02], [0.19, 0.14], [0.165, 0.27], [0.12, 0.34], [0, 0.36]]), s.top, { scale: [1.05, 1, 0.82] });
  torso.add(ring(0.18, 0.028), s.trim, { at: [0, -0.03, 0], turn: [Math.PI / 2, 0, 0], scale: [1.05, 0.84, 1] });
  if (s.style === 'dino') {
    torso.add(ball(0.15), s.trim, { at: [0, 0.12, -0.075], scale: [0.95, 1.15, 0.65] });
    for (let i = 0; i < 3; i++) torso.add(cone(0.065, 0.13, 4), '#ff9d3c', { at: [0, 0.27 - i * 0.12, 0.17], turn: [Math.PI / 2, 0, 0], scale: [0.55, 1, 1] });
    const tail = torso.child('tail', [0, 0.01, 0.13]);
    tail.add(path([[0, 0, 0], [0, -0.05, 0.13], [0, -0.04, 0.27]], 0.085, 10), s.top);
    tail.add(ball(0.088, 14), s.top, { at: [0, 0, 0] });
    tail.add(cone(0.085, 0.24), s.top, { at: [0, 0.015, 0.37], turn: [Math.PI / 2 - 0.4, 0, 0] });
    for (let i = 0; i < 3; i++) tail.add(cone(0.045, 0.09, 4), '#ff9d3c', { at: [0, 0.07 + i * 0.01, 0.09 + i * 0.11], scale: [0.55, 1, 1] });
  } else {
    torso.add(box(0.27, 0.31, 0.15, 0.065, 3), s.pack, { at: [0, 0.15, 0.2] });
    torso.add(box(0.2, 0.13, 0.05, 0.025), '#ffffff', { at: [0, 0.08, 0.28] });
    torso.add(tooth(0.05, 0.03), s.pack, { at: [0, 0.085, 0.31], scale: 0.09 });
    torso.add(ring(0.045, 0.013, Math.PI), '#ffffff', { at: [0, 0.305, 0.2] });
    torso.mirrored(side => torso.add(path([[side * 0.11, 0.3, 0.12], [side * 0.12, 0.34, 0], [side * 0.125, 0.23, -0.14], [side * 0.13, 0.06, -0.13]], 0.02, 14, 8), '#ffffff'));
    torso.add(extrude(starShape(0.06, 0.028), 0.01, 0.008), '#ffffff', { at: [0, 0.14, -0.165] });
  }

  const head = torso.child('head', [0, 0.62, 0]);
  head.add(ball(0.335, 30), s.skin, { scale: [1, 0.95, 0.96] });
  head.add(tube(0.07, 0.08, 0.12), s.skin, { at: [0, -0.32, 0] });
  face(head, s);
  hair(head, s);

  root.mirrored(side => {
    const suffix = side === 1 ? 'R' : 'L';
    const arm = torso.child(`arm${suffix}`, [side * 0.2, 0.27, 0]);
    arm.add(ball(0.075, 14), s.top).add(pill(0.062, 0.1), s.top, { at: [0, -0.08, 0] });
    const forearm = arm.child(`forearm${suffix}`, [0, -0.17, 0]);
    forearm.add(ball(0.06, 12), s.top).add(pill(0.052, 0.07), s.top, { at: [0, -0.05, 0] });
    forearm.add(ring(0.05, 0.018), s.trim, { at: [0, -0.1, 0], turn: [Math.PI / 2, 0, 0] });
    forearm.add(ball(0.063, 14), s.skin, { at: [0, -0.155, 0] });
    forearm.add(ball(0.024, 8), s.skin, { at: [-side * 0.045, -0.15, -0.035] });

    const leg = hips.child(`leg${suffix}`, [side * 0.095, -0.03, 0]);
    leg.add(ball(0.09, 14), s.pants).add(pill(0.078, 0.1), s.pants, { at: [0, -0.1, 0] });
    const shin = leg.child(`shin${suffix}`, [0, -0.22, 0]);
    shin.add(ball(0.072, 12), s.pants).add(pill(0.062, 0.06), s.pants, { at: [0, -0.06, 0] });
    shin.add(ring(0.058, 0.02), s.style === 'dino' ? s.pants : '#ffffff', { at: [0, -0.12, 0], turn: [Math.PI / 2, 0, 0] });
    shoe(shin, s.shoes);
  });
  return root;
}

/** Dra. Estrela, mensageira da Fada do Dente: jaleco, asas, tiara e varinha. */
export function dentist(): Node3 {
  const skin = '#f0b48c', coat = '#ffffff', shade = '#dbeaf5', scrubs = '#1fb5a8', hairColor = '#7a4226', glove = '#8fdcf5', gold = '#ffc93c', pink = '#ff8fc0';
  const root = new Node3('dentist');
  const hips = root.child('hips', [0, 0.92, 0]);
  hips.add(ball(0.2), scrubs, { scale: [1, 0.7, 0.8] });

  const torso = hips.child('torso', [0, 0.05, 0]);
  torso.add(lathe([[0.36, -0.42], [0.33, -0.3], [0.235, -0.02], [0.21, 0.12], [0.235, 0.34], [0.19, 0.47], [0.09, 0.53], [0, 0.54]]), coat, { scale: [1.08, 1, 0.85] });
  // Barra de tule, como a saia de uma fada.
  for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; torso.add(ball(0.085, 10), i % 2 ? pink : '#ffd3e6', { at: [Math.cos(a) * 0.37, -0.43, Math.sin(a) * 0.29] }); }
  torso.add(ring(0.218, 0.028), pink, { at: [0, 0.08, 0], turn: [Math.PI / 2, 0, 0], scale: [1.08, 0.85, 1] });
  torso.add(extrude(polygon([[-0.1, 0.24], [0.1, 0.24], [0, 0]]), 0.02, 0.012), scrubs, { at: [0, 0.24, -0.18], turn: [0.12, 0, 0] });
  torso.mirrored(side => torso.add(box(0.07, 0.25, 0.022, 0.01), shade, { at: [side * 0.08, 0.36, -0.194], turn: [0.12, 0, side * -0.4] }));
  torso.add(tooth(0.04, 0.04), pink, { at: [0.12, 0.2, -0.2], scale: 0.1, turn: [0, -0.35, 0] });
  torso.mirrored(side => {
    const wing = torso.child(side === 1 ? 'wingR' : 'wingL', [side * 0.05, 0.28, 0.2]);
    wing.add(extrude(wingShape(), 0.015, 0.014, 8), '#c9f3ff', { scale: [side * 1.45, 1.45, 1] }, 'glow');
    wing.add(extrude(wingShape(), 0.035, 0.006, 8), '#ffb8da', { at: [side * 0.08, 0.03, 0], scale: [side * 0.98, 0.98, 1] }, 'glow');
  });

  const head = torso.child('head', [0, 0.77, 0]);
  head.add(ball(0.275, 28), skin, { scale: [0.97, 1.03, 0.95] });
  head.add(tube(0.08, 0.09, 0.14), skin, { at: [0, -0.27, 0] });
  head.add(dome(0.297, 1.9), hairColor, { turn: [0.86, 0, 0], at: [0, 0.02, 0.012], scale: [1, 1.03, 1] });
  head.add(ball(0.15), hairColor, { at: [0, 0.3, 0.13] });
  head.add(ring(0.1, 0.028), pink, { at: [0, 0.225, 0.1], turn: [Math.PI / 2 + 0.4, 0, 0] }, 'gloss');
  head.add(ball(0.13), hairColor, { at: [0.09, 0.205, -0.16], scale: [1.35, 0.5, 0.7], turn: [0.3, 0.2, -0.35] });
  head.add(ball(0.11), hairColor, { at: [-0.12, 0.2, -0.16], scale: [1.2, 0.5, 0.7], turn: [0.3, -0.2, 0.4] });
  // Tiara com um dentinho no lugar da joia.
  head.add(ring(0.262, 0.018), gold, { at: [0, 0.2, 0], turn: [Math.PI / 2 + 0.25, 0, 0] }, 'gloss');
  for (let i = -2; i <= 2; i++) head.add(cone(0.035, i ? 0.09 : 0.14, 8), gold, { at: [i * 0.085, 0.305 - Math.abs(i) * 0.012, -0.22 + Math.abs(i) * 0.022] }, 'gloss');
  head.add(tooth(0.06, 0.05), '#ffffff', { at: [0, 0.29, -0.265], scale: 0.12 }, 'gloss');
  head.mirrored(side => {
    head.add(ball(0.07, 16), '#ffffff', { at: [side * 0.1, 0.01, -0.228], scale: [0.95, 1.15, 0.42], turn: [0, -side * 0.32, 0] }, 'gloss');
    head.add(ball(0.046, 14), '#2f2140', { at: [side * 0.096, 0.004, -0.25], scale: [0.95, 1.2, 0.45], turn: [0, -side * 0.32, 0] }, 'gloss');
    head.add(ball(0.015, 8), '#ffffff', { at: [side * 0.096 + 0.016, 0.032, -0.272] }, 'glow');
    head.add(pill(0.011, 0.035, 6), '#2f2140', { at: [side * 0.168, 0.07, -0.212], turn: [0, 0, -side * 0.9] });
    head.add(pill(0.013, 0.07), hairColor, { at: [side * 0.105, 0.125, -0.255], turn: [0.2, 0, Math.PI / 2 - side * 0.16] });
    head.add(ball(0.048, 12), '#ff9d94', { at: [side * 0.165, -0.085, -0.195], scale: [1, 0.72, 0.42], turn: [0, -side * 0.7, 0] });
    head.add(ball(0.055, 12), skin, { at: [side * 0.262, -0.01, 0], scale: [0.6, 1, 0.8] });
    head.add(ball(0.022, 10), gold, { at: [side * 0.285, -0.08, 0] }, 'gloss');
  });
  head.add(ball(0.03, 12), skin, { at: [0, -0.05, -0.272] });
  head.add(extrude(smileShape(0.15, 0.075, 0.22), 0.016, 0.01, 10, 2), '#c2335c', { at: [0, -0.1, -0.248], turn: [-0.32, 0, 0] });
  head.add(extrude(smileShape(0.125, 0.032, 0.5), 0.016, 0.005, 10, 1), '#ffffff', { at: [0, -0.104, -0.259], turn: [-0.32, 0, 0] }, 'gloss');

  root.mirrored(side => {
    const suffix = side === 1 ? 'R' : 'L';
    const arm = torso.child(`arm${suffix}`, [side * 0.245, 0.41, 0]);
    arm.add(ball(0.09, 14), coat).add(pill(0.075, 0.17), coat, { at: [0, -0.13, 0] });
    const forearm = arm.child(`forearm${suffix}`, [0, -0.28, 0]);
    forearm.add(ball(0.074, 12), coat).add(pill(0.066, 0.12), coat, { at: [0, -0.08, 0] });
    forearm.add(ring(0.064, 0.02), pink, { at: [0, -0.17, 0], turn: [Math.PI / 2, 0, 0] });
    forearm.add(ball(0.078, 14), glove, { at: [0, -0.245, 0] }, 'gloss');
    forearm.add(ball(0.028, 8), glove, { at: [-side * 0.056, -0.24, -0.045] }, 'gloss');
    if (side === 1) {
      const wand = forearm.child('wand', [0, -0.25, -0.03]);
      wand.add(tube(0.02, 0.024, 0.55, 10), '#ffffff', { at: [0, 0, -0.24], turn: [Math.PI / 2, 0, 0] }, 'gloss');
      wand.add(extrude(starShape(0.17, 0.08), 0.05, 0.02), gold, { at: [0, 0, -0.62], turn: [Math.PI / 2, 0, 0] }, 'glow');
      wand.add(tooth(0.08, 0.05), '#ffffff', { at: [0, 0, -0.62], turn: [Math.PI / 2, 0, 0], scale: [0.13, 0.13, 0.75] }, 'gloss');
    }
    const leg = hips.child(`leg${suffix}`, [side * 0.1, -0.02, 0]);
    leg.add(pill(0.09, 0.28), scrubs, { at: [0, -0.18, 0] });
    const shin = leg.child(`shin${suffix}`, [0, -0.4, 0]);
    shin.add(ball(0.084, 12), scrubs).add(pill(0.075, 0.24), scrubs, { at: [0, -0.15, 0] });
    shin.add(box(0.15, 0.11, 0.28, 0.05, 3), '#ffffff', { at: [0, -0.42, -0.05] });
    shin.add(box(0.16, 0.045, 0.295, 0.02), pink, { at: [0, -0.475, -0.05] });
  });
  return root;
}

/** Monstro da Cárie: uma bola de açúcar grudenta, com dentes estragados e um pirulito-marreta. */
export function monster(): Node3 {
  const body = '#7d4bc4', dark = '#55308f', slime = '#9be04a', spot = '#3a2140', horn = '#ff9d3c';
  const root = new Node3('monster');
  const hips = root.child('hips', [0, 0.52, 0]);
  const torso = hips.child('torso', [0, 0.05, 0]);
  const C = 0.55, R: [number, number, number] = [0.62, 0.66, 0.56];
  /** Ponto na superfície do corpo; azimute 0 é a frente. */
  const on = (azimuth: number, height: number, out = 1): [number, number, number] => {
    const ringRadius = Math.sqrt(1 - height * height) * out;
    return [Math.sin(azimuth) * ringRadius * R[0], C + height * out * R[1], -Math.cos(azimuth) * ringRadius * R[2]];
  };
  torso.add(ball(1, 30), body, { at: [0, C, 0], scale: R });
  // Cobertura de caramelo escorrendo da cabeça.
  torso.add(dome(1.03, 1.0, 28), slime, { at: [0, C, 0], scale: R }, 'gloss');
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * TAU + 0.3, long = 0.1 + ((i * 5) % 4) * 0.05, [x, y, z] = on(a, 0.5, 1.0);
    torso.add(pill(0.075, long), slime, { at: [x, y - long * 0.4, z], turn: [Math.cos(a) * 0.35, 0, Math.sin(a) * 0.35] }, 'gloss');
  }
  // Buracos de cárie e doces grudados, visíveis também de costas.
  for (const [a, h, r] of [[1.35, -0.1, 0.1], [-1.5, 0.12, 0.085], [2.5, -0.25, 0.12], [-2.6, 0.05, 0.1], [3.3, -0.55, 0.07], [0.9, -0.62, 0.06]]) torso.add(ball(r, 12), spot, { at: on(a, h, 0.97) });
  const sweets = ['#ff5d8f', '#46c2f0', '#ffd34d', '#ff9d3c'];
  [[2.9, 0.62], [-2.3, 0.5], [2.1, 0.35], [-1.0, 0.72]].forEach(([a, h], i) => torso.add(ball(0.08, 12), sweets[i], { at: on(a, h, 1.06) }, 'gloss'));
  torso.mirrored(side => {
    torso.add(cone(0.13, 0.17, 14), '#fff3d6', { at: [side * 0.33, C + 0.7, 0], turn: [0, 0, -side * 0.4] });
    torso.add(cone(0.092, 0.2, 14), horn, { at: [side * 0.375, C + 0.8, 0], turn: [0, 0, -side * 0.45] });
  });
  for (let i = 0; i < 4; i++) { const a = 0.35 + i * 0.42; torso.add(cone(0.1, 0.2, 5), dark, { at: [0, C + Math.cos(a) * 0.72, Math.sin(a) * 0.62], turn: [a, 0, 0] }); }
  // Olhos de tamanhos diferentes, mais atrapalhado do que assustador.
  const eye = (x: number, y: number, r: number, z: number) => {
    torso.add(ball(r, 18), '#fffbe0', { at: [x, y, z], scale: [1, 1.05, 0.6] }, 'gloss');
    torso.add(ball(r * 0.48, 12), spot, { at: [x * 0.86, y - r * 0.08, z - r * 0.46], scale: [1, 1.1, 0.5] }, 'gloss');
    torso.add(ball(r * 0.16, 8), '#ffffff', { at: [x * 0.86 + r * 0.2, y + r * 0.2, z - r * 0.68] }, 'glow');
  };
  eye(-0.2, C + 0.24, 0.2, -0.46); eye(0.22, C + 0.2, 0.145, -0.47);
  torso.add(pill(0.04, 0.22), dark, { at: [-0.2, C + 0.46, -0.48], turn: [0.2, 0, Math.PI / 2 - 0.35] });
  torso.add(pill(0.036, 0.17), dark, { at: [0.22, C + 0.38, -0.51], turn: [0.2, 0, Math.PI / 2 + 0.4] });
  torso.add(extrude(smileShape(0.66, 0.34, 0.1), 0.1, 0.03, 12, 2), '#3d1030', { at: [0, C - 0.06, -0.485], turn: [-0.12, 0, 0] });
  torso.add(ball(0.13, 14), '#ff6f91', { at: [0.03, C - 0.33, -0.52], scale: [1.2, 0.5, 0.45] });
  [[-0.22, 0.12], [-0.09, 0.15], [0.06, 0.1], [0.21, 0.14]].forEach(([x, h], i) => torso.add(box(0.105, h, 0.06, 0.025), i === 2 ? '#a9803a' : '#f0dc8a', { at: [x, C - 0.1 - h / 2, -0.575], turn: [-0.12, 0, (i - 1.5) * 0.06] }, 'gloss'));
  torso.add(ball(0.022, 8), spot, { at: [-0.075, C - 0.2, -0.607] });

  root.mirrored(side => {
    const suffix = side === 1 ? 'R' : 'L';
    const arm = torso.child(`arm${suffix}`, [side * 0.58, C + 0.02, 0]);
    arm.add(ball(0.12, 14), body).add(pill(0.095, 0.17), body, { at: [0, -0.13, 0] });
    const forearm = arm.child(`forearm${suffix}`, [0, -0.28, 0]);
    forearm.add(ball(0.1, 12), body).add(pill(0.09, 0.1), body, { at: [0, -0.08, 0] });
    forearm.add(ball(0.125, 14), dark, { at: [0, -0.22, 0] });
    for (let i = -1; i <= 1; i++) forearm.add(cone(0.035, 0.1, 8), '#fff3d6', { at: [i * 0.07, -0.335, -0.03], turn: [Math.PI, 0, i * 0.2] });
    if (side === 1) {
      const club = forearm.child('club', [0, -0.22, -0.05]);
      club.add(tube(0.035, 0.035, 0.75, 10), '#ffffff', { at: [0, 0, -0.25], turn: [Math.PI / 2, 0, 0] });
      club.add(tube(0.33, 0.33, 0.14, 26), '#ff5d8f', { at: [0, 0, -0.85], turn: [0, 0, Math.PI / 2] }, 'gloss');
      const swirl: [number, number, number][] = [];
      for (let i = 0; i <= 20; i++) { const t = (i / 20) * TAU * 1.8, r = 0.03 + (i / 20) * 0.24; swirl.push([0, Math.sin(t) * r, Math.cos(t) * r]); }
      club.mirrored(face => club.add(path(swirl, 0.028, 40, 5), '#ffffff', { at: [face * 0.075, 0, -0.85] }, 'gloss'));
    }
    const leg = hips.child(`leg${suffix}`, [side * 0.24, -0.05, 0]);
    leg.add(pill(0.13, 0.1), body, { at: [0, -0.08, 0] });
    const shin = leg.child(`shin${suffix}`, [0, -0.2, 0]);
    shin.add(pill(0.11, 0.06), body, { at: [0, -0.05, 0] });
    shin.add(ball(0.17, 14), dark, { at: [0, -0.18, -0.06], scale: [0.95, 0.55, 1.3] });
    for (let i = -1; i <= 1; i++) shin.add(ball(0.045, 8), '#fff3d6', { at: [i * 0.085, -0.2, -0.26 + Math.abs(i) * 0.02] });
  });
  return root;
}
