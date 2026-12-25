import * as THREE from 'three';
import { createCurvedBasic } from './materials';

const CAPACITY = 140;
type Particle = { life: number; duration: number; size: number; position: THREE.Vector3; velocity: THREE.Vector3; gravity: number };
export type Burst = { count: number; color: string | string[]; speed: number; size: number; duration: number; gravity?: number; up?: number; spread?: number };

/** Partículas em uma única chamada de desenho. A lista é circular: as mais antigas dão lugar às novas. */
export class Particles {
  readonly mesh: THREE.InstancedMesh;
  private items: Particle[] = [];
  private cursor = 0;
  private matrix = new THREE.Matrix4();
  private rotation = new THREE.Quaternion();
  private axis = new THREE.Vector3(0.5, 0.7, 0.5).normalize();
  private scale = new THREE.Vector3();
  private color = new THREE.Color();

  constructor() {
    this.mesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), createCurvedBasic({ color: '#ffffff' }), CAPACITY);
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < CAPACITY; i++) {
      this.items.push({ life: 0, duration: 1, size: 0, position: new THREE.Vector3(), velocity: new THREE.Vector3(), gravity: 0 });
      this.mesh.setColorAt(i, this.color);
      this.mesh.setMatrixAt(i, this.matrix.makeScale(0, 0, 0));
    }
  }

  emit(x: number, y: number, z: number, burst: Burst) {
    const { count, color, speed, size, duration, gravity = 6, up = 0.6, spread = 0.1 } = burst;
    for (let n = 0; n < count; n++) {
      const i = this.cursor;
      this.cursor = (this.cursor + 1) % CAPACITY;
      const p = this.items[i];
      const angle = Math.random() * Math.PI * 2, rise = Math.random() * 1.6 - 0.8 + up, force = speed * (0.5 + Math.random() * 0.7);
      p.position.set(x + (Math.random() - 0.5) * spread, y + (Math.random() - 0.5) * spread, z + (Math.random() - 0.5) * spread);
      p.velocity.set(Math.cos(angle) * force, rise * force, Math.sin(angle) * force);
      p.duration = p.life = duration * (0.7 + Math.random() * 0.5);
      p.size = size * (0.6 + Math.random() * 0.8);
      p.gravity = gravity;
      this.mesh.setColorAt(i, this.color.set(Array.isArray(color) ? color[n % color.length] : color));
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  /** `travel` é quanto o mundo andou no quadro. */
  update(dt: number, travel: number) {
    this.items.forEach((p, i) => {
      if (p.life <= 0) return;
      p.life -= dt;
      p.velocity.y -= p.gravity * dt;
      p.position.addScaledVector(p.velocity, dt);
      p.position.z += travel;
      const size = p.life > 0 ? p.size * Math.min(1, (p.life / p.duration) * 1.6) : 0;
      this.rotation.setFromAxisAngle(this.axis, p.life * 9 + i);
      this.mesh.setMatrixAt(i, this.matrix.compose(p.position, this.rotation, this.scale.setScalar(size)));
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  dispose() { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.mesh.dispose(); }
}
