import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {Resvg} from '@resvg/resvg-js';

const assets = new URL('../dcc-brand-lockup/assets/', import.meta.url);
const read = path => readFileSync(new URL(path, assets));
const {sha256} = JSON.parse(read('studio.json'));

// Exercise a detached bundle with font discovery disabled. Raster coverage
// can catch empty regions, but legibility still needs a human reviewer.
function raster(path, width) {
  return new Resvg(read(path), {
    fitTo: {mode: 'width', value: width},
    font: {loadSystemFonts: false},
  }).render();
}

function hasContent(image, left, top, right, bottom) {
  const {width, height, pixels} = image;
  const x0 = Math.floor(width * left);
  const y0 = Math.floor(height * top);
  const start = 4 * (y0 * width + x0);
  let count = 0;
  for (let y = y0; y < height * bottom; y++) {
    for (let x = x0; x < width * right; x++) {
      const i = 4 * (y * width + x);
      if (pixels[i + 3] === 0) continue;
      if ([0, 1, 2, 3].some(c => Math.abs(pixels[i+c] - pixels[start+c]) > 50)) {
        count++;
      }
    }
  }
  return count > width * height * (right - left) * (bottom - top) * 0.01;
}

for (const path of Object.keys(sha256)) {
  const sizes = path.startsWith('brand/') ? [421, 192]
    : path.includes('/icon-') ? [16, 32, 48]
    : path.includes('/compact-') ? [640, 320, 240]
    : path.includes('/workflow-') ? [560, 280] : [1200, 600, 480];

  test(path, () => {
    for (const width of sizes) {
      const image = raster(path, width);
      assert.equal(image.width, width);
      assert.ok(hasContent(image, 0, 0, 1, 1), 'empty image at ' + width);
      if (path.startsWith('adapters/') && path.includes('/lockup-')) {
        assert.ok(hasContent(image, .04, .12, .48, .40), 'empty master at ' + width);
        assert.ok(hasContent(image, .04, .43, .48, .68), 'empty host name at ' + width);
        assert.ok(hasContent(image, .04, .70, .48, .90), 'empty caption at ' + width);
        assert.ok(hasContent(image, .53, .12, .93, .86), 'empty workflow at ' + width);
      }
    }
  });
}
