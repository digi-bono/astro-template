import { defineConfig, devices } from "@playwright/test";

// ビルド済みの dist/ を、本番と同じ Workers の実行環境（wrangler dev）で配信して検査する。
// 先に `pnpm build` を実行しておく。
const PORT = 8787;

export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  forbidOnly: !!process.env["CI"],
  reporter: process.env["CI"] ? "github" : "list",
  use: { baseURL: `http://localhost:${PORT}` },
  projects: [
    // 確認する幅は docs/design.md 10章（スマホ 375px・PC 1280px）
    { name: "sp", use: { ...devices["Desktop Chrome"], viewport: { width: 375, height: 812 } } },
    { name: "pc", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } } },
  ],
  webServer: {
    command: `pnpm exec wrangler dev --port ${PORT}`,
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: !process.env["CI"],
  },
});
