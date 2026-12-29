/** Three.js as it is, except for the renderer, which only counts what it is asked to draw. */
export async function withFakeRenderer(importOriginal) {
  const three = await importOriginal();
  class WebGLRenderer {
    static fails = false;
    static last = null;
    shadowMap = {};
    capabilities = { isWebGL2: true };
    toneMapping = 0;
    renders = 0;
    constructor() {
      if (WebGLRenderer.fails) throw new Error('no WebGL');
      WebGLRenderer.last = this;
    }
    setPixelRatio(ratio) {
      this.pixelRatio = ratio;
    }
    setSize() {}
    setRenderTarget(target) {
      this.target = target;
    }
    getRenderTarget() {
      return this.target;
    }
    clear() {}
    render(scene) {
      scene.updateMatrixWorld();
      this.renders++;
    }
  }
  return { ...three, ShaderChunk: { ...three.ShaderChunk }, WebGLRenderer };
}
