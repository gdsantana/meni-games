/** Ferramentas de modelagem: peças coloridas por vértice, unidas em uma malha por material. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type Finish = 'matte' | 'gloss' | 'glow';
type Vec = [number, number, number];
export type Place = { at?: Vec; turn?: Vec; scale?: number | Vec };
type Part = { geometry: THREE.BufferGeometry; finish: Finish };

const materials: Record<Finish, THREE.MeshStandardMaterial> = {
  matte: new THREE.MeshStandardMaterial({ name: 'matte', vertexColors: true, roughness: 0.9 }),
  gloss: new THREE.MeshStandardMaterial({ name: 'gloss', vertexColors: true, roughness: 0.35 }),
  glow: new THREE.MeshStandardMaterial({ name: 'glow', vertexColors: true, roughness: 1 }),
};

/** Espelhar inverte a ordem dos vértices; desfaz para as faces continuarem para fora. */
function flip(geometry: THREE.BufferGeometry) {
  const index = geometry.index!;
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i);
    index.setX(i, index.getX(i + 2));
    index.setX(i + 2, a);
  }
}

/** Guarda posições em 16 bits e normais em 8 (metade do arquivo); devolve a escala que as restaura. */
function quantize(geometry: THREE.BufferGeometry): number {
  const position = Array.from(geometry.attributes.position.array), normal = Array.from(geometry.attributes.normal.array);
  const size = position.reduce((max, value) => Math.max(max, Math.abs(value)), 0);
  geometry.setAttribute('position', new THREE.BufferAttribute(Int16Array.from(position, v => Math.round((v / size) * 32767)), 3, true));
  geometry.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(normal, v => Math.round(v * 127)), 3, true));
  return size;
}

/** Um nó do modelo: acumula peças e pode ter filhos articulados. */
export class Node3 {
  private parts: Part[] = [];
  private children: Node3[] = [];
  constructor(readonly name: string, readonly position: Vec = [0, 0, 0]) {}

  child(name: string, position: Vec): Node3 {
    const node = new Node3(name, position);
    this.children.push(node);
    return node;
  }

  add(geometry: THREE.BufferGeometry, color: string, place: Place = {}, finish: Finish = 'matte'): this {
    const scale = place.scale ?? 1;
    const matrix = new THREE.Matrix4().compose(
      new THREE.Vector3(...(place.at ?? [0, 0, 0])),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...(place.turn ?? [0, 0, 0]))),
      typeof scale === 'number' ? new THREE.Vector3(scale, scale, scale) : new THREE.Vector3(...scale),
    );
    let g = geometry.clone().applyMatrix4(matrix);
    for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
    if (!g.index) g = mergeVertices(g, 1e-4);
    if (matrix.determinant() < 0) flip(g);
    const { r, g: green, b } = new THREE.Color(color);
    const count = g.attributes.position.count;
    const colors = new Uint8Array(count * 4);
    for (let i = 0; i < count; i++) colors.set([r, green, b, 1].map(c => Math.round(c * 255)), i * 4);
    g.setAttribute('color', new THREE.BufferAttribute(colors, 4, true));
    this.parts.push({ geometry: g, finish });
    return this;
  }

  /** Repete as peças espelhadas em X. */
  mirrored(build: (side: 1 | -1) => void): this {
    build(1);
    build(-1);
    return this;
  }

  build(): THREE.Object3D {
    const group = new THREE.Group();
    group.name = this.name;
    group.position.set(...this.position);
    for (const finish of Object.keys(materials) as Finish[]) {
      const parts = this.parts.filter(p => p.finish === finish).map(p => p.geometry);
      if (!parts.length) continue;
      const geometry = mergeGeometries(parts);
      const mesh = new THREE.Mesh(geometry, materials[finish]);
      mesh.scale.setScalar(quantize(geometry));
      mesh.name = `${this.name}_${finish}`;
      group.add(mesh);
    }
    this.children.forEach(child => group.add(child.build()));
    return group;
  }
}

