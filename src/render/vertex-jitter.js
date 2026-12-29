import * as THREE from 'three';

/**
 * Vertices snap to a coarse grid, and shake when the camera moves, as on the consoles of the
 * time. What is close to the eyes, such as the hands, is left alone: it has to move smoothly.
 */
const GRID = 'vec2(720.,520.)';

export function snapVertices() {
  THREE.ShaderChunk.project_vertex += `
#ifndef DEPTH_PACKING
if(gl_Position.w>.75){gl_Position.xy=floor(gl_Position.xy/gl_Position.w*${GRID}+.5)/${GRID}*gl_Position.w;}
#endif
`;
}
