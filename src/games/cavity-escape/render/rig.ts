import * as THREE from 'three';

/** Poses procedurais. Cada pose define alvos por articulação e o rig amortece a transição entre elas. */

type Rotation = readonly [number, number, number];
type Joint = 'torso' | 'head' | 'tail' | `${'leg' | 'shin' | 'arm' | 'forearm'}${'L' | 'R'}`;
type Pose = Partial<Record<Joint, Rotation>> & { lift?: number };
export type Motion = 'idle' | 'run' | 'jump' | 'roll' | 'fly' | 'board' | 'stumble' | 'caught' | 'cheer';

const { sin, cos, max, PI } = Math;

/** Coordenadas: rotação X positiva leva braços e pernas para a frente (-Z). */
function runPose(p: number, reach = 1): Pose {
  const swing = sin(p);
  return {
    lift: Math.abs(cos(p)) * 0.07,
    torso: [-0.2, swing * 0.16, 0],
    head: [0.14, -swing * 0.12, 0],
    legR: [swing * 0.95 * reach + 0.15, 0, 0], shinR: [-(0.2 + 1.35 * max(0, cos(p + 0.35))), 0, 0],
    legL: [-swing * 0.95 * reach + 0.15, 0, 0], shinL: [-(0.2 + 1.35 * max(0, -cos(p + 0.35))), 0, 0],
    armR: [-swing * 1.05, 0, 0.18], forearmR: [1.45, 0, 0],
    armL: [swing * 1.05, 0, -0.18], forearmL: [1.45, 0, 0],
    tail: [0.75 + sin(p * 2) * 0.22, swing * 0.35, 0],
  };
}

const POSES: Record<Motion, (phase: number, time: number) => Pose> = {
  run: p => runPose(p),
  idle: (_, t) => ({
    lift: sin(t * 3) * 0.008, torso: [0, sin(t * 0.9) * 0.08, 0], head: [sin(t * 1.7) * 0.04, sin(t * 0.8) * 0.5, sin(t * 1.3) * 0.05],
    armR: [0.25 + sin(t * 3) * 0.04, 0, 0.3], forearmR: [0.9, 0, 0], armL: [0.25 - sin(t * 3) * 0.04, 0, -0.3], forearmL: [0.9, 0, 0],
    legR: [0, 0, 0.05], legL: [0, 0, -0.05], shinR: [0, 0, 0], shinL: [0, 0, 0], tail: [0.1, sin(t * 2.4) * 0.3, 0],
  }),
  jump: (_, t) => ({
    lift: 0, torso: [-0.12, 0, 0], head: [0.2, 0, 0], legR: [1.35, 0, 0], shinR: [-1.3, 0, 0], legL: [-0.5, 0, 0], shinL: [-1.1, 0, 0],
    armR: [2.7, 0, 0.45], forearmR: [0.35, 0, 0], armL: [2.5, 0, -0.45], forearmL: [0.35, 0, 0], tail: [-0.5 + sin(t * 18) * 0.15, 0, 0],
  }),
  roll: () => ({
    lift: -0.05, torso: [-0.75, 0, 0], head: [-0.65, 0, 0], legR: [2.1, 0, 0], shinR: [-2.3, 0, 0], legL: [2.1, 0, 0], shinL: [-2.3, 0, 0],
    armR: [1.3, 0, 0], forearmR: [1.5, 0, 0], armL: [1.3, 0, 0], forearmL: [1.5, 0, 0], tail: [0.8, 0, 0],
  }),
  fly: (_, t) => ({
    lift: sin(t * 4) * 0.08, torso: [-0.25, 0, 0], head: [1.0, 0, 0], legR: [-0.15 + sin(t * 9) * 0.2, 0, 0.06], shinR: [-0.25, 0, 0], legL: [-0.15 - sin(t * 9) * 0.2, 0, -0.06], shinL: [-0.25, 0, 0],
    armR: [2.9, 0, 0.3], forearmR: [0.1, 0, 0], armL: [2.9, 0, -0.3], forearmL: [0.1, 0, 0], tail: [-0.6 + sin(t * 12) * 0.2, 0, 0],
  }),
  board: (_, t) => ({
    lift: -0.06 + sin(t * 5) * 0.015, torso: [-0.25, -0.35, 0], head: [0.1, -0.75, 0], legR: [0.55, 0, 0.32], shinR: [-0.85, 0, 0], legL: [0.55, 0, -0.32], shinL: [-0.85, 0, 0],
    armR: [0.1, 0, 1.25 + sin(t * 5) * 0.12], forearmR: [0.3, 0, 0], armL: [0.1, 0, -1.25 + sin(t * 5) * 0.12], forearmL: [0.3, 0, 0], tail: [0.5 + sin(t * 9) * 0.2, 0, 0],
  }),
  stumble: (p, t) => ({
    ...runPose(p), torso: [-0.75, 0, sin(t * 20) * 0.15], head: [0.6, 0, sin(t * 16) * 0.2],
    armR: [2.2 + sin(t * 22) * 0.9, 0, 0.7], forearmR: [0.3, 0, 0], armL: [2.2 - sin(t * 22) * 0.9, 0, -0.7], forearmL: [0.3, 0, 0],
  }),
  // Mãos nas bochechas, tremendo: ninguém tira esses dentes.
  caught: (_, t) => ({
    lift: -0.05, torso: [-0.1, sin(t * 26) * 0.03, 0], head: [0, sin(t * 26 + 1) * 0.05, 0], legR: [0.3, 0, -0.1], shinR: [-0.5, 0, 0], legL: [0.3, 0, 0.1], shinL: [-0.5, 0, 0],
    armR: [2.2, 0, 0.42], forearmR: [0.35, 0, -0.25], armL: [2.2, 0, -0.42], forearmL: [0.35, 0, 0.25], tail: [0.1, sin(t * 26) * 0.1, 0],
  }),
  // Salva: pulinhos com os braços para o alto.
  cheer: (_, t) => ({
    lift: Math.abs(sin(t * 7)) * 0.2, torso: [0, sin(t * 3.5) * 0.15, 0], head: [-0.08, 0, sin(t * 7) * 0.1], legR: [0.2, 0, 0.08], shinR: [-0.35, 0, 0], legL: [0.2, 0, -0.08], shinL: [-0.35, 0, 0],
    armR: [2.75, 0, 0.5 + sin(t * 14) * 0.2], forearmR: [0.15, 0, 0], armL: [2.75, 0, -0.5 + sin(t * 14) * 0.2], forearmL: [0.15, 0, 0], tail: [0.2, sin(t * 7) * 0.4, 0],
  }),
};

