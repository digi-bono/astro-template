/**
 * Sätteri（Astro 7 の Markdown 処理系）の hast プラグインで使う、最小限の型と道具。
 * hast は Markdown から作った HTML の木。型のパッケージを足さないため、使う範囲だけを書く。
 * 型の正本：node_modules/satteri/dist/hast/hast-visitor.d.ts（HastVisitorContext）
 *
 * 注意：Astro は原稿の変換結果を node_modules/.astro/data-store.json にキャッシュし、
 * 原稿が変わらないと作り直さない。このため、プラグインを直しても反映されないことがある。
 * Workers Builds も node_modules をキャッシュするので、本番にも古い結果が出る。
 * そこで `pnpm build` は `astro build --force` でキャッシュを捨てる（package.json）。
 * `pnpm dev` はキャッシュを使う。プラグインを直したら `pnpm dev --force` で起動し直す。
 */

export interface HastText {
  type: "text";
  value: string;
}

export interface HastRaw {
  type: "raw";
  value: string;
}

export interface HastElement {
  type: "element";
  tagName: string;
  properties: Record<string, unknown>;
  children: HastNode[];
}

export interface HastRoot {
  type: "root";
  children: HastNode[];
}

export type HastNode = HastText | HastRaw | HastElement | HastRoot | { type: "comment" | "doctype"; value?: string };

/** Sätteri が visitor に渡す道具のうち、使うものだけ */
export interface VisitorContext {
  readonly fileURL: URL | undefined;
  removeNode(node: HastNode): void;
  replaceNode(node: HastNode, newNode: HastNode | HastNode[]): void;
  wrapNode(node: HastNode, parent: HastElement): void;
  setProperty(node: HastNode, key: string, value: unknown): void;
  parent(node: HastNode): HastElement | HastRoot | undefined;
  indexOf(node: HastNode): number | undefined;
}

export function isElement(node: HastNode | undefined, tagName?: string): node is HastElement {
  return node?.type === "element" && (tagName === undefined || node.tagName === tagName);
}

export function h(tagName: string, properties: Record<string, unknown>, children: HastNode[]): HastElement {
  return { type: "element", tagName, properties, children };
}

export function text(value: string): HastText {
  return { type: "text", value };
}

/** 要素の子のうち、指定したタグの要素だけを返す */
export function childElements(node: HastElement, tagName: string): HastElement[] {
  return node.children.filter((c): c is HastElement => isElement(c, tagName));
}

/** HTML のコメント（<!-- -->）か。Markdown のコメントは raw の節として届く */
export function isHtmlComment(node: HastNode): node is HastRaw {
  return node.type === "raw" && node.value.trimStart().startsWith("<!--");
}
