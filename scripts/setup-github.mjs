#!/usr/bin/env node
/**
 * GitHub のリポジトリに、ブランチ戦略（CLAUDE.md §5-1）の設定を入れる。
 * テンプレートから作ったリポジトリには、GitHub の設定が引き継がれないため。
 *
 *   pnpm template:github             設定を入れる（ユーザーが実行する。CLAUDE.md §1）
 *   pnpm template:github --dry-run   何をするかだけを表示する（GitHub を変えない）
 *
 * すること：
 * 1. main の ruleset（.github/rulesets/main.json）を作る。
 *    同じ名前の ruleset があれば、変えずに知らせる。
 *    非公開のリポジトリで、プランが ruleset を使えないときは、作らずに知らせる。
 * 2. マージした後に、ブランチを自動で消す設定を ON にする。
 * 3. main に効いているルールを読み、結果を表示する。
 *
 * gh（GitHub CLI）でログインしていて、リポジトリの管理者の権限があること。
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

// どこから実行しても、このスクリプトのあるリポジトリのファイルを読む
const RULESET_FILE = fileURLToPath(new URL("../.github/rulesets/main.json", import.meta.url));

const { values: args } = parseArgs({ options: { "dry-run": { type: "boolean", default: false } } });
const dryRun = args["dry-run"];

/** gh を実行して、標準出力を返す。失敗したら、エラーの文を持つ Error を投げる */
function gh(/** @type {string[]} */ ...ghArgs) {
  try {
    return execFileSync("gh", ghArgs, { encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] });
  } catch (error) {
    const e = /** @type {{ stderr?: string; stdout?: string }} */ (error);
    throw new Error(`${e.stderr ?? ""}${e.stdout ?? ""}`.trim());
  }
}

/** ruleset を使えないプランか（GitHub は「Upgrade to GitHub Pro」の文で 403 を返す） */
function isPlanLimit(/** @type {Error} */ error) {
  return /Upgrade to GitHub Pro|make this repository public/i.test(error.message);
}

const repo = JSON.parse(gh("repo", "view", "--json", "nameWithOwner,visibility,defaultBranchRef"));
const slug = repo.nameWithOwner;
const branch = repo.defaultBranchRef?.name ?? "main";
console.log(`リポジトリ：${slug}（${repo.visibility}、既定のブランチ：${branch}）`);
if (dryRun) console.log("--dry-run：GitHub は変えません。\n");

// 1. ruleset
const ruleset = JSON.parse(readFileSync(RULESET_FILE, "utf8"));
/** @type {"ruleset" | "no-ruleset" | "unknown"} */
let mode = "unknown";
try {
  const existing = JSON.parse(gh("api", `repos/${slug}/rulesets`));
  const same = existing.find((/** @type {{ name: string }} */ r) => r.name === ruleset.name);
  if (same) {
    console.log(`1. ruleset「${ruleset.name}」はもうあります（id=${same.id}）。変えません。`);
    console.log(`   中身を .github/rulesets/main.json に合わせたいときは、画面で直してください。`);
  } else if (dryRun) {
    console.log(`1. ruleset「${ruleset.name}」を .github/rulesets/main.json から作ります。`);
  } else {
    const created = JSON.parse(gh("api", "-X", "POST", `repos/${slug}/rulesets`, "--input", RULESET_FILE));
    console.log(`1. ruleset「${created.name}」を作りました（id=${created.id}）。`);
  }
} catch (error) {
  if (!isPlanLimit(/** @type {Error} */ (error))) throw error;
  mode = "no-ruleset";
  console.log("1. このリポジトリでは ruleset を使えません（非公開のリポジトリで、無料のプランのため）。");
  console.log("   main を守る最後の仕組みは、マージ前の `gh pr checks` の確認になります（CLAUDE.md §5-1）。");
}

// 2. ブランチの自動削除
if (dryRun) {
  console.log("2. マージした後に、ブランチを自動で消す設定を ON にします。");
} else {
  gh("repo", "edit", slug, "--delete-branch-on-merge");
  console.log("2. マージした後に、ブランチを自動で消す設定を ON にしました。");
}

// 3. main に効いているルール
if (mode !== "no-ruleset") {
  try {
    const rules = JSON.parse(gh("api", `repos/${slug}/rules/branches/${branch}`));
    const types = rules.map((/** @type {{ type: string }} */ r) => r.type);
    const required = ["deletion", "non_fast_forward", "pull_request", "required_status_checks"];
    const missing = required.filter((t) => !types.includes(t));
    mode = missing.length === 0 ? "ruleset" : "unknown";
    console.log(`3. ${branch} に効いているルール：${types.join("・") || "なし"}`);
    if (missing.length > 0) console.log(`   足りないルール：${missing.join("・")}`);
  } catch (error) {
    if (!isPlanLimit(/** @type {Error} */ (error))) throw error;
    mode = "no-ruleset";
  }
}

const summary = {
  ruleset: "ruleset あり（GitHub が main を守る）",
  "no-ruleset": "ruleset なし（guard.sh と、マージ前の gh pr checks で守る）",
  unknown: dryRun ? "未確定（--dry-run のため）" : "ruleset が足りない。画面で確かめてください",
};
console.log(`\nmain の守り：${summary[mode]}`);
console.log("この結果は、フェーズ0で Claude が docs/status.md に書きます（docs/process.md）。");
if (mode === "unknown" && !dryRun) process.exit(1);
