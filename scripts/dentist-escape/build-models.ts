/**
 * Gera os modelos 3D do jogo em `public/games/dentist-escape/models`.
 * Uso: pnpm assets:dentist-escape
 *
 * Qualquer arquivo pode ser trocado por um modelo feito em outra ferramenta, desde que
 * mantenha o nome, a escala em metros e, nos personagens, os nomes dos nós articulados.
 */
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { KIDS, dentist, kid } from './characters';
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
const angry = { body: '#ff8a5c', stripe: '#e2553a', cap: '#c92f4a' };

const models: Record<string, () => Node3> = {
  ...Object.fromEntries(Object.keys(KIDS).map(id => [`kid-${id}`, () => kid(id)])),
  dentist,
  'toothbrush-0': () => props.toothbrush('#ff6f9a', '#ffd0df'),
  'toothbrush-1': () => props.toothbrush('#3aa7e8', '#bfe6ff'),
  floss: props.floss,
  hurdle: props.hurdle,
  'chair-0': () => props.chair('#2fc4b2', '#8ce8dc'),
  'chair-1': () => props.chair('#f0689a', '#ffb8d0'),
  cabinet: props.cabinet,
  mascot: props.mascot,
  'train-0': () => props.train(mint, false),
  'train-1': () => props.train(berry, false),
  'train-moving': () => props.train(angry, true),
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

const output = join(import.meta.dirname, '../../public/games/dentist-escape/models');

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
