/**
 * 原稿の HTML コメント（<!-- 実装メモ -->・<!-- TODO -->・<!-- 出典 -->）を消す hast プラグイン。
 * コメントはサイトに出さない。HTML のソースにも残さない（content/README.md 3章）。
 *
 * 実装メモの言葉で表し方を変えたいとき（例：「下の表は図で表現する」）は、ここに処理を足す。
 * 足した言葉と結果は、このコメントに表で書く。
 */
import { isHtmlComment, type HastRaw, type VisitorContext } from "./hast";

export const stripComments = {
  name: "site:strip-comments",
  raw(node: HastRaw, ctx: VisitorContext) {
    if (isHtmlComment(node)) ctx.removeNode(node);
  },
};
