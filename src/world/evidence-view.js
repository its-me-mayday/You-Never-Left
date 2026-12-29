/** Shows the evidence where it lies, or in front of the eyes while it is being read. */
import { PI } from '../core/random.js';
import { game, player, view } from '../core/state.js';
import { EVIDENCE } from '../domain/evidence.js';
import { evidenceAt, isEvidenceVisible } from '../game/evidence-search.js';
import { camera, vec } from '../render/renderer.js';
import { evidenceProps } from './evidence-props.js';

const setOnTop = (model, isOnTop) =>
  model.children.forEach((mesh) => {
    mesh.renderOrder = isOnTop ? 9 : 0;
    [mesh.material].flat().forEach((material) => (material.depthTest = !isOnTop));
  });

export function animateEvidence() {
  evidenceProps.forEach(({ model, glint }, index) => {
    const isOpen = game.openEvidence === index;
    const isLying = !isOpen && isEvidenceVisible(index) && EVIDENCE[index].room === player.room;
    model.visible = isOpen || isLying;
    glint.visible = isLying;
    if (model.visible) setOnTop(model, isOpen);
    if (isOpen) holdInFront(model);
    if (isLying) layDown(model, glint, index);
  });
}

function holdInFront(model) {
  const distance = innerWidth < innerHeight ? 0.85 : 0.6;
  model.position.copy(vec(0, 0.075, -distance).applyEuler(camera.rotation)).add(camera.position);
  model.rotation.set(0.12, player.yaw + Math.sin(view.clock * 1.1) * 0.75, 0);
}

function layDown(model, glint, index) {
  const [x, y, z] = evidenceAt(index);
  model.position.set(x, y + 0.012, z);
  model.rotation.set(-PI / 2, 0, index * 1.3);
  glint.position.set(x, y + 0.12, z);
  glint.quaternion.copy(camera.quaternion);
  glint.scale.setScalar(0.35 + 0.65 * Math.max(0, Math.sin(view.clock * 2.4 + index)) ** 6);
}
