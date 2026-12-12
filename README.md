# 信标试炼 · 游戏测试

一个原创浏览器小游戏和它的 QA 工程。玩家收集 3 枚信标后前往传送门，结算奖励。项目通过可控的高延迟、首次回执丢失和断线重连场景，检查界面反馈、对局状态和奖励金额。

[在线试玩](https://pacific-whitewhale.github.io/beacon-game-qa/)

![首次结算回执丢失，界面允许重试并等待确认到账](docs/receipt-retry.png)

## 本地运行

需要 Node.js 22 或更新版本。游戏页面本身没有第三方运行依赖。

```bash
git clone https://github.com/Pacific-whitewhale/beacon-game-qa.git
cd beacon-game-qa
npm start
```

打开 `http://127.0.0.1:4173`。用方向键或页面按钮移动。固定测试路线是 `→ → ← ← ↓ ↓ ↓ ↓ → → → →`。

### 复现回执丢失

1. 沿固定路线抵达传送门，确认已收齐 3 枚信标。
2. 选择「首次结算回执丢失」，点击「提交结算」。
3. 界面提示尚未收到回执，显示已确认到账 0 点。此时模拟账本已记账 30 点。
4. 点击「重试结算」，确认界面显示 30 点，当前局无法再次提交。

## 运行验证

```bash
npm ci
npx playwright install chromium
npm run verify
```

`npm test` 运行逻辑测试。`npm run test:e2e` 运行 Chromium 浏览器端到端测试。用例中的步骤、预期和断言对应关系见[测试计划](docs/test-plan.md)。本次实跑环境和结果见[验证记录](docs/verification.md)。

## 实现范围

`game.mjs` 处理移动、信标和通关规则。`settlement.mjs` 模拟连接与结算账本，同一局的重试共用一张回执。`app.mjs` 把这些状态映射为地图、提示、按钮和已确认奖励。

网络与账本都在浏览器内模拟。刷新会清空当前局和累计点数。测试覆盖的是这个演示的行为，连接延迟和回执丢失由代码控制。

项目由 Codex 协助实现并实跑验证，按照 [MIT License](LICENSE) 开源。
