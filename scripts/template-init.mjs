#!/usr/bin/env node
/**
 * テンプレートから作ったリポジトリの、名前と URL を置き換える。
 *
 *   pnpm template:init                  質問に答えて置き換える
 *   pnpm template:init --name "〇〇サイト" --slug my-site [--url https://example.jp]
 *   pnpm template:check                 置き換え漏れを調べる（CI が使う）
 *
 * 置き換える箇所は下の TARGETS だけ。ほかのファイルは変えない。
 * テンプレート本体（package.json の name が astro-template）では、--check は何もしない。
 */
import { readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";

const TEMPLATE_SLUG = "astro-template";
const TEMPLATE_NAME = "サイト名（仮）";
const TEMPLATE_URL = "https://astro-template.example.com";

/** 置き換えの印。この印のある行（コメント）は、置き換えの後に消す */
const MARKER = "TODO(template)";

/** @type {{ file: string; replace: (s: string, v: Values) => string }[]} */
const TARGETS = [
  { file: "package.json", replace: (s, v) => s.replace(`"name": "${TEMPLATE_SLUG}"`, `"name": "${v.slug}"`) },
  { file: "wrangler.jsonc", replace: (s, v) => s.replace(`"name": "${TEMPLATE_SLUG}"`, `"name": "${v.slug}"`) },
  { file: "astro.config.mjs", replace: (s, v) => s.replace(`site: "${TEMPLATE_URL}"`, `site: "${v.url}"`) },
  { file: "src/lib/site.ts", replace: (s, v) => s.replace(`"${TEMPLATE_NAME}"`, JSON.stringify(v.name)) },
  { file: "CLAUDE.md", replace: replaceBraces },
  { file: "README.md", replace: (s, v) => replaceBraces(removeTemplateSection(s), v) },
  { file: "docs/status.md", replace: replaceBraces },
  { file: "docs/spec.md", replace: replaceBraces },
  { file: "docs/design.md", replace: replaceBraces },
  { file: "docs/client-confirmation.md", replace: replaceBraces },
];

/**
 * @typedef {{ name: string; slug: string; url: string }} Values
 */

/** @param {string} s @param {Values} v */
function replaceBraces(s, v) {
  return s.replaceAll("{{SITE_NAME}}", v.name).replaceAll("{{SITE_SLUG}}", v.slug).replaceAll("{{SITE_URL}}", v.url);
}

/** README の「テンプレートとして使う」の節（印で囲んだ部分）を消す @param {string} s */
function removeTemplateSection(s) {
  return s.replace(/<!-- template:start -->[\s\S]*?<!-- template:end -->\n*/g, "");
}

/** 印のある行を消す @param {string} s */
function removeMarkerLines(s) {
  return s
    .split("\n")
    .filter((line) => !line.includes(MARKER))
    .join("\n");
}

/** 置き換え漏れを探す。見つかった「ファイル：内容」の一覧を返す */
function findLeftovers() {
  const leftovers = [];
  for (const { file } of TARGETS) {
    const s = readFileSync(file, "utf8");
    for (const needle of [MARKER, "{{SITE_", "<!-- template:start -->", TEMPLATE_NAME, TEMPLATE_URL]) {
      if (s.includes(needle)) leftovers.push(`${file}：${needle}`);
    }
    if (s.includes(`"name": "${TEMPLATE_SLUG}"`)) leftovers.push(`${file}：name が ${TEMPLATE_SLUG} のまま`);
  }
  return leftovers;
}

const { values: args } = parseArgs({
  options: {
    check: { type: "boolean", default: false },
    name: { type: "string" },
    slug: { type: "string" },
    url: { type: "string" },
  },
});

const pkg = JSON.parse(readFileSync("package.json", "utf8"));

if (args.check) {
  if (pkg.name === TEMPLATE_SLUG) {
    console.log("テンプレート本体なので、置き換え漏れは調べません。");
    process.exit(0);
  }
  const leftovers = findLeftovers();
  if (leftovers.length > 0) {
    console.error("✖ テンプレートの置き換え漏れがあります。`pnpm template:init` を実行してください:");
    for (const l of leftovers) console.error(`  - ${l}`);
    process.exit(1);
  }
  console.log("OK: テンプレートの置き換え漏れはありません。");
  process.exit(0);
}

if (pkg.name !== TEMPLATE_SLUG) {
  console.error(`✖ もう置き換え済みです（package.json の name：${pkg.name}）。`);
  process.exit(1);
}

const rl = createInterface({ input: process.stdin, output: process.stdout });
const name = args.name ?? (await rl.question("サイト名（例：〇〇協議会）: ")).trim();
const slug = args.slug ?? (await rl.question("スラッグ（英小文字・数字・-。Worker の名前になる）: ")).trim();
const defaultUrl = `https://${slug}.example.com`;
const url = args.url ?? ((await rl.question(`本番の URL（未定なら Enter で ${defaultUrl}）: `)).trim() || defaultUrl);
rl.close();

if (!name) throw new Error("サイト名が空です");
if (!/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/.test(slug)) {
  throw new Error("スラッグは英小文字・数字・- で、63字以内にしてください（先頭と末尾は - にしない）");
}
const parsed = new URL(url);
if (parsed.protocol !== "https:") throw new Error("URL は https:// で始めてください");
const values = { name, slug, url: parsed.origin };

for (const { file, replace } of TARGETS) {
  const before = readFileSync(file, "utf8");
  writeFileSync(file, removeMarkerLines(replace(before, values)));
  console.log(`置き換えた: ${file}`);
}

const leftovers = findLeftovers();
if (leftovers.length > 0) {
  console.error("✖ 置き換えきれなかった箇所があります:");
  for (const l of leftovers) console.error(`  - ${l}`);
  process.exit(1);
}

console.log(`
完了しました。次にすること：
1. git diff で変更を確かめる。
2. LICENSE（MIT）をこのサイトでも使うか決める。使わないなら消す。
3. README.md の「はじめて動かす」の続きに進む。`);
