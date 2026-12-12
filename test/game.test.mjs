import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { BEACONS, GOAL, canSettle, move, newRun } from '../game.mjs';
import { route } from './route.mjs';

test('G01: each run starts at the entrance with an empty collection', () => {
  assert.deepEqual(newRun(7), { id: 7, position: 0, collected: [], steps: 0 });
});

test('G02: moves at top and left borders do not change state', () => {
  const run = newRun(1);
  for (const direction of ['up', 'left']) assert.deepEqual(move(run, direction), { run, event: 'blocked' });
});

test('G03: obstacle cannot be crossed and does not consume a step', () => {
  const { run } = move(newRun(1), 'right');
  const blocked = move(run, 'down');
  assert.equal(blocked.event, 'blocked');
  assert.equal(blocked.run.position, 1);
  assert.equal(blocked.run.steps, 1);
});

test('G04: revisiting a beacon counts once and leaves the previous state intact', () => {
  const start = newRun(1);
  const first = move(move(start, 'right').run, 'right');
  const revisit = move(move(first.run, 'left').run, 'right');
  assert.equal(first.event, 'collected');
  assert.equal(revisit.event, 'moved');
  assert.deepEqual(revisit.run.collected, [2]);
  assert.deepEqual(start.collected, []);
});

test('G05: both the complete beacon collection and the goal are required', () => {
  const start = newRun(1);
  const ready = route.reduce((run, direction) => move(run, direction).run, start);
  assert.equal(ready.position, GOAL);
  assert.deepEqual(ready.collected, BEACONS);
  assert.equal(canSettle({ ...ready, collected: [2, 10, 10] }), false);
  assert.equal(canSettle({ ...ready, position: 23 }), false);
  assert.equal(canSettle(ready), true);
});
