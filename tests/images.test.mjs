import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import catalog from '../src/marketCatalog.json' with { type: 'json' };
import manifest from '../src/imageManifest.json' with { type: 'json' };

test('every catalog photo has generated WebP variants on disk', () => {
  for (const tour of catalog.tours) {
    const variants = manifest[tour.image];
    assert.ok(variants?.length, 'Missing WebP variants for ' + tour.image + '; run npm run images');
    assert.ok(existsSync('public' + tour.image), 'Missing original ' + tour.image);
    const widths = variants.map(({ width }) => width);
    assert.deepEqual(widths, [...widths].sort((a, b) => a - b));
    for (const { src } of variants) {
      assert.match(src, /^\/images\/optimized\/.+\.webp$/);
      assert.ok(existsSync('public' + src), 'Missing ' + src);
    }
  }
});
