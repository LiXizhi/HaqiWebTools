import assert from 'node:assert/strict';
import { after } from 'node:test';

// Story construction caches glyph outlines even in non-rendering motion and
// timeline tests. Keep their data and validate the transforms without a canvas.
export function provideHanziPaths() {
  if (typeof globalThis.document === 'undefined') {
    globalThis.document = {
      createElement(tag) {
        assert.equal(tag, 'canvas');
        const gradient = { addColorStop() {} };
        const context = new Proxy({
          createLinearGradient: () => gradient,
          createRadialGradient: () => gradient,
          getImageData: () => ({ data: new Uint8ClampedArray() }),
        }, { get: (target, key) => target[key] ?? (() => {}) });
        return { getContext: type => type === '2d' ? context : null };
      },
    };
    after(() => { delete globalThis.document; });
  }
  if (typeof globalThis.DOMMatrix === 'undefined') {
    globalThis.DOMMatrix = class {
      constructor(values) {
        assert.ok(values.length === 6 || values.length === 16);
        assert.ok(values.every(Number.isFinite));
        this.values = values;
      }
    };
    after(() => { delete globalThis.DOMMatrix; });
  }
  if (typeof globalThis.Path2D === 'undefined') {
    globalThis.Path2D = class {
      constructor(d = '') {
        assert.equal(typeof d, 'string');
        assert.doesNotMatch(d, /NaN|Infinity|undefined/);
        this.d = d;
        this.parts = [];
      }
      addPath(path, transform) {
        assert.ok(path instanceof Path2D);
        this.parts.push({ path, transform });
      }
    };
    after(() => { delete globalThis.Path2D; });
  }
}