const MONSTER_POSES = {
  run: (p: number, t: number): Pose => ({
    ...runPose(p, 0.75), torso: [-0.16, sin(p) * 0.16, sin(p) * 0.1], head: undefined,
    armR: [2.1 + sin(t * 7) * 0.35, 0, 0.4], forearmR: [0.35, 0, 0], armL: [1.7 + sin(p) * 0.4, 0, -0.3], forearmL: [0.3, 0, 0],
  }),
  sneak: (_: number, t: number): Pose => ({
    lift: sin(t * 2.4) * 0.03, torso: [-0.12, sin(t * 1.2) * 0.1, sin(t * 2.4) * 0.07], legR: [0.15, 0, 0], shinR: [-0.2, 0, 0], legL: [-0.05, 0, 0], shinL: [-0.1, 0, 0],
    armR: [1.95 + sin(t * 2.4) * 0.15, 0, 0.35], forearmR: [0.6, 0, 0], armL: [1.2, 0, -0.35], forearmL: [1.0 + sin(t * 6) * 0.15, 0, 0],
  }),
  /** Levou um susto da varinha: braços para o alto. */
  scared: (p: number, t: number): Pose => ({
    ...runPose(p, 0.9), torso: [0.15, 0, sin(t * 24) * 0.1], armR: [2.9, 0, 0.6 + sin(t * 20) * 0.25], forearmR: [0.1, 0, 0], armL: [2.9, 0, -0.6 + sin(t * 20) * 0.25], forearmL: [0.1, 0, 0],
  }),
};

