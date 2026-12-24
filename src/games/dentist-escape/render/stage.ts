import * as THREE from 'three';
import { BIOME_LENGTH, BOARD_TIME, FLY_HEIGHT, ROLL_TIME, biomeAt, type BiomeId } from '../engine/config';
import type { CharacterId } from '../engine/progress';
import { isFlying } from '../engine/simulation';
import { obstacleStart } from '../engine/track';
import type { GameEvent, Obstacle, PickupKind, RunState } from '../engine/types';
import { createCurvedBasic, createMaterials, setBend } from './materials';
import { ModelLibrary, type ModelName, type ModelSource } from './models';
import { Particles } from './particles';
import { DentistRig, KidRig, type Motion } from './rig';

export type StageMode = 'menu' | 'run' | 'caught';

const CHUNK = 20;
const COIN_CAPACITY = 180;
const SKY: Record<BiomeId, { horizon: string; top: string }> = {
  clinic: { horizon: '#ffeaf2', top: '#ffb9d3' },
  city: { horizon: '#d9f4ff', top: '#4fb0f2' },
  candy: { horizon: '#ffe6f5', top: '#a98bff' },
};
const PIXEL_RATIOS = [2, 1.5, 1.1];

/** Câmera em órbita: azimute 0 fica atrás da criança, PI fica de frente. */
type Shot = { azimuth: number; radius: number; height: number; lookY: number; lookZ: number; width: number };
const SHOTS: Record<StageMode, Shot> = {
  menu: { azimuth: Math.PI - 0.12, radius: 4.3, height: 1.5, lookY: 1.02, lookZ: 0.5, width: 0.27 },
  run: { azimuth: 0, radius: 6.1, height: 4.0, lookY: 1.0, lookZ: -5.5, width: 0.33 },
  caught: { azimuth: Math.PI + 0.5, radius: 3.9, height: 1.7, lookY: 0.95, lookZ: 0.45, width: 0.3 },
};

const damp = (from: number, to: number, rate: number, dt: number) => from + (to - from) * (1 - Math.exp(-rate * dt));

function obstacleModel(o: Obstacle): ModelName {
  // Vagões da mesma faixa têm a mesma cor, para lerem como um trem só.
  const livery = o.lane === 0 ? 1 : 0;
  switch (o.kind) {
    case 'toothbrush': return `toothbrush-${o.variant % 2 ? 1 : 0}`;
    case 'chair': return `chair-${o.variant % 2 ? 1 : 0}`;
    case 'cabinet': return o.variant === 2 ? 'mascot' : 'cabinet';
    case 'train': return o.approach > 0 ? 'train-moving' : `train-${livery}`;
    case 'ramp': return `ramp-${livery}`;
    default: return o.kind;
  }
}

type Placed = { name: ModelName; object: THREE.Object3D; toppled: number };

export class Stage {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(60, 1, 0.1, 400);
  private materials = createMaterials();
  readonly models: ModelLibrary;
  private sun = new THREE.DirectionalLight('#fff0d8', 2.3);
  private sky: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  private fog = new THREE.Fog(SKY.clinic.horizon, 48, 122);
  private horizon = new THREE.Color();
  private top = new THREE.Color();
  private particles = new Particles();
  private coins: THREE.InstancedMesh | null = null;
  private coinScale = 1;
  private kid: KidRig | null = null;
  private dentist: DentistRig | null = null;
  private board: THREE.Object3D | null = null;
  private wings: THREE.Object3D | null = null;
  private shadows: THREE.Mesh[] = [];
  private chunks = new Map<number, Placed>();
  private gates = new Map<number, Placed>();
  private obstacles = new Map<number, Placed>();
  private pickups = new Map<number, Placed>();
  private shot: Shot = { ...SHOTS.menu };
  private focusY = 0;
  private focusX = 0;
  private lean = 0;
  private dentistX = 0.9;
  private dentistY = 0;
  private gap = 2;
  private shake = 0;
  private stumble = 0;
  private time = 0;
  private modeTime = 0;
  private mode: StageMode = 'menu';
  private previousDistance = 0;
  private quality = 0;
  private aspect = 1;
  private object = new THREE.Object3D();
  private reducedMotion: boolean;

