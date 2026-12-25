/**
 * Gera os modelos 3D do jogo em `public/games/cavity-escape/models`.
 * Uso: pnpm assets:cavity-escape
 *
 * Qualquer arquivo pode ser trocado por um modelo feito em outra ferramenta, desde que
 * mantenha o nome, a escala em metros e, nos personagens, os nomes dos nós articulados.
 */
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { KIDS, dentist, kid, monster } from './characters';
import type { Node3 } from './kit';
import * as props from './props';
import * as scenery from './scenery';

// O exportador usa FileReader, que só existe no navegador.
class FileReaderShim {
  result: ArrayBuffer | null = null;
  onloadend: (() => void) | null = null;
  readAsArrayBuffer(blob: Blob) { void blob.arrayBuffer().then(buffer => { this.result = buffer; this.onloadend?.(); }); }
}
Object.assign(globalThis, { FileReader: FileReaderShim });

const mint = { body: '#5fdcc0', stripe: '#22b397', cap: '#ff6b6b' };
const berry = { body: '#ff9ac0', stripe: '#e8588f', cap: '#5b7be8' };
const rotten = { body: '#8a5bd6', stripe: '#5c35a3', cap: '#4b2a63' };

const models: Record<string, () => Node3> = {
  ...Object.fromEntries(Object.keys(KIDS).map(id => [`kid-${id}`, () => kid(id)])),
  dentist,
  monster,
  'cane-0': () => props.cane('#ff4f6d', '#7ed957'),
  'cane-1': () => props.cane('#2fae72', '#ff8fc0'),
  chocolate: props.chocolate,
  hurdle: props.hurdle,
  'cake-0': () => props.cake('#f3c27a', '#ff8fc0'),
  'cake-1': () => props.cake('#8a4d2b', '#8fe3d0'),
  soda: props.soda,
  gumballs: props.gumballs,
  'train-0': () => props.train(mint, false),
  'train-1': () => props.train(berry, false),
  'train-moving': () => props.train(rotten, true),
  'ramp-0': () => props.ramp(mint),
  'ramp-1': () => props.ramp(berry),
  coin: props.coin,
  magnet: props.magnet,
  shoes: props.shoes,
  double: props.double,
  wings: props.wings,
  board: props.board,
  gate: scenery.gate,
  ...Object.fromEntries((['clinic', 'city', 'candy'] as const).flatMap(biome => [0, 1, 2].map(v => [`${biome}-${v}`, () => scenery[biome](v)]))),
};

const output = join(import.meta.dirname, '../../public/games/cavity-escape/models');

async function main() {
  mkdirSync(output, { recursive: true });
  for (const file of readdirSync(output)) if (file.endsWith('.glb')) rmSync(join(output, file));
  const exporter = new GLTFExporter();
  let total = 0;
  for (const [name, make] of Object.entries(models)) {
    const object = make().build();
    let triangles = 0;
    object.traverse(o => { if (o instanceof THREE.Mesh) triangles += o.geometry.index!.count / 3; });
    const data = Buffer.from(await exporter.parseAsync(object, { binary: true }) as ArrayBuffer);
    writeFileSync(join(output, `${name}.glb`), data);
    total += data.length;
    console.log(`${name.padEnd(14)} ${String(triangles).padStart(6)} triângulos ${(data.length / 1024).toFixed(0).padStart(5)} KB`);
  }
  console.log(`${Object.keys(models).length} modelos, ${(total / 1024 / 1024).toFixed(2)} MB`);
}

void main();
