// @ts-check
// File:    engine/test/models.test.mjs
// Purpose: The model rule, held where the data enforces it: planning and review on the top tier (3) at high
//          effort, gathering and building on the fast tier at medium effort, and every agent file naming its model.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pluginRoot } from '../lib/paths.mjs';
import { wantedEffort } from '../lib/effort.mjs';

const read = (...p) => readFileSync(join(pluginRoot(), ...p), 'utf8');
const floors = JSON.parse(read('engine', 'data', 'floors.json')).floors;
const RISKS = ['LOW', 'NORMAL', 'HIGH', 'CRITICAL'];
const PLAN = ['REQUIREMENTS_ANALYSIS', 'NORMAL_ANALYSIS', 'DEEP_ANALYSIS', 'ARCHITECTURE', 'DEEP_PLANNING'];
const REVIEW = Object.keys(floors).filter((k) => k.endsWith('_REVIEW') || k === 'FINAL_AUDIT');
const BUILD = ['MECHANICAL_IMPLEMENTATION', 'ROUTINE_IMPLEMENTATION', 'COMPLEX_IMPLEMENTATION', 'REFACTOR', 'TEST_AUTHORING'];

test('models: planning and review never go below the top tier, and run at high effort', () => {
  for (const t of [...PLAN, ...REVIEW]) for (const r of RISKS) {
    assert.ok(floors[t][r].minimumTier >= 3 && floors[t][r].preferredTier >= 3, `${t} ${r}`);
    assert.equal(wantedEffort([t], r), 'HIGH', `${t} ${r}`);
  }
});

test('models: building stays on the fast tier at medium effort', () => {
  for (const t of BUILD) for (const r of RISKS) {
    assert.ok(floors[t][r].preferredTier <= 2, `${t} ${r}`);
    assert.equal(wantedEffort([t], r), 'MEDIUM', `${t} ${r}`);
  }
  for (const r of RISKS) assert.equal(wantedEffort(['REPOSITORY_DISCOVERY'], r), 'MEDIUM');
});

test('models: no task asks for more than high effort unless it is escalated', () => {
  for (const t of Object.keys(floors)) for (const r of RISKS) assert.ok(!['VERY_HIGH', 'MAXIMUM'].includes(wantedEffort([t], r)), `${t} ${r}`);
});

test('models: every agent file names its model, and the everyday agents have the right model and effort', () => {
  const field = (f, k) => new RegExp(`^${k}: (.+)$`, 'm').exec(read('agents', f))?.[1];
  for (const f of readdirSync(join(pluginRoot(), 'agents'))) assert.ok(field(f, 'model') && field(f, 'effort'), f);
  const want = { 'deep-architect': ['opus', 'high'], 'architect-high': ['opus', 'high'], 'opus-builder': ['opus', 'high'], reviewer: ['opus', 'high'], 'sonnet-builder': ['sonnet', 'medium'], engineer: ['sonnet', 'medium'], 'sonnet-scribe': ['sonnet', 'medium'], scribe: ['sonnet', 'medium'], 'quick-edits': ['haiku', 'medium'], scout: ['haiku', 'medium'] };
  for (const [a, [m, e]] of Object.entries(want)) assert.deepEqual([field(`${a}.md`, 'model'), field(`${a}.md`, 'effort')], [m, e], a);
});
