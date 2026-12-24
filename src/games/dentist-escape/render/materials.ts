import * as THREE from 'three';

/** Curvatura do mundo: o horizonte cai e serpenteia, escondendo a pista que ainda vai aparecer. */
const bend = { value: new THREE.Vector2(0, 0.0011) };

export function setBend(x: number, y: number) { bend.value.set(x, y); }

function curved<M extends THREE.Material>(material: M): M {
  material.onBeforeCompile = shader => {
    shader.uniforms.uBend = bend;
    // Só a posição na tela muda: luz e sombra continuam calculadas no mundo reto.
    shader.vertexShader = `uniform vec2 uBend;\n${shader.vertexShader}`.replace('#include <project_vertex>', `#include <project_vertex>
      float bendDepth = max(0.0, -mvPosition.z - 6.0);
      mvPosition.xy += vec2(uBend.x, -uBend.y) * bendDepth * bendDepth;
      gl_Position = projectionMatrix * mvPosition;`);
  };
  material.customProgramCacheKey = () => 'curved';
  return material;
}

export type Finish = 'matte' | 'gloss' | 'glow';
export type Materials = Record<Finish, THREE.Material>;

/** Três materiais atendem a todos os modelos; as cores vêm dos vértices. */
export function createMaterials(): Materials {
  return {
    matte: curved(new THREE.MeshLambertMaterial({ vertexColors: true })),
    gloss: curved(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: '#5a5a66' })),
    glow: curved(new THREE.MeshBasicMaterial({ vertexColors: true })),
  };
}

export function createCurvedBasic(parameters: THREE.MeshBasicMaterialParameters) {
  return curved(new THREE.MeshBasicMaterial(parameters));
}
