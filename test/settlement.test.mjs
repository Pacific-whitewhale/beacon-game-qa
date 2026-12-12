import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { BEACONS, GOAL, REWARD, newRun } from '../game.mjs';
import { createLedger, createLink, LinkError } from '../settlement.mjs';

const ready = id => ({ ...newRun(id), position: GOAL, collected: [...BEACONS] });
const immediate = async () => {};
const hasCode = code => error => error instanceof LinkError && error.code === code;

test('S01: the ledger rejects unfinished runs', () => {
  const ledger = createLedger();
  assert.throws(() => ledger.settle(newRun(1)), hasCode('not-ready'));
  assert.equal(ledger.total, 0);
});

test('S02: concurrent requests for one run share exactly one reward', async () => {
  const ledger = createLedger();
  const link = createLink(ledger, immediate);
  const results = await Promise.all([link.send(ready(1), 'normal'), link.send(ready(1), 'normal')]);
  assert.strictEqual(results[0], results[1]);
  assert.deepEqual(results[0], { runId: 1, reward: REWARD, total: REWARD });
  assert.equal(ledger.total, REWARD);
});

test('S03: separate runs each claim a separate reward', () => {
  const ledger = createLedger();
  assert.equal(ledger.settle(ready(1)).total, REWARD);
  assert.equal(ledger.settle(ready(2)).total, 2 * REWARD);
  assert.equal(ledger.total, 2 * REWARD);
});

test('S04: slow profile waits before commit and again before acknowledgement', async () => {
  const ledger = createLedger();
  const pauses = [];
  const link = createLink(ledger, async ms => { pauses.push([ms, ledger.total]); });
  const receipt = await link.send(ready(1), 'slow');
  assert.deepEqual(pauses, [[500, 0], [500, REWARD]]);
  assert.equal(receipt.total, REWARD);
});

test('S05: a lost response leaves one committed reward and a retry returns its receipt', async () => {
  const ledger = createLedger();
  const link = createLink(ledger, immediate);
  await assert.rejects(link.send(ready(1), 'lost'), hasCode('response-lost'));
  assert.equal(ledger.total, REWARD);
  assert.deepEqual(await link.send(ready(1), 'lost'), { runId: 1, reward: REWARD, total: REWARD });
  assert.equal(ledger.total, REWARD);
});

test('S06: submitting offline does not change the ledger', async () => {
  const ledger = createLedger();
  const link = createLink(ledger, immediate);
  link.setOnline(false);
  await assert.rejects(link.send(ready(1), 'normal'), hasCode('disconnected'));
  assert.equal(ledger.total, 0);
});

test('S07: reconnecting before commit still invalidates the old request', async () => {
  const ledger = createLedger();
  let interrupted = false;
  const link = createLink(ledger, async () => {
    if (interrupted) return;
    link.setOnline(false);
    link.setOnline(true);
    interrupted = true;
  });
  await assert.rejects(link.send(ready(1), 'slow'), hasCode('disconnected'));
  assert.equal(ledger.total, 0);
  assert.equal((await link.send(ready(1), 'normal')).total, REWARD);
});

test('S08: disconnecting after commit preserves the reward through retry', async () => {
  const ledger = createLedger();
  let calls = 0;
  const link = createLink(ledger, async () => { if (++calls === 2) link.setOnline(false); });
  await assert.rejects(link.send(ready(1), 'slow'), hasCode('disconnected'));
  assert.equal(ledger.total, REWARD);
  link.setOnline(true);
  assert.equal((await link.send(ready(1), 'normal')).total, REWARD);
  assert.equal(ledger.total, REWARD);
});
