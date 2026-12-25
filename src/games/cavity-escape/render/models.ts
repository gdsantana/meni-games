import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { BiomeId } from '../engine/config';
import type { CharacterId } from '../engine/progress';
import type { Finish, Materials } from './materials';

type Variant = 0 | 1 | 2;
export type ModelName =
  | `kid-${CharacterId}` | 'dentist' | 'monster' | `${BiomeId}-${Variant}` | 'gate'
  | 'cane-0' | 'cane-1' | 'chocolate' | 'hurdle' | 'cake-0' | 'cake-1' | 'soda' | 'gumballs'
  | 'train-0' | 'train-1' | 'train-moving' | 'ramp-0' | 'ramp-1'
  | 'coin' | 'magnet' | 'shoes' | 'double' | 'wings' | 'board';

const biome = (id: BiomeId): ModelName[] => [`${id}-0`, `${id}-1`, `${id}-2`];
/** O necessário para começar; os outros cenários chegam em segundo plano. */
const ESSENTIAL: ModelName[] = [
  'dentist', 'monster', ...biome('candy'), 'gate', 'cane-0', 'cane-1', 'chocolate', 'hurdle', 'cake-0', 'cake-1', 'soda', 'gumballs',
  'train-0', 'train-1', 'train-moving', 'ramp-0', 'ramp-1', 'coin', 'magnet', 'shoes', 'double', 'wings', 'board',
];
const LATER: ModelName[] = [...biome('city'), ...biome('clinic')];

/** Substitua para servir os modelos de outro lugar, como um pacote de arquivo único. */
export type ModelSource = (name: ModelName) => string;
export const defaultModelSource: ModelSource = name => `/games/cavity-escape/models/${name}.glb`;

export class ModelLibrary {
  private loader = new GLTFLoader();
  private models = new Map<ModelName, THREE.Object3D>();
  private pending = new Map<ModelName, Promise<void>>();
  private idle = new Map<ModelName, THREE.Object3D[]>();

  constructor(private materials: Materials, private source: ModelSource) {}

  async loadEssential(character: CharacterId, onProgress: (ratio: number) => void) {
    const names: ModelName[] = [`kid-${character}`, ...ESSENTIAL];
    let done = 0;
    await Promise.all(names.map(name => this.load(name).then(() => onProgress(++done / names.length))));
  }

  loadRest() {
    // Uma falha aqui não interrompe o jogo: o cenário atual segue em uso e haverá nova tentativa.
    for (const name of LATER) this.load(name).catch(() => {});
  }

  load(name: ModelName): Promise<void> {
    let request = this.pending.get(name);
    if (!request) {
      request = this.loader.loadAsync(this.source(name)).then(gltf => {
        gltf.scene.traverse(node => {
          if (!(node instanceof THREE.Mesh)) return;
          const imported = node.material as THREE.Material;
          node.material = this.materials[imported.name as Finish] ?? this.materials.matte;
          imported.dispose();
        });
        this.models.set(name, gltf.scene);
      }).catch(error => { this.pending.delete(name); throw error; });
      this.pending.set(name, request);
    }
    return request;
  }

  has(name: ModelName) { return this.models.has(name); }

  /** Cópia do modelo; geometria e material são compartilhados. */
  take(name: ModelName): THREE.Object3D {
    const reused = this.idle.get(name)?.pop();
    if (reused) { reused.visible = true; return reused; }
    const model = this.models.get(name);
    if (!model) throw new Error(`Modelo não carregado: ${name}`);
    return model.clone();
  }

  give(name: ModelName, object: THREE.Object3D) {
    object.visible = false;
    const list = this.idle.get(name);
    if (list) list.push(object); else this.idle.set(name, [object]);
  }

  geometry(name: ModelName): { geometry: THREE.BufferGeometry; scale: number; material: THREE.Material } {
    let mesh: THREE.Mesh | undefined;
    this.models.get(name)?.traverse(node => { if (!mesh && node instanceof THREE.Mesh) mesh = node; });
    if (!mesh) throw new Error(`Modelo sem malha: ${name}`);
    return { geometry: mesh.geometry, scale: mesh.scale.x, material: mesh.material as THREE.Material };
  }

  dispose() {
    this.models.forEach(model => model.traverse(node => { if (node instanceof THREE.Mesh) node.geometry.dispose(); }));
    this.models.clear();
    this.idle.clear();
  }
}
