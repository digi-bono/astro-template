/**
 * データの読み込み口。ページはコンテンツコレクションを直接読まず、ここを通す。
 * 後でデータの置き場所を CMS（管理画面）に移すときは、ここの関数の中身だけを差し替える。
 */
import { getCollection, getEntry, type CollectionEntry } from "astro:content";

export type Page = CollectionEntry<"pages">;

/** 固定ページの原稿を URL で取る。無ければビルドを止める（原稿の置き忘れに気づくため） */
export async function getPage(path: string): Promise<Page> {
  const page = await getEntry("pages", path);
  if (!page) throw new Error(`content/ に page: ${path} の原稿がありません`);
  return page;
}

/** 固定ページの原稿をすべて取る。URL の順に並べる */
export async function getPages(): Promise<Page[]> {
  const pages = await getCollection("pages");
  return pages.sort((a, b) => a.id.localeCompare(b.id));
}
