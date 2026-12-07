/**
 * 見出しの末尾の「{#id}」を、見出しの id に読み替える hast プラグイン。
 * 例：「### 用語 {#term}」→ <h3 id="term">用語</h3>
 * ページ内の決まった場所へリンクしたいとき（例：/glossary/#term）に使う。
 * Astro の自動の見出し id（日本語の見出しから作る）は、この後に動き、ここで付けた id をそのまま使う。
 */
import type { HastElement, VisitorContext } from "./hast";

const ID_SUFFIX = /\s*\{#([a-z0-9-]+)\}\s*$/;

export const headingIds = {
  name: "site:heading-ids",
  element: {
    filter: ["h1", "h2", "h3", "h4", "h5", "h6"],
    visit(node: HastElement, ctx: VisitorContext) {
      const last = node.children.at(-1);
      if (last?.type !== "text") return;
      const m = ID_SUFFIX.exec(last.value);
      if (!m?.[1]) return;
      ctx.setProperty(node, "id", m[1]);
      ctx.replaceNode(last, { type: "text", value: last.value.slice(0, m.index) });
    },
  },
};
