import { BEACONS, GOAL, SIZE, WALLS, canSettle, move, newRun } from './game.mjs';
import { createLedger, createLink } from './settlement.mjs';

const get = id => document.getElementById(id);
const board = get('board');
const profile = get('profile');
const settleButton = get('settle');
const connection = get('connection');
const restart = get('new-run');
const controls = [...document.querySelectorAll('[data-move]')];
const arrowKeys = { ArrowUp: 'up', ArrowRight: 'right', ArrowDown: 'down', ArrowLeft: 'left' };
const errors = {
  disconnected: '连接中断。恢复连接后，可对同一局重试。',
  'response-lost': '尚未收到结算回执。请重试查询本局奖励。',
};
const ledger = createLedger();
const link = createLink(ledger);
let nextRun = 1;
let run = newRun(nextRun);
let phase = 'playing';
let balance = 0;
let message = '收集全部信标，再进入传送门。';

const cells = Array.from({ length: SIZE * SIZE }, () => {
  const cell = document.createElement('div');
  const mark = document.createElement('i');
  mark.setAttribute('aria-hidden', 'true');
  cell.append(mark);
  board.append(cell);
  return [cell, mark];
});

function render() {
  cells.forEach(([cell, mark], index) => {
    const terrain = WALLS.includes(index) ? 'wall' : index === GOAL ? 'goal' : 'floor';
    const marker = index === run.position ? 'player' : BEACONS.includes(index) && !run.collected.includes(index) ? 'beacon' : '';
    cell.className = `cell ${terrain}`;
    cell.dataset.cell = index;
    cell.dataset.marker = marker;
    cell.setAttribute('aria-label', `第 ${Math.floor(index / SIZE) + 1} 行第 ${index % SIZE + 1} 列，${{ wall: '障碍', goal: '传送门', floor: '通道' }[terrain]}${marker === 'player' ? '，玩家' : marker === 'beacon' ? '，信标' : ''}`);
    mark.className = marker;
  });
  const pending = phase === 'pending';
  get('progress').textContent = `${run.collected.length} / ${BEACONS.length} 信标`;
  get('reward').textContent = balance;
  get('status').textContent = message;
  get('status').dataset.phase = phase;
  get('network-status').textContent = link.online ? '在线' : '已断线';
  get('network-status').dataset.online = link.online;
  connection.textContent = link.online ? '模拟断线' : '恢复连接';
  profile.disabled = pending;
  restart.disabled = pending || phase === 'retry';
  for (const control of controls) control.disabled = phase !== 'playing';
  settleButton.disabled = !canSettle(run) || !link.online || pending || phase === 'settled';
  settleButton.textContent = phase === 'pending' ? '等待回执' : phase === 'retry' ? '重试结算' : phase === 'settled' ? '本局已结算' : '提交结算';
}

function step(direction) {
  if (phase !== 'playing') return;
  const result = move(run, direction);
  run = result.run;
  if (canSettle(run)) message = '已抵达传送门，可以提交结算。';
  else if (result.event === 'blocked') message = '前方无法通行。';
  else if (result.event === 'collected') message = `已收集 ${run.collected.length} 枚信标。`;
  else message = '收集全部信标，再进入传送门。';
  render();
}

for (const control of controls) control.addEventListener('click', () => step(control.dataset.move));
document.addEventListener('keydown', event => {
  if (!Object.hasOwn(arrowKeys, event.key) || event.target.closest('select, input, textarea')) return;
  event.preventDefault();
  step(arrowKeys[event.key]);
});

connection.addEventListener('click', () => {
  link.setOnline(!link.online);
  render();
});

restart.addEventListener('click', () => {
  run = newRun(++nextRun);
  phase = 'playing';
  message = '收集全部信标，再进入传送门。';
  render();
});

settleButton.addEventListener('click', async () => {
  if (settleButton.disabled) return;
  phase = 'pending';
  message = '正在等待结算回执，请稍候。';
  render();
  try {
    const receipt = await link.send(run, profile.value);
    balance = receipt.total;
    phase = 'settled';
    message = `本局奖励 ${receipt.reward} 点已确认到账。`;
  } catch (error) {
    phase = 'retry';
    message = errors[error.code] ?? '结算未完成，可重试。';
  }
  render();
});

render();
