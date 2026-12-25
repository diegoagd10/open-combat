import * as THREE from 'three';
import type { Box } from './geometry';

const UP = new THREE.Vector3(0, 1, 0);

function gridMaterial(): THREE.MeshLambertMaterial {
  const material = new THREE.MeshLambertMaterial({
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGridPosition;\nvarying vec3 vGridNormal;')
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vGridPosition = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
        vGridNormal = abs(normal);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGridPosition;\nvarying vec3 vGridNormal;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec2 gridUv = vGridNormal.y > 0.5 ? vGridPosition.xz
          : vGridNormal.x > 0.5 ? vGridPosition.zy : vGridPosition.xy;
        vec2 gridWidth = max(fwidth(gridUv), 1e-4);
        vec2 gridEdge = abs(fract(gridUv - 0.5) - 0.5) / gridWidth;
        float gridLine = 1.0 - min(min(gridEdge.x, gridEdge.y), 1.0);
        float gridFade = 1.0 - smoothstep(0.05, 0.35, max(gridWidth.x, gridWidth.y));
        diffuseColor.rgb *= 1.0 - 0.22 * gridLine * gridFade;`,
      );
  };
  return material;
}

function outline(matrices: readonly THREE.Matrix4[]): THREE.LineSegments {
  const unit = new THREE.EdgesGeometry(new THREE.BoxGeometry()).getAttribute('position');
  const positions = new Float32Array(matrices.length * unit.count * 3);
  const vertex = new THREE.Vector3();
  matrices.forEach((matrix, box) => {
    for (let i = 0; i < unit.count; i++) {
      vertex.fromBufferAttribute(unit, i).applyMatrix4(matrix);
      vertex.toArray(positions, (box * unit.count + i) * 3);
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  return new THREE.LineSegments(
    geometry,
    new THREE.LineBasicMaterial({ color: 0x222222, transparent: true, opacity: 0.45 }),
  );
}

export function buildGraybox(boxes: readonly Box[]): THREE.Group {
  const matrices = boxes.map((box) =>
    new THREE.Matrix4().compose(
      new THREE.Vector3(box.x, box.y, box.z),
      new THREE.Quaternion().setFromAxisAngle(UP, box.yaw),
      new THREE.Vector3(box.width, box.height, box.depth),
    ),
  );
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), gridMaterial(), boxes.length);
  const color = new THREE.Color();
  boxes.forEach(({ shade, color: tint }, i) => {
    mesh.setMatrixAt(i, matrices[i]);
    mesh.setColorAt(i, tint === undefined ? color.setRGB(shade, shade, shade, THREE.SRGBColorSpace) : color.set(tint));
  });
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return new THREE.Group().add(mesh, outline(matrices.filter((_, i) => boxes[i].outlined)));
}
