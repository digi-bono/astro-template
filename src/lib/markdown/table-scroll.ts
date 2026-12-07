/**
 * 表を横スクロールの枠（.table-scroll）で包む hast プラグイン。
 * スマホ幅で表が画面からはみ出さないようにする。枠はキーボードでもスクロールできるよう tabindex="0" を付ける。
 */
import { h, type HastElement, type VisitorContext } from "./hast";

export const tableScroll = {
  name: "site:table-scroll",
  element: {
    filter: ["table"],
    visit(node: HastElement, ctx: VisitorContext) {
      ctx.wrapNode(node, h("div", { className: ["table-scroll"], tabIndex: 0 }, []));
    },
  },
};
