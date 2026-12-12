import { expect, test } from '@playwright/test';
import { route } from '../test/route.mjs';

const key = { up: 'ArrowUp', right: 'ArrowRight', down: 'ArrowDown', left: 'ArrowLeft' };

async function completeRun(page) {
  await page.locator('h1').click();
  for (const direction of route) await page.keyboard.press(key[direction]);
  await expect(page.locator('#progress')).toHaveText('3 / 3 信标');
  await expect(page.locator('[data-cell="24"]')).toHaveAttribute('data-marker', 'player');
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('E01: moving into a wall retains player position and updates feedback', async ({ page }) => {
  await expect(page.getByRole('button', { name: '提交结算' })).toBeDisabled();
  await page.getByRole('button', { name: '向右' }).click();
  await page.getByRole('button', { name: '向下' }).click();
  await expect(page.locator('[data-cell="1"]')).toHaveAttribute('data-marker', 'player');
  await expect(page.locator('#status')).toHaveText('前方无法通行。');
  await expect(page.locator('#progress')).toHaveText('0 / 3 信标');
});

test('E02: a complete run pays 30 points and a new run preserves the balance', async ({ page }) => {
  await completeRun(page);
  await page.getByRole('button', { name: '提交结算' }).click();
  await expect(page.locator('#reward')).toHaveText('30');
  await expect(page.getByRole('button', { name: '本局已结算' })).toBeDisabled();
  await page.getByRole('button', { name: '重新开局' }).click();
  await expect(page.locator('#progress')).toHaveText('0 / 3 信标');
  await expect(page.locator('#reward')).toHaveText('30');
  await expect(page.getByRole('button', { name: '提交结算' })).toBeDisabled();
});

test('E03: high latency shows pending, locks the form and confirms once', async ({ page }) => {
  await completeRun(page);
  await page.getByRole('combobox', { name: '网络预设' }).selectOption('slow');
  await page.getByRole('button', { name: '提交结算' }).click();
  await expect(page.getByRole('button', { name: '等待回执' })).toBeDisabled();
  await expect(page.getByRole('combobox', { name: '网络预设' })).toBeDisabled();
  await expect(page.locator('#reward')).toHaveText('0');
  await expect(page.locator('#status')).toHaveText('本局奖励 30 点已确认到账。');
  await expect(page.locator('#reward')).toHaveText('30');
});

test('E04: a lost receipt can be reconciled without a duplicate reward', async ({ page }) => {
  await completeRun(page);
  await page.getByRole('combobox', { name: '网络预设' }).selectOption('lost');
  await page.getByRole('button', { name: '提交结算' }).click();
  await expect(page.locator('#status')).toContainText('尚未收到结算回执');
  await expect(page.locator('#reward')).toHaveText('0');
  await expect(page.getByRole('button', { name: '重新开局' })).toBeDisabled();
  if (process.env.QA_CAPTURE) await page.screenshot({ path: process.env.QA_CAPTURE, fullPage: true });
  await page.getByRole('button', { name: '重试结算' }).click();
  await expect(page.locator('#reward')).toHaveText('30');
  await expect(page.getByRole('button', { name: '本局已结算' })).toBeDisabled();
});

test('E05: an interrupted request preserves board state and can be retried on reconnect', async ({ page }) => {
  await completeRun(page);
  await page.getByRole('combobox', { name: '网络预设' }).selectOption('slow');
  await page.getByRole('button', { name: '提交结算' }).click();
  await page.getByRole('button', { name: '模拟断线' }).click();
  await expect(page.locator('#status')).toContainText('连接中断');
  await expect(page.getByRole('button', { name: '重试结算' })).toBeDisabled();
  await expect(page.locator('#progress')).toHaveText('3 / 3 信标');
  await expect(page.locator('[data-cell="24"]')).toHaveAttribute('data-marker', 'player');
  await page.getByRole('button', { name: '恢复连接' }).click();
  await page.getByRole('combobox', { name: '网络预设' }).selectOption('normal');
  await page.getByRole('button', { name: '重试结算' }).click();
  await expect(page.locator('#reward')).toHaveText('30');
});

test('E06: direction buttons and status remain usable at a 390px viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.getByRole('button', { name: '向右' }).click();
  await page.getByRole('button', { name: '向右' }).click();
  await expect(page.locator('#progress')).toHaveText('1 / 3 信标');
});
