'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Core = require('./core.js');

function project(id, states = {}) {
  return Core.normalizeProject({ id, name: `Project ${id}`, checks: states });
}

test('creates a normalized project and rejects blank names', () => {
  const created = Core.createProject({ name: '  Atlas  ', version: ' v1 ', source: 'main@abc' }, 'id-1');
  assert.equal(created.name, 'Atlas');
  assert.equal(created.version, 'v1');
  assert.equal(Object.keys(created.checks).length, Core.CHECKS.length);
  assert.throws(() => Core.createProject({ name: '  ' }, 'id-2'), /nome/);
});

test('limits and strips control characters from user text', () => {
  const created = Core.createProject({ name: 'A\u0000B'.padEnd(140, 'x') }, 'safe');
  assert.equal(created.name.length, 120);
  assert.equal(created.name.includes('\u0000'), false);
});

test('normalizes unknown checklist states to not reviewed', () => {
  const record = Core.normalizeProject({ id: 'a', name: 'A', checks: { rights: 'maybe' } });
  assert.equal(record.checks.rights, 'not_reviewed');
  assert.equal(record.checks.links, 'not_reviewed');
});

test('round-trips a valid backup and ignores unknown fields', () => {
  const state = { schemaVersion: Core.SCHEMA_VERSION, projects: [project('a', { rights: 'pass' })], ignored: true };
  const result = Core.parseBackup(JSON.stringify(state));
  assert.equal(result.projects.length, 1);
  assert.equal(result.projects[0].checks.rights, 'pass');
  assert.equal('ignored' in result, false);
});

test('rejects malformed, incompatible, duplicate, and oversized backups', () => {
  assert.throws(() => Core.parseBackup('{'), /JSON/);
  assert.throws(() => Core.parseBackup('{"schemaVersion":9,"projects":[]}'), /incompatível/);
  assert.throws(() => Core.parseBackup(JSON.stringify({ schemaVersion: 1, projects: [project('a'), project('a')] })), /duplicados/);
  const huge = { schemaVersion: 1, projects: Array.from({ length: 501 }, (_, i) => project(String(i))) };
  assert.throws(() => Core.parseBackup(JSON.stringify(huge)), /500/);
});

test('rejects malformed project records and records without names', () => {
  assert.throws(() => Core.parseBackup(JSON.stringify({ schemaVersion: 1, projects: [null] })), /inválido/);
  assert.throws(() => Core.parseBackup(JSON.stringify({ schemaVersion: 1, projects: [{ id: 'x', name: '' }] })), /nome/);
});

test('summary distinguishes complete, pending, and held projects', () => {
  const complete = project('complete', Object.fromEntries(Core.CHECKS.map(({ id }) => [id, 'pass'])));
  const pending = project('pending');
  const held = project('held', { rights: 'fail' });
  assert.deepEqual(Core.summarize([complete, pending, held]), { projects: 3, reviewed: 1, open: 1, hold: 1 });
});

test('evaluation separates held, incomplete, and complete-but-human-only outcomes', () => {
  const incomplete = project('incomplete');
  const held = project('held', { rights: 'fail' });
  const complete = project('complete', Object.fromEntries(Core.CHECKS.map(({ id }) => [id, 'pass'])));
  const notApplicable = project('na', Object.fromEntries(Core.CHECKS.map(({ id }) => [id, 'na'])));

  assert.equal(Core.evaluateProject(incomplete).status, 'incomplete');
  assert.equal(Core.evaluateProject(incomplete).pendingCheckIds.length, Core.CHECKS.length);
  assert.equal(Core.evaluateProject(held).status, 'hold');
  assert.equal(Core.evaluateProject(held).failedCheckIds[0], 'rights');
  for (const item of [complete, notApplicable]) {
    const result = Core.evaluateProject(item);
    assert.equal(result.status, 'human_review_required');
    assert.equal(result.checklistComplete, true);
    assert.equal(result.releaseAuthorized, false);
  }
});

test('builds a truthful portable evaluation report with device-time caveat', () => {
  const item = Core.normalizeProject({ id: 'report', name: 'Report', notes: 'A\u0000B', checks: { privacy: 'pass' } });
  const report = Core.buildReport([item], '2026-12-07T14:00:00.000Z');
  assert.equal(report.reportType, 'infinity-knowledge-release-desk-evaluation');
  assert.equal(report.generatedAt, '2026-12-07T14:00:00.000Z');
  assert.match(report.timestampNote, /não é carimbo certificado/);
  assert.match(report.decisionPolicy, /nunca autoriza release/);
  assert.equal(report.projects[0].evaluation.status, 'incomplete');
  assert.equal(report.projects[0].checks.length, Core.CHECKS.length);
  assert.equal(report.projects[0].notes, 'AB');
  assert.throws(() => Core.buildReport([item], 'not-a-time'), /Data de geração/);
});

test('report validates its input count and sanitizes unnormalized project data', () => {
  const raw = { id: 'raw', name: ' Raw ', notes: 'X'.repeat(4000), checks: { rights: 'untrusted' } };
  const report = Core.buildReport([raw], '2026-12-07T14:00:00Z');
  assert.equal(report.projects[0].name, 'Raw');
  assert.equal(report.projects[0].notes.length, 3000);
  assert.equal(report.projects[0].checks.find(({ id }) => id === 'rights').state, 'not_reviewed');
  assert.throws(() => Core.buildReport(Array(501).fill(raw)), /limite|inválida/);
});
