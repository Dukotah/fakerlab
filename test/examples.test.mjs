import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SHAPE_EXAMPLES } from '../data/examples.js';
import { PRESETS, PRESET_IDS } from '../src/schemas.js';
import { generate } from '../src/generate.js';

test('there is a shape example for every preset', () => {
  for (const id of PRESET_IDS) {
    assert.ok(SHAPE_EXAMPLES[id], `missing example for ${id}`);
  }
});

test('example keys match the real generated top-level keys', () => {
  for (const id of PRESET_IDS) {
    const real = PRESETS[id].build.length
      ? generate({ schema: id, count: 1, seed: 'ex' })[0]
      : {};
    const exKeys = Object.keys(SHAPE_EXAMPLES[id]).sort();
    const realKeys = Object.keys(real).sort();
    assert.deepEqual(realKeys, exKeys, `keys drift for ${id}`);
  }
});

test('examples are valid JSON-serializable objects', () => {
  for (const id of PRESET_IDS) {
    const round = JSON.parse(JSON.stringify(SHAPE_EXAMPLES[id]));
    assert.deepEqual(round, SHAPE_EXAMPLES[id]);
  }
});
