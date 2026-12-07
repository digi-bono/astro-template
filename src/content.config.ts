/**
 * コンテンツコレクション（原稿の読み込みと、項目の決まり）。
 * 決まりに合わない原稿は、ビルドと `pnpm check` で失敗する。
 * ページはここを直接読まず、src/lib/data.ts の関数を通して読む（docs/spec.md 6章）。
 */
import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

/**
 * 固定ページの原稿（content/*.md）。1ファイルが1ページになる（src/pages/[...page].astro）。
 * 原稿をそのまま読んで表示する。ページ側に文章を書き写さない（CLAUDE.md §3）。
 * サイトのページでない原稿（README）は除く。
 */
const pages = defineCollection({
  loader: glob({
    pattern: ["**/*.md", "!README.md"],
    base: "./content",
    // id は URL（frontmatter の page）にする。例：/about/
    generateId: ({ data }) => String(data["page"]),
  }),
  schema: z
    .object({
      page: z.string().regex(/^\/([a-z0-9-]+\/)*$/, "page は / で始まり / で終わる URL にしてください（例：/about/）"),
      title: z.string().min(1),
      description: z.string().optional(),
      // 原稿の状態（例：原稿案・依頼元の確認済み）。content/README.md の一覧と同じ言葉を使う
      status: z.string().min(1),
      updated: z.coerce.date(),
      // ダミーの原稿の印。true のときタイトルが「（サンプル）」で始まっていること
      sample: z.boolean().default(false),
    })
    .refine((v) => !v.sample || v.title.startsWith("（サンプル）"), {
      message: "ダミーの原稿のタイトルは「（サンプル）」で始めてください",
      path: ["title"],
    }),
});

export const collections = { pages };
