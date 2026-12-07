#!/usr/bin/env bash
# PreToolUse フック。CLAUDE.md §1（承認が要る操作）と §5-3（禁止事項）のうち、機械的に判定できるものを止める。
# exit 2 で止めると、理由（stderr）が Claude に返る。
# このフックは速度制限であって壁ではない。
# 最後の守りは、ruleset ありなら GitHub の ruleset、ruleset なしならマージ前の `gh pr checks` の確認（CLAUDE.md §5-1）。
set -euo pipefail

input=$(cat)
tool=$(jq -r '.tool_name // ""' <<<"$input")

# 秘密情報のファイル名か。見本（*.example）は秘密情報ではない
# 例：.env・.env.local・.env*・.dev.vars・.dev.vars.production は真。.env.example・.envrc は偽
is_secret_name() {
  local name="$1"
  [[ "$name" =~ ^\.(env|dev\.vars)($|[.*?[]) ]] && ! [[ "$name" =~ \.example$ ]]
}

block() {
  echo "BLOCKED（.claude/hooks/guard.sh）: $1" >&2
  echo "必要なら、ユーザーに理由を示して承認を得てから、ユーザー自身に操作してもらう（CLAUDE.md §1）。" >&2
  exit 2
}

if [[ "$tool" == "Bash" ]]; then
  cmd=$(jq -r '.tool_input.command // ""' <<<"$input")

  # フック・CI の迂回
  [[ "$cmd" =~ (^|[[:space:]])--no-verify([[:space:]]|$) ]] && block "--no-verify でフックを迂回しない（§5-3）"
  [[ "$cmd" =~ (^|[[:space:]])HUSKY=0 ]] && block "HUSKY=0 でフックを迂回しない（§5-3）"

  # 秘密情報の読み出し（cat .env・source ./.env・"config/.env.local" など）
  # 引用符と区切り文字で語に分け、語ごとにパスの最後の名前を調べる
  while IFS= read -r word; do
    [[ -z "$word" ]] && continue
    is_secret_name "${word##*/}" && block "秘密情報のファイル（${word}）を Bash で扱わない（§5-3）"
  done < <(tr -s ' \t\n"'"'"';|&()<>=`{},$' '\n' <<<"$cmd")

  # main への直接 push と強制 push
  if [[ "$cmd" =~ git[[:space:]]+push ]]; then
    # 今いるブランチが main なら、引数に関係なく止める（引数なしの push・push origin HEAD を含む）
    cwd=$(jq -r '.cwd // ""' <<<"$input")
    # symbolic-ref はコミットがまだ無いブランチでも名前を返す。rev-parse はその場合に失敗する
    branch=$(git -C "${cwd:-.}" symbolic-ref --short -q HEAD 2>/dev/null ||
      git -C "${cwd:-.}" rev-parse --abbrev-ref HEAD 2>/dev/null || true)
    [[ "$branch" == "main" ]] && block "main の上で git push しない。feature/* か docs/* のブランチで作業する（§5-1）"
    [[ "$cmd" =~ (^|[[:space:]:])main([[:space:]]|$) ]] && block "main へ直接 push しない。PR を使う（§5-1）"
    [[ "$cmd" =~ (^|[[:space:]])(-f|--force|--force-with-lease)([[:space:]=]|$) ]] && block "強制 push は承認が要る（§1）"
  fi

  # Cloudflare への反映（本番・プレビューとも Workers Builds に任せる）とシークレット
  if [[ "$cmd" =~ wrangler ]]; then
    # 末尾を空白か行末に限る。`deployments list`（履歴を見るだけ）を止めないため
    if [[ "$cmd" =~ wrangler[[:space:]]+(deploy|versions[[:space:]]+(upload|deploy)|rollback|delete|preview)([[:space:]]|$) ]] && ! [[ "$cmd" =~ --dry-run ]]; then
      block "wrangler で Cloudflare へ直接反映しない。デプロイは Workers Builds が行う（§5-2）"
    fi
    [[ "$cmd" =~ wrangler[[:space:]]+secret ]] && block "シークレットの設定・変更は承認が要る（§1）"
  fi

  # GitHub の設定を変えるスクリプト。調べるだけ（--dry-run）は許す
  if [[ "$cmd" =~ (template:github|setup-github\.mjs) ]] && ! [[ "$cmd" =~ --dry-run ]]; then
    block "GitHub の設定の変更は、ユーザーが pnpm template:github で行う。調べるだけなら --dry-run を付ける（§1・§5-1）"
  fi
fi

if [[ "$tool" == "Read" ]]; then
  path=$(jq -r '.tool_input.file_path // ""' <<<"$input")
  name=$(basename "$path")
  is_secret_name "$name" && block "秘密情報のファイル（${name}）は Claude が読まない（§5-3）"
fi

if [[ "$tool" =~ ^(Edit|Write|MultiEdit|NotebookEdit)$ ]]; then
  path=$(jq -r '.tool_input.file_path // .tool_input.notebook_path // ""' <<<"$input")
  name=$(basename "$path")
  # 秘密情報のファイル。見本（*.example）だけは編集してよい
  is_secret_name "$name" && block "秘密情報のファイル（${name}）は Claude が書かない。値はユーザーが入れる"
fi

exit 0