  constructor(private canvas: HTMLCanvasElement, source: ModelSource) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.models = new ModelLibrary(this.materials, source);
    this.reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.sky = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { horizon: { value: this.horizon }, top: { value: this.top } },
      vertexShader: 'varying vec3 vDirection; void main() { vDirection = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 horizon; uniform vec3 top; varying vec3 vDirection;
        void main() { gl_FragColor = vec4(mix(horizon, top, smoothstep(0.0, 0.55, normalize(vDirection).y)), 1.0);
        #include <colorspace_fragment>
        }`,
    }));
    this.sky.renderOrder = -1;
    this.scene.fog = this.fog;
    this.scene.add(this.sky, new THREE.HemisphereLight('#ffffff', '#d9b8dc', 2.1), this.sun, this.sun.target, this.particles.mesh);
    this.sun.position.set(-7, 13, 7);
    this.sun.target.position.set(0, 0, -9);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.normalBias = 0.04;
    const shadow = this.sun.shadow.camera;
    shadow.left = -13; shadow.right = 13; shadow.top = 22; shadow.bottom = -16; shadow.near = 1; shadow.far = 50;
    this.setSky('clinic', 1);
    this.resize();
  }

  /** Chamado depois do carregamento essencial. */
  build(character: CharacterId) {
    const { geometry, scale, material } = this.models.geometry('coin');
    this.coinScale = scale;
    this.coins = new THREE.InstancedMesh(geometry, material, COIN_CAPACITY);
    this.coins.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.coins.frustumCulled = false;
    this.coins.count = 0;
    this.dentist = new DentistRig(this.models.take('dentist'));
    this.board = this.models.take('board');
    this.wings = this.models.take('wings');
    this.wings.scale.setScalar(1.35);
    this.castShadow(this.dentist.root);
    this.castShadow(this.board);
    const blob = new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2);
    const blobMaterial = createCurvedBasic({ color: '#3a2140', transparent: true, opacity: 0.22, depthWrite: false });
    this.shadows = [0, 1].map(() => new THREE.Mesh(blob, blobMaterial));
    this.scene.add(this.coins, this.dentist.root, ...this.shadows);
    this.setCharacter(character);
  }

  setCharacter(character: CharacterId) {
    if (this.kid) this.scene.remove(this.kid.root);
    this.kid = new KidRig(this.models.take(`kid-${character}`));
    this.castShadow(this.kid.root);
    this.scene.add(this.kid.root);
    if (this.board) { this.board.visible = false; this.board.position.set(0, 0.12, 0); this.kid.feet.add(this.board); }
    if (this.wings) { this.wings.visible = false; this.wings.position.set(0, 0.24, 0.32); this.kid.joint('torso')?.add(this.wings); }
  }

  setMode(mode: StageMode) {
    if (mode === 'caught') this.puffAhead();
    if (mode === 'menu') { this.clear(); this.gap = 2; this.dentistX = 0.95; this.previousDistance = 0; this.stumble = 0; }
    if (mode === 'run' && this.mode === 'caught') { this.clear(); this.gap = 3; this.previousDistance = 0; this.stumble = 0; this.shot = { ...SHOTS.run }; }
    this.mode = mode;
    this.modeTime = 0;
  }

  resize() {
    const width = this.canvas.clientWidth || 1, height = this.canvas.clientHeight || 1;
    this.aspect = width / height;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, PIXEL_RATIOS[this.quality]));
    this.renderer.setSize(width, height, false);
  }

  /** Reduz o custo por quadro: primeiro a resolução, depois as sombras. */
  degrade() {
    if (this.quality >= PIXEL_RATIOS.length - 1) return;
    this.quality++;
    if (this.quality === 2) this.sun.castShadow = false;
    this.resize();
  }

  handle(event: GameEvent, state: RunState) {
    const { x, y } = state.player;
    switch (event.type) {
      case 'coin': this.particles.emit(x, y + 0.9, -0.3, { count: 4, color: ['#ffd84d', '#fff6c2'], speed: 2.4, size: 0.07, duration: 0.35 }); break;
      case 'land': this.particles.emit(x, y + 0.05, 0.1, { count: 6, color: '#ffffff', speed: 1.8, size: 0.09, duration: 0.35, gravity: 1, up: 0.5 }); break;
      case 'jump': if (event.super) this.particles.emit(x, y + 0.1, 0, { count: 12, color: ['#ff7eb6', '#ffffff'], speed: 3, size: 0.1, duration: 0.5 }); break;
      case 'power': this.particles.emit(x, y + 0.8, 0, { count: 18, color: ['#8ff3ff', '#ffd84d', '#ff8fc0', '#ffffff'], speed: 4, size: 0.1, duration: 0.6, gravity: 3 }); break;
      case 'boardBreak': this.shake = 0.5; this.particles.emit(x, y + 0.4, -0.5, { count: 34, color: ['#ff5d8f', '#ffd34d', '#ffffff'], speed: 6, size: 0.15, duration: 0.8 }); break;
      case 'stumble':
        this.shake = 0.4;
        this.stumble = 0.55;
        this.particles.emit(x, y + 1.3, -0.3, { count: 12, color: ['#ffd84d', '#ff9d3c'], speed: 3.6, size: 0.1, duration: 0.5 });
        break;
      case 'caught': this.shake = 0.6; this.particles.emit(x, y + 1.1, -0.4, { count: 22, color: ['#ffffff', '#ffd84d'], speed: 5, size: 0.12, duration: 0.7 }); break;
    }
  }

  update(state: RunState, dt: number) {
    this.time += dt;
    this.modeTime += dt;
    this.stumble = Math.max(0, this.stumble - dt);
    const travel = state.distance - this.previousDistance;
    this.previousDistance = state.distance;
    this.placeWorld(state, dt);
    this.placeKid(state, dt);
    this.placeDentist(state, dt);
    this.placeCamera(state, dt);
    this.setSky(biomeAt(state.distance + 30), 1 - Math.exp(-1.6 * dt));
    this.particles.update(dt, travel);
    const sway = this.mode === 'run' ? Math.sin(state.distance / 130) * 0.0005 : 0;
    setBend(sway, this.mode === 'run' ? 0.0011 : 0.0004);
    this.renderer.render(this.scene, this.camera);
  }

  get drawCalls() { return this.renderer.info.render.calls; }
  get triangles() { return this.renderer.info.render.triangles; }

  private setSky(biome: BiomeId, blend: number) {
    this.horizon.lerp(new THREE.Color(SKY[biome].horizon), blend);
    this.top.lerp(new THREE.Color(SKY[biome].top), blend);
    this.fog.color.copy(this.horizon);
  }

  private castShadow(object: THREE.Object3D) { object.traverse(node => { node.castShadow = node instanceof THREE.Mesh; }); }

  private put(map: Map<number, Placed>, id: number, name: ModelName, prepare: (object: THREE.Object3D) => void): Placed {
    let placed = map.get(id);
    if (placed && placed.name !== name) { this.models.give(placed.name, placed.object); map.delete(id); placed = undefined; }
    if (!placed) {
      const object = this.models.take(name);
      if (!object.parent) { prepare(object); this.scene.add(object); }
      object.rotation.set(0, 0, 0);
      placed = { name, object, toppled: 0 };
      map.set(id, placed);
    }
    return placed;
  }

  private sweep(map: Map<number, Placed>, keep: (id: number) => boolean) {
    for (const [id, placed] of map) if (!keep(id)) { this.models.give(placed.name, placed.object); map.delete(id); }
  }

  private clear() { for (const map of [this.obstacles, this.pickups, this.gates]) this.sweep(map, () => false); }

  private receive = (object: THREE.Object3D) => object.traverse(node => { node.receiveShadow = node instanceof THREE.Mesh; });
  private castAndReceive = (object: THREE.Object3D) => { this.castShadow(object); this.receive(object); };

  private placeWorld(state: RunState, dt: number) {
    const { distance } = state;
    // De frente, a câmera enxerga o que ficou para trás.
    const facing = this.mode !== 'run' || this.shot.azimuth > 0.6;
    const first = Math.floor((distance - (facing ? 75 : 14)) / CHUNK), last = Math.floor((distance + 128) / CHUNK);
    for (let i = first; i <= last; i++) {
      const variant = (((i * 7 + (i >> 2)) % 3) + 3) % 3 as 0 | 1 | 2;
      let name: ModelName = `${biomeAt(i * CHUNK)}-${variant}`;
      if (!this.models.has(name)) { void this.models.load(name).catch(() => {}); name = `clinic-${variant}`; }
      this.put(this.chunks, i, name, this.receive).object.position.z = distance - i * CHUNK;
    }
    this.sweep(this.chunks, i => i >= first && i <= last);

    const boundary = Math.max(1, Math.floor((distance - 5) / BIOME_LENGTH) + 1);
    if (boundary * BIOME_LENGTH < distance + 128) this.put(this.gates, boundary, 'gate', this.castShadow).object.position.z = distance - boundary * BIOME_LENGTH;
    this.sweep(this.gates, i => i === boundary && i * BIOME_LENGTH > distance - 2.5);

    const seen = new Set<number>();
    for (const o of state.obstacles) {
      const z = distance - obstacleStart(o, distance);
      if (this.mode === 'caught' && z > -13 && z - o.length < 6) continue;
      seen.add(o.id);
      const placed = this.put(this.obstacles, o.id, obstacleModel(o), this.castAndReceive);
      placed.object.position.set(o.lane * 2, 0, z);
      if (o.passed && o.kind !== 'train' && o.kind !== 'ramp') {
        // Derrubado: voa para a frente girando.
        placed.toppled += dt;
        const t = placed.toppled;
        placed.object.position.set(o.lane * 2 + t * 2.4, Math.max(0, t * 5 - t * t * 9), z - t * state.speed * 1.25);
        placed.object.rotation.set(-t * 6, t * 3, 0);
      }
    }
    this.sweep(this.obstacles, id => seen.has(id));

    let coins = 0;
    const items = new Set<number>();
    for (const item of state.pickups) {
      const z = distance - item.d;
      if (z < -120 || (this.mode === 'caught' && z > -13)) continue;
      if (item.kind === 'coin') {
        if (!this.coins || coins >= COIN_CAPACITY) continue;
        this.object.position.set(item.x, item.y, z);
        this.object.rotation.set(0, this.time * 3.2 + item.d * 0.22, 0);
        this.object.scale.setScalar(this.coinScale * 1.12);
        this.object.updateMatrix();
        this.coins.setMatrixAt(coins++, this.object.matrix);
        continue;
      }
      items.add(item.id);
      const { object } = this.put(this.pickups, item.id, item.kind satisfies Exclude<PickupKind, 'coin'>, this.castShadow);
      object.position.set(item.x, item.y + 0.15 + Math.sin(this.time * 4) * 0.1, z);
      object.rotation.set(item.kind === 'board' ? 0.5 : 0, this.time * 2.2, 0);
      object.scale.setScalar(item.kind === 'wings' ? 1.2 : item.kind === 'board' ? 1 : 1.55);
    }
    this.sweep(this.pickups, id => items.has(id));
    if (this.coins) { this.coins.count = coins; this.coins.instanceMatrix.needsUpdate = true; }
  }

  private motion(state: RunState): Motion {
    if (this.mode === 'menu') return 'idle';
    if (this.mode === 'caught') return 'caught';
    if (isFlying(state)) return 'fly';
    if (state.player.roll > 0) return 'roll';
    if (this.stumble > 0) return 'stumble';
    if (!state.player.grounded) return 'jump';
    return state.powers.board > 0 ? 'board' : 'run';
  }

  private placeKid(state: RunState, dt: number) {
    const { kid } = this;
    if (!kid) return;
    const { player } = state;
    const motion = this.motion(state);
    kid.update(motion, dt, this.time, state.speed, 1 - player.roll / ROLL_TIME);
    const sideways = this.mode === 'run' ? player.lane * 2 - player.x : 0;
    this.lean = damp(this.lean, sideways, 14, dt);
    kid.root.position.set(player.x, this.mode === 'caught' ? damp(kid.root.position.y, 0, 9, dt) : player.y, 0);
    kid.root.rotation.set(0, -this.lean * 0.28, -this.lean * 0.13);
    const blinking = state.invulnerable > 0.35 && !isFlying(state) && this.mode === 'run' && Math.floor(this.time * 16) % 2 === 0;
    kid.root.visible = !blinking;

    if (this.board) {
      const active = state.powers.board > 0 && !isFlying(state) && this.mode === 'run';
      this.board.visible = active && (state.powers.board > 3 || Math.floor(this.time * 8) % 2 === 0 || state.powers.board > BOARD_TIME);
      this.board.position.y = 0.16 + Math.sin(this.time * 6) * 0.03;
      this.board.rotation.set(state.player.grounded ? 0 : 0.25, 0, -this.lean * 0.25);
      if (active && player.grounded && Math.random() < dt * 30) this.particles.emit(player.x, player.y + 0.1, 0.7, { count: 1, color: ['#8ff3ff'], speed: 1, size: 0.09, duration: 0.4, gravity: -1 });
    }
    if (this.wings) {
      this.wings.visible = motion === 'fly';
      const flap = Math.sin(this.time * 16) * 0.55;
      const left = this.wings.getObjectByName('wingL'), right = this.wings.getObjectByName('wingR');
      if (left && right) { left.rotation.y = flap; right.rotation.y = -flap; }
    }
    this.placeBlob(this.shadows[0], player.x, player.onRoof ? player.y : Math.min(player.y, 0), 0, 0.42, player.y > FLY_HEIGHT - 2 ? 0 : 1);
  }

  /** Sombra simples para quando as sombras reais foram desligadas. */
  private placeBlob(blob: THREE.Mesh | undefined, x: number, y: number, z: number, size: number, visible: number) {
    if (!blob) return;
    blob.visible = !this.sun.castShadow && visible > 0;
    blob.position.set(x, y + 0.04, z);
    blob.scale.set(size, 1, size);
  }

  private placeDentist(state: RunState, dt: number) {
    const { dentist } = this;
    if (!dentist) return;
    const { player } = state;
    const menu = this.mode === 'menu', caught = this.mode === 'caught';
    let gap = 13, side = player.x > 0.5 ? -0.95 : 0.95;
    if (menu) { gap = 1.5 + Math.sin(this.time * 0.9) * 0.18; side = 0.78; }
    else if (caught) { gap = 0.95; side = 0.62; }
    else if (state.chase > 0) gap = 1.9 + 0.35 * Math.sin(this.time * 2.3);
    else if (this.modeTime < 2.6 && state.time < 6) gap = 2.7;
    this.gap = damp(this.gap, gap, caught ? 5 : state.chase > 0 ? 5 : 1.7, dt);
    this.dentistX = damp(this.dentistX, player.x + side, caught ? 7 : 6, dt);
    this.dentistY = damp(this.dentistY, caught || menu || !player.onRoof ? 0 : player.y, 7, dt);
    dentist.root.visible = this.gap < 9 && !(isFlying(state) && !caught);
    dentist.root.position.set(this.dentistX, this.dentistY, this.gap);
    dentist.root.rotation.y = caught ? 0.35 : 0;
    dentist.update(menu || (caught && this.gap < 1.4) ? 'sneak' : 'run', dt, this.time, state.speed);
    this.placeBlob(this.shadows[1], this.dentistX, this.dentistY, this.gap, 0.55, dentist.root.visible ? 1 : 0);
  }

  private placeCamera(state: RunState, dt: number) {
    const { player } = state;
    const target = SHOTS[this.mode], shot = this.shot;
    const rate = this.mode === 'caught' ? 3.2 : 4;
    for (const key of Object.keys(target) as (keyof Shot)[]) shot[key] = damp(shot[key], target[key], rate, dt);
    const running = this.mode === 'run';
    const flying = isFlying(state) && running;
    // Pulos mexem pouco a câmera; tetos e voo a levam junto.
    const ground = flying || player.onRoof ? player.y : running ? player.y * 0.25 : 0;
    this.focusY = damp(this.focusY, ground, flying ? 4 : 7, dt);
    this.focusX = damp(this.focusX, player.x * (running ? 0.72 : 1), 11, dt);
    this.shake = Math.max(0, this.shake - dt);
    const tremor = this.reducedMotion ? 0 : this.shake * 0.22;
    const { x, y } = { x: this.focusX, y: this.focusY };
    this.camera.position.set(
      x + Math.sin(shot.azimuth) * shot.radius + Math.sin(this.time * 71) * tremor,
      y + shot.height + Math.sin(this.time * 83) * tremor,
      Math.cos(shot.azimuth) * shot.radius,
    );
    this.camera.lookAt(x, y + shot.lookY, shot.lookZ);
    // Garante a largura das três faixas em telas altas e estreitas.
    const vertical = Math.max(0.46, shot.width / this.aspect) * (running && !this.reducedMotion ? 1 + (state.speed - 11) * 0.007 : 1);
    this.camera.aspect = this.aspect;
    this.camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(vertical));
    this.camera.updateProjectionMatrix();
    this.sky.position.copy(this.camera.position);
  }

  /** Some com o que está na frente para o rosto aparecer na cena final. */
  private puffAhead() {
    for (const { object } of this.obstacles.values()) {
      if (object.position.z > -13 && object.position.z < 6) this.particles.emit(object.position.x, 1, Math.min(0, object.position.z) - 0.5, { count: 14, color: ['#ffffff', '#ffe3ee'], speed: 3.5, size: 0.24, duration: 0.6, gravity: 0 });
    }
  }

  dispose() {
    this.models.dispose();
    this.particles.dispose();
    this.coins?.dispose();
    this.sky.geometry.dispose();
    this.sky.material.dispose();
    this.shadows[0]?.geometry.dispose();
    (this.shadows[0]?.material as THREE.Material | undefined)?.dispose();
    Object.values(this.materials).forEach(material => material.dispose());
    this.sun.shadow.map?.dispose();
    this.renderer.dispose();
  }
}
