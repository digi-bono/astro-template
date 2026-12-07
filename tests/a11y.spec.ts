import { readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// 受け入れ基準：自動チェックで違反ゼロ（docs/spec.md 3章・10章、docs/design.md 10章）
// 目標の水準は WCAG 2.2 AA。2.0・2.1 の基準も含む（docs/spec.md 3章）
// 対象は dist/client にある全ページ。ページを足すと自動で対象に入る。
// 自動で調べられない項目（キーボード操作・読み上げ）は、スキル a11y-check で確かめる。
const DIST = "dist/client";
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

function listPages(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return listPages(path);
    if (entry.name !== "index.html") return [];
    const route = relative(DIST, dir).split(sep).join("/");
    return [route ? `/${route}/` : "/"];
  });
}

for (const path of listPages(DIST)) {
  test(`アクセシビリティ違反が無い: ${path}`, async ({ page }) => {
    await page.goto(path);
    const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.help}（${v.nodes.length}か所）`)).toEqual([]);
  });

  // WCAG 1.4.10（リフロー）：幅 320px（1280px の画面を 400% に拡大したのと同じ）で、横にスクロールしない
  // 幅に関係ない検査なので、sp のプロジェクトでだけ実行する
  test(`幅 320px で横にはみ出さない: ${path}`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "sp", "幅を自分で決める検査なので、1回だけ実行する");
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(path);
    const overflow = await page.evaluate(() => {
      const root = document.documentElement;
      // 表の横スクロールの枠（.table-scroll）の中は、はみ出してよい（WCAG 1.4.10 の例外：2次元の表）
      return root.scrollWidth - root.clientWidth;
    });
    expect(overflow, "ページ全体が横にスクロールする").toBeLessThanOrEqual(0);
  });

  test(`検索エンジン向けの設定が環境と一致する: ${path}`, async ({ page }) => {
    await page.goto(path);
    const robots = page.locator('meta[name="robots"]');
    if (process.env["PUBLIC_ALLOW_INDEX"] === "true") {
      await expect(robots).toHaveCount(0);
    } else {
      await expect(robots).toHaveAttribute("content", /noindex/);
    }
  });
}
