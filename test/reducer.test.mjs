import test from 'node:test';
import assert from 'node:assert/strict';
import { reducer, seed, STATUS, SAMPLE_BRIEF } from '../src/lib/store.js';

const id = (s) => s.activeId;
const step = (s, a) => reducer(s, { id: id(s), ...a });

test('full deterministic flow with audit log', () => {
  let s = seed();
  assert.equal(s.campaigns[0].status, STATUS.DRAFT);
  s = step(s, { type: 'SET_BRIEF', brief: SAMPLE_BRIEF, notes: s.campaigns[0].rawNotes });
  s = step(s, { type: 'CONFIRM_BRIEF' });
  let c = s.campaigns[0];
  assert.ok(c.briefConfirmed);
  s = step(s, { type: 'SUBMIT_ASSET', title: 'Set A', previewKey: 'social', notes: 'n' });
  c = s.campaigns[0];
  assert.equal(c.status, STATUS.REVIEW);
  assert.equal(c.versions[0].label, 'v1');
  // cannot submit while In Review
  s = step(s, { type: 'SUBMIT_ASSET', title: 'x', previewKey: 'social' });
  assert.equal(s.campaigns[0].versions.length, 1);
  // request changes needs a comment
  s = step(s, { type: 'REQUEST_CHANGES', comment: '   ' });
  assert.equal(s.campaigns[0].status, STATUS.REVIEW);
  s = step(s, { type: 'REQUEST_CHANGES', comment: 'Add T&C' });
  assert.equal(s.campaigns[0].status, STATUS.CHANGES);
  // approve not allowed from Changes Requested
  s = step(s, { type: 'APPROVE' });
  assert.equal(s.campaigns[0].status, STATUS.CHANGES);
  s = step(s, { type: 'SUBMIT_ASSET', title: 'Set B', previewKey: 'banner' });
  assert.equal(s.campaigns[0].versions[1].label, 'v2');
  s = step(s, { type: 'APPROVE', comment: 'ok' });
  c = s.campaigns[0];
  assert.equal(c.status, STATUS.APPROVED);
  // terminal: nothing changes it
  for (const a of [{ type: 'REQUEST_CHANGES', comment: 'x' }, { type: 'SUBMIT_ASSET', title: 'y' }, { type: 'APPROVE' }]) {
    assert.equal(step(s, a).campaigns[0].status, STATUS.APPROVED);
  }
  const actions = c.log.map((e) => e.action);
  assert.ok(actions.some((a) => a.includes('Campaigner confirmed structured brief')));
  assert.ok(actions.includes('Designer submitted v1 for review (checklist 0/5)'));
  assert.ok(actions.includes('Approver requested changes on v1'));
  assert.ok(actions.includes('Approver approved v2'));
});

test('designer cannot submit before brief confirmed; brief edits blocked after confirm', () => {
  let s = seed();
  s = step(s, { type: 'SUBMIT_ASSET', title: 'x', previewKey: 'social' });
  assert.equal(s.campaigns[0].versions.length, 0);
  s = step(s, { type: 'SET_BRIEF', brief: SAMPLE_BRIEF, notes: 'n' });
  s = step(s, { type: 'CONFIRM_BRIEF' });
  const before = s.campaigns[0].brief.objective;
  s = step(s, { type: 'EDIT_BRIEF', brief: { ...s.campaigns[0].brief, objective: 'hacked' } });
  assert.equal(s.campaigns[0].brief.objective, before);
});
