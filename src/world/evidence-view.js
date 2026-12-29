/** Shows the evidence where it lies, or in front of the eyes while it is being read. */
import { PI } from '../core/random.js';
import { game, player, view } from '../core/state.js';
import { HIDING_PLACES } from '../domain/hiding-places.js';
import { isEvidenceVisible } from '../game/evidence-search.js';
import { evidenceBook } from '../game/progress.js';
import { placeOf } from '../game/search.js';
import { camera, vec } from '../render/renderer.js';
import { evidenceProps } from './evidence-props.js';

const setOnTop = (model, isOnTop) =>
  model.children.forEach((mesh) => {
    mesh.renderOrder = isOnTop ? 9 : 0;
    [mesh.material].flat().forEach((material) => (material.depthTest = !isOnTop));
  });

/** What fits in a drain. */
const DRAIN_SCALE = 0.75;

export function animateEvidence() {
  evidenceProps.forEach((model, index) => {
    const isOpen = game.openEvidence === index;
    const isLying = !isOpen && isEvidenceVisible(index) && evidenceBook.layout[index].room === player.room;
    model.visible = isOpen || isLying;
    if (model.visible) setOnTop(model, isOpen);
    if (isOpen) holdInFront(model);
    if (isLying) layDown(model, index);
  });
}

function holdInFront(model) {
  const distance = innerWidth < innerHeight ? 0.85 : 0.6;
  model.scale.setScalar(1);
  model.position.copy(vec(0, 0.075, -distance).applyEuler(camera.rotation)).add(camera.position);
  model.rotation.set(0.12, player.yaw + Math.sin(view.clock * 1.1) * 0.75, 0);
}

function layDown(model, index) {
  const { at, stands, turn = 0, kind } = HIDING_PLACES[placeOf(index)];
  model.position.set(at[0], at[1], at[2]);
  // Leaning back a little, or flat.
  if (stands) model.rotation.set(0, turn, 0);
  else model.rotation.set(-PI / 2, 0, index * 1.3);
  model.scale.setScalar(kind === 'drain' ? DRAIN_SCALE : 1);
}
