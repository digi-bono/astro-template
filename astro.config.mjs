// @ts-check
import { defineConfig } from "astro/config";
import cloudflare from "@astrojs/cloudflare";
import { satteri } from "@astrojs/markdown-satteri";
import { headingIds } from "./src/lib/markdown/heading-ids.ts";
import { stripComments } from "./src/lib/markdown/strip-comments.ts";
import { tableScroll } from "./src/lib/markdown/table-scroll.ts";

// ページはすべて静的に生成する。サーバーで動かすページを作るときは、そのページに
// `export const prerender = false` を書き、docs/spec.md 2章に理由を書く。
export default defineConfig({
  // TODO(template): pnpm template:init が置き換える
  site: "https://astro-template.example.com",
  output: "static",
  trailingSlash: "always",
  // ログインなどのセッションは使わない。false にしないと、アダプターがセッション用の KV を自動で作る
  session: false,
  // 原稿（content/）の Markdown を HTML にするときの処理。順番に意味がある：
  // 1. 原稿のコメントを消す 2. 見出しの {#id} を id にする 3. 表をスクロール枠で包む
  // Sätteri は Astro 7 の既定の Markdown 処理系。プラグインの型は src/lib/markdown/hast.ts
  markdown: {
    processor: satteri({
      hastPlugins: /** @type {any} */ ([stripComments, headingIds, tableScroll]),
    }),
  },
  adapter: cloudflare({
    // 画像はビルド時に最適化する。Cloudflare Images（有料の変換サービス）は使わない
    imageService: "compile",
  }),
});
