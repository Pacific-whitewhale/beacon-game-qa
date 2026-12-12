export const SIZE = 5;
export const BEACONS = Object.freeze([2, 10, 22]);
export const WALLS = Object.freeze([6, 8, 13, 16]);
export const GOAL = 24;
export const REWARD = 30;
const DIRECTIONS = Object.freeze({ up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] });

export function newRun(id) {
  return { id, position: 0, collected: [], steps: 0 };
}

export function move(run, direction) {
  if (!Object.hasOwn(DIRECTIONS, direction)) throw new RangeError('Unknown direction');
  const [dx, dy] = DIRECTIONS[direction];
  const x = run.position % SIZE + dx;
  const y = Math.floor(run.position / SIZE) + dy;
  const next = y * SIZE + x;
  if (x < 0 || x >= SIZE || y < 0 || y >= SIZE || WALLS.includes(next)) {
    return { run, event: 'blocked' };
  }
  const found = BEACONS.includes(next) && !run.collected.includes(next);
  return {
    run: {
      ...run,
      position: next,
      steps: run.steps + 1,
      collected: found ? [...run.collected, next] : run.collected,
    },
    event: found ? 'collected' : 'moved',
  };
}

export function canSettle(run) {
  return run.position === GOAL && BEACONS.every(beacon => run.collected.includes(beacon));
}
