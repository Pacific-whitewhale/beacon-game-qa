import { canSettle, REWARD } from './game.mjs';

export const PROFILES = Object.freeze({
  normal: { delay: 80, label: '稳定网络' },
  slow: { delay: 1000, label: '高延迟' },
  lost: { delay: 180, label: '首次回执丢失' },
});

export class LinkError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

export function createLedger() {
  const receipts = new Map();
  let total = 0;
  return {
    get total() { return total; },
    settle(run) {
      if (!canSettle(run)) throw new LinkError('not-ready');
      if (!receipts.has(run.id)) {
        total += REWARD;
        receipts.set(run.id, Object.freeze({ runId: run.id, reward: REWARD, total }));
      }
      return receipts.get(run.id);
    },
  };
}

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

export function createLink(ledger, pause = wait) {
  let online = true;
  let generation = 0;
  const dropped = new Set();

  function requireConnection(requestGeneration) {
    if (!online || generation !== requestGeneration) throw new LinkError('disconnected');
  }

  return {
    get online() { return online; },
    setOnline(value) {
      if (value === online) return;
      generation += 1;
      online = value;
    },
    async send(run, profile) {
      if (!Object.hasOwn(PROFILES, profile)) throw new RangeError('Unknown profile');
      const { delay } = PROFILES[profile];
      const requestGeneration = generation;
      requireConnection(requestGeneration);
      await pause(delay / 2);
      requireConnection(requestGeneration);
      const receipt = ledger.settle(run);
      await pause(delay / 2);
      requireConnection(requestGeneration);
      if (profile === 'lost' && !dropped.has(run.id)) {
        dropped.add(run.id);
        throw new LinkError('response-lost');
      }
      return receipt;
    },
  };
}
