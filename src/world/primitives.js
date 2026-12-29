import * as THREE from 'three';

export function addMesh(g, geo, mat, x, y, z, cast = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = true;
  g.add(m);
  return m;
}
export function addPlane(g, w, h, mat, x, y, z, rx, ry, off = 0) {
  const p = new THREE.PlaneGeometry(w, h);
  const u = p.attributes.uv;
  for (let i = 0; i < u.count; i++) {
    u.setXY(i, (u.getX(i) * w) / (mat.big || 1.3) + off, (u.getY(i) * h) / (mat.big || 1.3));
  }
  const m = addMesh(g, p, mat, x, y, z, false);
  m.rotation.set(rx, ry, 0);
  return m;
}
export function addBox(r, x0, y0, z0, x1, y1, z1, mat, solid) {
  if (solid) {
    r.obstacles.push([x0, z0, x1, z1]);
  }
  return addMesh(
    r.g,
    new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0),
    mat,
    (x0 + x1) / 2,
    (y0 + y1) / 2,
    (z0 + z1) / 2,
  );
}