export type GuideMood = 'hover' | 'present' | 'cast';
const GUIDE_POSES: Record<GuideMood, (time: number) => Pose> = {
  hover: t => ({
    ...floating(t), torso: [0, sin(t * 1.1) * 0.1, 0], head: [0.05, sin(t * 0.9) * 0.2, sin(t * 1.4) * 0.07],
    armR: [1.1 + sin(t * 2.2) * 0.12, 0, 0.45], forearmR: [0.75, 0, 0], armL: [0.35, 0, -0.55 + sin(t * 2.2) * 0.08], forearmL: [0.5, 0, 0],
  }),
  present: t => ({
    ...floating(t), torso: [-0.22, 0, 0], head: [-0.1, 0, sin(t * 3) * 0.08],
    armR: [0.95 + sin(t * 5) * 0.15, 0, 0.3], forearmR: [0.3, 0, 0], armL: [0.9, 0, -0.45], forearmL: [0.4, 0, 0],
  }),
  cast: t => ({
    ...floating(t), torso: [-0.12, 0.25, 0], head: [0.05, 0.1, 0],
    armR: [1.75 + sin(t * 9) * 0.3, 0, 0.75], forearmR: [0.25, 0, 0], armL: [0.6, 0, -0.9], forearmL: [0.4, 0, 0],
  }),
};
function floating(t: number): Pose {
  return { lift: sin(t * 2.6) * 0.06, legR: [-0.15 + sin(t * 2.6) * 0.08, 0, 0], shinR: [-0.45, 0, 0], legL: [0.12 - sin(t * 2.6) * 0.08, 0, 0], shinL: [-0.3, 0, 0] };
}

class Rig {
  readonly root = new THREE.Group();
  private joints = new Map<string, THREE.Object3D>();
  private hipsHeight = 0;
  phase = 0;

  constructor(readonly model: THREE.Object3D) {
    model.traverse(node => { if (node.name && !(node instanceof THREE.Mesh)) this.joints.set(node.name, node); });
    this.hipsHeight = this.joint('hips')?.position.y ?? 0;
    this.root.add(model);
  }

  joint(name: string) { return this.joints.get(name); }

  protected apply(pose: Pose, dt: number, rate: number) {
    const blend = 1 - Math.exp(-rate * dt);
    for (const [name, joint] of this.joints) {
      const target = pose[name as Joint];
      if (!target) continue;
      joint.rotation.x += (target[0] - joint.rotation.x) * blend;
      joint.rotation.y += (target[1] - joint.rotation.y) * blend;
      joint.rotation.z += (target[2] - joint.rotation.z) * blend;
    }
    const hips = this.joint('hips');
    if (hips) hips.position.y += (this.hipsHeight + (pose.lift ?? 0) - hips.position.y) * blend;
  }
}

/** Altura do eixo em torno do qual a criança gira ao rolar. */
const SPIN_CENTER = 0.45;

export class KidRig extends Rig {
  private spin = new THREE.Group();
  readonly feet = new THREE.Group();

  constructor(model: THREE.Object3D) {
    super(model);
    this.spin.position.y = SPIN_CENTER;
    model.position.y = -SPIN_CENTER;
    this.spin.add(model);
    this.root.add(this.spin, this.feet);
  }

  update(motion: Motion, dt: number, time: number, speed: number, rollProgress: number) {
    this.phase += dt * (1.45 + speed * 0.055) * PI * 2;
    this.apply(POSES[motion](this.phase, time), dt, motion === 'run' ? 32 : 20);
    const blend = 1 - Math.exp(-12 * dt);
    if (motion === 'roll') {
      this.spin.rotation.x = -rollProgress * PI * 2;
      this.spin.position.y += (0.36 - this.spin.position.y) * blend * 2;
    } else {
      if (this.spin.rotation.x < -PI) this.spin.rotation.x += PI * 2;
      const pitch = motion === 'fly' ? -1.05 : 0;
      this.spin.rotation.x += (pitch - this.spin.rotation.x) * blend;
      this.spin.position.y += (SPIN_CENTER + (motion === 'board' ? 0.2 : 0) - this.spin.position.y) * blend;
    }
    this.spin.rotation.y += ((motion === 'board' ? 0.95 : 0) - this.spin.rotation.y) * blend;
  }
}

export class MonsterRig extends Rig {
  update(mode: keyof typeof MONSTER_POSES, dt: number, time: number, speed: number) {
    this.phase += dt * (1.3 + speed * 0.045) * PI * 2;
    this.apply(MONSTER_POSES[mode](this.phase, time), dt, 24);
  }
}

/** Dra. Estrela: sempre no ar, batendo asas. */
export class GuideRig extends Rig {
  update(mood: GuideMood, dt: number, time: number) {
    this.apply(GUIDE_POSES[mood](time), dt, 9);
    const flap = sin(time * 13) * 0.42;
    const left = this.joint('wingL'), right = this.joint('wingR');
    if (left && right) { left.rotation.y = flap; right.rotation.y = -flap; }
  }
}
