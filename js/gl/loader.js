// The 3D library is loaded on demand so it never blocks first paint.
let cached;
export const loadGL = () => (cached ||= import('../../vendor/three-lite.js'));

export function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch { return false; }
}
