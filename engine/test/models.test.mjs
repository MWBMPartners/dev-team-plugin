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
import { route } from '../lib/routing.mjs';
import { DEFAULT_ASK_FIRST } from '../lib/config.mjs';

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

const seed = JSON.parse(read('engine', 'data', 'catalogue.seed.json')).models;
const claudeRoute = (req) => route({ providers: ['claude'], ...req }, seed, { order: 'cloud-first', orderDecidedBy: 'test', askedBefore: true, askFirst: DEFAULT_ASK_FIRST, pin: {}, badPins: [], badSettings: [] });

test('route: building stays on Sonnet or Haiku at high and critical risk, and when complex', () => {
  const kinds = [...BUILD, 'MIGRATION', 'ROUTINE_DEBUGGING', 'CI_CD', 'RELEASE_ENGINEERING'];
  for (const r of RISKS) for (const complex of [false, true]) {
    assert.ok(['sonnet', 'haiku'].includes(claudeRoute({ role: 'builder', risk: r, complex }).decision.model), `${r} ${complex}`);
    for (const t of kinds) assert.ok(['sonnet', 'haiku'].includes(claudeRoute({ role: 'builder', taskTypes: [t], risk: r, complex }).decision.model), `${t} ${r}`);
  }
});

test('route: review and planning still get the top tier at every risk', () => {
  for (const r of RISKS) {
    for (const t of REVIEW) assert.equal(claudeRoute({ role: 'reviewer', taskTypes: [t], risk: r }).decision.model, 'opus', `${t} ${r}`);
    for (const t of PLAN) assert.equal(claudeRoute({ role: 'architect', taskTypes: [t], risk: r }).decision.model, 'opus', `${t} ${r}`);
    assert.equal(claudeRoute({ role: 'reviewer', taskTypes: ['COMPLEX_IMPLEMENTATION'], risk: r }).decision.tier, 3);
  }
});

test('route: escalating above high effort needs approval; with it the job runs; up to high needs none', () => {
  const up = { role: 'reviewer', taskTypes: ['CODE_REVIEW'], risk: 'NORMAL', escalateEffort: true };
  const asked = claudeRoute(up);
  assert.equal(asked.ok, false); assert.equal(asked.code, 'NEEDS_APPROVAL'); assert.equal(asked.decision, null);
  assert.ok(asked.questions.some((q) => q.id === 'approve-effort'));
  assert.equal(claudeRoute({ ...up, approved: ['opus'] }).code, 'NEEDS_APPROVAL'); // a model approval is not an effort approval
  const yes = claudeRoute({ ...up, approved: ['effort-above-high'] });
  assert.equal(yes.ok, true); assert.equal(yes.decision.effort.wanted, 'VERY_HIGH'); assert.equal(yes.decision.spawn.agentFile, 'reviewer-xhigh');
  const build = claudeRoute({ role: 'builder', taskTypes: ['ROUTINE_IMPLEMENTATION'], escalateEffort: true });
  assert.equal(build.ok, true); assert.equal(build.decision.effort.wanted, 'HIGH');
  // An approved premium model whose only agent file is above high still needs the effort approval.
  const top = { role: 'architect', taskTypes: ['DEEP_PLANNING'], minTier: 4 };
  assert.equal(claudeRoute({ ...top, approved: ['fable'] }).code, 'NEEDS_APPROVAL');
  assert.equal(claudeRoute({ ...top, approved: ['fable', 'effort-above-high'] }).decision.model, 'fable');
});

test('agents: no agent file sends building to opus-builder', () => {
  for (const a of ['sonnet-builder', 'deep-architect', 'sonnet-scribe', 'quick-edits']) {
    const s = read('agents', `${a}.md`);
    assert.ok(!/(coding|escalates|route that)[^.;]{0,20}to opus-builder/i.test(s), a);
  }
});
