import { readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// 受け入れ基準：自動チェックで違反ゼロ（docs/spec.md 10章、docs/design.md 10章）
// 対象は dist/client にある全ページ。ページを足すと自動で対象に入る。
const DIST = "dist/client";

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
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.help}（${v.nodes.length}か所）`)).toEqual([]);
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
