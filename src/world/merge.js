/** Many small parts that never move on their own are drawn together, one call for each material. */
import * as THREE from 'three';

const ATTRIBUTES = { position: 3, normal: 3, uv: 2 };

function join(meshes) {
  const parts = meshes.map(({ geometry, matrix }) => {
    const copy = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    return copy.applyMatrix4(matrix);
  });
  const joined = new THREE.BufferGeometry();
  for (const [name, size] of Object.entries(ATTRIBUTES)) {
    const total = parts.reduce((sum, part) => sum + part.attributes[name].array.length, 0);
    const values = new Float32Array(total);
    let offset = 0;
    for (const part of parts) {
      values.set(part.attributes[name].array, offset);
      offset += part.attributes[name].array.length;
    }
    joined.setAttribute(name, new THREE.BufferAttribute(values, size));
  }
  return joined;
}

/** Only plain meshes directly in the group are merged: whatever has children stays as it is. */
export function mergeParts(group) {
  const kinds = new Map();
  for (const child of group.children) {
    if (!child.isMesh || child.children.length || Array.isArray(child.material)) continue;
    const key = `${child.material.uuid}${child.castShadow}`;
    if (!kinds.has(key)) kinds.set(key, []);
    kinds.get(key).push(child);
  }
  for (const meshes of kinds.values()) {
    if (meshes.length < 2) continue;
    meshes.forEach((mesh) => mesh.updateMatrix());
    const merged = new THREE.Mesh(join(meshes), meshes[0].material);
    merged.castShadow = meshes[0].castShadow;
    merged.receiveShadow = true;
    group.remove(...meshes);
    group.add(merged);
  }
  return group;
}
