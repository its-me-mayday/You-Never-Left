import { hypot } from './math.js';

export const EYE_HEIGHT = 1.62;

/** Cosine between where the viewer looks and the direction of the target. */
export function gazeAlignment(viewer, x, y, z) {
  const dx = x - viewer.x;
  const dy = y - (viewer.y + EYE_HEIGHT);
  const dz = z - viewer.z;
  const distance = hypot(dx, dy, dz) || 1;
  const cosPitch = Math.cos(viewer.pitch);
  return (
    (-Math.sin(viewer.yaw) * cosPitch * dx +
      Math.sin(viewer.pitch) * dy -
      Math.cos(viewer.yaw) * cosPitch * dz) /
    distance
  );
}

export const isLookingAt = (viewer, x, y, z, tolerance = 0.9) => gazeAlignment(viewer, x, y, z) > tolerance;