export const box = (w: number, h: number, d: number, radius = 0.04, segments = 1) =>
  radius > 0 ? new RoundedBoxGeometry(w, h, d, segments, Math.min(radius, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d);
export const ball = (r: number, detail = 14) => new THREE.SphereGeometry(r, detail, Math.round(detail * 0.7));
/** Calota esférica com o polo em +Y; `reach` em radianos a partir do polo. */
export const dome = (r: number, reach: number, detail = 24) => new THREE.SphereGeometry(r, detail, Math.round(detail * 0.6), 0, Math.PI * 2, 0, reach);
export const tube = (top: number, bottom: number, h: number, sides = 14) => new THREE.CylinderGeometry(top, bottom, h, sides);
export const cone = (r: number, h: number, sides = 14) => new THREE.ConeGeometry(r, h, sides);
export const pill = (r: number, length: number, sides = 10) => new THREE.CapsuleGeometry(r, length, 3, sides);
export const ring = (r: number, thickness: number, arc = Math.PI * 2, sides = 20) => new THREE.TorusGeometry(r, thickness, 8, sides, arc);
export const lathe = (points: [number, number][], sides = 24) => new THREE.LatheGeometry(points.map(p => new THREE.Vector2(...p)), sides);
export const path = (points: Vec[], r: number, steps = 18, sides = 8) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), steps, r, sides);

/** Extrusão centrada em Z com borda arredondada. */
export function extrude(shape: THREE.Shape, depth: number, bevel = 0.02, curve = 5, bevelSegments = 1) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments, curveSegments: curve });
  return g.translate(0, 0, -depth / 2);
}

/** Silhueta de dente, com cerca de 1 unidade de altura e centro na origem. */
export function toothShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, 0.4);
  s.bezierCurveTo(0.16, 0.52, 0.42, 0.52, 0.42, 0.2);
  s.bezierCurveTo(0.42, 0, 0.32, -0.08, 0.3, -0.3);
  s.bezierCurveTo(0.28, -0.52, 0.12, -0.52, 0.11, -0.3);
  s.bezierCurveTo(0.1, -0.12, -0.1, -0.12, -0.11, -0.3);
  s.bezierCurveTo(-0.12, -0.52, -0.28, -0.52, -0.3, -0.3);
  s.bezierCurveTo(-0.32, -0.08, -0.42, 0, -0.42, 0.2);
  s.bezierCurveTo(-0.42, 0.52, -0.16, 0.52, 0, 0.4);
  return s;
}
/** Dente estofado: soldar os vértices dá às normais uma transição suave entre frente e lateral. */
export function tooth(depth = 0.2, bevel = 0.08, detail: 'icon' | 'hero' = 'icon') {
  const hero = detail === 'hero';
  const g = extrude(toothShape(), depth, bevel, hero ? 10 : 4, hero ? 5 : 1);
  if (!hero) return g;
  g.deleteAttribute('normal').deleteAttribute('uv');
  const welded = mergeVertices(g, 1e-4);
  welded.computeVertexNormals();
  return welded;
}

export function starShape(outer: number, inner: number, points = 5): THREE.Shape {
  const s = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 ? inner : outer, a = (i / points) * Math.PI + Math.PI / 2;
    if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  return s;
}

/** Boca sorridente: borda de cima levemente curva e queixo arredondado. */
export function smileShape(width: number, height: number, curve = 0.15): THREE.Shape {
  const s = new THREE.Shape(), w = width / 2;
  s.moveTo(-w, 0);
  s.quadraticCurveTo(0, -height * curve * 2, w, 0);
  s.bezierCurveTo(w * 0.95, -height * 0.75, w * 0.5, -height, 0, -height);
  s.bezierCurveTo(-w * 0.5, -height, -w * 0.95, -height * 0.75, -w, 0);
  return s;
}

export function polygon(points: [number, number][]): THREE.Shape {
  return new THREE.Shape(points.map(p => new THREE.Vector2(...p)));
}

/** Gerador simples e estável para variar a decoração sem mudar entre builds. */
export function dice(seed: number) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}
export const TAU = Math.PI * 2;
