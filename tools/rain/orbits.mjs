import assert from 'node:assert/strict';
import {digest, json, read} from '../snapshot.mjs';

// Keep Rain Post separate from the six chapters of the comparison reel.
export function reviewedRainModels() {
  const dir = 'wardrobe/rain/scene/';
  const base = 'studio/' + dir;
  const {rounds} = json(base + 'provenance.json');
  const handoff = json(base + 'proof/after/handoff.json');
  const inspection = json(base + 'proof/after/inspection.json');
  const check = (file, hash) => assert.equal(digest(read(base + file)), hash, file);
  assert.deepEqual(rounds.after.models, inspection.files);
  assert.equal(handoff.source_sha256, rounds.after.models['RainPost.blend']);
  const movies = new Set();
  for (const phase of ['before', 'second', 'after']) {
    const {clips} = rounds[phase];
    const views = ['figure', 'parts', 'scene'];
    if (phase === 'after') views.push('daydream');
    for (const view of views) {
      const clip = clips[view];
      const stem = 'proof/' + phase + '/' + view;
      assert.equal(clip.view, view);
      assert.equal(clip.pose, view === 'daydream' ? 'Daydream' : 'Coffee');
      assert.equal(clip.frames, 180);
      assert.equal(clip.fps, 60);
      assert.equal(clip.frames30.length, 12);
      assert.equal(new Set(clip.frames30.map(f => f.png)).size, 12);
      clip.frames30.forEach(({deg, n, png}, i) => {
        assert.equal(deg, i * 30);
        assert.equal(n, i * 15);
        assert.match(png, /^[a-f0-9]{64}$/);
        if (phase === 'after' && (deg === 90 || deg === 270))
          check(stem + '/' + String(deg).padStart(3,'0') + '.png', png);
      });
      check(stem + '.mp4', clip.video);
      check(stem + '.webp', clip.sheet);
      movies.add(clip.video);
    }
  }
  assert.equal(movies.size, 10);
  return ['Courier', 'RainPost'].map(name => {
    const file = name + '.glb';
    check(file, handoff[name].sha256);
    assert.equal(handoff[name].sha256, inspection.files[file]);
    assert.equal(inspection[name].matching_nodes, true);
    assert.equal(inspection[name].morph_count, 10);
    return dir + file;
  });
}
