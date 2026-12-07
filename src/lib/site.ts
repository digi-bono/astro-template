/** サイト全体の設定 */

// TODO(template): pnpm template:init が置き換える
export const SITE_NAME = "サイト名（仮）";

/**
 * 検索エンジンに載せてよいか。本番公開のときだけ PUBLIC_ALLOW_INDEX=true にする。
 * 既定を「載せない」にして、設定し忘れても公開前の版が載らないようにする。
 */
export const ALLOW_INDEX = import.meta.env.PUBLIC_ALLOW_INDEX === "true";
